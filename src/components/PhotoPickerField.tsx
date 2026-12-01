import { useId, useState } from 'react';
import { Image as ImageIcon, Link2, Trash2, Upload } from 'lucide-react';
import { GALLERY_IMAGES, SeasonThemeClasses } from '../data/menuData';
import { compressImageFileToDataUri, sanitizeSafeImagePath, ValidationError } from '../lib/security';
import { ImageWithFallback } from './ImageWithFallback';

interface PhotoPickerFieldProps {
  label: string;
  value: string;
  onChange: (nextImage: string) => void;
  theme: SeasonThemeClasses;
  hint?: string;
}

export function PhotoPickerField({
  label,
  value,
  onChange,
  theme,
  hint,
}: PhotoPickerFieldProps) {
  const inputId = useId();
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [urlInput, setUrlInput] = useState(
    value.startsWith('https://') ? value : ''
  );
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setBusy(true);
    try {
      const compressed = await compressImageFileToDataUri(file);
      setUrlInput('');
      onChange(compressed);
    } catch (err) {
      if (err instanceof ValidationError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Не удалось обработать фото. Попробуйте другой файл.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleApplyUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setErrorMsg(null);
      onChange('');
      return;
    }
    const safe = sanitizeSafeImagePath(trimmed);
    if (!safe) {
      setErrorMsg('Укажите безопасную ссылку, начинающуюся с https:// (до 500 символов).');
      return;
    }
    setErrorMsg(null);
    onChange(safe);
  };

  return (
    <div className={`rounded-xl border p-3.5 space-y-3 ${theme.drawerSubBg} ${theme.rowBorder}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className={`block text-xs font-semibold ${theme.primaryText}`}>{label}</span>
          {hint && <span className={`block text-[11px] mt-0.5 ${theme.mutedText}`}>{hint}</span>}
        </div>
        {value && (
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setUrlInput('');
              onChange('');
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-medium text-[#B84F4A] dark:text-[#E88C87] hover:opacity-80"
          >
            <Trash2 className="w-3 h-3" />
            <span>Убрать фото</span>
          </button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div
          className={`w-24 h-20 rounded-lg border overflow-hidden shrink-0 flex items-center justify-center ${theme.surfaceCard}`}
        >
          {value ? (
            <ImageWithFallback
              src={value}
              alt={label}
              className="w-full h-full object-cover"
            />
          ) : (
            <ImageIcon className={`w-5 h-5 ${theme.mutedText}`} />
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor={inputId}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${theme.primaryButton} ${
                busy ? 'opacity-60 pointer-events-none' : ''
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{busy ? 'Сжатие...' : 'Загрузить с устройства'}</span>
            </label>
            <input
              id={inputId}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="sr-only"
            />

            <button
              type="button"
              onClick={() => setGalleryOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap ${theme.inputBg}`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>{galleryOpen ? 'Скрыть галерею' : `Галерея (${GALLERY_IMAGES.length})`}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="relative flex-1 min-w-0">
              <Link2 className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 ${theme.mutedText}`} />
              <input
                type="url"
                maxLength={500}
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="Или вставьте https:// ссылку на фото"
                className={`w-full h-8 pl-8 pr-2.5 rounded-lg border text-xs ${theme.inputBg}`}
              />
            </div>
            <button
              type="button"
              onClick={handleApplyUrl}
              className={`px-3 h-8 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 ${theme.inputBg}`}
            >
              Применить
            </button>
          </div>
        </div>
      </div>

      {errorMsg && (
        <p className="text-[11px] font-medium text-[#B84F4A] dark:text-[#E88C87]">
          {errorMsg}
        </p>
      )}

      {galleryOpen && (
        <div className={`pt-2.5 border-t ${theme.rowBorder}`}>
          <p className={`text-[11px] mb-2 ${theme.mutedText}`}>
            Нажмите на любое встроенное фото кофейни:
          </p>
          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 gap-2 max-h-56 overflow-y-auto pr-0.5">
            {GALLERY_IMAGES.map((opt) => {
              const selected = value === opt.url;
              return (
                <button
                  key={opt.url}
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setUrlInput('');
                    onChange(opt.url);
                    setGalleryOpen(false);
                  }}
                  title={opt.label}
                  className={`rounded-lg overflow-hidden border text-left transition-opacity ${
                    selected
                      ? `ring-2 ring-offset-1 ${theme.sectionDivider}`
                      : 'opacity-85 hover:opacity-100'
                  } ${theme.surfaceCard}`}
                >
                  <div className="aspect-[4/3] w-full overflow-hidden">
                    <ImageWithFallback
                      src={opt.url}
                      alt={opt.label}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <p className="px-1.5 py-1 text-[10px] leading-tight truncate">
                    {opt.label}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
