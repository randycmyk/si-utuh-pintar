import {
  EquippedLoadout,
  InputMode,
  PersistedGameState,
  STORAGE_KEY,
} from '../types/game';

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
    bgmVol: 0.45,
    sfxVol: 0.75,
  };
}

export function loadState(): PersistedGameState {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) || localStorage.getItem('si_utuh_pintar_v1_state');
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
    if (typeof st.missionMistakes !== 'number' || st.missionMistakes < 0) {
      st.missionMistakes = 0;
    }
    if (typeof st.missionHintsUsed !== 'number' || st.missionHintsUsed < 0) {
      st.missionHintsUsed = 0;
    }
    if (typeof st.missionShieldUsed !== 'boolean') {
      st.missionShieldUsed = false;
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

export function saveState(state: PersistedGameState): void {
  try {
    const payload: PersistedGameState = {
      ...state,
      lastPlayedDate: getTodayStr(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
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
