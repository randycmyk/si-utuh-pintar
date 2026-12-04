import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Flame, Map as MapIcon, Play, RotateCcw, Sparkles } from 'lucide-react';
import { drawKenzo, drawUntil } from '../canvas/renderers';
import { PersistedGameState, RANKS, UNTIL_META } from '../types/game';
import { getInputMode, getInputModeLabel } from '../utils/storage';

const SPLASH_DURATION_MS = 2800;
const SPLASH_FADE_MS = 420;

// Plays the 2.8s cinematic intro splash once on initial app launch;
// returning to lobby via "Save & Exit" opens directly into Stage 2.
let introSplashShownOnce = false;

interface SplashScreenProps {
  state: PersistedGameState;
  hasSavedData: boolean;
  onContinue: () => void;
  onRequestNewGame: () => void;
  onOpenEvolutions: () => void;
  onOpenWorldMap: () => void;
}

interface StarParticle {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
  isGold: boolean;
  driftY: number;
}

function createStarfield(count: number): StarParticle[] {
  const arr: StarParticle[] = [];
  for (let i = 0; i < count; i++) {
    const s1 = Math.abs(Math.sin(i * 127.1 + 311.7) * 43758.5453) % 1;
    const s2 = Math.abs(Math.sin(i * 269.5 + 183.3) * 43758.5453) % 1;
    const s3 = Math.abs(Math.sin(i * 419.2 + 73.1) * 43758.5453) % 1;
    arr.push({
      x: s1,
      y: s2,
      r: 0.9 + s3 * 2.1,
      phase: s1 * Math.PI * 2,
      speed: 1.4 + s2 * 2.4,
      isGold: i % 4 === 0,
      driftY: 0.012 + s3 * 0.025,
    });
  }
  return arr;
}

const SPLASH_STARS = createStarfield(56);

export const SplashScreen: React.FC<SplashScreenProps> = ({
  state,
  hasSavedData,
  onContinue,
  onRequestNewGame,
  onOpenEvolutions,
  onOpenWorldMap,
}) => {
  const [stage, setStage] = useState<'INTRO' | 'LOBBY'>(() =>
    introSplashShownOnce ? 'LOBBY' : 'INTRO',
  );
  const [introFading, setIntroFading] = useState(false);
  const [progressPct, setProgressPct] = useState(0);

  const skyCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const introCharCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lobbyCharCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fadingStartedRef = useRef(false);
  const fadeTimerRef = useRef<number | null>(null);

  const beginTransitionToLobby = useCallback(() => {
    if (fadingStartedRef.current) return;
    fadingStartedRef.current = true;
    introSplashShownOnce = true;
    setProgressPct(100);
    setIntroFading(true);
    fadeTimerRef.current = window.setTimeout(() => {
      setStage('LOBBY');
      setIntroFading(false);
    }, SPLASH_FADE_MS);
  }, []);

  useEffect(() => {
    return () => {
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
      }
    };
  }, []);

  // ==================== STAGE 1: 2.8s SPLASH PROGRESS & STARFIELD / CHARACTERS ====================
  useEffect(() => {
    if (stage !== 'INTRO') return;

    const startTime = performance.now();
    let animId = 0;

    const resizeSky = () => {
      const sky = skyCanvasRef.current;
      if (!sky) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      sky.width = Math.max(1, Math.floor(window.innerWidth * dpr));
      sky.height = Math.max(1, Math.floor(window.innerHeight * dpr));
    };
    resizeSky();
    window.addEventListener('resize', resizeSky);

    const onKeySkip = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
        e.preventDefault();
        beginTransitionToLobby();
      }
    };
    window.addEventListener('keydown', onKeySkip);

    const renderFrame = (now: number) => {
      const elapsed = now - startTime;
      const t = now * 0.001;

      // Update smooth 2.8s loading progress bar
      if (!fadingStartedRef.current) {
        const pct = Math.min(100, (elapsed / SPLASH_DURATION_MS) * 100);
        setProgressPct(pct);
        if (elapsed >= SPLASH_DURATION_MS) {
          beginTransitionToLobby();
        }
      }

      // 1. Twinkling twilight/night stars + rising floating light particles
      const sky = skyCanvasRef.current;
      if (sky) {
        const sCtx = sky.getContext('2d');
        if (sCtx) {
          const sw = sky.width;
          const sh = sky.height;
          sCtx.clearRect(0, 0, sw, sh);

          for (let i = 0; i < SPLASH_STARS.length; i++) {
            const p = SPLASH_STARS[i];
            const px = p.x * sw;
            const py = ((p.y - t * p.driftY) % 1 + 1) % 1 * sh;
            const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * p.speed + p.phase));

            if (p.isGold) {
              // Soft glowing golden/cyan floating light mote
              const glowR = p.r * 4.2;
              const grad = sCtx.createRadialGradient(px, py, 0, px, py, glowR);
              grad.addColorStop(0, `rgba(253, 224, 71, ${0.82 * twinkle})`);
              grad.addColorStop(0.5, `rgba(56, 189, 248, ${0.28 * twinkle})`);
              grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
              sCtx.fillStyle = grad;
              sCtx.beginPath();
              sCtx.arc(px, py, glowR, 0, Math.PI * 2);
              sCtx.fill();
            } else {
              sCtx.fillStyle = `rgba(226, 232, 240, ${0.78 * twinkle})`;
              sCtx.beginPath();
              sCtx.arc(px, py, p.r * 1.15, 0, Math.PI * 2);
              sCtx.fill();
            }
          }
        }
      }

      // 2. Center Character Stage: Waving Kenzo + Hovering Glowing Until
      const charCanvas = introCharCanvasRef.current;
      if (charCanvas) {
        const ctx = charCanvas.getContext('2d');
        if (ctx) {
          const cw = charCanvas.width;
          const ch = charCanvas.height;
          ctx.clearRect(0, 0, cw, ch);

          // Luminous sky-island pedestal beneath Kenzo & Until
          const islandGlow = ctx.createRadialGradient(cw / 2, 168, 12, cw / 2, 168, 175);
          islandGlow.addColorStop(0, 'rgba(56, 189, 248, 0.36)');
          islandGlow.addColorStop(0.6, 'rgba(250, 204, 21, 0.12)');
          islandGlow.addColorStop(1, 'rgba(15, 23, 42, 0)');
          ctx.fillStyle = islandGlow;
          ctx.beginPath();
          ctx.ellipse(cw / 2, 170, 176, 44, 0, 0, Math.PI * 2);
          ctx.fill();

          // Blocky grass & earth island platform
          ctx.fillStyle = '#22C55E';
          ctx.beginPath();
          ctx.roundRect(56, 158, 308, 22, 10);
          ctx.fill();
          ctx.fillStyle = '#4ADE80';
          ctx.beginPath();
          ctx.roundRect(66, 160, 288, 6, 4);
          ctx.fill();
          ctx.fillStyle = '#78350F';
          ctx.beginPath();
          ctx.roundRect(68, 175, 284, 18, 8);
          ctx.fill();

          // Radiant hovering light halo behind Until
          const untilFloatY = 122 + Math.sin(t * 3.2) * 8;
          const untilHalo = ctx.createRadialGradient(284, untilFloatY - 8, 8, 284, untilFloatY - 8, 62);
          untilHalo.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
          untilHalo.addColorStop(0.55, 'rgba(250, 204, 21, 0.24)');
          untilHalo.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = untilHalo;
          ctx.beginPath();
          ctx.arc(284, untilFloatY - 8, 62, 0, Math.PI * 2);
          ctx.fill();

          // Orbiting light sparkles around Until
          for (let i = 0; i < 5; i++) {
            const ang = t * 2.2 + (i * Math.PI * 2) / 5;
            const sx = 284 + Math.cos(ang) * 44;
            const sy = untilFloatY - 12 + Math.sin(ang) * 18;
            ctx.fillStyle = i % 2 === 0 ? '#FEF08A' : '#7DD3FC';
            ctx.beginPath();
            ctx.arc(sx, sy, 2.8, 0, Math.PI * 2);
            ctx.fill();
          }

          // Kenzo waving cheerfully (wearing active shop gear!)
          drawKenzo(ctx, 146, 126, 2.02, 0, 'down', state.equippedLoadout, null, null, t, true);
          // Until hovering smoothly up and down according to evolution stage
          drawUntil(ctx, 284, untilFloatY, 2.02, t, state.rankIndex, t * 3.8, 'down');
        }
      }

      animId = requestAnimationFrame(renderFrame);
    };

    animId = requestAnimationFrame(renderFrame);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resizeSky);
      window.removeEventListener('keydown', onKeySkip);
    };
  }, [stage, state.equippedLoadout, state.rankIndex, beginTransitionToLobby]);

  // ==================== STAGE 2: LOBBY LIVE CHARACTER PREVIEW ====================
  useEffect(() => {
    if (stage !== 'LOBBY') return;
    const canvas = lobbyCharCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const render = (ts: number) => {
      const t = ts * 0.001;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Soft twilight spotlight behind characters
      const glow = ctx.createRadialGradient(200, 108, 12, 200, 108, 160);
      glow.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
      glow.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Blocky Spawn Island pedestal
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.roundRect(44, 144, 312, 20, 9);
      ctx.fill();
      ctx.fillStyle = '#78350F';
      ctx.beginPath();
      ctx.roundRect(54, 160, 292, 15, 6);
      ctx.fill();

      // Subtle floating light cubes
      for (let i = 0; i < 6; i++) {
        const sx = 54 + i * 58;
        const sy = 22 + Math.sin(t * 2.1 + i) * 7;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(250, 204, 21, 0.65)' : 'rgba(56, 189, 248, 0.65)';
        ctx.fillRect(sx, sy, 5, 5);
      }

      drawKenzo(ctx, 138, 114, 1.84, t * 2.2, 'down', state.equippedLoadout, null, null, t, false);
      drawUntil(ctx, 268, 110, 1.86, t, state.rankIndex, t * 3.4, 'down');

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [stage, state.equippedLoadout, state.rankIndex]);

  const rankName = RANKS[Math.min(state.rankIndex, RANKS.length - 1)];
  const untilInfo = UNTIL_META[Math.min(state.rankIndex, UNTIL_META.length - 1)];
  const inputMode = getInputModeLabel(getInputMode(state.rankIndex, state.star));
  const dailyPct = Math.min(100, (state.dailyCount / 10) * 100);

  // ==================== RENDER STAGE 1: ANIMATED SPLASH SCREEN (100dvh, NO MENU BUTTONS) ====================
  if (stage === 'INTRO') {
    return (
      <div
        role="button"
        tabIndex={0}
        aria-label="Layar pembuka SI UTUH PINTAR. Ketuk layar untuk melewati ke lobi."
        onClick={beginTransitionToLobby}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            beginTransitionToLobby();
          }
        }}
        className={`relative flex h-[100dvh] w-full cursor-pointer flex-col items-center justify-between overflow-hidden bg-[linear-gradient(180deg,#050816_0%,#0f1c44_44%,#1e1b4b_76%,#3b1f4b_93%,#4c263f_100%)] px-6 py-8 select-none transition-opacity duration-[420ms] ease-out sm:py-10 ${
          introFading ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {/* Full-screen twinkling starfield & floating light particles */}
        <canvas
          ref={skyCanvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />

        {/* Soft sunset/twilight horizon aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 bottom-0 left-0 h-56 bg-[radial-gradient(ellipse_at_bottom,rgba(251,146,60,0.28)_0%,rgba(124,58,237,0.12)_50%,transparent_80%)]"
        />

        {/* Top: Main Title & Subtitle with smooth fade + scale bounce */}
        <div className="relative z-10 mt-2 flex flex-col items-center text-center sm:mt-4">
          <h1
            className="animate-splash-title font-[var(--font-display)] text-4xl font-bold tracking-tight text-white sm:text-6xl"
            style={{
              textShadow:
                '0 4px 0 #1d4ed8, 0 12px 32px rgba(2, 6, 23, 0.72), 0 0 28px rgba(56, 189, 248, 0.4)',
            }}
          >
            SI UTUH PINTAR
          </h1>
          <p className="animate-splash-sub mt-2 text-base font-semibold tracking-wide text-sky-200 sm:text-xl">
            Kenzo &amp; Until: English Adventure
          </p>
        </div>

        {/* Center: Animated Waving Kenzo & Hovering Glowing Until */}
        <div className="relative z-10 flex w-full max-w-[420px] flex-1 items-center justify-center">
          <canvas
            ref={introCharCanvasRef}
            width={420}
            height={224}
            className="mx-auto block h-auto max-h-[38dvh] w-full object-contain"
          />
        </div>

        {/* Bottom: Prominent Creator Credit + 2.8s Loading Progress Bar */}
        <div className="relative z-10 flex w-full max-w-xs flex-col items-center gap-3 text-center sm:max-w-sm">
          <p className="text-sm font-bold tracking-wide text-amber-300 drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)] sm:text-base">
            Created &amp; Idea by: Orang Barabai
          </p>

          <div className="w-full">
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900/80 ring-1 ring-white/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-300 transition-[width] duration-75 ease-linear"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] font-medium text-slate-300/80">
              Ketuk layar untuk melanjutkan
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ==================== RENDER STAGE 2: FIT-TO-SCREEN CHARACTER LOBBY (100dvh, NO MOBILE SCROLL) ====================
  return (
    <div className="animate-lobby-reveal relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[radial-gradient(ellipse_at_top,#1e3a8a_0%,#0f172a_56%,#020617_100%)] px-4 py-3 sm:px-6 sm:py-5 lg:justify-center lg:px-10">
      <div className="mx-auto flex h-full w-full max-w-md flex-col justify-between gap-2.5 lg:grid lg:h-auto lg:max-w-5xl lg:grid-cols-12 lg:items-center lg:gap-x-10 lg:gap-y-4">
        {/* TOP HEADER (Mobile: compact top bar; Desktop: top-left of 2-column grid) */}
        <header className="flex shrink-0 flex-col items-center text-center lg:col-span-6 lg:col-start-1 lg:row-start-1 lg:items-start lg:text-left">
          <h1
            className="font-[var(--font-display)] text-2xl leading-tight font-bold tracking-tight text-white sm:text-3xl lg:text-5xl"
            style={{ textShadow: '0 3px 0 #1d4ed8, 0 8px 20px rgba(0,0,0,0.45)' }}
          >
            SI UTUH PINTAR
          </h1>
          <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5 lg:justify-start">
            <span className="inline-flex items-center rounded-md border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-200 sm:text-xs">
              Created &amp; Idea by: Orang Barabai
            </span>
          </div>
        </header>

        {/* MIDDLE SECTION: Single Live Character Preview Card (Kenzo w/ Active Shop Gear + Until Evolution) */}
        <section
          aria-label="Pratinjau Karakter Kenzo dan Until"
          className="flex min-h-0 flex-1 flex-col justify-center lg:col-span-6 lg:col-start-1 lg:row-start-2 lg:flex-none"
        >
          <div className="flex max-h-full w-full flex-col overflow-hidden rounded-2xl border border-sky-300/25 bg-slate-900/75 p-2.5 shadow-2xl sm:p-4">
            <div className="flex min-h-0 flex-1 items-center justify-center">
              <canvas
                ref={lobbyCharCanvasRef}
                width={400}
                height={186}
                className="mx-auto block h-auto max-h-[25dvh] min-h-[118px] w-full object-contain lg:max-h-[215px]"
              />
            </div>

            {/* Compact Character Status Metadata */}
            <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2 border-t border-slate-800/85 px-1 pt-1.5 text-[11px] font-semibold text-slate-300 sm:text-xs">
              <span>
                Kenzo ·{' '}
                <strong className="text-white">
                  {rankName} ★{state.star}
                </strong>
              </span>
              <span className="text-sky-300">{untilInfo.ver}</span>
              <span className="font-[var(--font-mono)] font-bold text-amber-300 tabular-nums">
                {state.coins} LexBux
              </span>
            </div>
            <p className="mt-0.5 truncate px-1 text-center text-[10.5px] font-medium text-amber-200/90 sm:text-[11px]">
              Skill: {untilInfo.shortSkill}
            </p>

            {/* Quick Action Buttons: World Map & Until Evolutions */}
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onOpenWorldMap}
                className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-400/45 bg-emerald-500/15 px-2.5 py-2 text-xs font-bold whitespace-nowrap text-emerald-200 transition-colors hover:bg-emerald-500/25 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-emerald-400"
              >
                <MapIcon className="h-3.5 w-3.5 shrink-0" />
                <span>World Map ({state.unlockedRegions.length}/4)</span>
              </button>
              <button
                type="button"
                onClick={onOpenEvolutions}
                className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-sky-400/45 bg-sky-500/15 px-2.5 py-2 text-xs font-bold whitespace-nowrap text-sky-200 transition-colors hover:bg-sky-500/25 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-sky-400"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>Until Evolutions</span>
              </button>
            </div>
          </div>
        </section>

        {/* BOTTOM SECTION (Mobile: anchored in natural thumb zone, zero scroll; Desktop: right column) */}
        <section
          aria-label="Target Harian dan Tombol Mulai"
          className="flex shrink-0 flex-col gap-2.5 lg:col-span-6 lg:col-start-7 lg:row-start-1 lg:row-span-2 lg:gap-4"
        >
          {/* Compact Daily Target & Day Streak Card */}
          <div className="rounded-2xl border border-slate-700/75 bg-slate-900/90 px-3.5 py-2.5 shadow-xl sm:p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <h2 className="text-xs font-bold text-white sm:text-sm">Daily Target</h2>
                <span className="font-[var(--font-mono)] text-xs font-bold text-emerald-300 tabular-nums">
                  {state.dailyCount}/10
                </span>
              </div>
              <div className="flex items-center gap-1 text-xs font-bold text-amber-300 sm:text-sm">
                <Flame className="h-3.5 w-3.5 text-orange-400 sm:h-4 sm:w-4" />
                <span className="font-[var(--font-mono)] tabular-nums">{state.streak}</span>
                <span className="text-[11px] font-semibold text-slate-300 sm:text-xs">
                  Day Streak
                </span>
              </div>
            </div>

            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800 sm:mt-2.5 sm:h-2.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-[width] duration-300"
                style={{ width: `${dailyPct}%` }}
              />
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] text-slate-300 sm:text-xs">
              <span>
                Mode: <strong className="text-slate-100">{inputMode}</strong>
              </span>
              <span className="font-medium text-emerald-300/90">10/10 Misi = +100 LexBux</span>
            </div>
          </div>

          {/* Primary Green CTA + Compact Secondary New Game Button */}
          {hasSavedData ? (
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onContinue}
                className="flex min-h-[54px] w-full cursor-pointer flex-col items-center justify-center rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 px-5 py-2.5 text-slate-950 shadow-[0_4px_0_#047857,0_10px_24px_rgba(16,185,129,0.35)] transition-transform duration-150 hover:brightness-105 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 sm:py-3.5"
              >
                <span className="flex items-center gap-2 font-[var(--font-display)] text-base font-bold tracking-wide sm:text-lg">
                  <Play className="h-4 w-4 fill-slate-950 sm:h-5 sm:w-5" />
                  <span>CONTINUE ADVENTURE</span>
                </span>
                <span className="mt-0.5 flex flex-wrap items-center justify-center gap-x-1.5 text-[10.5px] font-extrabold text-emerald-950/90 sm:text-[11px]">
                  <span>
                    {rankName} ★{state.star}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-[var(--font-mono)] tabular-nums">
                    {state.coins} LexBux
                  </span>
                  {(state.missionInProgress || state.activeLessonIdx > 0) && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Lesson {state.activeLessonIdx + 1}/10</span>
                    </>
                  )}
                </span>
              </button>

              <button
                type="button"
                onClick={onRequestNewGame}
                className="mx-auto inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/80 px-4 py-1.5 text-xs font-bold text-slate-300 transition-colors hover:border-rose-400/70 hover:bg-rose-950/35 hover:text-rose-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400 sm:min-h-[42px]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>New Game</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onContinue}
              className="flex min-h-[54px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 px-6 py-3.5 font-[var(--font-display)] text-base font-bold tracking-wide text-slate-950 shadow-[0_4px_0_#047857,0_10px_24px_rgba(16,185,129,0.35)] transition-transform duration-150 hover:brightness-105 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 sm:text-lg"
            >
              <Play className="h-5 w-5 fill-slate-950" />
              <span>START ADVENTURE</span>
            </button>
          )}
        </section>
      </div>
    </div>
  );
};
