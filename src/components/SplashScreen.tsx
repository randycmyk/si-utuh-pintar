import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Flame,
  KeyRound,
  Map as MapIcon,
  Palette,
  Play,
  RefreshCw,
  RotateCcw,
  Scissors,
  Server,
  Shirt,
  ShoppingBag,
  Smile,
  Sparkles,
  User,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { drawKenzo, drawUntil } from '../canvas/renderers';
import {
  STARTER_BODY_OPTIONS,
  STARTER_FACE_OPTIONS,
  STARTER_HAIR_COLORS,
  STARTER_HAIR_OPTIONS,
  STARTER_OUTFIT_COMBOS,
  sanitizeStarterFields,
} from '../data/starterAvatar';
import {
  getActiveRoomDisplayLabel,
  normalizePrivateRoomCode,
  subscribeSupabaseHealth,
  type SupabaseConnectionStatus,
} from '../lib/supabaseClient';
import {
  EquippedLoadout,
  MultiplayerConfig,
  MultiplayerServerId,
  PersistedGameState,
  PlayMode,
  RANKS,
  UNTIL_META,
} from '../types/game';
import {
  DEFAULT_PLAYER_DISPLAY_NAME,
  getInputMode,
  getInputModeLabel,
  getLocalPlayer,
} from '../utils/storage';
import { LobbyAvatar3D } from './LobbyAvatar3D';
import { PWAInstallButton } from './PWAInstallButton';

const SPLASH_DURATION_MS = 2800;
const SPLASH_FADE_MS = 420;

// Plays the 2.8s cinematic intro splash once on initial app launch;
// returning to lobby via "Save & Exit" opens directly into Stage 2.
let introSplashShownOnce = false;

type StarterTabId = 'body' | 'hair' | 'outfit' | 'face';

interface SplashScreenProps {
  state: PersistedGameState;
  hasSavedData: boolean;
  onContinue: (committedName?: string) => void;
  onRequestNewGame: () => void;
  onOpenEvolutions: () => void;
  onOpenWorldMap: () => void;
  onOpenShop: () => void;
  onChangeDisplayName: (name: string, silent?: boolean) => void;
  onUpdateMultiplayer: (patch: Partial<MultiplayerConfig>) => void;
  onUpdateAvatarAppearance: (patch: Partial<EquippedLoadout>) => void;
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
  onOpenShop,
  onChangeDisplayName,
  onUpdateMultiplayer,
  onUpdateAvatarAppearance,
}) => {
  const [stage, setStage] = useState<'INTRO' | 'LOBBY'>(() =>
    introSplashShownOnce ? 'LOBBY' : 'INTRO',
  );
  const [introFading, setIntroFading] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [starterTab, setStarterTab] = useState<StarterTabId>('body');

  const localPlayer = getLocalPlayer(state);
  const starterFields = sanitizeStarterFields(localPlayer.avatarAppearance);
  const [nameDraft, setNameDraft] = useState<string>(localPlayer.displayName);
  const [supabaseStatus, setSupabaseStatus] = useState<SupabaseConnectionStatus>('idle');
  const [supabaseErrorDetail, setSupabaseErrorDetail] = useState<string | null>(null);
  const [reconnectNonce, setReconnectNonce] = useState(0);

  useEffect(() => {
    setNameDraft(localPlayer.displayName);
  }, [localPlayer.displayName]);

  // Verify live Supabase Realtime connection whenever Multiplayer mode is active in the Lobby
  useEffect(() => {
    if (stage !== 'LOBBY' || state.multiplayer.mode !== 'multiplayer') {
      setSupabaseStatus('idle');
      setSupabaseErrorDetail(null);
      return;
    }

    const unsubscribe = subscribeSupabaseHealth((status, detail) => {
      setSupabaseStatus(status);
      setSupabaseErrorDetail(detail ?? null);
    });

    return unsubscribe;
  }, [stage, state.multiplayer.mode, reconnectNonce]);

  const skyCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const introCharCanvasRef = useRef<HTMLCanvasElement | null>(null);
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

  const rankName = RANKS[Math.min(state.rankIndex, RANKS.length - 1)];
  const untilInfo = UNTIL_META[Math.min(state.rankIndex, UNTIL_META.length - 1)];
  const inputMode = getInputModeLabel(getInputMode(state.rankIndex, state.star));
  const dailyPct = Math.min(100, (state.dailyCount / 10) * 100);
  const isMultiplayer = state.multiplayer.mode === 'multiplayer';
  const activeRoomLabel = getActiveRoomDisplayLabel(state.multiplayer);
  const hasPrivateRoomCode = normalizePrivateRoomCode(state.multiplayer.privateRoomCode).length > 0;

  const handleNameInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.slice(0, 20);
    setNameDraft(raw);
    const trimmed = raw.trim();
    if (trimmed.length > 0) {
      onChangeDisplayName(trimmed, true);
    }
  };

  const handleNameInputBlur = () => {
    const trimmed = nameDraft.trim().slice(0, 20);
    if (!trimmed) {
      setNameDraft(DEFAULT_PLAYER_DISPLAY_NAME);
      onChangeDisplayName(DEFAULT_PLAYER_DISPLAY_NAME, true);
    } else if (trimmed !== nameDraft) {
      setNameDraft(trimmed);
      onChangeDisplayName(trimmed, true);
    }
  };

  const handleSelectMode = (mode: PlayMode) => {
    if (state.multiplayer.mode === mode) return;
    onUpdateMultiplayer({ mode });
  };

  const handleSelectServer = (serverId: MultiplayerServerId) => {
    onUpdateMultiplayer({ serverId, privateRoomCode: '' });
  };

  const handlePrivateRoomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const normalized = normalizePrivateRoomCode(e.target.value);
    onUpdateMultiplayer({ privateRoomCode: normalized });
  };

  const handlePlayClick = () => {
    const finalName = nameDraft.trim().slice(0, 20) || DEFAULT_PLAYER_DISPLAY_NAME;
    setNameDraft(finalName);
    onChangeDisplayName(finalName, true);
    onContinue(finalName);
  };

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
            3D Open-World English Adventure with Until
          </p>
        </div>

        {/* Center: Animated Waving Hero & Hovering Glowing Until */}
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
              Tap screen to continue
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ==================== RENDER STAGE 2: MAIN LOBBY (IDENTITY, STARTER AVATAR, MODE/SERVER & 3D PREVIEW) ====================
  return (
    <div className="animate-lobby-reveal relative flex h-[100dvh] w-full flex-col overflow-y-auto bg-[radial-gradient(ellipse_at_top,#1e3a8a_0%,#0f172a_56%,#020617_100%)] px-4 py-3 sm:px-6 sm:py-4 lg:justify-center lg:px-10">
      <div className="mx-auto flex w-full max-w-md flex-col gap-3 pb-4 lg:grid lg:h-auto lg:max-w-5xl lg:grid-cols-12 lg:items-start lg:gap-x-8 lg:gap-y-3 lg:pb-0">
        {/* TOP HEADER (Mobile: compact top bar; Desktop: top-left of 2-column grid) */}
        <header className="order-1 flex shrink-0 flex-col items-center text-center lg:order-none lg:col-span-6 lg:col-start-1 lg:row-start-1 lg:items-start lg:text-left">
          <h1
            className="font-[var(--font-display)] text-2xl leading-tight font-bold tracking-tight text-white sm:text-3xl lg:text-4xl"
            style={{ textShadow: '0 3px 0 #1d4ed8, 0 8px 20px rgba(0,0,0,0.45)' }}
          >
            SI UTUH PINTAR
          </h1>
          <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5 lg:justify-start">
            <span className="inline-flex items-center rounded-md border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-200 sm:text-xs">
              Created &amp; Idea by: Orang Barabai
            </span>
            <PWAInstallButton />
          </div>
        </header>

        {/* LEFT (DESKTOP) / BEFORE PLAY (MOBILE): Live 3D Character Preview + Free Starter Pack Customizer */}
        <section
          aria-label={`Pratinjau Karakter 3D dan Kustomisasi Awal ${localPlayer.displayName}`}
          className="order-2 flex shrink-0 flex-col justify-center lg:order-none lg:col-span-6 lg:col-start-1 lg:row-start-2"
        >
          <div className="flex w-full flex-col overflow-hidden rounded-2xl border border-sky-300/25 bg-slate-900/80 p-2.5 shadow-2xl sm:p-3.5">
            {/* Live Interactive 3D Character Preview */}
            <div className="relative flex items-center justify-center overflow-hidden rounded-xl bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.16)_0%,rgba(15,23,42,0.58)_72%)]">
              <LobbyAvatar3D
                loadout={localPlayer.avatarAppearance}
                rankIndex={state.rankIndex}
                displayName={nameDraft.trim() || localPlayer.displayName}
                showUntil
                hideHint
                className="h-[22dvh] min-h-[150px] max-h-[196px] w-full lg:h-[208px] lg:max-h-[208px]"
              />
              <span className="pointer-events-none absolute top-2 left-2.5 rounded-md bg-slate-950/70 px-2 py-0.5 text-[10px] font-bold text-sky-200">
                {nameDraft.trim() || localPlayer.displayName} · {rankName} ★{state.star}
              </span>
              <span className="pointer-events-none absolute right-2 bottom-1 text-[10px] font-semibold text-sky-200/75">
                Drag 360°
              </span>
            </div>

            {/* Free Starter Pack Character Customizer */}
            <div className="mt-2.5 rounded-xl border border-slate-700/80 bg-slate-950/75 p-2.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Palette className="h-3.5 w-3.5 text-sky-300" />
                  <h2 className="text-[11.5px] font-bold tracking-wide text-white">
                    Starter Character Style
                  </h2>
                </div>
                <span className="rounded bg-emerald-500/18 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-300">
                  Free Starter Pack
                </span>
              </div>

              {/* 4 Compact Category Tabs */}
              <div className="grid grid-cols-4 gap-1" role="tablist" aria-label="Starter Character Categories">
                {(
                  [
                    { id: 'body', label: 'Body', icon: User },
                    { id: 'hair', label: 'Hair', icon: Scissors },
                    { id: 'outfit', label: 'Outfit', icon: Shirt },
                    { id: 'face', label: 'Face', icon: Smile },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = starterTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setStarterTab(tab.id)}
                      className={`flex min-h-[32px] cursor-pointer items-center justify-center gap-1 rounded-lg border px-1.5 py-1 text-[11px] font-bold transition-colors ${
                        active
                          ? 'border-sky-400 bg-sky-500/25 text-white'
                          : 'border-slate-700/70 bg-slate-900/75 text-slate-300 hover:border-slate-500 hover:text-white'
                      }`}
                    >
                      <Icon className="h-3 w-3 shrink-0" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Tab Content: Body Shape & Gender */}
              {starterTab === 'body' && (
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {STARTER_BODY_OPTIONS.map((opt) => {
                    const isSelected =
                      (localPlayer.avatarAppearance.body === 'body_standard' ||
                        !localPlayer.avatarAppearance.body) &&
                      starterFields.starterBody === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onUpdateAvatarAppearance({
                            body: 'body_standard',
                            starterBody: opt.id,
                          })
                        }
                        aria-pressed={isSelected}
                        className={`flex cursor-pointer flex-col items-start rounded-lg border px-2.5 py-1.5 text-left transition-all active:scale-[0.98] ${
                          isSelected
                            ? 'border-emerald-400 bg-emerald-500/20 text-white'
                            : 'border-slate-700/80 bg-slate-900/80 text-slate-300 hover:border-slate-500 hover:text-white'
                        }`}
                      >
                        <span className="flex w-full items-center justify-between gap-1 text-[11px] font-bold leading-tight">
                          <span className="truncate">{opt.label}</span>
                          {isSelected && <Check className="h-3 w-3 shrink-0 text-emerald-300" />}
                        </span>
                        <span className="mt-0.5 text-[10px] text-slate-400">{opt.desc}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Tab Content: Hair Style + Hair Color */}
              {starterTab === 'hair' && (
                <div className="mt-2 space-y-2">
                  <div className="grid grid-cols-2 gap-1.5">
                    {STARTER_HAIR_OPTIONS.map((opt) => {
                      const isSelected =
                        localPlayer.avatarAppearance.hair === null &&
                        starterFields.starterHair === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            onUpdateAvatarAppearance({
                              hair: null,
                              starterHair: opt.id,
                            })
                          }
                          aria-pressed={isSelected}
                          className={`flex min-h-[32px] cursor-pointer items-center justify-between gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-all active:scale-[0.98] ${
                            isSelected
                              ? 'border-emerald-400 bg-emerald-500/20 text-white'
                              : 'border-slate-700/80 bg-slate-900/80 text-slate-300 hover:border-slate-500 hover:text-white'
                          }`}
                        >
                          <span className="truncate">{opt.label}</span>
                          {isSelected && <Check className="h-3 w-3 shrink-0 text-emerald-300" />}
                        </button>
                      );
                    })}
                  </div>

                  {/* Hair Color Swatches */}
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1.5">
                    <span className="text-[10.5px] font-semibold text-slate-300">Hair Color</span>
                    <div className="flex items-center gap-1.5">
                      {STARTER_HAIR_COLORS.map((c) => {
                        const isSelected =
                          localPlayer.avatarAppearance.hair === null &&
                          starterFields.starterHairColor.toUpperCase() === c.hex.toUpperCase();
                        return (
                          <button
                            key={c.hex}
                            type="button"
                            title={c.label}
                            aria-label={`Warna rambut ${c.label}`}
                            aria-pressed={isSelected}
                            onClick={() =>
                              onUpdateAvatarAppearance({
                                hair: null,
                                starterHairColor: c.hex,
                              })
                            }
                            className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-2 transition-transform active:scale-90 ${
                              isSelected
                                ? 'scale-110 border-white ring-2 ring-sky-400'
                                : 'border-slate-600 hover:scale-105'
                            }`}
                            style={{ backgroundColor: c.hex }}
                          >
                            {isSelected && <Check className="h-3 w-3 text-white drop-shadow" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Tab Content: Shirt & Pants Color Combos (6 Free Combos) */}
              {starterTab === 'outfit' && (
                <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {STARTER_OUTFIT_COMBOS.map((combo) => {
                    const isSelected =
                      (localPlayer.avatarAppearance.outfit === 'outfit_classic' ||
                        !localPlayer.avatarAppearance.outfit) &&
                      (localPlayer.avatarAppearance.pants === 'pants_navy' ||
                        !localPlayer.avatarAppearance.pants) &&
                      starterFields.starterOutfitCombo === combo.id;
                    return (
                      <button
                        key={combo.id}
                        type="button"
                        onClick={() =>
                          onUpdateAvatarAppearance({
                            outfit: 'outfit_classic',
                            pants: 'pants_navy',
                            starterOutfitCombo: combo.id,
                          })
                        }
                        aria-pressed={isSelected}
                        className={`flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border px-2 py-1 text-left transition-all active:scale-[0.98] ${
                          isSelected
                            ? 'border-emerald-400 bg-emerald-500/20 text-white'
                            : 'border-slate-700/80 bg-slate-900/80 text-slate-300 hover:border-slate-500 hover:text-white'
                        }`}
                      >
                        <span className="flex h-5 w-5 shrink-0 flex-col overflow-hidden rounded border border-white/25">
                          <span className="h-1/2 w-full" style={{ backgroundColor: combo.shirtHex }} />
                          <span className="h-1/2 w-full" style={{ backgroundColor: combo.pantsHex }} />
                        </span>
                        <span className="truncate text-[10.5px] font-bold leading-tight">
                          {combo.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Tab Content: 4 Basic Face Expressions */}
              {starterTab === 'face' && (
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {STARTER_FACE_OPTIONS.map((opt) => {
                    const isSelected =
                      localPlayer.avatarAppearance.face === null &&
                      starterFields.starterFace === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onUpdateAvatarAppearance({
                            face: null,
                            starterFace: opt.id,
                          })
                        }
                        aria-pressed={isSelected}
                        className={`flex min-h-[36px] cursor-pointer items-center justify-between gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-all active:scale-[0.98] ${
                          isSelected
                            ? 'border-emerald-400 bg-emerald-500/20 text-white'
                            : 'border-slate-700/80 bg-slate-900/80 text-slate-300 hover:border-slate-500 hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-1.5">
                          <span className="text-sm leading-none" aria-hidden="true">
                            {opt.emoji}
                          </span>
                          <span>{opt.label}</span>
                        </span>
                        {isSelected && <Check className="h-3 w-3 shrink-0 text-emerald-300" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Compact Character Status Metadata */}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 border-t border-slate-800/85 px-1 pt-1.5 text-[11px] font-semibold text-slate-300">
              <span className="font-[var(--font-mono)] text-sky-300 tabular-nums">
                Missions {state.completedMainMissions}/100
              </span>
              <span className="truncate text-[10.5px] font-medium text-amber-200/90">
                {untilInfo.shortSkill}
              </span>
              <span className="font-[var(--font-mono)] font-bold text-amber-300 tabular-nums">
                {state.coins.toLocaleString('en-US')} LexBux
              </span>
            </div>

            {/* Quick Action Buttons: World Map, LexBux Shop & Until Evolutions */}
            <div className="mt-2 grid grid-cols-3 gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={onOpenWorldMap}
                className="inline-flex min-h-[36px] cursor-pointer items-center justify-center gap-1 rounded-xl border border-emerald-400/45 bg-emerald-500/15 px-2 py-1.5 text-[11px] font-bold whitespace-nowrap text-emerald-200 transition-colors hover:bg-emerald-500/25 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-emerald-400 sm:text-xs"
              >
                <MapIcon className="h-3.5 w-3.5 shrink-0" />
                <span>Map ({state.unlockedRegions.length}/4)</span>
              </button>
              <button
                type="button"
                onClick={onOpenShop}
                className="inline-flex min-h-[36px] cursor-pointer items-center justify-center gap-1 rounded-xl border border-amber-400/50 bg-amber-500/18 px-2 py-1.5 text-[11px] font-bold whitespace-nowrap text-amber-200 transition-colors hover:bg-amber-500/28 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-amber-400 sm:text-xs"
              >
                <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
                <span>LexBux Shop</span>
              </button>
              <button
                type="button"
                onClick={onOpenEvolutions}
                className="inline-flex min-h-[36px] cursor-pointer items-center justify-center gap-1 rounded-xl border border-sky-400/45 bg-sky-500/15 px-2 py-1.5 text-[11px] font-bold whitespace-nowrap text-sky-200 transition-colors hover:bg-sky-500/25 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-sky-400 sm:text-xs"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>Until</span>
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT (DESKTOP) / BELOW CUSTOMIZER (MOBILE): Player Identity, Play Mode / Server Selector, Daily Target & Start CTA */}
        <section
          aria-label="Identitas Pemain, Pilihan Server, dan Tombol Mulai"
          className="order-3 flex shrink-0 flex-col gap-2.5 lg:order-none lg:col-span-6 lg:col-start-7 lg:row-start-1 lg:row-span-2 lg:gap-3"
        >
          {/* Player Identity & Solo / Multiplayer Server Selector Card */}
          <div className="rounded-2xl border border-sky-400/25 bg-slate-900/90 p-3.5 shadow-xl sm:p-4">
            {/* Player Name Input + Permanent Unique Player ID */}
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="lobby-player-name"
                  className="text-xs font-bold tracking-wide text-white"
                >
                  Player Name
                </label>
                <span
                  title="Unique player ID saved permanently on this device"
                  className="font-[var(--font-mono)] text-[10.5px] font-semibold text-slate-400"
                >
                  ID: {state.localPlayerId}
                </span>
              </div>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-sky-300" />
                <input
                  id="lobby-player-name"
                  type="text"
                  value={nameDraft}
                  onChange={handleNameInputChange}
                  onBlur={handleNameInputBlur}
                  maxLength={20}
                  placeholder="Enter Player Name (e.g., Alex)"
                  autoComplete="nickname"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/85 py-2 pr-3 pl-9 text-sm font-bold text-white placeholder-slate-500 transition-colors focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
                />
              </div>
            </div>

            {/* Play Mode Buttons: Solo vs Multiplayer Server / Private Room */}
            <div className="mt-3">
              <p className="mb-1.5 text-xs font-bold tracking-wide text-slate-300">Play Mode</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => handleSelectMode('solo')}
                  aria-pressed={!isMultiplayer}
                  className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-bold transition-all active:scale-[0.98] ${
                    !isMultiplayer
                      ? 'border-emerald-400/80 bg-emerald-500/20 text-emerald-100 shadow-[0_0_0_1px_rgba(52,211,153,0.35)]'
                      : 'border-slate-700/80 bg-slate-950/60 text-slate-300 hover:border-slate-500 hover:text-white'
                  }`}
                >
                  <User className="h-4 w-4 shrink-0" />
                  <span className="leading-tight">Play Solo</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectMode('multiplayer')}
                  aria-pressed={isMultiplayer}
                  className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-bold transition-all active:scale-[0.98] ${
                    isMultiplayer
                      ? 'border-sky-400/85 bg-sky-500/22 text-sky-100 shadow-[0_0_0_1px_rgba(56,189,248,0.4)]'
                      : 'border-slate-700/80 bg-slate-950/60 text-slate-300 hover:border-slate-500 hover:text-white'
                  }`}
                >
                  <Users className="h-4 w-4 shrink-0" />
                  <span className="flex flex-col leading-tight">
                    <span>Multiplayer</span>
                    <span className="text-[10px] font-semibold opacity-80">
                      Server 1 / Server 2 / Private Room
                    </span>
                  </span>
                </button>
              </div>
            </div>

            {/* Multiplayer Server Selector, Private Room Code & Live Supabase Connection Status */}
            {isMultiplayer && (
              <div className="mt-3 space-y-2.5 rounded-xl border border-sky-400/30 bg-slate-950/75 p-3">
                {/* Supabase Connection Status Indicator */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold">
                    {supabaseStatus === 'connected' ? (
                      <>
                        <span className="relative flex h-2.5 w-2.5 shrink-0">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
                        </span>
                        <Wifi className="h-3.5 w-3.5 text-emerald-400" />
                        <span className="text-emerald-300">Connected to Server</span>
                      </>
                    ) : supabaseStatus === 'error' ? (
                      <>
                        <span className="inline-flex h-2.5 w-2.5 shrink-0 rounded-full bg-rose-400" />
                        <WifiOff className="h-3.5 w-3.5 text-rose-400" />
                        <span className="text-rose-300">
                          {supabaseErrorDetail || 'Could not connect to server'}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="inline-flex h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-amber-400" />
                        <Wifi className="h-3.5 w-3.5 text-amber-300" />
                        <span className="text-amber-200">Connecting to Server...</span>
                      </>
                    )}
                  </div>

                  {supabaseStatus === 'error' && (
                    <button
                      type="button"
                      onClick={() => setReconnectNonce((n) => n + 1)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-600 bg-slate-800 px-2 py-1 text-[11px] font-bold text-slate-200 hover:bg-slate-700"
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span>Retry</span>
                    </button>
                  )}
                </div>

                {/* Public Server Selection: Server 1 & Server 2 */}
                <div className="grid grid-cols-2 gap-2">
                  {(['server_1', 'server_2'] as const).map((srvId) => {
                    const isSelected = !hasPrivateRoomCode && state.multiplayer.serverId === srvId;
                    const label = srvId === 'server_1' ? 'Server 1' : 'Server 2';
                    return (
                      <button
                        key={srvId}
                        type="button"
                        onClick={() => handleSelectServer(srvId)}
                        aria-pressed={isSelected}
                        className={`flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                          isSelected
                            ? 'border-sky-400 bg-sky-500/25 text-white'
                            : 'border-slate-700/80 bg-slate-900/80 text-slate-300 hover:border-slate-500 hover:text-white'
                        }`}
                      >
                        <Server className="h-3.5 w-3.5 shrink-0 text-sky-300" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Private Room Code Input (e.g. CLASS4B) */}
                <div>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <label
                      htmlFor="lobby-private-room"
                      className="text-[11px] font-bold text-slate-300"
                    >
                      Private Room Code
                    </label>
                    <span className="text-[10.5px] font-semibold text-sky-300">
                      {activeRoomLabel}
                    </span>
                  </div>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-amber-300" />
                    <input
                      id="lobby-private-room"
                      type="text"
                      value={state.multiplayer.privateRoomCode}
                      onChange={handlePrivateRoomChange}
                      maxLength={16}
                      placeholder="e.g., CLASS4B"
                      autoComplete="off"
                      spellCheck={false}
                      className="w-full rounded-lg border border-slate-700 bg-slate-900/90 py-1.5 pr-8 pl-8 font-[var(--font-mono)] text-xs font-bold tracking-wider text-amber-100 uppercase placeholder-slate-500 transition-colors focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/25"
                    />
                    {hasPrivateRoomCode && (
                      <button
                        type="button"
                        onClick={() => onUpdateMultiplayer({ privateRoomCode: '' })}
                        aria-label="Clear private room code"
                        className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Compact Daily Target & Day Streak Card */}
          <div className="rounded-2xl border border-slate-700/75 bg-slate-900/90 px-3.5 py-2.5 shadow-xl sm:px-4 sm:py-3">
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

            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-[width] duration-300"
                style={{ width: `${dailyPct}%` }}
              />
            </div>

            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] text-slate-300 sm:text-xs">
              <span>
                Mode: <strong className="text-slate-100">{inputMode}</strong>
              </span>
              <span className="font-medium text-emerald-300/90">10/10 Missions = +100 LexBux</span>
            </div>
          </div>

          {/* Primary Green CTA: Play Now + Compact Secondary New Game Button */}
          {hasSavedData ? (
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handlePlayClick}
                className="flex min-h-[56px] w-full cursor-pointer flex-col items-center justify-center rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 px-5 py-2.5 text-slate-950 shadow-[0_4px_0_#047857,0_10px_24px_rgba(16,185,129,0.35)] transition-transform duration-150 hover:brightness-105 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 sm:py-3"
              >
                <span className="flex items-center gap-2 font-[var(--font-display)] text-base font-bold tracking-wide sm:text-lg">
                  <Play className="h-4 w-4 fill-slate-950 sm:h-5 sm:w-5" />
                  <span>Play Now</span>
                </span>
                <span className="mt-0.5 flex flex-wrap items-center justify-center gap-x-1.5 text-[10.5px] font-extrabold text-emerald-950/90 sm:text-[11px]">
                  <span>{nameDraft.trim() || localPlayer.displayName}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {rankName} ★{state.star}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-[var(--font-mono)] tabular-nums">
                    {state.completedMainMissions}/100 Missions
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{isMultiplayer ? activeRoomLabel : 'Solo'}</span>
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
                className="mx-auto inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/80 px-4 py-1.5 text-xs font-bold text-slate-300 transition-colors hover:border-rose-400/70 hover:bg-rose-950/35 hover:text-rose-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400 sm:min-h-[40px]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>New Game</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handlePlayClick}
              className="flex min-h-[56px] w-full cursor-pointer flex-col items-center justify-center rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 px-6 py-3 font-[var(--font-display)] text-base font-bold tracking-wide text-slate-950 shadow-[0_4px_0_#047857,0_10px_24px_rgba(16,185,129,0.35)] transition-transform duration-150 hover:brightness-105 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 sm:text-lg"
            >
              <span className="flex items-center gap-2">
                <Play className="h-5 w-5 fill-slate-950" />
                <span>Play Now</span>
              </span>
              <span className="mt-0.5 font-sans text-[11px] font-extrabold text-emerald-950/85">
                {nameDraft.trim() || localPlayer.displayName} ·{' '}
                {isMultiplayer ? activeRoomLabel : 'Solo'}
              </span>
            </button>
          )}
        </section>
      </div>
    </div>
  );
};
