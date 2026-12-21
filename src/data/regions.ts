import { MissionCategory, PersistedGameState, RANKS, WorldRegionId } from '../types/game';
import { getMissionsByRegion, getNextActiveMission } from './missions';

export type RegionMissionStatus = 'done' | 'active' | 'todo';

export interface RegionMissionInfo {
  id: string;
  title: string;
  subtitle: string;
  typeLabel: MissionCategory | 'Misi Utama' | 'World Quest' | 'Eksplorasi' | 'Target';
  status: RegionMissionStatus;
  progressText?: string;
}

export interface WorldRegionDef {
  id: WorldRegionId;
  order: number;
  name: string;
  shortBanner: string;
  rankIndex: number;
  rankName: (typeof RANKS)[number];
  englishTopic: string;
  descriptionId: string;
  unlockRequirementText: string;
  requiredMissions: number;
  accentFrom: string;
  accentTo: string;
  badgeColor: string;
  skyColor: string;
  fogColor: string;
  spawnX: number;
  spawnY: number;
}

export const MAX_MAIN_MISSIONS = 100;
export const MISSIONS_PER_RANK = 25;
export const MISSIONS_PER_STAR = 5;
export const DAILY_MAIN_MISSION_LIMIT = 10;

export function getLocalCalendarDateStr(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isDailyMainMissionLimitReached(
  dailyCount: number,
  dailyDate?: string,
  now = new Date(),
): boolean {
  if (dailyDate && dailyDate !== getLocalCalendarDateStr(now)) {
    return false;
  }
  return dailyCount >= DAILY_MAIN_MISSION_LIMIT;
}

export function getTimeUntilDailyReset(now = new Date()): {
  hours: number;
  minutes: number;
  labelEn: string;
  labelId: string;
} {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0,
  );
  const diffMs = Math.max(60_000, nextMidnight.getTime() - now.getTime());
  const totalMinutes = Math.ceil(diffMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return {
    hours,
    minutes,
    labelEn: `${hours}h ${minutes}m`,
    labelId: `${hours} jam ${minutes} menit`,
  };
}

export const WORLD_REGIONS: WorldRegionDef[] = [
  {
    id: 'spawn_island',
    order: 1,
    name: 'Spawn Valley',
    shortBanner: 'SPAWN VALLEY',
    rankIndex: 0,
    rankName: 'NOOB',
    englishTopic: 'Dasar sapaan, benda rumah, & pengenalan diri',
    descriptionId:
      'Lembah awal yang luas dengan alun-alun air mancur, gazebo kayu, taman bunga, rumahmu, sekolah, pasar, dan dermaga tepi air.',
    unlockRequirementText: 'Terbuka sejak awal permainan (0–24 Misi Utama · Rank NOOB)',
    requiredMissions: 0,
    accentFrom: '#10B981',
    accentTo: '#0EA5E9',
    badgeColor: '#34D399',
    skyColor: '#38BDF8',
    fogColor: '#7DD3FC',
    spawnX: 960,
    spawnY: 2160,
  },
  {
    id: 'emerald_river',
    order: 2,
    name: 'Explorer Ridge',
    shortBanner: 'EXPLORER RIDGE',
    rankIndex: 1,
    rankName: 'EXPLORER',
    englishTopic: 'Hewan, arah jalan, & transportasi',
    descriptionId:
      'Dataran tinggi hijau (Y=18) dengan tangga batu megah, jembatan kayu melintasi sungai biru, kincir angin berputar, kemah ekspedisi, dan mercusuar pandang.',
    unlockRequirementText: 'Selesaikan 25 Misi Utama untuk membuka Gerbang Energi EXPLORER',
    requiredMissions: 25,
    accentFrom: '#059669',
    accentTo: '#14B8A6',
    badgeColor: '#2DD4BF',
    skyColor: '#22D3EE',
    fogColor: '#67E8F9',
    spawnX: 1600,
    spawnY: -233,
  },
  {
    id: 'metro_town',
    order: 3,
    name: 'Adventurer Tech Plaza',
    shortBanner: 'TECH PLAZA',
    rankIndex: 2,
    rankName: 'ADVENTURER',
    englishTopic: 'Belanja, sekolah, & percakapan sehari-hari',
    descriptionId:
      'Distrik teknologi modern (Y=42) berplaza geometris bersih, kolam refleksi cahaya cyan, pilar energi modern, monumen bola dunia berputar, dan taman kristal.',
    unlockRequirementText: 'Selesaikan 50 Misi Utama untuk membuka Gerbang Energi ADVENTURER',
    requiredMissions: 50,
    accentFrom: '#2563EB',
    accentTo: '#06B6D4',
    badgeColor: '#38BDF8',
    skyColor: '#60A5FA',
    fogColor: '#93C5FD',
    spawnX: 1600,
    spawnY: -2300,
  },
  {
    id: 'sky_citadel',
    order: 4,
    name: 'PRO Golden Citadel',
    shortBanner: 'GOLDEN CITADEL',
    rankIndex: 3,
    rankName: 'PRO',
    englishTopic: 'Cerita petualangan, waktu, & kalimat kompleks',
    descriptionId:
      'Kompleks istana emas-putih megah di puncak tertinggi di atas awan (Y=75) dengan karpet merah panjang, pilar marmer berjajar, air mancur emas, dan balkon kehormatan!',
    unlockRequirementText: 'Selesaikan 75 Misi Utama untuk membuka Gerbang Energi PRO (Tamat di Misi ke-100)',
    requiredMissions: 75,
    accentFrom: '#D97706',
    accentTo: '#EAB308',
    badgeColor: '#FACC15',
    skyColor: '#818CF8',
    fogColor: '#A5B4FC',
    spawnX: 1600,
    spawnY: -4767,
  },
];

export const VALID_REGION_IDS: WorldRegionId[] = WORLD_REGIONS.map((r) => r.id);

export interface RankProgressBreakdown {
  completedMainMissions: number;
  rankIndex: number;
  star: number;
  missionsInStar: number;
  unlockedRegions: WorldRegionId[];
}

/**
 * Single source of truth for Rank, Star (1-5), and Region Unlocks.
 * Strictly derived ONLY from completedMainMissions (0..100):
 *  - 0..24  -> NOOB (★1..★5)       · Spawn Island
 *  - 25..49 -> EXPLORER (★1..★5)   · unlocks Emerald River & Farm
 *  - 50..74 -> ADVENTURER (★1..★5) · unlocks Metro Smart Town
 *  - 75..100 -> PRO (★1..★5)       · unlocks Sky Innovation Citadel (finishes at 100)
 */
export function computeRankFromMainMissions(rawCompleted: number): RankProgressBreakdown {
  const completedMainMissions =
    typeof rawCompleted === 'number' && Number.isFinite(rawCompleted)
      ? Math.max(0, Math.floor(rawCompleted))
      : 0;

  let rankIndex = 0;
  let star = 1;
  let missionsInStar = 0;

  if (completedMainMissions >= 75) {
    rankIndex = 3; // PRO (75..100)
    const offset = completedMainMissions - 75;
    star = Math.min(5, Math.floor(offset / MISSIONS_PER_STAR) + 1);
    missionsInStar = completedMainMissions >= MAX_MAIN_MISSIONS ? MISSIONS_PER_STAR : offset % MISSIONS_PER_STAR;
  } else if (completedMainMissions >= 50) {
    rankIndex = 2; // ADVENTURER (50..74)
    const offset = completedMainMissions - 50;
    star = Math.floor(offset / MISSIONS_PER_STAR) + 1;
    missionsInStar = offset % MISSIONS_PER_STAR;
  } else if (completedMainMissions >= 25) {
    rankIndex = 1; // EXPLORER (25..49)
    const offset = completedMainMissions - 25;
    star = Math.floor(offset / MISSIONS_PER_STAR) + 1;
    missionsInStar = offset % MISSIONS_PER_STAR;
  } else {
    rankIndex = 0; // NOOB (0..24)
    star = Math.floor(completedMainMissions / MISSIONS_PER_STAR) + 1;
    missionsInStar = completedMainMissions % MISSIONS_PER_STAR;
  }

  const unlockedRegions = computeUnlockedRegions(completedMainMissions);

  return {
    completedMainMissions,
    rankIndex,
    star,
    missionsInStar,
    unlockedRegions,
  };
}

export interface RankTierInfo {
  rankIndex: number;
  rankName: (typeof RANKS)[number];
  minMissions: number;
  maxMissions: number;
  rangeLabel: string;
  zoneName: string;
  regionId: WorldRegionId;
  nextRankName: (typeof RANKS)[number] | null;
  nextRankAt: number;
  challengeDepthLabel: string;
  accentTextClass: string;
  badgeClass: string;
}

export const RANK_TIERS: RankTierInfo[] = [
  {
    rankIndex: 0,
    rankName: 'NOOB',
    minMissions: 0,
    maxMissions: 24,
    rangeLabel: 'Missions 0 – 24',
    zoneName: 'Spawn Valley',
    regionId: 'spawn_island',
    nextRankName: 'EXPLORER',
    nextRankAt: 25,
    challengeDepthLabel: '1 step/mission · Word Blocks',
    accentTextClass: 'text-emerald-300',
    badgeClass: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200',
  },
  {
    rankIndex: 1,
    rankName: 'EXPLORER',
    minMissions: 25,
    maxMissions: 49,
    rangeLabel: 'Missions 25 – 49',
    zoneName: 'Explorer Ridge',
    regionId: 'emerald_river',
    nextRankName: 'ADVENTURER',
    nextRankAt: 50,
    challengeDepthLabel: '2–3 steps/mission · Typing & Mic',
    accentTextClass: 'text-teal-300',
    badgeClass: 'border-teal-400/50 bg-teal-500/15 text-teal-200',
  },
  {
    rankIndex: 2,
    rankName: 'ADVENTURER',
    minMissions: 50,
    maxMissions: 74,
    rangeLabel: 'Missions 50 – 74',
    zoneName: 'Adventurer Tech Plaza',
    regionId: 'metro_town',
    nextRankName: 'PRO',
    nextRankAt: 75,
    challengeDepthLabel: '2–4 steps/mission · No-Spoiler Typing & Mic',
    accentTextClass: 'text-sky-300',
    badgeClass: 'border-sky-400/50 bg-sky-500/15 text-sky-200',
  },
  {
    rankIndex: 3,
    rankName: 'PRO',
    minMissions: 75,
    maxMissions: 100,
    rangeLabel: 'Missions 75 – 100',
    zoneName: 'PRO Golden Citadel',
    regionId: 'sky_citadel',
    nextRankName: null,
    nextRankAt: MAX_MAIN_MISSIONS,
    challengeDepthLabel: '3–5 steps/mission · Full Mastery',
    accentTextClass: 'text-amber-300',
    badgeClass: 'border-amber-400/60 bg-amber-500/18 text-amber-200',
  },
];

export interface NextRankProgress {
  completedMainMissions: number;
  rankIndex: number;
  currentRankName: (typeof RANKS)[number];
  nextRankName: (typeof RANKS)[number] | null;
  targetMissions: number;
  clampedCompleted: number;
  tierProgressPct: number;
  remainingMissions: number;
  isMaxRank: boolean;
  label: string;
}

export function getNextRankProgress(rawCompleted: number): NextRankProgress {
  const breakdown = computeRankFromMainMissions(rawCompleted);
  const completed = breakdown.completedMainMissions;
  const tier = RANK_TIERS[breakdown.rankIndex] ?? RANK_TIERS[0];
  const targetMissions = tier.nextRankAt;
  const clampedCompleted = Math.min(completed, targetMissions);
  const isMaxRank = tier.nextRankName === null;

  const span = Math.max(1, targetMissions - tier.minMissions);
  const earnedInTier = Math.max(0, Math.min(span, completed - tier.minMissions));
  const tierProgressPct = Math.round((earnedInTier / span) * 100);
  const remainingMissions = Math.max(0, targetMissions - completed);

  const label = isMaxRank
    ? `MAX RANK · Target: ${MAX_MAIN_MISSIONS} Missions`
    : `Next: ${tier.nextRankName} at ${targetMissions} Missions`;

  return {
    completedMainMissions: completed,
    rankIndex: breakdown.rankIndex,
    currentRankName: tier.rankName,
    nextRankName: tier.nextRankName,
    targetMissions,
    clampedCompleted,
    tierProgressPct,
    remainingMissions,
    isMaxRank,
    label,
  };
}

export function getRegionById(id: WorldRegionId): WorldRegionDef {
  return WORLD_REGIONS.find((r) => r.id === id) ?? WORLD_REGIONS[0];
}

export function getRegionForRank(rankIndex: number): WorldRegionDef {
  const clamped = Math.max(0, Math.min(WORLD_REGIONS.length - 1, rankIndex));
  return WORLD_REGIONS[clamped];
}

export function isRegionUnlockedByProgress(
  region: WorldRegionDef,
  completedMainMissions: number,
): boolean {
  if (region.id === 'spawn_island') return true;
  const safeCompleted =
    typeof completedMainMissions === 'number' && Number.isFinite(completedMainMissions)
      ? Math.max(0, Math.floor(completedMainMissions))
      : 0;
  return safeCompleted >= region.requiredMissions;
}

export function computeUnlockedRegions(completedMainMissions: number): WorldRegionId[] {
  return WORLD_REGIONS.filter((region) =>
    isRegionUnlockedByProgress(region, completedMainMissions),
  ).map((r) => r.id);
}

export function getRegionMissions(
  regionId: WorldRegionId,
  state: PersistedGameState,
): RegionMissionInfo[] {
  const completedIds = new Set(state.completedMissionIds ?? []);
  const activeNext = getNextActiveMission(state.completedMissionIds ?? []);
  const regionMissions = getMissionsByRegion(regionId);

  return regionMissions.map((m) => {
    const isDone = completedIds.has(m.id);
    const isActive = !isDone && activeNext?.id === m.id;
    return {
      id: `main_mission_${m.id}`,
      title: `#${m.id} · ${m.title}`,
      subtitle: `${m.instruction} (Target: ${m.npcName})`,
      typeLabel: m.category,
      status: isDone ? 'done' : isActive ? 'active' : 'todo',
      progressText: `+${m.rewardCoins} 🪙`,
    };
  });
}
