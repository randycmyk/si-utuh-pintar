import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Coins,
  Compass,
  Eye,
  Flame,
  Heart,
  Home,
  Lock,
  MessageCircle,
  Play,
  RotateCcw,
  RotateCw,
  Save,
  Shield,
  Sparkles,
  User,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { UntilEvoGallery3D } from './UntilEvoGallery3D';
import {
  NpcReplyOption,
  RoamingNpcConversation,
  RoamingNpcProfile,
  WORLD_QUESTS,
} from '../data/world';
import { getNextActiveMission, MISSION_CATEGORY_META } from '../data/missions';
import {
  CLOTHING_SUBTAB_LABELS,
  CelebrationData,
  ClothingSubTabId,
  EquippedLoadout,
  LearningCardData,
  PersistedGameState,
  RANKS,
  SHOP_CATALOG,
  SHOP_CATEGORY_LABELS,
  SHOP_TAB_LABELS,
  SHOP_TIER_LABELS,
  ShopCategory,
  ShopItem,
  ShopItemId,
  ShopItemTier,
  ShopTabId,
  UNTIL_META,
} from '../types/game';
import { AudioMgr, VoiceMgr, VoiceProfileId } from '../utils/audio';
import { computeActiveBuffs } from '../utils/buffs';
import { getLocalPlayer } from '../utils/storage';
import { LobbyAvatar3D } from './LobbyAvatar3D';
import { RankSummaryCard } from './RankSummaryCard';
import { ShopItemIcon } from './ShopItemIcon';

/* ==================== PAUSE MODAL ==================== */
interface PauseModalProps {
  open: boolean;
  state: PersistedGameState;
  onClose: () => void;
  onBgmChange: (val: number) => void;
  onSfxChange: (val: number) => void;
  onChangeDisplayName?: (name: string) => void;
  onOpenEvolutions: () => void;
  onSaveExit: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  open,
  state,
  onClose,
  onBgmChange,
  onSfxChange,
  onChangeDisplayName,
  onOpenEvolutions,
  onSaveExit,
}) => {
  const localPlayer = getLocalPlayer(state);
  const rankName = RANKS[Math.min(state.rankIndex, RANKS.length - 1)];
  const [nameDraft, setNameDraft] = useState(localPlayer.displayName);

  useEffect(() => {
    if (open) {
      setNameDraft(localPlayer.displayName);
    }
  }, [open, localPlayer.displayName]);

  if (!open) return null;

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameDraft.trim().slice(0, 20);
    if (!trimmed || !onChangeDisplayName) return;
    AudioMgr.playSFX('click');
    onChangeDisplayName(trimmed);
  };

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

        {/* Player Profile & Audio Sliders */}
        <div className="space-y-3">
          {onChangeDisplayName && (
            <form
              onSubmit={handleSaveName}
              className="rounded-xl border border-slate-800 bg-slate-950/80 p-3"
            >
              <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-slate-200">
                <span className="inline-flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-amber-400" />
                  Player Avatar Name
                </span>
                <span className="font-[var(--font-mono)] text-[10px] text-slate-400">
                  ID: {localPlayer.playerId}
                </span>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={20}
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  placeholder="Enter player name..."
                  className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-white outline-none focus:border-sky-400"
                />
                <button
                  type="submit"
                  disabled={!nameDraft.trim() || nameDraft.trim() === localPlayer.displayName}
                  className="cursor-pointer rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-extrabold text-slate-950 transition-colors hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Save
                </button>
              </div>
            </form>
          )}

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

          {/* Read-Only Main Mission Rank Progress */}
          <div className="rounded-xl border border-blue-500/40 bg-blue-950/35 p-3">
            <div className="mb-1.5 flex items-center justify-between text-xs font-extrabold text-sky-300">
              <span>Main Mission Rank Progress</span>
              <span className="font-[var(--font-mono)] text-amber-300 tabular-nums">
                {rankName} ★{state.star} · {state.completedMainMissions}/100
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-sky-400 to-amber-400 transition-[width] duration-300"
                style={{ width: `${Math.min(100, state.completedMainMissions)}%` }}
              />
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5 text-[10px] font-bold text-slate-300">
              <div className="rounded-lg bg-slate-950/80 px-2 py-1">0–24 Missions: NOOB</div>
              <div className="rounded-lg bg-slate-950/80 px-2 py-1">25–49 Missions: EXPLORER</div>
              <div className="rounded-lg bg-slate-950/80 px-2 py-1">50–74 Missions: ADVENTURER</div>
              <div className="rounded-lg bg-slate-950/80 px-2 py-1">75–100 Missions: PRO</div>
            </div>
            <p className="mt-1.5 text-[10px] leading-snug text-slate-400">
              Rank and new zones unlock through Main Missions with Officer Bob. NPC chats, family
              talks, and home vocabulary give bonus LexBux.
            </p>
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

/* ==================== UNTIL EVOLUTION GALLERY MODAL (LIVE 3D SIDE-BY-SIDE) ==================== */
interface EvoGalleryModalProps {
  open: boolean;
  activeRankIndex: number;
  completedMainMissions?: number;
  onClose: () => void;
}

export const EvoGalleryModal: React.FC<EvoGalleryModalProps> = ({
  open,
  activeRankIndex,
  completedMainMissions = 0,
  onClose,
}) => {
  const [focusedStage, setFocusedStage] = useState<number | null>(null);

  useEffect(() => {
    if (!open) setFocusedStage(null);
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 sm:p-4">
      <div className="max-h-[92dvh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-4 shadow-2xl sm:p-5">
        <div className="mb-2 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-[var(--font-display)] text-lg font-bold text-white sm:text-xl">
              Until 4-Stage Physical Evolutions
            </h2>
            <p className="text-[11px] leading-snug text-sky-200 sm:text-xs">
              Lihat wujud asli 3D, warna metalik &amp; aura energi semua evolusi Until dari NOOB
              hingga PRO. Seret untuk memutar 360°!
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Evolution Gallery"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-slate-800 text-slate-200 hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live Side-by-Side 3D Evolution Lineup (0.7x -> 1.0x -> 1.35x -> 1.75x) */}
        <UntilEvoGallery3D
          activeRankIndex={activeRankIndex}
          focusedStage={focusedStage}
          className="h-56 w-full sm:h-64"
        />

        {/* Camera Focus Toolbar */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFocusedStage(null)}
              className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-extrabold transition-colors ${
                focusedStage === null
                  ? 'border-sky-400 bg-sky-500/25 text-white'
                  : 'border-slate-700 bg-slate-800/80 text-slate-300 hover:bg-slate-700'
              }`}
            >
              All 4 Side-by-Side
            </button>
            {UNTIL_META.map((m, i) => (
              <button
                key={m.ver}
                type="button"
                onClick={() => setFocusedStage((prev) => (prev === i ? null : i))}
                className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  focusedStage === i
                    ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                    : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {i + 1}. {RANKS[i]} ({m.scaleLabel})
              </button>
            ))}
          </div>
          <span className="text-[11px] font-bold text-slate-400">
            Progress: <span className="text-amber-300">{completedMainMissions}/100</span> Missions
          </span>
        </div>

        {/* 4-Column Evolution Cards Aligned With the 3D Pedestals */}
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {UNTIL_META.map((meta, idx) => {
            const isActive = idx === activeRankIndex;
            const isUnlocked = idx <= activeRankIndex;
            const isFocused = focusedStage === idx;
            const remaining = Math.max(0, meta.minMissions - completedMainMissions);

            return (
              <button
                key={meta.ver}
                type="button"
                onClick={() => setFocusedStage((prev) => (prev === idx ? null : idx))}
                className={`flex cursor-pointer flex-col rounded-2xl border p-3 text-left transition-colors ${
                  isFocused
                    ? 'border-sky-400 bg-slate-950 ring-1 ring-sky-400/50'
                    : isActive
                      ? 'border-amber-400 bg-slate-950 shadow-[0_0_16px_rgba(250,204,21,0.18)]'
                      : isUnlocked
                        ? 'border-sky-500/40 bg-slate-950/85 hover:border-sky-400/70'
                        : 'border-slate-700/80 bg-slate-950/85 hover:border-sky-500/50'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className={`text-[10px] font-extrabold tracking-wider uppercase ${
                      isActive ? 'text-amber-400' : isUnlocked ? 'text-sky-400' : 'text-amber-300/90'
                    }`}
                  >
                    {RANKS[idx]}
                  </span>
                  {isActive ? (
                    <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9.5px] font-extrabold text-amber-300">
                      ACTIVE
                    </span>
                  ) : isUnlocked ? (
                    <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[9.5px] font-extrabold text-sky-300">
                      UNLOCKED
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded bg-slate-800/95 px-1.5 py-0.5 text-[9.5px] font-extrabold text-amber-200">
                      <Lock className="h-2.5 w-2.5 text-amber-300" />
                      Locked • {meta.minMissions} Missions
                    </span>
                  )}
                </div>

                <div className="mt-1 text-sm font-extrabold text-white">{meta.ver}</div>
                <div className="text-[11px] font-bold text-sky-300">{meta.title}</div>

                <div className="mt-1.5 rounded-lg border border-slate-800 bg-slate-900/90 px-2 py-1 text-[10.5px] font-bold text-slate-200">
                  Syarat: <span className="text-amber-300">{meta.missionRange}</span>
                  {!isUnlocked && remaining > 0 && (
                    <span className="block text-[10px] font-semibold text-slate-400">
                      +{remaining} misi lagi untuk membuka
                    </span>
                  )}
                </div>

                <p className="mt-1.5 flex-1 text-[10.5px] leading-snug text-slate-400">
                  {meta.desc}
                </p>

                {/* Passive Skill Detail */}
                <div className="mt-2 border-t border-slate-800 pt-2">
                  <div className="flex items-center gap-1 text-[10.5px] font-extrabold text-amber-300">
                    <Sparkles className="h-3 w-3 shrink-0" />
                    <span>{meta.skillTitle}</span>
                  </div>
                  <p className="mt-0.5 text-[10.5px] leading-relaxed text-slate-300">
                    {meta.skillDesc}
                  </p>
                </div>
              </button>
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

/* ==================== LEXBUX SHOP MODAL (WITH LIVE AVATAR TRY-ON PREVIEW) ==================== */
interface ShopModalProps {
  open: boolean;
  state: PersistedGameState;
  closeLabel?: string;
  onClose: () => void;
  onBuyItem: (id: ShopItemId) => void;
  onToggleEquip: (id: ShopItemId) => void;
  onTryOnItem?: (id: ShopItemId) => void;
}

const SHOP_TAB_ORDER: ShopTabId[] = ['all', 'face', 'body', 'hair', 'costume', 'accessory'];
const CLOTHING_SUBTAB_ORDER: ClothingSubTabId[] = ['all', 'outfit', 'pants', 'shoes'];

const TIER_TEXT_CLASS: Record<ShopItemTier, string> = {
  default: 'text-slate-400',
  murah: 'text-emerald-300',
  menengah: 'text-sky-300',
  tinggi: 'text-violet-300',
  sultan: 'text-amber-300',
  mythical: 'text-yellow-300',
};

const BACK_FOCUS_ITEMS = new Set<ShopItemId>([
  'vfx_cyber_wings',
  'vfx_archangel_wings',
  'acc_pack',
  'acc_mini_backpack',
]);

const FRONT_FOCUS_CATEGORIES = new Set<ShopCategory>([
  'face',
  'body',
  'hair',
  'hat',
  'outfit',
  'pants',
  'shoes',
]);
const FRONT_FOCUS_ITEMS = new Set<ShopItemId>([
  'acc_shades',
  'visor',
  'face_cyber_helmet',
  'face_celestial_visor',
  'face_dragon_mask',
]);

export const ShopModal: React.FC<ShopModalProps> = ({
  open,
  state,
  closeLabel = 'Back to World',
  onClose,
  onBuyItem,
  onToggleEquip,
  onTryOnItem,
}) => {
  const [selectedTab, setSelectedTab] = useState<ShopTabId>('all');
  const [clothingSubTab, setClothingSubTab] = useState<ClothingSubTabId>('all');
  // Temporary Ruang Pas (Try-On) overrides — NEVER persisted to gameState/localStorage
  const [previewOverrides, setPreviewOverrides] = useState<Partial<EquippedLoadout>>({});
  const [viewSide, setViewSide] = useState<'front' | 'back'>('front');
  const [rotateNonce, setRotateNonce] = useState(0);
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);

  // Automatically clear temporary try-on state whenever the shop closes
  useEffect(() => {
    if (!open) {
      setPreviewOverrides({});
      setViewSide('front');
      setClothingSubTab('all');
      setConfirmCloseOpen(false);
    }
  }, [open]);

  if (!open) return null;

  const localPlayer = getLocalPlayer(state);
  const currentAppearance = localPlayer.avatarAppearance;

  // Build effective Try-On preview loadout (official equipped gear + active temporary try-on items)
  const previewLoadout: EquippedLoadout = {
    ...currentAppearance,
    ...previewOverrides,
  };

  // Determine which slots currently differ from the local player's official equipped gear
  const activePreviewItems: ShopItem[] = [];
  const slots = Object.keys(previewOverrides) as ShopCategory[];
  for (const slot of slots) {
    const ovId = previewOverrides[slot];
    if (ovId !== undefined && ovId !== currentAppearance[slot]) {
      const found = SHOP_CATALOG.find((i) => i.id === ovId);
      if (found) activePreviewItems.push(found);
    }
  }
  const hasPreviewChanges = activePreviewItems.length > 0;
  const unownedPreviewItems = activePreviewItems.filter(
    (item) => !item.isDefaultFree && !state.ownedItems.includes(item.id),
  );

  const displayBuffs = computeActiveBuffs(previewLoadout, state.rankIndex);

  const filteredItems =
    selectedTab === 'all'
      ? SHOP_CATALOG
      : selectedTab === 'costume'
        ? SHOP_CATALOG.filter(
            (item) =>
              item.shopTab === 'costume' &&
              (clothingSubTab === 'all' || item.category === clothingSubTab),
          )
        : SHOP_CATALOG.filter((item) => item.shopTab === selectedTab);

  // Strictly sorted ascending from cheapest to most expensive
  const visibleItems = [...filteredItems].sort((a, b) => a.price - b.price);

  const handleToggleTryOn = (item: ShopItem) => {
    AudioMgr.playSFX('click');
    setConfirmCloseOpen(false);

    const slot = item.category;
    const isCurrentlyPreviewed =
      previewOverrides[slot] === item.id && currentAppearance[slot] !== item.id;

    if (isCurrentlyPreviewed) {
      setPreviewOverrides((prev) => {
        const next = { ...prev };
        delete next[slot];
        return next;
      });
      return;
    }

    if (currentAppearance[slot] === item.id) {
      // Already worn officially; remove any competing preview override on this slot
      setPreviewOverrides((prev) => {
        if (!(slot in prev)) return prev;
        const next = { ...prev };
        delete next[slot];
        return next;
      });
    } else {
      setPreviewOverrides((prev) => ({
        ...prev,
        [slot]: item.id,
      }));
    }
    onTryOnItem?.(item.id);

    // Auto-orient 3D camera toward back for wings/backpacks/capes or front for faces/hats/eyewear
    if (BACK_FOCUS_ITEMS.has(item.id)) {
      setViewSide('back');
      setRotateNonce((n) => n + 1);
    } else if (FRONT_FOCUS_CATEGORIES.has(item.category) || FRONT_FOCUS_ITEMS.has(item.id)) {
      setViewSide('front');
      setRotateNonce((n) => n + 1);
    }
  };

  const handleResetPreview = () => {
    AudioMgr.playSFX('click');
    setPreviewOverrides({});
    setViewSide('front');
    setRotateNonce((n) => n + 1);
    setConfirmCloseOpen(false);
  };

  const handleFlipView = () => {
    AudioMgr.playSFX('click');
    setViewSide((prev) => (prev === 'front' ? 'back' : 'front'));
    setRotateNonce((n) => n + 1);
  };

  const handleBuyItemClick = (item: ShopItem) => {
    setConfirmCloseOpen(false);
    if (state.coins >= item.price) {
      setPreviewOverrides((prev) => {
        if (!(item.category in prev)) return prev;
        const next = { ...prev };
        delete next[item.category];
        return next;
      });
    }
    onBuyItem(item.id);
  };

  const handleEquipOwnedClick = (item: ShopItem) => {
    AudioMgr.playSFX('click');
    setConfirmCloseOpen(false);
    setPreviewOverrides((prev) => {
      if (!(item.category in prev)) return prev;
      const next = { ...prev };
      delete next[item.category];
      return next;
    });
    onToggleEquip(item.id);
  };

  const handleRequestClose = () => {
    if (unownedPreviewItems.length > 0 && !confirmCloseOpen) {
      AudioMgr.playSFX('click');
      setConfirmCloseOpen(true);
      return;
    }
    setPreviewOverrides({});
    setConfirmCloseOpen(false);
    onClose();
  };

  const equippedFaceName =
    SHOP_CATALOG.find((i) => i.id === previewLoadout.face)?.name ?? 'Standard Face';
  const equippedHairName =
    SHOP_CATALOG.find((i) => i.id === previewLoadout.hair)?.name ?? 'Standard Hair';
  const equippedOutfitName =
    SHOP_CATALOG.find((i) => i.id === previewLoadout.outfit)?.name ?? 'Classic Adventurer Tee';
  const equippedPantsName =
    SHOP_CATALOG.find((i) => i.id === previewLoadout.pants)?.name ?? 'Dark Navy Pants';
  const equippedShoesName =
    SHOP_CATALOG.find((i) => i.id === previewLoadout.shoes)?.name ?? 'Red Classic Sneakers';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-2 sm:p-4">
      <div className="flex max-h-[95dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 p-3 shadow-2xl sm:p-5">
        {/* Header */}
        <div className="mb-2 flex shrink-0 items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-[var(--font-display)] text-lg font-bold text-white sm:text-xl">
              LexBux Shop · 3D Fitting Room
            </h2>
            <p className="truncate text-[11px] text-slate-400 sm:text-xs">
              Tap &ldquo;Try&rdquo; on any item for unlimited 3D preview
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/60 bg-amber-500/15 px-2.5 py-1.5 font-[var(--font-mono)] text-xs font-extrabold text-amber-200 tabular-nums sm:px-3">
              <Coins className="h-3.5 w-3.5 text-amber-400" />
              <span>{state.coins.toLocaleString('en-US')}</span>
            </div>
            <button
              type="button"
              onClick={handleRequestClose}
              aria-label="Close Shop"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-slate-800 text-slate-200 hover:bg-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Active / Preview Buffs Summary Bar */}
        <div className="mb-2 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-slate-800 bg-slate-950 px-3 py-1.5 text-[11px] font-bold">
          <span className={hasPreviewChanges ? 'text-sky-300' : 'text-slate-400'}>
            {hasPreviewChanges ? 'Preview Buffs:' : 'Active Buffs:'}
          </span>
          <span className="inline-flex items-center gap-1 text-amber-300">
            <Coins className="h-3.5 w-3.5" />+{displayBuffs.coinBonusPct}% LexBux
          </span>
          <span className="inline-flex items-center gap-1 text-rose-300">
            <Heart className="h-3.5 w-3.5" />
            {displayBuffs.maxHearts} Hearts
          </span>
          <span className="inline-flex items-center gap-1 text-emerald-300">
            <Zap className="h-3.5 w-3.5" />+{displayBuffs.speedBonusPct}% Speed
          </span>
          <span className="inline-flex items-center gap-1 text-sky-300">
            <Shield className="h-3.5 w-3.5" />
            {displayBuffs.hasMistakeShield ? '1x Shield' : 'No Shield'}
          </span>
        </div>

        {/* Main Content: Live 3D Avatar Try-On Panel (Top on Mobile, Left on Desktop) + Catalog */}
        <div className="flex min-h-0 flex-1 flex-col gap-2.5 md:grid md:grid-cols-12 md:gap-4">
          {/* Avatar Preview Panel */}
          <div
            className={`flex shrink-0 flex-col gap-2 rounded-2xl border p-2.5 transition-colors md:col-span-4 md:justify-between md:p-3 ${
              hasPreviewChanges
                ? 'border-sky-400/60 bg-slate-950/95 shadow-[0_0_16px_rgba(56,189,248,0.14)]'
                : 'border-slate-800 bg-slate-950/90'
            }`}
          >
            {/* Preview Header & Mode Indicator (Outside 3D Canvas — Zero Face Occlusion) */}
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-extrabold text-white">Avatar Preview</span>
                {hasPreviewChanges && (
                  <span className="rounded-md border border-sky-400/50 bg-sky-500/18 px-1.5 py-0.5 text-[9.5px] font-extrabold text-sky-200">
                    Preview Mode
                  </span>
                )}
              </div>
              {hasPreviewChanges ? (
                <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-sky-300">
                  <Eye className="h-3.5 w-3.5 shrink-0" />
                  <span>Trying ({activePreviewItems.length})</span>
                </span>
              ) : (
                <span className="text-[10.5px] font-semibold text-slate-400">Official Look</span>
              )}
            </div>

            {/* Viewport + Side Metadata on Mobile Portrait / Stacked on Desktop */}
            <div className="flex flex-row items-stretch gap-2.5 md:flex-1 md:flex-col">
              {/* 3D Canvas Box (100% Clean, Unobstructed Full-Body Framing) */}
              <div className="relative h-[148px] w-[132px] shrink-0 overflow-hidden rounded-xl bg-slate-900/75 sm:h-[160px] sm:w-[148px] md:h-[268px] md:w-full">
                <LobbyAvatar3D
                  loadout={previewLoadout}
                  rankIndex={state.rankIndex}
                  displayName={getLocalPlayer(state).displayName}
                  showUntil={false}
                  viewSide={viewSide}
                  rotateNonce={rotateNonce}
                  disableAutoTurntable
                  hideHint
                  className="h-full w-full"
                />

                {/* Bottom-right Rotate Front/Back Button */}
                <button
                  type="button"
                  onClick={handleFlipView}
                  aria-label="Rotate avatar front or back"
                  className="absolute right-1.5 bottom-1.5 inline-flex cursor-pointer items-center gap-1 rounded-lg border border-sky-400/50 bg-slate-950/90 px-2 py-1 text-[10px] font-extrabold whitespace-nowrap text-sky-100 shadow-md transition-colors hover:bg-sky-600/80 active:scale-95"
                >
                  <RotateCw className="h-3 w-3 shrink-0" />
                  <span>{viewSide === 'front' ? 'Rotate' : 'Front'}</span>
                </button>
              </div>

              {/* Active Outfit Details + Reset Button */}
              <div className="flex min-w-0 flex-1 flex-col justify-between gap-1.5 text-[11px] md:flex-none md:border-t md:border-slate-800/80 md:pt-2.5">
                <div className="space-y-0.5">
                  <div className="truncate text-slate-300">
                    Face:{' '}
                    <strong className={previewOverrides.face ? 'text-sky-300' : 'text-white'}>
                      {equippedFaceName}
                    </strong>
                  </div>
                  <div className="truncate text-slate-300">
                    Hair:{' '}
                    <strong className={previewOverrides.hair ? 'text-sky-300' : 'text-white'}>
                      {equippedHairName}
                    </strong>
                  </div>
                  <div className="truncate text-slate-300">
                    Outfit:{' '}
                    <strong className={previewOverrides.outfit ? 'text-sky-300' : 'text-white'}>
                      {equippedOutfitName}
                    </strong>
                  </div>
                  <div className="truncate text-slate-300">
                    Pants:{' '}
                    <strong className={previewOverrides.pants ? 'text-sky-300' : 'text-white'}>
                      {equippedPantsName}
                    </strong>
                  </div>
                  <div className="truncate text-slate-300">
                    Shoes:{' '}
                    <strong className={previewOverrides.shoes ? 'text-sky-300' : 'text-white'}>
                      {equippedShoesName}
                    </strong>
                  </div>
                  <div className="truncate text-amber-300/95">
                    Effects:{' '}
                    <strong>
                      {[
                        previewLoadout.hat === 'vfx_sparkle_crown' ? 'Crown' : null,
                        previewLoadout.backVfx ? 'Wings' : null,
                        previewLoadout.auraVfx ? 'Aura' : null,
                      ]
                        .filter(Boolean)
                        .join(' + ') || 'None'}
                    </strong>
                  </div>
                  {hasPreviewChanges && (
                    <p className="truncate pt-0.5 text-[10px] font-semibold text-sky-300/90">
                      Trying: {activePreviewItems.map((i) => i.name).join(', ')}
                    </p>
                  )}
                </div>

                {/* Reset Look Action */}
                <div className="flex items-center gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={handleResetPreview}
                    disabled={!hasPreviewChanges}
                    className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-extrabold whitespace-nowrap transition-colors ${
                      hasPreviewChanges
                        ? 'border-rose-400/55 bg-rose-500/18 text-rose-200 hover:bg-rose-500/28 active:scale-[0.98]'
                        : 'cursor-not-allowed border-slate-800 bg-slate-900/60 text-slate-500'
                    }`}
                  >
                    <RotateCcw className="h-3 w-3 shrink-0" />
                    <span>Reset Look</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel: Scrollable Category Tabs + Sorted Item Grid */}
          <div className="flex min-h-0 flex-1 flex-col md:col-span-8">
            {/* Scrollable Category Filter Tabs */}
            <div
              role="tablist"
              aria-label="LexBux Shop Categories"
              className="mb-2 flex shrink-0 items-center gap-1 overflow-x-auto rounded-xl bg-slate-950 p-1"
            >
              {SHOP_TAB_ORDER.map((tabKey) => {
                const active = selectedTab === tabKey;
                const count =
                  tabKey === 'all'
                    ? SHOP_CATALOG.length
                    : SHOP_CATALOG.filter((i) => i.shopTab === tabKey).length;
                return (
                  <button
                    key={tabKey}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => {
                      AudioMgr.playSFX('click');
                      setSelectedTab(tabKey);
                      if (tabKey !== 'costume') {
                        setClothingSubTab('all');
                      }
                    }}
                    className={`shrink-0 cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-extrabold whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {SHOP_TAB_LABELS[tabKey]} ({count})
                  </button>
                );
              })}
            </div>

            {/* Sub-Category Filter Row for "Pakaian & Sepatu" (Semua | Baju | Celana | Sepatu) */}
            {selectedTab === 'costume' && (
              <div
                role="tablist"
                aria-label="Sub-kategori Pakaian dan Sepatu"
                className="mb-2 flex shrink-0 items-center gap-1.5 overflow-x-auto px-0.5"
              >
                {CLOTHING_SUBTAB_ORDER.map((subKey) => {
                  const subActive = clothingSubTab === subKey;
                  const subCount =
                    subKey === 'all'
                      ? SHOP_CATALOG.filter((i) => i.shopTab === 'costume').length
                      : SHOP_CATALOG.filter((i) => i.shopTab === 'costume' && i.category === subKey)
                          .length;
                  return (
                    <button
                      key={subKey}
                      role="tab"
                      aria-selected={subActive}
                      type="button"
                      onClick={() => {
                        AudioMgr.playSFX('click');
                        setClothingSubTab(subKey);
                      }}
                      className={`shrink-0 cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-extrabold whitespace-nowrap transition-colors ${
                        subActive
                          ? 'border-sky-400/75 bg-sky-500/20 text-sky-200'
                          : 'border-slate-800 bg-slate-950/90 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                      }`}
                    >
                      {CLOTHING_SUBTAB_LABELS[subKey]} ({subCount})
                    </button>
                  );
                })}
              </div>
            )}

            {/* Scrollable Item Grid (Sorted Cheapest -> Most Expensive) */}
            <div className="grid min-h-0 flex-1 grid-cols-2 gap-2 overflow-y-auto pr-0.5 sm:grid-cols-3">
              {visibleItems.map((item) => {
                const owned = Boolean(item.isDefaultFree) || state.ownedItems.includes(item.id);
                const equippedOfficially = state.equippedLoadout[item.category] === item.id;
                const isPreviewing =
                  previewOverrides[item.category] === item.id && !equippedOfficially;
                const canAfford = state.coins >= item.price;

                const isMythical = item.tier === 'mythical';

                return (
                  <div
                    key={item.id}
                    className={`flex flex-col justify-between rounded-2xl border p-2.5 text-center transition-colors ${
                      isPreviewing
                        ? 'border-sky-400 bg-slate-950 shadow-[0_0_12px_rgba(56,189,248,0.24)]'
                        : equippedOfficially
                          ? 'border-emerald-500 bg-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                          : isMythical
                            ? 'border-yellow-400/80 bg-gradient-to-b from-amber-950/60 via-slate-950 to-slate-950 shadow-[0_0_14px_rgba(250,204,21,0.22)]'
                            : item.hasVfx
                              ? 'border-amber-500/40 bg-slate-950/90'
                              : 'border-slate-800 bg-slate-950/85'
                    }`}
                  >
                    {/* Clickable Preview Trigger on Card Body */}
                    <button
                      type="button"
                      onClick={() => handleToggleTryOn(item)}
                      className="flex w-full cursor-pointer flex-col items-center text-center focus-visible:outline-2 focus-visible:outline-sky-400"
                    >
                      {/* Unboxed Metadata Row + MYTHICAL Gold Badge / Color Swatches */}
                      <div className="mb-1 flex w-full items-center justify-between gap-1 text-[9.5px] font-bold">
                        {isMythical ? (
                          <span className="inline-flex items-center gap-0.5 rounded-md bg-gradient-to-r from-yellow-400 via-amber-300 to-yellow-500 px-1.5 py-0.5 text-[8.5px] font-black tracking-wider text-slate-950 uppercase shadow-[0_0_8px_rgba(250,204,21,0.45)]">
                            ✦ MYTHICAL
                          </span>
                        ) : (
                          <span className="truncate tracking-wide text-slate-400 uppercase">
                            {SHOP_CATEGORY_LABELS[item.category]}
                            <span aria-hidden="true" className="mx-1 text-slate-600">
                              ·
                            </span>
                            <span className={TIER_TEXT_CLASS[item.tier]}>
                              {SHOP_TIER_LABELS[item.tier]}
                            </span>
                          </span>
                        )}
                        <span
                          className="inline-flex shrink-0 items-center gap-0.5"
                          aria-hidden="true"
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full border border-white/25"
                            style={{ backgroundColor: item.swatchColors[0] }}
                          />
                          <span
                            className="h-2.5 w-2.5 rounded-full border border-white/25"
                            style={{ backgroundColor: item.swatchColors[1] }}
                          />
                        </span>
                      </div>

                      {/* Item Icon Preview */}
                      <div
                        className={`relative flex h-12 w-12 items-center justify-center rounded-xl p-1 ${
                          isMythical
                            ? 'bg-gradient-to-br from-yellow-400/25 via-amber-500/15 to-orange-500/25 ring-1 ring-yellow-300/70'
                            : item.hasVfx
                              ? 'bg-gradient-to-br from-amber-500/20 via-slate-900 to-sky-500/20 ring-1 ring-amber-400/40'
                            : 'bg-slate-900/90'
                        }`}
                      >
                        <ShopItemIcon id={item.id} className="h-10 w-10" />
                      </div>

                      <div className="mt-1.5 text-xs leading-tight font-extrabold text-white">
                        {item.name}
                      </div>
                      <div className="mt-0.5 text-[10.5px] font-extrabold text-emerald-300">
                        {item.buffLabel}
                      </div>
                      <p className="mt-1 line-clamp-2 text-[10px] leading-snug text-slate-400">
                        {item.desc}
                      </p>

                      {isPreviewing && (
                        <div className="mt-1 text-[10px] font-extrabold text-sky-300">
                          Trying On · Preview
                        </div>
                      )}
                    </button>

                    {/* Dual Action Row: Try On (Always Active) + Buy / Equip */}
                    <div className="mt-2.5 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleTryOn(item)}
                        aria-pressed={isPreviewing}
                        className={`inline-flex shrink-0 cursor-pointer items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-extrabold whitespace-nowrap transition-colors active:scale-95 ${
                          isPreviewing
                            ? 'border-sky-400 bg-sky-500/25 text-sky-100 hover:bg-sky-500/35'
                            : 'border-slate-700 bg-slate-900 text-sky-200 hover:border-sky-400/70 hover:bg-slate-800'
                        }`}
                      >
                        <Eye className="h-3 w-3 shrink-0" />
                        <span>{isPreviewing ? 'Trying' : 'Try'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (!owned) {
                            handleBuyItemClick(item);
                          } else {
                            handleEquipOwnedClick(item);
                          }
                        }}
                        className={`inline-flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl px-2 py-2 text-[11px] font-extrabold whitespace-nowrap transition-transform active:translate-y-0.5 ${
                          !owned
                            ? canAfford
                              ? 'bg-gradient-to-b from-amber-400 to-amber-600 text-slate-950 hover:brightness-105'
                              : 'border border-amber-500/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                            : equippedOfficially
                              ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                              : 'bg-blue-600 text-white hover:bg-blue-500'
                        }`}
                      >
                        {!owned ? (
                          <>
                            <Coins className="h-3 w-3 shrink-0" />
                            <span className="truncate font-[var(--font-mono)] tabular-nums">
                              {item.price.toLocaleString('en-US')}
                            </span>
                          </>
                        ) : equippedOfficially ? (
                          <>
                            <Check className="h-3 w-3 shrink-0" />
                            <span>{item.isDefaultFree ? 'Default' : 'Equipped'}</span>
                          </>
                        ) : (
                          <span>Equip</span>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Inline Close Confirmation when closing with unowned preview items */}
        {confirmCloseOpen ? (
          <div className="mt-2.5 flex shrink-0 flex-col gap-2 rounded-xl border border-amber-400/50 bg-amber-950/40 p-2.5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-snug font-semibold text-amber-100">
              You are previewing <strong>{unownedPreviewItems.length} unowned item(s)</strong>.
              When you close the Shop, {localPlayer.displayName}&apos;s look will revert to your
              owned gear.
            </p>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  AudioMgr.playSFX('click');
                  setConfirmCloseOpen(false);
                }}
                className="flex-1 cursor-pointer rounded-xl bg-slate-800 px-3 py-2 text-xs font-extrabold whitespace-nowrap text-white hover:bg-slate-700 sm:flex-none"
              >
                Keep Trying
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewOverrides({});
                  setConfirmCloseOpen(false);
                  onClose();
                }}
                className="flex-1 cursor-pointer rounded-xl bg-amber-500 px-3 py-2 text-xs font-extrabold whitespace-nowrap text-slate-950 hover:bg-amber-400 sm:flex-none"
              >
                Close &amp; Revert
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleRequestClose}
            className="mt-2.5 w-full shrink-0 cursor-pointer rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-extrabold text-white hover:bg-slate-700"
          >
            {closeLabel}
          </button>
        )}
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
  hasUnfinishedGoal: boolean;
  onConfirmExit: () => void;
  onCancel: () => void;
}

export const ExitSummaryModal: React.FC<ExitSummaryModalProps> = ({
  open,
  sessionCoinsEarned,
  state,
  unfinishedLessonNumber,
  hasUnfinishedGoal,
  onConfirmExit,
  onCancel,
}) => {
  if (!open) return null;

  const remaining = Math.max(0, 10 - state.dailyCount);
  const playerDisplayName = getLocalPlayer(state).displayName;
  const activeMission = getNextActiveMission(state.completedMissionIds ?? []);
  const activeStepCount = Math.max(1, activeMission?.lessons.length ?? 1);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 text-center shadow-2xl">
        {hasUnfinishedGoal ? (
          <>
            <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full border border-amber-400/50 bg-amber-500/15 text-amber-300">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h2 className="font-[var(--font-display)] text-xl font-bold text-white">
              Hold On, {playerDisplayName}!
            </h2>
            <p className="mt-1.5 rounded-xl border border-amber-400/35 bg-amber-500/12 px-3 py-2 text-xs leading-relaxed font-semibold text-amber-200">
              You still have daily missions left today. Finish a few more to boost your Rank!
            </p>
          </>
        ) : (
          <>
            <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full border border-emerald-400/50 bg-emerald-500/15 text-emerald-300">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h2 className="font-[var(--font-display)] text-xl font-bold text-white">
              Awesome Job Today, {playerDisplayName}!
            </h2>
            <p className="mt-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/12 px-3 py-2 text-xs leading-relaxed font-semibold text-emerald-200">
              All your progress and LexBux are safely saved. See you next adventure!
            </p>
          </>
        )}

        <div className="my-4 space-y-2 text-left text-sm">
          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5">
            <span className="font-semibold text-slate-300">Session LexBux</span>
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
            <span className="font-semibold text-slate-300">Daily Missions</span>
            <span className="font-[var(--font-mono)] font-bold text-white tabular-nums">
              {Math.min(state.dailyCount, 10)}/10 Today
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5">
            <span className="font-semibold text-slate-300">Daily Quota Left</span>
            <span className="font-bold text-sky-300">
              {remaining === 0 ? 'Done! Resets Tomorrow' : `${remaining} More Missions`}
            </span>
          </div>
        </div>

        {unfinishedLessonNumber !== null && (
          <div className="mb-4 rounded-xl border border-sky-400/40 bg-sky-500/12 px-3.5 py-2 text-left text-xs leading-relaxed text-sky-200">
            <strong>Note:</strong> You are on{' '}
            <strong>
              Step {Math.min(unfinishedLessonNumber, activeStepCount)}/{activeStepCount}
            </strong>{' '}
            of Mission #{activeMission?.id ?? 1}. Your progress &amp; LexBux are{' '}
            <strong>safely saved</strong>.
          </div>
        )}

        {hasUnfinishedGoal ? (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-emerald-400 to-green-600 px-4 py-3 text-sm font-extrabold text-white shadow-[0_3px_0_#15803d] transition-transform active:translate-y-0.5"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Keep Playing</span>
            </button>
            <button
              type="button"
              onClick={onConfirmExit}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-bold text-slate-200 hover:bg-slate-700"
            >
              <Home className="h-4 w-4" />
              <span>Save &amp; Exit Anyway</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onConfirmExit}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-emerald-400 to-green-600 px-4 py-3 text-sm font-extrabold text-white shadow-[0_3px_0_#15803d] transition-transform active:translate-y-0.5"
            >
              <Home className="h-4 w-4" />
              <span>Save &amp; Back to Lobby</span>
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="w-full cursor-pointer rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-extrabold text-white hover:bg-slate-700"
            >
              Keep Playing
            </button>
          </div>
        )}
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
          Start a New Game?
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-slate-300">
          All current saved progress (
          <strong className="text-white">
            {rankName} ★{state.star}
          </strong>
          , <strong className="text-amber-300">{state.coins} LexBux</strong>, outfits, Until
          evolutions, daily missions <strong className="text-emerald-300">{state.dailyCount}/10</strong>,
          and Daily Streak) will be <strong className="text-rose-300">permanently reset</strong>.
        </p>

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="w-full cursor-pointer rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-extrabold text-white transition-colors hover:bg-slate-700"
          >
            Cancel, Keep My Progress
          </button>
          <button
            type="button"
            onClick={onConfirmReset}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-rose-500 to-red-600 px-4 py-3 text-sm font-extrabold text-white shadow-[0_3px_0_#991b1b] transition-transform hover:brightness-105 active:translate-y-0.5"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Yes, Reset &amp; Start Fresh</span>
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
          Leave the Game?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-200">
          Are you sure you want to return to the lobby? Your progress is saved automatically.
        </p>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onContinuePlaying}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 px-4 py-3 text-sm font-extrabold text-slate-950 shadow-[0_3px_0_#047857] transition-transform hover:brightness-105 active:translate-y-0.5"
          >
            <Play className="h-4 w-4 fill-slate-950" />
            <span>Keep Playing</span>
          </button>
          <button
            type="button"
            onClick={onExitToMenu}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-extrabold text-slate-200 transition-colors hover:bg-rose-600 hover:text-white"
          >
            <Home className="h-4 w-4" />
            <span>Exit to Main Lobby</span>
          </button>
        </div>
      </div>
    </div>
  );
};

/* ==================== BILINGUAL LEARNING CARD MODAL (FURNITURE / ANIMALS / NPCS) ==================== */
interface LearningCardModalProps {
  card: LearningCardData | null;
  onSpeak: (text: string, voiceProfile?: VoiceProfileId) => void;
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
            onClick={() => onSpeak(`${card.titleEn}. ${card.sentenceEn}`, card.voiceProfile)}
            className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-sky-400 to-blue-600 px-3 py-2.5 text-xs font-extrabold text-white shadow-[0_3px_0_#1e40af] transition-transform active:translate-y-0.5 sm:text-sm"
          >
            <Volume2 className="h-4 w-4" />
            <span>Listen (EN)</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 cursor-pointer rounded-xl bg-slate-800 px-3 py-2.5 text-xs font-extrabold text-white hover:bg-slate-700 sm:text-sm"
          >
            Keep Exploring
          </button>
        </div>
      </div>
    </div>
  );
};

/* ==================== INTERACTIVE 2-WAY NPC CHAT MODAL ==================== */
export interface NpcChatSession {
  npcId: string;
  profile: RoamingNpcProfile;
  conversation: RoamingNpcConversation;
  meetingNumber: number;
  regionTag: string;
}

interface NpcChatModalProps {
  session: NpcChatSession | null;
  playerDisplayName?: string;
  onCompleteExchange: () => number;
  onClose: () => void;
}

export const NpcChatModal: React.FC<NpcChatModalProps> = ({
  session,
  playerDisplayName = 'Explorer',
  onCompleteExchange,
  onClose,
}) => {
  const [selectedOption, setSelectedOption] = useState<NpcReplyOption | null>(null);
  const [phase, setPhase] = useState<'awaiting_reply' | 'kenzo_speaking' | 'npc_replied'>(
    'awaiting_reply',
  );
  const [bonusEarned, setBonusEarned] = useState(0);
  const cancelVoiceRef = useRef<(() => void) | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const clearPendingVoice = () => {
    if (cancelVoiceRef.current) {
      cancelVoiceRef.current();
      cancelVoiceRef.current = null;
    }
  };

  useEffect(() => {
    clearPendingVoice();
    if (!session) {
      setSelectedOption(null);
      setPhase('awaiting_reply');
      setBonusEarned(0);
      return;
    }

    setSelectedOption(null);
    setPhase('awaiting_reply');
    setBonusEarned(0);

    VoiceMgr.speak(session.conversation.npcPromptEn, 'en-US', {
      interrupt: true,
      voiceProfile: session.profile.voiceProfile,
    });

    return () => {
      clearPendingVoice();
      VoiceMgr.stop();
    };
  }, [session]);

  useEffect(() => {
    if (!session) return;
    const timer = window.setTimeout(() => {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [session, phase, selectedOption]);

  if (!session) return null;

  const { profile, conversation, meetingNumber, regionTag } = session;

  const handleSelectReply = (option: NpcReplyOption) => {
    if (phase !== 'awaiting_reply') return;
    AudioMgr.playSFX('click');
    clearPendingVoice();

    setSelectedOption(option);
    setPhase('kenzo_speaking');

    cancelVoiceRef.current = VoiceMgr.speak(option.kenzoEn, 'en-US', {
      interrupt: true,
      voiceProfile: 'kenzo',
      postEndDelayMs: 320,
      fallbackTimeoutMs: 4200,
      onComplete: () => {
        cancelVoiceRef.current = null;
        setPhase('npc_replied');
        const bonus = onCompleteExchange();
        setBonusEarned(bonus);
        VoiceMgr.speak(option.npcReplyEn, 'en-US', {
          interrupt: false,
          voiceProfile: profile.voiceProfile,
        });
      },
    });
  };

  const handleReplayLine = (text: string, voiceProfile: VoiceProfileId) => {
    AudioMgr.playSFX('click');
    VoiceMgr.speak(text, 'en-US', {
      interrupt: true,
      voiceProfile,
    });
  };

  const handleCloseClick = () => {
    clearPendingVoice();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/65 p-2.5 backdrop-blur-[2px] sm:items-center sm:p-4">
      <div className="flex max-h-[86dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-sky-400/60 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2.5 border-b border-slate-800 bg-slate-950/90 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-black text-white shadow-inner"
              style={{ backgroundColor: profile.accentColor }}
            >
              <MessageCircle className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="truncate font-[var(--font-display)] text-base font-bold text-white sm:text-lg">
                  {profile.name}
                </h2>
                <span className="shrink-0 text-[10px] font-extrabold text-amber-300">
                  · Chat #{meetingNumber}
                </span>
              </div>
              <p className="truncate text-[11px] font-semibold text-slate-400">
                {profile.roleLabel} · {regionTag} · {conversation.topicId}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCloseClick}
            aria-label="Close Chat"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-slate-800 text-slate-200 hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Conversation Thread */}
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3.5">
          {/* Step 1: NPC Greeting / Question Bubble */}
          <div className="flex flex-col items-start">
            <div className="w-[92%] rounded-2xl rounded-tl-sm border border-slate-700/80 bg-slate-950/95 p-3.5 shadow-sm">
              <div className="mb-1 flex items-center justify-between gap-2">
                <span
                  className="text-[11px] font-extrabold tracking-wide uppercase"
                  style={{ color: profile.accentColor }}
                >
                  {profile.name}
                </span>
                <button
                  type="button"
                  onClick={() => handleReplayLine(conversation.npcPromptEn, profile.voiceProfile)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-[10px] font-extrabold text-sky-200 transition-colors hover:bg-slate-700"
                >
                  <Volume2 className="h-3 w-3" />
                  <span>Replay</span>
                </button>
              </div>
              <p className="text-sm leading-snug font-bold text-white sm:text-[15px]">
                &ldquo;{conversation.npcPromptEn}&rdquo;
              </p>
              <p className="mt-1 text-xs leading-snug text-slate-400">
                {conversation.npcPromptId}
              </p>
            </div>
          </div>

          {/* Step 2: Reply Choices for Local Player */}
          {phase === 'awaiting_reply' && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between px-0.5">
                <span className="text-[11px] font-extrabold tracking-wide text-sky-300 uppercase">
                  {playerDisplayName} (You) — Choose Your Reply:
                </span>
                <span className="text-[10px] font-semibold text-slate-400">Tap to reply</span>
              </div>

              <div className="space-y-2">
                {conversation.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectReply(opt)}
                    className="group flex w-full cursor-pointer flex-col items-start rounded-xl border border-sky-500/45 bg-gradient-to-br from-sky-950/80 to-slate-950 px-3.5 py-2.5 text-left transition-all hover:border-sky-400 hover:bg-sky-900/40 active:scale-[0.99]"
                  >
                    <span className="text-sm leading-snug font-extrabold text-white group-hover:text-sky-200">
                      &ldquo;{opt.kenzoEn}&rdquo;
                    </span>
                    <span className="mt-0.5 text-[11px] font-medium text-amber-200/90">
                      ID: {opt.kenzoId}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 3A: Player (You) Selected Reply Bubble */}
          {selectedOption && (
            <div className="flex flex-col items-end">
              <div className="w-[92%] rounded-2xl rounded-tr-sm border border-sky-400/60 bg-gradient-to-br from-blue-600/30 to-sky-950/90 p-3.5 shadow-sm">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide text-sky-300 uppercase">
                    <span>{playerDisplayName} (You)</span>
                    {phase === 'kenzo_speaking' && (
                      <span className="animate-pulse text-[10px] font-bold text-amber-300 normal-case">
                        · Speaking...
                      </span>
                    )}
                  </span>
                  <button
                    type="button"
                    disabled={phase === 'kenzo_speaking'}
                    onClick={() => handleReplayLine(selectedOption.kenzoEn, 'kenzo')}
                    className={`inline-flex items-center gap-1 rounded-lg bg-sky-500/20 px-2 py-1 text-[10px] font-extrabold text-sky-100 transition-colors ${
                      phase === 'kenzo_speaking'
                        ? 'cursor-not-allowed opacity-50'
                        : 'cursor-pointer hover:bg-sky-500/35'
                    }`}
                  >
                    <Volume2 className="h-3 w-3" />
                    <span>Replay</span>
                  </button>
                </div>
                <p className="text-sm leading-snug font-bold text-white sm:text-[15px]">
                  &ldquo;{selectedOption.kenzoEn}&rdquo;
                </p>
                <p className="mt-1 text-xs leading-snug text-sky-100/80">
                  {selectedOption.kenzoId}
                </p>
              </div>
            </div>
          )}

          {/* Step 3B: NPC Warm Follow-up Bubble */}
          {phase === 'npc_replied' && selectedOption && (
            <div className="flex flex-col items-start">
              <div className="w-[92%] rounded-2xl rounded-tl-sm border border-emerald-400/50 bg-slate-950/95 p-3.5 shadow-sm">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span
                    className="text-[11px] font-extrabold tracking-wide uppercase"
                    style={{ color: profile.accentColor }}
                  >
                    {profile.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleReplayLine(selectedOption.npcReplyEn, profile.voiceProfile)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-[10px] font-extrabold text-emerald-200 transition-colors hover:bg-slate-700"
                  >
                    <Volume2 className="h-3 w-3" />
                    <span>Replay</span>
                  </button>
                </div>
                <p className="text-sm leading-snug font-bold text-white sm:text-[15px]">
                  &ldquo;{selectedOption.npcReplyEn}&rdquo;
                </p>
                <p className="mt-1 text-xs leading-snug text-emerald-200/85">
                  {selectedOption.npcReplyId}
                </p>
              </div>
            </div>
          )}

          {/* First Daily Chat Bonus Notification */}
          {phase === 'npc_replied' && bonusEarned > 0 && (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-amber-400/60 bg-amber-500/15 px-3 py-2 text-xs font-extrabold text-amber-200">
              <Sparkles className="h-4 w-4 shrink-0 text-amber-300" />
              <Coins className="h-4 w-4 shrink-0 text-amber-400" />
              <span>+{bonusEarned} LexBux · First Daily Chat Bonus!</span>
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Footer Action */}
        <div className="shrink-0 border-t border-slate-800 bg-slate-950/90 px-4 py-3">
          {phase === 'npc_replied' ? (
            <button
              type="button"
              onClick={handleCloseClick}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-emerald-500 to-emerald-600 px-4 py-3 text-sm font-extrabold text-white shadow-[0_3px_0_#047857] transition-transform hover:brightness-105 active:translate-y-0.5"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Done Talking</span>
            </button>
          ) : phase === 'kenzo_speaking' ? (
            <div className="flex items-center justify-center gap-2 py-1.5 text-xs font-bold text-sky-300">
              <Volume2 className="h-4 w-4 animate-pulse" />
              <span>
                {playerDisplayName} (You) is replying to {profile.name}...
              </span>
            </div>
          ) : (
            <p className="text-center text-[11px] font-semibold text-slate-400">
              Choose an English reply above to practice two-way conversation!
            </p>
          )}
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
                Completed: {doneCount}/{WORLD_QUESTS.length} · Explore buildings, vehicles &amp;
                animals!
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
          <RankSummaryCard
            completedMainMissions={state.completedMainMissions}
            star={state.star}
          />

          {(() => {
            const nextMission = getNextActiveMission(state.completedMissionIds ?? []);
            if (!nextMission) {
              return (
                <div className="rounded-xl border border-amber-400/50 bg-amber-500/12 p-3.5">
                  <div className="text-[11px] font-extrabold text-amber-300">
                    100/100 UNIQUE MISSIONS COMPLETE
                  </div>
                  <p className="mt-1 text-xs text-amber-100">
                    All 100 unique missions across NOOB, EXPLORER, ADVENTURER, and PRO are mastered!
                  </p>
                </div>
              );
            }
            const catStyle = MISSION_CATEGORY_META[nextMission.category];
            return (
              <div className="rounded-xl border border-sky-400/50 bg-sky-950/35 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="font-[var(--font-mono)] text-xs font-black text-sky-300">
                      ACTIVE MISSION #{nextMission.id}/100
                    </span>
                    <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-extrabold ${catStyle.badgeClass}`}>
                      {catStyle.label}
                    </span>
                  </div>
                  <span className="font-[var(--font-mono)] text-xs font-extrabold text-amber-300">
                    +{nextMission.rewardCoins} 🪙
                  </span>
                </div>
                <h3 className="mt-1 text-sm font-extrabold text-white">{nextMission.title}</h3>
                <p className="mt-0.5 text-xs text-sky-100">{nextMission.instruction}</p>
                <div className="mt-1 text-[11px] font-bold text-slate-300">
                  Target: <span className="text-amber-200">{nextMission.npcName}</span>
                </div>
              </div>
            );
          })()}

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
                          <Check className="h-3 w-3" /> Done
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
