import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Coins,
  Compass,
  Flame,
  Heart,
  Home,
  Play,
  RotateCcw,
  Save,
  Shield,
  Sparkles,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { drawUntil } from '../canvas/renderers';
import { WORLD_QUESTS } from '../data/world';
import {
  CelebrationData,
  DEV_PRESETS,
  LearningCardData,
  PersistedGameState,
  RANKS,
  SHOP_CATALOG,
  SHOP_CATEGORY_LABELS,
  ShopCategory,
  ShopItemId,
  UNTIL_META,
} from '../types/game';
import { AudioMgr } from '../utils/audio';
import { computeActiveBuffs } from '../utils/buffs';
import { ShopItemIcon } from './ShopItemIcon';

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
        drawUntil(ctx, 64, 64, 1.45, t, r, t * 4);
      }
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-[var(--font-display)] text-xl font-bold text-white">
            Until 4-Stage Evolutions &amp; Passive Skills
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
          Until berevolusi otomatis seiring kenaikan Rank Kenzo dan membuka Passive Skill baru yang
          membantu menyelesaikan misi Bahasa Inggris lebih mudah!
        </p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {UNTIL_META.map((meta, idx) => {
            const isActive = idx === activeRankIndex;
            const isUnlocked = idx <= activeRankIndex;
            return (
              <div
                key={meta.ver}
                className={`flex flex-col rounded-2xl border p-3.5 ${
                  isActive
                    ? 'border-amber-400 bg-slate-950 shadow-[0_0_18px_rgba(250,204,21,0.2)]'
                    : isUnlocked
                      ? 'border-sky-500/40 bg-slate-950/85'
                      : 'border-slate-800 bg-slate-950/75'
                }`}
              >
                <div className="flex items-center gap-3">
                  <canvas
                    ref={(el) => {
                      canvasRefs.current[idx] = el;
                    }}
                    width={128}
                    height={100}
                    className="h-[88px] w-[112px] shrink-0 rounded-xl bg-[radial-gradient(circle_at_50%_60%,rgba(56,189,248,0.18),transparent_72%)]"
                  />
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-[10px] font-extrabold tracking-wider uppercase ${
                        isActive ? 'text-amber-400' : 'text-sky-400'
                      }`}
                    >
                      Rank: {RANKS[idx]} {isActive ? '· Active' : isUnlocked ? '· Unlocked' : ''}
                    </div>
                    <div className="mt-0.5 text-sm font-extrabold text-white">{meta.ver}</div>
                    <div className="text-[11px] font-semibold text-slate-300">{meta.title}</div>
                    <p className="mt-0.5 text-[10.5px] leading-snug text-slate-400">{meta.desc}</p>
                  </div>
                </div>

                {/* Passive Skill Detail */}
                <div className="mt-2.5 border-t border-slate-800 pt-2">
                  <div className="flex items-center gap-1 text-[11px] font-extrabold text-amber-300">
                    <Sparkles className="h-3 w-3 shrink-0" />
                    <span>Passive Skill: {meta.skillTitle}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-200">
                    {meta.skillDesc}
                  </p>
                </div>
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
  const [selectedCategory, setSelectedCategory] = useState<'all' | ShopCategory>('all');

  if (!open) return null;

  const buffs = computeActiveBuffs(state.equippedLoadout, state.rankIndex);
  const visibleItems =
    selectedCategory === 'all'
      ? SHOP_CATALOG
      : SHOP_CATALOG.filter((item) => item.category === selectedCategory);

  const categoryTabs: Array<{ key: 'all' | ShopCategory; label: string }> = [
    { key: 'all', label: `Semua (${SHOP_CATALOG.length})` },
    { key: 'hat', label: SHOP_CATEGORY_LABELS.hat },
    { key: 'outfit', label: SHOP_CATEGORY_LABELS.outfit },
    { key: 'shoes', label: SHOP_CATEGORY_LABELS.shoes },
    { key: 'accessory', label: SHOP_CATEGORY_LABELS.accessory },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-4">
      <div className="flex max-h-[92dvh] w-full max-w-xl flex-col rounded-2xl border border-slate-700 bg-slate-900 p-4 shadow-2xl sm:p-5">
        {/* Header */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2 className="font-[var(--font-display)] text-xl font-bold text-white">LexBux Shop</h2>
            <p className="text-xs text-slate-400">
              12 Item Berkategori dengan Buff Nyata untuk Kenzo
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/60 bg-amber-500/15 px-3 py-1.5 font-[var(--font-mono)] text-xs font-extrabold text-amber-200 tabular-nums">
              <Coins className="h-3.5 w-3.5 text-amber-400" />
              <span>{state.coins}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Shop"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-slate-800 text-slate-200 hover:bg-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Active Buffs Summary Bar */}
        <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-[11px] font-bold">
          <span className="inline-flex items-center gap-1 text-amber-300">
            <Coins className="h-3.5 w-3.5" />+{buffs.coinBonusPct}% LexBux
          </span>
          <span className="inline-flex items-center gap-1 text-rose-300">
            <Heart className="h-3.5 w-3.5" />
            {buffs.maxHearts} Maks Hati
          </span>
          <span className="inline-flex items-center gap-1 text-emerald-300">
            <Zap className="h-3.5 w-3.5" />+{buffs.speedBonusPct}% Kecepatan
          </span>
          <span className="inline-flex items-center gap-1 text-sky-300">
            <Shield className="h-3.5 w-3.5" />
            {buffs.hasMistakeShield ? 'Perisai Aktif (1x)' : 'Belum Ada Perisai'}
          </span>
        </div>

        {/* Category Filter Tabs */}
        <div className="mb-3 flex items-center gap-1 overflow-x-auto rounded-xl bg-slate-950 p-1">
          {categoryTabs.map((tab) => {
            const active = selectedCategory === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  AudioMgr.playSFX('click');
                  setSelectedCategory(tab.key);
                }}
                className={`shrink-0 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-extrabold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Item Grid */}
        <div className="grid flex-1 grid-cols-2 gap-2.5 overflow-y-auto pr-0.5 sm:grid-cols-3">
          {visibleItems.map((item) => {
            const owned = state.ownedItems.includes(item.id);
            const equipped = state.equippedLoadout[item.category] === item.id;

            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between rounded-2xl border p-3 text-center transition-colors ${
                  equipped
                    ? 'border-emerald-500 bg-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                    : 'border-slate-800 bg-slate-950/85'
                }`}
              >
                <div className="flex flex-col items-center">
                  <div className="mb-1 text-[10px] font-bold tracking-wide text-slate-400 uppercase">
                    {SHOP_CATEGORY_LABELS[item.category]}
                  </div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900/90 p-1">
                    <ShopItemIcon id={item.id} className="h-10 w-10" />
                  </div>
                  <div className="mt-2 text-xs leading-tight font-extrabold text-white">
                    {item.name}
                  </div>
                  <div className="mt-1 text-[11px] font-extrabold text-emerald-300">
                    {item.buffLabel}
                  </div>
                  <p className="mt-1 text-[10px] leading-snug text-slate-400">{item.desc}</p>
                </div>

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
                  className={`mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-xl px-2.5 py-2 text-xs font-extrabold transition-transform active:translate-y-0.5 ${
                    !owned
                      ? 'bg-gradient-to-b from-amber-400 to-amber-600 text-slate-950 hover:brightness-105'
                      : equipped
                        ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                        : 'bg-blue-600 text-white hover:bg-blue-500'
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
                      <span>Dipakai</span>
                    </>
                  ) : (
                    <span>Pakai</span>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-3 w-full shrink-0 cursor-pointer rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-extrabold text-white hover:bg-slate-700"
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
            <strong>Lesson {unfinishedLessonNumber}/10</strong> of an unfinished mission. Your
            lesson progress, LexBux coins, and completed missions remain{' '}
            <strong>100% safely saved</strong>.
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
        <div className="my-4 rounded-xl border border-amber-500/70 bg-amber-500/15 px-4 py-3 font-[var(--font-mono)] text-xs font-extrabold text-amber-200 sm:text-sm">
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

/* ==================== NEW GAME CONFIRMATION MODAL ==================== */
interface NewGameConfirmModalProps {
  open: boolean;
  state: PersistedGameState;
  onConfirmReset: () => void;
  onCancel: () => void;
}

export const NewGameConfirmModal: React.FC<NewGameConfirmModalProps> = ({
  open,
  state,
  onConfirmReset,
  onCancel,
}) => {
  if (!open) return null;

  const rankName = RANKS[Math.min(state.rankIndex, RANKS.length - 1)];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-rose-500/50 bg-slate-900 p-5 text-center shadow-2xl">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-500/50 bg-rose-500/15 text-rose-400">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h2 className="font-[var(--font-display)] text-xl font-bold text-white">
          Mulai Ulang Permainan?
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-slate-300">
          Semua progres tersimpan saat ini (
          <strong className="text-white">
            {rankName} ★{state.star}
          </strong>
          , <strong className="text-amber-300">{state.coins} LexBux</strong>, kostum, evolusi Until,
          misi harian <strong className="text-emerald-300">{state.dailyCount}/10</strong>, dan Daily
          Streak) akan <strong className="text-rose-300">dihapus permanen</strong> dan dimulai dari
          awal.
        </p>

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="w-full cursor-pointer rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-extrabold text-white transition-colors hover:bg-slate-700"
          >
            Batal, Simpan Progres Lama
          </button>
          <button
            type="button"
            onClick={onConfirmReset}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-rose-500 to-red-600 px-4 py-3 text-sm font-extrabold text-white shadow-[0_3px_0_#991b1b] transition-transform hover:brightness-105 active:translate-y-0.5"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Ya, Hapus &amp; Mulai Baru</span>
          </button>
        </div>
      </div>
    </div>
  );
};

/* ==================== MOBILE BACK BUTTON EXIT CONFIRM MODAL ==================== */
interface BackExitConfirmModalProps {
  open: boolean;
  onContinuePlaying: () => void;
  onExitToMenu: () => void;
}

export const BackExitConfirmModal: React.FC<BackExitConfirmModalProps> = ({
  open,
  onContinuePlaying,
  onExitToMenu,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl border border-sky-400/50 bg-slate-900 p-5 text-center shadow-2xl">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-300">
          <Shield className="h-6 w-6" />
        </div>
        <h2 className="font-[var(--font-display)] text-xl font-bold text-white">
          Keluar dari Permainan?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-200">
          Yakin ingin keluar dari permainan? Progresmu sudah tersimpan otomatis.
        </p>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onContinuePlaying}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 px-4 py-3 text-sm font-extrabold text-slate-950 shadow-[0_3px_0_#047857] transition-transform hover:brightness-105 active:translate-y-0.5"
          >
            <Play className="h-4 w-4 fill-slate-950" />
            <span>Lanjut Bermain</span>
          </button>
          <button
            type="button"
            onClick={onExitToMenu}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-extrabold text-slate-200 transition-colors hover:bg-rose-600 hover:text-white"
          >
            <Home className="h-4 w-4" />
            <span>Keluar ke Menu Utama</span>
          </button>
        </div>
      </div>
    </div>
  );
};

/* ==================== BILINGUAL LEARNING CARD MODAL (FURNITURE / ANIMALS / NPCS) ==================== */
interface LearningCardModalProps {
  card: LearningCardData | null;
  onSpeak: (text: string) => void;
  onClose: () => void;
}

export const LearningCardModal: React.FC<LearningCardModalProps> = ({
  card,
  onSpeak,
  onClose,
}) => {
  if (!card) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-3 backdrop-blur-[2px] sm:items-center sm:p-4">
      <div className="w-full max-w-md rounded-2xl border border-sky-400/55 bg-slate-900 p-5 shadow-2xl">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-[11px] font-extrabold tracking-wider text-sky-300 uppercase">
            {card.category}
            {card.badge ? ` · ${card.badge}` : ''}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Learning Card"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-slate-800 text-slate-200 hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2 className="font-[var(--font-display)] text-2xl font-bold text-white">{card.titleEn}</h2>
        <p className="text-sm font-bold text-amber-300">Arti: {card.titleId}</p>

        <div className="my-4 rounded-xl border border-slate-800 bg-slate-950/90 p-3.5">
          <p className="text-sm leading-relaxed font-bold text-slate-50">&ldquo;{card.sentenceEn}&rdquo;</p>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{card.sentenceId}</p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onSpeak(`${card.titleEn}. ${card.sentenceEn}`)}
            className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-sky-400 to-blue-600 px-3 py-2.5 text-xs font-extrabold text-white shadow-[0_3px_0_#1e40af] transition-transform active:translate-y-0.5 sm:text-sm"
          >
            <Volume2 className="h-4 w-4" />
            <span>Dengarkan (EN)</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 cursor-pointer rounded-xl bg-slate-800 px-3 py-2.5 text-xs font-extrabold text-white hover:bg-slate-700 sm:text-sm"
          >
            Lanjut Jelajah
          </button>
        </div>
      </div>
    </div>
  );
};

/* ==================== WORLD QUESTS MODAL ==================== */
interface WorldQuestsModalProps {
  open: boolean;
  state: PersistedGameState;
  onClose: () => void;
}

export const WorldQuestsModal: React.FC<WorldQuestsModalProps> = ({ open, state, onClose }) => {
  if (!open) return null;

  const doneCount = state.completedWorldQuests.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-4">
      <div className="flex max-h-[90dvh] w-full max-w-lg flex-col rounded-2xl border border-slate-700 bg-slate-900 p-4 shadow-2xl sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-[var(--font-display)] text-lg font-bold text-white sm:text-xl">
                Open-World Quests
              </h2>
              <p className="text-xs text-slate-400">
                Selesai: {doneCount}/{WORLD_QUESTS.length} · Jelajahi bangunan, kendaraan &amp; hewan!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close World Quests"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-slate-800 text-slate-200 hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto pr-0.5">
          {WORLD_QUESTS.map((q) => {
            const done = state.completedWorldQuests.includes(q.id);
            return (
              <div
                key={q.id}
                className={`rounded-xl border p-3.5 ${
                  done
                    ? 'border-emerald-500/60 bg-emerald-950/25'
                    : 'border-slate-800 bg-slate-950/85'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-extrabold tracking-wider text-sky-400 uppercase">
                        {q.category} Quest
                      </span>
                      {done && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-emerald-400">
                          <Check className="h-3 w-3" /> Selesai
                        </span>
                      )}
                    </div>
                    <h3 className="mt-0.5 text-sm font-extrabold text-white">{q.titleEn}</h3>
                    <p className="mt-1 text-xs leading-snug text-slate-300">{q.descEn}</p>
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-400">{q.descId}</p>
                  </div>
                  <div className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2 py-1 font-[var(--font-mono)] text-xs font-extrabold text-amber-300">
                    <Coins className="h-3 w-3" />+{q.rewardCoins}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-3 w-full shrink-0 cursor-pointer rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-extrabold text-white hover:bg-slate-700"
        >
          Back to Adventure
        </button>
      </div>
    </div>
  );
};
