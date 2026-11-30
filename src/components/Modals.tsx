import React, { useEffect, useRef } from 'react';
import {
  Check,
  Coins,
  Flame,
  Home,
  Play,
  Save,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { drawUntil } from '../canvas/renderers';
import {
  CelebrationData,
  DEV_PRESETS,
  PersistedGameState,
  RANKS,
  SHOP_CATALOG,
  ShopItemId,
  UNTIL_META,
} from '../types/game';
import { AudioMgr } from '../utils/audio';

/* ==================== PAUSE MODAL ==================== */
interface PauseModalProps {
  open: boolean;
  state: PersistedGameState;
  onClose: () => void;
  onBgmChange: (val: number) => void;
  onSfxChange: (val: number) => void;
  onSwitchRank: (rank: number, star: number) => void;
  onOpenEvolutions: () => void;
  onSaveExit: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  open,
  state,
  onClose,
  onBgmChange,
  onSfxChange,
  onSwitchRank,
  onOpenEvolutions,
  onSaveExit,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-[var(--font-display)] text-xl font-bold text-white">Game Paused</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Pause Menu"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-slate-800 text-slate-200 hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Audio Sliders */}
        <div className="space-y-3">
          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
            <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <Volume2 className="h-3.5 w-3.5 text-sky-400" />
                Focus Music (BGM)
              </span>
              <span className="font-[var(--font-mono)] text-sky-300 tabular-nums">
                {Math.round(state.bgmVol * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(state.bgmVol * 100)}
              onChange={(e) => onBgmChange(Number(e.target.value) / 100)}
              className="w-full cursor-pointer accent-sky-400"
            />
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
            <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
                Sound Effects (SFX)
              </span>
              <span className="font-[var(--font-mono)] text-emerald-300 tabular-nums">
                {Math.round(state.sfxVol * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(state.sfxVol * 100)}
              onChange={(e) => onSfxChange(Number(e.target.value) / 100)}
              className="w-full cursor-pointer accent-emerald-400"
            />
          </div>

          {/* Test Rank & Star Switcher */}
          <div className="rounded-xl border border-blue-500/40 bg-blue-950/35 p-3">
            <div className="mb-2 flex items-center justify-between text-xs font-extrabold text-sky-300">
              <span>Test Rank &amp; Star Switcher</span>
              <span className="text-[10px] text-amber-300">Instant Preview</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DEV_PRESETS.map((preset) => {
                const isCurrent = state.rankIndex === preset.rank && state.star === preset.star;
                return (
                  <button
                    key={`${preset.rank}-${preset.star}`}
                    type="button"
                    onClick={() => onSwitchRank(preset.rank, preset.star)}
                    className={`cursor-pointer rounded-xl border px-2.5 py-2 text-center transition-colors ${
                      'wide' in preset && preset.wide ? 'col-span-2' : ''
                    } ${
                      isCurrent
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-slate-700 bg-slate-950/85 text-slate-200 hover:border-sky-400'
                    }`}
                  >
                    <div className="text-xs font-extrabold">{preset.title}</div>
                    <div className="mt-0.5 text-[10px] font-semibold text-slate-400">
                      {preset.sub}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenEvolutions}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-sky-400/50 bg-sky-500/15 px-4 py-2.5 text-xs font-extrabold text-sky-200 transition-colors hover:bg-sky-500/25"
          >
            <Sparkles className="h-4 w-4" />
            <span>View Until 4-Stage Evolution Gallery</span>
          </button>

          <div className="rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2.5 text-xs text-slate-300">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 font-bold text-amber-300">
                <Flame className="h-3.5 w-3.5 text-orange-400" />
                {state.streak} Day Streak
              </span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span>Controls: Joystick / WASD / Arrows</span>
            </div>
            <div className="mt-1 font-semibold text-amber-200">
              Created &amp; Idea by: Orang Barabai
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-blue-500 to-blue-600 px-4 py-3 text-sm font-extrabold text-white shadow-[0_3px_0_#1e40af] transition-transform active:translate-y-0.5"
            >
              <Play className="h-4 w-4 fill-white" />
              <span>Resume Adventure</span>
            </button>
            <button
              type="button"
              onClick={onSaveExit}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-orange-500 to-red-600 px-4 py-3 text-sm font-extrabold text-white shadow-[0_3px_0_#9a3412] transition-transform active:translate-y-0.5"
            >
              <Save className="h-4 w-4" />
              <span>Save &amp; Exit</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==================== UNTIL EVOLUTION GALLERY MODAL ==================== */
interface EvoGalleryModalProps {
  open: boolean;
  activeRankIndex: number;
  onClose: () => void;
}

export const EvoGalleryModal: React.FC<EvoGalleryModalProps> = ({
  open,
  activeRankIndex,
  onClose,
}) => {
  const canvasRefs = useRef<Array<HTMLCanvasElement | null>>([null, null, null, null]);

  useEffect(() => {
    if (!open) return;
    let animId = 0;

    const render = (ts: number) => {
      const t = ts * 0.001;
      for (let r = 0; r < 4; r++) {
        const c = canvasRefs.current[r];
        if (!c) continue;
        const ctx = c.getContext('2d');
        if (!ctx) continue;
        ctx.clearRect(0, 0, c.width, c.height);
        drawUntil(ctx, 64, 66, 1.5, t, r, t * 4);
      }
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-[var(--font-display)] text-xl font-bold text-white">
            Until Evolutions
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Evolution Gallery"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-slate-800 text-slate-200 hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mb-4 text-xs leading-relaxed text-sky-200">
          Until evolves automatically as Kenzo ranks up! Signature Dark Brown &amp; White cat bot
          design across all 4 generations.
        </p>

        <div className="grid grid-cols-2 gap-3">
          {UNTIL_META.map((meta, idx) => {
            const isActive = idx === activeRankIndex;
            return (
              <div
                key={meta.ver}
                className={`flex flex-col items-center rounded-2xl border p-3 text-center ${
                  isActive
                    ? 'border-amber-400 bg-slate-950 shadow-[0_0_16px_rgba(250,204,21,0.22)]'
                    : 'border-slate-800 bg-slate-950/80'
                }`}
              >
                <canvas
                  ref={(el) => {
                    canvasRefs.current[idx] = el;
                  }}
                  width={128}
                  height={104}
                  className="mb-1 block rounded-xl bg-[radial-gradient(circle_at_50%_60%,rgba(56,189,248,0.18),transparent_72%)]"
                />
                <div
                  className={`text-[10px] font-extrabold tracking-wider uppercase ${
                    isActive ? 'text-amber-400' : 'text-sky-400'
                  }`}
                >
                  Rank: {RANKS[idx]} {isActive ? '· Active' : ''}
                </div>
                <div className="mt-0.5 text-sm font-extrabold text-white">{meta.ver}</div>
                <div className="text-[11px] font-semibold text-slate-300">{meta.title}</div>
                <p className="mt-1 text-[10px] leading-snug text-slate-400">{meta.desc}</p>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full cursor-pointer rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-extrabold text-white hover:bg-slate-700"
        >
          Close Gallery
        </button>
      </div>
    </div>
  );
};

/* ==================== LEXBUX SHOP MODAL ==================== */
interface ShopModalProps {
  open: boolean;
  state: PersistedGameState;
  onClose: () => void;
  onBuyItem: (id: ShopItemId) => void;
  onToggleEquip: (id: ShopItemId) => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  open,
  state,
  onClose,
  onBuyItem,
  onToggleEquip,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-[var(--font-display)] text-xl font-bold text-white">LexBux Shop</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Shop"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-slate-800 text-slate-200 hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 flex items-center justify-between rounded-xl border border-amber-500/60 bg-amber-500/15 px-3.5 py-2.5 text-sm font-bold text-amber-200">
          <span>Your Balance</span>
          <span className="inline-flex items-center gap-1.5 font-[var(--font-mono)] tabular-nums">
            <Coins className="h-4 w-4 text-amber-400" />
            {state.coins} LexBux
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {SHOP_CATALOG.map((item) => {
            const owned = state.ownedItems.includes(item.id);
            const equipped = state.equippedItems[item.id];
            return (
              <div
                key={item.id}
                className={`flex flex-col items-center rounded-2xl border p-3.5 text-center ${
                  equipped
                    ? 'border-emerald-500 bg-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                    : 'border-slate-800 bg-slate-950/85'
                }`}
              >
                <div className="flex h-10 items-center justify-center text-3xl" aria-hidden="true">
                  {item.icon}
                </div>
                <div className="mt-1.5 text-xs font-extrabold text-white">{item.name}</div>
                <div className="mt-0.5 text-[11px] text-slate-400">{item.desc}</div>

                <button
                  type="button"
                  onClick={() => {
                    if (!owned) {
                      onBuyItem(item.id);
                    } else {
                      AudioMgr.playSFX('click');
                      onToggleEquip(item.id);
                    }
                  }}
                  className={`mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-xl px-2.5 py-2 text-xs font-extrabold text-white transition-transform active:translate-y-0.5 ${
                    !owned
                      ? 'bg-gradient-to-b from-amber-500 to-amber-600 text-slate-950 hover:brightness-105'
                      : equipped
                        ? 'bg-emerald-600 hover:bg-emerald-500'
                        : 'bg-blue-600 hover:bg-blue-500'
                  }`}
                >
                  {!owned ? (
                    <>
                      <Coins className="h-3.5 w-3.5" />
                      <span>Buy {item.price}</span>
                    </>
                  ) : equipped ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Equipped</span>
                    </>
                  ) : (
                    <span>Equip</span>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full cursor-pointer rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-extrabold text-white hover:bg-slate-700"
        >
          Back to Island
        </button>
      </div>
    </div>
  );
};

/* ==================== SESSION SUMMARY (SAVE & EXIT) MODAL ==================== */
interface ExitSummaryModalProps {
  open: boolean;
  sessionCoinsEarned: number;
  state: PersistedGameState;
  unfinishedLessonNumber: number | null;
  onConfirmExit: () => void;
  onCancel: () => void;
}

export const ExitSummaryModal: React.FC<ExitSummaryModalProps> = ({
  open,
  sessionCoinsEarned,
  state,
  unfinishedLessonNumber,
  onConfirmExit,
  onCancel,
}) => {
  if (!open) return null;

  const remaining = Math.max(0, 10 - state.dailyCount);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 text-center shadow-2xl">
        <h2 className="font-[var(--font-display)] text-xl font-bold text-white">Session Summary</h2>
        <p className="mt-1 text-xs font-semibold text-sky-300">Your progress is safely saved!</p>

        <div className="my-4 space-y-2 text-left text-sm">
          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5">
            <span className="font-semibold text-slate-300">LexBux This Session</span>
            <span className="font-[var(--font-mono)] font-bold text-emerald-400 tabular-nums">
              +{sessionCoinsEarned} LexBux
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5">
            <span className="font-semibold text-slate-300">Total LexBux</span>
            <span className="font-[var(--font-mono)] font-bold text-amber-300 tabular-nums">
              {state.coins} LexBux
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5">
            <span className="font-semibold text-slate-300">Daily Mission Progress</span>
            <span className="font-[var(--font-mono)] font-bold text-white tabular-nums">
              {state.dailyCount}/10 Today
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5">
            <span className="font-semibold text-slate-300">Remaining Daily Target</span>
            <span className="font-bold text-sky-300">
              {remaining === 0
                ? 'Completed!'
                : `${remaining} Mission${remaining > 1 ? 's' : ''} Left`}
            </span>
          </div>
        </div>

        {unfinishedLessonNumber !== null && (
          <div className="mb-4 rounded-xl border border-sky-400/40 bg-sky-500/12 px-3.5 py-2.5 text-left text-xs leading-relaxed text-sky-200">
            <strong>Note:</strong> You are currently on{' '}
            <strong>Lesson {unfinishedLessonNumber}/10</strong> of an unfinished mission. Exiting now
            will not count this unfinished mission, while all LexBux coins and previously completed
            missions remain <strong>100% safely saved</strong>.
          </div>
        )}

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onConfirmExit}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-orange-500 to-red-600 px-4 py-3 text-sm font-extrabold text-white shadow-[0_3px_0_#9a3412] transition-transform active:translate-y-0.5"
          >
            <Home className="h-4 w-4" />
            <span>Confirm &amp; Back to Title</span>
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="w-full cursor-pointer rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-extrabold text-white hover:bg-slate-700"
          >
            Keep Playing
          </button>
        </div>
      </div>
    </div>
  );
};

/* ==================== CELEBRATION MODAL ==================== */
interface CelebrationModalProps {
  data: CelebrationData | null;
  onClose: () => void;
}

export const CelebrationModal: React.FC<CelebrationModalProps> = ({ data, onClose }) => {
  if (!data) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-6 text-center shadow-2xl">
        <div className="mb-2 text-5xl" aria-hidden="true">
          {data.emoji}
        </div>
        <h2 className="font-[var(--font-display)] text-2xl font-bold text-white">{data.title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">{data.desc}</p>
        <div className="my-4 rounded-xl border border-amber-500/70 bg-amber-500/15 px-4 py-3 font-[var(--font-mono)] text-sm font-extrabold text-amber-200">
          {data.reward}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-full cursor-pointer rounded-xl bg-gradient-to-b from-emerald-500 to-emerald-600 px-4 py-3 text-sm font-extrabold text-white shadow-[0_3px_0_#047857] transition-transform hover:brightness-105 active:translate-y-0.5"
        >
          Continue Exploring
        </button>
      </div>
    </div>
  );
};
