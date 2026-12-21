import React from 'react';
import { Award, CheckCircle2, Lock } from 'lucide-react';
import {
  DAILY_MAIN_MISSION_LIMIT,
  getNextRankProgress,
  MAX_MAIN_MISSIONS,
  RANK_TIERS,
} from '../data/regions';

interface RankSummaryCardProps {
  completedMainMissions: number;
  star: number;
}

export const RankSummaryCard: React.FC<RankSummaryCardProps> = ({
  completedMainMissions,
  star,
}) => {
  const rankProgress = getNextRankProgress(completedMainMissions);

  return (
    <div className="rounded-2xl border border-sky-400/35 bg-slate-950/90 p-3.5 shadow-inner">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Award className="h-4 w-4 shrink-0 text-amber-400" />
          <h3 className="text-xs font-extrabold tracking-wide text-white uppercase">
            Rank Mission Requirements
          </h3>
        </div>
        <span className="font-[var(--font-mono)] text-[11px] font-bold text-amber-300 tabular-nums">
          {rankProgress.currentRankName} ★{star} · {rankProgress.clampedCompleted}/
          {rankProgress.targetMissions}
        </span>
      </div>

      {/* Next Rank Progress Bar */}
      <div className="mt-2">
        <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
          <span className="text-sky-200">({rankProgress.label})</span>
          <span className="font-[var(--font-mono)] text-slate-300 tabular-nums">
            Total {Math.min(completedMainMissions, MAX_MAIN_MISSIONS)}/{MAX_MAIN_MISSIONS}
          </span>
        </div>
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-sky-400 to-amber-300 transition-[width] duration-300"
            style={{ width: `${Math.max(rankProgress.tierProgressPct, completedMainMissions > 0 ? 4 : 0)}%` }}
          />
        </div>
      </div>

      {/* 4-Tier Rank Summary Table */}
      <div className="mt-2.5 overflow-hidden rounded-xl border border-slate-800 bg-slate-900/80">
        <div className="grid grid-cols-[minmax(88px,auto)_minmax(108px,auto)_1fr] items-center gap-2 border-b border-slate-800 bg-slate-950/80 px-2.5 py-1.5 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
          <span>Rank</span>
          <span>Missions</span>
          <span className="text-right">Zone &amp; Depth</span>
        </div>
        <div className="divide-y divide-slate-800/80">
          {RANK_TIERS.map((tier) => {
            const isCurrent = tier.rankIndex === rankProgress.rankIndex;
            const isCleared =
              completedMainMissions > tier.maxMissions ||
              (tier.rankIndex === 3 && completedMainMissions >= MAX_MAIN_MISSIONS);
            const isLocked = completedMainMissions < tier.minMissions;

            return (
              <div
                key={tier.rankName}
                className={`grid grid-cols-[minmax(88px,auto)_minmax(108px,auto)_1fr] items-center gap-2 px-2.5 py-2 text-[11px] transition-colors ${
                  isCurrent
                    ? 'bg-sky-500/12 font-bold text-white'
                    : isCleared
                      ? 'bg-emerald-950/20 text-slate-200'
                      : 'text-slate-400'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  {isCleared ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  ) : isLocked ? (
                    <Lock className="h-3 w-3 shrink-0 text-slate-500" />
                  ) : (
                    <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-amber-400" />
                  )}
                  <span
                    className={`font-extrabold tracking-wide ${
                      isCurrent ? tier.accentTextClass : isCleared ? 'text-emerald-300' : 'text-slate-300'
                    }`}
                  >
                    {tier.rankName}
                  </span>
                </div>

                <span className="font-[var(--font-mono)] text-[10.5px] font-bold whitespace-nowrap tabular-nums">
                  {tier.rangeLabel}
                </span>

                <div className="min-w-0 text-right">
                  <div
                    className={`truncate text-[10.5px] font-semibold ${
                      isCurrent ? 'text-sky-200' : isCleared ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    {tier.zoneName}
                  </div>
                  <div className="truncate text-[9.5px] font-medium text-slate-400">
                    {tier.challengeDepthLabel}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <p className="mt-2 text-[10.5px] font-semibold text-slate-400">
        Daily Pacing: Max <strong className="text-emerald-300">{DAILY_MAIN_MISSION_LIMIT} Main Missions/day</strong> (25 missions/Rank ≈ 3 days per Rank). World Quests &amp; exploration remain unlimited!
      </p>
    </div>
  );
};
