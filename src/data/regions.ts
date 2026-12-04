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

export const WORLD_REGIONS: WorldRegionDef[] = [
  {
    id: 'spawn_island',
    order: 1,
    name: 'Spawn Island',
    shortBanner: 'SPAWN ISLAND',
    rankIndex: 0,
    rankName: 'NOOB',
    englishTopic: 'Dasar sapaan, benda rumah, & pengenalan diri',
    descriptionId:
      'Pulau awal petualangan Kenzo & Until. Pelajari sapaan dasar bersama Officer Bob, jelajahi Kenzo’s House, dan perbaiki Signal Bridge!',
    unlockRequirementText: 'Terbuka sejak awal permainan (Rank NOOB)',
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
    name: 'Emerald River & Farm',
    shortBanner: 'EMERALD RIVER',
    rankIndex: 1,
    rankName: 'EXPLORER',
    englishTopic: 'Hewan, arah jalan, & transportasi',
    descriptionId:
      'Kawasan sungai zamrud dan padang ternak! Kendarai sepeda & perahu kayu, kenali suara hewan, serta kuasai kosakata arah jalan.',
    unlockRequirementText: 'Capai Rank EXPLORER atau selesaikan 3 Misi Utama',
    requiredMissions: 3,
    accentFrom: '#059669',
    accentTo: '#14B8A6',
    badgeColor: '#2DD4BF',
    skyColor: '#22D3EE',
    fogColor: '#67E8F9',
    spawnX: 1960,
    spawnY: 1800,
  },
  {
    id: 'metro_town',
    order: 3,
    name: 'Metro Smart Town',
    shortBanner: 'METRO TOWN',
    rankIndex: 2,
    rankName: 'ADVENTURER',
    englishTopic: 'Belanja, sekolah, & percakapan sehari-hari',
    descriptionId:
      'Pusat kota pintar dengan Smart School dan Town Market. Latih percakapan jual-beli dengan Shopkeeper Luna dan belajar di kelas Ms. Clara!',
    unlockRequirementText: 'Capai Rank ADVENTURER atau selesaikan 6 Misi Utama',
    requiredMissions: 6,
    accentFrom: '#2563EB',
    accentTo: '#6366F1',
    badgeColor: '#60A5FA',
    skyColor: '#60A5FA',
    fogColor: '#93C5FD',
    spawnX: 1600,
    spawnY: 920,
  },
  {
    id: 'sky_citadel',
    order: 4,
    name: 'Sky Innovation Citadel',
    shortBanner: 'SKY CITADEL',
    rankIndex: 3,
    rankName: 'PRO',
    englishTopic: 'Cerita petualangan, waktu, & kalimat kompleks',
    descriptionId:
      'Benteng inovasi di atas awan khusus para juara Bahasa Inggris! Taklukkan tantangan kalimat kompleks bersama Cyber Guardian Until v4.0.',
    unlockRequirementText: 'Capai Rank PRO atau selesaikan 10 Misi Utama',
    requiredMissions: 10,
    accentFrom: '#D97706',
    accentTo: '#9333EA',
    badgeColor: '#FACC15',
    skyColor: '#818CF8',
    fogColor: '#A5B4FC',
    spawnX: 2460,
    spawnY: 1780,
  },
];

export const VALID_REGION_IDS: WorldRegionId[] = WORLD_REGIONS.map((r) => r.id);

export function getRegionById(id: WorldRegionId): WorldRegionDef {
  return WORLD_REGIONS.find((r) => r.id === id) ?? WORLD_REGIONS[0];
}

export function getRegionForRank(rankIndex: number): WorldRegionDef {
  const clamped = Math.max(0, Math.min(WORLD_REGIONS.length - 1, rankIndex));
  return WORLD_REGIONS[clamped];
}

export function isRegionUnlockedByProgress(
  region: WorldRegionDef,
  rankIndex: number,
  totalMissions: number,
): boolean {
  if (region.id === 'spawn_island') return true;
  return rankIndex >= region.rankIndex || totalMissions >= region.requiredMissions;
}

export function computeUnlockedRegions(
  rankIndex: number,
  totalMissions: number,
  existingUnlocked: WorldRegionId[] = [],
  preserveExisting = true,
): WorldRegionId[] {
  const set = new Set<WorldRegionId>(['spawn_island']);
  if (preserveExisting) {
    existingUnlocked.forEach((id) => {
      if (VALID_REGION_IDS.includes(id)) set.add(id);
    });
  }
  WORLD_REGIONS.forEach((region) => {
    if (isRegionUnlockedByProgress(region, rankIndex, totalMissions)) {
      set.add(region.id);
    }
  });
  return WORLD_REGIONS.map((r) => r.id).filter((id) => set.has(id));
}

export function getRegionMissions(
  regionId: WorldRegionId,
  state: PersistedGameState,
): RegionMissionInfo[] {
  const hasQuest = (qId: PersistedGameState['completedWorldQuests'][number]) =>
    state.completedWorldQuests.includes(qId);

  if (regionId === 'spawn_island') {
    const bridgeDone = state.bridgeRepaired || state.totalMissions >= 1;
    const patrolDone = state.totalMissions >= 2;
    const wrenchDone = hasQuest('wrench_to_bob');

    return [
      {
        id: 'si_bridge',
        title: 'Repair the Signal Bridge',
        subtitle: 'Bicara dengan Officer Bob di sisi timur pulau (10 Lesson sapaan & dasar).',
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
        subtitle: 'Masuk ke Kenzo’s House, ambil Wrench, lalu serahkan ke Officer Bob.',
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
        title: 'Island Supply Patrol',
        subtitle: 'Selesaikan misi kedua bersama Officer Bob untuk patroli kosakata pulau.',
        typeLabel: 'Misi Utama',
        status: patrolDone
          ? 'done'
          : bridgeDone
            ? 'active'
            : 'todo',
        progressText: patrolDone
          ? '10/10'
          : bridgeDone && (state.missionInProgress || state.activeLessonIdx > 0)
            ? `Lesson ${state.activeLessonIdx + 1}/10`
            : undefined,
      },
    ];
  }

  if (regionId === 'emerald_river') {
    const bikeDone = hasQuest('bike_to_school');
    const boatDone = hasQuest('boat_to_east_island');
    const horseDone = hasQuest('feed_horse_apple');
    const riverMissionsDone = state.totalMissions >= 5;

    return [
      {
        id: 'er_bike',
        title: 'Ride the Bicycle to Smart School',
        subtitle: 'Naiki Sepeda di dekat Kenzo’s House dan kayuh hingga gerbang Smart School.',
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
        title: 'Explorer River Patrol (5 Misi)',
        subtitle: 'Selesaikan total 5 Misi Utama Bahasa Inggris untuk memperkuat kemampuan Explorer.',
        typeLabel: 'Misi Utama',
        status: riverMissionsDone ? 'done' : state.totalMissions >= 2 ? 'active' : 'todo',
        progressText: `${Math.min(state.totalMissions, 5)}/5 Misi`,
      },
    ];
  }

  if (regionId === 'metro_town') {
    const appleTeacherDone = hasQuest('apple_to_teacher');
    const bookMarketDone = hasQuest('book_to_market');
    const shopDone = state.ownedItems.length >= 1;
    const townMissionsDone = state.totalMissions >= 8;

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
        subtitle: 'Beli dan pakai minimal 1 perlengkapan berkemampuan di LexBux Shop.',
        typeLabel: 'Eksplorasi',
        status: shopDone ? 'done' : 'active',
        progressText: `${state.ownedItems.length}/12 Item`,
      },
      {
        id: 'mt_dialogue',
        title: 'Town Conversation Mastery (8 Misi)',
        subtitle: 'Selesaikan total 8 Misi Utama untuk melatih percakapan kota sehari-hari.',
        typeLabel: 'Misi Utama',
        status: townMissionsDone ? 'done' : state.totalMissions >= 5 ? 'active' : 'todo',
        progressText: `${Math.min(state.totalMissions, 8)}/8 Misi`,
      },
    ];
  }

  // sky_citadel (PRO)
  const dailyDone = state.dailyCount >= 10 || state.dailyBonusClaimed;
  const allQuestsDone = state.completedWorldQuests.length >= 6;
  const proRankDone = state.rankIndex >= 3;
  const grandChallengeDone = state.totalMissions >= 10;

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
      subtitle: 'Capai tingkatan Rank PRO untuk membuka sayap hologram & Auto 1st-Word Hint.',
      typeLabel: 'Target',
      status: proRankDone ? 'done' : state.rankIndex >= 2 ? 'active' : 'todo',
      progressText: RANKS[Math.min(state.rankIndex, RANKS.length - 1)],
    },
    {
      id: 'sc_grand',
      title: 'Grand Citadel Challenge (10 Misi)',
      subtitle: 'Selesaikan minimal 10 Misi Utama dengan kalimat kompleks & pengucapan lancar.',
      typeLabel: 'Misi Utama',
      status: grandChallengeDone ? 'done' : state.totalMissions >= 8 ? 'active' : 'todo',
      progressText: `${Math.min(state.totalMissions, 10)}/10 Misi`,
    },
  ];
}
