import { PersistedGameState, RANKS, WorldRegionId } from '../types/game';

export type RegionMissionStatus = 'done' | 'active' | 'todo';

export interface RegionMissionInfo {
  id: string;
  title: string;
  subtitle: string;
  typeLabel: 'Misi Utama' | 'World Quest' | 'Eksplorasi' | 'Target';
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
  const completed = state.completedMainMissions;
  const hasQuest = (qId: PersistedGameState['completedWorldQuests'][number]) =>
    state.completedWorldQuests.includes(qId);

  if (regionId === 'spawn_island') {
    const bridgeDone = state.bridgeRepaired || completed >= 1;
    const noobTierDone = completed >= 25;
    const wrenchDone = hasQuest('wrench_to_bob');

    return [
      {
        id: 'si_bridge',
        title: 'Repair the Signal Bridge',
        subtitle: 'Bicara dengan Officer Bob di sisi timur pulau (Misi Utama #1 · 10 Lesson).',
        typeLabel: 'Misi Utama',
        status: bridgeDone ? 'done' : 'active',
        progressText: bridgeDone
          ? '10/10'
          : state.missionInProgress || state.activeLessonIdx > 0
            ? `Lesson ${state.activeLessonIdx + 1}/10`
            : 'Siap dimulai',
      },
      {
        id: 'si_wrench',
        title: 'Bring a Wrench to Officer Bob',
        subtitle: 'Masuk ke Rumahmu, ambil Wrench, lalu serahkan ke Officer Bob (Hadiah LexBux).',
        typeLabel: 'World Quest',
        status: wrenchDone ? 'done' : state.heldItem === 'wrench' ? 'active' : 'todo',
        progressText: wrenchDone ? 'Selesai' : state.heldItem === 'wrench' ? 'Sedang dibawa' : undefined,
      },
      {
        id: 'si_chest',
        title: 'Open Explorer Treasure Chest',
        subtitle: 'Temukan peti harta karun dekat Town Market untuk bonus LexBux.',
        typeLabel: 'Eksplorasi',
        status: state.chestOpened ? 'done' : 'todo',
      },
      {
        id: 'si_patrol',
        title: 'Capai Rank EXPLORER (25 Misi Utama)',
        subtitle: 'Selesaikan 25 Misi Utama Bahasa Inggris untuk naik ke Rank EXPLORER & membuka Emerald River.',
        typeLabel: 'Misi Utama',
        status: noobTierDone ? 'done' : bridgeDone ? 'active' : 'todo',
        progressText: `${Math.min(completed, 25)}/25 Misi`,
      },
    ];
  }

  if (regionId === 'emerald_river') {
    const bikeDone = hasQuest('bike_to_school');
    const boatDone = hasQuest('boat_to_east_island');
    const horseDone = hasQuest('feed_horse_apple');
    const explorerTierDone = completed >= 50;

    return [
      {
        id: 'er_bike',
        title: 'Ride the Bicycle to Smart School',
        subtitle: 'Naiki Sepeda di dekat Rumah dan kayuh hingga gerbang Smart School.',
        typeLabel: 'World Quest',
        status: bikeDone ? 'done' : state.ridingVehicle === 'bicycle' ? 'active' : 'todo',
      },
      {
        id: 'er_boat',
        title: 'Take the Boat to East Island',
        subtitle: 'Naiki Perahu Kayu di Boat Pier lalu seberangi sungai menuju East Island.',
        typeLabel: 'World Quest',
        status: boatDone ? 'done' : state.ridingVehicle === 'boat' ? 'active' : 'todo',
      },
      {
        id: 'er_horse',
        title: 'Feed an Apple to the Horse',
        subtitle: 'Bawa Apple merah dan berikan kepada Horse di padang rumput East Island.',
        typeLabel: 'World Quest',
        status: horseDone ? 'done' : state.heldItem === 'apple' ? 'active' : 'todo',
      },
      {
        id: 'er_patrol',
        title: 'Capai Rank ADVENTURER (50 Misi Utama)',
        subtitle: 'Selesaikan total 50 Misi Utama Bahasa Inggris untuk naik ke Rank ADVENTURER & membuka Metro Smart Town.',
        typeLabel: 'Misi Utama',
        status: explorerTierDone ? 'done' : completed >= 25 ? 'active' : 'todo',
        progressText: `${Math.min(completed, 50)}/50 Misi`,
      },
    ];
  }

  if (regionId === 'metro_town') {
    const appleTeacherDone = hasQuest('apple_to_teacher');
    const bookMarketDone = hasQuest('book_to_market');
    const shopDone = state.ownedItems.length > 4;
    const adventurerTierDone = completed >= 75;

    return [
      {
        id: 'mt_apple',
        title: 'Give an Apple to Ms. Clara',
        subtitle: 'Ambil Apple di Town Market lalu antarkan ke Ms. Clara di dalam Smart School.',
        typeLabel: 'World Quest',
        status: appleTeacherDone ? 'done' : state.heldItem === 'apple' ? 'active' : 'todo',
      },
      {
        id: 'mt_book',
        title: 'Deliver Blue Book to Shopkeeper Luna',
        subtitle: 'Ambil Blue Book di Smart School dan serahkan ke Shopkeeper Luna di Town Market.',
        typeLabel: 'World Quest',
        status: bookMarketDone ? 'done' : state.heldItem === 'blue_book' ? 'active' : 'todo',
      },
      {
        id: 'mt_shop',
        title: 'Upgrade Gear di LexBux Shop',
        subtitle: 'Beli dan pakai minimal 1 perlengkapan baru di LexBux Shop.',
        typeLabel: 'Eksplorasi',
        status: shopDone ? 'done' : 'active',
        progressText: `${Math.max(0, state.ownedItems.length - 4)} Item Dibeli`,
      },
      {
        id: 'mt_dialogue',
        title: 'Capai Rank PRO (75 Misi Utama)',
        subtitle: 'Selesaikan total 75 Misi Utama untuk mencapai Rank PRO & membuka Sky Innovation Citadel.',
        typeLabel: 'Misi Utama',
        status: adventurerTierDone ? 'done' : completed >= 50 ? 'active' : 'todo',
        progressText: `${Math.min(completed, 75)}/75 Misi`,
      },
    ];
  }

  // sky_citadel (PRO: 75..100)
  const dailyDone = state.dailyCount >= 10 || state.dailyBonusClaimed;
  const allQuestsDone = state.completedWorldQuests.length >= 6;
  const proRankDone = completed >= 75;
  const grandChallengeDone = completed >= MAX_MAIN_MISSIONS;

  return [
    {
      id: 'sc_daily',
      title: 'Complete Daily Target (10/10)',
      subtitle: 'Selesaikan 10 misi harian dalam satu hari untuk bonus +100 LexBux & Streak.',
      typeLabel: 'Target',
      status: dailyDone ? 'done' : state.dailyCount > 0 ? 'active' : 'todo',
      progressText: `${Math.min(state.dailyCount, 10)}/10 Hari Ini`,
    },
    {
      id: 'sc_quests',
      title: 'Master All 6 Open-World Quests',
      subtitle: 'Selesaikan seluruh 6 misi eksplorasi benda, kendaraan, dan hewan di dunia 3D.',
      typeLabel: 'World Quest',
      status: allQuestsDone ? 'done' : state.completedWorldQuests.length > 0 ? 'active' : 'todo',
      progressText: `${state.completedWorldQuests.length}/6 Quests`,
    },
    {
      id: 'sc_until',
      title: 'Awaken Cyber Guardian Until v4.0',
      subtitle: 'Capai Rank PRO (75 Misi Utama) untuk membuka sayap hologram & Auto 1st-Word Hint.',
      typeLabel: 'Target',
      status: proRankDone ? 'done' : completed >= 50 ? 'active' : 'todo',
      progressText: RANKS[Math.min(state.rankIndex, RANKS.length - 1)],
    },
    {
      id: 'sc_grand',
      title: 'Grand Citadel Finale (100 Misi Utama)',
      subtitle: 'Tamatkan seluruh 100 Misi Utama Bahasa Inggris untuk menjadi Master SI UTUH PINTAR!',
      typeLabel: 'Misi Utama',
      status: grandChallengeDone ? 'done' : completed >= 75 ? 'active' : 'todo',
      progressText: `${Math.min(completed, MAX_MAIN_MISSIONS)}/${MAX_MAIN_MISSIONS} Misi`,
    },
  ];
}
