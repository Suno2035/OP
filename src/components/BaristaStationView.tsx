import { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import { Check, Copy, LogIn, LogOut, Search } from 'lucide-react';
import {
  SEASONS,
  SeasonConfig,
  SeasonId,
  TvMenuItem,
  TvSectionId,
} from '../data/menuData';
import { resolveTechCard } from '../data/techCards';
import { AccessRole, CloudOrderTicket } from '../lib/tvSyncService';

type StationTab = 'preparing' | 'ready' | 'recipes';

interface BaristaStationViewProps {
  brandName: string;
  season: SeasonConfig;
  items: TvMenuItem[];
  orders: CloudOrderTicket[];
  darkScreen: boolean;
  user: User | null;
  accessRole: AccessRole;
  cloudConnected: boolean;
  securityNotice?: string | null;
  onDismissSecurityNotice?: () => void;
  onToggleDark: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onToggleOrderStatus: (orderId: string, nextStatus: 'preparing' | 'ready') => void;
  onDeleteOrder: (orderId: string) => void;
  onSwitchToTv: () => void;
  onOpenCashier: () => void;
}

function findMenuItemForLine(
  itemId: string,
  name: string,
  activeItems: TvMenuItem[]
): TvMenuItem | undefined {
  const byId = activeItems.find((i) => i.id === itemId);
  if (byId) return byId;
  const byName = activeItems.find((i) => i.name.toLowerCase() === name.toLowerCase());
  if (byName) return byName;

  const allSeasons = Object.keys(SEASONS) as SeasonId[];
  for (const sid of allSeasons) {
    const match = SEASONS[sid].items.find(
      (i) => i.id === itemId || i.name.toLowerCase() === name.toLowerCase()
    );
    if (match) return match;
  }
  return undefined;
}

function formatOrderTime(order: CloudOrderTicket): string {
  const ms = order.createdAt?.toMillis?.();
  if (!ms) return 'только что';
  return new Date(ms).toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function BaristaStationView({
  brandName,
  season,
  items,
  orders,
  darkScreen,
  user,
  accessRole,
  cloudConnected,
  securityNotice,
  onDismissSecurityNotice,
  onToggleDark,
  onSignIn,
  onSignOut,
  onToggleOrderStatus,
  onDeleteOrder,
  onSwitchToTv,
  onOpenCashier,
}: BaristaStationViewProps) {
  const [tab, setTab] = useState<StationTab>('preparing');
  const [recipeSearch, setRecipeSearch] = useState('');
  const [recipeSection, setRecipeSection] = useState<TvSectionId | 'all'>('all');
  const [copiedUrl, setCopiedUrl] = useState(false);

  const canManageOrders = accessRole !== 'none';
  const roleTitle =
    accessRole === 'owner'
      ? 'Владелец'
      : accessRole === 'manager'
        ? 'Старший бариста'
        : accessRole === 'barista'
          ? 'Бариста'
          : user
            ? 'Нет прав сотрудника'
            : 'Гость';

  const { theme } = season;

  const preparingOrders = useMemo(
    () => orders.filter((o) => o.status === 'preparing'),
    [orders]
  );
  const readyOrders = useMemo(
    () => orders.filter((o) => o.status === 'ready'),
    [orders]
  );

  const displayedOrders = tab === 'ready' ? readyOrders : preparingOrders;

  const filteredRecipes = useMemo(() => {
    const q = recipeSearch.trim().toLowerCase();
    return items.filter((item) => {
      if (recipeSection !== 'all' && item.section !== recipeSection) return false;
      if (!q) return true;
      const tc = resolveTechCard(item);
      return (
        item.name.toLowerCase().includes(q) ||
        (item.note?.toLowerCase().includes(q) ?? false) ||
        (tc?.steps?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [items, recipeSearch, recipeSection]);

  const stationUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?station=1`
      : '?station=1';

  const copyStationLink = async () => {
    try {
      await navigator.clipboard.writeText(stationUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      return;
    }
  };

  return (
    <div
      className={`min-h-screen flex flex-col ${theme.pageBg} ${theme.primaryText} transition-colors duration-200`}
    >
      <header
        className={`h-14 px-5 lg:px-8 border-b ${theme.headerBorder} flex items-center justify-between gap-8 shrink-0`}
      >
        <a
          href="#station-queue"
          onClick={(e) => {
            e.preventDefault();
            setTab('preparing');
          }}
          className={`font-display text-2xl font-semibold tracking-tight ${theme.primaryText} whitespace-nowrap shrink-0`}
        >
          {brandName || 'Кромка'}
        </a>

        <nav
          aria-label="Экран кофемашины"
          className={`hidden md:flex items-center gap-6 text-xs lg:text-sm font-medium ${theme.mutedText}`}
        >
          <button
            type="button"
            onClick={() => setTab('preparing')}
            className={`whitespace-nowrap shrink-0 transition-colors underline-offset-4 ${
              tab === 'preparing'
                ? `${theme.primaryText} underline ${theme.accentUnderline}`
                : 'hover:opacity-80'
            }`}
          >
            В работе ({preparingOrders.length})
          </button>

          <button
            type="button"
            onClick={() => setTab('ready')}
            className={`whitespace-nowrap shrink-0 transition-colors underline-offset-4 ${
              tab === 'ready'
                ? `${theme.primaryText} underline ${theme.accentUnderline}`
                : 'hover:opacity-80'
            }`}
          >
            Готовые ({readyOrders.length})
          </button>

          <button
            type="button"
            onClick={() => setTab('recipes')}
            className={`whitespace-nowrap shrink-0 transition-colors underline-offset-4 ${
              tab === 'recipes'
                ? `${theme.primaryText} underline ${theme.accentUnderline}`
                : 'hover:opacity-80'
            }`}
          >
            Техкарты
          </button>

          <button
            type="button"
            onClick={onToggleDark}
            className="whitespace-nowrap shrink-0 hover:opacity-80 transition-colors"
          >
            {darkScreen ? 'Светлая тема' : 'Тёмная тема'}
          </button>

          <button
            type="button"
            onClick={onSwitchToTv}
            className="whitespace-nowrap shrink-0 hover:opacity-80 transition-colors"
          >
            Меню на ТВ
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onOpenCashier}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${theme.primaryButton}`}
            >
              Пульт кассы
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${theme.primaryButton}`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Войти</span>
            </button>
          )}
        </div>
      </header>

      {/* Mobile & Tablet Compact Controls */}
      <div
        className={`md:hidden px-4 py-2 border-b ${theme.headerBorder} flex items-center justify-between gap-2 text-xs overflow-x-auto`}
      >
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setTab('preparing')}
            className={tab === 'preparing' ? 'font-semibold underline' : 'opacity-70'}
          >
            В работе ({preparingOrders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('ready')}
            className={tab === 'ready' ? 'font-semibold underline' : 'opacity-70'}
          >
            Готовые ({readyOrders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('recipes')}
            className={tab === 'recipes' ? 'font-semibold underline' : 'opacity-70'}
          >
            Техкарты
          </button>
        </div>
        <button
          type="button"
          onClick={onSwitchToTv}
          className="shrink-0 opacity-80"
        >
          На ТВ
        </button>
      </div>

      {/* Sub-toolbar with Station Context & Link Copy */}
      <div
        id="station-queue"
        className={`px-5 lg:px-8 py-3 border-b ${theme.headerBorder} flex flex-wrap items-center justify-between gap-3 text-xs ${theme.mutedText}`}
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className={`font-semibold ${theme.primaryText}`}>
            Планшет у кофемашины
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {cloudConnected
              ? `Облако активно · Вы: ${roleTitle}`
              : 'Локальный режим (войдите под аккаунтом сотрудника для синхронизации с кассой)'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={copyStationLink}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium ${theme.inputBg} ${theme.primaryText}`}
          >
            {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedUrl ? 'Ссылка скопирована' : 'Копировать ссылку станции'}</span>
          </button>
          {user && (
            <button
              type="button"
              onClick={onSignOut}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium ${theme.inputBg} ${theme.primaryText}`}
              title={user.email ?? undefined}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Выйти</span>
            </button>
          )}
        </div>
      </div>

      {securityNotice && (
        <div className="px-5 lg:px-8 pt-4">
          <div className={`rounded-xl border px-4 py-2.5 flex items-center justify-between gap-3 text-xs ${theme.surfaceCard}`}>
            <span className="font-medium text-[#B84F4A] dark:text-[#E88C87]">{securityNotice}</span>
            {onDismissSecurityNotice && (
              <button
                type="button"
                onClick={onDismissSecurityNotice}
                className={`px-2.5 py-1 rounded border text-[11px] ${theme.inputBg}`}
              >
                Скрыть
              </button>
            )}
          </div>
        </div>
      )}

      <main className="flex-1 px-5 lg:px-8 py-6">
        {(tab === 'preparing' || tab === 'ready') && (
          <>
            {displayedOrders.length === 0 ? (
              <div
                className={`max-w-xl mx-auto mt-10 rounded-2xl border p-8 text-center space-y-4 ${theme.surfaceCard}`}
              >
                <h1 className="font-display text-3xl font-semibold">
                  {tab === 'preparing'
                    ? 'Нет активных заказов у кофемашины'
                    : 'Нет готовых заказов на выдаче'}
                </h1>
                <p className={`text-sm ${theme.mutedText}`}>
                  {tab === 'preparing'
                    ? 'Когда касса оформит заказ и выберет напитки, здесь сразу появятся чеки с граммовками и пошаговыми техкартами.'
                    : 'Отметьте приготовленный заказ кнопкой «Готов к выдаче», и он отобразится на ТВ и здесь.'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onOpenCashier}
                    className={`min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold ${theme.primaryButton}`}
                  >
                    Создать тестовый заказ
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('recipes')}
                    className={`min-h-[44px] px-5 py-2.5 rounded-xl border text-sm font-medium ${theme.inputBg} ${theme.primaryText}`}
                  >
                    Открыть все техкарты
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-6 items-start">
                {displayedOrders.map((order) => {
                  const orderLines = order.items ?? [];
                  const canMutateThisOrder =
                    canManageOrders || order.id.startsWith('local_');

                  return (
                    <article
                      key={order.id}
                      className={`rounded-2xl border p-5 flex flex-col gap-4 ${theme.surfaceCard}`}
                    >
                      {/* Ticket Header */}
                      <div
                        className={`flex items-baseline justify-between gap-4 pb-3 border-b ${theme.rowBorder}`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-baseline gap-2.5">
                            <span className="font-mono tabular-nums text-3xl font-semibold">
                              №{order.orderNumber}
                            </span>
                            {order.guestLabel && (
                              <span className={`text-base font-medium truncate ${theme.primaryText}`}>
                                · {order.guestLabel}
                              </span>
                            )}
                          </div>
                          <p className={`text-xs mt-1 ${theme.accentText} font-medium`}>
                            {order.status === 'ready'
                              ? 'Готов к выдаче на стойке'
                              : 'Готовить у кофемашины'}
                          </p>
                        </div>

                        <span className={`font-mono tabular-nums text-xs shrink-0 ${theme.mutedText}`}>
                          {formatOrderTime(order)}
                        </span>
                      </div>

                      {/* Ordered Items + Expanded Tech Cards */}
                      {orderLines.length === 0 ? (
                        <p className={`text-sm py-3 ${theme.mutedText}`}>
                          Позиции не выбраны на кассе (только номер очереди для ТВ).
                        </p>
                      ) : (
                        <div className={`divide-y ${theme.rowBorder}`}>
                          {orderLines.map((line, lineIdx) => {
                            const matchedItem = findMenuItemForLine(
                              line.itemId,
                              line.name,
                              items
                            );
                            const tech = matchedItem
                              ? resolveTechCard(matchedItem)
                              : undefined;

                            return (
                              <div
                                key={`${order.id}_${line.itemId}_${lineIdx}`}
                                className="py-3.5 first:pt-0 last:pb-0 space-y-2.5"
                              >
                                <div className="flex items-baseline justify-between gap-3">
                                  <h2 className="text-lg font-semibold leading-snug">
                                    <span className={`font-mono tabular-nums ${theme.accentText} mr-2`}>
                                      {line.qty}×
                                    </span>
                                    <span>{line.name}</span>
                                  </h2>
                                  {line.variant && (
                                    <span className={`font-mono tabular-nums text-sm font-semibold shrink-0 ${theme.primaryText}`}>
                                      {line.variant}
                                    </span>
                                  )}
                                </div>

                                {line.mods && (
                                  <p className={`text-sm font-semibold ${theme.accentText}`}>
                                    Примечание кассы: {line.mods}
                                  </p>
                                )}

                                {tech ? (
                                  <div
                                    className={`rounded-xl border p-3.5 space-y-1.5 text-xs lg:text-[13px] ${theme.drawerBg} ${theme.drawerBorder}`}
                                  >
                                    {tech.cupSize && (
                                      <div className="flex gap-2">
                                        <span className={`w-24 shrink-0 ${theme.mutedText}`}>
                                          Подача:
                                        </span>
                                        <span className="font-medium">{tech.cupSize}</span>
                                      </div>
                                    )}
                                    {tech.espresso && (
                                      <div className="flex gap-2">
                                        <span className={`w-24 shrink-0 ${theme.mutedText}`}>
                                          Основа:
                                        </span>
                                        <span className="font-medium">{tech.espresso}</span>
                                      </div>
                                    )}
                                    {tech.milk && (
                                      <div className="flex gap-2">
                                        <span className={`w-24 shrink-0 ${theme.mutedText}`}>
                                          Молоко/вода:
                                        </span>
                                        <span className="font-medium">{tech.milk}</span>
                                      </div>
                                    )}
                                    {tech.syrup && (
                                      <div className="flex gap-2">
                                        <span className={`w-24 shrink-0 ${theme.mutedText}`}>
                                          Добавки:
                                        </span>
                                        <span className="font-medium">{tech.syrup}</span>
                                      </div>
                                    )}
                                    {tech.steps && (
                                      <p className={`pt-1.5 mt-1.5 border-t ${theme.rowBorder} leading-relaxed`}>
                                        {tech.steps}
                                      </p>
                                    )}
                                  </div>
                                ) : (
                                  <p className={`text-xs ${theme.mutedText}`}>
                                    Техкарта не заполнена — можно добавить в «Пульте кассы → Меню и цены».
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Bottom Touch Actions */}
                      <div className={`pt-3 border-t ${theme.rowBorder} flex items-center gap-3`}>
                        {canMutateThisOrder ? (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                onToggleOrderStatus(
                                  order.id,
                                  order.status === 'ready' ? 'preparing' : 'ready'
                                )
                              }
                              className={`flex-1 min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
                                order.status === 'ready'
                                  ? `border ${theme.inputBg}`
                                  : theme.primaryButton
                              }`}
                            >
                              {order.status === 'ready'
                                ? 'Вернуть в работу'
                                : 'Готов к выдаче'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteOrder(order.id)}
                              className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-medium ${theme.inputBg} hover:opacity-80`}
                            >
                              Выдан
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={onSignIn}
                            className={`w-full min-h-[44px] px-4 py-2 rounded-xl border text-xs font-medium ${theme.inputBg}`}
                          >
                            Войдите как бариста, чтобы отмечать готовность с этого планшета
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}

        {tab === 'recipes' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative max-w-sm w-full">
                <Search
                  className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${theme.mutedText}`}
                />
                <input
                  type="text"
                  value={recipeSearch}
                  onChange={(e) => setRecipeSearch(e.target.value)}
                  placeholder="Поиск напитка или ингредиента..."
                  className={`w-full h-11 pl-9 pr-3 rounded-xl border text-sm ${theme.inputBg}`}
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                {(
                  [
                    { id: 'all', label: 'Все' },
                    { id: 'classics', label: 'Классика' },
                    { id: 'signatures', label: 'Сезонные' },
                    { id: 'filter_tea', label: 'Фильтр и чай' },
                    { id: 'pastry', label: 'Выпечка' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setRecipeSection(f.id)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 ${
                      recipeSection === f.id
                        ? `${theme.primaryButton} border-transparent`
                        : `${theme.inputBg} ${theme.primaryText}`
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredRecipes.map((item) => {
                const tech = resolveTechCard(item);
                const sizeLabel =
                  item.price250 !== undefined && item.price350 !== undefined
                    ? '250 / 350 мл'
                    : item.singleSize || 'Порция';
                return (
                  <article
                    key={item.id}
                    className={`rounded-2xl border p-5 space-y-3 ${theme.surfaceCard}`}
                  >
                    <div className={`pb-2.5 border-b ${theme.rowBorder} flex items-baseline justify-between gap-3`}>
                      <h2 className="font-display text-2xl font-semibold leading-tight">
                        {item.name}
                      </h2>
                      <span className={`font-mono tabular-nums text-xs shrink-0 ${theme.mutedText}`}>
                        {sizeLabel}
                      </span>
                    </div>

                    {tech ? (
                      <div className="space-y-1.5 text-xs lg:text-[13px]">
                        {tech.cupSize && (
                          <p>
                            <span className={theme.mutedText}>Подача: </span>
                            <span className="font-medium">{tech.cupSize}</span>
                          </p>
                        )}
                        {tech.espresso && (
                          <p>
                            <span className={theme.mutedText}>Основа: </span>
                            <span className="font-medium">{tech.espresso}</span>
                          </p>
                        )}
                        {tech.milk && (
                          <p>
                            <span className={theme.mutedText}>Молоко/вода: </span>
                            <span className="font-medium">{tech.milk}</span>
                          </p>
                        )}
                        {tech.syrup && (
                          <p>
                            <span className={theme.mutedText}>Добавки: </span>
                            <span className="font-medium">{tech.syrup}</span>
                          </p>
                        )}
                        {tech.steps && (
                          <p className={`pt-2 border-t ${theme.rowBorder} leading-relaxed`}>
                            {tech.steps}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className={`text-xs ${theme.mutedText}`}>
                        Техкарта пока не добавлена. Заполните её в «Пульте кассы → Меню и цены».
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
