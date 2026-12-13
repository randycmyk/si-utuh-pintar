export type ScreenState = 'SPLASH' | 'PLAYING';

export type FacingDirection = 'down' | 'up' | 'left' | 'right';

export type ZoneId = 'outside' | 'house' | 'school' | 'market';

export type WorldRegionId =
  | 'spawn_island'
  | 'emerald_river'
  | 'metro_town'
  | 'sky_citadel';

export type CarryItemId =
  | 'apple'
  | 'golden_key'
  | 'wrench'
  | 'blue_book'
  | 'watering_can'
  | 'medicine';

export type VehicleId = 'bicycle' | 'boat' | 'scooter';

export type AnimalId = 'chicken' | 'cat' | 'duck' | 'horse';

export type WorldQuestId =
  | 'wrench_to_bob'
  | 'apple_to_teacher'
  | 'bike_to_school'
  | 'boat_to_east_island'
  | 'feed_horse_apple'
  | 'book_to_market';

export type InputMode = 'blocks' | 'typing' | 'speech';

export type ShopCategory =
  | 'face'
  | 'body'
  | 'hair'
  | 'hat'
  | 'outfit'
  | 'pants'
  | 'shoes'
  | 'accessory'
  | 'backVfx'
  | 'auraVfx';

export type ShopTabId = 'all' | 'face' | 'body' | 'hair' | 'costume' | 'accessory';

export type ClothingSubTabId = 'all' | 'outfit' | 'pants' | 'shoes';

export type ShopItemTier = 'default' | 'murah' | 'menengah' | 'tinggi' | 'sultan' | 'mythical';

export type ShopItemId =
  // Faces / Classic Roblox Heads
  | 'face_chibi'
  | 'face_goofy'
  | 'face_handsome'
  | 'face_pretty'
  | 'face_horror'
  | 'face_celestial_visor'
  | 'face_dragon_mask'
  // Body Proportions
  | 'body_standard'
  | 'body_mini'
  | 'body_slim'
  | 'body_chubby'
  | 'body_giant'
  | 'body_aether_titan'
  | 'body_astral_knight'
  // 3D Blocky Hairstyles
  | 'hair_spiky'
  | 'hair_ponytail'
  | 'hair_afro'
  | 'hair_twintails'
  | 'hair_cyber_neon'
  | 'hair_supernova_flame'
  | 'hair_galaxy_aurora'
  // Hats & Crowns
  | 'cap'
  | 'hat_propeller'
  | 'hat_ranger'
  | 'hat_crown'
  | 'vfx_sparkle_crown'
  // Shirts / Tops
  | 'outfit_classic'
  | 'outfit_hoodie'
  | 'outfit_scout'
  | 'outfit_cyber'
  | 'outfit_champion'
  | 'outfit_galactic_emperor'
  // Pants
  | 'pants_navy'
  | 'pants_cargo'
  | 'pants_denim'
  | 'pants_cyber'
  | 'pants_hyperdrive_quantum'
  // Shoes
  | 'shoes_classic'
  | 'shoes_sprint'
  | 'shoes_turbo'
  | 'shoes_rocket'
  | 'shoes_phoenix_jet'
  // Normal Accessories
  | 'acc_shades'
  | 'visor'
  | 'acc_mini_backpack'
  | 'acc_pack'
  | 'sword'
  // Special VFX Accessories
  | 'vfx_cyber_wings'
  | 'vfx_step_aura'
  | 'vfx_archangel_wings'
  | 'vfx_supreme_dragon_aura';

export type StarterBodyStyle = 'boy_standard' | 'girl_standard' | 'athletic' | 'chibi';
export type StarterHairStyle = 'neat' | 'spiky' | 'bob' | 'ponytail';
export type StarterOutfitCombo =
  | 'classic_blue'
  | 'crimson_sport'
  | 'emerald_scout'
  | 'sunny_casual'
  | 'lavender_star'
  | 'coral_pink';
export type StarterFaceStyle = 'happy' | 'cool' | 'sweet' | 'playful';

export interface EquippedLoadout {
  face: ShopItemId | null;
  body: ShopItemId | null;
  hair: ShopItemId | null;
  hat: ShopItemId | null;
  outfit: ShopItemId | null;
  pants: ShopItemId | null;
  shoes: ShopItemId | null;
  accessory: ShopItemId | null;
  backVfx: ShopItemId | null;
  auraVfx: ShopItemId | null;
  // Free Starter Pack customization fields (persisted & synced over Multiplayer)
  starterBody?: StarterBodyStyle;
  starterHair?: StarterHairStyle;
  starterHairColor?: string;
  starterOutfitCombo?: StarterOutfitCombo;
  starterFace?: StarterFaceStyle;
}

export interface ShopItem {
  id: ShopItemId;
  category: ShopCategory;
  shopTab: Exclude<ShopTabId, 'all'>;
  tier: ShopItemTier;
  swatchColors: [string, string];
  name: string;
  price: number;
  desc: string;
  buffLabel: string;
  isDefaultFree?: boolean;
  hasVfx?: boolean;
  coinBonusPct?: number;
  extraHearts?: number;
  speedBonusPct?: number;
  mistakeShield?: number;
}

export interface VehiclePositions {
  bicycle: { x: number; y: number };
  boat: { x: number; y: number };
  scooter: { x: number; y: number };
}

export type PlayerId = string;

export interface PlayerRecord {
  playerId: PlayerId;
  displayName: string;
  heldItem: CarryItemId | null;
  heldWorldItemId: string | null;
  avatarAppearance: EquippedLoadout;
  currentZone: ZoneId;
  x: number;
  y: number;
  ridingVehicle: VehicleId | null;
  untilTouchCount: number;
}

export interface WorldItemInstance {
  id: string;
  itemId: CarryItemId;
  originZone: ZoneId;
  originPosition: { x: number; y: number };
  heldByPlayerId: PlayerId | null;
}

export type FamilyMemberId = 'dad' | 'mom';

export interface PlayerHomeState {
  ownerPlayerId: PlayerId;
  homeVisitCount: number;
  lastVisitedAt: string | null;
  dadTalkCount: number;
  momTalkCount: number;
  lastHomeBonusVisit: number;
}

export type PlayMode = 'solo' | 'multiplayer';

export type MultiplayerServerId = 'server_1' | 'server_2';

export interface MultiplayerConfig {
  mode: PlayMode;
  serverId: MultiplayerServerId;
  privateRoomCode: string;
}

export interface PersistedGameState {
  // Generic multiplayer-ready player, home & world-item state
  localPlayerId: PlayerId;
  players: Record<PlayerId, PlayerRecord>;
  playerHomes: Record<PlayerId, PlayerHomeState>;
  worldItems: WorldItemInstance[];
  multiplayer: MultiplayerConfig;

  completedMainMissions: number;
  rankIndex: number;
  star: number;
  missionsInStar: number;
  totalMissions: number;
  activeLessonIdx: number;
  missionInProgress: boolean;
  missionMistakes: number;
  missionShieldUsed: boolean;
  missionHintsUsed: number;
  coins: number;
  ownedItems: ShopItemId[];
  equippedLoadout: EquippedLoadout;
  dailyCount: number;
  dailyDate: string;
  lastPlayedDate: string;
  dailyBonusClaimed: boolean;
  streak: number;
  lastCompletedDate: string | null;
  bridgeRepaired: boolean;
  chestOpened: boolean;
  currentZone: ZoneId;
  playerX: number;
  playerY: number;
  outsideX: number;
  outsideY: number;
  heldItem: CarryItemId | null;
  ridingVehicle: VehicleId | null;
  vehiclePositions: VehiclePositions;
  completedWorldQuests: WorldQuestId[];
  currentRegion: WorldRegionId;
  unlockedRegions: WorldRegionId[];
  npcTalkCounts: Record<string, number>;
  lastNpcChatBonusDate: string | null;
  inspectedVocabIdsToday: string[];
  worldScaleVersion?: number;
  bgmVol: number;
  sfxVol: number;
}

export interface ActiveBuffs {
  coinBonusPct: number;
  hatCoinBonusPct: number;
  untilCoinBonusPct: number;
  maxHearts: number;
  extraHearts: number;
  speedBonusPct: number;
  hasMistakeShield: boolean;
  untilHintQuota: number;
  untilEmergencyOnly: boolean;
  perfectMissionBonus: number;
  autoFirstWordHint: boolean;
}

export interface LessonItem {
  npc: string;
  answer: string[];
  distractors: string[];
  typingCue: string;
  speechWrong: [string, string];
  indoHelp: string;
}

export interface MissionSet {
  title: string;
  npcName: string;
  lessons: LessonItem[];
}

export type InteractTarget =
  | { type: 'mission_npc'; label: string; isMissionAction?: boolean }
  | { type: 'shop'; label: string; isMissionAction?: boolean }
  | { type: 'chest'; label: string; isMissionAction?: boolean }
  | { type: 'bridge'; label: string; isMissionAction?: boolean }
  | { type: 'enter_building'; zone: Exclude<ZoneId, 'outside'>; label: string; isMissionAction?: boolean }
  | { type: 'exit_building'; label: string; isMissionAction?: boolean }
  | { type: 'furniture'; furnitureId: string; label: string; isMissionAction?: boolean }
  | {
      type: 'pickup_item';
      itemId: CarryItemId;
      worldItemId?: string;
      label: string;
      isMissionAction?: boolean;
    }
  | { type: 'ride_vehicle'; vehicleId: VehicleId; label: string; isMissionAction?: boolean }
  | { type: 'animal'; animalId: AnimalId; label: string; isMissionAction?: boolean }
  | { type: 'interior_npc'; npcId: 'teacher' | 'shopkeeper'; label: string; isMissionAction?: boolean }
  | {
      type: 'family_npc';
      memberId: FamilyMemberId;
      npcName: string;
      label: string;
      isMissionAction?: boolean;
    }
  | { type: 'roaming_npc'; npcId: string; npcName: string; label: string; isMissionAction?: boolean };

export interface LearningCardData {
  category: 'Furniture' | 'Animal' | 'Item' | 'Vehicle' | 'NPC';
  titleEn: string;
  titleId: string;
  sentenceEn: string;
  sentenceId: string;
  badge?: string;
  voiceProfile?: 'female' | 'adult_male' | 'robot' | 'kenzo' | 'default';
}

export interface NPCEntity {
  id?: string;
  name: string;
  x: number;
  y: number;
  homeX?: number;
  homeY?: number;
  tx?: number;
  ty?: number;
  shirtColor: string;
  skinColor: string;
  hatColor: string;
  isMissionNPC: boolean;
  isMoving: boolean;
  walkPhase: number;
  wait?: number;
}

export interface AnimalEntity {
  id: AnimalId;
  nameEn: string;
  nameId: string;
  soundEn: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  roamRadiusX: number;
  roamRadiusY: number;
  tx: number;
  ty: number;
  facing: FacingDirection;
  walkPhase: number;
  wait: number;
  isMoving: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

export interface CelebrationData {
  emoji: string;
  title: string;
  desc: string;
  reward: string;
}

export const STORAGE_KEY = 'si_utuh_pintar_v2_state';

export const RANKS = ['NOOB', 'EXPLORER', 'ADVENTURER', 'PRO'] as const;

export const UNTIL_META = [
  {
    ver: 'Until Cadet',
    title: 'Until Cadet',
    desc: 'Kucing robot mungil cokelat-putih standar (NOOB)',
    skillTitle: 'Emergency Translator',
    skillDesc: 'Bantuan darurat Bahasa Indonesia saat sisa 1 hati.',
    shortSkill: 'Emergency Indo Hint (1♥)',
  },
  {
    ver: 'Until Scout',
    title: 'Until Scout',
    desc: '15% lebih besar, pelindung telinga perak & antena radar zamrud (EXPLORER)',
    skillTitle: 'Tactical Hint x2',
    skillDesc: 'Kuota Until Hint bertambah menjadi 2x per misi (bisa dipakai kapan saja).',
    shortSkill: '2x Until Hint / Misi',
  },
  {
    ver: 'Until Guardian',
    title: 'Until Guardian',
    desc: 'Armor putih-biru neon, sayap jet mini & partikel cahaya cyan (ADVENTURER)',
    skillTitle: 'Perfect Streak Bonus',
    skillDesc: 'Bonus +15 LexBux setiap menyelesaikan misi tanpa salah (Perfect) + 2x Hint.',
    shortSkill: '+15 LexBux Perfect · 2x Hint',
  },
  {
    ver: 'Until Sovereign',
    title: 'Until Sovereign',
    desc: 'Armor emas-putih megah, halo emas, mata kristal & cincin bintang (PRO)',
    skillTitle: 'Guardian Mastery',
    skillDesc: 'Otomatis petunjuk kata pertama di setiap soal & bonus +25% total LexBux.',
    shortSkill: 'Auto 1st-Word Hint · +25% LexBux',
  },
] as const;

export const SHOP_CATEGORY_LABELS: Record<ShopCategory, string> = {
  face: 'Wajah/Kepala',
  body: 'Bentuk Tubuh',
  hair: 'Rambut',
  hat: 'Topi',
  outfit: 'Baju',
  pants: 'Celana',
  shoes: 'Sepatu',
  accessory: 'Aksesori',
  backVfx: 'Sayap VFX',
  auraVfx: 'Aura VFX',
};

export const SHOP_TAB_LABELS: Record<ShopTabId, string> = {
  all: 'Semua',
  face: 'Wajah/Kepala',
  body: 'Bentuk Tubuh',
  hair: 'Rambut',
  costume: 'Pakaian & Sepatu',
  accessory: 'Aksesori & Efek',
};

export const CLOTHING_SUBTAB_LABELS: Record<ClothingSubTabId, string> = {
  all: 'Semua',
  outfit: 'Baju',
  pants: 'Celana',
  shoes: 'Sepatu',
};

export const SHOP_TIER_LABELS: Record<ShopItemTier, string> = {
  default: 'Bawaan',
  murah: 'Starter',
  menengah: 'Menengah',
  tinggi: 'Langka',
  sultan: 'Sultan VFX',
  mythical: 'MYTHICAL',
};

export const SHOP_CATALOG: ShopItem[] = [
  /* ==================== WAJAH / KEPALA (CLASSIC ROBLOX ROUNDED HEAD) ==================== */
  {
    id: 'face_chibi',
    category: 'face',
    shopTab: 'face',
    tier: 'murah',
    swatchColors: ['#FFCC99', '#F472B6'],
    name: 'Cute Chibi Face',
    price: 60,
    desc: 'Ekspresi Roblox imut dengan mata bulat berbinar & pipi merona gemes',
    buffLabel: '+5% Koin LexBux',
    coinBonusPct: 5,
  },
  {
    id: 'face_goofy',
    category: 'face',
    shopTab: 'face',
    tier: 'murah',
    swatchColors: ['#FFCC99', '#FACC15'],
    name: 'Funny Goofy Face',
    price: 75,
    desc: 'Ekspresi kocak ramah anak dengan mata jenaka & senyum lebar lucu',
    buffLabel: '+5% Kecepatan Gerak',
    speedBonusPct: 5,
  },
  {
    id: 'face_handsome',
    category: 'face',
    shopTab: 'face',
    tier: 'menengah',
    swatchColors: ['#FDBA74', '#1E3A8A'],
    name: 'Handsome Cool Face',
    price: 220,
    desc: 'Ekspresi ganteng keren bergaya Roblox dengan alis tegas & senyum percaya diri',
    buffLabel: '+10% Koin LexBux',
    coinBonusPct: 10,
  },
  {
    id: 'face_pretty',
    category: 'face',
    shopTab: 'face',
    tier: 'menengah',
    swatchColors: ['#FFE0BD', '#EC4899'],
    name: 'Pretty Sweet Face',
    price: 240,
    desc: 'Ekspresi manis bergaya Roblox dengan mata berkilau & senyum ramah',
    buffLabel: '+10% Koin LexBux',
    coinBonusPct: 10,
  },
  {
    id: 'face_horror',
    category: 'face',
    shopTab: 'face',
    tier: 'tinggi',
    swatchColors: ['#1E293B', '#38BDF8'],
    name: 'Cool Ninja Face',
    price: 850,
    desc: 'Wajah ninja keren ramah anak dengan ikat kepala biru, masker kain & mata fokus menyala',
    buffLabel: '+15% Koin LexBux · Mata Ninja',
    hasVfx: true,
    coinBonusPct: 15,
  },
  {
    id: 'face_celestial_visor',
    category: 'face',
    shopTab: 'face',
    tier: 'mythical',
    swatchColors: ['#FACC15', '#38BDF8'],
    name: 'Celestial Cyber Visor',
    price: 6500,
    desc: 'Visor holografik surgawi berlapis emas murni dengan lensa energi kosmik menyala',
    buffLabel: '+25% LexBux · Mythical Holo',
    hasVfx: true,
    coinBonusPct: 25,
  },
  {
    id: 'face_dragon_mask',
    category: 'face',
    shopTab: 'face',
    tier: 'mythical',
    swatchColors: ['#F59E0B', '#EF4444'],
    name: 'Golden Mecha Dragon Mask',
    price: 18000,
    desc: 'Topeng naga mecha emas legendaris bertanduk kristal dengan mata api menyala agung',
    buffLabel: '+40% LexBux · Dragon VFX',
    hasVfx: true,
    coinBonusPct: 40,
  },

  /* ==================== BENTUK TUBUH AVATAR (BODY PROPORTIONS) ==================== */
  {
    id: 'body_standard',
    category: 'body',
    shopTab: 'body',
    tier: 'default',
    swatchColors: ['#2563EB', '#1E293B'],
    name: 'Standard Hero',
    price: 0,
    desc: 'Postur pahlawan standar yang seimbang dan lincah (Default)',
    buffLabel: 'Proporsi Seimbang (Default)',
    isDefaultFree: true,
  },
  {
    id: 'body_mini',
    category: 'body',
    shopTab: 'body',
    tier: 'murah',
    swatchColors: ['#34D399', '#38BDF8'],
    name: 'Mini / Pendek Gemes',
    price: 90,
    desc: 'Tubuh mungil pendek menggemaskan yang sangat lincah berlari',
    buffLabel: '+10% Kecepatan Gerak',
    speedBonusPct: 10,
  },
  {
    id: 'body_slim',
    category: 'body',
    shopTab: 'body',
    tier: 'menengah',
    swatchColors: ['#60A5FA', '#0F172A'],
    name: 'Slim & Tall',
    price: 260,
    desc: 'Postur tinggi ramping bergaya atletis dan elegan di peta 3D',
    buffLabel: '+8% Kecepatan Gerak',
    speedBonusPct: 8,
  },
  {
    id: 'body_chubby',
    category: 'body',
    shopTab: 'body',
    tier: 'menengah',
    swatchColors: ['#F59E0B', '#FB923C'],
    name: 'Chubby / Gemuk Lucu',
    price: 320,
    desc: 'Badan lebar membulat menggemaskan dengan daya tahan hati ekstra',
    buffLabel: '+1 Maksimal Hati',
    extraHearts: 1,
  },
  {
    id: 'body_giant',
    category: 'body',
    shopTab: 'body',
    tier: 'tinggi',
    swatchColors: ['#FACC15', '#1D4ED8'],
    name: 'Giant Hero / Tinggi Gagah',
    price: 980,
    desc: 'Postur sangat tinggi, bahu tegap & karismatik bagai raksasa pahlawan',
    buffLabel: '+15% Koin LexBux',
    coinBonusPct: 15,
  },
  {
    id: 'body_aether_titan',
    category: 'body',
    shopTab: 'body',
    tier: 'mythical',
    swatchColors: ['#38BDF8', '#FDE047'],
    name: 'Aether Winged Titan',
    price: 8500,
    desc: 'Postur titan perkasa bersirip bahu cahaya aether & inti energi langit yang megah',
    buffLabel: '+25% Speed · +2 Hati · Mythical',
    hasVfx: true,
    speedBonusPct: 25,
    extraHearts: 2,
  },
  {
    id: 'body_astral_knight',
    category: 'body',
    shopTab: 'body',
    tier: 'mythical',
    swatchColors: ['#FACC15', '#6366F1'],
    name: 'Sovereign Astral Knight',
    price: 22000,
    desc: 'Postur ksatria astral agung berbahu kristal emas & zirah kosmik kelas tertinggi',
    buffLabel: '+45% LexBux · +3 Hati · Mythical',
    hasVfx: true,
    coinBonusPct: 45,
    extraHearts: 3,
  },

  /* ==================== GAYA RAMBUT 3D BERVOLUME (HAIRSTYLES) ==================== */
  {
    id: 'hair_spiky',
    category: 'hair',
    shopTab: 'hair',
    tier: 'murah',
    swatchColors: ['#3E2723', '#1E293B'],
    name: 'Spiky Hair (Runcing)',
    price: 80,
    desc: 'Rambut 3D runcing bervolume gaya pahlawan anime yang keren',
    buffLabel: '+5% Kecepatan Gerak',
    speedBonusPct: 5,
  },
  {
    id: 'hair_ponytail',
    category: 'hair',
    shopTab: 'hair',
    tier: 'murah',
    swatchColors: ['#78350F', '#FACC15'],
    name: 'Long Ponytail',
    price: 160,
    desc: 'Kuncir panjang 3D dengan pita emas yang bergoyang saat berjalan',
    buffLabel: '+8% Kecepatan Gerak',
    speedBonusPct: 8,
  },
  {
    id: 'hair_afro',
    category: 'hair',
    shopTab: 'hair',
    tier: 'menengah',
    swatchColors: ['#27272A', '#52525B'],
    name: 'Curly Afro (Kribo Lucu)',
    price: 240,
    desc: 'Rambut kribo 3D bundar tebal super lucu dan mencuri perhatian',
    buffLabel: '+10% Koin LexBux',
    coinBonusPct: 10,
  },
  {
    id: 'hair_twintails',
    category: 'hair',
    shopTab: 'hair',
    tier: 'menengah',
    swatchColors: ['#EC4899', '#F472B6'],
    name: 'Cute Twin-Tails',
    price: 310,
    desc: 'Rambut kuncir dua 3D manis dengan pita warna-warni yang memantul',
    buffLabel: '+10% Koin LexBux',
    coinBonusPct: 10,
  },
  {
    id: 'hair_cyber_neon',
    category: 'hair',
    shopTab: 'hair',
    tier: 'tinggi',
    swatchColors: ['#22D3EE', '#A855F7'],
    name: 'Cyber Neon Hair',
    price: 1150,
    desc: 'Rambut 3D futuristik bercahaya gradasi cyan-ungu yang menyala di 3D',
    buffLabel: '+20% Koin LexBux · Glow Neon',
    hasVfx: true,
    coinBonusPct: 20,
  },
  {
    id: 'hair_supernova_flame',
    category: 'hair',
    shopTab: 'hair',
    tier: 'mythical',
    swatchColors: ['#F97316', '#FDE047'],
    name: 'Supernova Flame Hair',
    price: 5500,
    desc: 'Rambut kobaran api supernova 3D berkilau emas-jingga yang menyala dinamis',
    buffLabel: '+20% Speed · Flame VFX',
    hasVfx: true,
    speedBonusPct: 20,
  },
  {
    id: 'hair_galaxy_aurora',
    category: 'hair',
    shopTab: 'hair',
    tier: 'mythical',
    swatchColors: ['#8B5CF6', '#2DD4BF'],
    name: 'Galaxy Aurora Crown-Hair',
    price: 16000,
    desc: 'Rambut kristal galaksi aurora berpadu mahkota bintang emas yang berkilauan',
    buffLabel: '+35% LexBux · Aurora Crown',
    hasVfx: true,
    coinBonusPct: 35,
  },

  /* ==================== PAKAIAN & SEPATU: BAJU (5 ITEM) ==================== */
  {
    id: 'outfit_classic',
    category: 'outfit',
    shopTab: 'costume',
    tier: 'default',
    swatchColors: ['#2563EB', '#FFFFFF'],
    name: "Classic Blue 'K' Tee",
    price: 0,
    desc: "Kaos biru klasik ikonik Kenzo dengan emblem huruf 'K' putih di dada (Default)",
    buffLabel: 'Baju Bawaan (Default)',
    isDefaultFree: true,
  },
  {
    id: 'outfit_hoodie',
    category: 'outfit',
    shopTab: 'costume',
    tier: 'murah',
    swatchColors: ['#DC2626', '#F8FAFC'],
    name: 'Red Explorer Hoodie',
    price: 70,
    desc: 'Jaket hoodie merah cerah bertali putih dengan kantong depan & tudung 3D keren',
    buffLabel: '+1 Maksimal Hati',
    extraHearts: 1,
  },
  {
    id: 'outfit_scout',
    category: 'outfit',
    shopTab: 'costume',
    tier: 'menengah',
    swatchColors: ['#4D7C0F', '#D97706'],
    name: 'Green Scout Jacket',
    price: 180,
    desc: 'Rompi petualang hijau zaitun bersaku lengkap dengan kerah & sabuk emas',
    buffLabel: '+1 Maksimal Hati',
    extraHearts: 1,
  },
  {
    id: 'outfit_cyber',
    category: 'outfit',
    shopTab: 'costume',
    tier: 'tinggi',
    swatchColors: ['#0F172A', '#22D3EE'],
    name: 'Cyber Tech Armor',
    price: 450,
    desc: 'Baju zirah biru gelap futuristik dengan garis energi neon cyan menyala',
    buffLabel: '+2 Maksimal Hati · Neon Glow',
    hasVfx: true,
    extraHearts: 2,
  },
  {
    id: 'outfit_champion',
    category: 'outfit',
    shopTab: 'costume',
    tier: 'sultan',
    swatchColors: ['#F59E0B', '#FEF08A'],
    name: 'Golden Champion Suit',
    price: 950,
    desc: 'Jas emas juara mewah berkerah tuxedo dengan emblem bintang emas berkilau di dada',
    buffLabel: '+2 Maksimal Hati · +10% LexBux',
    hasVfx: true,
    extraHearts: 2,
    coinBonusPct: 10,
  },
  {
    id: 'outfit_galactic_emperor',
    category: 'outfit',
    shopTab: 'costume',
    tier: 'mythical',
    swatchColors: ['#4C1D95', '#FACC15'],
    name: 'Galactic Emperor Coat',
    price: 12000,
    desc: 'Jubah kaisar galaksi ungu kosmik berkerah tinggi, bahu emas & inti bintang bercahaya',
    buffLabel: '+25% LexBux · +2 Hati · Mythical',
    hasVfx: true,
    coinBonusPct: 25,
    extraHearts: 2,
  },

  /* ==================== PAKAIAN & SEPATU: CELANA (4 ITEM) ==================== */
  {
    id: 'pants_navy',
    category: 'pants',
    shopTab: 'costume',
    tier: 'default',
    swatchColors: ['#1E293B', '#334155'],
    name: 'Dark Navy Pants',
    price: 0,
    desc: 'Celana biru dongker klasik yang rapi dan cocok untuk semua baju (Default)',
    buffLabel: 'Celana Bawaan (Default)',
    isDefaultFree: true,
  },
  {
    id: 'pants_cargo',
    category: 'pants',
    shopTab: 'costume',
    tier: 'murah',
    swatchColors: ['#A16207', '#D97706'],
    name: 'Adventure Cargo Shorts',
    price: 65,
    desc: 'Celana kargo pendek cokelat khaki berkantong samping 3D untuk jelajah lincah',
    buffLabel: '+5% Kecepatan Gerak',
    speedBonusPct: 5,
  },
  {
    id: 'pants_denim',
    category: 'pants',
    shopTab: 'costume',
    tier: 'menengah',
    swatchColors: ['#1D4ED8', '#93C5FD'],
    name: 'Denim Explorer Jeans',
    price: 160,
    desc: 'Celana jins biru klasik bergaya petualang dengan lipatan manset bawah 3D',
    buffLabel: '+10% Koin LexBux',
    coinBonusPct: 10,
  },
  {
    id: 'pants_cyber',
    category: 'pants',
    shopTab: 'costume',
    tier: 'tinggi',
    swatchColors: ['#0F172A', '#38BDF8'],
    name: 'Cyber Neon Trousers',
    price: 420,
    desc: 'Celana hitam futuristik dengan strip lampu neon cyan menyala di sisi kaki',
    buffLabel: '+15% Kecepatan Gerak · Neon',
    hasVfx: true,
    speedBonusPct: 15,
  },
  {
    id: 'pants_hyperdrive_quantum',
    category: 'pants',
    shopTab: 'costume',
    tier: 'mythical',
    swatchColors: ['#0F172A', '#E879F9'],
    name: 'Hyperdrive Quantum Pants',
    price: 7500,
    desc: 'Celana zirah kuantum obsidian dengan jalur energi cyan-magenta & pelindung lutut emas',
    buffLabel: '+25% Speed · +15% LexBux · Quantum',
    hasVfx: true,
    speedBonusPct: 25,
    coinBonusPct: 15,
  },

  /* ==================== PAKAIAN & SEPATU: SEPATU (4 ITEM) ==================== */
  {
    id: 'shoes_classic',
    category: 'shoes',
    shopTab: 'costume',
    tier: 'default',
    swatchColors: ['#EF4444', '#FFFFFF'],
    name: 'Red Classic Sneakers',
    price: 0,
    desc: 'Sneakers merah klasik bersol putih yang nyaman dipakai sehari-hari (Default)',
    buffLabel: 'Sepatu Bawaan (Default)',
    isDefaultFree: true,
  },
  {
    id: 'shoes_sprint',
    category: 'shoes',
    shopTab: 'costume',
    tier: 'murah',
    swatchColors: ['#2563EB', '#FACC15'],
    name: 'Sporty Runner Shoes',
    price: 80,
    desc: 'Sepatu lari biru elektrik bersol tebal & strip kecepatan untuk berlari kencang',
    buffLabel: '+15% Kecepatan Gerak',
    speedBonusPct: 15,
  },
  {
    id: 'shoes_turbo',
    category: 'shoes',
    shopTab: 'costume',
    tier: 'menengah',
    swatchColors: ['#78350F', '#F59E0B'],
    name: 'Jungle Trekker Boots',
    price: 200,
    desc: 'Sepatu bot petualang cokelat tua bertali emas tangguh untuk segala medan',
    buffLabel: '+22% Kecepatan Gerak',
    speedBonusPct: 22,
  },
  {
    id: 'shoes_rocket',
    category: 'shoes',
    shopTab: 'costume',
    tier: 'tinggi',
    swatchColors: ['#F8FAFC', '#38BDF8'],
    name: 'Rocket Hover Boots',
    price: 500,
    desc: 'Sepatu futuristik putih-emas dengan cahaya thruster biru menyala di tumit',
    buffLabel: '+30% Kecepatan Gerak · Thruster',
    hasVfx: true,
    speedBonusPct: 30,
  },
  {
    id: 'shoes_phoenix_jet',
    category: 'shoes',
    shopTab: 'costume',
    tier: 'mythical',
    swatchColors: ['#DC2626', '#FACC15'],
    name: 'Phoenix Jet Boots',
    price: 15000,
    desc: 'Sepatu bot jet phoenix merah-emas bersayap samping & dorongan api plasma super cepat',
    buffLabel: '+45% Speed · Phoenix Jet VFX',
    hasVfx: true,
    speedBonusPct: 45,
  },

  /* ==================== TOPI & MAHKOTA (AKSESORI KEPALA) ==================== */
  {
    id: 'cap',
    category: 'hat',
    shopTab: 'accessory',
    tier: 'murah',
    swatchColors: ['#EF4444', '#FACC15'],
    name: 'Red Explorer Cap',
    price: 50,
    desc: 'Topi petualang merah cerah dengan emblem emas ikonik',
    buffLabel: '+10% Koin LexBux',
    coinBonusPct: 10,
  },
  {
    id: 'hat_ranger',
    category: 'hat',
    shopTab: 'accessory',
    tier: 'menengah',
    swatchColors: ['#10B981', '#F59E0B'],
    name: 'Emerald Ranger Hat',
    price: 180,
    desc: 'Topi rimba hijau zamrud beraksen pita amber',
    buffLabel: '+20% Koin LexBux',
    coinBonusPct: 20,
  },
  {
    id: 'hat_crown',
    category: 'hat',
    shopTab: 'accessory',
    tier: 'tinggi',
    swatchColors: ['#FACC15', '#EF4444'],
    name: 'Royal Gold Crown',
    price: 450,
    desc: 'Mahkota emas kerajaan dengan permata rubi mewah',
    buffLabel: '+25% Koin LexBux',
    coinBonusPct: 25,
  },

  /* ==================== AKSESORI BIASA & EFEK VISUAL (VFX) ==================== */
  {
    id: 'acc_shades',
    category: 'accessory',
    shopTab: 'accessory',
    tier: 'murah',
    swatchColors: ['#0F172A', '#94A3B8'],
    name: 'Cool Shades',
    price: 65,
    desc: 'Kacamata hitam bergaya keren yang melindungi dari silau matahari',
    buffLabel: '1x Perisai Kesalahan / Misi',
    mistakeShield: 1,
  },
  {
    id: 'visor',
    category: 'accessory',
    shopTab: 'accessory',
    tier: 'murah',
    swatchColors: ['#0F172A', '#22D3EE'],
    name: 'Cyber Visor',
    price: 110,
    desc: 'Kacamata visor cyan bercahaya futuristik untuk fokus misi',
    buffLabel: '1x Perisai Kesalahan / Misi',
    mistakeShield: 1,
  },
  {
    id: 'hat_propeller',
    category: 'hat',
    shopTab: 'accessory',
    tier: 'murah',
    swatchColors: ['#EF4444', '#38BDF8'],
    name: 'Propeller Hat',
    price: 120,
    desc: 'Topi warna-warni dengan baling-baling 3D yang terus berputar cepat',
    buffLabel: '+10% Kecepatan · Baling Berputar',
    hasVfx: true,
    speedBonusPct: 10,
  },
  {
    id: 'acc_mini_backpack',
    category: 'accessory',
    shopTab: 'accessory',
    tier: 'menengah',
    swatchColors: ['#3B82F6', '#FACC15'],
    name: 'Mini Backpack',
    price: 140,
    desc: 'Ransel sekolah 3D mungil biru-kuning untuk membawa buku petualangan',
    buffLabel: '1x Perisai Kesalahan / Misi',
    mistakeShield: 1,
  },
  {
    id: 'acc_pack',
    category: 'accessory',
    shopTab: 'accessory',
    tier: 'menengah',
    swatchColors: ['#D97706', '#38BDF8'],
    name: 'Explorer Backpack',
    price: 260,
    desc: 'Tas ransel penjelajah lengkap dengan antena radar pelindung',
    buffLabel: '1x Perisai Kesalahan / Misi',
    mistakeShield: 1,
  },
  {
    id: 'sword',
    category: 'accessory',
    shopTab: 'accessory',
    tier: 'menengah',
    swatchColors: ['#FACC15', '#78350F'],
    name: 'Golden Hero Blade',
    price: 390,
    desc: 'Pedang emas ikonik dengan aura pelindung di setiap misi',
    buffLabel: '1x Perisai Kesalahan / Misi',
    mistakeShield: 1,
  },
  {
    id: 'vfx_sparkle_crown',
    category: 'hat',
    shopTab: 'accessory',
    tier: 'sultan',
    swatchColors: ['#FDE047', '#F59E0B'],
    name: 'Golden Sparkle Crown',
    price: 1500,
    desc: 'Mahkota emas Sultan dengan partikel kilau bintang melayang di atas kepala',
    buffLabel: '+30% Koin LexBux · VFX Bintang',
    hasVfx: true,
    coinBonusPct: 30,
  },
  {
    id: 'vfx_cyber_wings',
    category: 'backVfx',
    shopTab: 'accessory',
    tier: 'sultan',
    swatchColors: ['#38BDF8', '#FACC15'],
    name: 'Cyber Hero Wings',
    price: 1650,
    desc: 'Sayap energi 3D di punggung yang mengepak halus saat Kenzo berjalan',
    buffLabel: '+20% Kecepatan · 1x Perisai · VFX Sayap',
    hasVfx: true,
    speedBonusPct: 20,
    mistakeShield: 1,
  },
  {
    id: 'vfx_step_aura',
    category: 'auraVfx',
    shopTab: 'accessory',
    tier: 'sultan',
    swatchColors: ['#38BDF8', '#F97316'],
    name: 'Lightning & Fire Step Aura',
    price: 1850,
    desc: 'Cincin cahaya petir & api di sekitar kaki + jejak partikel energi saat berlari',
    buffLabel: '+30% Koin LexBux · +12% Speed · VFX Aura',
    hasVfx: true,
    coinBonusPct: 30,
    speedBonusPct: 12,
  },
  {
    id: 'vfx_archangel_wings',
    category: 'backVfx',
    shopTab: 'accessory',
    tier: 'mythical',
    swatchColors: ['#FACC15', '#E0F2FE'],
    name: 'Archangel Mech Wings',
    price: 14000,
    desc: 'Sayap mecha malaikat agung 6-bilah emas & energi cahaya langit yang mengepak megah',
    buffLabel: '+30% Speed · +20% LexBux · 1x Perisai',
    hasVfx: true,
    speedBonusPct: 30,
    coinBonusPct: 20,
    mistakeShield: 1,
  },
  {
    id: 'vfx_supreme_dragon_aura',
    category: 'auraVfx',
    shopTab: 'accessory',
    tier: 'mythical',
    swatchColors: ['#FACC15', '#F97316'],
    name: 'Supreme Dragon Aura & Halo',
    price: 25000,
    desc: 'Aura cincin naga emas berputar megah & mahkota cahaya Halo melayang di atas kepala',
    buffLabel: '+60% LexBux · +40% Speed · +3 Hati',
    hasVfx: true,
    coinBonusPct: 60,
    speedBonusPct: 40,
    extraHearts: 3,
  },
];

export const WORLD_W = 3200;
export const WORLD_H = 3200;
export const WORLD_SCALE_VERSION = 2;

export const SHOP_BUILDING = { x: 1730, y: 660, w: 180, h: 120, doorX: 1820, doorY: 796 };
export const RIVER = { x: 2130, w: 180 };
export const BRIDGE = { x: 2110, y: 1380, w: 220, h: 120 };
export const BRIDGE_SOUTH = { x: 2110, y: 2180, w: 220, h: 115 };
export const CHEST = { x: 1600, y: 800 };
export const RANK_GATE = { x: 1900, y: 2670 };

export const TREES = [
  // Southwest District (around Kenzo's House & Garden)
  { x: 470, y: 2140 },
  { x: 520, y: 2510 },
  { x: 960, y: 2490 },
  { x: 640, y: 1920 },
  { x: 840, y: 1760 },
  // West-Central Highway & Groves
  { x: 1160, y: 1960 },
  { x: 1080, y: 1560 },
  { x: 1360, y: 1680 },
  { x: 1380, y: 1210 },
  { x: 1150, y: 1140 },
  // North-Center District (Smart School & Town Market perimeter)
  { x: 1120, y: 740 },
  { x: 1250, y: 500 },
  { x: 1610, y: 520 },
  { x: 1980, y: 580 },
  { x: 1960, y: 920 },
  { x: 1420, y: 1010 },
  // West Riverbank Groves
  { x: 1960, y: 1230 },
  { x: 1970, y: 1580 },
  { x: 1960, y: 1990 },
  // East Island District (Officer Bob & East Overlook)
  { x: 2440, y: 1180 },
  { x: 2640, y: 1320 },
  { x: 2790, y: 1640 },
  { x: 2770, y: 1990 },
  { x: 2450, y: 2050 },
  { x: 2590, y: 2380 },
  // South Adventure Hills District
  { x: 1210, y: 2520 },
  { x: 1480, y: 2430 },
  { x: 1640, y: 2760 },
  { x: 2150, y: 2640 },
  { x: 1540, y: 2110 },
];
