import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  AddonItem,
  MorningComboConfig,
  QrPresetId,
  SEASONS,
  SeasonConfig,
  SeasonContentOverride,
  SeasonId,
  TvMenuItem,
  TvSectionId,
} from '../data/menuData';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  createSlidingRateLimiter,
  isValidEmailFormat,
  sanitizePlainText,
  sanitizeSafeImagePath,
  sanitizeSafeQrValue,
  sha256Hex,
  ValidationError,
} from './security';

export const BOARD_ID = 'kromka-main';

export type StaffRole = 'barista' | 'manager';
export type AccessRole = 'owner' | StaffRole | 'none';

export interface CloudStaffMember {
  id: string;
  boardId: string;
  email: string;
  displayName: string;
  role: StaffRole;
  active: boolean;
  addedBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CloudBoardConfig {
  boardId: string;
  brandName: string;
  tagline?: string;
  seasonId: SeasonId;
  darkScreen: boolean;
  autoSlideSeconds: number;
  autoRotateSpotlight: boolean;
  smartScheduleEnabled: boolean;
  eveningStartHour: number;
  eveningDiscountPercent: number;
  qrPreset: QrPresetId;
  qrValue?: string;
  qrSubtitle?: string;
  comboTitle: string;
  comboDescription?: string;
  comboHours?: string;
  comboPrice: number;
  comboRegularPrice?: number;
}

export interface CloudMenuItemDoc extends TvMenuItem {
  boardId: string;
  seasonId: SeasonId;
  sortOrder: number;
}

export interface CloudSeasonDoc {
  boardId: string;
  seasonId: SeasonId;
  menuNavLabel: string;
  visualNavLabel: string;
  spotlightBadge?: string;
  footerSeasonLabel?: string;
  heroImage?: string;
  heroTag?: string;
  heroTitle: string;
  heroSubtitle?: string;
  sectionTitles: Record<TvSectionId, string>;
  sectionUnits: Record<TvSectionId, string>;
  addonsTitle: string;
  addons: AddonItem[];
  espressoBeans: string;
  filterLabel: string;
  filterBeans: string;
  comboBadge?: string;
  comboTitle: string;
  comboDescription?: string;
  comboHours?: string;
  comboPrice: number;
  comboRegularPrice?: number;
}

export interface OrderLineItem {
  itemId: string;
  name: string;
  variant?: string;
  qty: number;
  mods?: string;
}

export interface CloudOrderTicket {
  id: string;
  boardId: string;
  orderNumber: string;
  guestLabel?: string;
  status: 'preparing' | 'ready';
  items?: OrderLineItem[];
  createdAt?: Timestamp | null;
}

// Client-side anti-spam / anti-flood rate limiters (defense-in-depth alongside Firestore Rules)
const orderWriteLimiter = createSlidingRateLimiter({
  maxActions: 24,
  windowMs: 60_000,
  label: 'операции с заказами',
});

const menuWriteLimiter = createSlidingRateLimiter({
  maxActions: 40,
  windowMs: 60_000,
  label: 'изменение меню',
});

const boardWriteLimiter = createSlidingRateLimiter({
  maxActions: 25,
  windowMs: 60_000,
  label: 'настройки экрана',
});

const staffWriteLimiter = createSlidingRateLimiter({
  maxActions: 15,
  windowMs: 60_000,
  label: 'управление доступом',
});

function sanitizeId(raw: string): string {
  const clean = raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 100);
  return clean || `item_${Date.now()}`;
}

export function buildMenuDocId(seasonId: SeasonId, itemId: string): string {
  return sanitizeId(`${seasonId}__${itemId}`);
}

export async function getStaffDocId(email: string): Promise<string> {
  return sha256Hex(email);
}

function buildBoardPayload(cfg: CloudBoardConfig) {
  return {
    boardId: BOARD_ID,
    brandName: sanitizePlainText(cfg.brandName, 60) || 'Кромка',
    tagline: sanitizePlainText(cfg.tagline ?? '', 100),
    seasonId: cfg.seasonId,
    darkScreen: Boolean(cfg.darkScreen),
    autoSlideSeconds: Math.min(120, Math.max(0, Math.round(cfg.autoSlideSeconds))),
    autoRotateSpotlight: Boolean(cfg.autoRotateSpotlight),
    smartScheduleEnabled: Boolean(cfg.smartScheduleEnabled),
    eveningStartHour: Math.min(23, Math.max(12, Math.round(cfg.eveningStartHour))),
    eveningDiscountPercent: Math.min(90, Math.max(0, Math.round(cfg.eveningDiscountPercent))),
    qrPreset: cfg.qrPreset,
    qrValue: sanitizeSafeQrValue(cfg.qrValue ?? ''),
    qrSubtitle: sanitizePlainText(cfg.qrSubtitle ?? '', 140),
    comboTitle: sanitizePlainText(cfg.comboTitle, 100) || 'Утренний комбо',
    comboDescription: sanitizePlainText(cfg.comboDescription ?? '', 220),
    comboHours: sanitizePlainText(cfg.comboHours ?? '', 60),
    comboPrice: Math.min(50000, Math.max(0, Math.round(cfg.comboPrice))),
    comboRegularPrice: Math.min(
      50000,
      Math.max(0, Math.round(cfg.comboRegularPrice ?? cfg.comboPrice))
    ),
    updatedAt: serverTimestamp(),
  };
}

function buildMenuItemPayload(
  seasonId: SeasonId,
  item: TvMenuItem,
  sortOrder: number
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    boardId: BOARD_ID,
    seasonId,
    section: item.section as TvSectionId,
    name: sanitizePlainText(item.name, 80) || 'Напиток',
    available: Boolean(item.available),
    sortOrder: Math.min(1000, Math.max(0, Math.round(sortOrder))),
    updatedAt: serverTimestamp(),
  };

  const note = sanitizePlainText(item.note ?? '', 160);
  if (note) {
    payload.note = note;
  }
  const singleSize = sanitizePlainText(item.singleSize ?? '', 32);
  if (singleSize) {
    payload.singleSize = singleSize;
  }
  if (typeof item.price250 === 'number' && !Number.isNaN(item.price250)) {
    payload.price250 = Math.min(50000, Math.max(0, Math.round(item.price250)));
  }
  if (typeof item.price350 === 'number' && !Number.isNaN(item.price350)) {
    payload.price350 = Math.min(50000, Math.max(0, Math.round(item.price350)));
  }
  if (typeof item.singlePrice === 'number' && !Number.isNaN(item.singlePrice)) {
    payload.singlePrice = Math.min(50000, Math.max(0, Math.round(item.singlePrice)));
  }
  const safeImage = sanitizeSafeImagePath(item.image ?? '');
  if (safeImage) {
    payload.image = safeImage;
  }
  if (typeof item.spotlight === 'boolean') {
    payload.spotlight = item.spotlight;
  }
  if (Array.isArray(item.tags) && item.tags.length > 0) {
    const cleanTags = item.tags
      .map((t) => sanitizePlainText(String(t), 32))
      .filter(Boolean)
      .slice(0, 4);
    if (cleanTags.length > 0) {
      payload.tags = cleanTags;
    }
  }
  if (item.techCard) {
    const tc: Record<string, string> = {};
    const cupSize = sanitizePlainText(item.techCard.cupSize ?? '', 40);
    const espresso = sanitizePlainText(item.techCard.espresso ?? '', 80);
    const milk = sanitizePlainText(item.techCard.milk ?? '', 80);
    const syrup = sanitizePlainText(item.techCard.syrup ?? '', 100);
    const steps = sanitizePlainText(item.techCard.steps ?? '', 400);
    if (cupSize) tc.cupSize = cupSize;
    if (espresso) tc.espresso = espresso;
    if (milk) tc.milk = milk;
    if (syrup) tc.syrup = syrup;
    if (steps) tc.steps = steps;
    if (Object.keys(tc).length > 0) {
      payload.techCard = tc;
    }
  }

  return payload;
}

export async function ensureBoardSeeded(localConfig: CloudBoardConfig): Promise<void> {
  const boardRef = doc(db, 'boards', BOARD_ID);
  try {
    const snap = await getDoc(boardRef);
    if (snap.exists()) return;

    await setDoc(boardRef, buildBoardPayload(localConfig));

    const batch = writeBatch(db);
    (Object.keys(SEASONS) as SeasonId[]).forEach((sid) => {
      SEASONS[sid].items.forEach((item, index) => {
        const docId = buildMenuDocId(sid, item.id);
        const itemRef = doc(db, 'boards', BOARD_ID, 'menuItems', docId);
        batch.set(itemRef, buildMenuItemPayload(sid, item, index));
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `boards/${BOARD_ID}`);
  }
}

export async function saveBoardConfig(cfg: CloudBoardConfig): Promise<void> {
  boardWriteLimiter.consume('board');
  const boardPath = `boards/${BOARD_ID}`;
  try {
    const boardRef = doc(db, 'boards', BOARD_ID);
    await setDoc(boardRef, buildBoardPayload(cfg), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, boardPath);
  }
}

export async function upsertMenuItem(
  seasonId: SeasonId,
  item: TvMenuItem,
  sortOrder: number
): Promise<void> {
  menuWriteLimiter.consume('menu');
  const docId = buildMenuDocId(seasonId, item.id);
  const path = `boards/${BOARD_ID}/menuItems/${docId}`;
  try {
    const itemRef = doc(db, 'boards', BOARD_ID, 'menuItems', docId);
    await setDoc(itemRef, buildMenuItemPayload(seasonId, item, sortOrder));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Strict atomic stop-list toggle (affectedKeys = ['available', 'updatedAt']) for baristas
export async function toggleMenuItemAvailability(
  seasonId: SeasonId,
  itemId: string,
  available: boolean
): Promise<void> {
  menuWriteLimiter.consume('menu');
  const docId = buildMenuDocId(seasonId, itemId);
  const path = `boards/${BOARD_ID}/menuItems/${docId}`;
  try {
    await updateDoc(doc(db, 'boards', BOARD_ID, 'menuItems', docId), {
      available: Boolean(available),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMenuItemDoc(seasonId: SeasonId, itemId: string): Promise<void> {
  menuWriteLimiter.consume('menu');
  const docId = buildMenuDocId(seasonId, itemId);
  const path = `boards/${BOARD_ID}/menuItems/${docId}`;
  try {
    await deleteDoc(doc(db, 'boards', BOARD_ID, 'menuItems', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function resetSeasonItemsInCloud(seasonId: SeasonId): Promise<void> {
  menuWriteLimiter.consume('menu');
  const path = `boards/${BOARD_ID}/menuItems`;
  try {
    const batch = writeBatch(db);
    SEASONS[seasonId].items.forEach((item, idx) => {
      const docId = buildMenuDocId(seasonId, item.id);
      batch.set(
        doc(db, 'boards', BOARD_ID, 'menuItems', docId),
        buildMenuItemPayload(seasonId, item, idx)
      );
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function reorderMenuItemsInCloud(
  seasonId: SeasonId,
  items: TvMenuItem[]
): Promise<void> {
  menuWriteLimiter.consume('menu');
  const path = `boards/${BOARD_ID}/menuItems`;
  try {
    const batch = writeBatch(db);
    items.forEach((item, idx) => {
      const docId = buildMenuDocId(seasonId, item.id);
      batch.set(
        doc(db, 'boards', BOARD_ID, 'menuItems', docId),
        buildMenuItemPayload(seasonId, item, idx)
      );
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function buildSeasonPayload(
  seasonId: SeasonId,
  season: SeasonConfig,
  combo: MorningComboConfig
) {
  const base = SEASONS[seasonId];
  const cleanAddons: AddonItem[] = (season.addons ?? [])
    .slice(0, 10)
    .map((a, idx) => ({
      id: sanitizeId(a.id || `addon_${idx}`).slice(0, 40),
      name: sanitizePlainText(a.name ?? '', 80),
      priceText: sanitizePlainText(a.priceText ?? '', 30),
    }))
    .filter((a) => a.name.length > 0);

  return {
    boardId: BOARD_ID,
    seasonId,
    menuNavLabel: sanitizePlainText(season.menuNavLabel, 50) || base.menuNavLabel,
    visualNavLabel: sanitizePlainText(season.visualNavLabel, 50) || base.visualNavLabel,
    spotlightBadge: sanitizePlainText(season.spotlightBadge ?? '', 60),
    footerSeasonLabel: sanitizePlainText(season.footerSeasonLabel ?? '', 80),
    heroImage: sanitizeSafeImagePath(season.heroImage ?? ''),
    heroTag: sanitizePlainText(season.heroTag ?? '', 80),
    heroTitle: sanitizePlainText(season.heroTitle, 120) || base.heroTitle,
    heroSubtitle: sanitizePlainText(season.heroSubtitle ?? '', 220),
    sectionTitles: {
      classics: sanitizePlainText(season.sectionTitles.classics, 60) || base.sectionTitles.classics,
      signatures:
        sanitizePlainText(season.sectionTitles.signatures, 60) || base.sectionTitles.signatures,
      filter_tea:
        sanitizePlainText(season.sectionTitles.filter_tea, 60) || base.sectionTitles.filter_tea,
      pastry: sanitizePlainText(season.sectionTitles.pastry, 60) || base.sectionTitles.pastry,
    },
    sectionUnits: {
      classics: sanitizePlainText(season.sectionUnits.classics, 40),
      signatures: sanitizePlainText(season.sectionUnits.signatures, 40),
      filter_tea: sanitizePlainText(season.sectionUnits.filter_tea, 40),
      pastry: sanitizePlainText(season.sectionUnits.pastry, 40),
    },
    addonsTitle: sanitizePlainText(season.addonsTitle ?? '', 80),
    addons: cleanAddons,
    espressoBeans: sanitizePlainText(season.houseBeans.espresso ?? '', 140),
    filterLabel: sanitizePlainText(season.houseBeans.filterLabel ?? '', 50),
    filterBeans: sanitizePlainText(season.houseBeans.filter ?? '', 140),
    comboBadge: sanitizePlainText(combo.badge ?? '', 60),
    comboTitle: sanitizePlainText(combo.title, 100) || base.morningCombo.title,
    comboDescription: sanitizePlainText(combo.description ?? '', 220),
    comboHours: sanitizePlainText(combo.hours ?? '', 60),
    comboPrice: Math.min(50000, Math.max(0, Math.round(combo.price))),
    comboRegularPrice: Math.min(
      50000,
      Math.max(0, Math.round(combo.regularPrice ?? combo.price))
    ),
    updatedAt: serverTimestamp(),
  };
}

export async function saveSeasonConfig(
  seasonId: SeasonId,
  season: SeasonConfig,
  combo: MorningComboConfig
): Promise<void> {
  boardWriteLimiter.consume('board');
  const path = `boards/${BOARD_ID}/seasons/${seasonId}`;
  try {
    await setDoc(seasonDocRef(seasonId), buildSeasonPayload(seasonId, season, combo));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSeasonOverrideDoc(seasonId: SeasonId): Promise<void> {
  boardWriteLimiter.consume('board');
  const path = `boards/${BOARD_ID}/seasons/${seasonId}`;
  try {
    await deleteDoc(seasonDocRef(seasonId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function extractSeasonOverrideFromDoc(
  data: Partial<CloudSeasonDoc>,
  seasonId: SeasonId
): { override: SeasonContentOverride; combo: MorningComboConfig } {
  const base = SEASONS[seasonId];
  const override: SeasonContentOverride = {
    menuNavLabel: data.menuNavLabel ?? base.menuNavLabel,
    visualNavLabel: data.visualNavLabel ?? base.visualNavLabel,
    spotlightBadge: data.spotlightBadge ?? base.spotlightBadge,
    footerSeasonLabel: data.footerSeasonLabel ?? base.footerSeasonLabel,
    heroImage: data.heroImage !== undefined ? data.heroImage : base.heroImage,
    heroTag: data.heroTag ?? base.heroTag,
    heroTitle: data.heroTitle ?? base.heroTitle,
    heroSubtitle: data.heroSubtitle ?? base.heroSubtitle,
    sectionTitles: data.sectionTitles
      ? {
          classics: data.sectionTitles.classics ?? base.sectionTitles.classics,
          signatures: data.sectionTitles.signatures ?? base.sectionTitles.signatures,
          filter_tea: data.sectionTitles.filter_tea ?? base.sectionTitles.filter_tea,
          pastry: data.sectionTitles.pastry ?? base.sectionTitles.pastry,
        }
      : undefined,
    sectionUnits: data.sectionUnits
      ? {
          classics: data.sectionUnits.classics ?? base.sectionUnits.classics,
          signatures: data.sectionUnits.signatures ?? base.sectionUnits.signatures,
          filter_tea: data.sectionUnits.filter_tea ?? base.sectionUnits.filter_tea,
          pastry: data.sectionUnits.pastry ?? base.sectionUnits.pastry,
        }
      : undefined,
    addonsTitle: data.addonsTitle ?? base.addonsTitle,
    addons: Array.isArray(data.addons) ? data.addons : base.addons,
    houseBeans: {
      espresso: data.espressoBeans ?? base.houseBeans.espresso,
      filterLabel: data.filterLabel ?? base.houseBeans.filterLabel,
      filter: data.filterBeans ?? base.houseBeans.filter,
    },
  };

  const combo: MorningComboConfig = {
    badge: data.comboBadge ?? base.morningCombo.badge,
    title: data.comboTitle ?? base.morningCombo.title,
    description: data.comboDescription ?? base.morningCombo.description,
    hours: data.comboHours ?? base.morningCombo.hours,
    price: typeof data.comboPrice === 'number' ? data.comboPrice : base.morningCombo.price,
    regularPrice:
      typeof data.comboRegularPrice === 'number'
        ? data.comboRegularPrice
        : base.morningCombo.regularPrice,
  };

  return { override, combo };
}

export async function createBaristaOrder(
  orderNumber: string,
  guestLabel: string,
  items: OrderLineItem[] = []
): Promise<void> {
  const cleanOrderNum = sanitizePlainText(orderNumber, 16);
  if (!cleanOrderNum) return;
  orderWriteLimiter.consume('orders');
  const orderId = sanitizeId(`ord_${Date.now()}_${Math.floor(Math.random() * 1000)}`);
  const path = `boards/${BOARD_ID}/orders/${orderId}`;
  try {
    const orderRef = doc(db, 'boards', BOARD_ID, 'orders', orderId);
    const payload: Record<string, unknown> = {
      boardId: BOARD_ID,
      orderNumber: cleanOrderNum,
      status: 'preparing',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const cleanGuest = sanitizePlainText(guestLabel, 40);
    if (cleanGuest) {
      payload.guestLabel = cleanGuest;
    }
    const cleanItems = items
      .slice(0, 12)
      .filter((line) => line.itemId.trim() && line.name.trim())
      .map((line) => {
        const mapped: Record<string, unknown> = {
          itemId: sanitizePlainText(line.itemId, 100),
          name: sanitizePlainText(line.name, 80) || 'Напиток',
          qty: Math.min(20, Math.max(1, Math.round(line.qty || 1))),
        };
        const variant = sanitizePlainText(line.variant ?? '', 32);
        if (variant) {
          mapped.variant = variant;
        }
        const mods = sanitizePlainText(line.mods ?? '', 100);
        if (mods) {
          mapped.mods = mods;
        }
        return mapped;
      });
    if (cleanItems.length > 0) {
      payload.items = cleanItems;
    }
    await setDoc(orderRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function setOrderStatus(
  orderId: string,
  status: 'preparing' | 'ready'
): Promise<void> {
  orderWriteLimiter.consume('orders');
  const path = `boards/${BOARD_ID}/orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'boards', BOARD_ID, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeBaristaOrder(orderId: string): Promise<void> {
  orderWriteLimiter.consume('orders');
  const path = `boards/${BOARD_ID}/orders/${orderId}`;
  try {
    await deleteDoc(doc(db, 'boards', BOARD_ID, 'orders', orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertStaffMember(params: {
  email: string;
  displayName: string;
  role: StaffRole;
  addedByUid: string;
  active?: boolean;
}): Promise<void> {
  const normalizedEmail = params.email.trim().toLowerCase();
  if (!isValidEmailFormat(normalizedEmail)) {
    throw new ValidationError('Укажите корректный Google-адрес электронной почты сотрудника.');
  }
  const cleanName = sanitizePlainText(params.displayName, 60);
  if (!cleanName) {
    throw new ValidationError('Укажите имя сотрудника.');
  }

  staffWriteLimiter.consume('staff');
  const staffId = await getStaffDocId(normalizedEmail);
  const path = `boards/${BOARD_ID}/staff/${staffId}`;
  try {
    const ref = staffDocRef(staffId);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        displayName: cleanName,
        role: params.role,
        active: params.active ?? true,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        boardId: BOARD_ID,
        email: normalizedEmail,
        displayName: cleanName,
        role: params.role,
        active: params.active ?? true,
        addedBy: sanitizePlainText(params.addedByUid, 128),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateStaffMemberAccess(
  staffId: string,
  patch: { active?: boolean; role?: StaffRole }
): Promise<void> {
  staffWriteLimiter.consume('staff');
  const path = `boards/${BOARD_ID}/staff/${staffId}`;
  try {
    const updatePayload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (typeof patch.active === 'boolean') {
      updatePayload.active = patch.active;
    }
    if (patch.role === 'barista' || patch.role === 'manager') {
      updatePayload.role = patch.role;
    }
    await updateDoc(staffDocRef(staffId), updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeStaffMember(staffId: string): Promise<void> {
  staffWriteLimiter.consume('staff');
  const path = `boards/${BOARD_ID}/staff/${staffId}`;
  try {
    await deleteDoc(staffDocRef(staffId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function buildComboFromBoard(
  cfg: Partial<CloudBoardConfig> | null,
  fallback: MorningComboConfig
): MorningComboConfig {
  if (!cfg) return fallback;
  return {
    badge: fallback.badge,
    title: cfg.comboTitle || fallback.title,
    description: cfg.comboDescription ?? fallback.description,
    hours: cfg.comboHours ?? fallback.hours,
    price: typeof cfg.comboPrice === 'number' ? cfg.comboPrice : fallback.price,
    regularPrice:
      typeof cfg.comboRegularPrice === 'number'
        ? cfg.comboRegularPrice
        : fallback.regularPrice,
  };
}

export const ordersCollectionRef = () =>
  collection(db, 'boards', BOARD_ID, 'orders');

export const menuItemsCollectionRef = () =>
  collection(db, 'boards', BOARD_ID, 'menuItems');

export const seasonsCollectionRef = () =>
  collection(db, 'boards', BOARD_ID, 'seasons');

export const seasonDocRef = (seasonId: SeasonId) =>
  doc(db, 'boards', BOARD_ID, 'seasons', seasonId);

export const staffCollectionRef = () =>
  collection(db, 'boards', BOARD_ID, 'staff');

export const staffDocRef = (staffId: string) =>
  doc(db, 'boards', BOARD_ID, 'staff', staffId);
