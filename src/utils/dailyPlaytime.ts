import { supabase } from '../lib/supabaseClient';
import { RANKS } from '../types/game';

export type PlaytimeRankTier = (typeof RANKS)[number];

export interface DailyPlaytimeRecord {
  playerId: string;
  displayName: string;
  rank: PlaytimeRankTier;
  rankIndex: number;
  playDate: string;
  totalSeconds: number;
  isOnline?: boolean;
  isLocal?: boolean;
}

interface StoredLocalPlaytime {
  playerId: string;
  playDate: string;
  totalSeconds: number;
}

interface StoredDailyRoster {
  playDate: string;
  records: Record<
    string,
    {
      playerId: string;
      displayName: string;
      rank: PlaytimeRankTier;
      rankIndex: number;
      totalSeconds: number;
    }
  >;
}

const LOCAL_PLAYTIME_KEY = 'siutuh_daily_playtime_v1';
const DAILY_ROSTER_CACHE_KEY = 'siutuh_daily_playtime_roster_v1';
const SUPABASE_PLAYTIME_TABLE = 'daily_playtime_records';

// Track whether the optional Supabase table returned a missing-table error so we never spam 404s
let supabasePlaytimeTableUnavailable = false;

/**
 * Returns today's local calendar date formatted as YYYY-MM-DD (matching ISO date format
 * while respecting the player's local midnight rollover).
 */
export function getLocalPlayDate(now = new Date()): string {
  const localMs = now.getTime() - now.getTimezoneOffset() * 60000;
  return new Date(localMs).toISOString().slice(0, 10);
}

/**
 * Formats seconds into clean daily playtime labels:
 * - Under 60 minutes: "[X]m" (e.g. "0m", "45m")
 * - 60 minutes or more: "[J]h [M]m" (e.g. "1h 25m")
 */
export function formatPlayDuration(totalSeconds: number): string {
  const safeSec = Number.isFinite(totalSeconds) ? Math.max(0, Math.floor(totalSeconds)) : 0;
  const totalMinutes = Math.floor(safeSec / 60);
  if (totalMinutes < 60) {
    return `${totalMinutes}m`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${hours}h ${mins}m`;
}

/**
 * Formats YYYY-MM-DD into a crisp billboard date string (e.g. "14 Dec 2026").
 */
export function formatBillboardDate(playDate: string): string {
  const parts = playDate.split('-').map((n) => Number(n));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return playDate;
  }
  const [y, m, d] = parts;
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const monthLabel = months[Math.max(0, Math.min(11, m - 1))] ?? String(m);
  return `${d} ${monthLabel} ${y}`;
}

export function normalizeRankTier(rawRank: unknown): { rank: PlaytimeRankTier; rankIndex: number } {
  if (typeof rawRank === 'string') {
    const upper = rawRank.trim().toUpperCase() as PlaytimeRankTier;
    const idx = RANKS.indexOf(upper);
    if (idx >= 0) {
      return { rank: RANKS[idx], rankIndex: idx };
    }
  }
  return { rank: 'NOOB', rankIndex: 0 };
}

/**
 * Loads accumulated active seconds for today from localStorage.
 * Automatically resets to 0 when the local calendar date changes.
 */
export function loadLocalDailyPlaytime(playerId: string): {
  playDate: string;
  totalSeconds: number;
} {
  const today = getLocalPlayDate();
  if (typeof window === 'undefined') {
    return { playDate: today, totalSeconds: 0 };
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_PLAYTIME_KEY);
    if (!raw) return { playDate: today, totalSeconds: 0 };
    const parsed = JSON.parse(raw) as Partial<StoredLocalPlaytime>;
    if (parsed.playDate !== today) {
      return { playDate: today, totalSeconds: 0 };
    }
    if (parsed.playerId && parsed.playerId !== playerId) {
      return { playDate: today, totalSeconds: 0 };
    }
    const secs =
      typeof parsed.totalSeconds === 'number' && Number.isFinite(parsed.totalSeconds)
        ? Math.max(0, Math.floor(parsed.totalSeconds))
        : 0;
    return { playDate: today, totalSeconds: secs };
  } catch {
    return { playDate: today, totalSeconds: 0 };
  }
}

export function saveLocalDailyPlaytime(
  playerId: string,
  playDate: string,
  totalSeconds: number,
): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: StoredLocalPlaytime = {
      playerId,
      playDate,
      totalSeconds: Math.max(0, Math.floor(totalSeconds)),
    };
    window.localStorage.setItem(LOCAL_PLAYTIME_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota/privacy errors
  }
}

/**
 * Reads today's cached roster of players (online + offline players seen today) from localStorage.
 * Resets automatically on a new calendar date.
 */
export function loadCachedDailyRoster(playDate: string): DailyPlaytimeRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DAILY_ROSTER_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Partial<StoredDailyRoster>;
    if (parsed.playDate !== playDate || !parsed.records || typeof parsed.records !== 'object') {
      return [];
    }
    return Object.values(parsed.records).map((r) => {
      const norm = normalizeRankTier(r.rank);
      return {
        playerId: r.playerId,
        displayName: (r.displayName || 'Player').slice(0, 20),
        rank: norm.rank,
        rankIndex: norm.rankIndex,
        playDate,
        totalSeconds: Math.max(0, Math.floor(r.totalSeconds || 0)),
        isOnline: false,
      };
    });
  } catch {
    return [];
  }
}

/**
 * Merges a player's today playtime into today's local roster cache so their record remains
 * visible on the Playtime Billboard even after they disconnect.
 */
export function cacheDailyRosterRecord(record: {
  playerId: string;
  displayName: string;
  rank: PlaytimeRankTier;
  rankIndex: number;
  playDate: string;
  totalSeconds: number;
}): void {
  if (typeof window === 'undefined' || !record.playerId) return;
  try {
    let roster: StoredDailyRoster = { playDate: record.playDate, records: {} };
    const raw = window.localStorage.getItem(DAILY_ROSTER_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredDailyRoster>;
      if (parsed.playDate === record.playDate && parsed.records && typeof parsed.records === 'object') {
        roster = { playDate: record.playDate, records: { ...parsed.records } };
      }
    }

    const prev = roster.records[record.playerId];
    roster.records[record.playerId] = {
      playerId: record.playerId,
      displayName: (record.displayName || prev?.displayName || 'Player').slice(0, 20),
      rank: record.rank,
      rankIndex: record.rankIndex,
      totalSeconds: Math.max(prev?.totalSeconds ?? 0, Math.floor(record.totalSeconds)),
    };

    // Keep top 40 players for today to keep localStorage lightweight
    const entries = Object.values(roster.records);
    if (entries.length > 40) {
      entries.sort((a, b) => b.totalSeconds - a.totalSeconds);
      const trimmed: StoredDailyRoster['records'] = {};
      for (let i = 0; i < 40; i++) {
        trimmed[entries[i].playerId] = entries[i];
      }
      roster.records = trimmed;
    }

    window.localStorage.setItem(DAILY_ROSTER_CACHE_KEY, JSON.stringify(roster));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Upserts a player's daily playtime record into Supabase (`daily_playtime_records`)
 * so their daily record persists on the billboard even when they go offline.
 */
export async function upsertDailyPlaytimeToSupabase(record: {
  playerId: string;
  displayName: string;
  rank: PlaytimeRankTier;
  playDate: string;
  totalSeconds: number;
}): Promise<boolean> {
  if (!record.playerId || supabasePlaytimeTableUnavailable) return false;
  try {
    const { error } = await supabase.from(SUPABASE_PLAYTIME_TABLE).upsert(
      {
        player_id: record.playerId,
        display_name: record.displayName.slice(0, 20),
        rank: record.rank,
        play_date: record.playDate,
        total_seconds: Math.max(0, Math.floor(record.totalSeconds)),
      },
      { onConflict: 'player_id,play_date' },
    );

    if (error) {
      // Gracefully back off if the table has not been provisioned yet in Supabase
      if (
        error.code === '42P01' ||
        error.code === 'PGRST205' ||
        error.message?.toLowerCase().includes('does not exist') ||
        error.message?.toLowerCase().includes('could not find the table')
      ) {
        supabasePlaytimeTableUnavailable = true;
      }
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Fetches today's top playtime records from Supabase (`daily_playtime_records`)
 * so offline players who played earlier today remain ranked on the billboard.
 */
export async function fetchTodayPlaytimeFromSupabase(
  playDate: string,
): Promise<DailyPlaytimeRecord[]> {
  if (supabasePlaytimeTableUnavailable) return [];
  try {
    const { data, error } = await supabase
      .from(SUPABASE_PLAYTIME_TABLE)
      .select('player_id, display_name, rank, play_date, total_seconds')
      .eq('play_date', playDate)
      .order('total_seconds', { ascending: false })
      .limit(20);

    if (error) {
      if (
        error.code === '42P01' ||
        error.code === 'PGRST205' ||
        error.message?.toLowerCase().includes('does not exist') ||
        error.message?.toLowerCase().includes('could not find the table')
      ) {
        supabasePlaytimeTableUnavailable = true;
      }
      return [];
    }

    if (!Array.isArray(data)) return [];
    const results: DailyPlaytimeRecord[] = [];
    for (const row of data) {
      if (!row || typeof row.player_id !== 'string') continue;
      const norm = normalizeRankTier(row.rank);
      const secs =
        typeof row.total_seconds === 'number' && Number.isFinite(row.total_seconds)
          ? Math.max(0, Math.floor(row.total_seconds))
          : 0;
      const rec: DailyPlaytimeRecord = {
        playerId: row.player_id,
        displayName:
          typeof row.display_name === 'string' && row.display_name.trim()
            ? row.display_name.trim().slice(0, 20)
            : 'Player',
        rank: norm.rank,
        rankIndex: norm.rankIndex,
        playDate,
        totalSeconds: secs,
        isOnline: false,
      };
      results.push(rec);
      cacheDailyRosterRecord(rec);
    }
    return results;
  } catch {
    return [];
  }
}
