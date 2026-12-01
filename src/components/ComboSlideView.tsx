import { MorningComboConfig, QrPresetId, SeasonConfig, TvMenuItem } from '../data/menuData';
import { CloudOrderTicket } from '../lib/tvSyncService';
import { ImageWithFallback } from './ImageWithFallback';
import { QrGuestBlock } from './QrGuestBlock';

interface ComboSlideViewProps {
  season: SeasonConfig;
  items: TvMenuItem[];
  orders: CloudOrderTicket[];
  combo: MorningComboConfig;
  qrPreset: QrPresetId;
  qrValue: string;
  qrSubtitle: string;
  darkScreen: boolean;
}

export function ComboSlideView({
  season,
  items,
  orders,
  combo,
  qrPreset,
  qrValue,
  qrSubtitle,
  darkScreen,
}: ComboSlideViewProps) {
  const { theme } = season;
  const featuredItem =
    items.find((i) => i.spotlight && i.image && i.available) ??
    items.find((i) => i.image);

  const hasOrders = orders.length > 0;
  const readyOrders = orders.filter((o) => o.status === 'ready');
  const preparingOrders = orders.filter((o) => o.status === 'preparing');

  return (
    <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8">
      {/* Hero Photo + Morning Combo Spotlight */}
      <div
        className={`${
          hasOrders ? 'lg:col-span-6' : 'lg:col-span-7'
        } relative rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 min-h-[300px]`}
      >
        <ImageWithFallback
          src={season.heroImage}
          alt={combo.title}
          title={combo.title}
          className="w-full h-full object-cover"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/15 pointer-events-none"
          aria-hidden="true"
        />

        <div className="absolute top-6 left-6 right-6 flex items-center justify-between text-white/90 text-xs font-medium">
          <span>{combo.badge}</span>
          <span className="font-mono tabular-nums">{combo.hours}</span>
        </div>

        <div className="absolute bottom-6 left-6 right-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-white">
          <div className="max-w-xl">
            <p className={`text-xs font-semibold ${theme.scrimAccentText}`}>
              Выгодное предложение к завтраку
            </p>
            <h1 className="font-display text-3xl sm:text-4xl xl:text-5xl font-semibold mt-1 leading-[1.08] text-balance">
              {combo.title}
            </h1>
            <p className="text-sm text-white/85 mt-2 leading-relaxed">
              {combo.description}
            </p>
          </div>

          <div className="shrink-0 text-left sm:text-right">
            {combo.regularPrice > combo.price && (
              <span className="font-mono tabular-nums text-sm text-white/60 line-through block">
                {combo.regularPrice} ₽
              </span>
            )}
            <span className="font-mono tabular-nums text-3xl xl:text-4xl font-semibold">
              {combo.price} ₽
            </span>
          </div>
        </div>
      </div>

      {/* Right Panel: Seasonal Drink Pairing + (2-column Orders Board when active OR House Beans + Guest QR when idle) */}
      <div
        className={`${
          hasOrders ? 'lg:col-span-6' : 'lg:col-span-5'
        } flex flex-col justify-between gap-4 xl:gap-5 min-h-0`}
      >
        {featuredItem && (
          <div
            className={`${
              hasOrders ? 'shrink-0 min-h-[140px] xl:min-h-[160px]' : 'flex-1 min-h-[180px]'
            } rounded-2xl border overflow-hidden grid grid-cols-12 ${theme.surfaceCard}`}
          >
            <div className="col-span-5 h-full min-h-[140px]">
              <ImageWithFallback
                src={featuredItem.image}
                alt={featuredItem.name}
                title={featuredItem.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="col-span-7 p-4 xl:p-5 flex flex-col justify-between">
              <div>
                <p className={`text-xs font-semibold ${theme.accentText}`}>
                  {season.spotlightBadge}
                </p>
                <h2
                  className={`font-display ${
                    hasOrders ? 'text-xl xl:text-2xl' : 'text-2xl xl:text-3xl'
                  } font-semibold mt-1 leading-tight ${theme.primaryText}`}
                >
                  {featuredItem.name}
                </h2>
                {!hasOrders && featuredItem.note && (
                  <p className={`text-xs mt-2 leading-relaxed ${theme.mutedText}`}>
                    {featuredItem.note}
                  </p>
                )}
              </div>

              <div className={`pt-2.5 border-t flex items-baseline justify-between ${theme.rowBorder}`}>
                <span className={`font-mono tabular-nums text-xs ${theme.mutedText}`}>
                  {featuredItem.singleSize ?? '300 мл'}
                </span>
                <span className={`font-mono tabular-nums text-lg xl:text-xl font-semibold ${theme.primaryText}`}>
                  {featuredItem.available
                    ? `${featuredItem.singlePrice ?? featuredItem.price250} ₽`
                    : 'стоп-лист'}
                </span>
              </div>
            </div>
          </div>
        )}

        {hasOrders ? (
          <div
            className={`flex-1 min-h-0 rounded-2xl border grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x ${theme.surfaceCard} ${theme.rowBorder} overflow-hidden`}
          >
            {/* Left Column: Ready for Pickup */}
            <section
              aria-label="Готов к выдаче"
              className="flex flex-col min-h-[150px] bg-[#1F7A4C]/[0.06] dark:bg-[#3FCF8E]/[0.07]"
            >
              <div className="px-4 py-3 bg-[#1F7A4C] dark:bg-[#3FCF8E] text-white dark:text-[#082416] flex items-baseline justify-between gap-2 shrink-0">
                <h2 className="text-sm xl:text-base font-bold tracking-tight">
                  Готов к выдаче
                </h2>
                <span className="font-mono tabular-nums text-sm font-bold">
                  {readyOrders.length}
                </span>
              </div>

              <div className="flex-1 p-4 flex flex-wrap content-start items-start gap-2.5">
                {readyOrders.length > 0 ? (
                  readyOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="px-4 py-2.5 rounded-xl bg-[#1F7A4C] dark:bg-[#3FCF8E] text-white dark:text-[#082416] shadow-sm inline-flex items-baseline gap-2"
                    >
                      <span className="font-mono tabular-nums text-2xl xl:text-4xl font-bold leading-none">
                        №{ord.orderNumber}
                      </span>
                      {ord.guestLabel && (
                        <span className="text-sm xl:text-base font-semibold opacity-95">
                          {ord.guestLabel}
                        </span>
                      )}
                    </div>
                  ))
                ) : (
                  <p className={`text-sm ${theme.mutedText}`}>
                    Готовых заказов пока нет
                  </p>
                )}
              </div>
            </section>

            {/* Right Column: Preparing */}
            <section
              aria-label="В работе"
              className="flex flex-col min-h-[150px]"
            >
              <div
                className={`px-4 py-3 bg-black/[0.06] dark:bg-white/[0.08] border-b ${theme.rowBorder} flex items-baseline justify-between gap-2 shrink-0`}
              >
                <h2 className={`text-sm xl:text-base font-semibold ${theme.primaryText}`}>
                  В работе
                </h2>
                <span className={`font-mono tabular-nums text-sm font-semibold ${theme.mutedText}`}>
                  {preparingOrders.length}
                </span>
              </div>

              <div className="flex-1 p-4 flex flex-wrap content-start items-start gap-2.5">
                {preparingOrders.length > 0 ? (
                  preparingOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="px-3.5 py-2.5 rounded-xl bg-black/[0.08] dark:bg-white/[0.12] inline-flex items-baseline gap-2"
                    >
                      <span className={`font-mono tabular-nums text-2xl xl:text-3xl font-bold leading-none ${theme.primaryText}`}>
                        №{ord.orderNumber}
                      </span>
                      {ord.guestLabel && (
                        <span className={`text-sm font-medium ${theme.mutedText}`}>
                          {ord.guestLabel}
                        </span>
                      )}
                    </div>
                  ))
                ) : (
                  <p className={`text-sm ${theme.mutedText}`}>
                    Новых заказов в работе нет
                  </p>
                )}
              </div>
            </section>
          </div>
        ) : (
          <>
            <div className={`rounded-2xl border p-5 ${theme.surfaceCard}`}>
              <p className={`text-xs font-semibold ${theme.accentText}`}>
                Зерно в кофейне сегодня
              </p>
              <div className="mt-2.5 space-y-2 text-xs xl:text-[13px]">
                <p className={theme.primaryText}>
                  <span className="font-semibold">Эспрессо:</span>{' '}
                  <span className={theme.mutedText}>{season.houseBeans.espresso}</span>
                </p>
                <p className={theme.primaryText}>
                  <span className="font-semibold">{season.houseBeans.filterLabel}</span>{' '}
                  <span className={theme.mutedText}>{season.houseBeans.filter}</span>
                </p>
              </div>
            </div>

            <QrGuestBlock
              preset={qrPreset}
              value={qrValue}
              customSubtitle={qrSubtitle}
              darkScreen={darkScreen}
              theme={theme}
            />
          </>
        )}
      </div>
    </div>
  );
}
