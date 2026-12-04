import {
  ActiveBuffs,
  EquippedLoadout,
  SHOP_CATALOG,
  ShopItem,
  ShopItemId,
} from '../types/game';

export function getShopItem(id: ShopItemId | null): ShopItem | undefined {
  if (!id) return undefined;
  return SHOP_CATALOG.find((item) => item.id === id);
}

export function computeActiveBuffs(
  equippedLoadout: EquippedLoadout,
  rankIndex: number,
): ActiveBuffs {
  const equippedItems = [
    getShopItem(equippedLoadout.face),
    getShopItem(equippedLoadout.body),
    getShopItem(equippedLoadout.hair),
    getShopItem(equippedLoadout.hat),
    getShopItem(equippedLoadout.outfit),
    getShopItem(equippedLoadout.pants),
    getShopItem(equippedLoadout.shoes),
    getShopItem(equippedLoadout.accessory),
    getShopItem(equippedLoadout.backVfx),
    getShopItem(equippedLoadout.auraVfx),
  ].filter((item): item is ShopItem => Boolean(item));

  const gearCoinBonusPct = equippedItems.reduce((sum, item) => sum + (item.coinBonusPct ?? 0), 0);
  const untilCoinBonusPct = rankIndex >= 3 ? 25 : 0;
  const coinBonusPct = gearCoinBonusPct + untilCoinBonusPct;

  const extraHearts = equippedItems.reduce((sum, item) => sum + (item.extraHearts ?? 0), 0);
  const maxHearts = Math.min(10, 3 + extraHearts);
  const rawSpeedBonusPct = equippedItems.reduce((sum, item) => sum + (item.speedBonusPct ?? 0), 0);
  const speedBonusPct = Math.min(120, rawSpeedBonusPct);
  const hasMistakeShield = equippedItems.some((item) => (item.mistakeShield ?? 0) > 0);

  // Until Passive Skills across 4 stages
  const untilEmergencyOnly = rankIndex === 0;
  const untilHintQuota = rankIndex >= 1 ? 2 : 1;
  const perfectMissionBonus = rankIndex >= 2 ? 15 : 0;
  const autoFirstWordHint = rankIndex >= 3;

  return {
    coinBonusPct,
    hatCoinBonusPct: gearCoinBonusPct,
    untilCoinBonusPct,
    maxHearts,
    extraHearts,
    speedBonusPct,
    hasMistakeShield,
    untilHintQuota,
    untilEmergencyOnly,
    perfectMissionBonus,
    autoFirstWordHint,
  };
}

export function applyCoinMultiplier(baseCoins: number, coinBonusPct: number): number {
  if (coinBonusPct <= 0) return baseCoins;
  return Math.round(baseCoins * (1 + coinBonusPct / 100));
}
