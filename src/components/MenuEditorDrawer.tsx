import { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  X,
  RotateCcw,
  Plus,
  Minus,
  Trash2,
  Pencil,
  Check,
  LogIn,
  LogOut,
  Cloud,
  Smartphone,
  Coffee,
  LayoutGrid,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import {
  MorningComboConfig,
  QR_PRESETS,
  QrPresetId,
  SEASONS,
  SeasonConfig,
  SeasonId,
  TechCard,
  TvMenuItem,
  TvSectionId,
} from '../data/menuData';
import { resolveTechCard } from '../data/techCards';
import {
  AccessRole,
  CloudOrderTicket,
  CloudStaffMember,
  OrderLineItem,
  StaffRole,
} from '../lib/tvSyncService';

export type SchedulePreviewMode = 'auto' | 'morning' | 'day' | 'evening';
type DrawerTab = 'orders' | 'menu' | 'schedule' | 'brand' | 'access';

interface MenuEditorDrawerProps {
  open: boolean;
  user: User | null;
  authReady: boolean;
  accessRole: AccessRole;
  cloudConnected: boolean;
  staffMembers: CloudStaffMember[];
  securityNotice?: string | null;
  onDismissSecurityNotice?: () => void;
  brandName: string;
  tagline: string;
  season: SeasonConfig;
  items: TvMenuItem[];
  orders: CloudOrderTicket[];
  autoSlideSeconds: number;
  autoRotateSpotlight: boolean;
  smartScheduleEnabled: boolean;
  eveningStartHour: number;
  eveningDiscountPercent: number;
  schedulePreview: SchedulePreviewMode;
  combo: MorningComboConfig;
  qrPreset: QrPresetId;
  qrValue: string;
  qrSubtitle: string;
  onSignIn: () => void;
  onSignOut: () => void;
  onUpdateBrand: (brandName: string, tagline: string) => void;
  onChangeSeason: (seasonId: SeasonId) => void;
  onChangeAutoSlide: (seconds: number) => void;
  onToggleAutoRotateSpotlight: () => void;
  onUpdateSchedule: (patch: {
    smartScheduleEnabled?: boolean;
    eveningStartHour?: number;
    eveningDiscountPercent?: number;
  }) => void;
  onChangeSchedulePreview: (mode: SchedulePreviewMode) => void;
  onUpdateCombo: (patch: Partial<MorningComboConfig>) => void;
  onChangeQrPreset: (preset: QrPresetId) => void;
  onChangeQrValue: (val: string) => void;
  onChangeQrSubtitle: (val: string) => void;
  onClose: () => void;
  onToggleAvailable: (id: string) => void;
  onSaveItem: (item: TvMenuItem) => void;
  onDeleteItem: (id: string) => void;
  onCreateOrder: (
    orderNumber: string,
    guestLabel: string,
    items: OrderLineItem[]
  ) => void;
  onToggleOrderStatus: (orderId: string, nextStatus: 'preparing' | 'ready') => void;
  onDeleteOrder: (orderId: string) => void;
  onOpenStation: () => void;
  onOpenPanel: () => void;
  onResetSeason: () => void;
  onSaveStaff: (params: {
    email: string;
    displayName: string;
    role: StaffRole;
  }) => Promise<boolean>;
  onToggleStaffActive: (staffId: string, nextActive: boolean) => void;
  onChangeStaffRole: (staffId: string, role: StaffRole) => void;
  onDeleteStaff: (staffId: string) => void;
}

const SEASON_ORDER: SeasonId[] = ['spring', 'autumn', 'halloween', 'classic'];
const SLIDE_INTERVALS = [
  { label: 'Выкл', value: 0 },
  { label: '15 сек', value: 15 },
  { label: '25 сек', value: 25 },
  { label: '35 сек', value: 35 },
];

export function MenuEditorDrawer({
  open,
  user,
  authReady,
  accessRole,
  cloudConnected,
  staffMembers,
  securityNotice,
  onDismissSecurityNotice,
  brandName,
  tagline,
  season,
  items,
  orders,
  autoSlideSeconds,
  autoRotateSpotlight,
  smartScheduleEnabled,
  eveningStartHour,
  eveningDiscountPercent,
  schedulePreview,
  combo,
  qrPreset,
  qrValue,
  qrSubtitle,
  onSignIn,
  onSignOut,
  onUpdateBrand,
  onChangeSeason,
  onChangeAutoSlide,
  onToggleAutoRotateSpotlight,
  onUpdateSchedule,
  onChangeSchedulePreview,
  onUpdateCombo,
  onChangeQrPreset,
  onChangeQrValue,
  onChangeQrSubtitle,
  onClose,
  onToggleAvailable,
  onSaveItem,
  onDeleteItem,
  onCreateOrder,
  onToggleOrderStatus,
  onDeleteOrder,
  onOpenStation,
  onOpenPanel,
  onResetSeason,
  onSaveStaff,
  onToggleStaffActive,
  onChangeStaffRole,
  onDeleteStaff,
}: MenuEditorDrawerProps) {
  const [activeTab, setActiveTab] = useState<DrawerTab>('orders');

  // New Order form state
  const [nextOrderNum, setNextOrderNum] = useState('101');
  const [guestLabel, setGuestLabel] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [draftLines, setDraftLines] = useState<OrderLineItem[]>([]);

  // New Menu Item builder state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newSection, setNewSection] = useState<TvSectionId>('signatures');
  const [newName, setNewName] = useState('');
  const [newNote, setNewNote] = useState('');
  const [newSize, setNewSize] = useState('300 мл');
  const [newDualMode, setNewDualMode] = useState(false);
  const [newSinglePrice, setNewSinglePrice] = useState(390);
  const [newPrice250, setNewPrice250] = useState(290);
  const [newPrice350, setNewPrice350] = useState(360);
  const [newTag, setNewTag] = useState('');
  const [newTechCard, setNewTechCard] = useState<TechCard>({});

  // Editing existing item
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<TvMenuItem | null>(null);
  const [copiedLink, setCopiedLink] = useState<'barista' | 'station' | 'panel' | null>(null);

  // Staff access form state (owner only)
  const [staffEmail, setStaffEmail] = useState('');
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState<StaffRole>('barista');
  const [savingStaff, setSavingStaff] = useState(false);

  const isLocalPreview = !user;
  const canManageOrders = isLocalPreview || accessRole !== 'none';
  const canToggleStopList = isLocalPreview || accessRole !== 'none';
  const canEditMenuAndBrand =
    isLocalPreview || accessRole === 'owner' || accessRole === 'manager';
  const isOwner = accessRole === 'owner';

  const availableTabs = useMemo(() => {
    const tabs: Array<{ id: DrawerTab; label: string }> = [
      { id: 'orders', label: `Заказы (${orders.length})` },
      {
        id: 'menu',
        label: canEditMenuAndBrand ? 'Меню и цены' : 'Стоп-лист',
      },
    ];
    if (canEditMenuAndBrand) {
      tabs.push({ id: 'schedule', label: 'Расписание' });
      tabs.push({ id: 'brand', label: 'Бренд и экран' });
    }
    if (isOwner) {
      tabs.push({ id: 'access', label: 'Доступ и защита' });
    }
    return tabs;
  }, [orders.length, canEditMenuAndBrand, isOwner]);

  useEffect(() => {
    if (!availableTabs.some((t) => t.id === activeTab)) {
      setActiveTab('orders');
    }
  }, [availableTabs, activeTab]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!copiedLink) return;
    const t = window.setTimeout(() => setCopiedLink(null), 2000);
    return () => window.clearTimeout(t);
  }, [copiedLink]);

  if (!open) return null;

  const { theme } = season;
  const sections: TvSectionId[] = ['classics', 'signatures', 'filter_tea', 'pastry'];

  const addLineToOrder = (item: TvMenuItem, variant?: string) => {
    const resolvedVariant = variant ?? item.singleSize;
    setDraftLines((prev) => {
      const existingIdx = prev.findIndex(
        (l) => l.itemId === item.id && (l.variant ?? '') === (resolvedVariant ?? '') && !l.mods
      );
      if (existingIdx >= 0) {
        return prev.map((l, idx) =>
          idx === existingIdx ? { ...l, qty: Math.min(20, l.qty + 1) } : l
        );
      }
      if (prev.length >= 12) return prev;
      return [
        ...prev,
        {
          itemId: item.id,
          name: item.name,
          variant: resolvedVariant,
          qty: 1,
        },
      ];
    });
  };

  const updateDraftLineQty = (idx: number, delta: number) => {
    setDraftLines((prev) =>
      prev
        .map((l, i) => (i === idx ? { ...l, qty: l.qty + delta } : l))
        .filter((l) => l.qty > 0)
    );
  };

  const updateDraftLineMods = (idx: number, mods: string) => {
    setDraftLines((prev) =>
      prev.map((l, i) => (i === idx ? { ...l, mods } : l))
    );
  };

  const appendQuickMod = (idx: number, modText: string) => {
    setDraftLines((prev) =>
      prev.map((l, i) => {
        if (i !== idx) return l;
        const current = (l.mods ?? '').trim();
        if (current.toLowerCase().includes(modText.toLowerCase())) return l;
        const next = current ? `${current}, ${modText}` : modText;
        return { ...l, mods: next.slice(0, 100) };
      })
    );
  };

  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageOrders) return;
    if (!nextOrderNum.trim()) return;
    onCreateOrder(nextOrderNum.trim(), guestLabel.trim(), draftLines);
    const numeric = parseInt(nextOrderNum.replace(/\D/g, ''), 10);
    if (!Number.isNaN(numeric)) {
      setNextOrderNum(String(numeric + 1));
    }
    setGuestLabel('');
    setDraftLines([]);
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwner || savingStaff) return;
    setSavingStaff(true);
    try {
      const ok = await onSaveStaff({
        email: staffEmail,
        displayName: staffName,
        role: staffRole,
      });
      if (ok) {
        setStaffEmail('');
        setStaffName('');
      }
    } finally {
      setSavingStaff(false);
    }
  };

  const handleCreateMenuItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const id = `custom_${Date.now()}`;
    const hasTech =
      newTechCard.cupSize ||
      newTechCard.espresso ||
      newTechCard.milk ||
      newTechCard.syrup ||
      newTechCard.steps;
    const item: TvMenuItem = {
      id,
      section: newSection,
      name: newName.trim(),
      note: newNote.trim() || undefined,
      singleSize: newDualMode ? undefined : newSize.trim() || '300 мл',
      singlePrice: newDualMode ? undefined : newSinglePrice,
      price250: newDualMode ? newPrice250 : undefined,
      price350: newDualMode ? newPrice350 : undefined,
      tags: newTag.trim() ? [newTag.trim()] : undefined,
      techCard: hasTech ? { ...newTechCard } : undefined,
      available: true,
    };
    onSaveItem(item);
    setNewName('');
    setNewNote('');
    setNewTag('');
    setNewTechCard({});
    setShowAddForm(false);
  };

  const startEditItem = (item: TvMenuItem) => {
    setEditingItemId(item.id);
    const baseTech = resolveTechCard(item);
    setEditDraft({
      ...item,
      techCard: baseTech ? { ...baseTech } : {},
    });
  };

  const commitEditItem = () => {
    if (!editDraft || !editDraft.name.trim()) return;
    onSaveItem(editDraft);
    setEditingItemId(null);
    setEditDraft(null);
  };

  const baseOriginPath =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : '';
  const baristaUrl = `${baseOriginPath}?barista=1`;
  const stationUrl = `${baseOriginPath}?station=1`;
  const panelUrl = `${baseOriginPath}?panel=1`;

  const copyLink = async (type: 'barista' | 'station' | 'panel') => {
    const urlMap = {
      barista: baristaUrl,
      station: stationUrl,
      panel: panelUrl,
    };
    try {
      await navigator.clipboard.writeText(urlMap[type]);
      setCopiedLink(type);
    } catch {
      return;
    }
  };

  const availableOrderChoices = items.filter((item) => {
    if (!item.available) return false;
    const q = orderSearch.trim().toLowerCase();
    if (!q) return true;
    return item.name.toLowerCase().includes(q);
  });

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Пульт бариста и конструктор ТВ-меню"
    >
      <div
        className={`w-full max-w-xl h-full border-l shadow-2xl flex flex-col ${theme.drawerBg} ${theme.primaryText} ${theme.drawerBorder}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`px-6 py-4 border-b ${theme.rowBorder} flex items-center justify-between gap-4`}>
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-semibold truncate">
              Пульт бариста и конструктор
            </h2>
            <p className={`text-xs mt-0.5 flex items-center gap-1.5 ${theme.mutedText}`}>
              <Cloud className="w-3.5 h-3.5 shrink-0" />
              <span>
                {cloudConnected
                  ? 'Синхронизируется с ТВ в реальном времени'
                  : 'Локальный режим (войдите для облачной синхронизации)'}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть пульт"
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${theme.rowHover}`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cloud Auth & Device Links Strip */}
        <div className={`px-6 py-3 border-b ${theme.rowBorder} ${theme.drawerSubBg} space-y-2.5`}>
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {!authReady ? (
              <span className={`text-xs ${theme.mutedText}`}>Проверка доступа...</span>
            ) : user ? (
              <div className="flex items-center justify-between gap-3 w-full">
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{user.email}</p>
                  <p className={`text-[11px] ${accessRole !== 'none' ? theme.accentText : 'text-[#B84F4A] dark:text-[#E88C87]'}`}>
                    {accessRole === 'owner'
                      ? 'Владелец — полный доступ к сменам, меню и правам'
                      : accessRole === 'manager'
                        ? 'Старший бариста — заказы, меню, техкарты и расписание'
                        : accessRole === 'barista'
                          ? 'Бариста / кассир — заказы на кассе, техкарты и стоп-лист'
                          : 'Только просмотр (владелец ещё не выдал доступ этому аккаунту)'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onSignOut}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-medium shrink-0 ${theme.inputBg}`}
                >
                  <LogOut className="w-3 h-3" />
                  <span>Выйти</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3 w-full">
                <p className={`text-xs ${theme.mutedText}`}>
                  Войдите, чтобы отправлять заказы с кассы на ТВ и планшет бариста
                </p>
                <button
                  type="button"
                  onClick={onSignIn}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 ${theme.primaryButton}`}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Войти через Google</span>
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => copyLink('barista')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium shrink-0 ${theme.inputBg}`}
              title={baristaUrl}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>{copiedLink === 'barista' ? 'Скопировано' : 'Ссылка кассы'}</span>
            </button>
            <button
              type="button"
              onClick={() => copyLink('station')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium shrink-0 ${theme.inputBg}`}
              title={stationUrl}
            >
              <Coffee className="w-3.5 h-3.5" />
              <span>
                {copiedLink === 'station' ? 'Скопировано' : 'Ссылка у кофемашины'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => copyLink('panel')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium shrink-0 ${theme.inputBg}`}
              title={panelUrl}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>
                {copiedLink === 'panel' ? 'Скопировано' : 'Ссылка панели'}
              </span>
            </button>
            <div className="ml-auto flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenStation();
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-medium shrink-0 ${theme.inputBg}`}
              >
                <span>Техкарты</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPanel();
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold shrink-0 ${theme.primaryButton}`}
              >
                <span>Полная панель</span>
              </button>
            </div>
          </div>

          {securityNotice && (
            <div className={`rounded-lg border px-3 py-2 flex items-center justify-between gap-2 text-xs ${theme.surfaceCard}`}>
              <span className="font-medium text-[#B84F4A] dark:text-[#E88C87]">
                {securityNotice}
              </span>
              {onDismissSecurityNotice && (
                <button
                  type="button"
                  onClick={onDismissSecurityNotice}
                  className={`px-2 py-0.5 rounded border text-[11px] shrink-0 ${theme.inputBg}`}
                >
                  Ок
                </button>
              )}
            </div>
          )}
        </div>

        {/* Drawer Tabs */}
        <div className={`px-6 pt-3 pb-2 border-b ${theme.rowBorder} flex items-center gap-1.5 overflow-x-auto`}>
          {availableTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === t.id
                  ? theme.primaryButton
                  : `${theme.mutedText} hover:opacity-80`
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* TAB 1: ORDERS */}
          {activeTab === 'orders' && (
            <div className="space-y-5">
              {!canManageOrders && (
                <div className={`p-3.5 rounded-xl border text-xs ${theme.surfaceCard}`}>
                  <p className="font-semibold text-[#B84F4A] dark:text-[#E88C87]">
                    Этот Google-аккаунт не добавлен в список сотрудников.
                  </p>
                  <p className={`mt-1 ${theme.mutedText}`}>
                    Попросите владельца открыть «Пульт бариста → Доступ и защита» и добавить ваш email ({user?.email}).
                  </p>
                </div>
              )}
              <form
                onSubmit={handleSubmitOrder}
                className={`p-4 rounded-xl border ${theme.surfaceCard} space-y-3.5 ${
                  !canManageOrders ? 'opacity-50 pointer-events-none' : ''
                }`}
              >
                <span className={`block text-xs font-semibold ${theme.accentText}`}>
                  Новый заказ на ТВ и планшет кофемашины
                </span>
                <div className="grid grid-cols-12 gap-2.5">
                  <label className="col-span-4 block">
                    <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>Номер</span>
                    <input
                      type="text"
                      maxLength={16}
                      value={nextOrderNum}
                      onChange={(e) => setNextOrderNum(e.target.value)}
                      placeholder="101"
                      className={`w-full h-9 px-2.5 rounded-lg border text-sm font-mono tabular-nums ${theme.inputBg}`}
                    />
                  </label>
                  <label className="col-span-8 block">
                    <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                      Имя гостя (по желанию)
                    </span>
                    <input
                      type="text"
                      maxLength={40}
                      value={guestLabel}
                      onChange={(e) => setGuestLabel(e.target.value)}
                      placeholder="Например: Анна"
                      className={`w-full h-9 px-2.5 rounded-lg border text-sm ${theme.inputBg}`}
                    />
                  </label>
                </div>

                {/* Quick Drink Selector for Coffee Machine Tech Cards */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[11px] font-medium ${theme.mutedText}`}>
                      Выберите напитки (техкарты уйдут к кофемашине)
                    </span>
                    <input
                      type="text"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="Найти напиток..."
                      className={`w-36 h-7 px-2 rounded-md border text-[11px] ${theme.inputBg}`}
                    />
                  </div>

                  <div className="max-h-40 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-0.5">
                    {availableOrderChoices.map((item) => {
                      const isDual =
                        item.price250 !== undefined && item.price350 !== undefined;
                      if (isDual) {
                        return (
                          <div
                            key={item.id}
                            className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs ${theme.inputBg}`}
                          >
                            <span className="truncate font-medium">{item.name}</span>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => addLineToOrder(item, '250 мл')}
                                className={`px-1.5 py-0.5 rounded text-[11px] font-mono tabular-nums ${theme.primaryButton}`}
                              >
                                250
                              </button>
                              <button
                                type="button"
                                onClick={() => addLineToOrder(item, '350 мл')}
                                className={`px-1.5 py-0.5 rounded text-[11px] font-mono tabular-nums ${theme.primaryButton}`}
                              >
                                350
                              </button>
                            </div>
                          </div>
                        );
                      }
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => addLineToOrder(item)}
                          className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-xs text-left transition-opacity hover:opacity-85 ${theme.inputBg}`}
                        >
                          <span className="truncate font-medium">{item.name}</span>
                          <span className={`text-[10px] shrink-0 ${theme.mutedText}`}>
                            + {item.singleSize || '1 шт'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Selected Items in Ticket */}
                {draftLines.length > 0 && (
                  <div className={`rounded-lg border p-2.5 space-y-2 ${theme.drawerBg} ${theme.drawerBorder}`}>
                    <span className={`block text-[11px] font-semibold ${theme.accentText}`}>
                      В чеке ({draftLines.reduce((acc, l) => acc + l.qty, 0)} шт.)
                    </span>
                    {draftLines.map((line, idx) => (
                      <div key={`${line.itemId}_${line.variant ?? ''}_${idx}`} className="space-y-1.5 pb-2 border-b last:border-b-0 last:pb-0">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <span className="font-semibold">{line.name}</span>
                            {line.variant && (
                              <span className={`ml-1.5 font-mono text-[11px] ${theme.mutedText}`}>
                                · {line.variant}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => updateDraftLineQty(idx, -1)}
                              className={`w-6 h-6 rounded border flex items-center justify-center ${theme.inputBg}`}
                              aria-label="Уменьшить"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-5 text-center font-mono tabular-nums font-semibold">
                              {line.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateDraftLineQty(idx, 1)}
                              className={`w-6 h-6 rounded border flex items-center justify-center ${theme.inputBg}`}
                              aria-label="Увеличить"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <input
                            type="text"
                            maxLength={100}
                            value={line.mods ?? ''}
                            onChange={(e) => updateDraftLineMods(idx, e.target.value)}
                            placeholder="Модификатор (напр. овсяное, без льда)"
                            className={`flex-1 min-w-[140px] h-7 px-2 rounded border text-[11px] ${theme.inputBg}`}
                          />
                          {(['овсяное', 'без льда', 'декаф'] as const).map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => appendQuickMod(idx, m)}
                              className={`px-2 py-1 rounded border text-[10px] ${theme.inputBg}`}
                            >
                              +{m}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="submit"
                  className={`w-full h-9 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${theme.primaryButton}`}
                >
                  <Plus className="w-4 h-4" />
                  <span>Отправить на ТВ и кофемашину</span>
                </button>
              </form>

              <div>
                <h3 className={`text-xs font-semibold mb-2.5 ${theme.mutedText}`}>
                  Активная очередь на ТВ и у кофемашины
                </h3>

                {orders.length === 0 ? (
                  <p className={`text-xs py-8 text-center rounded-xl border ${theme.surfaceCard} ${theme.mutedText}`}>
                    Активных заказов нет. Когда касса добавит заказ, номера появятся на ТВ, а техкарты — на планшете у кофемашины.
                  </p>
                ) : (
                  <div className={`divide-y ${theme.rowBorder} rounded-xl border ${theme.surfaceCard} px-4`}>
                    {orders.map((ord) => (
                      <div key={ord.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-baseline gap-2">
                            <span className="font-mono tabular-nums text-base font-semibold">
                              №{ord.orderNumber}
                            </span>
                            {ord.guestLabel && (
                              <span className={`text-xs truncate ${theme.mutedText}`}>
                                · {ord.guestLabel}
                              </span>
                            )}
                          </div>
                          {ord.items && ord.items.length > 0 && (
                            <p className={`text-[11px] truncate mt-0.5 ${theme.primaryText}`}>
                              {ord.items
                                .map((l) => `${l.qty}× ${l.name}${l.variant ? ` (${l.variant})` : ''}`)
                                .join(', ')}
                            </p>
                          )}
                          <p
                            className={`text-[11px] font-medium mt-0.5 ${
                              ord.status === 'ready' ? theme.accentText : theme.mutedText
                            }`}
                          >
                            {ord.status === 'ready' ? 'Готов к выдаче' : 'Готовится у кофемашины'}
                          </p>
                        </div>

                        {canManageOrders && (
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                onToggleOrderStatus(
                                  ord.id,
                                  ord.status === 'ready' ? 'preparing' : 'ready'
                                )
                              }
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                ord.status === 'ready'
                                  ? `border ${theme.inputBg}`
                                  : theme.primaryButton
                              }`}
                            >
                              {ord.status === 'ready' ? 'В работу' : 'Готов!'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteOrder(ord.id)}
                              aria-label={`Выдан заказ ${ord.orderNumber}`}
                              className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium ${theme.inputBg} hover:opacity-80`}
                            >
                              Выдан
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: MENU BUILDER */}
          {activeTab === 'menu' && (
            <div className="space-y-5">
              {canEditMenuAndBrand ? (
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setShowAddForm((p) => !p)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold ${theme.primaryButton}`}
                  >
                    <Plus className="w-4 h-4" />
                    <span>{showAddForm ? 'Скрыть форму' : 'Добавить напиток или выпечку'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onResetSeason}
                    className={`inline-flex items-center gap-1.5 text-xs font-medium ${theme.mutedText} hover:opacity-80`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Сбросить сезон</span>
                  </button>
                </div>
              ) : (
                <p className={`text-xs ${theme.mutedText}`}>
                  В роли «Бариста / кассир» можно быстро включать и выключать стоп-лист позиций. Редактирование цен и удаление доступно старшему бариста или владельцу.
                </p>
              )}

              {canEditMenuAndBrand && showAddForm && (
                <form
                  onSubmit={handleCreateMenuItem}
                  className={`p-4 rounded-xl border ${theme.surfaceCard} space-y-3`}
                >
                  <span className={`block text-xs font-semibold ${theme.accentText}`}>
                    Новая позиция в раздел ({season.label})
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <label className="block">
                      <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>Раздел</span>
                      <select
                        value={newSection}
                        onChange={(e) => setNewSection(e.target.value as TvSectionId)}
                        className={`w-full h-9 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                      >
                        <option value="classics">{season.sectionTitles.classics}</option>
                        <option value="signatures">{season.sectionTitles.signatures}</option>
                        <option value="filter_tea">{season.sectionTitles.filter_tea}</option>
                        <option value="pastry">{season.sectionTitles.pastry}</option>
                      </select>
                    </label>
                    <label className="block">
                      <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>Название</span>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        placeholder="Например: Грушевый бамбл"
                        className={`w-full h-9 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                      />
                    </label>
                  </div>

                  <label className="block">
                    <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                      Описание / состав (по желанию)
                    </span>
                    <input
                      type="text"
                      maxLength={160}
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      placeholder="Свежая груша, эспрессо, пряный мёд"
                      className={`w-full h-9 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                    />
                  </label>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <label className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newDualMode}
                        onChange={(e) => setNewDualMode(e.target.checked)}
                        className={`w-4 h-4 rounded ${theme.checkboxAccent}`}
                      />
                      <span>Два объёма (250 / 350 мл)</span>
                    </label>
                    <input
                      type="text"
                      maxLength={32}
                      value={newTag}
                      onChange={(e) => setNewTag(e.target.value)}
                      placeholder="Метка: Без кофеина"
                      className={`w-40 h-8 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                    />
                  </div>

                  {newDualMode ? (
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="block">
                        <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>Цена 250 мл</span>
                        <input
                          type="number"
                          min={0}
                          step={10}
                          value={newPrice250}
                          onChange={(e) => setNewPrice250(Number(e.target.value) || 0)}
                          className={`w-full h-9 px-2.5 rounded-lg border text-xs font-mono tabular-nums ${theme.inputBg}`}
                        />
                      </label>
                      <label className="block">
                        <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>Цена 350 мл</span>
                        <input
                          type="number"
                          min={0}
                          step={10}
                          value={newPrice350}
                          onChange={(e) => setNewPrice350(Number(e.target.value) || 0)}
                          className={`w-full h-9 px-2.5 rounded-lg border text-xs font-mono tabular-nums ${theme.inputBg}`}
                        />
                      </label>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="block">
                        <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>Объём / вес</span>
                        <input
                          type="text"
                          maxLength={32}
                          value={newSize}
                          onChange={(e) => setNewSize(e.target.value)}
                          placeholder="300 мл"
                          className={`w-full h-9 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                        />
                      </label>
                      <label className="block">
                        <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>Цена (₽)</span>
                        <input
                          type="number"
                          min={0}
                          step={10}
                          value={newSinglePrice}
                          onChange={(e) => setNewSinglePrice(Number(e.target.value) || 0)}
                          className={`w-full h-9 px-2.5 rounded-lg border text-xs font-mono tabular-nums ${theme.inputBg}`}
                        />
                      </label>
                    </div>
                  )}

                  <div className={`pt-2 border-t ${theme.rowBorder} space-y-2`}>
                    <span className={`block text-[11px] font-semibold ${theme.accentText}`}>
                      Техкарта для планшета у кофемашины (по желанию)
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        maxLength={40}
                        value={newTechCard.cupSize ?? ''}
                        onChange={(e) =>
                          setNewTechCard({ ...newTechCard, cupSize: e.target.value })
                        }
                        placeholder="Стакан: 350 мл, лёд 120 г"
                        className={`w-full h-8 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                      />
                      <input
                        type="text"
                        maxLength={80}
                        value={newTechCard.espresso ?? ''}
                        onChange={(e) =>
                          setNewTechCard({ ...newTechCard, espresso: e.target.value })
                        }
                        placeholder="Основа: двойной эспрессо 36 г"
                        className={`w-full h-8 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                      />
                      <input
                        type="text"
                        maxLength={80}
                        value={newTechCard.milk ?? ''}
                        onChange={(e) =>
                          setNewTechCard({ ...newTechCard, milk: e.target.value })
                        }
                        placeholder="Молоко/вода: 180 мл, 60 °C"
                        className={`w-full h-8 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                      />
                      <input
                        type="text"
                        maxLength={100}
                        value={newTechCard.syrup ?? ''}
                        onChange={(e) =>
                          setNewTechCard({ ...newTechCard, syrup: e.target.value })
                        }
                        placeholder="Сироп/добавки: пюре груши 25 г"
                        className={`w-full h-8 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                      />
                    </div>
                    <input
                      type="text"
                      maxLength={400}
                      value={newTechCard.steps ?? ''}
                      onChange={(e) =>
                        setNewTechCard({ ...newTechCard, steps: e.target.value })
                      }
                      placeholder="Шаги: 1. Налить пюре... 2. Влить эспрессо..."
                      className={`w-full h-8 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                    />
                  </div>

                  <button
                    type="submit"
                    className={`w-full h-9 rounded-lg text-xs font-semibold ${theme.primaryButton}`}
                  >
                    Сохранить на экран
                  </button>
                </form>
              )}

              <div className="space-y-5">
                {sections.map((sec) => {
                  const secItems = items.filter((i) => i.section === sec);
                  return (
                    <div key={sec}>
                      <h3 className={`text-xs font-semibold pb-2 border-b ${theme.rowBorder} ${theme.mutedText}`}>
                        {season.sectionTitles[sec]}
                      </h3>
                      <div className={`divide-y ${theme.rowBorder}`}>
                        {secItems.map((item) => {
                          const isEditing = editingItemId === item.id && editDraft;
                          const isDual = item.price250 !== undefined && item.price350 !== undefined;

                          if (isEditing && editDraft) {
                            return (
                              <div key={item.id} className="py-3 space-y-2.5">
                                <input
                                  type="text"
                                  maxLength={80}
                                  value={editDraft.name}
                                  onChange={(e) =>
                                    setEditDraft({ ...editDraft, name: e.target.value })
                                  }
                                  className={`w-full h-8 px-2.5 rounded border text-xs font-semibold ${theme.inputBg}`}
                                />
                                <input
                                  type="text"
                                  maxLength={160}
                                  value={editDraft.note ?? ''}
                                  onChange={(e) =>
                                    setEditDraft({ ...editDraft, note: e.target.value })
                                  }
                                  placeholder="Описание или состав"
                                  className={`w-full h-8 px-2.5 rounded border text-xs ${theme.inputBg}`}
                                />
                                <div className={`pt-2 border-t ${theme.rowBorder} space-y-1.5`}>
                                  <span className={`block text-[11px] font-medium ${theme.mutedText}`}>
                                    Техкарта (для кофемашины)
                                  </span>
                                  <div className="grid grid-cols-2 gap-1.5">
                                    <input
                                      type="text"
                                      maxLength={40}
                                      value={editDraft.techCard?.cupSize ?? ''}
                                      onChange={(e) =>
                                        setEditDraft({
                                          ...editDraft,
                                          techCard: {
                                            ...editDraft.techCard,
                                            cupSize: e.target.value,
                                          },
                                        })
                                      }
                                      placeholder="Подача / стакан"
                                      className={`w-full h-8 px-2 rounded border text-xs ${theme.inputBg}`}
                                    />
                                    <input
                                      type="text"
                                      maxLength={80}
                                      value={editDraft.techCard?.espresso ?? ''}
                                      onChange={(e) =>
                                        setEditDraft({
                                          ...editDraft,
                                          techCard: {
                                            ...editDraft.techCard,
                                            espresso: e.target.value,
                                          },
                                        })
                                      }
                                      placeholder="Основа / эспрессо"
                                      className={`w-full h-8 px-2 rounded border text-xs ${theme.inputBg}`}
                                    />
                                    <input
                                      type="text"
                                      maxLength={80}
                                      value={editDraft.techCard?.milk ?? ''}
                                      onChange={(e) =>
                                        setEditDraft({
                                          ...editDraft,
                                          techCard: {
                                            ...editDraft.techCard,
                                            milk: e.target.value,
                                          },
                                        })
                                      }
                                      placeholder="Молоко / вода"
                                      className={`w-full h-8 px-2 rounded border text-xs ${theme.inputBg}`}
                                    />
                                    <input
                                      type="text"
                                      maxLength={100}
                                      value={editDraft.techCard?.syrup ?? ''}
                                      onChange={(e) =>
                                        setEditDraft({
                                          ...editDraft,
                                          techCard: {
                                            ...editDraft.techCard,
                                            syrup: e.target.value,
                                          },
                                        })
                                      }
                                      placeholder="Сироп / добавки"
                                      className={`w-full h-8 px-2 rounded border text-xs ${theme.inputBg}`}
                                    />
                                  </div>
                                  <input
                                    type="text"
                                    maxLength={400}
                                    value={editDraft.techCard?.steps ?? ''}
                                    onChange={(e) =>
                                      setEditDraft({
                                        ...editDraft,
                                        techCard: {
                                          ...editDraft.techCard,
                                          steps: e.target.value,
                                        },
                                      })
                                    }
                                    placeholder="Шаги приготовления"
                                    className={`w-full h-8 px-2 rounded border text-xs ${theme.inputBg}`}
                                  />
                                </div>

                                <div className="flex items-center gap-2">
                                  {isDual ? (
                                    <>
                                      <input
                                        type="number"
                                        min={0}
                                        step={10}
                                        value={editDraft.price250 ?? 0}
                                        onChange={(e) =>
                                          setEditDraft({
                                            ...editDraft,
                                            price250: Number(e.target.value) || 0,
                                          })
                                        }
                                        className={`w-20 h-8 px-2 rounded border text-xs font-mono tabular-nums ${theme.inputBg}`}
                                      />
                                      <input
                                        type="number"
                                        min={0}
                                        step={10}
                                        value={editDraft.price350 ?? 0}
                                        onChange={(e) =>
                                          setEditDraft({
                                            ...editDraft,
                                            price350: Number(e.target.value) || 0,
                                          })
                                        }
                                        className={`w-20 h-8 px-2 rounded border text-xs font-mono tabular-nums ${theme.inputBg}`}
                                      />
                                    </>
                                  ) : (
                                    <>
                                      <input
                                        type="text"
                                        maxLength={32}
                                        value={editDraft.singleSize ?? ''}
                                        onChange={(e) =>
                                          setEditDraft({ ...editDraft, singleSize: e.target.value })
                                        }
                                        placeholder="300 мл"
                                        className={`w-24 h-8 px-2 rounded border text-xs ${theme.inputBg}`}
                                      />
                                      <input
                                        type="number"
                                        min={0}
                                        step={10}
                                        value={editDraft.singlePrice ?? 0}
                                        onChange={(e) =>
                                          setEditDraft({
                                            ...editDraft,
                                            singlePrice: Number(e.target.value) || 0,
                                          })
                                        }
                                        className={`w-20 h-8 px-2 rounded border text-xs font-mono tabular-nums ${theme.inputBg}`}
                                      />
                                    </>
                                  )}
                                  <button
                                    type="button"
                                    onClick={commitEditItem}
                                    className={`ml-auto px-3 h-8 rounded text-xs font-semibold inline-flex items-center gap-1 ${theme.primaryButton}`}
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    <span>Ок</span>
                                  </button>
                                </div>
                              </div>
                            );
                          }

                          return (
                            <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                <p
                                  className={`text-sm font-medium truncate ${
                                    item.available ? '' : 'line-through opacity-50'
                                  }`}
                                >
                                  {item.name}
                                </p>
                                <button
                                  type="button"
                                  disabled={!canToggleStopList}
                                  onClick={() => onToggleAvailable(item.id)}
                                  className={`text-xs mt-0.5 font-medium ${
                                    !canToggleStopList ? 'opacity-50 cursor-not-allowed' : ''
                                  } ${
                                    item.available ? theme.accentText : 'text-[#B84F4A] dark:text-[#E88C87]'
                                  }`}
                                >
                                  {item.available ? 'В наличии' : 'В стоп-листе'}
                                </button>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="font-mono tabular-nums text-xs font-medium mr-1.5">
                                  {isDual
                                    ? `${item.price250}/${item.price350} ₽`
                                    : `${item.singlePrice ?? 0} ₽`}
                                </span>
                                {canEditMenuAndBrand && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => startEditItem(item)}
                                      aria-label={`Редактировать ${item.name}`}
                                      className={`w-8 h-8 rounded-md flex items-center justify-center ${theme.rowHover}`}
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onDeleteItem(item.id)}
                                      aria-label={`Удалить ${item.name}`}
                                      className="w-8 h-8 rounded-md flex items-center justify-center text-[#B84F4A] hover:bg-black/5 dark:hover:bg-white/5"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: SMART SCHEDULE & COMBO */}
          {activeTab === 'schedule' && (
            <div className="space-y-5">
              <div className={`p-4 rounded-xl border ${theme.surfaceCard} space-y-3`}>
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <span className={`block text-xs font-semibold ${theme.accentText}`}>
                      Умное расписание по времени суток
                    </span>
                    <span className={`block text-[11px] mt-0.5 ${theme.mutedText}`}>
                      Утро 08–11: акцент на комбо · Вечер: скидка на выпечку и декаф
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={smartScheduleEnabled}
                    onChange={(e) =>
                      onUpdateSchedule({ smartScheduleEnabled: e.target.checked })
                    }
                    className={`w-4 h-4 rounded ${theme.checkboxAccent}`}
                  />
                </label>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <label className="block">
                    <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                      Начало вечера (час)
                    </span>
                    <input
                      type="number"
                      min={12}
                      max={23}
                      value={eveningStartHour}
                      onChange={(e) =>
                        onUpdateSchedule({
                          eveningStartHour: Math.min(23, Math.max(12, Number(e.target.value) || 19)),
                        })
                      }
                      className={`w-full h-9 px-2.5 rounded-lg border text-xs font-mono tabular-nums ${theme.inputBg}`}
                    />
                  </label>
                  <label className="block">
                    <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                      Вечерняя скидка на выпечку (%)
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={90}
                      step={5}
                      value={eveningDiscountPercent}
                      onChange={(e) =>
                        onUpdateSchedule({
                          eveningDiscountPercent: Math.min(
                            90,
                            Math.max(0, Number(e.target.value) || 0)
                          ),
                        })
                      }
                      className={`w-full h-9 px-2.5 rounded-lg border text-xs font-mono tabular-nums ${theme.inputBg}`}
                    />
                  </label>
                </div>

                <div>
                  <span className={`block text-[11px] mb-1.5 ${theme.mutedText}`}>
                    Предпросмотр режима на экране (для проверки)
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: 'auto', label: 'Авто' },
                        { id: 'morning', label: 'Утро 09:00' },
                        { id: 'day', label: 'День 14:00' },
                        { id: 'evening', label: 'Вечер 20:00' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onChangeSchedulePreview(m.id)}
                        className={`px-2 py-1.5 rounded-lg text-[11px] font-medium border ${
                          schedulePreview === m.id
                            ? theme.primaryButton + ' border-transparent'
                            : `${theme.inputBg} ${theme.primaryText}`
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className={`p-4 rounded-xl border ${theme.surfaceCard} space-y-3`}>
                <span className={`block text-xs font-semibold ${theme.accentText}`}>
                  Утренний комбо
                </span>
                <label className="block">
                  <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>Название комбо</span>
                  <input
                    type="text"
                    maxLength={100}
                    value={combo.title}
                    onChange={(e) => onUpdateCombo({ title: e.target.value })}
                    className={`w-full h-9 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                  />
                </label>
                <label className="block">
                  <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>Описание</span>
                  <input
                    type="text"
                    maxLength={220}
                    value={combo.description}
                    onChange={(e) => onUpdateCombo({ description: e.target.value })}
                    className={`w-full h-9 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                  />
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <label className="block col-span-1">
                    <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>Часы</span>
                    <input
                      type="text"
                      maxLength={60}
                      value={combo.hours}
                      onChange={(e) => onUpdateCombo({ hours: e.target.value })}
                      className={`w-full h-9 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                    />
                  </label>
                  <label className="block">
                    <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>Цена комбо</span>
                    <input
                      type="number"
                      min={0}
                      step={10}
                      value={combo.price}
                      onChange={(e) => onUpdateCombo({ price: Number(e.target.value) || 0 })}
                      className={`w-full h-9 px-2.5 rounded-lg border text-xs font-mono tabular-nums ${theme.inputBg}`}
                    />
                  </label>
                  <label className="block">
                    <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>Обычная цена</span>
                    <input
                      type="number"
                      min={0}
                      step={10}
                      value={combo.regularPrice}
                      onChange={(e) =>
                        onUpdateCombo({ regularPrice: Number(e.target.value) || 0 })
                      }
                      className={`w-full h-9 px-2.5 rounded-lg border text-xs font-mono tabular-nums ${theme.inputBg}`}
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: BRAND & SCREEN */}
          {activeTab === 'brand' && (
            <div className="space-y-5">
              {/* Brand Name */}
              <div className={`p-4 rounded-xl border ${theme.surfaceCard} space-y-3`}>
                <span className={`block text-xs font-semibold ${theme.accentText}`}>
                  Брендинг кофейни
                </span>
                <label className="block">
                  <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                    Название кофейни в шапке экрана
                  </span>
                  <input
                    type="text"
                    maxLength={60}
                    value={brandName}
                    onChange={(e) => onUpdateBrand(e.target.value, tagline)}
                    placeholder="Кромка"
                    className={`w-full h-9 px-2.5 rounded-lg border text-sm font-medium ${theme.inputBg}`}
                  />
                </label>
                <label className="block">
                  <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                    Подпись и часы работы внизу экрана
                  </span>
                  <input
                    type="text"
                    maxLength={100}
                    value={tagline}
                    onChange={(e) => onUpdateBrand(brandName, e.target.value)}
                    placeholder="08:00–22:00"
                    className={`w-full h-9 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                  />
                </label>
              </div>

              {/* Season Theme */}
              <div>
                <span className={`block text-xs font-semibold mb-2 ${theme.accentText}`}>
                  Сезонное оформление экрана
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {SEASON_ORDER.map((sid) => {
                    const active = season.id === sid;
                    return (
                      <button
                        key={sid}
                        type="button"
                        onClick={() => onChangeSeason(sid)}
                        className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                          active
                            ? theme.primaryButton + ' border-transparent'
                            : `${theme.inputBg} ${theme.primaryText}`
                        }`}
                      >
                        {SEASONS[sid].label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* TV Slideshow */}
              <div className={`p-4 rounded-xl border ${theme.surfaceCard} space-y-3`}>
                <span className={`block text-xs font-semibold ${theme.accentText}`}>
                  Автопереключение слайдов ТВ
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {SLIDE_INTERVALS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onChangeAutoSlide(opt.value)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        autoSlideSeconds === opt.value
                          ? theme.primaryButton + ' border-transparent'
                          : `${theme.inputBg} ${theme.primaryText}`
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <label className="flex items-center gap-2.5 text-xs font-medium cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={autoRotateSpotlight}
                    onChange={onToggleAutoRotateSpotlight}
                    className={`w-4 h-4 rounded ${theme.checkboxAccent}`}
                  />
                  <span>Автосмена фото-акцента на главном экране</span>
                </label>
              </div>

              {/* Guest QR Code */}
              <div className={`p-4 rounded-xl border ${theme.surfaceCard} space-y-3`}>
                <span className={`block text-xs font-semibold ${theme.accentText}`}>
                  QR-код для гостей в углу экрана
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['kbzhu', 'wifi', 'tips', 'hidden'] as const).map((pid) => {
                    const label = pid === 'hidden' ? 'Скрыть' : QR_PRESETS[pid].label;
                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => onChangeQrPreset(pid)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors truncate ${
                          qrPreset === pid
                            ? theme.primaryButton + ' border-transparent'
                            : `${theme.inputBg} ${theme.primaryText}`
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                {qrPreset !== 'hidden' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <label className="block">
                      <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                        Ссылка или строка Wi-Fi
                      </span>
                      <input
                        type="text"
                        maxLength={250}
                        value={qrValue}
                        onChange={(e) => onChangeQrValue(e.target.value)}
                        placeholder={QR_PRESETS[qrPreset].placeholder}
                        className={`w-full h-9 px-2.5 rounded-lg border text-xs font-mono ${theme.inputBg}`}
                      />
                    </label>
                    <label className="block">
                      <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                        Подпись рядом с QR
                      </span>
                      <input
                        type="text"
                        maxLength={140}
                        value={qrSubtitle}
                        onChange={(e) => onChangeQrSubtitle(e.target.value)}
                        placeholder={QR_PRESETS[qrPreset].subtitle}
                        className={`w-full h-9 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                      />
                    </label>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: MULTI-STAFF ACCESS & SECURITY (OWNER ONLY) */}
          {activeTab === 'access' && isOwner && (
            <div className="space-y-5">
              <form
                onSubmit={handleAddStaff}
                className={`p-4 rounded-xl border ${theme.surfaceCard} space-y-3`}
              >
                <div className="flex items-center gap-2">
                  <UserPlus className={`w-4 h-4 ${theme.accentText}`} />
                  <span className={`text-xs font-semibold ${theme.accentText}`}>
                    Добавить бариста или кассира по Google-почте
                  </span>
                </div>
                <p className={`text-[11px] leading-relaxed ${theme.mutedText}`}>
                  Сотрудник входит на кассе или у кофемашины со своим личным Google-аккаунтом. Передавать пароль владельца не нужно.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                      Google-почта сотрудника
                    </span>
                    <input
                      type="email"
                      required
                      maxLength={120}
                      value={staffEmail}
                      onChange={(e) => setStaffEmail(e.target.value)}
                      placeholder="anna.barista@gmail.com"
                      className={`w-full h-9 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                    />
                  </label>
                  <label className="block">
                    <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                      Имя или смена
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={60}
                      value={staffName}
                      onChange={(e) => setStaffName(e.target.value)}
                      placeholder="Анна (утренняя смена)"
                      className={`w-full h-9 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                    />
                  </label>
                </div>

                <div>
                  <span className={`block text-[11px] mb-1.5 ${theme.mutedText}`}>
                    Уровень прав
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setStaffRole('barista')}
                      className={`p-2.5 rounded-lg border text-left transition-colors ${
                        staffRole === 'barista'
                          ? `${theme.primaryButton} border-transparent`
                          : `${theme.inputBg} ${theme.primaryText}`
                      }`}
                    >
                      <span className="block text-xs font-semibold">Бариста / кассир</span>
                      <span className="block text-[11px] opacity-80 mt-0.5">
                        Заказы на кассе, техкарты у машины и стоп-лист
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStaffRole('manager')}
                      className={`p-2.5 rounded-lg border text-left transition-colors ${
                        staffRole === 'manager'
                          ? `${theme.primaryButton} border-transparent`
                          : `${theme.inputBg} ${theme.primaryText}`
                      }`}
                    >
                      <span className="block text-xs font-semibold">Старший бариста</span>
                      <span className="block text-[11px] opacity-80 mt-0.5">
                        Всё выше + цены, позиции меню, техкарты и экран
                      </span>
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingStaff}
                  className={`w-full h-9 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${theme.primaryButton} ${
                    savingStaff ? 'opacity-60' : ''
                  }`}
                >
                  <Plus className="w-4 h-4" />
                  <span>{savingStaff ? 'Сохранение...' : 'Выдать доступ сотруднику'}</span>
                </button>
              </form>

              <div>
                <h3 className={`text-xs font-semibold mb-2.5 ${theme.mutedText}`}>
                  Команда с доступом ({staffMembers.length})
                </h3>
                {staffMembers.length === 0 ? (
                  <p className={`text-xs py-6 text-center rounded-xl border ${theme.surfaceCard} ${theme.mutedText}`}>
                    Пока добавлен только владелец. Добавьте бариста или кассира в форме выше.
                  </p>
                ) : (
                  <div className={`divide-y ${theme.rowBorder} rounded-xl border ${theme.surfaceCard} px-4`}>
                    {staffMembers.map((member) => (
                      <div key={member.id} className="py-3 space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-semibold truncate ${
                                member.active ? '' : 'line-through opacity-55'
                              }`}
                            >
                              {member.displayName}
                            </p>
                            <p className={`text-[11px] font-mono truncate ${theme.mutedText}`}>
                              {member.email}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => onToggleStaffActive(member.id, !member.active)}
                              className={`px-2.5 py-1 rounded-md border text-[11px] font-medium ${theme.inputBg}`}
                            >
                              {member.active ? 'Приостановить' : 'Включить'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteStaff(member.id)}
                              aria-label={`Удалить доступ ${member.displayName}`}
                              className="w-7 h-7 rounded-md flex items-center justify-center text-[#B84F4A] hover:bg-black/5 dark:hover:bg-white/5"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className={member.active ? theme.accentText : 'text-[#B84F4A] dark:text-[#E88C87]'}>
                            {member.active ? 'Доступ активен' : 'Доступ приостановлен'}
                          </span>
                          <select
                            value={member.role}
                            onChange={(e) =>
                              onChangeStaffRole(member.id, e.target.value as StaffRole)
                            }
                            aria-label={`Роль для ${member.displayName}`}
                            className={`h-7 px-2 rounded border text-[11px] ${theme.inputBg}`}
                          >
                            <option value="barista">Бариста / кассир</option>
                            <option value="manager">Старший бариста</option>
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className={`p-4 rounded-xl border ${theme.surfaceCard} space-y-2`}>
                <div className="flex items-center gap-2">
                  <ShieldCheck className={`w-4 h-4 ${theme.accentText}`} />
                  <span className={`text-xs font-semibold ${theme.accentText}`}>
                    Активная защита от спама и взлома
                  </span>
                </div>
                <ul className={`text-[11px] space-y-1.5 leading-relaxed ${theme.mutedText}`}>
                  <li>• Строгие правила базы данных: изменение цен и удаление позиций закрыты для роли «Бариста», списки email скрыты от посторонних.</li>
                  <li>• Ограничение частоты запросов на сервере и в клиенте защищает кассу от флуда, повторных кликов и перебора.</li>
                  <li>• Серверные заголовки безопасности и блокировка сканер-запросов (.env, .git, обход путей) + фильтрация ссылок в QR-кодах.</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
