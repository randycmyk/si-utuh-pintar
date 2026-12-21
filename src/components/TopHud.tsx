import React, { useEffect, useRef, useState } from 'react';
import {
  Bike,
  Clock,
  Coins,
  Compass,
  Hand,
  LogOut,
  Map as MapIcon,
  Maximize,
  Maximize2,
  Minimize,
  Minimize2,
  Pause,
  RotateCcw,
  Shield,
  Ship,
  ShoppingBag,
  Sparkles,
  Target,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  DAILY_MAIN_MISSION_LIMIT,
  getNextRankProgress,
  getRegionById,
  getTimeUntilDailyReset,
  isDailyMainMissionLimitReached,
} from '../data/regions';
import { getNextActiveMission, MISSION_CATEGORY_META } from '../data/missions';
import { CARRY_ITEMS, INTERIOR_ROOMS, VEHICLES, WORLD_QUESTS } from '../data/world';
import { useFullscreen } from '../hooks/useFullscreen';
import {
  getCompactRoomLabel,
  type SupabaseConnectionStatus,
} from '../lib/supabaseClient';
import { PersistedGameState, RANKS, UNTIL_META } from '../types/game';
import { AudioMgr } from '../utils/audio';
import { computeActiveBuffs } from '../utils/buffs';
import { formatPlayDuration } from '../utils/dailyPlaytime';
import { getInputMode, getInputModeLabel, getLocalPlayer } from '../utils/storage';

const MISSION_AUTO_HIDE_MS = 4000;

interface TopHudProps {
  state: PersistedGameState;
  minimapRef: React.RefObject<HTMLCanvasElement | null>;
  onlinePlayerCount: number;
  multiplayerStatus: SupabaseConnectionStatus;
  todayPlaySeconds: number;
  activeHouseTitle?: string | null;
  onOpenWorldMap: () => void;
  onOpenShop: () => void;
  onOpenWorldQuests: () => void;
  onOpenSaveExit: () => void;
  onOpenPause: () => void;
  onReleaseHeldItem: () => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  state,
  minimapRef,
  onlinePlayerCount,
  multiplayerStatus,
  todayPlaySeconds,
  activeHouseTitle,
  onOpenWorldMap,
  onOpenShop,
  onOpenWorldQuests,
  onOpenSaveExit,
  onOpenPause,
  onReleaseHeldItem,
}) => {
  const localPlayer = getLocalPlayer(state);
  const rankName = RANKS[Math.min(state.rankIndex, RANKS.length - 1)];
  const rankProgress = getNextRankProgress(state.completedMainMissions);
  const untilInfo = UNTIL_META[Math.min(state.rankIndex, UNTIL_META.length - 1)];
  const inputModeLabel = getInputModeLabel(getInputMode(state.rankIndex, state.star));
  const buffs = computeActiveBuffs(localPlayer.avatarAppearance, state.rankIndex);

  const nextWorldQuest = WORLD_QUESTS.find((q) => !state.completedWorldQuests.includes(q.id));
  const heldItemMeta = localPlayer.heldItem ? CARRY_ITEMS[localPlayer.heldItem] : null;
  const ridingMeta = localPlayer.ridingVehicle ? VEHICLES[localPlayer.ridingVehicle] : null;

  const activeRegion = getRegionById(state.currentRegion);

  const zoneBanner =
    state.currentZone === 'outside'
      ? activeRegion.shortBanner
      : state.currentZone === 'house' && activeHouseTitle
        ? activeHouseTitle.toUpperCase()
        : INTERIOR_ROOMS[state.currentZone].titleEn.toUpperCase();

  const activeMainMission = getNextActiveMission(state.completedMissionIds ?? []);
  const activeMissionCatStyle = activeMainMission
    ? MISSION_CATEGORY_META[activeMainMission.category]
    : null;
  const dailyLimitReached = isDailyMainMissionLimitReached(state.dailyCount, state.dailyDate);
  const dailyResetInfo = dailyLimitReached ? getTimeUntilDailyReset() : null;

  const trackerDesc = !activeMainMission
    ? 'All 100 Unique Missions Complete! Explore buildings, vehicles & socialize!'
    : dailyLimitReached
      ? `Kuota harian ${DAILY_MAIN_MISSION_LIMIT}/${DAILY_MAIN_MISSION_LIMIT} Misi Utama selesai! Misi #${activeMainMission.id} terbuka besok (reset dalam ${dailyResetInfo?.labelId}). Kamu tetap bebas kerjakan World Quest & eksplorasi!`
      : activeMainMission.instruction;

  // Signature representing meaningful mission/quest changes (main missions + world quests + rank)
  const missionSignature = [
    state.bridgeRepaired ? '1' : '0',
    state.dailyCount,
    state.completedMainMissions,
    activeMainMission?.id ?? 'done',
    state.missionInProgress ? '1' : '0',
    state.activeLessonIdx,
    state.completedWorldQuests.join(','),
    state.rankIndex,
    state.star,
  ].join('|');

  const [missionExpanded, setMissionExpanded] = useState(true);
  const [hasUnreadMission, setHasUnreadMission] = useState(true);
  const [timerCycle, setTimerCycle] = useState(0);
  const [minimapZoomed, setMinimapZoomed] = useState(false);
  const [minimapHovered, setMinimapHovered] = useState(false);
  const { isFullscreen, toggleFullscreen } = useFullscreen();

  const missionAreaRef = useRef<HTMLDivElement | null>(null);
  const autoHideTimerRef = useRef<number | null>(null);
  const prevSigRef = useRef<string | null>(null);

  const clearAutoHideTimer = () => {
    if (autoHideTimerRef.current !== null) {
      window.clearTimeout(autoHideTimerRef.current);
      autoHideTimerRef.current = null;
    }
  };

  // Auto-show mission card for 4 seconds on initial mount & whenever mission/quest progress changes
  useEffect(() => {
    if (prevSigRef.current === missionSignature) return;
    prevSigRef.current = missionSignature;

    setMissionExpanded(true);
    setHasUnreadMission(true);
    setTimerCycle((c) => c + 1);
  }, [missionSignature]);

  // 4-second auto-collapse timer whenever the mission card is open
  useEffect(() => {
    clearAutoHideTimer();
    if (!missionExpanded) return;

    autoHideTimerRef.current = window.setTimeout(() => {
      setMissionExpanded(false);
      autoHideTimerRef.current = null;
    }, MISSION_AUTO_HIDE_MS);

    return clearAutoHideTimer;
  }, [missionExpanded, timerCycle]);

  // Close mission card immediately if player taps anywhere else on the screen
  useEffect(() => {
    if (!missionExpanded) return;

    const handleOutsidePointerDown = (e: PointerEvent) => {
      if (missionAreaRef.current && missionAreaRef.current.contains(e.target as Node)) {
        return;
      }
      setMissionExpanded(false);
    };

    window.addEventListener('pointerdown', handleOutsidePointerDown, true);
    return () => {
      window.removeEventListener('pointerdown', handleOutsidePointerDown, true);
    };
  }, [missionExpanded]);

  const handleToggleMission = () => {
    AudioMgr.playSFX('click');
    setHasUnreadMission(false);
    setMissionExpanded((prev) => {
      const next = !prev;
      if (next) {
        setTimerCycle((c) => c + 1);
      }
      return next;
    });
  };

  const handleDismissCard = () => {
    AudioMgr.playSFX('click');
    setHasUnreadMission(false);
    setMissionExpanded(false);
  };

  const handleToggleMinimapZoom = () => {
    AudioMgr.playSFX('click');
    setMinimapZoomed((prev) => !prev);
  };

  const minimapPx = minimapZoomed ? 168 : 96;
  const showMinimapLabels = minimapZoomed || minimapHovered;
  const isMultiplayer = state.multiplayer.mode === 'multiplayer';
  const showQuestBadge = hasUnreadMission || Boolean(nextWorldQuest) || !state.bridgeRepaired;

  return (
    <div className="pointer-events-none absolute top-0 right-0 left-0 z-20 flex flex-col gap-2 bg-gradient-to-b from-slate-950/92 via-slate-950/55 to-transparent px-2.5 pt-2 pb-3 sm:px-5 sm:pt-2.5">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2">
        {/* BARIS 1 (PALING ATAS): Bilah Status Pemain di Kiri + Lencana Status Server Online Sejajar Rapi */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
          {/* Status Metrics Bar */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-xl border border-slate-700/80 bg-slate-900/95 px-2.5 py-1.5 text-[11px] font-bold shadow-lg sm:gap-x-2.5 sm:px-3 sm:text-xs">
            <span className="whitespace-nowrap text-sky-200">
              {rankName} ★{state.star}
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="font-[var(--font-mono)] whitespace-nowrap text-slate-200 tabular-nums">
              Missions {state.completedMainMissions}/100
            </span>
            <span
              title={`${rankProgress.label} (${rankProgress.clampedCompleted}/${rankProgress.targetMissions})`}
              className="inline-flex items-center gap-1.5 rounded-md border border-sky-400/30 bg-sky-500/12 px-1.5 py-0.5 text-[10px] font-semibold whitespace-nowrap text-amber-200"
            >
              <span>({rankProgress.label})</span>
              <span className="inline-block h-1.5 w-8 overflow-hidden rounded-full bg-slate-800 sm:w-10">
                <span
                  className="block h-full rounded-full bg-gradient-to-r from-sky-400 to-amber-300 transition-[width] duration-300"
                  style={{
                    width: `${Math.max(
                      rankProgress.tierProgressPct,
                      state.completedMainMissions > 0 ? 6 : 0,
                    )}%`,
                  }}
                />
              </span>
              <span className="font-[var(--font-mono)] text-[9.5px] font-bold text-emerald-300 tabular-nums">
                {rankProgress.clampedCompleted}/{rankProgress.targetMissions}
              </span>
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span
              title={
                dailyLimitReached
                  ? `Daily Main Mission Quota Complete · Resets in ${dailyResetInfo?.labelEn}`
                  : `Daily Main Mission Quota (${Math.min(state.dailyCount, DAILY_MAIN_MISSION_LIMIT)}/${DAILY_MAIN_MISSION_LIMIT})`
              }
              className={`inline-flex items-center gap-1 font-[var(--font-mono)] whitespace-nowrap tabular-nums ${
                dailyLimitReached ? 'text-amber-300' : 'text-emerald-300'
              }`}
            >
              <Target className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              {Math.min(state.dailyCount, DAILY_MAIN_MISSION_LIMIT)}/{DAILY_MAIN_MISSION_LIMIT}
              {dailyLimitReached && dailyResetInfo && (
                <span className="text-[9.5px] font-bold text-amber-200">
                  ({dailyResetInfo.labelEn})
                </span>
              )}
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="inline-flex items-center gap-1 font-[var(--font-mono)] whitespace-nowrap text-amber-300 tabular-nums">
              <Coins className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              {state.coins.toLocaleString('en-US')} LexBux
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span
              title="Today's Active Playtime"
              className="inline-flex items-center gap-1 font-[var(--font-mono)] whitespace-nowrap text-cyan-300 tabular-nums"
            >
              <Clock className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              {formatPlayDuration(todayPlaySeconds)}
            </span>
          </div>

          {/* Multiplayer Online Server Status Pill */}
          {isMultiplayer && (
            <div
              aria-live="polite"
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-extrabold whitespace-nowrap shadow-lg sm:px-3 sm:text-xs ${
                multiplayerStatus === 'error'
                  ? 'border-rose-400/80 bg-rose-950/95 text-rose-100 shadow-[0_0_14px_rgba(244,63,94,0.35)]'
                  : multiplayerStatus === 'connecting'
                    ? 'border-amber-300/80 bg-amber-950/95 text-amber-100 shadow-[0_0_14px_rgba(245,158,11,0.32)]'
                    : 'border-emerald-300/85 bg-emerald-950/95 text-emerald-100 shadow-[0_0_16px_rgba(16,185,129,0.42)]'
              }`}
            >
              <span
                aria-hidden="true"
                className={`inline-block h-2 w-2 shrink-0 rounded-full sm:h-2.5 sm:w-2.5 ${
                  multiplayerStatus === 'error'
                    ? 'bg-rose-400'
                    : multiplayerStatus === 'connecting'
                      ? 'bg-amber-400'
                      : 'bg-emerald-400'
                }`}
              />
              <Users className="h-3 w-3 shrink-0 text-emerald-300 sm:h-3.5 sm:w-3.5" />
              <span>
                Online:{' '}
                <strong className="font-[var(--font-mono)] text-white tabular-nums">
                  {onlinePlayerCount} {onlinePlayerCount === 1 ? 'Player' : 'Players'}
                </strong>{' '}
                <span className="text-emerald-200/95">
                  ({getCompactRoomLabel(state.multiplayer)})
                </span>
              </span>
            </div>
          )}
        </div>

        {/* BARIS 2 (DI BAWAH BARIS 1): Deretan Tombol Menu dengan Jarak Aman & Lencana '!' Oranye di Pojok Kanan Atas Ikon Quests */}
        <nav
          aria-label="Menu Utama Permainan"
          className="pointer-events-auto flex flex-wrap items-center justify-between gap-2"
        >
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onOpenWorldMap}
              aria-label="Open World Map & Mission Info"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-sky-500 px-2.5 py-2 text-[11.5px] font-extrabold whitespace-nowrap text-slate-950 shadow-[0_2px_0_#0369a1] transition-transform hover:bg-sky-400 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-sky-300 sm:px-3 sm:text-xs"
            >
              <MapIcon className="h-3.5 w-3.5 shrink-0" />
              <span>Map</span>
            </button>

            {/* Tombol Quests dengan Lencana Notifikasi Tanda Seru Oranye (!) di Pojok Kanan Atas Ikon */}
            <div ref={missionAreaRef} className="relative inline-flex items-center">
              <button
                type="button"
                onClick={onOpenWorldQuests}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-500 px-2.5 py-2 text-[11.5px] font-extrabold whitespace-nowrap text-slate-950 shadow-[0_2px_0_#047857] transition-transform hover:bg-emerald-400 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-emerald-300 sm:px-3 sm:text-xs"
              >
                <span className="relative inline-flex shrink-0 items-center justify-center">
                  <Compass className="h-3.5 w-3.5" />
                </span>
                <span>
                  Quests {state.completedWorldQuests.length}/{WORLD_QUESTS.length}
                </span>
              </button>

              {showQuestBadge && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleMission();
                  }}
                  aria-label={missionExpanded ? 'Hide Active Mission Info' : 'View Active Mission Info'}
                  aria-expanded={missionExpanded}
                  title="View Active Mission Info"
                  className={`absolute -top-2 -right-1.5 z-10 inline-flex h-[18px] w-[18px] cursor-pointer items-center justify-center rounded-full border border-amber-100 text-[11px] leading-none font-black shadow-md transition-transform active:scale-90 focus-visible:outline-2 focus-visible:outline-amber-300 ${
                    missionExpanded
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-gradient-to-b from-amber-500 to-orange-600 text-white'
                  }`}
                >
                  !
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenShop}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-500 px-2.5 py-2 text-[11.5px] font-extrabold whitespace-nowrap text-slate-950 shadow-[0_2px_0_#92400e] transition-transform hover:bg-amber-400 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-amber-300 sm:px-3 sm:text-xs"
            >
              <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
              <span>Shop</span>
            </button>

            <button
              type="button"
              onClick={onOpenSaveExit}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-orange-600 px-2.5 py-2 text-[11.5px] font-extrabold whitespace-nowrap text-white shadow-[0_2px_0_#9a3412] transition-transform hover:bg-orange-500 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-orange-300 sm:px-3 sm:text-xs"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">Save &amp; Exit</span>
              <span className="sm:hidden">Exit</span>
            </button>

            <button
              type="button"
              onClick={onOpenPause}
              aria-label="Pause Game"
              className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-slate-600 bg-slate-800 px-2.5 py-2 text-xs font-extrabold whitespace-nowrap text-white shadow-[0_2px_0_#0f172a] transition-transform hover:bg-slate-700 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-sky-300 sm:px-3"
            >
              <Pause className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                AudioMgr.playSFX('click');
                void toggleFullscreen();
              }}
              aria-label={isFullscreen ? 'Exit Fullscreen Mode' : 'Enter Fullscreen Mode'}
              aria-pressed={isFullscreen}
              title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              className={`inline-flex cursor-pointer items-center justify-center rounded-xl border px-2.5 py-2 text-xs font-extrabold whitespace-nowrap shadow-[0_2px_0_#0f172a] transition-transform active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-cyan-300 sm:px-3 ${
                isFullscreen
                  ? 'border-cyan-400/80 bg-cyan-500/25 text-cyan-200 hover:bg-cyan-500/35'
                  : 'border-slate-600 bg-slate-800 text-white hover:bg-slate-700'
              }`}
            >
              {isFullscreen ? (
                <Minimize className="h-3.5 w-3.5" />
              ) : (
                <Maximize className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </nav>

        {/* BARIS 3 (DI BAWAH BARIS 2): Kartu Misi Aktif / Holding di Kiri & Radar Minimap di Kanan */}
        <div className="flex items-start justify-between gap-2">
          {/* Left Column: Auto-Collapsing Mission Card + Holding/Riding Indicators */}
          <div className="flex min-w-0 max-w-sm flex-1 flex-col items-start gap-2">
            {missionExpanded && (
              <div
                key={timerCycle}
                role="button"
                tabIndex={0}
                onClick={handleDismissCard}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
                    e.preventDefault();
                    handleDismissCard();
                  }
                }}
                aria-label="Active Mission Card. Tap to close."
                className="animate-mission-in pointer-events-auto relative w-full cursor-pointer overflow-hidden rounded-xl border border-amber-400/55 bg-slate-900/96 px-3.5 pt-2.5 pb-3 text-left shadow-2xl"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-extrabold tracking-wider text-amber-400 uppercase">
                    <span>
                      {!activeMainMission
                        ? `Mastered · ${activeRegion.name}`
                        : dailyLimitReached
                          ? `Daily 10/10 Done · Next #${activeMainMission.id}`
                          : `Mission #${activeMainMission.id}/100`}
                    </span>
                    {activeMissionCatStyle && !dailyLimitReached && (
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[9.5px] font-extrabold normal-case ${activeMissionCatStyle.badgeClass}`}
                      >
                        {activeMissionCatStyle.label}
                      </span>
                    )}
                    {activeMainMission && !dailyLimitReached && activeMainMission.lessons.length > 1 && (
                      <span className="rounded border border-amber-400/40 bg-amber-500/15 px-1.5 py-0.5 font-[var(--font-mono)] text-[9.5px] font-extrabold text-amber-200 normal-case tabular-nums">
                        {activeMainMission.lessons.length} Steps
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-slate-400">
                    <span>Tap to close</span>
                    <X className="h-3 w-3" />
                  </span>
                </div>

                {activeMainMission && (
                  <div className="mt-1 text-xs font-extrabold text-white">
                    {dailyLimitReached
                      ? `Unlocks Tomorrow: ${activeMainMission.title}`
                      : activeMainMission.title}
                  </div>
                )}

                <p className="mt-0.5 text-[11.5px] leading-snug font-semibold text-slate-100">
                  {trackerDesc}
                </p>

                {activeMainMission && !dailyLimitReached && (
                  <p className="mt-1 text-[10.5px] font-bold text-sky-300">
                    Target: {activeMainMission.npcName} · Reward +{activeMainMission.rewardCoins} 🪙
                  </p>
                )}

                {nextWorldQuest ? (
                  <p className="mt-1 text-[10.5px] leading-snug font-semibold text-emerald-300">
                    World Quest: {nextWorldQuest.titleEn}
                  </p>
                ) : (
                  <p className="mt-1 text-[10.5px] leading-snug font-semibold text-emerald-300">
                    All {WORLD_QUESTS.length} World Quests Complete!
                  </p>
                )}

                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] font-bold text-amber-200">
                  <span>
                    {rankName} ★{state.star} ({rankProgress.label})
                  </span>
                  <span className="font-[var(--font-mono)] text-emerald-300 tabular-nums">
                    {rankProgress.clampedCompleted}/{rankProgress.targetMissions}
                  </span>
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold text-sky-300">
                  <span>{untilInfo.ver}</span>
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <span>Mode: {inputModeLabel}</span>
                </div>

                <div className="mt-1 flex items-start gap-1 text-[10.5px] leading-snug font-semibold text-amber-200">
                  <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-amber-400" />
                  <span>Skill: {untilInfo.shortSkill}</span>
                </div>

                {(buffs.coinBonusPct > 0 ||
                  buffs.extraHearts > 0 ||
                  buffs.speedBonusPct > 0 ||
                  buffs.hasMistakeShield) && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 border-t border-slate-800 pt-1 text-[10px] font-bold text-emerald-300">
                    {buffs.coinBonusPct > 0 && <span>+{buffs.coinBonusPct}% LexBux</span>}
                    {buffs.extraHearts > 0 && <span>{buffs.maxHearts}♥ Max</span>}
                    {buffs.speedBonusPct > 0 && (
                      <span className="inline-flex items-center gap-0.5">
                        <Zap className="h-2.5 w-2.5" />+{buffs.speedBonusPct}% Spd
                      </span>
                    )}
                    {buffs.hasMistakeShield && (
                      <span className="inline-flex items-center gap-0.5 text-sky-300">
                        <Shield className="h-2.5 w-2.5" />
                        {state.missionShieldUsed ? 'Shield Used' : '1x Shield'}
                      </span>
                    )}
                  </div>
                )}

                {/* Subtle 4-second auto-collapse countdown bar */}
                <div className="absolute right-0 bottom-0 left-0 h-1 bg-slate-800/90">
                  <div className="animate-mission-timer h-full w-full bg-gradient-to-r from-amber-400 to-orange-500" />
                </div>
              </div>
            )}

            {/* 1-Slot Hand Carry (players[localPlayerId].heldItem) & Active Vehicle Indicator */}
            {(heldItemMeta || ridingMeta) && (
              <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
                {heldItemMeta && (
                  <div className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-amber-400/60 bg-slate-950/95 px-3 py-1.5 text-[11px] font-extrabold text-amber-200 shadow-lg">
                    <span className="inline-flex items-center gap-1.5">
                      <Hand className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      <span>
                        Holding: {heldItemMeta.nameEn}{' '}
                        <span className="font-semibold text-slate-400">({heldItemMeta.nameId})</span>
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={onReleaseHeldItem}
                      aria-label={`Drop and return ${heldItemMeta.nameEn}`}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-400/50 bg-rose-500/20 px-2 py-0.5 text-[10px] font-extrabold text-rose-200 transition-colors hover:bg-rose-500/35 active:scale-95 focus-visible:outline-2 focus-visible:outline-rose-300"
                    >
                      <RotateCcw className="h-2.5 w-2.5" />
                      <span>Drop / Return</span>
                    </button>
                  </div>
                )}
                {ridingMeta && (
                  <div className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/60 bg-slate-950/95 px-3 py-1.5 text-[11px] font-extrabold text-sky-200 shadow-lg">
                    {ridingMeta.id === 'boat' ? (
                      <Ship className="h-3.5 w-3.5 text-sky-400" />
                    ) : (
                      <Bike className="h-3.5 w-3.5 text-sky-400" />
                    )}
                    <span>
                      Riding: {ridingMeta.nameEn} (+{ridingMeta.speedBonusPct}%)
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Interactive Minimap Radar (Supports Zoom & Hover Name Labels for Multiplayer Friends) */}
          <div className="pointer-events-auto shrink-0">
            <button
              type="button"
              onClick={handleToggleMinimapZoom}
              onMouseEnter={() => setMinimapHovered(true)}
              onMouseLeave={() => setMinimapHovered(false)}
              aria-label={
                minimapZoomed
                  ? 'Shrink Minimap Radar'
                  : 'Zoom Minimap Radar to view player names'
              }
              title={
                minimapZoomed
                  ? 'Tap to shrink Minimap'
                  : 'Tap to zoom Minimap & see player names'
              }
              className="group block cursor-pointer overflow-hidden rounded-xl border border-slate-600/85 bg-slate-900/92 text-left shadow-lg transition-all hover:border-cyan-400/75 focus-visible:outline-2 focus-visible:outline-cyan-300"
            >
              <canvas
                ref={minimapRef}
                width={minimapPx}
                height={minimapPx}
                data-show-labels={showMinimapLabels ? '1' : '0'}
                className="block transition-[width,height] duration-150"
                style={{ width: minimapPx, height: minimapPx }}
              />
              <div className="flex items-center justify-between gap-1 bg-slate-950/90 px-1.5 py-0.5 text-[8.5px] font-extrabold tracking-wider text-slate-200">
                <span className="truncate">{zoneBanner}</span>
                {minimapZoomed ? (
                  <Minimize2 className="h-2.5 w-2.5 shrink-0 text-cyan-300" />
                ) : (
                  <Maximize2 className="h-2.5 w-2.5 shrink-0 text-slate-400 group-hover:text-cyan-300" />
                )}
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
