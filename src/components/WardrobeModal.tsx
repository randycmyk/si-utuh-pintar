import React, { useState } from 'react';
import {
  Check,
  Coins,
  Heart,
  Palette,
  RotateCw,
  Scissors,
  Shield,
  Shirt,
  ShoppingBag,
  Smile,
  Sparkles,
  User,
  X,
  Zap,
} from 'lucide-react';
import {
  STARTER_BODY_OPTIONS,
  STARTER_FACE_OPTIONS,
  STARTER_HAIR_COLORS,
  STARTER_HAIR_OPTIONS,
  STARTER_OUTFIT_COMBOS,
  sanitizeStarterFields,
} from '../data/starterAvatar';
import {
  EquippedLoadout,
  PersistedGameState,
  SHOP_CATALOG,
  SHOP_CATEGORY_LABELS,
  ShopItemId,
} from '../types/game';
import { AudioMgr } from '../utils/audio';
import { computeActiveBuffs } from '../utils/buffs';
import { getLocalPlayer } from '../utils/storage';
import { LobbyAvatar3D } from './LobbyAvatar3D';
import { ShopItemIcon } from './ShopItemIcon';

export type StarterTabId = 'body' | 'hair' | 'outfit' | 'face';

interface StarterStyleEditorProps {
  appearance: EquippedLoadout;
  onUpdateAvatarAppearance: (patch: Partial<EquippedLoadout>) => void;
  onConfirmStyle?: () => void;
  title?: string;
  compact?: boolean;
}

export const StarterStyleEditor: React.FC<StarterStyleEditorProps> = ({
  appearance,
  onUpdateAvatarAppearance,
  onConfirmStyle,
  title = 'Starter Character Style',
  compact = false,
}) => {
  const [starterTab, setStarterTab] = useState<StarterTabId>('body');
  const starterFields = sanitizeStarterFields(appearance);

  return (
    <div className="rounded-xl border border-slate-700/80 bg-slate-950/75 p-2.5 sm:p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Palette className="h-3.5 w-3.5 text-sky-300" />
          <h2 className="text-[11.5px] font-bold tracking-wide text-white sm:text-xs">{title}</h2>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="rounded bg-emerald-500/18 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-300">
            Free Starter Pack
          </span>
          {onConfirmStyle && (
            <button
              type="button"
              onClick={onConfirmStyle}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-sky-400/60 bg-sky-500/20 px-2 py-0.5 text-[10px] font-extrabold text-sky-100 transition-colors hover:bg-sky-500/35 active:scale-95"
            >
              <Check className="h-3 w-3" />
              <span>Save Look</span>
            </button>
          )}
        </div>
      </div>

      {/* 4 Category Tabs */}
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
              onClick={() => {
                AudioMgr.playSFX('click');
                setStarterTab(tab.id);
              }}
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
              (appearance.body === 'body_standard' || !appearance.body) &&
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
              const isSelected = appearance.hair === null && starterFields.starterHair === opt.id;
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
                  appearance.hair === null &&
                  starterFields.starterHairColor.toUpperCase() === c.hex.toUpperCase();
                return (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.label}
                    aria-label={`Hair color ${c.label}`}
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
        <div
          className={`mt-2 grid grid-cols-2 gap-1.5 ${compact ? 'sm:grid-cols-3' : 'sm:grid-cols-3'}`}
        >
          {STARTER_OUTFIT_COMBOS.map((combo) => {
            const isSelected =
              (appearance.outfit === 'outfit_classic' || !appearance.outfit) &&
              (appearance.pants === 'pants_navy' || !appearance.pants) &&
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
            const isSelected = appearance.face === null && starterFields.starterFace === opt.id;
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
  );
};

/* ==================== DEDICATED WARDROBE / AVATAR MODAL ==================== */
interface WardrobeModalProps {
  open: boolean;
  state: PersistedGameState;
  onClose: () => void;
  onUpdateAvatarAppearance: (patch: Partial<EquippedLoadout>) => void;
  onToggleEquip: (id: ShopItemId) => void;
  onOpenShop: () => void;
}

type WardrobeSectionTab = 'starter' | 'owned';

export const WardrobeModal: React.FC<WardrobeModalProps> = ({
  open,
  state,
  onClose,
  onUpdateAvatarAppearance,
  onToggleEquip,
  onOpenShop,
}) => {
  const [activeTab, setActiveTab] = useState<WardrobeSectionTab>('starter');
  const [viewSide, setViewSide] = useState<'front' | 'back'>('front');
  const [rotateNonce, setRotateNonce] = useState(0);

  if (!open) return null;

  const localPlayer = getLocalPlayer(state);
  const appearance = localPlayer.avatarAppearance;
  const activeBuffs = computeActiveBuffs(appearance, state.rankIndex);

  const ownedShopItems = SHOP_CATALOG.filter(
    (item) => Boolean(item.isDefaultFree) || state.ownedItems.includes(item.id),
  );
  const purchasedItemsCount = ownedShopItems.filter((item) => !item.isDefaultFree).length;

  const handleFlipView = () => {
    AudioMgr.playSFX('click');
    setViewSide((prev) => (prev === 'front' ? 'back' : 'front'));
    setRotateNonce((n) => n + 1);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-2.5 backdrop-blur-sm sm:p-4">
      <div className="flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-violet-400/40 bg-slate-900 p-3.5 shadow-2xl sm:p-5">
        {/* Header */}
        <div className="mb-2.5 flex shrink-0 items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-400/45 bg-violet-500/20 text-violet-200">
              <Shirt className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-[var(--font-display)] text-lg font-bold text-white sm:text-xl">
                Wardrobe &amp; Avatar Customizer
              </h2>
              <p className="truncate text-[11px] font-semibold text-slate-400 sm:text-xs">
                Switch starter looks or equip your owned LexBux Shop gear anytime
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Wardrobe"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-slate-800 text-slate-200 hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Active Buffs Bar */}
        <div className="mb-2.5 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-slate-800 bg-slate-950 px-3 py-1.5 text-[11px] font-bold">
          <span className="text-slate-400">Active Buffs:</span>
          <span className="inline-flex items-center gap-1 text-amber-300">
            <Coins className="h-3.5 w-3.5" />+{activeBuffs.coinBonusPct}% LexBux
          </span>
          <span className="inline-flex items-center gap-1 text-rose-300">
            <Heart className="h-3.5 w-3.5" />
            {activeBuffs.maxHearts} Hearts
          </span>
          <span className="inline-flex items-center gap-1 text-emerald-300">
            <Zap className="h-3.5 w-3.5" />+{activeBuffs.speedBonusPct}% Speed
          </span>
          <span className="inline-flex items-center gap-1 text-sky-300">
            <Shield className="h-3.5 w-3.5" />
            {activeBuffs.hasMistakeShield ? '1x Shield' : 'No Shield'}
          </span>
        </div>

        {/* Main Body: 3D Avatar Preview (Left/Top) + Customization Controls (Right/Bottom) */}
        <div className="flex min-h-0 flex-1 flex-col gap-3 md:grid md:grid-cols-12 md:gap-4">
          {/* Live 3D Avatar Preview */}
          <div className="flex shrink-0 flex-col justify-between rounded-2xl border border-slate-800 bg-slate-950/90 p-2.5 md:col-span-5 md:p-3">
            <div className="relative flex items-center justify-center overflow-hidden rounded-xl bg-[radial-gradient(ellipse_at_center,rgba(139,92,246,0.18)_0%,rgba(15,23,42,0.68)_72%)]">
              <LobbyAvatar3D
                loadout={appearance}
                rankIndex={state.rankIndex}
                displayName={localPlayer.displayName}
                showUntil
                viewSide={viewSide}
                rotateNonce={rotateNonce}
                hideHint
                className="h-[190px] w-full sm:h-[220px] md:h-[300px]"
              />
              <span className="pointer-events-none absolute top-2 left-2.5 rounded-md bg-slate-950/80 px-2 py-0.5 text-[10.5px] font-bold text-violet-200">
                {localPlayer.displayName}
              </span>
              <button
                type="button"
                onClick={handleFlipView}
                aria-label="Rotate avatar front or back"
                className="absolute right-2 bottom-2 inline-flex cursor-pointer items-center gap-1 rounded-lg border border-sky-400/50 bg-slate-950/90 px-2.5 py-1 text-[10.5px] font-extrabold text-sky-100 shadow-md transition-colors hover:bg-sky-600/80 active:scale-95"
              >
                <RotateCw className="h-3 w-3 shrink-0" />
                <span>{viewSide === 'front' ? 'Rotate Back' : 'View Front'}</span>
              </button>
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-slate-300">
              <span className="truncate font-semibold">
                Owned Shop Items:{' '}
                <strong className="font-[var(--font-mono)] text-amber-300">
                  {purchasedItemsCount}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  AudioMgr.playSFX('click');
                  onClose();
                  onOpenShop();
                }}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-500/18 px-2.5 py-1 text-[11px] font-extrabold text-amber-200 transition-colors hover:bg-amber-500/28"
              >
                <ShoppingBag className="h-3 w-3" />
                <span>LexBux Shop</span>
              </button>
            </div>
          </div>

          {/* Right Panel: Mode Tabs + Starter Editor / Owned Items Grid */}
          <div className="flex min-h-0 flex-1 flex-col md:col-span-7">
            <div
              role="tablist"
              aria-label="Wardrobe Sections"
              className="mb-2.5 grid shrink-0 grid-cols-2 gap-1.5 rounded-xl bg-slate-950 p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'starter'}
                onClick={() => {
                  AudioMgr.playSFX('click');
                  setActiveTab('starter');
                }}
                className={`flex min-h-[36px] cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition-colors ${
                  activeTab === 'starter'
                    ? 'bg-violet-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <Palette className="h-3.5 w-3.5" />
                <span>Starter Style (Free)</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'owned'}
                onClick={() => {
                  AudioMgr.playSFX('click');
                  setActiveTab('owned');
                }}
                className={`flex min-h-[36px] cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition-colors ${
                  activeTab === 'owned'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Owned Gear ({ownedShopItems.length})</span>
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
              {activeTab === 'starter' ? (
                <div className="space-y-2.5">
                  <StarterStyleEditor
                    appearance={appearance}
                    onUpdateAvatarAppearance={onUpdateAvatarAppearance}
                    title="Basic Starter Appearance"
                  />
                  <p className="px-1 text-[11px] leading-relaxed text-slate-400">
                    Tip: Choosing a starter Hair, Body, Face, or Outfit switches that slot to the
                    free starter style. Switch to the <strong className="text-amber-300">Owned Gear</strong>{' '}
                    tab anytime to re-equip your LexBux Shop items!
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {purchasedItemsCount === 0 && (
                    <div className="rounded-xl border border-amber-400/35 bg-amber-950/25 px-3 py-2.5 text-xs text-amber-100">
                      You currently have your 4 default starter gear items. Earn LexBux from English
                      missions to unlock hats, wings, outfits, and mythical effects in the{' '}
                      <strong>LexBux Shop</strong>!
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {ownedShopItems.map((item) => {
                      const isEquipped = appearance[item.category] === item.id;
                      return (
                        <div
                          key={item.id}
                          className={`flex flex-col justify-between rounded-xl border p-2.5 text-center transition-colors ${
                            isEquipped
                              ? 'border-emerald-400 bg-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                              : 'border-slate-800 bg-slate-950/85'
                          }`}
                        >
                          <div className="flex flex-col items-center">
                            <span className="text-[9.5px] font-bold tracking-wide text-slate-400 uppercase">
                              {SHOP_CATEGORY_LABELS[item.category]}
                            </span>
                            <div className="mt-1 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 p-1">
                              <ShopItemIcon id={item.id} className="h-9 w-9" />
                            </div>
                            <div className="mt-1.5 text-xs leading-tight font-extrabold text-white">
                              {item.name}
                            </div>
                            <div className="mt-0.5 text-[10px] font-bold text-emerald-300">
                              {item.buffLabel}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              AudioMgr.playSFX('click');
                              onToggleEquip(item.id);
                            }}
                            className={`mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-extrabold transition-colors active:scale-95 ${
                              isEquipped
                                ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                                : 'bg-blue-600 text-white hover:bg-blue-500'
                            }`}
                          >
                            {isEquipped ? (
                              <>
                                <Check className="h-3 w-3 shrink-0" />
                                <span>{item.isDefaultFree ? 'Default On' : 'Equipped'}</span>
                              </>
                            ) : (
                              <span>Equip</span>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <button
          type="button"
          onClick={onClose}
          className="mt-3 w-full shrink-0 cursor-pointer rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 px-4 py-2.5 text-sm font-extrabold text-slate-950 shadow-[0_3px_0_#047857] transition-transform hover:brightness-105 active:translate-y-0.5"
        >
          Done &amp; Save Avatar
        </button>
      </div>
    </div>
  );
};
