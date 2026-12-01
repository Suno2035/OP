import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { doc, onSnapshot, query, where } from 'firebase/firestore';
import { Maximize2, Minimize2, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  MorningComboConfig,
  QR_PRESETS,
  QrPresetId,
  SEASONS,
  SeasonConfig,
  SeasonContentOverride,
  SeasonId,
  TvMenuItem,
} from './data/menuData';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './lib/firebase';
import {
  AccessRole,
  BOARD_ID,
  buildComboFromBoard,
  CloudBoardConfig,
  CloudMenuItemDoc,
  CloudOrderTicket,
  CloudSeasonDoc,
  CloudStaffMember,
  createBaristaOrder,
  deleteMenuItemDoc,
  deleteSeasonOverrideDoc,
  ensureBoardSeeded,
  extractSeasonOverrideFromDoc,
  getStaffDocId,
  menuItemsCollectionRef,
  OrderLineItem,
  ordersCollectionRef,
  removeBaristaOrder,
  removeStaffMember,
  reorderMenuItemsInCloud,
  resetSeasonItemsInCloud,
  saveBoardConfig,
  saveSeasonConfig,
  seasonsCollectionRef,
  setOrderStatus,
  staffCollectionRef,
  staffDocRef,
  StaffRole,
  toggleMenuItemAvailability,
  updateStaffMemberAccess,
  upsertMenuItem,
  upsertStaffMember,
} from './lib/tvSyncService';
import { RateLimitError, ValidationError } from './lib/security';
import { ImageWithFallback } from './components/ImageWithFallback';
import { TvMenuRow } from './components/TvMenuRow';
import {
  MenuEditorDrawer,
  SchedulePreviewMode,
} from './components/MenuEditorDrawer';
import { QrGuestBlock } from './components/QrGuestBlock';
import { ComboSlideView } from './components/ComboSlideView';
import { BaristaStationView } from './components/BaristaStationView';
import { ControlPanelView } from './components/ControlPanelView';

type TvSlideMode = 'board' | 'visual' | 'combo';
type ScreenViewMode = 'tv' | 'station' | 'panel';

const SLIDE_ORDER: TvSlideMode[] = ['board', 'visual', 'combo'];
const OWNER_ADMIN_EMAIL = 'sui312213@gmail.com';
const STORAGE_KEY = 'kromka_tv_suite_v2';

interface PersistedTvState {
  brandName: string;
  tagline: string;
  seasonId: SeasonId;
  darkScreen: boolean;
  autoSlideSeconds: number;
  autoRotateSpotlight: boolean;
  smartScheduleEnabled: boolean;
  eveningStartHour: number;
  eveningDiscountPercent: number;
  qrPreset: QrPresetId;
  qrValue: string;
  qrSubtitle: string;
  itemsBySeason: Partial<Record<SeasonId, TvMenuItem[]>>;
  comboBySeason: Partial<Record<SeasonId, MorningComboConfig>>;
  seasonOverrides: Partial<Record<SeasonId, SeasonContentOverride>>;
}

function buildEffectiveSeason(
  seasonId: SeasonId,
  overrides: Partial<Record<SeasonId, SeasonContentOverride>>,
  combo?: MorningComboConfig
): SeasonConfig {
  const base = SEASONS[seasonId];
  const ov = overrides[seasonId];
  if (!ov && !combo) return base;
  return {
    ...base,
    menuNavLabel: ov?.menuNavLabel ?? base.menuNavLabel,
    visualNavLabel: ov?.visualNavLabel ?? base.visualNavLabel,
    spotlightBadge: ov?.spotlightBadge ?? base.spotlightBadge,
    footerSeasonLabel: ov?.footerSeasonLabel ?? base.footerSeasonLabel,
    heroImage: ov?.heroImage !== undefined ? ov.heroImage : base.heroImage,
    heroTag: ov?.heroTag ?? base.heroTag,
    heroTitle: ov?.heroTitle ?? base.heroTitle,
    heroSubtitle: ov?.heroSubtitle ?? base.heroSubtitle,
    sectionTitles: ov?.sectionTitles
      ? { ...base.sectionTitles, ...ov.sectionTitles }
      : base.sectionTitles,
    sectionUnits: ov?.sectionUnits
      ? { ...base.sectionUnits, ...ov.sectionUnits }
      : base.sectionUnits,
    addonsTitle: ov?.addonsTitle ?? base.addonsTitle,
    addons: ov?.addons ?? base.addons,
    houseBeans: ov?.houseBeans
      ? { ...base.houseBeans, ...ov.houseBeans }
      : base.houseBeans,
    morningCombo: combo ?? base.morningCombo,
  };
}

function SeasonMark({
  seasonId,
  className = '',
}: {
  seasonId: SeasonId;
  className?: string;
}) {
  if (seasonId === 'spring') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
      >
        <path d="M12 12c0-3 1.8-5.5 0-8-1.8 2.5 0 5 0 8Z" />
        <path d="M12 12c2.9-.9 5.8-.1 7.6-2.5-3-.9-5.8 0-7.6 2.5Z" />
        <path d="M12 12c1.8 2.4 1.9 5.4 4.7 6.5 0-3.1-1.8-5.5-4.7-6.5Z" />
        <path d="M12 12c-1.8 2.4-1.9 5.4-4.7 6.5 0-3.1 1.8-5.5 4.7-6.5Z" />
        <path d="M12 12c-2.9-.9-5.8-.1-7.6-2.5 3-.9 5.8 0 7.6 2.5Z" />
        <circle cx="12" cy="12" r="1.3" />
      </svg>
    );
  }
  if (seasonId === 'autumn') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
      >
        <path d="M12 21v-7" />
        <path d="M12 3c-2.5 3.2-6 5.4-6 9.5a6 6 0 0 0 12 0C18 8.4 14.5 6.2 12 3Z" />
        <path d="M12 8.5v5.5" />
      </svg>
    );
  }
  if (seasonId === 'halloween') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
      >
        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        <path d="M19 3v4" />
        <path d="M21 5h-4" />
      </svg>
    );
  }
  return null;
}

function getDefaultState(): PersistedTvState {
  return {
    brandName: 'Кромка',
    tagline: 'Ежедневно 08:00–22:00',
    seasonId: 'spring',
    darkScreen: SEASONS.spring.defaultDark,
    autoSlideSeconds: 25,
    autoRotateSpotlight: true,
    smartScheduleEnabled: true,
    eveningStartHour: 19,
    eveningDiscountPercent: 30,
    qrPreset: 'wifi',
    qrValue: QR_PRESETS.wifi.defaultValue,
    qrSubtitle: QR_PRESETS.wifi.subtitle,
    itemsBySeason: {},
    comboBySeason: {},
    seasonOverrides: {},
  };
}

function loadInitialState(): PersistedTvState {
  const defaults = getDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('kromka_tv_suite_v1');
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedTvState>;
      const validSeason: SeasonId =
        parsed.seasonId && parsed.seasonId in SEASONS ? parsed.seasonId : 'spring';
      return {
        brandName:
          typeof parsed.brandName === 'string' && parsed.brandName.trim()
            ? parsed.brandName
            : defaults.brandName,
        tagline:
          typeof parsed.tagline === 'string' ? parsed.tagline : defaults.tagline,
        seasonId: validSeason,
        darkScreen:
          typeof parsed.darkScreen === 'boolean'
            ? parsed.darkScreen
            : SEASONS[validSeason].defaultDark,
        autoSlideSeconds:
          typeof parsed.autoSlideSeconds === 'number' ? parsed.autoSlideSeconds : 25,
        autoRotateSpotlight:
          typeof parsed.autoRotateSpotlight === 'boolean' ? parsed.autoRotateSpotlight : true,
        smartScheduleEnabled:
          typeof parsed.smartScheduleEnabled === 'boolean'
            ? parsed.smartScheduleEnabled
            : true,
        eveningStartHour:
          typeof parsed.eveningStartHour === 'number' ? parsed.eveningStartHour : 19,
        eveningDiscountPercent:
          typeof parsed.eveningDiscountPercent === 'number'
            ? parsed.eveningDiscountPercent
            : 30,
        qrPreset: parsed.qrPreset ?? 'wifi',
        qrValue: parsed.qrValue ?? QR_PRESETS.wifi.defaultValue,
        qrSubtitle: parsed.qrSubtitle ?? QR_PRESETS.wifi.subtitle,
        itemsBySeason: parsed.itemsBySeason ?? {},
        comboBySeason: parsed.comboBySeason ?? {},
        seasonOverrides: parsed.seasonOverrides ?? {},
      };
    }
  } catch {
    return defaults;
  }
  return defaults;
}

function toCloudConfig(
  s: PersistedTvState,
  combo: MorningComboConfig
): CloudBoardConfig {
  return {
    boardId: BOARD_ID,
    brandName: s.brandName.trim() || 'Кромка',
    tagline: s.tagline,
    seasonId: s.seasonId,
    darkScreen: s.darkScreen,
    autoSlideSeconds: s.autoSlideSeconds,
    autoRotateSpotlight: s.autoRotateSpotlight,
    smartScheduleEnabled: s.smartScheduleEnabled,
    eveningStartHour: s.eveningStartHour,
    eveningDiscountPercent: s.eveningDiscountPercent,
    qrPreset: s.qrPreset,
    qrValue: s.qrValue,
    qrSubtitle: s.qrSubtitle,
    comboTitle: combo.title,
    comboDescription: combo.description,
    comboHours: combo.hours,
    comboPrice: combo.price,
    comboRegularPrice: combo.regularPrice,
  };
}

export default function App() {
  const [state, setState] = useState<PersistedTvState>(loadInitialState);
  const [screenView, setScreenView] = useState<ScreenViewMode>(() => {
    if (typeof window === 'undefined') return 'tv';
    const params = new URLSearchParams(window.location.search);
    if (params.get('panel') === '1' || params.get('admin') === '1') {
      return 'panel';
    }
    if (params.get('station') === '1') {
      return 'station';
    }
    return 'tv';
  });
  const [slideMode, setSlideMode] = useState<TvSlideMode>('board');
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [cleanTvMode, setCleanTvMode] = useState(false);
  const [topHoverRevealed, setTopHoverRevealed] = useState(false);
  const [editorOpen, setEditorOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('barista') === '1';
  });
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [schedulePreview, setSchedulePreview] = useState<SchedulePreviewMode>('auto');
  const [nowDate, setNowDate] = useState(() => new Date());

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [staffRoleDoc, setStaffRoleDoc] = useState<{ active: boolean; role: StaffRole } | null>(
    null
  );
  const [staffMembers, setStaffMembers] = useState<CloudStaffMember[]>([]);
  const [cloudConnected, setCloudConnected] = useState(false);
  const [orders, setOrders] = useState<CloudOrderTicket[]>([]);
  const [securityNotice, setSecurityNotice] = useState<string | null>(null);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  const hideBarTimerRef = useRef<number | null>(null);
  const seededUidRef = useRef<string | null>(null);
  const boardSyncTimerRef = useRef<number | null>(null);
  const seasonSyncTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  if (asyncError) {
    throw asyncError;
  }

  const accessRole: AccessRole = useMemo(() => {
    if (!user || !user.emailVerified || !user.email) return 'none';
    if (user.email.toLowerCase() === OWNER_ADMIN_EMAIL) return 'owner';
    if (staffRoleDoc?.active) return staffRoleDoc.role;
    return 'none';
  }, [user, staffRoleDoc]);

  const isOwner = accessRole === 'owner';
  const canEditMenuAndBrand = accessRole === 'owner' || accessRole === 'manager';
  const canManageOrdersCloud = accessRole !== 'none';
  const canToggleStopListCloud = accessRole !== 'none';

  const baseSeason = SEASONS[state.seasonId];

  const activeItems = useMemo(
    () => state.itemsBySeason[state.seasonId] ?? baseSeason.items,
    [state.itemsBySeason, state.seasonId, baseSeason.items]
  );

  const activeCombo = useMemo(
    () => state.comboBySeason[state.seasonId] ?? baseSeason.morningCombo,
    [state.comboBySeason, state.seasonId, baseSeason.morningCombo]
  );

  const season = useMemo(
    () => buildEffectiveSeason(state.seasonId, state.seasonOverrides, activeCombo),
    [state.seasonId, state.seasonOverrides, activeCombo]
  );
  const { theme } = season;

  const effectiveHour = useMemo(() => {
    if (schedulePreview === 'morning') return 9;
    if (schedulePreview === 'day') return 14;
    if (schedulePreview === 'evening') return 20;
    return nowDate.getHours();
  }, [schedulePreview, nowDate]);

  const isMorningSchedule =
    state.smartScheduleEnabled && effectiveHour >= 6 && effectiveHour < 11;
  const isEveningSchedule =
    state.smartScheduleEnabled && effectiveHour >= state.eveningStartHour;

  const clockText = useMemo(
    () => nowDate.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
    [nowDate]
  );

  const readyOrders = useMemo(
    () => orders.filter((o) => o.status === 'ready'),
    [orders]
  );
  const preparingOrders = useMemo(
    () => orders.filter((o) => o.status === 'preparing'),
    [orders]
  );

  const isTvCleanFullscreen = nativeFullscreen || cleanTvMode;
  const showHeaderBar = !isTvCleanFullscreen || topHoverRevealed || editorOpen;

  const showSecurityNotice = useCallback((message: string) => {
    setSecurityNotice(message);
    if (noticeTimerRef.current) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setSecurityNotice(null);
    }, 6000);
  }, []);

  const runCloudTask = useCallback(
    (promise: Promise<void>) => {
      void promise.catch((err) => {
        if (err instanceof RateLimitError || err instanceof ValidationError) {
          showSecurityNotice(err.message);
          return;
        }
        setAsyncError(err instanceof Error ? err : new Error(String(err)));
      });
    },
    [showSecurityNotice]
  );

  const scheduleBoardConfigSync = useCallback(
    (nextState: PersistedTvState) => {
      if (!canEditMenuAndBrand) return;
      if (boardSyncTimerRef.current) {
        window.clearTimeout(boardSyncTimerRef.current);
      }
      const nextCombo =
        nextState.comboBySeason[nextState.seasonId] ??
        SEASONS[nextState.seasonId].morningCombo;
      const payload = toCloudConfig(nextState, nextCombo);
      boardSyncTimerRef.current = window.setTimeout(() => {
        runCloudTask(saveBoardConfig(payload));
      }, 280);
    },
    [canEditMenuAndBrand, runCloudTask]
  );

  const scheduleSeasonConfigSync = useCallback(
    (sid: SeasonId, nextState: PersistedTvState) => {
      if (!canEditMenuAndBrand) return;
      if (seasonSyncTimerRef.current) {
        window.clearTimeout(seasonSyncTimerRef.current);
      }
      const nextCombo =
        nextState.comboBySeason[sid] ?? SEASONS[sid].morningCombo;
      const mergedSeason = buildEffectiveSeason(
        sid,
        nextState.seasonOverrides,
        nextCombo
      );
      seasonSyncTimerRef.current = window.setTimeout(() => {
        runCloudTask(saveSeasonConfig(sid, mergedSeason, nextCombo));
      }, 320);
    },
    [canEditMenuAndBrand, runCloudTask]
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setStaffRoleDoc(null);
        setStaffMembers([]);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Resolve current employee's private RBAC role document (SHA-256 of lowercase email)
  useEffect(() => {
    if (!authReady || !user?.emailVerified || !user.email) {
      setStaffRoleDoc(null);
      return;
    }
    const lowerEmail = user.email.toLowerCase();
    if (lowerEmail === OWNER_ADMIN_EMAIL) {
      setStaffRoleDoc(null);
      return;
    }

    let cancelled = false;
    let unsubStaffSelf: (() => void) | undefined;

    void getStaffDocId(lowerEmail).then((staffId) => {
      if (cancelled) return;
      unsubStaffSelf = onSnapshot(
        staffDocRef(staffId),
        (snap) => {
          if (!snap.exists()) {
            setStaffRoleDoc(null);
            return;
          }
          const data = snap.data() as Partial<CloudStaffMember>;
          const validRole: StaffRole = data.role === 'manager' ? 'manager' : 'barista';
          setStaffRoleDoc({
            active: data.active === true,
            role: validRole,
          });
        },
        (err) => {
          try {
            handleFirestoreError(err, OperationType.GET, `boards/${BOARD_ID}/staff/${staffId}`);
          } catch (wrapped) {
            setAsyncError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
          }
        }
      );
    });

    return () => {
      cancelled = true;
      if (unsubStaffSelf) unsubStaffSelf();
    };
  }, [authReady, user]);

  // Owner-only live staff list subscription
  useEffect(() => {
    if (!authReady || !isOwner) {
      setStaffMembers([]);
      return;
    }

    const q = query(staffCollectionRef(), where('boardId', '==', BOARD_ID));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: CloudStaffMember[] = snap.docs.map((d) => {
          const data = d.data() as Omit<CloudStaffMember, 'id'>;
          return {
            id: d.id,
            boardId: data.boardId ?? BOARD_ID,
            email: data.email ?? '',
            displayName: data.displayName ?? 'Сотрудник',
            role: data.role === 'manager' ? 'manager' : 'barista',
            active: data.active === true,
            addedBy: data.addedBy ?? '',
            createdAt: data.createdAt ?? null,
            updatedAt: data.updatedAt ?? null,
          };
        });
        list.sort((a, b) => a.displayName.localeCompare(b.displayName, 'ru'));
        setStaffMembers(list);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, `boards/${BOARD_ID}/staff`);
        } catch (wrapped) {
          setAsyncError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );

    return () => unsub();
  }, [authReady, isOwner]);

  useEffect(() => {
    if (!authReady || !isOwner || !user) return;
    if (seededUidRef.current === user.uid) return;
    seededUidRef.current = user.uid;
    runCloudTask(ensureBoardSeeded(toCloudConfig(state, activeCombo)));
  }, [authReady, isOwner, user, state, activeCombo, runCloudTask]);

  useEffect(() => {
    const boardRef = doc(db, 'boards', BOARD_ID);
    const unsubBoard = onSnapshot(
      boardRef,
      (snap) => {
        if (!snap.exists()) {
          setCloudConnected(false);
          return;
        }
        setCloudConnected(true);
        const data = snap.data() as Partial<CloudBoardConfig>;
        setState((prev) => {
          const nextSeason: SeasonId =
            data.seasonId && data.seasonId in SEASONS ? data.seasonId : prev.seasonId;
          const fallbackCombo = SEASONS[nextSeason].morningCombo;
          const mergedCombo = buildComboFromBoard(data, fallbackCombo);
          return {
            ...prev,
            brandName:
              typeof data.brandName === 'string' && data.brandName.trim()
                ? data.brandName
                : prev.brandName,
            tagline:
              typeof data.tagline === 'string' ? data.tagline : prev.tagline,
            seasonId: nextSeason,
            darkScreen:
              typeof data.darkScreen === 'boolean' ? data.darkScreen : prev.darkScreen,
            autoSlideSeconds:
              typeof data.autoSlideSeconds === 'number'
                ? data.autoSlideSeconds
                : prev.autoSlideSeconds,
            autoRotateSpotlight:
              typeof data.autoRotateSpotlight === 'boolean'
                ? data.autoRotateSpotlight
                : prev.autoRotateSpotlight,
            smartScheduleEnabled:
              typeof data.smartScheduleEnabled === 'boolean'
                ? data.smartScheduleEnabled
                : prev.smartScheduleEnabled,
            eveningStartHour:
              typeof data.eveningStartHour === 'number'
                ? data.eveningStartHour
                : prev.eveningStartHour,
            eveningDiscountPercent:
              typeof data.eveningDiscountPercent === 'number'
                ? data.eveningDiscountPercent
                : prev.eveningDiscountPercent,
            qrPreset: data.qrPreset ?? prev.qrPreset,
            qrValue: typeof data.qrValue === 'string' ? data.qrValue : prev.qrValue,
            qrSubtitle:
              typeof data.qrSubtitle === 'string' ? data.qrSubtitle : prev.qrSubtitle,
            comboBySeason: {
              ...prev.comboBySeason,
              [nextSeason]: mergedCombo,
            },
          };
        });
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.GET, `boards/${BOARD_ID}`);
        } catch (wrapped) {
          setAsyncError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );

    const itemsQ = query(
      menuItemsCollectionRef(),
      where('boardId', '==', BOARD_ID)
    );
    const unsubItems = onSnapshot(
      itemsQ,
      (snap) => {
        if (snap.empty) return;
        const grouped: Partial<Record<SeasonId, Array<{ sortOrder: number; item: TvMenuItem }>>> =
          {};
        snap.docs.forEach((docSnap) => {
          const data = docSnap.data() as Partial<CloudMenuItemDoc>;
          const sid = data.seasonId;
          if (!sid || !(sid in SEASONS)) return;
          const prefix = `${sid}__`;
          const rawId = docSnap.id.startsWith(prefix)
            ? docSnap.id.slice(prefix.length)
            : docSnap.id;
          const item: TvMenuItem = {
            id: rawId,
            section: data.section ?? 'signatures',
            name: data.name ?? 'Напиток',
            note: data.note,
            singleSize: data.singleSize,
            price250: data.price250,
            price350: data.price350,
            singlePrice: data.singlePrice,
            image: data.image,
            spotlight: data.spotlight,
            tags: data.tags,
            techCard: data.techCard,
            available: data.available ?? true,
          };
          if (!grouped[sid]) grouped[sid] = [];
          grouped[sid]!.push({
            sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 999,
            item,
          });
        });

        setState((prev) => {
          const nextItemsBySeason = { ...prev.itemsBySeason };
          (Object.keys(grouped) as SeasonId[]).forEach((sid) => {
            const list = grouped[sid];
            if (list && list.length > 0) {
              list.sort((a, b) => a.sortOrder - b.sortOrder);
              nextItemsBySeason[sid] = list.map((entry) => entry.item);
            }
          });
          return { ...prev, itemsBySeason: nextItemsBySeason };
        });
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, `boards/${BOARD_ID}/menuItems`);
        } catch (wrapped) {
          setAsyncError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );

    const ordersQ = query(
      ordersCollectionRef(),
      where('boardId', '==', BOARD_ID)
    );
    const unsubOrders = onSnapshot(
      ordersQ,
      (snap) => {
        const nextOrders: CloudOrderTicket[] = snap.docs.map((d) => {
          const data = d.data() as Omit<CloudOrderTicket, 'id'>;
          return {
            id: d.id,
            boardId: data.boardId ?? BOARD_ID,
            orderNumber: data.orderNumber ?? '—',
            guestLabel: data.guestLabel,
            status: data.status === 'ready' ? 'ready' : 'preparing',
            items: Array.isArray(data.items) ? data.items : undefined,
            createdAt: data.createdAt ?? null,
          };
        });
        nextOrders.sort((a, b) => {
          const ta = a.createdAt?.toMillis?.() ?? 0;
          const tb = b.createdAt?.toMillis?.() ?? 0;
          return ta - tb;
        });
        setOrders(nextOrders);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, `boards/${BOARD_ID}/orders`);
        } catch (wrapped) {
          setAsyncError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );

    const seasonsQ = query(
      seasonsCollectionRef(),
      where('boardId', '==', BOARD_ID)
    );
    const unsubSeasons = onSnapshot(
      seasonsQ,
      (snap) => {
        setState((prev) => {
          const nextOverrides: Partial<Record<SeasonId, SeasonContentOverride>> = {};
          const nextCombos = { ...prev.comboBySeason };
          snap.docs.forEach((docSnap) => {
            const data = docSnap.data() as Partial<CloudSeasonDoc>;
            const sid = data.seasonId;
            if (!sid || !(sid in SEASONS)) return;
            const { override, combo } = extractSeasonOverrideFromDoc(data, sid);
            nextOverrides[sid] = override;
            nextCombos[sid] = combo;
          });
          return {
            ...prev,
            seasonOverrides: nextOverrides,
            comboBySeason: nextCombos,
          };
        });
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, `boards/${BOARD_ID}/seasons`);
        } catch (wrapped) {
          setAsyncError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );

    return () => {
      unsubBoard();
      unsubItems();
      unsubOrders();
      unsubSeasons();
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (state.darkScreen) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.darkScreen]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      return;
    }
  }, [state]);

  useEffect(() => {
    const updateClock = () => setNowDate(new Date());
    updateClock();
    const interval = window.setInterval(updateClock, 15000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const onFs = () => {
      const isFs = Boolean(document.fullscreenElement);
      setNativeFullscreen(isFs);
      if (isFs) {
        setTopHoverRevealed(false);
      }
    };
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  useEffect(() => {
    if (!cleanTvMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !editorOpen) {
        setCleanTvMode(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cleanTvMode, editorOpen]);

  const revealTopBarTemporarily = useCallback(() => {
    setTopHoverRevealed(true);
    if (hideBarTimerRef.current) {
      window.clearTimeout(hideBarTimerRef.current);
    }
    hideBarTimerRef.current = window.setTimeout(() => {
      setTopHoverRevealed(false);
    }, 3200);
  }, []);

  useEffect(() => {
    if (!isTvCleanFullscreen) {
      setTopHoverRevealed(false);
      if (hideBarTimerRef.current) window.clearTimeout(hideBarTimerRef.current);
      return;
    }

    const onMouseMove = (e: MouseEvent) => {
      if (e.clientY <= 68) {
        revealTopBarTemporarily();
      }
    };
    window.addEventListener('mousemove', onMouseMove);
    return () => window.removeEventListener('mousemove', onMouseMove);
  }, [isTvCleanFullscreen, revealTopBarTemporarily]);

  useEffect(() => {
    if (state.autoSlideSeconds <= 0 || editorOpen) return;
    const timer = window.setInterval(() => {
      setSlideMode((prev) => {
        const idx = SLIDE_ORDER.indexOf(prev);
        return SLIDE_ORDER[(idx + 1) % SLIDE_ORDER.length];
      });
    }, state.autoSlideSeconds * 1000);
    return () => window.clearInterval(timer);
  }, [state.autoSlideSeconds, editorOpen]);

  const spotlightItems = useMemo(
    () => activeItems.filter((item) => item.spotlight && item.image),
    [activeItems]
  );

  useEffect(() => {
    if (
      !state.autoRotateSpotlight ||
      spotlightItems.length <= 1 ||
      editorOpen ||
      slideMode !== 'board'
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setSpotlightIndex((prev) => (prev + 1) % spotlightItems.length);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [state.autoRotateSpotlight, spotlightItems.length, editorOpen, slideMode]);

  const activeSpotlight =
    spotlightItems[spotlightIndex % Math.max(1, spotlightItems.length)] ??
    spotlightItems[0];

  const toggleTvFullscreen = async () => {
    if (isTvCleanFullscreen) {
      setCleanTvMode(false);
      if (document.fullscreenElement) {
        try {
          await document.exitFullscreen();
        } catch {
          return;
        }
      }
      return;
    }

    setTopHoverRevealed(false);
    try {
      await document.documentElement.requestFullscreen();
    } catch {
      setCleanTvMode(true);
    }
  };

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      return;
    }
  };

  const handleSignOut = async () => {
    seededUidRef.current = null;
    try {
      await signOut(auth);
    } catch {
      return;
    }
  };

  const updateBoardState = (updater: (prev: PersistedTvState) => PersistedTvState) => {
    const next = updater(state);
    setState(next);
    scheduleBoardConfigSync(next);
  };

  const handleChangeSeason = (newSeasonId: SeasonId) => {
    setSpotlightIndex(0);
    updateBoardState((prev) => ({
      ...prev,
      seasonId: newSeasonId,
      darkScreen: SEASONS[newSeasonId].defaultDark,
    }));
  };

  const handleToggleAvailable = (id: string) => {
    if (user && !canToggleStopListCloud) {
      showSecurityNotice('Войдите под аккаунтом сотрудника или владельца, чтобы менять стоп-лист.');
      return;
    }

    const sid = state.seasonId;
    const currentList = state.itemsBySeason[sid] ?? SEASONS[sid].items;
    const idx = currentList.findIndex((item) => item.id === id);
    if (idx < 0) return;

    const updatedItem: TvMenuItem = {
      ...currentList[idx],
      available: !currentList[idx].available,
    };
    const nextList = currentList.map((item, i) => (i === idx ? updatedItem : item));

    setState((prev) => ({
      ...prev,
      itemsBySeason: { ...prev.itemsBySeason, [sid]: nextList },
    }));

    if (accessRole === 'barista') {
      runCloudTask(toggleMenuItemAvailability(sid, updatedItem.id, updatedItem.available));
    } else if (canEditMenuAndBrand) {
      runCloudTask(upsertMenuItem(sid, updatedItem, idx));
    }
  };

  const handleSaveItem = (savedItem: TvMenuItem) => {
    if (user && !canEditMenuAndBrand) return;
    const sid = state.seasonId;
    const currentList = state.itemsBySeason[sid] ?? SEASONS[sid].items;
    const existingIdx = currentList.findIndex((i) => i.id === savedItem.id);
    const targetOrder = existingIdx >= 0 ? existingIdx : currentList.length;
    const nextList =
      existingIdx >= 0
        ? currentList.map((i, idx) => (idx === existingIdx ? savedItem : i))
        : [...currentList, savedItem];

    setState((prev) => ({
      ...prev,
      itemsBySeason: { ...prev.itemsBySeason, [sid]: nextList },
    }));

    if (canEditMenuAndBrand) {
      runCloudTask(upsertMenuItem(sid, savedItem, targetOrder));
    }
  };

  const handleDeleteItem = (id: string) => {
    if (user && !canEditMenuAndBrand) return;
    const sid = state.seasonId;
    setState((prev) => {
      const currentList = prev.itemsBySeason[prev.seasonId] ?? SEASONS[prev.seasonId].items;
      const nextList = currentList.filter((i) => i.id !== id);
      return {
        ...prev,
        itemsBySeason: { ...prev.itemsBySeason, [prev.seasonId]: nextList },
      };
    });

    if (canEditMenuAndBrand) {
      runCloudTask(deleteMenuItemDoc(sid, id));
    }
  };

  const handleMoveItem = (id: string, direction: 'up' | 'down') => {
    if (user && !canEditMenuAndBrand) return;
    const sid = state.seasonId;
    const currentList = [...(state.itemsBySeason[sid] ?? SEASONS[sid].items)];
    const idx = currentList.findIndex((i) => i.id === id);
    if (idx < 0) return;
    const itemSection = currentList[idx].section;

    let targetIdx = -1;
    if (direction === 'up') {
      for (let i = idx - 1; i >= 0; i -= 1) {
        if (currentList[i].section === itemSection) {
          targetIdx = i;
          break;
        }
      }
    } else {
      for (let i = idx + 1; i < currentList.length; i += 1) {
        if (currentList[i].section === itemSection) {
          targetIdx = i;
          break;
        }
      }
    }
    if (targetIdx < 0) return;

    const nextList = [...currentList];
    const tmp = nextList[idx];
    nextList[idx] = nextList[targetIdx];
    nextList[targetIdx] = tmp;

    setState((prev) => ({
      ...prev,
      itemsBySeason: { ...prev.itemsBySeason, [sid]: nextList },
    }));

    if (canEditMenuAndBrand) {
      runCloudTask(reorderMenuItemsInCloud(sid, nextList));
    }
  };

  const handleResetSeason = () => {
    if (user && !canEditMenuAndBrand) return;
    const sid = state.seasonId;
    updateBoardState((prev) => {
      const nextItems = { ...prev.itemsBySeason };
      delete nextItems[prev.seasonId];
      const nextCombos = { ...prev.comboBySeason };
      delete nextCombos[prev.seasonId];
      const nextOverrides = { ...prev.seasonOverrides };
      delete nextOverrides[prev.seasonId];
      return {
        ...prev,
        itemsBySeason: nextItems,
        comboBySeason: nextCombos,
        seasonOverrides: nextOverrides,
      };
    });

    if (canEditMenuAndBrand) {
      runCloudTask(resetSeasonItemsInCloud(sid));
      runCloudTask(deleteSeasonOverrideDoc(sid));
    }
  };

  const handleUpdateCombo = (patch: Partial<MorningComboConfig>) => {
    const sid = state.seasonId;
    const base = state.comboBySeason[sid] ?? SEASONS[sid].morningCombo;
    const nextState: PersistedTvState = {
      ...state,
      comboBySeason: {
        ...state.comboBySeason,
        [sid]: { ...base, ...patch },
      },
    };
    setState(nextState);
    scheduleBoardConfigSync(nextState);
    scheduleSeasonConfigSync(sid, nextState);
  };

  const handleUpdateSeasonContent = (patch: Partial<SeasonContentOverride>) => {
    if (user && !canEditMenuAndBrand) return;
    const sid = state.seasonId;
    const currentOverride = state.seasonOverrides[sid] ?? {};
    const nextState: PersistedTvState = {
      ...state,
      seasonOverrides: {
        ...state.seasonOverrides,
        [sid]: { ...currentOverride, ...patch },
      },
    };
    setState(nextState);
    scheduleSeasonConfigSync(sid, nextState);
  };

  const handleChangeQrPreset = (preset: QrPresetId) => {
    updateBoardState((prev) => ({
      ...prev,
      qrPreset: preset,
      qrValue: preset === 'hidden' ? prev.qrValue : QR_PRESETS[preset].defaultValue,
      qrSubtitle: preset === 'hidden' ? prev.qrSubtitle : QR_PRESETS[preset].subtitle,
    }));
  };

  const handleCreateOrder = (
    orderNumber: string,
    guestLabel: string,
    items: OrderLineItem[] = []
  ) => {
    if (user && !canManageOrdersCloud) {
      showSecurityNotice('Недостаточно прав для создания заказа.');
      return;
    }
    if (canManageOrdersCloud) {
      runCloudTask(createBaristaOrder(orderNumber, guestLabel, items));
      return;
    }
    const localTicket: CloudOrderTicket = {
      id: `local_${Date.now()}`,
      boardId: BOARD_ID,
      orderNumber,
      guestLabel: guestLabel || undefined,
      status: 'preparing',
      items: items.length > 0 ? items : undefined,
      createdAt: null,
    };
    setOrders((prev) => [...prev, localTicket]);
  };

  const handleToggleOrderStatus = (
    orderId: string,
    nextStatus: 'preparing' | 'ready'
  ) => {
    if (canManageOrdersCloud && !orderId.startsWith('local_')) {
      runCloudTask(setOrderStatus(orderId, nextStatus));
      return;
    }
    if (!user) {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
      );
    }
  };

  const handleDeleteOrder = (orderId: string) => {
    if (canManageOrdersCloud && !orderId.startsWith('local_')) {
      runCloudTask(removeBaristaOrder(orderId));
      return;
    }
    if (!user) {
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
    }
  };

  const handleSaveStaff = async (params: {
    email: string;
    displayName: string;
    role: StaffRole;
  }): Promise<boolean> => {
    if (!isOwner || !user) return false;
    try {
      await upsertStaffMember({
        email: params.email,
        displayName: params.displayName,
        role: params.role,
        addedByUid: user.uid,
      });
      return true;
    } catch (err) {
      if (err instanceof RateLimitError || err instanceof ValidationError) {
        showSecurityNotice(err.message);
        return false;
      }
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
      return false;
    }
  };

  const handleToggleStaffActive = (staffId: string, nextActive: boolean) => {
    if (!isOwner) return;
    runCloudTask(updateStaffMemberAccess(staffId, { active: nextActive }));
  };

  const handleChangeStaffRole = (staffId: string, role: StaffRole) => {
    if (!isOwner) return;
    runCloudTask(updateStaffMemberAccess(staffId, { role }));
  };

  const handleDeleteStaff = (staffId: string) => {
    if (!isOwner) return;
    runCloudTask(removeStaffMember(staffId));
  };

  const classics = useMemo(
    () => activeItems.filter((i) => i.section === 'classics'),
    [activeItems]
  );
  const signatures = useMemo(
    () => activeItems.filter((i) => i.section === 'signatures'),
    [activeItems]
  );
  const filterTea = useMemo(
    () => activeItems.filter((i) => i.section === 'filter_tea'),
    [activeItems]
  );
  const pastry = useMemo(
    () => activeItems.filter((i) => i.section === 'pastry'),
    [activeItems]
  );

  const openStationMode = () => {
    setScreenView('station');
    setEditorOpen(false);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('barista');
      url.searchParams.delete('panel');
      url.searchParams.delete('admin');
      url.searchParams.set('station', '1');
      window.history.replaceState({}, '', url.toString());
    }
  };

  const openPanelMode = () => {
    setScreenView('panel');
    setEditorOpen(false);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('barista');
      url.searchParams.delete('station');
      url.searchParams.delete('admin');
      url.searchParams.set('panel', '1');
      window.history.replaceState({}, '', url.toString());
    }
  };

  const openTvMode = () => {
    setScreenView('tv');
    setEditorOpen(false);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('station');
      url.searchParams.delete('panel');
      url.searchParams.delete('admin');
      window.history.replaceState({}, '', url.toString());
    }
  };

  const editorDrawerNode = (
    <MenuEditorDrawer
      open={editorOpen}
      user={user}
      authReady={authReady}
      accessRole={accessRole}
      cloudConnected={cloudConnected}
      staffMembers={staffMembers}
      securityNotice={securityNotice}
      onDismissSecurityNotice={() => setSecurityNotice(null)}
      brandName={state.brandName}
      tagline={state.tagline}
      season={season}
      items={activeItems}
      orders={orders}
      autoSlideSeconds={state.autoSlideSeconds}
      autoRotateSpotlight={state.autoRotateSpotlight}
      smartScheduleEnabled={state.smartScheduleEnabled}
      eveningStartHour={state.eveningStartHour}
      eveningDiscountPercent={state.eveningDiscountPercent}
      schedulePreview={schedulePreview}
      combo={activeCombo}
      qrPreset={state.qrPreset}
      qrValue={state.qrValue}
      qrSubtitle={state.qrSubtitle}
      onSignIn={handleSignIn}
      onSignOut={handleSignOut}
      onUpdateBrand={(brandName, tagline) =>
        updateBoardState((p) => ({ ...p, brandName, tagline }))
      }
      onChangeSeason={handleChangeSeason}
      onChangeAutoSlide={(sec) =>
        updateBoardState((p) => ({ ...p, autoSlideSeconds: sec }))
      }
      onToggleAutoRotateSpotlight={() =>
        updateBoardState((p) => ({
          ...p,
          autoRotateSpotlight: !p.autoRotateSpotlight,
        }))
      }
      onUpdateSchedule={(patch) =>
        updateBoardState((p) => ({ ...p, ...patch }))
      }
      onChangeSchedulePreview={setSchedulePreview}
      onUpdateCombo={handleUpdateCombo}
      onChangeQrPreset={handleChangeQrPreset}
      onChangeQrValue={(val) =>
        updateBoardState((p) => ({ ...p, qrValue: val }))
      }
      onChangeQrSubtitle={(val) =>
        updateBoardState((p) => ({ ...p, qrSubtitle: val }))
      }
      onClose={() => setEditorOpen(false)}
      onToggleAvailable={handleToggleAvailable}
      onSaveItem={handleSaveItem}
      onDeleteItem={handleDeleteItem}
      onCreateOrder={handleCreateOrder}
      onToggleOrderStatus={handleToggleOrderStatus}
      onDeleteOrder={handleDeleteOrder}
      onOpenStation={openStationMode}
      onOpenPanel={openPanelMode}
      onResetSeason={handleResetSeason}
      onSaveStaff={handleSaveStaff}
      onToggleStaffActive={handleToggleStaffActive}
      onChangeStaffRole={handleChangeStaffRole}
      onDeleteStaff={handleDeleteStaff}
    />
  );

  if (screenView === 'panel') {
    return (
      <>
        <ControlPanelView
          brandName={state.brandName}
          tagline={state.tagline}
          season={season}
          items={activeItems}
          orders={orders}
          darkScreen={state.darkScreen}
          autoSlideSeconds={state.autoSlideSeconds}
          autoRotateSpotlight={state.autoRotateSpotlight}
          smartScheduleEnabled={state.smartScheduleEnabled}
          eveningStartHour={state.eveningStartHour}
          eveningDiscountPercent={state.eveningDiscountPercent}
          schedulePreview={schedulePreview}
          combo={activeCombo}
          qrPreset={state.qrPreset}
          qrValue={state.qrValue}
          qrSubtitle={state.qrSubtitle}
          user={user}
          authReady={authReady}
          accessRole={accessRole}
          cloudConnected={cloudConnected}
          staffMembers={staffMembers}
          securityNotice={securityNotice}
          onDismissSecurityNotice={() => setSecurityNotice(null)}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onToggleDark={() =>
            updateBoardState((p) => ({ ...p, darkScreen: !p.darkScreen }))
          }
          onUpdateBrand={(brandName, tagline) =>
            updateBoardState((p) => ({ ...p, brandName, tagline }))
          }
          onChangeSeason={handleChangeSeason}
          onChangeAutoSlide={(sec) =>
            updateBoardState((p) => ({ ...p, autoSlideSeconds: sec }))
          }
          onToggleAutoRotateSpotlight={() =>
            updateBoardState((p) => ({
              ...p,
              autoRotateSpotlight: !p.autoRotateSpotlight,
            }))
          }
          onUpdateSchedule={(patch) =>
            updateBoardState((p) => ({ ...p, ...patch }))
          }
          onChangeSchedulePreview={setSchedulePreview}
          onUpdateCombo={handleUpdateCombo}
          onUpdateSeasonContent={handleUpdateSeasonContent}
          onChangeQrPreset={handleChangeQrPreset}
          onChangeQrValue={(val) =>
            updateBoardState((p) => ({ ...p, qrValue: val }))
          }
          onChangeQrSubtitle={(val) =>
            updateBoardState((p) => ({ ...p, qrSubtitle: val }))
          }
          onToggleAvailable={handleToggleAvailable}
          onSaveItem={handleSaveItem}
          onMoveItem={handleMoveItem}
          onDeleteItem={handleDeleteItem}
          onCreateOrder={handleCreateOrder}
          onToggleOrderStatus={handleToggleOrderStatus}
          onDeleteOrder={handleDeleteOrder}
          onResetSeason={handleResetSeason}
          onSaveStaff={handleSaveStaff}
          onToggleStaffActive={handleToggleStaffActive}
          onChangeStaffRole={handleChangeStaffRole}
          onDeleteStaff={handleDeleteStaff}
          onSwitchToTv={openTvMode}
          onSwitchToStation={openStationMode}
          onOpenQuickDrawer={() => setEditorOpen(true)}
        />
        {editorDrawerNode}
      </>
    );
  }

  if (screenView === 'station') {
    return (
      <>
        <BaristaStationView
          brandName={state.brandName}
          season={season}
          items={activeItems}
          orders={orders}
          darkScreen={state.darkScreen}
          user={user}
          accessRole={accessRole}
          cloudConnected={cloudConnected}
          securityNotice={securityNotice}
          onDismissSecurityNotice={() => setSecurityNotice(null)}
          onToggleDark={() =>
            updateBoardState((p) => ({ ...p, darkScreen: !p.darkScreen }))
          }
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onToggleOrderStatus={handleToggleOrderStatus}
          onDeleteOrder={handleDeleteOrder}
          onSwitchToTv={openTvMode}
          onOpenCashier={() => setEditorOpen(true)}
        />
        {editorDrawerNode}
      </>
    );
  }

  return (
    <div
      className={`min-h-screen flex flex-col ${theme.pageBg} ${theme.primaryText} transition-colors duration-200 select-none relative`}
    >
      {isTvCleanFullscreen && !showHeaderBar && (
        <div
          onClick={revealTopBarTemporarily}
          onTouchStart={revealTopBarTemporarily}
          className="fixed top-0 left-0 right-0 h-5 z-40"
          aria-hidden="true"
        />
      )}

      <header
        className={`h-14 px-6 xl:px-10 border-b ${theme.headerBorder} flex items-center justify-between gap-8 transition-all duration-200 ${
          isTvCleanFullscreen
            ? `fixed top-0 left-0 right-0 z-40 backdrop-blur-md ${theme.pageBg}/95 ${
                showHeaderBar
                  ? 'translate-y-0 opacity-100'
                  : '-translate-y-full opacity-0 pointer-events-none'
              }`
            : 'shrink-0'
        }`}
      >
        <a
          href="#tv-board"
          onClick={(e) => {
            e.preventDefault();
            setSlideMode('board');
          }}
          className={`font-display text-2xl xl:text-[28px] font-semibold tracking-tight ${theme.primaryText} whitespace-nowrap shrink-0`}
        >
          {state.brandName || 'Кромка'}
        </a>

        <nav
          aria-label="Управление экраном"
          className={`hidden md:flex items-center gap-6 xl:gap-7 text-xs xl:text-sm font-medium ${theme.mutedText}`}
        >
          <button
            type="button"
            onClick={() => setSlideMode('board')}
            className={`whitespace-nowrap shrink-0 transition-colors underline-offset-4 ${
              slideMode === 'board'
                ? `${theme.primaryText} underline ${theme.accentUnderline}`
                : 'hover:opacity-80'
            }`}
          >
            {season.menuNavLabel}
          </button>

          <button
            type="button"
            onClick={() => setSlideMode('visual')}
            className={`whitespace-nowrap shrink-0 transition-colors underline-offset-4 ${
              slideMode === 'visual'
                ? `${theme.primaryText} underline ${theme.accentUnderline}`
                : 'hover:opacity-80'
            }`}
          >
            {season.visualNavLabel}
          </button>

          <button
            type="button"
            onClick={() => setSlideMode('combo')}
            className={`whitespace-nowrap shrink-0 transition-colors underline-offset-4 ${
              slideMode === 'combo'
                ? `${theme.primaryText} underline ${theme.accentUnderline}`
                : 'hover:opacity-80'
            }`}
          >
            Комбо дня
          </button>

          <button
            type="button"
            onClick={() =>
              updateBoardState((p) => ({ ...p, darkScreen: !p.darkScreen }))
            }
            className="whitespace-nowrap shrink-0 hover:opacity-80 transition-colors"
          >
            {state.darkScreen ? 'Светлый экран' : 'Тёмный экран'}
          </button>

          <button
            type="button"
            onClick={() => setEditorOpen(true)}
            className="whitespace-nowrap shrink-0 hover:opacity-80 transition-colors"
          >
            Пульт бариста
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={toggleTvFullscreen}
            className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${theme.primaryButton}`}
          >
            {isTvCleanFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Выйти с ТВ</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Чистый ТВ-экран</span>
              </>
            )}
          </button>
        </div>
      </header>

      {!isTvCleanFullscreen && (
        <div
          className={`md:hidden px-4 py-2 border-b ${theme.headerBorder} flex items-center justify-between gap-2 text-xs`}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSlideMode('board')}
              className={slideMode === 'board' ? 'font-semibold underline' : 'opacity-70'}
            >
              Меню
            </button>
            <button
              type="button"
              onClick={() => setSlideMode('visual')}
              className={slideMode === 'visual' ? 'font-semibold underline' : 'opacity-70'}
            >
              Витрина
            </button>
            <button
              type="button"
              onClick={() => setSlideMode('combo')}
              className={slideMode === 'combo' ? 'font-semibold underline' : 'opacity-70'}
            >
              Комбо
            </button>
          </div>
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setEditorOpen(true)}>
              Пульт
            </button>
          </div>
        </div>
      )}

      <main id="tv-board" className="flex-1 min-h-0 flex flex-col px-6 xl:px-10 py-5 xl:py-6 gap-4">
        {securityNotice && !editorOpen && (
          <div
            role="status"
            className={`shrink-0 rounded-xl border px-4 py-2 flex items-center justify-between gap-3 text-xs ${theme.surfaceCard}`}
          >
            <span className="font-medium text-[#B84F4A] dark:text-[#E88C87]">
              {securityNotice}
            </span>
            <button
              type="button"
              onClick={() => setSecurityNotice(null)}
              className={`px-2.5 py-1 rounded border text-[11px] shrink-0 ${theme.inputBg}`}
            >
              Скрыть
            </button>
          </div>
        )}

        {orders.length > 0 && slideMode !== 'combo' && (
          <section
            aria-label="Статус выдачи заказов"
            className={`shrink-0 rounded-xl border px-4 py-2.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 ${theme.surfaceCard}`}
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span className="text-xs font-semibold text-[#1F7A4C] dark:text-[#3FCF8E]">
                Готово к выдаче:
              </span>
              {readyOrders.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2">
                  {readyOrders.map((ord) => (
                    <span
                      key={ord.id}
                      className="px-3 py-1 rounded-lg font-mono tabular-nums text-sm xl:text-base font-bold bg-[#1F7A4C] dark:bg-[#3FCF8E] text-white dark:text-[#082416]"
                    >
                      №{ord.orderNumber}
                      {ord.guestLabel ? ` · ${ord.guestLabel}` : ''}
                    </span>
                  ))}
                </div>
              ) : (
                <span className={`text-xs ${theme.mutedText}`}>нет готовых</span>
              )}
            </div>

            {preparingOrders.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className={`text-xs font-semibold ${theme.accentText}`}>В работе:</span>
                <div className="flex flex-wrap items-center gap-2">
                  {preparingOrders.map((ord) => (
                    <span
                      key={ord.id}
                      className={`px-3 py-1 rounded-lg font-mono tabular-nums text-sm xl:text-base font-semibold bg-black/[0.08] dark:bg-white/[0.11] ${theme.primaryText}`}
                    >
                      №{ord.orderNumber}
                      {ord.guestLabel ? ` · ${ord.guestLabel}` : ''}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {slideMode === 'board' && (
          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-7 xl:gap-10">
            <section className="lg:col-span-4 flex flex-col justify-between min-h-0">
              <div>
                {isMorningSchedule && (
                  <button
                    type="button"
                    onClick={() => setSlideMode('combo')}
                    className={`w-full mb-4 rounded-xl p-3.5 border text-left transition-colors ${theme.surfaceCard} ${theme.rowHover}`}
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <span className={`text-xs font-semibold ${theme.accentText}`}>
                        Утренний комбо · {activeCombo.hours}
                      </span>
                      <span className={`font-mono tabular-nums text-base font-semibold ${theme.primaryText}`}>
                        {activeCombo.price} ₽
                      </span>
                    </div>
                    <p className={`text-sm font-semibold mt-1 ${theme.primaryText}`}>
                      {activeCombo.title}
                    </p>
                  </button>
                )}

                <div className={`flex items-baseline justify-between pb-2 border-b-2 ${theme.sectionDivider}`}>
                  <h1 className="font-display text-2xl xl:text-[28px] font-semibold tracking-tight">
                    {season.sectionTitles.classics}
                  </h1>
                  <div
                    className={`grid grid-cols-2 gap-4 w-[132px] xl:w-[144px] shrink-0 text-right font-mono tabular-nums text-[12px] ${theme.mutedText}`}
                  >
                    <span>250 мл</span>
                    <span>350 мл</span>
                  </div>
                </div>

                <div className="mt-1">
                  {classics.map((item) => (
                    <TvMenuRow
                      key={item.id}
                      item={item}
                      theme={theme}
                      showDualColumns
                      onToggleAvailability={handleToggleAvailable}
                    />
                  ))}
                </div>
              </div>

              <div className={`mt-5 lg:mt-4 rounded-xl p-4 xl:p-5 border ${theme.surfaceCard}`}>
                <h2 className={`text-xs font-semibold mb-2.5 ${theme.accentText}`}>
                  {season.addonsTitle}
                </h2>
                <div className="space-y-1.5">
                  {season.addons.map((addon) => (
                    <div
                      key={addon.id}
                      className="flex items-baseline justify-between gap-3 text-[13px] xl:text-[14px]"
                    >
                      <span className={theme.primaryText}>{addon.name}</span>
                      <span
                        className={`font-mono tabular-nums font-medium shrink-0 ${theme.primaryText}`}
                      >
                        {addon.priceText}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="lg:col-span-4 flex flex-col justify-between min-h-0 gap-5">
              <div>
                <div className={`flex items-baseline justify-between pb-2 border-b-2 ${theme.sectionDivider}`}>
                  <h2 className="font-display text-2xl xl:text-[28px] font-semibold tracking-tight inline-flex items-center gap-2">
                    <span>{season.sectionTitles.signatures}</span>
                    <SeasonMark seasonId={season.id} className={`w-5 h-5 ${theme.accentText}`} />
                  </h2>
                  <span className={`font-mono tabular-nums text-[12px] ${theme.mutedText}`}>
                    {season.sectionUnits.signatures}
                  </span>
                </div>

                <div className="mt-1">
                  {signatures.map((item) => (
                    <TvMenuRow
                      key={item.id}
                      item={item}
                      theme={theme}
                      onToggleAvailability={handleToggleAvailable}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className={`flex items-baseline justify-between pb-2 border-b-2 ${theme.sectionDivider}`}>
                  <h2 className="font-display text-2xl xl:text-[28px] font-semibold tracking-tight">
                    {season.sectionTitles.filter_tea}
                  </h2>
                  <span className={`font-mono tabular-nums text-[12px] ${theme.mutedText}`}>
                    {isEveningSchedule
                      ? 'Акцент без кофеина'
                      : season.sectionUnits.filter_tea}
                  </span>
                </div>

                <div className="mt-1">
                  {filterTea.map((item) => (
                    <TvMenuRow
                      key={item.id}
                      item={item}
                      theme={theme}
                      highlightEveningDecaf={isEveningSchedule}
                      onToggleAvailability={handleToggleAvailable}
                    />
                  ))}
                </div>
              </div>
            </section>

            <section className="lg:col-span-4 flex flex-col justify-between min-h-0 gap-4">
              {activeSpotlight && (
                <div
                  className={`relative flex-1 min-h-[190px] rounded-2xl overflow-hidden border group ${theme.surfaceCard}`}
                >
                  <ImageWithFallback
                    src={activeSpotlight.image}
                    alt={activeSpotlight.name}
                    title={activeSpotlight.name}
                    className="w-full h-full object-cover transition-transform duration-700"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/25 to-black/15 pointer-events-none"
                    aria-hidden="true"
                  />

                  <div className="absolute top-3.5 left-4 right-4 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-white/95 tracking-wide inline-flex items-center gap-1.5">
                      <SeasonMark seasonId={season.id} className={`w-3.5 h-3.5 ${theme.scrimAccentText}`} />
                      <span>{season.spotlightBadge}</span>
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setSpotlightIndex(
                            (prev) =>
                              (prev - 1 + spotlightItems.length) % spotlightItems.length
                          )
                        }
                        aria-label="Предыдущий напиток"
                        className="w-7 h-7 rounded-md bg-black/45 hover:bg-black/70 text-white flex items-center justify-center transition-colors"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSpotlightIndex((prev) => (prev + 1) % spotlightItems.length)
                        }
                        aria-label="Следующий напиток"
                        className="w-7 h-7 rounded-md bg-black/45 hover:bg-black/70 text-white flex items-center justify-center transition-colors"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4 text-white">
                    <div className="min-w-0">
                      <p className={`text-xs font-medium ${theme.scrimAccentText}`}>
                        {activeSpotlight.singleSize ?? '300 мл'}
                        {activeSpotlight.tags && activeSpotlight.tags.length > 0
                          ? ` · ${activeSpotlight.tags.join(' · ')}`
                          : ''}
                      </p>
                      <h3 className="font-display text-2xl xl:text-3xl font-semibold leading-tight mt-0.5 truncate">
                        {activeSpotlight.name}
                      </h3>
                      {activeSpotlight.note && (
                        <p className="text-xs text-white/85 mt-1 line-clamp-1">
                          {activeSpotlight.note}
                        </p>
                      )}
                    </div>
                    <span className="font-mono tabular-nums text-xl xl:text-2xl font-semibold shrink-0">
                      {activeSpotlight.singlePrice ?? activeSpotlight.price250} ₽
                    </span>
                  </div>
                </div>
              )}

              <div className="shrink-0">
                <div className={`flex items-baseline justify-between gap-2 pb-2 border-b-2 ${theme.sectionDivider}`}>
                  <h2 className="font-display text-2xl xl:text-[28px] font-semibold tracking-tight">
                    {season.sectionTitles.pastry}
                  </h2>
                  {isEveningSchedule && state.eveningDiscountPercent > 0 ? (
                    <span className={`font-mono tabular-nums text-xs font-semibold ${theme.accentText}`}>
                      −{state.eveningDiscountPercent}% с {state.eveningStartHour}:00
                    </span>
                  ) : (
                    <span className={`font-mono tabular-nums text-[12px] ${theme.mutedText}`}>
                      {season.sectionUnits.pastry}
                    </span>
                  )}
                </div>

                <div className="mt-1">
                  {pastry.map((item) => (
                    <TvMenuRow
                      key={item.id}
                      item={item}
                      theme={theme}
                      discountPercent={isEveningSchedule ? state.eveningDiscountPercent : 0}
                      onToggleAvailability={handleToggleAvailable}
                    />
                  ))}
                </div>
              </div>

              <QrGuestBlock
                preset={state.qrPreset}
                value={state.qrValue}
                customSubtitle={state.qrSubtitle}
                darkScreen={state.darkScreen}
                theme={theme}
                compact
              />
            </section>
          </div>
        )}

        {slideMode === 'visual' && (
          <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 xl:gap-6">
            <div
              className={`relative rounded-2xl overflow-hidden border min-h-[220px] ${theme.surfaceCard}`}
            >
              <ImageWithFallback
                src={season.heroImage}
                alt={season.heroTitle}
                title={season.heroTitle}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/30 to-transparent pointer-events-none" />
              <div className="absolute bottom-5 left-5 right-5 text-white">
                <p className={`text-xs font-medium inline-flex items-center gap-1.5 ${theme.scrimAccentText}`}>
                  <SeasonMark seasonId={season.id} className="w-3.5 h-3.5" />
                  <span>{season.heroTag}</span>
                </p>
                <h2 className="font-display text-3xl font-semibold mt-1 leading-tight">
                  {season.heroTitle}
                </h2>
                <p className="text-xs text-white/85 mt-1.5">{season.heroSubtitle}</p>
              </div>
            </div>

            {spotlightItems.map((item) => (
              <div
                key={item.id}
                onClick={() => handleToggleAvailable(item.id)}
                className={`relative rounded-2xl overflow-hidden border min-h-[220px] cursor-pointer transition-opacity ${theme.surfaceCard} ${
                  item.available ? 'opacity-100' : 'opacity-45'
                }`}
              >
                <ImageWithFallback
                  src={item.image}
                  alt={item.name}
                  title={item.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/25 to-transparent pointer-events-none" />
                <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4 text-white">
                  <div className="min-w-0">
                    <p className={`text-xs font-medium ${theme.scrimAccentText}`}>
                      {item.singleSize ?? '300 мл'}
                      {item.tags && item.tags.length > 0 ? ` · ${item.tags.join(' · ')}` : ''}
                    </p>
                    <h3 className="font-display text-2xl xl:text-3xl font-semibold mt-0.5 leading-tight truncate">
                      {item.name}
                    </h3>
                    {item.note && (
                      <p className="text-xs text-white/85 mt-1 line-clamp-1">{item.note}</p>
                    )}
                  </div>
                  <span className="font-mono tabular-nums text-xl xl:text-2xl font-semibold shrink-0">
                    {item.available
                      ? `${item.singlePrice ?? item.price250} ₽`
                      : 'стоп-лист'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {slideMode === 'combo' && (
          <ComboSlideView
            season={season}
            items={activeItems}
            orders={orders}
            combo={activeCombo}
            qrPreset={state.qrPreset}
            qrValue={state.qrValue}
            qrSubtitle={state.qrSubtitle}
            darkScreen={state.darkScreen}
          />
        )}
      </main>

      <footer
        className={`shrink-0 px-6 xl:px-10 py-3 border-t ${theme.headerBorder} flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${theme.mutedText}`}
      >
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <span>
            <strong className={`font-medium ${theme.primaryText}`}>Эспрессо:</strong>{' '}
            {season.houseBeans.espresso}
          </span>
          <span className="hidden xl:inline" aria-hidden="true">
            ·
          </span>
          <span>
            <strong className={`font-medium ${theme.primaryText}`}>
              {season.houseBeans.filterLabel}
            </strong>{' '}
            {season.houseBeans.filter}
          </span>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          {state.autoSlideSeconds > 0 && (
            <span className="font-mono tabular-nums">
              Слайд {SLIDE_ORDER.indexOf(slideMode) + 1}/{SLIDE_ORDER.length}
            </span>
          )}
          <span>{state.tagline.trim() || season.footerSeasonLabel}</span>
          <span aria-hidden="true">·</span>
          <span className={`font-mono tabular-nums font-medium ${theme.primaryText}`}>
            {clockText}
          </span>
        </div>
      </footer>

      {editorDrawerNode}
    </div>
  );
}
