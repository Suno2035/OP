export class RateLimitError extends Error {
  readonly retryAfterSec: number;

  constructor(message: string, retryAfterSec: number) {
    super(message);
    this.name = 'RateLimitError';
    this.retryAfterSec = retryAfterSec;
  }
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export interface SlidingRateLimiterOptions {
  maxActions: number;
  windowMs: number;
  label: string;
}

export function createSlidingRateLimiter({
  maxActions,
  windowMs,
  label,
}: SlidingRateLimiterOptions) {
  const buckets = new Map<string, number[]>();

  return {
    consume(key = 'global'): void {
      const now = Date.now();
      const cutoff = now - windowMs;
      const existing = (buckets.get(key) ?? []).filter((ts) => ts > cutoff);

      if (existing.length >= maxActions) {
        const oldest = existing[0] ?? now;
        const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
        buckets.set(key, existing);
        throw new RateLimitError(
          `Слишком много действий (${label}). Подождите ${retryAfterSec} сек.`,
          retryAfterSec
        );
      }

      existing.push(now);
      buckets.set(key, existing);
    },
    reset(key = 'global'): void {
      buckets.delete(key);
    },
  };
}

export function sanitizePlainText(raw: string, maxLen: number): string {
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeSafeQrValue(raw: string): string {
  const cleaned = sanitizePlainText(raw, 250);
  if (!cleaned) return '';
  if (/^\s*(javascript|data|vbscript|file):/i.test(cleaned)) {
    return '';
  }
  return cleaned;
}

export function sanitizeSafeImagePath(raw: string): string {
  const cleaned = sanitizePlainText(raw, 350000);
  if (!cleaned) return '';
  if (
    (cleaned.startsWith('/src/assets/') || cleaned.startsWith('https://')) &&
    cleaned.length <= 500
  ) {
    return cleaned;
  }
  if (
    cleaned.length <= 350000 &&
    /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(cleaned)
  ) {
    return cleaned;
  }
  return '';
}

export async function compressImageFileToDataUri(file: File): Promise<string> {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    throw new ValidationError('Можно загрузить только фото в формате JPG, PNG или WebP.');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new ValidationError('Файл слишком большой (максимум 15 МБ до сжатия).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new ValidationError('Не удалось прочитать изображение.'));
      el.src = objectUrl;
    });

    const renderResized = (maxDim: number, quality: number): string => {
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new ValidationError('Браузер не смог обработать фото.');
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      return canvas.toDataURL('image/jpeg', quality);
    };

    let dataUri = renderResized(960, 0.8);
    if (dataUri.length > 280000) {
      dataUri = renderResized(720, 0.68);
    }
    if (dataUri.length > 340000) {
      dataUri = renderResized(560, 0.56);
    }
    if (dataUri.length > 350000) {
      throw new ValidationError('Фото слишком тяжёлое даже после сжатия. Попробуйте другое.');
    }
    return dataUri;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function isValidEmailFormat(raw: string): boolean {
  const normalized = raw.trim().toLowerCase();
  if (normalized.length < 3 || normalized.length > 120) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized);
}

export async function sha256Hex(value: string): Promise<string> {
  const normalized = value.trim().toLowerCase();
  const data = new TextEncoder().encode(normalized);
  const digest = await window.crypto.subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(digest);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
