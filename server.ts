import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

interface RateBucket {
  timestamps: number[];
  lastSeen: number;
}

function createIpRateLimiter(options: { maxRequests: number; windowMs: number }) {
  const buckets = new Map<string, RateBucket>();

  // Prevent unbounded memory growth under distributed IP floods
  const cleanupTimer = setInterval(() => {
    const cutoff = Date.now() - options.windowMs * 2;
    for (const [ip, bucket] of buckets.entries()) {
      if (bucket.lastSeen < cutoff) {
        buckets.delete(ip);
      }
    }
  }, 60_000);
  cleanupTimer.unref();

  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const cutoff = now - options.windowMs;
    const existing = buckets.get(ip);
    const activeTimestamps = existing
      ? existing.timestamps.filter((ts) => ts > cutoff)
      : [];

    if (activeTimestamps.length >= options.maxRequests) {
      const oldest = activeTimestamps[0] ?? now;
      const retryAfter = Math.max(1, Math.ceil((oldest + options.windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retryAfter));
      res.status(429).json({
        error: 'Too many requests. Please slow down.',
        retryAfterSec: retryAfter,
      });
      return;
    }

    activeTimestamps.push(now);
    buckets.set(ip, { timestamps: activeTimestamps, lastSeen: now });
    next();
  };
}

const BLOCKED_PROBE_PATTERNS = [
  /^\/\.env/i,
  /^\/\.git/i,
  /^\/wp-(admin|login|content|includes)/i,
  /^\/xmlrpc\.php/i,
  /^\/phpmyadmin/i,
  /^\/cgi-bin/i,
  /^\/actuator/i,
  /^\/server-status/i,
  /^\/firestore\.rules$/i,
  /^\/firebase-blueprint\.json$/i,
  /^\/security_spec\.md$/i,
  /^\/package(-lock)?\.json$/i,
];

function isSuspiciousRequest(req: Request): boolean {
  const rawUrl = req.originalUrl || req.url || '/';
  if (rawUrl.length > 2048) return true;
  if (rawUrl.includes('\0') || rawUrl.toLowerCase().includes('%00')) return true;

  let decoded = rawUrl;
  try {
    decoded = decodeURIComponent(rawUrl);
  } catch {
    return true;
  }

  if (decoded.includes('..') || decoded.includes('\\')) return true;

  const pathname = decoded.split('?')[0] ?? '/';
  return BLOCKED_PROBE_PATTERNS.some((pattern) => pattern.test(pathname));
}

function buildContentSecurityPolicy(): string {
  const scriptSources = IS_PROD
    ? `'self' 'unsafe-inline' https://apis.google.com https://accounts.google.com https://*.firebaseapp.com https://*.gstatic.com`
    : `'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://accounts.google.com https://*.firebaseapp.com https://*.gstatic.com`;

  return [
    "default-src 'self'",
    `script-src ${scriptSources}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https:",
    "connect-src 'self' ws: wss: https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.googleapis.com",
    "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com",
    "object-src 'none'",
    "base-uri 'self'",
  ].join('; ');
}

async function startServer() {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Security headers (preserve iframe embedding and Google Sign-In popup)
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), payment=()'
    );
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    res.setHeader('Content-Security-Policy', buildContentSecurityPolicy());
    next();
  });

  // Reject path traversal, null-byte, oversized URLs, and scanner probes early
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (isSuspiciousRequest(req)) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }
    next();
  });

  // Per-IP sliding-window rate limits
  app.use('/api', createIpRateLimiter({ maxRequests: 60, windowMs: 60_000 }));
  app.use(createIpRateLimiter({ maxRequests: 240, windowMs: 60_000 }));

  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { maxAge: '1h', index: false }));
    app.use((_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
