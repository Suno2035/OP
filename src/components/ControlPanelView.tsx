import { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clock,
  Coffee,
  Copy,
  ExternalLink,
  LayoutGrid,
  LogIn,
  LogOut,
  Minus,
  Monitor,
  Palette,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Trash2,
  UserPlus,
  UtensilsCrossed,
} from 'lucide-react';
import {
  AddonItem,
  MorningComboConfig,
  QR_PRESETS,
  QrPresetId,
  SEASONS,
  SeasonConfig,
  SeasonContentOverride,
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
import { ImageWithFallback } from './ImageWithFallback';
import { SchedulePreviewMode } from './MenuEditorDrawer';
import { PhotoPickerField } from './PhotoPickerField';
import { QrGuestBlock } from './QrGuestBlock';

type PanelSection =
  | 'overview'
  | 'orders'
  | 'menu'
  | 'schedule'
  | 'brand'
  | 'access';

interface ControlPanelViewProps {
  brandName: string;
  tagline: string;
  season: SeasonConfig;
  items: TvMenuItem[];
  orders: CloudOrderTicket[];
  darkScreen: boolean;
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
  user: User | null;
  authReady: boolean;
  accessRole: AccessRole;
  cloudConnected: boolean;
  staffMembers: CloudStaffMember[];
  securityNotice?: string | null;
  onDismissSecurityNotice?: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onToggleDark: () => void;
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
  onUpdateSeasonContent: (patch: Partial<SeasonContentOverride>) => void;
  onChangeQrPreset: (preset: QrPresetId) => void;
  onChangeQrValue: (val: string) => void;
  onChangeQrSubtitle: (val: string) => void;
  onToggleAvailable: (id: string) => void;
  onSaveItem: (item: TvMenuItem) => void;
  onMoveItem: (id: string, direction: 'up' | 'down') => void;
  onDeleteItem: (id: string) => void;
  onCreateOrder: (
    orderNumber: string,
    guestLabel: string,
    items: OrderLineItem[]
  ) => void;
  onToggleOrderStatus: (orderId: string, nextStatus: 'preparing' | 'ready') => void;
  onDeleteOrder: (orderId: string) => void;
  onResetSeason: () => void;
  onSaveStaff: (params: {
    email: string;
    displayName: string;
    role: StaffRole;
  }) => Promise<boolean>;
  onToggleStaffActive: (staffId: string, nextActive: boolean) => void;
  onChangeStaffRole: (staffId: string, role: StaffRole) => void;
  onDeleteStaff: (staffId: string) => void;
  onSwitchToTv: () => void;
  onSwitchToStation: () => void;
  onOpenQuickDrawer: () => void;
}

const SEASON_ORDER: SeasonId[] = ['spring', 'autumn', 'halloween', 'classic'];
const SLIDE_INTERVALS = [
  { label: 'Выкл', value: 0 },
  { label: '15 сек', value: 15 },
  { label: '25 сек', value: 25 },
  { label: '35 сек', value: 35 },
];

export function ControlPanelView({
  brandName,
  tagline,
  season,
  items,
  orders,
  darkScreen,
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
  user,
  authReady,
  accessRole,
  cloudConnected,
  staffMembers,
  securityNotice,
  onDismissSecurityNotice,
  onSignIn,
  onSignOut,
  onToggleDark,
  onUpdateBrand,
  onChangeSeason,
  onChangeAutoSlide,
  onToggleAutoRotateSpotlight,
  onUpdateSchedule,
  onChangeSchedulePreview,
  onUpdateCombo,
  onUpdateSeasonContent,
  onChangeQrPreset,
  onChangeQrValue,
  onChangeQrSubtitle,
  onToggleAvailable,
  onSaveItem,
  onMoveItem,
  onDeleteItem,
  onCreateOrder,
  onToggleOrderStatus,
  onDeleteOrder,
  onResetSeason,
  onSaveStaff,
  onToggleStaffActive,
  onChangeStaffRole,
  onDeleteStaff,
  onSwitchToTv,
  onSwitchToStation,
  onOpenQuickDrawer,
}: ControlPanelViewProps) {
  const [section, setSection] = useState<PanelSection>('overview');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Order form
  const [nextOrderNum, setNextOrderNum] = useState('101');
  const [guestLabel, setGuestLabel] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [draftLines, setDraftLines] = useState<OrderLineItem[]>([]);

  // Menu filter & builder
  const [menuSearch, setMenuSearch] = useState('');
  const [menuFilter, setMenuFilter] = useState<TvSectionId | 'all'>('all');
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
  const [newImage, setNewImage] = useState('');
  const [newSpotlight, setNewSpotlight] = useState(false);
  const [newTechCard, setNewTechCard] = useState<TechCard>({});
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<TvMenuItem | null>(null);
  const [editTagsText, setEditTagsText] = useState('');

  // Staff form (owner only)
  const [staffEmail, setStaffEmail] = useState('');
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState<StaffRole>('barista');
  const [savingStaff, setSavingStaff] = useState(false);

  const { theme } = season;
  const isLocalPreview = !user;
  const canManageOrders = isLocalPreview || accessRole !== 'none';
  const canToggleStopList = isLocalPreview || accessRole !== 'none';
  const canEditMenuAndBrand =
    isLocalPreview || accessRole === 'owner' || accessRole === 'manager';
  const isOwner = accessRole === 'owner';

  const roleTitle =
    accessRole === 'owner'
      ? 'Владелец'
      : accessRole === 'manager'
        ? 'Старший бариста'
        : accessRole === 'barista'
          ? 'Бариста / кассир'
          : user
            ? 'Без прав доступа'
            : 'Локальный режим';

  const navItems = useMemo(() => {
    const list: Array<{
      id: PanelSection;
      label: string;
      icon: typeof LayoutGrid;
    }> = [
      { id: 'overview', label: 'Обзор и ссылки', icon: LayoutGrid },
      { id: 'orders', label: `Касса и заказы (${orders.length})`, icon: ShoppingBag },
      {
        id: 'menu',
        label: canEditMenuAndBrand ? 'Меню, цены и техкарты' : 'Стоп-лист позиций',
        icon: UtensilsCrossed,
      },
    ];
    if (canEditMenuAndBrand) {
      list.push({ id: 'schedule', label: 'Расписание и комбо', icon: Clock });
      list.push({ id: 'brand', label: 'Экран ТВ, бренд и QR', icon: Palette });
    }
    if (isOwner) {
      list.push({ id: 'access', label: 'Доступ и защита', icon: ShieldCheck });
    }
    return list;
  }, [orders.length, canEditMenuAndBrand, isOwner]);

  useEffect(() => {
    if (!navItems.some((n) => n.id === section)) {
      setSection('overview');
    }
  }, [navItems, section]);

  useEffect(() => {
    if (!copiedId) return;
    const t = window.setTimeout(() => setCopiedId(null), 2000);
    return () => window.clearTimeout(t);
  }, [copiedId]);

  const baseOriginPath =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : '';

  const screenLinks = [
    {
      id: 'tv',
      title: 'Главный ТВ-экран меню',
      subtitle: 'Висит над баром для гостей. Автоскрытие кнопок и смена слайдов.',
      url: baseOriginPath || '/',
      icon: Monitor,
      openHandler: onSwitchToTv,
    },
    {
      id: 'barista',
      title: 'Быстрый пульт кассы',
      subtitle: 'Удобно открыть на телефоне или планшете у кассы для приёма заказов.',
      url: `${baseOriginPath}?barista=1`,
      icon: Smartphone,
      openHandler: onOpenQuickDrawer,
    },
    {
      id: 'station',
      title: 'Планшет у кофемашины',
      subtitle: 'Показывает чеки из кассы с пошаговыми техкартами и граммовками.',
      url: `${baseOriginPath}?station=1`,
      icon: Coffee,
      openHandler: onSwitchToStation,
    },
    {
      id: 'panel',
      title: 'Панель управления (эта ссылка)',
      subtitle: 'Полный центр управления для владельца и старшего бариста.',
      url: `${baseOriginPath}?panel=1`,
      icon: LayoutGrid,
      openHandler: undefined,
    },
  ];

  const copyLink = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
    } catch {
      return;
    }
  };

  const stopListCount = useMemo(
    () => items.filter((i) => !i.available).length,
    [items]
  );
  const preparingCount = useMemo(
    () => orders.filter((o) => o.status === 'preparing').length,
    [orders]
  );
  const readyCount = useMemo(
    () => orders.filter((o) => o.status === 'ready').length,
    [orders]
  );

  const availableOrderChoices = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return items.filter((item) => {
      if (!item.available) return false;
      if (!q) return true;
      return item.name.toLowerCase().includes(q);
    });
  }, [items, orderSearch]);

  const filteredMenuItems = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    return items.filter((item) => {
      if (menuFilter !== 'all' && item.section !== menuFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.note?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [items, menuFilter, menuSearch]);

  const addLineToOrder = (item: TvMenuItem, variant?: string) => {
    const resolvedVariant = variant ?? item.singleSize;
    setDraftLines((prev) => {
      const existingIdx = prev.findIndex(
        (l) =>
          l.itemId === item.id &&
          (l.variant ?? '') === (resolvedVariant ?? '') &&
          !l.mods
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
    if (!canManageOrders || !nextOrderNum.trim()) return;
    onCreateOrder(nextOrderNum.trim(), guestLabel.trim(), draftLines);
    const numeric = parseInt(nextOrderNum.replace(/\D/g, ''), 10);
    if (!Number.isNaN(numeric)) {
      setNextOrderNum(String(numeric + 1));
    }
    setGuestLabel('');
    setDraftLines([]);
  };

  const parseTagsText = (raw: string): string[] | undefined => {
    const list = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 4);
    return list.length > 0 ? list : undefined;
  };

  const handleCreateMenuItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditMenuAndBrand || !newName.trim()) return;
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
      image: newImage || undefined,
      spotlight: newSpotlight && Boolean(newImage),
      tags: parseTagsText(newTag),
      techCard: hasTech ? { ...newTechCard } : undefined,
      available: true,
    };
    onSaveItem(item);
    setNewName('');
    setNewNote('');
    setNewTag('');
    setNewImage('');
    setNewSpotlight(false);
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
    setEditTagsText((item.tags ?? []).join(', '));
  };

  const commitEditItem = () => {
    if (!editDraft || !editDraft.name.trim()) return;
    const cleanedDraft: TvMenuItem = {
      ...editDraft,
      tags: parseTagsText(editTagsText),
      image: editDraft.image ? editDraft.image : undefined,
      spotlight: Boolean(editDraft.spotlight && editDraft.image),
    };
    onSaveItem(cleanedDraft);
    setEditingItemId(null);
    setEditDraft(null);
  };

  const handleAddonChange = (idx: number, field: keyof AddonItem, val: string) => {
    const next = season.addons.map((a, i) =>
      i === idx ? { ...a, [field]: val } : a
    );
    onUpdateSeasonContent({ addons: next });
  };

  const handleAddAddon = () => {
    if (season.addons.length >= 10) return;
    const next: AddonItem[] = [
      ...season.addons,
      { id: `addon_${Date.now()}`, name: 'Новая добавка', priceText: '+50 ₽' },
    ];
    onUpdateSeasonContent({ addons: next });
  };

  const handleRemoveAddon = (idx: number) => {
    const next = season.addons.filter((_, i) => i !== idx);
    onUpdateSeasonContent({ addons: next });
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

  return (
    <div
      className={`min-h-screen flex flex-col ${theme.pageBg} ${theme.primaryText} transition-colors duration-200`}
    >
      {/* Top Bar: Breadcrumb / Context on left, at most 2 concise primary actions on right */}
      <header
        className={`h-14 px-5 lg:px-8 border-b ${theme.headerBorder} flex items-center justify-between gap-6 shrink-0`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <a
            href="#panel-main"
            onClick={(e) => {
              e.preventDefault();
              setSection('overview');
            }}
            className={`font-display text-2xl font-semibold tracking-tight ${theme.primaryText} whitespace-nowrap shrink-0`}
          >
            {brandName || 'Кромка'}
          </a>
          <span className={`text-sm ${theme.mutedText} shrink-0`} aria-hidden="true">
            /
          </span>
          <span className={`text-sm font-medium truncate ${theme.mutedText}`}>
            Панель управления
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onSwitchToTv}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 ${theme.inputBg} ${theme.primaryText} hover:opacity-85 transition-opacity`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Открыть ТВ-экран</span>
          </button>

          {authReady &&
            (user ? (
              <button
                type="button"
                onClick={onSignOut}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${theme.primaryButton}`}
                title={user.email ?? undefined}
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Выйти</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${theme.primaryButton}`}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Войти</span>
              </button>
            ))}
        </div>
      </header>

      {/* Main Workspace: Sidebar Navigation + Content Canvas */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Sidebar Navigation (260px on desktop, compact horizontal tabs on mobile) */}
        <aside
          className={`lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r ${theme.headerBorder} ${theme.drawerSubBg} flex flex-col justify-between`}
        >
          <div className="p-3 lg:p-4 space-y-4">
            {/* Account & Sync Summary */}
            <div className={`pb-3 border-b ${theme.rowBorder} hidden lg:block space-y-1`}>
              <p className="text-xs font-semibold truncate">
                {user?.email || 'Гостевой предпросмотр'}
              </p>
              <p
                className={`text-[11px] font-medium ${
                  accessRole !== 'none' || !user
                    ? theme.accentText
                    : 'text-[#B84F4A] dark:text-[#E88C87]'
                }`}
              >
                {roleTitle}
                {' · '}
                {cloudConnected ? 'Облако активно' : 'Локально'}
              </p>
            </div>

            <nav
              aria-label="Разделы панели управления"
              className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0"
            >
              {navItems.map((nav) => {
                const Icon = nav.icon;
                const active = section === nav.id;
                return (
                  <button
                    key={nav.id}
                    type="button"
                    onClick={() => setSection(nav.id)}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 text-left ${
                      active
                        ? theme.primaryButton
                        : `${theme.mutedText} hover:opacity-85 ${theme.rowHover}`
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{nav.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Footer Theme Toggle */}
          <div className={`hidden lg:block p-4 border-t ${theme.rowBorder}`}>
            <button
              type="button"
              onClick={onToggleDark}
              className={`w-full h-9 px-3 rounded-lg border text-xs font-medium ${theme.inputBg} ${theme.primaryText} hover:opacity-85`}
            >
              {darkScreen ? 'Переключить на светлую' : 'Переключить на тёмную'}
            </button>
          </div>
        </aside>

        {/* Main Content Viewport */}
        <main id="panel-main" className="flex-1 min-w-0 overflow-y-auto p-5 lg:p-8 space-y-6">
          {securityNotice && (
            <div
              role="status"
              className={`rounded-xl border px-4 py-2.5 flex items-center justify-between gap-3 text-xs ${theme.surfaceCard}`}
            >
              <span className="font-medium text-[#B84F4A] dark:text-[#E88C87]">
                {securityNotice}
              </span>
              {onDismissSecurityNotice && (
                <button
                  type="button"
                  onClick={onDismissSecurityNotice}
                  className={`px-2.5 py-1 rounded border text-[11px] shrink-0 ${theme.inputBg}`}
                >
                  Скрыть
                </button>
              )}
            </div>
          )}

          {user && accessRole === 'none' && (
            <div className={`rounded-xl border p-4 text-xs ${theme.surfaceCard} space-y-1`}>
              <p className="font-semibold text-[#B84F4A] dark:text-[#E88C87]">
                Аккаунт {user.email} пока не добавлен в список сотрудников.
              </p>
              <p className={theme.mutedText}>
                Попросите владельца открыть «Панель управления → Доступ и защита» и выдать вам роль бариста или старшего бариста.
              </p>
            </div>
          )}

          {/* SECTION 1: OVERVIEW & LINKS */}
          {section === 'overview' && (
            <div className="space-y-7 max-w-6xl">
              <div>
                <h1 className="font-display text-3xl font-semibold tracking-tight">
                  Центр управления кофейней
                </h1>
                <p className={`text-sm mt-1 ${theme.mutedText}`}>
                  Единое рабочее место для контроля ТВ-меню, кассы, техкарт у кофемашины и прав команды.
                </p>
              </div>

              {/* Real Live Counters Grid (tabular-nums) */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className={`rounded-xl border p-4 ${theme.surfaceCard}`}>
                  <p className={`text-xs ${theme.mutedText}`}>Позиции в сезоне</p>
                  <p className="font-mono tabular-nums text-2xl font-semibold mt-1">
                    {items.length}
                  </p>
                  <p className={`text-[11px] mt-1 ${theme.mutedText}`}>
                    В стоп-листе: <span className="font-mono tabular-nums">{stopListCount}</span>
                  </p>
                </div>

                <div className={`rounded-xl border p-4 ${theme.surfaceCard}`}>
                  <p className={`text-xs ${theme.mutedText}`}>Заказов в очереди</p>
                  <p className="font-mono tabular-nums text-2xl font-semibold mt-1">
                    {orders.length}
                  </p>
                  <p className={`text-[11px] mt-1 ${theme.mutedText}`}>
                    В работе: <span className="font-mono tabular-nums">{preparingCount}</span> · Готово:{' '}
                    <span className="font-mono tabular-nums">{readyCount}</span>
                  </p>
                </div>

                <div className={`rounded-xl border p-4 ${theme.surfaceCard}`}>
                  <p className={`text-xs ${theme.mutedText}`}>Оформление экрана</p>
                  <p className="font-display text-2xl font-semibold mt-1">
                    {season.label}
                  </p>
                  <p className={`text-[11px] mt-1 ${theme.mutedText}`}>
                    {darkScreen ? 'Тёмная тема' : 'Светлая тема'}
                  </p>
                </div>

                <div className={`rounded-xl border p-4 ${theme.surfaceCard}`}>
                  <p className={`text-xs ${theme.mutedText}`}>Сотрудников с доступом</p>
                  <p className="font-mono tabular-nums text-2xl font-semibold mt-1">
                    {isOwner ? staffMembers.length + 1 : '—'}
                  </p>
                  <p className={`text-[11px] mt-1 ${theme.mutedText}`}>
                    Ваша роль: {roleTitle}
                  </p>
                </div>
              </div>

              {/* All Device Links */}
              <div className="space-y-3">
                <h2 className="text-sm font-semibold">
                  Ссылки для разных экранов кофейни
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {screenLinks.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.id}
                        className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${theme.surfaceCard}`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Icon className={`w-4 h-4 shrink-0 ${theme.accentText}`} />
                            <h3 className="text-sm font-semibold">{item.title}</h3>
                          </div>
                          <p className={`text-xs leading-relaxed ${theme.mutedText}`}>
                            {item.subtitle}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <code
                            className={`text-[11px] font-mono truncate px-2 py-1 rounded border flex-1 ${theme.inputBg}`}
                          >
                            {item.url}
                          </code>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => copyLink(item.id, item.url)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap ${theme.inputBg}`}
                            >
                              {copiedId === item.id ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>{copiedId === item.id ? 'Готово' : 'Копировать'}</span>
                            </button>
                            {item.openHandler && (
                              <button
                                type="button"
                                onClick={item.openHandler}
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${theme.primaryButton}`}
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>Открыть</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Quick Controls Row (for managers & owners) */}
              {canEditMenuAndBrand && (
                <div className={`rounded-xl border p-5 ${theme.surfaceCard} space-y-4`}>
                  <h2 className={`text-xs font-semibold ${theme.accentText}`}>
                    Быстрое переключение ТВ прямо сейчас
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <span className={`block text-[11px] mb-2 ${theme.mutedText}`}>
                        Сезон оформления
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {SEASON_ORDER.map((sid) => (
                          <button
                            key={sid}
                            type="button"
                            onClick={() => onChangeSeason(sid)}
                            className={`px-3 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap ${
                              season.id === sid
                                ? `${theme.primaryButton} border-transparent`
                                : `${theme.inputBg} ${theme.primaryText}`
                            }`}
                          >
                            {SEASONS[sid].label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className={`block text-[11px] mb-2 ${theme.mutedText}`}>
                        Предпросмотр расписания
                      </span>
                      <div className="grid grid-cols-4 gap-2">
                        {(
                          [
                            { id: 'auto', label: 'Авто' },
                            { id: 'morning', label: 'Утро' },
                            { id: 'day', label: 'День' },
                            { id: 'evening', label: 'Вечер' },
                          ] as const
                        ).map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => onChangeSchedulePreview(m.id)}
                            className={`px-2.5 py-2 rounded-lg text-xs font-medium border whitespace-nowrap ${
                              schedulePreview === m.id
                                ? `${theme.primaryButton} border-transparent`
                                : `${theme.inputBg} ${theme.primaryText}`
                            }`}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SECTION 2: CASHIER ORDERS */}
          {section === 'orders' && (
            <div className="space-y-6 max-w-6xl">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-3xl font-semibold tracking-tight">
                    Касса и очередь заказов
                  </h1>
                  <p className={`text-sm mt-1 ${theme.mutedText}`}>
                    Номера заказов сразу появляются на ТВ над баром, а состав и техкарты — на планшете у кофемашины.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onSwitchToStation}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap ${theme.inputBg}`}
                >
                  <Coffee className="w-4 h-4" />
                  <span>Открыть экран кофемашины</span>
                </button>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                {/* Left Column: Order Builder */}
                <form
                  onSubmit={handleSubmitOrder}
                  className={`xl:col-span-6 p-5 rounded-xl border ${theme.surfaceCard} space-y-4 ${
                    !canManageOrders ? 'opacity-50 pointer-events-none' : ''
                  }`}
                >
                  <span className={`block text-xs font-semibold ${theme.accentText}`}>
                    Создать новый заказ
                  </span>

                  <div className="grid grid-cols-12 gap-3">
                    <label className="col-span-4 block">
                      <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                        Номер
                      </span>
                      <input
                        type="text"
                        maxLength={16}
                        value={nextOrderNum}
                        onChange={(e) => setNextOrderNum(e.target.value)}
                        placeholder="101"
                        className={`w-full h-10 px-3 rounded-lg border text-sm font-mono tabular-nums ${theme.inputBg}`}
                      />
                    </label>
                    <label className="col-span-8 block">
                      <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                        Имя гостя (необязательно)
                      </span>
                      <input
                        type="text"
                        maxLength={40}
                        value={guestLabel}
                        onChange={(e) => setGuestLabel(e.target.value)}
                        placeholder="Например: Анна"
                        className={`w-full h-10 px-3 rounded-lg border text-sm ${theme.inputBg}`}
                      />
                    </label>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-medium ${theme.mutedText}`}>
                        Выберите напитки для кофемашины
                      </span>
                      <input
                        type="text"
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        placeholder="Поиск по меню..."
                        className={`w-44 h-8 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                      />
                    </div>

                    <div className="max-h-56 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pr-0.5">
                      {availableOrderChoices.map((item) => {
                        const isDual =
                          item.price250 !== undefined && item.price350 !== undefined;
                        if (isDual) {
                          return (
                            <div
                              key={item.id}
                              className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs ${theme.inputBg}`}
                            >
                              <span className="truncate font-medium">{item.name}</span>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => addLineToOrder(item, '250 мл')}
                                  className={`px-2 py-1 rounded text-[11px] font-mono tabular-nums ${theme.primaryButton}`}
                                >
                                  250
                                </button>
                                <button
                                  type="button"
                                  onClick={() => addLineToOrder(item, '350 мл')}
                                  className={`px-2 py-1 rounded text-[11px] font-mono tabular-nums ${theme.primaryButton}`}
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
                            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs text-left hover:opacity-85 ${theme.inputBg}`}
                          >
                            <span className="truncate font-medium">{item.name}</span>
                            <span className={`text-[11px] shrink-0 ${theme.mutedText}`}>
                              + {item.singleSize || '1 шт'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {draftLines.length > 0 && (
                    <div className={`rounded-lg border p-3 space-y-2.5 ${theme.drawerBg} ${theme.drawerBorder}`}>
                      <span className={`block text-xs font-semibold ${theme.accentText}`}>
                        В чеке ({draftLines.reduce((acc, l) => acc + l.qty, 0)} шт.)
                      </span>
                      {draftLines.map((line, idx) => (
                        <div
                          key={`${line.itemId}_${line.variant ?? ''}_${idx}`}
                          className="space-y-1.5 pb-2.5 border-b last:border-b-0 last:pb-0"
                        >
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
                                className={`w-7 h-7 rounded border flex items-center justify-center ${theme.inputBg}`}
                                aria-label="Уменьшить"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-6 text-center font-mono tabular-nums font-semibold">
                                {line.qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateDraftLineQty(idx, 1)}
                                className={`w-7 h-7 rounded border flex items-center justify-center ${theme.inputBg}`}
                                aria-label="Увеличить"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <input
                              type="text"
                              maxLength={100}
                              value={line.mods ?? ''}
                              onChange={(e) => updateDraftLineMods(idx, e.target.value)}
                              placeholder="Модификатор (овсяное, без льда)"
                              className={`flex-1 min-w-[140px] h-8 px-2.5 rounded border text-xs ${theme.inputBg}`}
                            />
                            {(['овсяное', 'без льда', 'декаф'] as const).map((m) => (
                              <button
                                key={m}
                                type="button"
                                onClick={() => appendQuickMod(idx, m)}
                                className={`px-2 py-1 rounded border text-[11px] ${theme.inputBg}`}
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
                    className={`w-full h-10 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${theme.primaryButton}`}
                  >
                    <Plus className="w-4 h-4" />
                    <span>Отправить заказ на ТВ и кофемашину</span>
                  </button>
                </form>

                {/* Right Column: Live Order Queue */}
                <div className="xl:col-span-6 space-y-3">
                  <h2 className={`text-xs font-semibold ${theme.mutedText}`}>
                    Активная очередь ({orders.length})
                  </h2>

                  {orders.length === 0 ? (
                    <div className={`rounded-xl border p-8 text-center text-xs ${theme.surfaceCard} ${theme.mutedText}`}>
                      Очередь пуста. Добавьте заказ в форме слева — он мгновенно появится на ТВ-экране и планшете у кофемашины.
                    </div>
                  ) : (
                    <div className={`divide-y ${theme.rowBorder} rounded-xl border ${theme.surfaceCard} px-4`}>
                      {orders.map((ord) => (
                        <div key={ord.id} className="py-3.5 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-baseline gap-2">
                              <span className="font-mono tabular-nums text-lg font-semibold">
                                №{ord.orderNumber}
                              </span>
                              {ord.guestLabel && (
                                <span className={`text-xs truncate ${theme.mutedText}`}>
                                  · {ord.guestLabel}
                                </span>
                              )}
                            </div>
                            {ord.items && ord.items.length > 0 && (
                              <p className="text-xs truncate mt-0.5">
                                {ord.items
                                  .map(
                                    (l) =>
                                      `${l.qty}× ${l.name}${l.variant ? ` (${l.variant})` : ''}`
                                  )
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
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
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
                                className={`px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap ${theme.inputBg} hover:opacity-80`}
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
            </div>
          )}

          {/* SECTION 3: MENU, PRICES & TECH CARDS */}
          {section === 'menu' && (
            <div className="space-y-5 max-w-6xl">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-3xl font-semibold tracking-tight">
                    {canEditMenuAndBrand
                      ? `Меню, цены и техкарты · ${season.label}`
                      : `Стоп-лист позиций · ${season.label}`}
                  </h1>
                  <p className={`text-sm mt-1 ${theme.mutedText}`}>
                    {canEditMenuAndBrand
                      ? 'Редактируйте цены, граммовки, описания и наличие позиций в реальном времени.'
                      : 'Быстрое управление наличием позиций (стоп-листом) на смене.'}
                  </p>
                </div>

                {canEditMenuAndBrand && (
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setShowAddForm((p) => !p)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap ${theme.primaryButton}`}
                    >
                      <Plus className="w-4 h-4" />
                      <span>{showAddForm ? 'Скрыть форму' : 'Добавить позицию'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onResetSeason}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium whitespace-nowrap ${theme.inputBg}`}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Сбросить сезон</span>
                    </button>
                  </div>
                )}
              </div>

              {canEditMenuAndBrand && showAddForm && (
                <form
                  onSubmit={handleCreateMenuItem}
                  className={`p-5 rounded-xl border ${theme.surfaceCard} space-y-3.5`}
                >
                  <span className={`block text-xs font-semibold ${theme.accentText}`}>
                    Новая позиция в меню ({season.label})
                  </span>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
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
                        placeholder="Грушевый бамбл"
                        className={`w-full h-9 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                      />
                    </label>
                    <label className="block">
                      <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>Метка</span>
                      <input
                        type="text"
                        maxLength={32}
                        value={newTag}
                        onChange={(e) => setNewTag(e.target.value)}
                        placeholder="Без кофеина"
                        className={`w-full h-9 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                    <label className="block md:col-span-2">
                      <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                        Описание / состав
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
                    <label className="flex items-center gap-2 h-9 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newDualMode}
                        onChange={(e) => setNewDualMode(e.target.checked)}
                        className={`w-4 h-4 rounded ${theme.checkboxAccent}`}
                      />
                      <span>Два объёма (250 / 350 мл)</span>
                    </label>
                  </div>

                  {newDualMode ? (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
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
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <label className="block">
                        <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>Объём / вес</span>
                        <input
                          type="text"
                          maxLength={32}
                          value={newSize}
                          onChange={(e) => setNewSize(e.target.value)}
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

                  <PhotoPickerField
                    label="Фотография позиции для ТВ и витрины"
                    value={newImage}
                    onChange={(img) => {
                      setNewImage(img);
                      if (!img) setNewSpotlight(false);
                    }}
                    theme={theme}
                    hint="Загрузите фото с телефона/компьютера, выберите из галереи или вставьте ссылку."
                  />

                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={!newImage}
                      checked={newSpotlight && Boolean(newImage)}
                      onChange={(e) => setNewSpotlight(e.target.checked)}
                      className={`w-4 h-4 rounded ${theme.checkboxAccent}`}
                    />
                    <span className={!newImage ? theme.mutedText : ''}>
                      Показывать эту позицию в крупной фото-витрине на ТВ (нужно фото)
                    </span>
                  </label>

                  <div className={`pt-3 border-t ${theme.rowBorder} grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5`}>
                    <input
                      type="text"
                      maxLength={40}
                      value={newTechCard.cupSize ?? ''}
                      onChange={(e) =>
                        setNewTechCard({ ...newTechCard, cupSize: e.target.value })
                      }
                      placeholder="Подача (напр. 350 мл, лёд)"
                      className={`h-8 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                    />
                    <input
                      type="text"
                      maxLength={80}
                      value={newTechCard.espresso ?? ''}
                      onChange={(e) =>
                        setNewTechCard({ ...newTechCard, espresso: e.target.value })
                      }
                      placeholder="Основа (эспрессо 36 г)"
                      className={`h-8 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                    />
                    <input
                      type="text"
                      maxLength={80}
                      value={newTechCard.milk ?? ''}
                      onChange={(e) =>
                        setNewTechCard({ ...newTechCard, milk: e.target.value })
                      }
                      placeholder="Молоко / вода"
                      className={`h-8 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                    />
                    <input
                      type="text"
                      maxLength={100}
                      value={newTechCard.syrup ?? ''}
                      onChange={(e) =>
                        setNewTechCard({ ...newTechCard, syrup: e.target.value })
                      }
                      placeholder="Сироп / добавки"
                      className={`h-8 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                    />
                  </div>
                  <input
                    type="text"
                    maxLength={400}
                    value={newTechCard.steps ?? ''}
                    onChange={(e) =>
                      setNewTechCard({ ...newTechCard, steps: e.target.value })
                    }
                    placeholder="Пошаговая техкарта для бариста у кофемашины"
                    className={`w-full h-9 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                  />

                  <button
                    type="submit"
                    className={`px-5 h-9 rounded-lg text-xs font-semibold ${theme.primaryButton}`}
                  >
                    Сохранить позицию
                  </button>
                </form>
              )}

              {/* Search & Section Filter Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative max-w-sm w-full">
                  <Search className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${theme.mutedText}`} />
                  <input
                    type="text"
                    value={menuSearch}
                    onChange={(e) => setMenuSearch(e.target.value)}
                    placeholder="Найти напиток или выпечку..."
                    className={`w-full h-10 pl-9 pr-3 rounded-xl border text-xs ${theme.inputBg}`}
                  />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                  {(
                    [
                      { id: 'all', label: 'Все' },
                      { id: 'classics', label: season.sectionTitles.classics },
                      { id: 'signatures', label: season.sectionTitles.signatures },
                      { id: 'filter_tea', label: season.sectionTitles.filter_tea },
                      { id: 'pastry', label: season.sectionTitles.pastry },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setMenuFilter(f.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 ${
                        menuFilter === f.id
                          ? `${theme.primaryButton} border-transparent`
                          : `${theme.inputBg} ${theme.primaryText}`
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Menu Table / List */}
              <div className={`divide-y ${theme.rowBorder} rounded-xl border ${theme.surfaceCard} px-4 lg:px-5`}>
                {filteredMenuItems.length === 0 ? (
                  <p className={`py-8 text-center text-xs ${theme.mutedText}`}>
                    По вашему запросу позиций не найдено.
                  </p>
                ) : (
                  filteredMenuItems.map((item, idx) => {
                    const isEditing = editingItemId === item.id && editDraft;
                    const draftIsDual =
                      editDraft !== null &&
                      editDraft.price250 !== undefined &&
                      editDraft.price350 !== undefined;
                    const isDual =
                      item.price250 !== undefined && item.price350 !== undefined;

                    if (isEditing && editDraft) {
                      return (
                        <div key={item.id} className="py-4 space-y-3.5">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                            <select
                              value={editDraft.section}
                              onChange={(e) =>
                                setEditDraft({
                                  ...editDraft,
                                  section: e.target.value as TvSectionId,
                                })
                              }
                              className={`h-9 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                            >
                              <option value="classics">{season.sectionTitles.classics}</option>
                              <option value="signatures">{season.sectionTitles.signatures}</option>
                              <option value="filter_tea">{season.sectionTitles.filter_tea}</option>
                              <option value="pastry">{season.sectionTitles.pastry}</option>
                            </select>
                            <input
                              type="text"
                              maxLength={80}
                              value={editDraft.name}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, name: e.target.value })
                              }
                              placeholder="Название"
                              className={`h-9 px-3 rounded-lg border text-xs font-semibold ${theme.inputBg}`}
                            />
                            <input
                              type="text"
                              maxLength={140}
                              value={editTagsText}
                              onChange={(e) => setEditTagsText(e.target.value)}
                              placeholder="Метки через запятую (Со льдом, Хит)"
                              className={`h-9 px-3 rounded-lg border text-xs ${theme.inputBg}`}
                            />
                          </div>

                          <input
                            type="text"
                            maxLength={160}
                            value={editDraft.note ?? ''}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, note: e.target.value })
                            }
                            placeholder="Описание"
                            className={`w-full h-9 px-3 rounded-lg border text-xs ${theme.inputBg}`}
                          />

                          <PhotoPickerField
                            label="Фотография позиции"
                            value={editDraft.image ?? ''}
                            onChange={(img) =>
                              setEditDraft({
                                ...editDraft,
                                image: img || undefined,
                                spotlight: img ? editDraft.spotlight : false,
                              })
                            }
                            theme={theme}
                          />

                          <div className="flex flex-wrap items-center gap-4 text-xs">
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={draftIsDual}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setEditDraft({
                                      ...editDraft,
                                      price250: editDraft.price250 ?? editDraft.singlePrice ?? 290,
                                      price350:
                                        editDraft.price350 ?? (editDraft.singlePrice ?? 290) + 60,
                                      singlePrice: undefined,
                                      singleSize: undefined,
                                    });
                                  } else {
                                    setEditDraft({
                                      ...editDraft,
                                      singleSize: editDraft.singleSize || '300 мл',
                                      singlePrice: editDraft.singlePrice ?? editDraft.price250 ?? 350,
                                      price250: undefined,
                                      price350: undefined,
                                    });
                                  }
                                }}
                                className={`w-4 h-4 rounded ${theme.checkboxAccent}`}
                              />
                              <span>Два объёма (250 / 350 мл)</span>
                            </label>

                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                disabled={!editDraft.image}
                                checked={Boolean(editDraft.spotlight && editDraft.image)}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    spotlight: e.target.checked,
                                  })
                                }
                                className={`w-4 h-4 rounded ${theme.checkboxAccent}`}
                              />
                              <span className={!editDraft.image ? theme.mutedText : ''}>
                                Показывать на фото-витрине ТВ
                              </span>
                            </label>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2">
                            <input
                              type="text"
                              maxLength={40}
                              value={editDraft.techCard?.cupSize ?? ''}
                              onChange={(e) =>
                                setEditDraft({
                                  ...editDraft,
                                  techCard: { ...editDraft.techCard, cupSize: e.target.value },
                                })
                              }
                              placeholder="Подача"
                              className={`h-8 px-2.5 rounded border text-xs ${theme.inputBg}`}
                            />
                            <input
                              type="text"
                              maxLength={80}
                              value={editDraft.techCard?.espresso ?? ''}
                              onChange={(e) =>
                                setEditDraft({
                                  ...editDraft,
                                  techCard: { ...editDraft.techCard, espresso: e.target.value },
                                })
                              }
                              placeholder="Основа / эспрессо"
                              className={`h-8 px-2.5 rounded border text-xs ${theme.inputBg}`}
                            />
                            <input
                              type="text"
                              maxLength={80}
                              value={editDraft.techCard?.milk ?? ''}
                              onChange={(e) =>
                                setEditDraft({
                                  ...editDraft,
                                  techCard: { ...editDraft.techCard, milk: e.target.value },
                                })
                              }
                              placeholder="Молоко / вода"
                              className={`h-8 px-2.5 rounded border text-xs ${theme.inputBg}`}
                            />
                            <input
                              type="text"
                              maxLength={100}
                              value={editDraft.techCard?.syrup ?? ''}
                              onChange={(e) =>
                                setEditDraft({
                                  ...editDraft,
                                  techCard: { ...editDraft.techCard, syrup: e.target.value },
                                })
                              }
                              placeholder="Сироп / добавки"
                              className={`h-8 px-2.5 rounded border text-xs ${theme.inputBg}`}
                            />
                          </div>

                          <input
                            type="text"
                            maxLength={400}
                            value={editDraft.techCard?.steps ?? ''}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                techCard: { ...editDraft.techCard, steps: e.target.value },
                              })
                            }
                            placeholder="Шаги приготовления"
                            className={`w-full h-8 px-2.5 rounded border text-xs ${theme.inputBg}`}
                          />

                          <div className="flex flex-wrap items-center gap-2">
                            {draftIsDual ? (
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
                                  className={`w-24 h-8 px-2.5 rounded border text-xs font-mono tabular-nums ${theme.inputBg}`}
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
                                  className={`w-24 h-8 px-2.5 rounded border text-xs font-mono tabular-nums ${theme.inputBg}`}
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
                                  className={`w-28 h-8 px-2.5 rounded border text-xs ${theme.inputBg}`}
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
                                  className={`w-24 h-8 px-2.5 rounded border text-xs font-mono tabular-nums ${theme.inputBg}`}
                                />
                              </>
                            )}

                            <div className="ml-auto flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingItemId(null);
                                  setEditDraft(null);
                                }}
                                className={`px-3 h-8 rounded border text-xs font-medium ${theme.inputBg}`}
                              >
                                Отмена
                              </button>
                              <button
                                type="button"
                                onClick={commitEditItem}
                                className={`px-3.5 h-8 rounded text-xs font-semibold inline-flex items-center gap-1 ${theme.primaryButton}`}
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Сохранить</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div key={item.id} className="py-3 flex items-center justify-between gap-4">
                        <div className="min-w-0 flex-1 flex items-center gap-3">
                          {item.image && (
                            <div className="w-11 h-11 rounded-lg overflow-hidden border shrink-0">
                              <ImageWithFallback
                                src={item.image}
                                alt={item.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-baseline gap-x-2">
                              <span
                                className={`text-sm font-semibold ${
                                  item.available ? '' : 'line-through opacity-50'
                                }`}
                              >
                                {item.name}
                              </span>
                              <span className={`text-[11px] ${theme.mutedText}`}>
                                {season.sectionTitles[item.section]}
                              </span>
                              {item.spotlight && item.image && (
                                <span className={`text-[11px] font-medium ${theme.accentText}`}>
                                  · Витрина
                                </span>
                              )}
                            </div>
                            {item.note && (
                              <p className={`text-xs truncate mt-0.5 ${theme.mutedText}`}>
                                {item.note}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono tabular-nums text-xs font-semibold">
                            {isDual
                              ? `${item.price250}/${item.price350} ₽`
                              : `${item.singlePrice ?? 0} ₽`}
                          </span>

                          <button
                            type="button"
                            disabled={!canToggleStopList}
                            onClick={() => onToggleAvailable(item.id)}
                            className={`px-2.5 py-1 rounded-lg border text-xs font-medium whitespace-nowrap ${
                              !canToggleStopList ? 'opacity-50 cursor-not-allowed' : ''
                            } ${theme.inputBg} ${
                              item.available
                                ? theme.accentText
                                : 'text-[#B84F4A] dark:text-[#E88C87]'
                            }`}
                          >
                            {item.available ? 'В наличии' : 'Стоп-лист'}
                          </button>

                          {canEditMenuAndBrand && (
                            <>
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => onMoveItem(item.id, 'up')}
                                aria-label={`Поднять ${item.name} выше`}
                                className={`w-7 h-8 rounded-lg flex items-center justify-center ${
                                  idx === 0 ? 'opacity-25 cursor-not-allowed' : theme.rowHover
                                }`}
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === filteredMenuItems.length - 1}
                                onClick={() => onMoveItem(item.id, 'down')}
                                aria-label={`Опустить ${item.name} ниже`}
                                className={`w-7 h-8 rounded-lg flex items-center justify-center ${
                                  idx === filteredMenuItems.length - 1
                                    ? 'opacity-25 cursor-not-allowed'
                                    : theme.rowHover
                                }`}
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => startEditItem(item)}
                                aria-label={`Редактировать ${item.name}`}
                                className={`w-8 h-8 rounded-lg flex items-center justify-center ${theme.rowHover}`}
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteItem(item.id)}
                                aria-label={`Удалить ${item.name}`}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#B84F4A] hover:bg-black/5 dark:hover:bg-white/5"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* SECTION 4: SMART SCHEDULE & MORNING COMBO */}
          {section === 'schedule' && canEditMenuAndBrand && (
            <div className="space-y-6 max-w-4xl">
              <div>
                <h1 className="font-display text-3xl font-semibold tracking-tight">
                  Умное расписание и комбо дня
                </h1>
                <p className={`text-sm mt-1 ${theme.mutedText}`}>
                  Автоматические акценты по времени суток: утренний комбо и вечерняя скидка на выпечку.
                </p>
              </div>

              <div className={`p-5 rounded-xl border ${theme.surfaceCard} space-y-4`}>
                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <span className={`block text-xs font-semibold ${theme.accentText}`}>
                      Включить автоматическое расписание
                    </span>
                    <span className={`block text-xs mt-0.5 ${theme.mutedText}`}>
                      06:00–11:00 — акцент на комбо · После указанного часа — скидка на выпечку и декаф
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                      Начало вечернего режима (час)
                    </span>
                    <input
                      type="number"
                      min={12}
                      max={23}
                      value={eveningStartHour}
                      onChange={(e) =>
                        onUpdateSchedule({
                          eveningStartHour: Math.min(
                            23,
                            Math.max(12, Number(e.target.value) || 19)
                          ),
                        })
                      }
                      className={`w-full h-9 px-3 rounded-lg border text-xs font-mono tabular-nums ${theme.inputBg}`}
                    />
                  </label>
                  <label className="block">
                    <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                      Скидка на вечернюю выпечку (%)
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
                      className={`w-full h-9 px-3 rounded-lg border text-xs font-mono tabular-nums ${theme.inputBg}`}
                    />
                  </label>
                </div>

                <div>
                  <span className={`block text-[11px] mb-2 ${theme.mutedText}`}>
                    Проверка отображения на ТВ-экране
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(
                      [
                        { id: 'auto', label: 'Авто по часам' },
                        { id: 'morning', label: 'Утро 09:00' },
                        { id: 'day', label: 'День 14:00' },
                        { id: 'evening', label: 'Вечер 20:00' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onChangeSchedulePreview(m.id)}
                        className={`px-3 py-2 rounded-lg text-xs font-medium border whitespace-nowrap ${
                          schedulePreview === m.id
                            ? `${theme.primaryButton} border-transparent`
                            : `${theme.inputBg} ${theme.primaryText}`
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className={`p-5 rounded-xl border ${theme.surfaceCard} space-y-3.5`}>
                <span className={`block text-xs font-semibold ${theme.accentText}`}>
                  Настройка утреннего комбо ({season.label})
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                      Верхняя плашка (бейдж)
                    </span>
                    <input
                      type="text"
                      maxLength={60}
                      value={combo.badge}
                      onChange={(e) => onUpdateCombo({ badge: e.target.value })}
                      className={`w-full h-9 px-3 rounded-lg border text-xs ${theme.inputBg}`}
                    />
                  </label>
                  <label className="block">
                    <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                      Название комбо
                    </span>
                    <input
                      type="text"
                      maxLength={100}
                      value={combo.title}
                      onChange={(e) => onUpdateCombo({ title: e.target.value })}
                      className={`w-full h-9 px-3 rounded-lg border text-xs ${theme.inputBg}`}
                    />
                  </label>
                </div>
                <label className="block">
                  <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                    Описание
                  </span>
                  <input
                    type="text"
                    maxLength={220}
                    value={combo.description}
                    onChange={(e) => onUpdateCombo({ description: e.target.value })}
                    className={`w-full h-9 px-3 rounded-lg border text-xs ${theme.inputBg}`}
                  />
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="block">
                    <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>Часы</span>
                    <input
                      type="text"
                      maxLength={60}
                      value={combo.hours}
                      onChange={(e) => onUpdateCombo({ hours: e.target.value })}
                      className={`w-full h-9 px-3 rounded-lg border text-xs ${theme.inputBg}`}
                    />
                  </label>
                  <label className="block">
                    <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                      Цена комбо (₽)
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={10}
                      value={combo.price}
                      onChange={(e) =>
                        onUpdateCombo({ price: Number(e.target.value) || 0 })
                      }
                      className={`w-full h-9 px-3 rounded-lg border text-xs font-mono tabular-nums ${theme.inputBg}`}
                    />
                  </label>
                  <label className="block">
                    <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                      Обычная цена (₽)
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={10}
                      value={combo.regularPrice}
                      onChange={(e) =>
                        onUpdateCombo({ regularPrice: Number(e.target.value) || 0 })
                      }
                      className={`w-full h-9 px-3 rounded-lg border text-xs font-mono tabular-nums ${theme.inputBg}`}
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 5: BRAND, SEASONS, SLIDES & GUEST QR */}
          {section === 'brand' && canEditMenuAndBrand && (
            <div className="space-y-6 max-w-4xl">
              <div>
                <h1 className="font-display text-3xl font-semibold tracking-tight">
                  Экран ТВ, брендинг и QR-код
                </h1>
                <p className={`text-sm mt-1 ${theme.mutedText}`}>
                  Оформление телевизора над баром, интервал смены слайдов и блок QR-кода для гостей.
                </p>
              </div>

              <div className={`p-5 rounded-xl border ${theme.surfaceCard} space-y-3.5`}>
                <span className={`block text-xs font-semibold ${theme.accentText}`}>
                  Название и часы работы кофейни
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                      Название в шапке ТВ
                    </span>
                    <input
                      type="text"
                      maxLength={60}
                      value={brandName}
                      onChange={(e) => onUpdateBrand(e.target.value, tagline)}
                      className={`w-full h-9 px-3 rounded-lg border text-sm font-medium ${theme.inputBg}`}
                    />
                  </label>
                  <label className="block">
                    <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                      Подпись внизу экрана
                    </span>
                    <input
                      type="text"
                      maxLength={100}
                      value={tagline}
                      onChange={(e) => onUpdateBrand(brandName, e.target.value)}
                      className={`w-full h-9 px-3 rounded-lg border text-xs ${theme.inputBg}`}
                    />
                  </label>
                </div>
              </div>

              <div className={`p-5 rounded-xl border ${theme.surfaceCard} space-y-4`}>
                <span className={`block text-xs font-semibold ${theme.accentText}`}>
                  Сезон, тема и автосмена слайдов ТВ
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {SEASON_ORDER.map((sid) => (
                    <button
                      key={sid}
                      type="button"
                      onClick={() => onChangeSeason(sid)}
                      className={`px-3 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap ${
                        season.id === sid
                          ? `${theme.primaryButton} border-transparent`
                          : `${theme.inputBg} ${theme.primaryText}`
                      }`}
                    >
                      {SEASONS[sid].label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  {SLIDE_INTERVALS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onChangeAutoSlide(opt.value)}
                      className={`px-3 py-2 rounded-lg text-xs font-medium border whitespace-nowrap ${
                        autoSlideSeconds === opt.value
                          ? `${theme.primaryButton} border-transparent`
                          : `${theme.inputBg} ${theme.primaryText}`
                      }`}
                    >
                      Слайды: {opt.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <label className="flex items-center gap-2.5 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoRotateSpotlight}
                      onChange={onToggleAutoRotateSpotlight}
                      className={`w-4 h-4 rounded ${theme.checkboxAccent}`}
                    />
                    <span>Автосмена фото-акцента на главном слайде</span>
                  </label>

                  <button
                    type="button"
                    onClick={onToggleDark}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium ${theme.inputBg}`}
                  >
                    {darkScreen ? 'Светлый экран' : 'Тёмный экран'}
                  </button>
                </div>
              </div>

              {/* Hero Banner Card Editor */}
              <div className={`p-5 rounded-xl border ${theme.surfaceCard} space-y-3.5`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`text-xs font-semibold ${theme.accentText}`}>
                    Главное фото и обложка витрины ({season.label})
                  </span>
                  <button
                    type="button"
                    onClick={onResetSeason}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-medium ${theme.inputBg}`}
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Сбросить сезон по умолчанию</span>
                  </button>
                </div>

                <PhotoPickerField
                  label="Главное фото для слайдов «Витрина» и «Комбо дня»"
                  value={season.heroImage}
                  onChange={(img) => onUpdateSeasonContent({ heroImage: img })}
                  theme={theme}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                      Подпись над заголовком
                    </span>
                    <input
                      type="text"
                      maxLength={80}
                      value={season.heroTag}
                      onChange={(e) => onUpdateSeasonContent({ heroTag: e.target.value })}
                      className={`w-full h-9 px-3 rounded-lg border text-xs ${theme.inputBg}`}
                    />
                  </label>
                  <label className="block">
                    <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                      Главный заголовок обложки
                    </span>
                    <input
                      type="text"
                      maxLength={120}
                      value={season.heroTitle}
                      onChange={(e) => onUpdateSeasonContent({ heroTitle: e.target.value })}
                      className={`w-full h-9 px-3 rounded-lg border text-xs font-medium ${theme.inputBg}`}
                    />
                  </label>
                </div>

                <label className="block">
                  <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                    Подзаголовок обложки
                  </span>
                  <input
                    type="text"
                    maxLength={220}
                    value={season.heroSubtitle}
                    onChange={(e) => onUpdateSeasonContent({ heroSubtitle: e.target.value })}
                    className={`w-full h-9 px-3 rounded-lg border text-xs ${theme.inputBg}`}
                  />
                </label>
              </div>

              {/* Navigation & Section Titles */}
              <div className={`p-5 rounded-xl border ${theme.surfaceCard} space-y-4`}>
                <span className={`block text-xs font-semibold ${theme.accentText}`}>
                  Вкладки, бейджи и заголовки разделов на ТВ ({season.label})
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                      Кнопка основного меню в шапке
                    </span>
                    <input
                      type="text"
                      maxLength={50}
                      value={season.menuNavLabel}
                      onChange={(e) =>
                        onUpdateSeasonContent({ menuNavLabel: e.target.value })
                      }
                      className={`w-full h-9 px-3 rounded-lg border text-xs ${theme.inputBg}`}
                    />
                  </label>
                  <label className="block">
                    <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                      Кнопка фото-витрины в шапке
                    </span>
                    <input
                      type="text"
                      maxLength={50}
                      value={season.visualNavLabel}
                      onChange={(e) =>
                        onUpdateSeasonContent({ visualNavLabel: e.target.value })
                      }
                      className={`w-full h-9 px-3 rounded-lg border text-xs ${theme.inputBg}`}
                    />
                  </label>
                  <label className="block">
                    <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                      Плашка фото-карточки справа
                    </span>
                    <input
                      type="text"
                      maxLength={60}
                      value={season.spotlightBadge}
                      onChange={(e) =>
                        onUpdateSeasonContent({ spotlightBadge: e.target.value })
                      }
                      className={`w-full h-9 px-3 rounded-lg border text-xs ${theme.inputBg}`}
                    />
                  </label>
                  <label className="block">
                    <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                      Запасная подпись сезона внизу
                    </span>
                    <input
                      type="text"
                      maxLength={80}
                      value={season.footerSeasonLabel}
                      onChange={(e) =>
                        onUpdateSeasonContent({ footerSeasonLabel: e.target.value })
                      }
                      className={`w-full h-9 px-3 rounded-lg border text-xs ${theme.inputBg}`}
                    />
                  </label>
                </div>

                <div className={`pt-3 border-t ${theme.rowBorder} space-y-2.5`}>
                  <span className={`block text-[11px] ${theme.mutedText}`}>
                    Названия и объёмы 4 колонок меню
                  </span>
                  {(
                    [
                      { key: 'classics', label: 'Раздел 01' },
                      { key: 'signatures', label: 'Раздел 02' },
                      { key: 'filter_tea', label: 'Раздел 03' },
                      { key: 'pastry', label: 'Раздел 04' },
                    ] as const
                  ).map((row) => (
                    <div key={row.key} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                      <span className={`sm:col-span-2 text-xs font-medium ${theme.mutedText}`}>
                        {row.label}
                      </span>
                      <input
                        type="text"
                        maxLength={60}
                        value={season.sectionTitles[row.key]}
                        onChange={(e) =>
                          onUpdateSeasonContent({
                            sectionTitles: {
                              ...season.sectionTitles,
                              [row.key]: e.target.value,
                            },
                          })
                        }
                        className={`sm:col-span-6 h-8 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                      />
                      <input
                        type="text"
                        maxLength={40}
                        value={season.sectionUnits[row.key]}
                        onChange={(e) =>
                          onUpdateSeasonContent({
                            sectionUnits: {
                              ...season.sectionUnits,
                              [row.key]: e.target.value,
                            },
                          })
                        }
                        placeholder="Объём / часы"
                        className={`sm:col-span-4 h-8 px-2.5 rounded-lg border text-xs font-mono ${theme.inputBg}`}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Add-ons Editor */}
              <div className={`p-5 rounded-xl border ${theme.surfaceCard} space-y-3.5`}>
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-semibold ${theme.accentText}`}>
                    Блок добавок и альтернативного молока ({season.addons.length}/10)
                  </span>
                  <button
                    type="button"
                    disabled={season.addons.length >= 10}
                    onClick={handleAddAddon}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold ${theme.primaryButton} ${
                      season.addons.length >= 10 ? 'opacity-45 cursor-not-allowed' : ''
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Добавить строку</span>
                  </button>
                </div>

                <label className="block">
                  <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                    Заголовок блока добавок
                  </span>
                  <input
                    type="text"
                    maxLength={80}
                    value={season.addonsTitle}
                    onChange={(e) =>
                      onUpdateSeasonContent({ addonsTitle: e.target.value })
                    }
                    className={`w-full h-9 px-3 rounded-lg border text-xs ${theme.inputBg}`}
                  />
                </label>

                <div className="space-y-2">
                  {season.addons.map((addon, idx) => (
                    <div key={addon.id || idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={80}
                        value={addon.name}
                        onChange={(e) => handleAddonChange(idx, 'name', e.target.value)}
                        placeholder="Название добавки"
                        className={`flex-1 h-8 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                      />
                      <input
                        type="text"
                        maxLength={30}
                        value={addon.priceText}
                        onChange={(e) =>
                          handleAddonChange(idx, 'priceText', e.target.value)
                        }
                        placeholder="+60 ₽"
                        className={`w-28 h-8 px-2.5 rounded-lg border text-xs font-mono ${theme.inputBg}`}
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveAddon(idx)}
                        aria-label={`Удалить ${addon.name}`}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[#B84F4A] hover:bg-black/5 dark:hover:bg-white/5 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* House Beans Footer Editor */}
              <div className={`p-5 rounded-xl border ${theme.surfaceCard} space-y-3.5`}>
                <span className={`block text-xs font-semibold ${theme.accentText}`}>
                  Зерно в кофейне сегодня (нижняя строка ТВ)
                </span>
                <label className="block">
                  <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                    Эспрессо-зерно и вкусовой профиль
                  </span>
                  <input
                    type="text"
                    maxLength={140}
                    value={season.houseBeans.espresso}
                    onChange={(e) =>
                      onUpdateSeasonContent({
                        houseBeans: {
                          ...season.houseBeans,
                          espresso: e.target.value,
                        },
                      })
                    }
                    className={`w-full h-9 px-3 rounded-lg border text-xs ${theme.inputBg}`}
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <label className="block sm:col-span-4">
                    <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                      Метка фильтра
                    </span>
                    <input
                      type="text"
                      maxLength={50}
                      value={season.houseBeans.filterLabel}
                      onChange={(e) =>
                        onUpdateSeasonContent({
                          houseBeans: {
                            ...season.houseBeans,
                            filterLabel: e.target.value,
                          },
                        })
                      }
                      className={`w-full h-9 px-3 rounded-lg border text-xs ${theme.inputBg}`}
                    />
                  </label>
                  <label className="block sm:col-span-8">
                    <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                      Лот фильтра и дескрипторы
                    </span>
                    <input
                      type="text"
                      maxLength={140}
                      value={season.houseBeans.filter}
                      onChange={(e) =>
                        onUpdateSeasonContent({
                          houseBeans: {
                            ...season.houseBeans,
                            filter: e.target.value,
                          },
                        })
                      }
                      className={`w-full h-9 px-3 rounded-lg border text-xs ${theme.inputBg}`}
                    />
                  </label>
                </div>
              </div>

              <div className={`p-5 rounded-xl border ${theme.surfaceCard} space-y-4`}>
                <span className={`block text-xs font-semibold ${theme.accentText}`}>
                  QR-код для гостей
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['kbzhu', 'wifi', 'tips', 'hidden'] as const).map((pid) => (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => onChangeQrPreset(pid)}
                      className={`px-3 py-2 rounded-lg text-xs font-medium border whitespace-nowrap ${
                        qrPreset === pid
                          ? `${theme.primaryButton} border-transparent`
                          : `${theme.inputBg} ${theme.primaryText}`
                      }`}
                    >
                      {pid === 'hidden' ? 'Скрыть' : QR_PRESETS[pid].label}
                    </button>
                  ))}
                </div>

                {qrPreset !== 'hidden' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                    <div className="space-y-3">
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
                          className={`w-full h-9 px-3 rounded-lg border text-xs font-mono ${theme.inputBg}`}
                        />
                      </label>
                      <label className="block">
                        <span className={`block text-[11px] mb-1 ${theme.mutedText}`}>
                          Подпись для гостей
                        </span>
                        <input
                          type="text"
                          maxLength={140}
                          value={qrSubtitle}
                          onChange={(e) => onChangeQrSubtitle(e.target.value)}
                          placeholder={QR_PRESETS[qrPreset].subtitle}
                          className={`w-full h-9 px-3 rounded-lg border text-xs ${theme.inputBg}`}
                        />
                      </label>
                    </div>

                    <QrGuestBlock
                      preset={qrPreset}
                      value={qrValue}
                      customSubtitle={qrSubtitle}
                      darkScreen={darkScreen}
                      theme={theme}
                      compact
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SECTION 6: MULTI-STAFF ACCESS & SECURITY (OWNER ONLY) */}
          {section === 'access' && isOwner && (
            <div className="space-y-6 max-w-4xl">
              <div>
                <h1 className="font-display text-3xl font-semibold tracking-tight">
                  Доступ команды и безопасность
                </h1>
                <p className={`text-sm mt-1 ${theme.mutedText}`}>
                  Выдавайте права бариста и кассирам по их Google-почте и управляйте активными сменами.
                </p>
              </div>

              <form
                onSubmit={handleAddStaff}
                className={`p-5 rounded-xl border ${theme.surfaceCard} space-y-4`}
              >
                <div className="flex items-center gap-2">
                  <UserPlus className={`w-4 h-4 ${theme.accentText}`} />
                  <span className={`text-xs font-semibold ${theme.accentText}`}>
                    Добавить сотрудника по Google-почте
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                      className={`w-full h-9 px-3 rounded-lg border text-xs ${theme.inputBg}`}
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
                      className={`w-full h-9 px-3 rounded-lg border text-xs ${theme.inputBg}`}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setStaffRole('barista')}
                    className={`p-3 rounded-lg border text-left transition-colors ${
                      staffRole === 'barista'
                        ? `${theme.primaryButton} border-transparent`
                        : `${theme.inputBg} ${theme.primaryText}`
                    }`}
                  >
                    <span className="block text-xs font-semibold">Бариста / кассир</span>
                    <span className="block text-[11px] opacity-80 mt-0.5">
                      Заказы, техкарты у кофемашины и стоп-лист позиций
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStaffRole('manager')}
                    className={`p-3 rounded-lg border text-left transition-colors ${
                      staffRole === 'manager'
                        ? `${theme.primaryButton} border-transparent`
                        : `${theme.inputBg} ${theme.primaryText}`
                    }`}
                  >
                    <span className="block text-xs font-semibold">Старший бариста</span>
                    <span className="block text-[11px] opacity-80 mt-0.5">
                      Полный доступ к ценам, меню, техкартам, расписанию и ТВ
                    </span>
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={savingStaff}
                  className={`px-5 h-9 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${theme.primaryButton} ${
                    savingStaff ? 'opacity-60' : ''
                  }`}
                >
                  <Plus className="w-4 h-4" />
                  <span>{savingStaff ? 'Сохранение...' : 'Выдать доступ сотруднику'}</span>
                </button>
              </form>

              <div>
                <h2 className={`text-xs font-semibold mb-2.5 ${theme.mutedText}`}>
                  Список команды ({staffMembers.length})
                </h2>
                {staffMembers.length === 0 ? (
                  <p className={`text-xs py-6 text-center rounded-xl border ${theme.surfaceCard} ${theme.mutedText}`}>
                    Пока доступ есть только у владельца. Добавьте первого бариста или кассира выше.
                  </p>
                ) : (
                  <div className={`divide-y ${theme.rowBorder} rounded-xl border ${theme.surfaceCard} px-4`}>
                    {staffMembers.map((member) => (
                      <div key={member.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-semibold ${
                              member.active ? '' : 'line-through opacity-55'
                            }`}
                          >
                            {member.displayName}
                          </p>
                          <p className={`text-xs font-mono ${theme.mutedText}`}>
                            {member.email} · {member.active ? 'Активен' : 'Приостановлен'}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <select
                            value={member.role}
                            onChange={(e) =>
                              onChangeStaffRole(member.id, e.target.value as StaffRole)
                            }
                            aria-label={`Роль для ${member.displayName}`}
                            className={`h-8 px-2.5 rounded-lg border text-xs ${theme.inputBg}`}
                          >
                            <option value="barista">Бариста / кассир</option>
                            <option value="manager">Старший бариста</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => onToggleStaffActive(member.id, !member.active)}
                            className={`px-3 h-8 rounded-lg border text-xs font-medium whitespace-nowrap ${theme.inputBg}`}
                          >
                            {member.active ? 'Приостановить' : 'Включить'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteStaff(member.id)}
                            aria-label={`Удалить доступ ${member.displayName}`}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#B84F4A] hover:bg-black/5 dark:hover:bg-white/5"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
