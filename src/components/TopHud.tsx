import React from 'react';
import { Coins, LogOut, Pause, Shield, ShoppingBag, Sparkles, Target, Zap } from 'lucide-react';
import { PersistedGameState, RANKS, UNTIL_META } from '../types/game';
import { computeActiveBuffs } from '../utils/buffs';
import { getInputMode, getInputModeLabel } from '../utils/storage';

interface TopHudProps {
  state: PersistedGameState;
  minimapRef: React.RefObject<HTMLCanvasElement | null>;
  onOpenShop: () => void;
  onOpenSaveExit: () => void;
  onOpenPause: () => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  state,
  minimapRef,
  onOpenShop,
  onOpenSaveExit,
  onOpenPause,
}) => {
  const rankName = RANKS[Math.min(state.rankIndex, RANKS.length - 1)];
  const untilInfo = UNTIL_META[Math.min(state.rankIndex, UNTIL_META.length - 1)];
  const inputModeLabel = getInputModeLabel(getInputMode(state.rankIndex, state.star));
  const buffs = computeActiveBuffs(state.equippedLoadout, state.rankIndex);

  const trackerDesc = !state.bridgeRepaired
    ? 'Go East to Officer Bob at the Broken Signal Bridge!'
    : state.dailyCount < 10
      ? `Bridge Fixed! Talk to Officer Bob for Mission #${state.dailyCount + 1}/10!`
      : 'Daily Target 10/10 Complete! Explore Spawn Island or visit the Shop!';

  return (
    <>
      {/* Top Bar HUD */}
      <header className="pointer-events-none absolute top-0 right-0 left-0 z-20 bg-gradient-to-b from-slate-950/92 via-slate-950/65 to-transparent px-3 pt-2.5 pb-4 sm:px-5">
        <div className="pointer-events-auto mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
          {/* Status Metrics */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-slate-700/70 bg-slate-900/90 px-3 py-1.5 text-xs font-bold shadow-lg backdrop-blur-sm">
            <span className="whitespace-nowrap text-sky-200">
              {rankName} ★{state.star}
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="font-[var(--font-mono)] whitespace-nowrap text-slate-200 tabular-nums">
              Misi {state.missionsInStar}/100
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="inline-flex items-center gap-1 font-[var(--font-mono)] whitespace-nowrap text-emerald-300 tabular-nums">
              <Target className="h-3.5 w-3.5" />
              {state.dailyCount}/10
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="inline-flex items-center gap-1 font-[var(--font-mono)] whitespace-nowrap text-amber-300 tabular-nums">
              <Coins className="h-3.5 w-3.5" />
              {state.coins} LexBux
            </span>
          </div>

          {/* Primary HUD Action Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenShop}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-extrabold whitespace-nowrap text-slate-950 shadow-[0_2px_0_#92400e] transition-transform hover:bg-amber-400 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-amber-300"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Shop</span>
            </button>
            <button
              type="button"
              onClick={onOpenSaveExit}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-orange-600 px-3 py-2 text-xs font-extrabold whitespace-nowrap text-white shadow-[0_2px_0_#9a3412] transition-transform hover:bg-orange-500 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-orange-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Save &amp; Exit</span>
            </button>
            <button
              type="button"
              onClick={onOpenPause}
              aria-label="Pause Game"
              className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-slate-600 bg-slate-800 px-3 py-2 text-xs font-extrabold whitespace-nowrap text-white shadow-[0_2px_0_#0f172a] transition-transform hover:bg-slate-700 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-sky-300"
            >
              <Pause className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Active Mission & Until Passive Skill Tracker (Top Left) */}
      <aside className="pointer-events-none absolute top-[72px] left-3 z-15 max-w-[calc(100%-130px)] rounded-xl border border-slate-700/75 bg-slate-900/88 px-3.5 py-2.5 shadow-lg backdrop-blur-sm sm:top-16 sm:left-5 sm:max-w-sm">
        <div className="text-[10px] font-extrabold tracking-wider text-amber-400 uppercase">
          Active Mission
        </div>
        <p className="mt-0.5 text-xs leading-snug font-bold text-slate-50">{trackerDesc}</p>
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

        {/* Active Shop Gear Buff Summary */}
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
      </aside>

      {/* Minimap (Top Right) */}
      <div className="pointer-events-none absolute top-[72px] right-3 z-15 overflow-hidden rounded-xl border border-slate-600/80 bg-slate-900/90 shadow-lg sm:top-16 sm:right-5">
        <canvas ref={minimapRef} width={96} height={96} className="block h-24 w-24" />
        <div className="bg-slate-950/85 py-0.5 text-center text-[9px] font-extrabold tracking-wider text-slate-200">
          SPAWN ISLAND
        </div>
      </div>
    </>
  );
};
