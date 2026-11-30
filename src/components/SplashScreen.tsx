import React, { useEffect, useRef } from 'react';
import { Flame, Play, Sparkles } from 'lucide-react';
import { drawKenzo, drawUntil } from '../canvas/renderers';
import { PersistedGameState, RANKS, UNTIL_META } from '../types/game';
import { getInputMode, getInputModeLabel } from '../utils/storage';

interface SplashScreenProps {
  state: PersistedGameState;
  onStart: () => void;
  onOpenEvolutions: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  state,
  onStart,
  onOpenEvolutions,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const render = (ts: number) => {
      const t = ts * 0.001;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Blocky Spawn Island pedestal
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.roundRect(36, 148, 328, 24, 10);
      ctx.fill();
      ctx.fillStyle = '#78350F';
      ctx.beginPath();
      ctx.roundRect(46, 166, 308, 18, 6);
      ctx.fill();

      // Gentle floating blocks
      for (let i = 0; i < 6; i++) {
        const sx = 46 + i * 62;
        const sy = 28 + Math.sin(t * 2 + i) * 9;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(250, 204, 21, 0.72)' : 'rgba(56, 189, 248, 0.72)';
        ctx.fillRect(sx, sy, 6, 6);
      }

      drawKenzo(ctx, 134, 118, 1.9, t * 2.5, 0.3, state.equippedLoadout);
      drawUntil(ctx, 270, 114, 1.92, t, state.rankIndex, t * 3.5);

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [state.equippedLoadout, state.rankIndex]);

  const rankName = RANKS[Math.min(state.rankIndex, RANKS.length - 1)];
  const untilInfo = UNTIL_META[Math.min(state.rankIndex, UNTIL_META.length - 1)];
  const inputMode = getInputModeLabel(getInputMode(state.rankIndex, state.star));
  const dailyPct = Math.min(100, (state.dailyCount / 10) * 100);

  return (
    <div className="relative flex h-[100dvh] w-full flex-col items-center justify-center overflow-y-auto bg-[radial-gradient(ellipse_at_top,#1e3a8a_0%,#0f172a_58%,#020617_100%)] px-4 py-6 sm:px-8">
      <div className="mx-auto grid w-full max-w-4xl grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-10">
        {/* Left: Character Stage */}
        <div className="flex flex-col items-center text-center lg:col-span-6 lg:items-start lg:text-left">
          <p className="text-xs font-bold tracking-wider text-amber-300 uppercase">
            Open-World English Adventure
          </p>
          <h1
            className="mt-1 font-[var(--font-display)] text-4xl font-bold tracking-tight text-white sm:text-5xl"
            style={{ textShadow: '0 4px 0 #1d4ed8, 0 10px 24px rgba(0,0,0,0.45)' }}
          >
            SI UTUH PINTAR
          </h1>
          <p className="mt-1.5 text-base font-semibold text-sky-200 sm:text-lg">
            Kenzo &amp; Until: English Adventure
          </p>

          <div className="relative mt-5 w-full max-w-[400px] overflow-hidden rounded-2xl border border-sky-300/25 bg-slate-950/55 p-3 shadow-2xl">
            <canvas
              ref={canvasRef}
              width={400}
              height={204}
              className="mx-auto block h-auto w-full"
            />
            <div className="mt-1 flex items-center justify-between border-t border-slate-800/80 px-3 pt-2 text-xs font-semibold text-slate-300">
              <span>Kenzo · Hero</span>
              <span className="text-sky-300">
                {untilInfo.ver} · {rankName}
              </span>
            </div>
            <div className="px-3 pt-1 text-center text-[11px] font-semibold text-amber-300">
              Passive: {untilInfo.shortSkill}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-300 lg:justify-start">
            <span className="font-semibold text-amber-200">Created &amp; Idea by: Orang Barabai</span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <button
              type="button"
              onClick={onOpenEvolutions}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 font-bold text-sky-200 transition-colors hover:bg-sky-500/25 focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>View Until Evolutions</span>
            </button>
          </div>
        </div>

        {/* Right: Daily Mission Card & Start CTA */}
        <div className="flex flex-col gap-4 lg:col-span-6">
          <div className="rounded-2xl border border-slate-700/70 bg-slate-900/90 p-5 shadow-xl">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-white">Daily Target</h2>
                <p className="mt-0.5 font-[var(--font-mono)] text-xs font-semibold text-emerald-300 tabular-nums">
                  {state.dailyCount}/10 Missions Today
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-sm font-bold text-amber-300">
                <Flame className="h-4 w-4 text-orange-400" />
                <span className="font-[var(--font-mono)] tabular-nums">{state.streak}</span>
                <span className="text-xs font-semibold text-slate-300">Day Streak</span>
              </div>
            </div>

            <div className="mt-3.5 h-3 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-[width] duration-300"
                style={{ width: `${dailyPct}%` }}
              />
            </div>

            <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300">
              <span className="font-semibold text-white">
                {rankName} ★{state.star}
              </span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span>Mode: {inputMode}</span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span className="font-[var(--font-mono)] font-bold text-amber-300 tabular-nums">
                {state.coins} LexBux
              </span>
            </div>

            <div className="mt-4 border-t border-slate-800 pt-3 text-xs leading-relaxed text-slate-300">
              <p>Complete 10 missions daily to earn +100 Bonus LexBux and grow your streak.</p>
              <p className="mt-1 font-semibold text-rose-300">
                Warning: Missing 1 day without completing 10 missions resets your Daily Streak to 0.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onStart}
            className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 px-6 py-4 font-[var(--font-display)] text-lg font-bold tracking-wide text-slate-950 shadow-[0_5px_0_#047857,0_12px_28px_rgba(16,185,129,0.35)] transition-transform duration-150 hover:brightness-105 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
          >
            <Play className="h-5 w-5 fill-slate-950" />
            <span>START ADVENTURE</span>
          </button>

          <p className="text-center text-xs text-slate-400">
            Move with On-Screen Joystick or Arrow / WASD keys · Press Space to interact
          </p>
        </div>
      </div>
    </div>
  );
};
