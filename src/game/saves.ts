import { CityState, SaveSlotMeta } from './types';

export const MAX_SAVE_SLOTS = 4;
const SLOT_KEY_PREFIX = 'kotahidup_slot_';
const META_KEY = 'kotahidup_slots_meta';
const ACTIVE_SLOT_KEY = 'kotahidup_active_slot';
const LEGACY_V2_KEY = 'kotahidup_v2';
const LEGACY_V1_KEY = 'kotahidup8';

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function safeRemove(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

function readMetaMap(): Record<number, Omit<SaveSlotMeta, 'slotId' | 'empty'>> {
  const raw = safeGet(META_KEY);
  if (!raw) return {};
  try {
    return JSON.parse(raw) || {};
  } catch {
    return {};
  }
}

function writeMetaMap(map: Record<number, Omit<SaveSlotMeta, 'slotId' | 'empty'>>) {
  safeSet(META_KEY, JSON.stringify(map));
}

export function getActiveSlotId(): number {
  const n = Number(safeGet(ACTIVE_SLOT_KEY) || 1);
  if (n >= 1 && n <= MAX_SAVE_SLOTS) return n;
  return 1;
}

export function setActiveSlotId(slotId: number) {
  const clamped = Math.max(1, Math.min(MAX_SAVE_SLOTS, slotId));
  safeSet(ACTIVE_SLOT_KEY, String(clamped));
}

export function migrateLegacySaveIfNeeded() {
  const existing = readMetaMap();
  if (Object.keys(existing).length > 0) return;

  const legacyRaw = safeGet(LEGACY_V2_KEY) || safeGet(LEGACY_V1_KEY);
  if (!legacyRaw) return;
  try {
    const parsed = JSON.parse(legacyRaw) as CityState;
    if (!parsed || !Array.isArray(parsed.a) || !Array.isArray(parsed.b)) return;
    const lastIpm = parsed.hist?.length ? parsed.hist[parsed.hist.length - 1][4] || 0.65 : 0.65;
    saveToSlot(1, parsed, `Kota #${parsed.seed || 1}`, lastIpm);
    setActiveSlotId(1);
  } catch {
    // ignore corrupt legacy save
  }
}

export function listSaveSlots(): SaveSlotMeta[] {
  migrateLegacySaveIfNeeded();
  const map = readMetaMap();
  const result: SaveSlotMeta[] = [];
  for (let slotId = 1; slotId <= MAX_SAVE_SLOTS; slotId++) {
    const m = map[slotId];
    const hasData = Boolean(m && safeGet(SLOT_KEY_PREFIX + slotId));
    if (hasData && m) {
      result.push({
        slotId,
        empty: false,
        name: m.name || `Slot ${slotId}`,
        seed: m.seed || 0,
        month: m.month || 0,
        pop: m.pop || 0,
        kas: m.kas || 0,
        ipm: m.ipm || 0,
        updatedAt: m.updatedAt || Date.now(),
      });
    } else {
      result.push({
        slotId,
        empty: true,
        name: `Slot ${slotId}`,
        seed: 0,
        month: 0,
        pop: 0,
        kas: 0,
        ipm: 0,
        updatedAt: 0,
      });
    }
  }
  return result;
}

export function loadFromSlot(slotId: number): CityState | null {
  migrateLegacySaveIfNeeded();
  const raw = safeGet(SLOT_KEY_PREFIX + slotId);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as CityState;
    if (!parsed || !Array.isArray(parsed.a) || !Array.isArray(parsed.b)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveToSlot(slotId: number, state: CityState, customName?: string, ipm = 0): boolean {
  const clamped = Math.max(1, Math.min(MAX_SAVE_SLOTS, slotId));
  const ok = safeSet(SLOT_KEY_PREFIX + clamped, JSON.stringify(state));
  if (!ok) return false;

  const map = readMetaMap();
  const existingName = map[clamped]?.name;
  map[clamped] = {
    name: customName?.trim() || existingName || `Kota #${state.seed}`,
    seed: state.seed,
    month: state.m,
    pop: state.a.length,
    kas: state.kas,
    ipm,
    updatedAt: Date.now(),
  };
  writeMetaMap(map);
  return true;
}

export function renameSaveSlot(slotId: number, newName: string) {
  const map = readMetaMap();
  if (!map[slotId]) return;
  map[slotId] = { ...map[slotId], name: newName.trim().slice(0, 28) || `Slot ${slotId}` };
  writeMetaMap(map);
}

export function deleteSaveSlot(slotId: number) {
  safeRemove(SLOT_KEY_PREFIX + slotId);
  const map = readMetaMap();
  delete map[slotId];
  writeMetaMap(map);
}

export function formatSlotTime(ts: number): string {
  if (!ts) return '';
  try {
    return new Date(ts).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}
