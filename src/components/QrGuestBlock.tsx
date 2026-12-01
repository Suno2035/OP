import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { QrPresetId, QR_PRESETS, SeasonThemeClasses } from '../data/menuData';

interface QrGuestBlockProps {
  preset: QrPresetId;
  value: string;
  customSubtitle: string;
  darkScreen: boolean;
  theme: SeasonThemeClasses;
  compact?: boolean;
}

export function QrGuestBlock({
  preset,
  value,
  customSubtitle,
  darkScreen,
  theme,
  compact = false,
}: QrGuestBlockProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    if (preset === 'hidden') return;
    let cancelled = false;
    const payload = value.trim() || QR_PRESETS[preset].defaultValue;

    QRCode.toDataURL(payload, {
      width: compact ? 140 : 200,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: darkScreen ? '#F5F4F0' : '#141413',
        light: '#00000000',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [preset, value, darkScreen, compact]);

  if (preset === 'hidden') return null;

  const meta = QR_PRESETS[preset];
  const displaySubtitle = customSubtitle.trim() || meta.subtitle;

  if (compact) {
    return (
      <div className={`rounded-xl border px-3.5 py-2.5 flex items-center gap-3.5 ${theme.surfaceCard}`}>
        <div className="w-14 h-14 shrink-0 rounded-lg bg-white/80 dark:bg-black/25 p-1 flex items-center justify-center">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`QR-код: ${meta.title}`}
              className="w-full h-full object-contain"
            />
          ) : (
            <div className="w-full h-full rounded bg-current opacity-10" />
          )}
        </div>
        <div className="min-w-0">
          <p className={`text-xs font-semibold ${theme.accentText}`}>{meta.title}</p>
          <p className={`text-[11px] leading-snug mt-0.5 line-clamp-2 ${theme.mutedText}`}>
            {displaySubtitle}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`rounded-2xl border p-5 flex items-center gap-5 ${theme.surfaceCard}`}>
      <div className="w-24 h-24 shrink-0 rounded-xl bg-white/85 dark:bg-black/30 p-1.5 flex items-center justify-center">
        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt={`QR-код: ${meta.title}`}
            className="w-full h-full object-contain"
          />
        ) : (
          <div className="w-full h-full rounded bg-current opacity-10" />
        )}
      </div>
      <div className="min-w-0">
        <p className={`text-xs font-semibold ${theme.accentText}`}>{meta.label}</p>
        <h3 className={`font-display text-2xl font-semibold mt-0.5 ${theme.primaryText}`}>
          {meta.title}
        </h3>
        <p className={`text-xs mt-1 leading-relaxed ${theme.mutedText}`}>
          {displaySubtitle}
        </p>
      </div>
    </div>
  );
}
