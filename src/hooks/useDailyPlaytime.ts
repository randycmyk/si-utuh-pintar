import { useEffect, useRef, useState } from 'react';
import { RANKS } from '../types/game';
import {
  cacheDailyRosterRecord,
  type DailyPlaytimeRecord,
  fetchTodayPlaytimeFromSupabase,
  getLocalPlayDate,
  loadCachedDailyRoster,
  loadLocalDailyPlaytime,
  saveLocalDailyPlaytime,
  upsertDailyPlaytimeToSupabase,
} from '../utils/dailyPlaytime';

const LOCAL_SAVE_EVERY_SECONDS = 5;
const SUPABASE_UPSERT_INTERVAL_MS = 30000;
const SUPABASE_FETCH_INTERVAL_MS = 30000;

export function useDailyPlaytime(params: {
  isActive: boolean;
  playerId: string;
  displayName: string;
  rankIndex: number;
}) {
  const { isActive, playerId, displayName, rankIndex } = params;
  const safeRankIdx = Math.max(0, Math.min(RANKS.length - 1, rankIndex));
  const rank = RANKS[safeRankIdx] ?? 'NOOB';

  const initial = loadLocalDailyPlaytime(playerId);
  const [playDate, setPlayDate] = useState<string>(initial.playDate);
  const [todayPlaySeconds, setTodayPlaySeconds] = useState<number>(initial.totalSeconds);

  const todayPlaySecondsRef = useRef<number>(initial.totalSeconds);
  const playDateRef = useRef<string>(initial.playDate);
  const dbPlaytimeRecordsRef = useRef<DailyPlaytimeRecord[]>(
    loadCachedDailyRoster(initial.playDate),
  );

  const metaRef = useRef({ playerId, displayName, rank, rankIndex: safeRankIdx });
  metaRef.current = { playerId, displayName, rank, rankIndex: safeRankIdx };

  // Re-load if playerId changes (e.g. identity reset)
  useEffect(() => {
    const loaded = loadLocalDailyPlaytime(playerId);
    playDateRef.current = loaded.playDate;
    todayPlaySecondsRef.current = loaded.totalSeconds;
    setPlayDate(loaded.playDate);
    setTodayPlaySeconds(loaded.totalSeconds);
    dbPlaytimeRecordsRef.current = loadCachedDailyRoster(loaded.playDate);
  }, [playerId]);

  // Accurate 1-second active play timer (pauses in Main Lobby, Pause Modal, or hidden browser tab)
  useEffect(() => {
    if (!isActive) return;

    let secondsSinceSave = 0;

    const flushLocal = () => {
      const m = metaRef.current;
      saveLocalDailyPlaytime(m.playerId, playDateRef.current, todayPlaySecondsRef.current);
      cacheDailyRosterRecord({
        playerId: m.playerId,
        displayName: m.displayName,
        rank: m.rank,
        rankIndex: m.rankIndex,
        playDate: playDateRef.current,
        totalSeconds: todayPlaySecondsRef.current,
      });
    };

    const tickTimer = window.setInterval(() => {
      // Do not accumulate seconds while browser tab is hidden in the background
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }

      const currentLocalDate = getLocalPlayDate();
      if (currentLocalDate !== playDateRef.current) {
        // Midnight rollover -> reset today's playtime to 0 cleanly
        playDateRef.current = currentLocalDate;
        todayPlaySecondsRef.current = 0;
        setPlayDate(currentLocalDate);
        setTodayPlaySeconds(0);
        dbPlaytimeRecordsRef.current = [];
        secondsSinceSave = 0;
        flushLocal();
        return;
      }

      todayPlaySecondsRef.current += 1;
      setTodayPlaySeconds(todayPlaySecondsRef.current);

      secondsSinceSave += 1;
      if (secondsSinceSave >= LOCAL_SAVE_EVERY_SECONDS) {
        secondsSinceSave = 0;
        flushLocal();
      }
    }, 1000);

    const handleUnload = () => {
      flushLocal();
      const m = metaRef.current;
      void upsertDailyPlaytimeToSupabase({
        playerId: m.playerId,
        displayName: m.displayName,
        rank: m.rank,
        playDate: playDateRef.current,
        totalSeconds: todayPlaySecondsRef.current,
      });
    };

    window.addEventListener('beforeunload', handleUnload);
    window.addEventListener('pagehide', handleUnload);

    return () => {
      window.clearInterval(tickTimer);
      window.removeEventListener('beforeunload', handleUnload);
      window.removeEventListener('pagehide', handleUnload);
      flushLocal();
    };
  }, [isActive]);

  // Sync local daily playtime to Supabase DB + fetch today's global/offline leaderboard
  useEffect(() => {
    let cancelled = false;

    const syncWithSupabase = async () => {
      const currentDate = getLocalPlayDate();
      if (currentDate !== playDateRef.current) {
        playDateRef.current = currentDate;
        todayPlaySecondsRef.current = 0;
        setPlayDate(currentDate);
        setTodayPlaySeconds(0);
      }

      const m = metaRef.current;
      cacheDailyRosterRecord({
        playerId: m.playerId,
        displayName: m.displayName,
        rank: m.rank,
        rankIndex: m.rankIndex,
        playDate: playDateRef.current,
        totalSeconds: todayPlaySecondsRef.current,
      });

      if (isActive || todayPlaySecondsRef.current > 0) {
        await upsertDailyPlaytimeToSupabase({
          playerId: m.playerId,
          displayName: m.displayName,
          rank: m.rank,
          playDate: playDateRef.current,
          totalSeconds: todayPlaySecondsRef.current,
        });
      }

      const dbRows = await fetchTodayPlaytimeFromSupabase(playDateRef.current);
      if (cancelled) return;

      // Merge Supabase DB rows with today's local roster cache so offline players stay ranked
      const merged = new Map<string, DailyPlaytimeRecord>();
      for (const cached of loadCachedDailyRoster(playDateRef.current)) {
        merged.set(cached.playerId, cached);
      }
      for (const row of dbRows) {
        const existing = merged.get(row.playerId);
        if (!existing || row.totalSeconds >= existing.totalSeconds) {
          merged.set(row.playerId, row);
        }
      }
      dbPlaytimeRecordsRef.current = Array.from(merged.values());
    };

    void syncWithSupabase();

    if (!isActive) {
      return () => {
        cancelled = true;
      };
    }

    const syncTimer = window.setInterval(
      () => {
        void syncWithSupabase();
      },
      Math.min(SUPABASE_UPSERT_INTERVAL_MS, SUPABASE_FETCH_INTERVAL_MS),
    );

    return () => {
      cancelled = true;
      window.clearInterval(syncTimer);
      const m = metaRef.current;
      void upsertDailyPlaytimeToSupabase({
        playerId: m.playerId,
        displayName: m.displayName,
        rank: m.rank,
        playDate: playDateRef.current,
        totalSeconds: todayPlaySecondsRef.current,
      });
    };
  }, [isActive, playerId, displayName, rank]);

  return {
    todayPlaySeconds,
    todayPlaySecondsRef,
    playDate,
    playDateRef,
    dbPlaytimeRecordsRef,
  };
}
