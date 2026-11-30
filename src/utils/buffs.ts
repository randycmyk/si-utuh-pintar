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
  const hat = getShopItem(equippedLoadout.hat);
  const outfit = getShopItem(equippedLoadout.outfit);
  const shoes = getShopItem(equippedLoadout.shoes);
  const accessory = getShopItem(equippedLoadout.accessory);

  const hatCoinBonusPct = hat?.coinBonusPct ?? 0;
  const untilCoinBonusPct = rankIndex >= 3 ? 25 : 0;
  const coinBonusPct = hatCoinBonusPct + untilCoinBonusPct;

  const extraHearts = outfit?.extraHearts ?? 0;
  const maxHearts = 3 + extraHearts;
  const speedBonusPct = shoes?.speedBonusPct ?? 0;
  const hasMistakeShield = (accessory?.mistakeShield ?? 0) > 0;

  // Until Passive Skills across 4 stages
  const untilEmergencyOnly = rankIndex === 0;
  const untilHintQuota = rankIndex >= 1 ? 2 : 1;
  const perfectMissionBonus = rankIndex >= 2 ? 15 : 0;
  const autoFirstWordHint = rankIndex >= 3;

  return {
    coinBonusPct,
    hatCoinBonusPct,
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
