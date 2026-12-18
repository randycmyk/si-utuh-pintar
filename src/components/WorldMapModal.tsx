import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Compass,
  Lock,
  Map as MapIcon,
  MapPin,
  Navigation,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import {
  getRegionMissions,
  RegionMissionInfo,
  WORLD_REGIONS,
} from '../data/regions';
import { PersistedGameState, RANKS, WorldRegionId } from '../types/game';
import { AudioMgr } from '../utils/audio';
import { RankSummaryCard } from './RankSummaryCard';

interface WorldMapModalProps {
  open: boolean;
  state: PersistedGameState;
  isPlaying: boolean;
  onSelectRegion: (regionId: WorldRegionId) => void;
  onClose: () => void;
}

const renderMissionStatusBadge = (mission: RegionMissionInfo) => {
  if (mission.status === 'done') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-emerald-500/45 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-extrabold text-emerald-300">
        <CheckCircle2 className="h-3 w-3" />
        <span>Done</span>
      </span>
    );
  }
  if (mission.status === 'active') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-amber-400/55 bg-amber-500/20 px-2 py-0.5 text-[10px] font-extrabold text-amber-200">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-300" />
        <span>Active</span>
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[10px] font-bold text-slate-400">
      <Circle className="h-2.5 w-2.5" />
      <span>Not Started</span>
    </span>
  );
};

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  open,
  state,
  isPlaying,
  onSelectRegion,
  onClose,
}) => {
  const [expandedRegionId, setExpandedRegionId] = useState<WorldRegionId | null>(null);

  if (!open) return null;

  const rankName = RANKS[Math.min(state.rankIndex, RANKS.length - 1)];
  const unlockedCount = state.unlockedRegions.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 sm:p-4">
      <div className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
        {/* Modal Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/80 px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-400/40 bg-sky-500/15 text-sky-300">
              <MapIcon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-[var(--font-display)] text-lg font-bold text-white sm:text-xl">
                World Map &amp; Mission Info
              </h2>
              <p className="truncate text-[11px] font-semibold text-slate-300">
                Unlocked Zones: <span className="text-emerald-300">{unlockedCount}/4</span> · Rank:{' '}
                <span className="text-amber-300">
                  {rankName} ★{state.star}
                </span>{' '}
                · Main Missions:{' '}
                <span className="font-[var(--font-mono)] text-sky-300 tabular-nums">
                  {state.completedMainMissions}/100
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close World Map"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-slate-800 text-slate-200 transition-colors hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable 4-Region World Progression List */}
        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3.5 sm:px-5">
          <RankSummaryCard
            completedMainMissions={state.completedMainMissions}
            star={state.star}
          />

          {WORLD_REGIONS.map((region) => {
            const isUnlocked = state.unlockedRegions.includes(region.id);
            const isCurrent = state.currentRegion === region.id;
            const missions = getRegionMissions(region.id, state);
            const doneMissions = missions.filter((m) => m.status === 'done').length;
            const showMissions = isCurrent || (isUnlocked && expandedRegionId === region.id);
            const missionUnlockPct =
              region.requiredMissions > 0
                ? Math.min(100, Math.round((state.completedMainMissions / region.requiredMissions) * 100))
                : 100;

            return (
              <div
                key={region.id}
                className={`relative overflow-hidden rounded-2xl border transition-colors ${
                  isCurrent
                    ? 'border-emerald-400/80 bg-slate-950 shadow-[0_0_24px_rgba(16,185,129,0.2)]'
                    : isUnlocked
                      ? 'border-sky-500/45 bg-slate-950/90'
                      : 'border-slate-800 bg-slate-950/70'
                }`}
              >
                {/* Top Region Color Accent Strip */}
                <div
                  className="h-1.5 w-full"
                  style={{
                    background: isUnlocked
                      ? `linear-gradient(90deg, ${region.accentFrom}, ${region.accentTo})`
                      : 'linear-gradient(90deg, #334155, #1e293b)',
                  }}
                />

                <div className="p-3.5 sm:p-4">
                  {/* Top Row: Region Order/Title + Status Label */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-extrabold tracking-wider uppercase ${
                            isUnlocked
                              ? 'bg-slate-800 text-sky-300'
                              : 'bg-slate-900 text-slate-400'
                          }`}
                        >
                          Rank: {region.rankName}
                        </span>

                        {isCurrent ? (
                          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/70 bg-emerald-500/20 px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-emerald-300 uppercase">
                            <MapPin className="h-3 w-3" />
                            <span>CURRENT MAP</span>
                          </span>
                        ) : isUnlocked ? (
                          <span className="inline-flex items-center gap-1 rounded-md border border-sky-400/50 bg-sky-500/15 px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-sky-300 uppercase">
                            <Unlock className="h-3 w-3" />
                            <span>UNLOCKED</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                            <Lock className="h-3 w-3 text-amber-400" />
                            <span>LOCKED</span>
                          </span>
                        )}
                      </div>

                      <h3
                        className={`mt-1.5 font-[var(--font-display)] text-base font-bold sm:text-lg ${
                          isUnlocked ? 'text-white' : 'text-slate-300'
                        }`}
                      >
                        {region.order}. {region.name}
                      </h3>
                    </div>

                    {/* Right Icon Indicator */}
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                        isCurrent
                          ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-300'
                          : isUnlocked
                            ? 'border-sky-500/40 bg-sky-500/15 text-sky-300'
                            : 'border-slate-700 bg-slate-900 text-amber-400'
                      }`}
                    >
                      {isUnlocked ? (
                        <Compass className="h-4.5 w-4.5" />
                      ) : (
                        <Lock className="h-4.5 w-4.5" />
                      )}
                    </div>
                  </div>

                  {/* English Topic Preview (Shown on both Unlocked & Locked Cards) */}
                  <div className="mt-2 flex items-start gap-1.5 rounded-xl border border-slate-800/90 bg-slate-900/85 px-2.5 py-2 text-xs">
                    <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                    <div className="min-w-0">
                      <span className="font-bold text-amber-200">English Topic: </span>
                      <span className="text-slate-200">{region.englishTopic}</span>
                    </div>
                  </div>

                  {/* Description for Unlocked Regions */}
                  {isUnlocked ? (
                    <>
                      <p className="mt-2 text-xs leading-relaxed text-slate-300">
                        {region.descriptionId}
                      </p>

                      {/* Action Row for Unlocked non-current maps */}
                      {!isCurrent && (
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              AudioMgr.playSFX('click');
                              onSelectRegion(region.id);
                            }}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 px-3 py-1.5 text-xs font-extrabold text-slate-950 shadow-[0_2px_0_#047857] transition-transform hover:brightness-105 active:translate-y-0.5"
                          >
                            <Navigation className="h-3.5 w-3.5" />
                            <span>{isPlaying ? 'Explore This Zone' : 'Select Active Zone'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              AudioMgr.playSFX('click');
                              setExpandedRegionId((prev) =>
                                prev === region.id ? null : region.id,
                              );
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-200 transition-colors hover:bg-slate-800"
                          >
                            <span>
                              Mission List ({doneMissions}/{missions.length})
                            </span>
                            {showMissions ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      )}

                      {/* Full Mission Checklist (Always expanded on CURRENT MAP, toggleable on other unlocked maps) */}
                      {showMissions && (
                        <div className="mt-3 border-t border-slate-800 pt-3">
                          <div className="mb-2 flex items-center justify-between">
                            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold tracking-wider text-emerald-300 uppercase">
                              <Sparkles className="h-3 w-3" />
                              <span>Zone Missions</span>
                            </span>
                            <span className="font-[var(--font-mono)] text-[11px] font-bold text-slate-300 tabular-nums">
                              {doneMissions}/{missions.length} Completed
                            </span>
                          </div>

                          <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                            {missions.map((mission) => (
                              <div
                                key={mission.id}
                                className={`rounded-xl border px-3 py-2.5 ${
                                  mission.status === 'done'
                                    ? 'border-emerald-500/35 bg-emerald-950/20'
                                    : mission.status === 'active'
                                      ? 'border-amber-400/45 bg-amber-950/20'
                                      : 'border-slate-800 bg-slate-900/70'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="text-[10px] font-extrabold tracking-wide text-sky-400 uppercase">
                                        {mission.typeLabel}
                                      </span>
                                      {mission.progressText && (
                                        <span className="font-[var(--font-mono)] text-[10px] font-bold text-amber-300">
                                          · {mission.progressText}
                                        </span>
                                      )}
                                    </div>
                                    <div className="mt-0.5 text-xs font-extrabold text-white">
                                      {mission.title}
                                    </div>
                                    <p className="mt-0.5 text-[11px] leading-snug text-slate-300">
                                      {mission.subtitle}
                                    </p>
                                  </div>
                                  {renderMissionStatusBadge(mission)}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    /* Locked Region Unlock Requirement + Motivational Progress Bar */
                    <div className="mt-2.5 rounded-xl border border-amber-500/30 bg-slate-900/90 p-3">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold text-amber-300">
                        <span className="inline-flex items-center gap-1.5">
                          <Lock className="h-3.5 w-3.5" />
                          <span>Unlock Requirement</span>
                        </span>
                        <span className="font-[var(--font-mono)] text-slate-300 tabular-nums">
                          {Math.min(state.completedMainMissions, region.requiredMissions)}/
                          {region.requiredMissions} Missions
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-semibold text-slate-200">
                        {region.unlockRequirementText}
                      </p>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-[width] duration-300"
                          style={{ width: `${missionUnlockPct}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Modal Footer */}
        <div className="shrink-0 border-t border-slate-800 bg-slate-950/80 px-4 py-3 sm:px-5">
          <button
            type="button"
            onClick={onClose}
            className="w-full cursor-pointer rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-extrabold text-white transition-colors hover:bg-slate-700"
          >
            {isPlaying ? 'Back to 3D World' : 'Close World Map'}
          </button>
        </div>
      </div>
    </div>
  );
};
