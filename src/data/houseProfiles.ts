import {
  HOUSE_INTERIOR_H,
  HOUSE_INTERIOR_W,
  type InteriorFurniture,
  type InteriorPartitionWall,
  type InteriorRoomDef,
  type InteriorZoneSurface,
} from './world';
import type { HouseProfile, YardDecorType } from '../types/game';

/** Curated, harmonious exterior/interior wall colors assigned per playerId so no two plots look identical */
export const HOUSE_WALL_PALETTE: readonly string[] = [
  '#FEF3C7', // Warm Honey Cream
  '#E0F2FE', // Sky Mist Blue
  '#DCFCE7', // Mint Sage
  '#FCE7F3', // Blossom Blush
  '#EDE9FE', // Soft Lavender
  '#FFEDD5', // Peach Terracotta Light
  '#F1F5F9', // Crisp Arctic Stone
  '#FEF9C3', // Buttercup Sun
  '#CCFBF1', // Seafoam Aqua
  '#F5F5F4', // Warm Alabaster
];

/** Curated vibrant roof colors paired cleanly with the wall palette */
export const HOUSE_ROOF_PALETTE: readonly string[] = [
  '#B91C1C', // Classic Crimson Tile
  '#0369A1', // Deep Ocean Blue
  '#047857', // Emerald Pine
  '#6D28D9', // Royal Violet
  '#C2410C', // Terracotta Rust
  '#0F766E', // Teal Slate
  '#1D4ED8', // Cobalt Modern
  '#A16207', // Warm Burnished Gold
  '#BE185D', // Berry Rose
  '#334155', // Charcoal Slate
];

export const YARD_DECOR_TYPES: readonly YardDecorType[] = [
  'flower_garden',
  'garden_lamps',
  'neon_fountain',
  'pine_hedge',
  'stone_lanterns',
  'royal_statue',
];

export const DEFAULT_FURNITURE_BY_LEVEL: Record<1 | 2 | 3 | 4, readonly string[]> = {
  1: ['starter_bed', 'starter_desk', 'starter_chair', 'starter_bookshelf', 'welcome_mat'],
  2: [
    'explorer_bed',
    'explorer_desk',
    'swivel_chair',
    'world_map',
    'wood_wardrobe',
    'explorer_bookshelf',
    'floor_lamp',
    'welcome_mat',
  ],
  3: [
    'suite_bed',
    'living_sofa',
    'coffee_table',
    'tech_desk',
    'swivel_chair',
    'wide_tv',
    'collectible_shelf',
    'floor_lamp',
    'welcome_mat',
  ],
  4: [
    'royal_bed',
    'grand_sofa',
    'grand_coffee_table',
    'grand_study_desk',
    'swivel_chair',
    'wide_tv',
    'golden_trophy_cabinet',
    'collectible_shelf',
    'royal_wardrobe',
    'floor_lamp_left',
    'floor_lamp_right',
    'welcome_mat',
  ],
};

function hashPlayerSeed(playerId: string, salt = 0): number {
  let h = (2166136261 ^ salt) >>> 0;
  for (let i = 0; i < playerId.length; i++) {
    h ^= playerId.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function rankIndexToHouseLevel(rankIndex: number): 1 | 2 | 3 | 4 {
  const clamped = Math.max(0, Math.min(3, Math.floor(Number.isFinite(rankIndex) ? rankIndex : 0)));
  return (clamped + 1) as 1 | 2 | 3 | 4;
}

function isHexColor(val: unknown): val is string {
  return typeof val === 'string' && /^#[0-9A-Fa-f]{6}$/.test(val.trim());
}

function isYardDecorType(val: unknown): val is YardDecorType {
  return (
    val === 'flower_garden' ||
    val === 'garden_lamps' ||
    val === 'neon_fountain' ||
    val === 'pine_hedge' ||
    val === 'stone_lanterns' ||
    val === 'royal_statue'
  );
}

/**
 * Generates a deterministic, unique-looking default HouseProfile for any playerId
 * so two players at the same Rank still get distinct wall colors, roof colors, and yard decor.
 */
export function createDefaultHouseProfile(playerId: string, rankIndex: number): HouseProfile {
  const safeId = playerId?.trim() || 'player_default';
  const houseLevel = rankIndexToHouseLevel(rankIndex);
  const h1 = hashPlayerSeed(safeId, 17);
  const h2 = hashPlayerSeed(safeId, 73);
  const h3 = hashPlayerSeed(safeId, 139);

  const wallColor = HOUSE_WALL_PALETTE[h1 % HOUSE_WALL_PALETTE.length];
  const roofColor = HOUSE_ROOF_PALETTE[h2 % HOUSE_ROOF_PALETTE.length];
  const yardDecorType = YARD_DECOR_TYPES[h3 % YARD_DECOR_TYPES.length];

  return {
    houseLevel,
    wallColor,
    roofColor,
    yardDecorType,
    ownedFurniture: [...DEFAULT_FURNITURE_BY_LEVEL[houseLevel]],
  };
}

/**
 * Safely validates a HouseProfile from localStorage or Supabase Realtime Presence,
 * falling back to deterministic per-player defaults and syncing houseLevel with current Rank.
 */
export function sanitizeHouseProfile(
  raw: unknown,
  playerId: string,
  rankIndex: number,
): HouseProfile {
  const fallback = createDefaultHouseProfile(playerId, rankIndex);
  if (!raw || typeof raw !== 'object') return fallback;

  const obj = raw as Partial<HouseProfile>;
  const targetLevel = rankIndexToHouseLevel(rankIndex);
  const rawLevel =
    typeof obj.houseLevel === 'number' &&
    (obj.houseLevel === 1 || obj.houseLevel === 2 || obj.houseLevel === 3 || obj.houseLevel === 4)
      ? obj.houseLevel
      : targetLevel;
  // Always keep houseLevel synchronized with the player's Rank progression (1..4)
  const houseLevel = targetLevel >= 1 && targetLevel <= 4 ? targetLevel : rawLevel;

  const wallColor = isHexColor(obj.wallColor) ? obj.wallColor.trim() : fallback.wallColor;
  const roofColor = isHexColor(obj.roofColor) ? obj.roofColor.trim() : fallback.roofColor;
  const yardDecorType = isYardDecorType(obj.yardDecorType)
    ? obj.yardDecorType
    : fallback.yardDecorType;

  const baseOwned = DEFAULT_FURNITURE_BY_LEVEL[houseLevel];
  const extraOwned = Array.isArray(obj.ownedFurniture)
    ? obj.ownedFurniture.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    : [];
  const merged = Array.from(new Set([...baseOwned, ...extraOwned])).slice(0, 24);

  return {
    houseLevel,
    wallColor,
    roofColor,
    yardDecorType,
    ownedFurniture: merged,
  };
}

export function getHouseProfileSignature(profile: HouseProfile): string {
  return `${profile.houseLevel}|${profile.wallColor}|${profile.roofColor}|${profile.yardDecorType}|${profile.ownedFurniture.join(',')}`;
}

/**
 * Generates a unique, personalized House Interior definition (`InteriorRoomDef`)
 * strictly tailored to the visited plot owner's `displayName` and `HouseProfile`
 * (Level 1 NOOB -> Level 2 EXPLORER -> Level 3 ADVENTURER -> Level 4 PRO).
 * Never uses static "Kenzo" text or static family home templates.
 */
export function getHouseInteriorDef(
  ownerDisplayName: string,
  profile: HouseProfile,
): InteriorRoomDef {
  const cleanOwner = (ownerDisplayName.trim() || 'Player').slice(0, 20);
  const level = profile.houseLevel;
  const wallCol = profile.wallColor;
  const roofAccent = profile.roofColor;

  if (level === 1) {
    // ==================== LEVEL 1 (NOOB): COMPACT COZY WOODEN STARTER ROOM ====================
    // Compact footprint (x: 410..950, y: 340..860) centered above the front door
    const furniture: InteriorFurniture[] = [
      {
        id: 'lv1_bed',
        kind: 'bed',
        nameEn: 'Single Bed',
        nameId: 'Kasur Tunggal',
        sentenceEn: `${cleanOwner} sleeps in this cozy wooden starter bed.`,
        sentenceId: `${cleanOwner} tidur di kasur kayu pemula yang nyaman ini.`,
        roomLabel: 'Starter Bedroom',
        x: 446,
        y: 382,
        w: 112,
        h: 158,
        solid: true,
      },
      {
        id: 'lv1_bookshelf',
        kind: 'bookshelf',
        nameEn: 'Wooden Bookshelf',
        nameId: 'Rak Buku Kayu',
        sentenceEn: `This simple wooden bookshelf holds ${cleanOwner}'s first English books.`,
        sentenceId: `Rak buku kayu sederhana ini menyimpan buku Bahasa Inggris pertama milik ${cleanOwner}.`,
        roomLabel: 'Starter Bedroom',
        x: 616,
        y: 368,
        w: 132,
        h: 54,
        solid: true,
      },
      {
        id: 'lv1_desk',
        kind: 'desk',
        nameEn: 'Small Study Desk',
        nameId: 'Meja Belajar Kecil',
        sentenceEn: `${cleanOwner} practices English words at this small study desk.`,
        sentenceId: `${cleanOwner} berlatih kosakata Bahasa Inggris di meja belajar kecil ini.`,
        roomLabel: 'Study Corner',
        x: 786,
        y: 392,
        w: 126,
        h: 72,
        solid: true,
      },
      {
        id: 'lv1_chair',
        kind: 'chair',
        nameEn: 'Wooden Chair',
        nameId: 'Kursi Kayu',
        sentenceEn: 'Please sit on the wooden chair while studying.',
        sentenceId: 'Silakan duduk di kursi kayu saat belajar.',
        roomLabel: 'Study Corner',
        x: 822,
        y: 484,
        w: 54,
        h: 52,
        solid: true,
      },
      {
        id: 'lv1_flower',
        kind: 'flower_pot',
        nameEn: 'Potted Plant',
        nameId: 'Pot Tanaman',
        sentenceEn: 'A fresh green plant brightens the cozy cabin room.',
        sentenceId: 'Tanaman hijau segar membuat kamar kayu ini terasa cerah.',
        roomLabel: 'Entrance',
        x: 454,
        y: 744,
        w: 56,
        h: 56,
        solid: true,
      },
      {
        id: 'lv1_mat',
        kind: 'welcome_mat',
        nameEn: 'Welcome Mat',
        nameId: 'Keset Selamat Datang',
        sentenceEn: `Welcome to ${cleanOwner}'s starter cottage!`,
        sentenceId: `Selamat datang di pondok pemula milik ${cleanOwner}!`,
        roomLabel: 'Entrance',
        x: 626,
        y: 780,
        w: 108,
        h: 52,
        solid: false,
      },
    ];

    const zoneSurfaces: InteriorZoneSurface[] = [
      {
        labelEn: 'Cozy Rug',
        labelId: 'Karpet Hangat',
        x: 565,
        y: 530,
        w: 230,
        h: 150,
        color: roofAccent,
        accentColor: '#FEF3C7',
        kind: 'rug',
      },
    ];

    return {
      id: 'house',
      width: HOUSE_INTERIOR_W,
      height: HOUSE_INTERIOR_H,
      titleEn: `${cleanOwner}'s House`,
      titleId: `Rumah ${cleanOwner}`,
      floorPrimary: '#C6945E',
      floorSecondary: '#B37F49',
      wallColor: wallCol,
      accentColor: roofAccent,
      floorStyle: 'wood_cabin',
      houseLevel: 1,
      ownerDisplayName: cleanOwner,
      wallPlaqueText: `${cleanOwner}'s Starter Room · Lv.1`,
      bounds: { minX: 410, maxX: 950, minY: 340, maxY: 860 },
      exitX: 680,
      exitY: 836,
      spawnX: 680,
      spawnY: 742,
      zoneSurfaces,
      partitionWalls: [],
      furniture,
    };
  }

  if (level === 2) {
    // ==================== LEVEL 2 (EXPLORER): SPACIOUS PATTERNED-RUG EXPLORER ROOM ====================
    // Spacious footprint (x: 250..1110, y: 230..880)
    const furniture: InteriorFurniture[] = [
      {
        id: 'lv2_bed',
        kind: 'bed',
        nameEn: 'Explorer Bed',
        nameId: 'Kasur Penjelajah',
        sentenceEn: `${cleanOwner} rests here before every big Explorer adventure.`,
        sentenceId: `${cleanOwner} beristirahat di sini sebelum setiap petualangan Explorer.`,
        roomLabel: 'Sleep Zone',
        x: 292,
        y: 282,
        w: 122,
        h: 168,
        solid: true,
      },
      {
        id: 'lv2_nightstand',
        kind: 'nightstand',
        nameEn: 'Bedside Lamp Table',
        nameId: 'Meja Lampu Tidur',
        sentenceEn: 'A warm lamp sits beside the bed for evening reading.',
        sentenceId: 'Lampu hangat berada di samping kasur untuk membaca malam hari.',
        roomLabel: 'Sleep Zone',
        x: 428,
        y: 284,
        w: 62,
        h: 58,
        solid: true,
      },
      {
        id: 'lv2_world_map',
        kind: 'wall_map',
        nameEn: 'Framed World Map',
        nameId: 'Peta Dunia Berbingkai',
        sentenceEn: `${cleanOwner} marks every discovered region on this framed world map!`,
        sentenceId: `${cleanOwner} menandai setiap wilayah yang dijelajahi di peta dunia ini!`,
        roomLabel: 'Explorer Wall',
        x: 560,
        y: 252,
        w: 220,
        h: 44,
        solid: true,
      },
      {
        id: 'lv2_desk',
        kind: 'desk',
        nameEn: 'Explorer Study Desk',
        nameId: 'Meja Belajar Penjelajah',
        sentenceEn: `${cleanOwner} writes adventure journals and English notes at this desk.`,
        sentenceId: `${cleanOwner} menulis jurnal petualangan dan catatan Bahasa Inggris di meja ini.`,
        roomLabel: 'Study Corner',
        x: 846,
        y: 274,
        w: 186,
        h: 78,
        solid: true,
      },
      {
        id: 'lv2_swivel_chair',
        kind: 'swivel_chair',
        nameEn: 'Swivel Study Chair',
        nameId: 'Kursi Putar Belajar',
        sentenceEn: 'This ergonomic swivel chair spins smoothly around the study desk!',
        sentenceId: 'Kursi putar yang nyaman ini bisa berputar halus di depan meja belajar!',
        roomLabel: 'Study Corner',
        x: 906,
        y: 374,
        w: 64,
        h: 64,
        solid: true,
      },
      {
        id: 'lv2_wardrobe',
        kind: 'wardrobe',
        nameEn: 'Wooden Wardrobe',
        nameId: 'Lemari Pakaian Kayu',
        sentenceEn: `${cleanOwner} keeps explorer jackets and hats inside this wooden wardrobe.`,
        sentenceId: `${cleanOwner} menyimpan jaket dan topi penjelajah di dalam lemari kayu ini.`,
        roomLabel: 'Dressing Corner',
        x: 290,
        y: 590,
        w: 96,
        h: 158,
        solid: true,
      },
      {
        id: 'lv2_bookshelf',
        kind: 'bookshelf',
        nameEn: 'Adventure Bookshelf',
        nameId: 'Rak Buku Petualangan',
        sentenceEn: 'The bookshelf is packed with travel guides and storybooks.',
        sentenceId: 'Rak buku ini penuh dengan panduan perjalanan dan buku cerita.',
        roomLabel: 'Reading Corner',
        x: 924,
        y: 618,
        w: 146,
        h: 58,
        solid: true,
      },
      {
        id: 'lv2_lamp',
        kind: 'floor_lamp',
        nameEn: 'Standing Floor Lamp',
        nameId: 'Lampu Berdiri',
        sentenceEn: 'The glowing floor lamp lights up the patterned rug.',
        sentenceId: 'Lampu berdiri yang terang menerangi karpet bermotif di tengah ruangan.',
        roomLabel: 'Lounge Area',
        x: 1018,
        y: 742,
        w: 52,
        h: 52,
        solid: true,
      },
      {
        id: 'lv2_mat',
        kind: 'welcome_mat',
        nameEn: 'Welcome Mat',
        nameId: 'Keset Selamat Datang',
        sentenceEn: `Welcome to ${cleanOwner}'s Explorer House!`,
        sentenceId: `Selamat datang di Rumah Explorer milik ${cleanOwner}!`,
        roomLabel: 'Entrance',
        x: 626,
        y: 800,
        w: 108,
        h: 52,
        solid: false,
      },
    ];

    const zoneSurfaces: InteriorZoneSurface[] = [
      {
        labelEn: 'Patterned Explorer Rug',
        labelId: 'Karpet Bermotif',
        x: 470,
        y: 440,
        w: 390,
        h: 225,
        color: roofAccent,
        accentColor: '#FEF3C7',
        kind: 'rug',
      },
    ];

    return {
      id: 'house',
      width: HOUSE_INTERIOR_W,
      height: HOUSE_INTERIOR_H,
      titleEn: `${cleanOwner}'s House`,
      titleId: `Rumah ${cleanOwner}`,
      floorPrimary: '#DDB88A',
      floorSecondary: '#CFA370',
      wallColor: wallCol,
      accentColor: roofAccent,
      floorStyle: 'modern_wood',
      houseLevel: 2,
      ownerDisplayName: cleanOwner,
      wallPlaqueText: `${cleanOwner}'s Explorer Room · Lv.2`,
      bounds: { minX: 250, maxX: 1110, minY: 230, maxY: 880 },
      exitX: 680,
      exitY: 856,
      spawnX: 680,
      spawnY: 758,
      zoneSurfaces,
      partitionWalls: [],
      furniture,
    };
  }

  if (level === 3) {
    // ==================== LEVEL 3 (ADVENTURER): MODERN 2-SECTION FUTURISTIC SUITE ====================
    // Spacious 2-section suite (x: 130..1230, y: 140..900) divided into Living Lounge (West) & Tech Study/Bedroom (East)
    const partitionWalls: InteriorPartitionWall[] = [
      // Vertical modern divider at x = 670 with a wide doorway archway between y = 470..640
      { x: 668, y: 156, w: 24, h: 314, wallColor: wallCol, capColor: '#0EA5E9' },
      { x: 668, y: 640, w: 24, h: 120, wallColor: wallCol, capColor: '#0EA5E9' },
    ];

    const furniture: InteriorFurniture[] = [
      // WEST SECTION: Modern Living Room (Sofa + Coffee Table + Wide Glowing TV Screen + Floor Lamp)
      {
        id: 'lv3_tv',
        kind: 'tv',
        nameEn: 'Wide Smart TV Screen',
        nameId: 'Layar TV Lebar',
        sentenceEn: `${cleanOwner} watches English adventures on this glowing wide TV screen!`,
        sentenceId: `${cleanOwner} menonton petualangan berbahasa Inggris di layar TV lebar bercahaya ini!`,
        roomLabel: 'Living Lounge',
        x: 246,
        y: 176,
        w: 224,
        h: 58,
        solid: true,
      },
      {
        id: 'lv3_coffee_table',
        kind: 'coffee_table',
        nameEn: 'Modern Coffee Table',
        nameId: 'Meja Tamu Modern',
        sentenceEn: 'Snacks and puzzle cards rest on the modern glass coffee table.',
        sentenceId: 'Camilan dan kartu teka-teki tertata di meja tamu modern.',
        roomLabel: 'Living Lounge',
        x: 288,
        y: 356,
        w: 152,
        h: 74,
        solid: true,
      },
      {
        id: 'lv3_sofa',
        kind: 'sofa',
        nameEn: 'Living Room Sofa',
        nameId: 'Sofa Ruang Tamu',
        sentenceEn: `Friends can relax together on ${cleanOwner}'s plush living room sofa!`,
        sentenceId: `Teman-teman bisa bersantai bersama di sofa ruang tamu empuk milik ${cleanOwner}!`,
        roomLabel: 'Living Lounge',
        x: 242,
        y: 472,
        w: 246,
        h: 92,
        solid: true,
      },
      {
        id: 'lv3_lamp_w',
        kind: 'floor_lamp',
        nameEn: 'Neon Accent Lamp',
        nameId: 'Lampu Sudut Modern',
        sentenceEn: 'Soft glowing light gives the living lounge a futuristic vibe.',
        sentenceId: 'Cahaya lembut memberi suasana futuristik di ruang tamu.',
        roomLabel: 'Living Lounge',
        x: 174,
        y: 486,
        w: 52,
        h: 52,
        solid: true,
      },
      // EAST SECTION: Tech Workstation + Swivel Chair + Collectible Display Shelf + Modern Bed
      {
        id: 'lv3_tech_desk',
        kind: 'creative_desk',
        nameEn: 'Tech Workstation Desk',
        nameId: 'Meja Kerja Teknologi',
        sentenceEn: `${cleanOwner} builds smart gadgets and projects on this tech desk!`,
        sentenceId: `${cleanOwner} merancang perangkat pintar dan proyek di meja teknologi ini!`,
        roomLabel: 'Tech Studio',
        x: 760,
        y: 178,
        w: 226,
        h: 88,
        solid: true,
      },
      {
        id: 'lv3_swivel_chair',
        kind: 'swivel_chair',
        nameEn: 'Cyber Swivel Chair',
        nameId: 'Kursi Putar Cyber',
        sentenceEn: 'A sleek ergonomic chair built for Adventurer Rank champions.',
        sentenceId: 'Kursi putar modern yang dibuat khusus untuk petualang Rank Adventurer.',
        roomLabel: 'Tech Studio',
        x: 842,
        y: 286,
        w: 66,
        h: 66,
        solid: true,
      },
      {
        id: 'lv3_display_shelf',
        kind: 'display_shelf',
        nameEn: 'Collectible Display Shelf',
        nameId: 'Rak Pajangan Koleksi',
        sentenceEn: `${cleanOwner} displays rare badges, crystals, and miniatures on this illuminated shelf!`,
        sentenceId: `${cleanOwner} memajang lencana langka, kristal, dan miniatur di rak pajangan bercahaya ini!`,
        roomLabel: 'Tech Studio',
        x: 1034,
        y: 178,
        w: 152,
        h: 64,
        solid: true,
      },
      {
        id: 'lv3_bed',
        kind: 'master_bed',
        nameEn: 'Modern Suite Bed',
        nameId: 'Kasur Suite Modern',
        sentenceEn: `${cleanOwner} recharges energy in this stylish Adventurer suite bed.`,
        sentenceId: `${cleanOwner} memulihkan energi di kasur suite Adventurer yang bergaya ini.`,
        roomLabel: 'Tech Suite',
        x: 998,
        y: 492,
        w: 176,
        h: 194,
        solid: true,
      },
      {
        id: 'lv3_mat',
        kind: 'welcome_mat',
        nameEn: 'Welcome Mat',
        nameId: 'Keset Selamat Datang',
        sentenceEn: `Welcome to ${cleanOwner}'s 2-Section Tech Villa!`,
        sentenceId: `Selamat datang di Villa Teknologi 2 Sekat milik ${cleanOwner}!`,
        roomLabel: 'Entrance',
        x: 626,
        y: 822,
        w: 108,
        h: 52,
        solid: false,
      },
    ];

    const zoneSurfaces: InteriorZoneSurface[] = [
      {
        labelEn: 'Living Lounge Rug',
        labelId: 'Karpet Ruang Tamu',
        x: 196,
        y: 294,
        w: 356,
        h: 298,
        color: roofAccent,
        accentColor: '#38BDF8',
        kind: 'rug',
      },
      {
        labelEn: 'Tech Studio Floor',
        labelId: 'Area Studio Teknologi',
        x: 724,
        y: 162,
        w: 484,
        h: 256,
        color: '#E2E8F0',
        accentColor: '#0EA5E9',
        kind: 'studio',
      },
    ];

    return {
      id: 'house',
      width: HOUSE_INTERIOR_W,
      height: HOUSE_INTERIOR_H,
      titleEn: `${cleanOwner}'s House`,
      titleId: `Rumah ${cleanOwner}`,
      floorPrimary: '#E2E8F0',
      floorSecondary: '#CBD5E1',
      wallColor: wallCol,
      accentColor: '#0EA5E9',
      floorStyle: 'cyber_tile',
      houseLevel: 3,
      ownerDisplayName: cleanOwner,
      wallPlaqueText: `${cleanOwner}'s Tech Villa · Lv.3`,
      bounds: { minX: 130, maxX: 1230, minY: 140, maxY: 900 },
      exitX: 680,
      exitY: 876,
      spawnX: 680,
      spawnY: 778,
      zoneSurfaces,
      partitionWalls,
      furniture,
    };
  }

  // ==================== LEVEL 4 (PRO): LUXURY GOLDEN-MARBLE PENTHOUSE SUITE ====================
  // Full expansive mansion floor (x: 40..1320, y: 40..920) with golden-marble sheen, grand sofa,
  // grand study desk, golden trophy cabinet, and prominent "[displayName]'s Private Room" wall plaque!
  const partitionWalls: InteriorPartitionWall[] = [
    // Left Wing divider (Grand Lounge <-> Central Gallery) with grand archway
    { x: 468, y: 60, w: 26, h: 250, wallColor: wallCol, capColor: '#FACC15' },
    { x: 468, y: 520, w: 26, h: 170, wallColor: wallCol, capColor: '#FACC15' },
    // Right Wing divider (Central Gallery <-> Royal Suite) with grand archway
    { x: 874, y: 60, w: 26, h: 250, wallColor: wallCol, capColor: '#FACC15' },
    { x: 874, y: 520, w: 26, h: 170, wallColor: wallCol, capColor: '#FACC15' },
  ];

  const furniture: InteriorFurniture[] = [
    // WEST ROYAL LOUNGE: Grand Sofa + Coffee Table + Wide Glowing TV Screen + Golden Lamp
    {
      id: 'lv4_tv',
      kind: 'tv',
      nameEn: 'Cinema Wide TV Screen',
      nameId: 'Layar TV Bioskop Lebar',
      sentenceEn: `This gleaming cinema screen plays ${cleanOwner}'s legendary PRO highlights!`,
      sentenceId: `Layar bioskop megah ini menayangkan momen hebat Rank PRO milik ${cleanOwner}!`,
      roomLabel: 'Grand Lounge',
      x: 138,
      y: 94,
      w: 244,
      h: 62,
      solid: true,
    },
    {
      id: 'lv4_coffee_table',
      kind: 'coffee_table',
      nameEn: 'Marble & Gold Coffee Table',
      nameId: 'Meja Tamu Marmer Emas',
      sentenceEn: 'Polished white marble and gold trim shine in the Grand Lounge.',
      sentenceId: 'Marmer putih mengilap dan list emas berkilau di ruang tamu megah.',
      roomLabel: 'Grand Lounge',
      x: 176,
      y: 282,
      w: 174,
      h: 82,
      solid: true,
    },
    {
      id: 'lv4_grand_sofa',
      kind: 'grand_sofa',
      nameEn: 'Grand Luxury Sofa',
      nameId: 'Sofa Mewah Besar',
      sentenceEn: `${cleanOwner} hosts VIP friends on this plush royal velvet-and-gold sofa!`,
      sentenceId: `${cleanOwner} menyambut teman-teman VIP di sofa mewah beludru dan emas ini!`,
      roomLabel: 'Grand Lounge',
      x: 112,
      y: 416,
      w: 300,
      h: 108,
      solid: true,
    },
    {
      id: 'lv4_lamp_w',
      kind: 'floor_lamp',
      nameEn: 'Golden Floor Lamp',
      nameId: 'Lampu Berdiri Emas',
      sentenceEn: 'Warm golden radiance illuminates the marble hall.',
      sentenceId: 'Cahaya emas hangat menerangi aula marmer.',
      roomLabel: 'Grand Lounge',
      x: 78,
      y: 598,
      w: 56,
      h: 56,
      solid: true,
    },

    // CENTRAL PRIVATE HALL: Grand Executive Study Desk + Swivel Chair + Golden Trophy Cabinet + Display Shelf
    {
      id: 'lv4_trophy_cabinet',
      kind: 'trophy_cabinet',
      nameEn: 'Golden Trophy Cabinet',
      nameId: 'Lemari Piala Emas',
      sentenceEn: `${cleanOwner}'s Golden Trophy Cabinet celebrates 75+ mastered English missions!`,
      sentenceId: `Lemari Piala Emas milik ${cleanOwner} merayakan lebih dari 75 misi Bahasa Inggris yang dikuasai!`,
      roomLabel: 'Hall of Honor',
      x: 544,
      y: 96,
      w: 274,
      h: 72,
      solid: true,
    },
    {
      id: 'lv4_grand_desk',
      kind: 'grand_desk',
      nameEn: 'Grand Executive Study Desk',
      nameId: 'Meja Belajar Mewah Besar',
      sentenceEn: `${cleanOwner} leads the Golden Citadel from this grand marble-and-gold study desk!`,
      sentenceId: `${cleanOwner} memimpin dari meja belajar mewah berlapis marmer dan emas ini!`,
      roomLabel: 'Private Study',
      x: 562,
      y: 334,
      w: 238,
      h: 96,
      solid: true,
    },
    {
      id: 'lv4_swivel_chair',
      kind: 'swivel_chair',
      nameEn: 'Royal Executive Chair',
      nameId: 'Kursi Putar Eksekutif',
      sentenceEn: 'Only a PRO champion sits behind this executive golden desk.',
      sentenceId: 'Hanya juara Rank PRO yang duduk di belakang meja eksekutif emas ini.',
      roomLabel: 'Private Study',
      x: 648,
      y: 454,
      w: 68,
      h: 68,
      solid: true,
    },

    // EAST ROYAL SUITE: Royal Master Bed + Collectible Display Shelf + Royal Wardrobe + Golden Lamp
    {
      id: 'lv4_display_shelf',
      kind: 'display_shelf',
      nameEn: 'Collectible Display Shelf',
      nameId: 'Rak Pajangan Koleksi',
      sentenceEn: 'Rare crystals, miniature landmarks, and awards glow on every tier.',
      sentenceId: 'Kristal langka, miniatur landmark, dan penghargaan bersinar di setiap rak.',
      roomLabel: 'Royal Suite',
      x: 964,
      y: 96,
      w: 210,
      h: 68,
      solid: true,
    },
    {
      id: 'lv4_master_bed',
      kind: 'master_bed',
      nameEn: 'Royal Master Bed',
      nameId: 'Kasur Utama Mewah',
      sentenceEn: `${cleanOwner} sleeps like royalty in this golden-trimmed master suite bed.`,
      sentenceId: `${cleanOwner} beristirahat bagaikan bangsawan di kasur utama berlist emas ini.`,
      roomLabel: 'Royal Suite',
      x: 1060,
      y: 344,
      w: 204,
      h: 224,
      solid: true,
    },
    {
      id: 'lv4_wardrobe',
      kind: 'wardrobe',
      nameEn: 'Royal Wardrobe',
      nameId: 'Lemari Pakaian Mewah',
      sentenceEn: `All of ${cleanOwner}'s crowns, wings, and suits are neatly stored here.`,
      sentenceId: `Semua mahkota, sayap, dan kostum milik ${cleanOwner} tersimpan rapi di sini.`,
      roomLabel: 'Royal Suite',
      x: 1154,
      y: 656,
      w: 112,
      h: 176,
      solid: true,
    },
    {
      id: 'lv4_lamp_e',
      kind: 'floor_lamp',
      nameEn: 'Golden Floor Lamp',
      nameId: 'Lampu Berdiri Emas',
      sentenceEn: 'Golden accent lamps frame the Royal Suite entrance.',
      sentenceId: 'Lampu emas mewah menghiasi pintu masuk kamar utama.',
      roomLabel: 'Royal Suite',
      x: 942,
      y: 684,
      w: 56,
      h: 56,
      solid: true,
    },
    {
      id: 'lv4_mat',
      kind: 'welcome_mat',
      nameEn: 'Royal Welcome Mat',
      nameId: 'Keset Selamat Datang Mewah',
      sentenceEn: `Welcome to ${cleanOwner}'s Private Golden-Marble Mansion!`,
      sentenceId: `Selamat datang di Mansion Emas-Marmer Pribadi milik ${cleanOwner}!`,
      roomLabel: 'Grand Foyer',
      x: 622,
      y: 840,
      w: 116,
      h: 56,
      solid: false,
    },
  ];

  const zoneSurfaces: InteriorZoneSurface[] = [
    {
      labelEn: 'Royal Crimson Carpet',
      labelId: 'Karpet Merah Kerajaan',
      x: 566,
      y: 550,
      w: 228,
      h: 318,
      color: '#B91C1C',
      accentColor: '#FACC15',
      kind: 'rug',
    },
    {
      labelEn: 'Grand Lounge Rug',
      labelId: 'Karpet Ruang Tamu',
      x: 92,
      y: 214,
      w: 342,
      h: 340,
      color: roofAccent,
      accentColor: '#FACC15',
      kind: 'rug',
    },
    {
      labelEn: 'Royal Suite Carpet',
      labelId: 'Karpet Kamar Utama',
      x: 942,
      y: 298,
      w: 332,
      h: 314,
      color: '#FEF3C7',
      accentColor: '#FACC15',
      kind: 'rug',
    },
  ];

  return {
    id: 'house',
    width: HOUSE_INTERIOR_W,
    height: HOUSE_INTERIOR_H,
    titleEn: `${cleanOwner}'s House`,
    titleId: `Rumah ${cleanOwner}`,
    floorPrimary: '#FFFBEB',
    floorSecondary: '#FEF3C7',
    wallColor: wallCol,
    accentColor: '#FACC15',
    floorStyle: 'golden_marble',
    houseLevel: 4,
    ownerDisplayName: cleanOwner,
    wallPlaqueText: `${cleanOwner}'s Private Room`,
    bounds: { minX: 40, maxX: 1320, minY: 40, maxY: 920 },
    exitX: 680,
    exitY: 896,
    spawnX: 680,
    spawnY: 794,
    zoneSurfaces,
    partitionWalls,
    furniture,
  };
}
