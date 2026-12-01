import { SeasonThemeClasses, TvMenuItem } from '../data/menuData';

interface TvMenuRowProps {
  item: TvMenuItem;
  theme: SeasonThemeClasses;
  showDualColumns?: boolean;
  discountPercent?: number;
  highlightEveningDecaf?: boolean;
  onToggleAvailability?: (id: string) => void;
}

function applyDiscount(price: number, percent: number): number {
  if (percent <= 0) return price;
  return Math.round((price * (100 - percent)) / 100 / 10) * 10;
}

export function TvMenuRow({
  item,
  theme,
  showDualColumns = false,
  discountPercent = 0,
  highlightEveningDecaf = false,
  onToggleAvailability,
}: TvMenuRowProps) {
  const hasDual = item.price250 !== undefined && item.price350 !== undefined;
  const isOut = !item.available;
  const isDecafTagged =
    highlightEveningDecaf &&
    (item.tags?.some((t) => t.toLowerCase().includes('без кофеина')) ||
      item.name.toLowerCase().includes('какао') ||
      item.name.toLowerCase().includes('чай'));

  const metaParts: string[] = [];
  if (item.singleSize && !hasDual) metaParts.push(item.singleSize);
  if (item.tags && item.tags.length > 0) metaParts.push(...item.tags);
  if (isDecafTagged && !metaParts.some((m) => m.toLowerCase().includes('вечер'))) {
    metaParts.push('Подходит на вечер');
  }
  if (item.note) metaParts.push(item.note);

  const hasDiscount = discountPercent > 0 && !isOut;
  const discountedSingle =
    typeof item.singlePrice === 'number'
      ? applyDiscount(item.singlePrice, discountPercent)
      : undefined;

  return (
    <div
      onClick={() => onToggleAvailability?.(item.id)}
      title={onToggleAvailability ? 'Нажмите, чтобы отметить стоп-лист' : undefined}
      className={`py-2 xl:py-2.5 border-b ${theme.rowBorder} last:border-b-0 flex items-baseline justify-between gap-4 transition-opacity duration-150 ${
        onToggleAvailability ? `cursor-pointer ${theme.rowHover} -mx-2 px-2 rounded-md` : ''
      } ${isOut ? 'opacity-40' : 'opacity-100'}`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2.5 flex-wrap">
          <span
            className={`text-[15px] xl:text-[17px] font-semibold tracking-[-0.01em] ${theme.primaryText} leading-snug ${
              isOut ? 'line-through' : ''
            }`}
          >
            {item.name}
          </span>
        </div>
        {metaParts.length > 0 && (
          <p
            className={`text-[12px] xl:text-[13px] mt-0.5 leading-snug ${
              isDecafTagged ? theme.accentText : theme.mutedText
            }`}
          >
            {metaParts.join(' · ')}
          </p>
        )}
      </div>

      {/* Price Columns */}
      {isOut ? (
        <span className={`font-mono text-xs ${theme.accentText} shrink-0`}>
          стоп-лист
        </span>
      ) : showDualColumns ? (
        <div
          className={`grid grid-cols-2 gap-4 w-[132px] xl:w-[144px] shrink-0 text-right font-mono tabular-nums text-[15px] xl:text-[17px] font-medium ${theme.primaryText}`}
        >
          {hasDual ? (
            <>
              <span>{item.price250} ₽</span>
              <span>{item.price350} ₽</span>
            </>
          ) : (
            <span className={`col-span-2 ${theme.accentText}`}>
              {item.singlePrice} ₽
            </span>
          )}
        </div>
      ) : hasDiscount && typeof discountedSingle === 'number' && typeof item.singlePrice === 'number' ? (
        <div className="shrink-0 text-right font-mono tabular-nums flex items-baseline gap-2">
          <span className={`text-xs line-through ${theme.mutedText}`}>
            {item.singlePrice} ₽
          </span>
          <span className={`text-[15px] xl:text-[17px] font-semibold ${theme.accentText}`}>
            {discountedSingle} ₽
          </span>
        </div>
      ) : (
        <div
          className={`shrink-0 text-right font-mono tabular-nums text-[15px] xl:text-[17px] font-medium ${theme.primaryText}`}
        >
          {hasDual ? `${item.price250} / ${item.price350} ₽` : `${item.singlePrice} ₽`}
        </div>
      )}
    </div>
  );
}
