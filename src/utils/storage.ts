import {
  CARRY_ITEMS,
  defaultVehiclePositions,
  INTERIOR_H,
  INTERIOR_W,
  VEHICLES,
  WORLD_QUESTS,
} from '../data/world';
import {
  CarryItemId,
  EquippedLoadout,
  InputMode,
  PersistedGameState,
  STORAGE_KEY,
  VehicleId,
  WorldQuestId,
  WORLD_H,
  WORLD_W,
  ZoneId,
} from '../types/game';

export const DEFAULT_PLAYER_X = 420;
export const DEFAULT_PLAYER_Y = 560;
const LEGACY_STORAGE_KEY = 'si_utuh_pintar_v1_state';
const VALID_ZONES: ZoneId[] = ['outside', 'house', 'school', 'market'];

export function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getYesterdayStr(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function defaultLoadout(): EquippedLoadout {
  return {
    hat: null,
    outfit: null,
    shoes: null,
    accessory: null,
  };
}

export function defaultState(): PersistedGameState {
  const today = getTodayStr();
  return {
    rankIndex: 0,
    star: 1,
    missionsInStar: 0,
    totalMissions: 0,
    activeLessonIdx: 0,
    missionInProgress: false,
    missionMistakes: 0,
    missionShieldUsed: false,
    missionHintsUsed: 0,
    coins: 60,
    ownedItems: [],
    equippedLoadout: defaultLoadout(),
    dailyCount: 0,
    dailyDate: today,
    lastPlayedDate: today,
    dailyBonusClaimed: false,
    streak: 0,
    lastCompletedDate: null,
    bridgeRepaired: false,
    chestOpened: false,
    currentZone: 'outside',
    playerX: DEFAULT_PLAYER_X,
    playerY: DEFAULT_PLAYER_Y,
    outsideX: DEFAULT_PLAYER_X,
    outsideY: DEFAULT_PLAYER_Y,
    heldItem: null,
    ridingVehicle: null,
    vehiclePositions: defaultVehiclePositions(),
    completedWorldQuests: [],
    bgmVol: 0.45,
    sfxVol: 0.75,
  };
}

export function hasSavedProgress(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return Boolean(parsed && typeof parsed === 'object');
  } catch {
    return false;
  }
}

export function loadState(): PersistedGameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    const st: PersistedGameState = parsed ? { ...defaultState(), ...parsed } : defaultState();

    // Migrate legacy boolean equippedItems -> slot-based equippedLoadout
    if (!parsed?.equippedLoadout) {
      const legacy = parsed?.equippedItems as
        | { cap?: boolean; visor?: boolean; cape?: boolean; sword?: boolean }
        | undefined;
      st.equippedLoadout = {
        hat: legacy?.cap ? 'cap' : null,
        outfit: legacy?.cape ? 'cape' : null,
        shoes: null,
        accessory: legacy?.sword ? 'sword' : legacy?.visor ? 'visor' : null,
      };
    } else {
      st.equippedLoadout = {
        ...defaultLoadout(),
        ...parsed.equippedLoadout,
      };
    }

    if (typeof st.activeLessonIdx !== 'number' || st.activeLessonIdx < 0 || st.activeLessonIdx > 9) {
      st.activeLessonIdx = 0;
    }
    if (typeof st.missionInProgress !== 'boolean') {
      st.missionInProgress = st.activeLessonIdx > 0;
    }
    if (typeof st.missionMistakes !== 'number' || st.missionMistakes < 0) {
      st.missionMistakes = 0;
    }
    if (typeof st.missionHintsUsed !== 'number' || st.missionHintsUsed < 0) {
      st.missionHintsUsed = 0;
    }
    if (typeof st.missionShieldUsed !== 'boolean') {
      st.missionShieldUsed = false;
    }

    if (!VALID_ZONES.includes(st.currentZone)) {
      st.currentZone = 'outside';
    }

    const maxW = st.currentZone === 'outside' ? WORLD_W : INTERIOR_W;
    const maxH = st.currentZone === 'outside' ? WORLD_H : INTERIOR_H;
    const fallbackX = st.currentZone === 'outside' ? DEFAULT_PLAYER_X : 320;
    const fallbackY = st.currentZone === 'outside' ? DEFAULT_PLAYER_Y : 340;

    if (
      typeof st.playerX !== 'number' ||
      !Number.isFinite(st.playerX) ||
      st.playerX < 30 ||
      st.playerX > maxW - 30
    ) {
      st.playerX = fallbackX;
    }
    if (
      typeof st.playerY !== 'number' ||
      !Number.isFinite(st.playerY) ||
      st.playerY < 45 ||
      st.playerY > maxH - 30
    ) {
      st.playerY = fallbackY;
    }

    if (
      typeof st.outsideX !== 'number' ||
      !Number.isFinite(st.outsideX) ||
      st.outsideX < 40 ||
      st.outsideX > WORLD_W - 40
    ) {
      st.outsideX = st.currentZone === 'outside' ? st.playerX : DEFAULT_PLAYER_X;
    }
    if (
      typeof st.outsideY !== 'number' ||
      !Number.isFinite(st.outsideY) ||
      st.outsideY < 50 ||
      st.outsideY > WORLD_H - 40
    ) {
      st.outsideY = st.currentZone === 'outside' ? st.playerY : DEFAULT_PLAYER_Y;
    }

    if (st.heldItem !== null && !(st.heldItem in CARRY_ITEMS)) {
      st.heldItem = null;
    }

    if (
      st.ridingVehicle !== null &&
      (!(st.ridingVehicle in VEHICLES) || st.currentZone !== 'outside')
    ) {
      st.ridingVehicle = null;
    }

    const defVeh = defaultVehiclePositions();
    const rawVeh = parsed?.vehiclePositions as Partial<Record<VehicleId, { x: number; y: number }>> | undefined;
    st.vehiclePositions = {
      bicycle:
        rawVeh?.bicycle && Number.isFinite(rawVeh.bicycle.x) && Number.isFinite(rawVeh.bicycle.y)
          ? { x: rawVeh.bicycle.x, y: rawVeh.bicycle.y }
          : defVeh.bicycle,
      boat:
        rawVeh?.boat && Number.isFinite(rawVeh.boat.x) && Number.isFinite(rawVeh.boat.y)
          ? { x: rawVeh.boat.x, y: rawVeh.boat.y }
          : defVeh.boat,
      scooter:
        rawVeh?.scooter && Number.isFinite(rawVeh.scooter.x) && Number.isFinite(rawVeh.scooter.y)
          ? { x: rawVeh.scooter.x, y: rawVeh.scooter.y }
          : defVeh.scooter,
    };

    const validQuestIds = new Set<WorldQuestId>(WORLD_QUESTS.map((q) => q.id));
    if (Array.isArray(st.completedWorldQuests)) {
      st.completedWorldQuests = st.completedWorldQuests.filter((q): q is WorldQuestId =>
        validQuestIds.has(q as WorldQuestId),
      );
    } else {
      st.completedWorldQuests = [];
    }

    const today = getTodayStr();
    const yesterday = getYesterdayStr();

    if (st.dailyDate !== today) {
      if (st.lastCompletedDate !== yesterday && st.lastCompletedDate !== today) {
        st.streak = 0;
      }
      st.dailyDate = today;
      st.dailyCount = 0;
      st.dailyBonusClaimed = false;
    }
    st.lastPlayedDate = today;
    return st;
  } catch {
    return defaultState();
  }
}

export function saveState(state: PersistedGameState): boolean {
  try {
    const payload: PersistedGameState = {
      ...state,
      lastPlayedDate: getTodayStr(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function resetSavedState(): PersistedGameState {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return defaultState();
}

export function getInputMode(rankIndex: number, star: number): InputMode {
  if (rankIndex === 0) return 'blocks';
  if (star <= 3) return 'typing';
  return 'speech';
}

export function getInputModeLabel(mode: InputMode): string {
  if (mode === 'blocks') return 'Word Blocks';
  if (mode === 'typing') return 'Text Typing';
  return 'Mic Speech';
}

export function normalizeSentence(str: string): string {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function sentenceMatchScore(spoken: string, target: string): number {
  const sNorm = normalizeSentence(spoken);
  const tNorm = normalizeSentence(target);
  if (!sNorm || !tNorm) return 0;
  if (sNorm === tNorm) return 1;
  const sWords = sNorm.split(' ');
  const tWords = tNorm.split(' ');
  let hits = 0;
  tWords.forEach((tw) => {
    if (sWords.includes(tw)) hits++;
  });
  return hits / Math.max(tWords.length, sWords.length);
}

export function shuffleWordsNonIdentical(words: string[]): string[] {
  const a = words.slice();
  if (a.length <= 1) return a;
  for (let attempt = 0; attempt < 5; attempt++) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    if (a.join(' ') !== words.join(' ')) break;
  }
  return a;
}
