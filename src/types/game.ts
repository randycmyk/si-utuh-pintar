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
  // Faces / Full 3D Heads, Helmets & Masks
  | 'face_chibi'
  | 'face_goofy'
  | 'face_handsome'
  | 'face_pretty'
  | 'face_horror'
  | 'face_cyber_helmet'
  | 'face_celestial_visor'
  | 'face_dragon_mask'
  // Body Types (Distinct 3D Anatomy)
  | 'body_standard'
  | 'body_mini'
  | 'body_slim'
  | 'body_chubby'
  | 'body_giant'
  | 'body_cyborg_mecha'
  | 'body_aether_titan'
  | 'body_astral_knight'
  // Layered 3D Hairstyles
  | 'hair_spiky'
  | 'hair_ponytail'
  | 'hair_afro'
  | 'hair_twintails'
  | 'hair_wavy'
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

export type PlayerActionState =
  | 'idle'
  | 'walk'
  | 'sprint'
  | 'jump'
  | 'sit'
  | 'wave'
  | 'cheer';

export type YardDecorType =
  | 'flower_garden'
  | 'garden_lamps'
  | 'neon_fountain'
  | 'pine_hedge'
  | 'stone_lanterns'
  | 'royal_statue';

export interface HouseProfile {
  houseLevel: 1 | 2 | 3 | 4;
  wallColor: string;
  roofColor: string;
  yardDecorType: YardDecorType;
  ownedFurniture: string[];
}

export interface ActiveHouseView {
  ownerId: PlayerId;
  displayName: string;
  plotIndex: number;
  rankIndex: number;
  houseProfile: HouseProfile;
  isOwnHouse: boolean;
}

export interface PlayerRecord {
  playerId: PlayerId;
  displayName: string;
  heldItem: CarryItemId | null;
  heldWorldItemId: string | null;
  avatarAppearance: EquippedLoadout;
  houseProfile?: HouseProfile;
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
  hasCreatedCharacter?: boolean;

  completedMainMissions: number;
  completedMissionIds: number[];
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

export type MissionCategory =
  | 'Vocabulary'
  | 'Grammar'
  | 'Dialogue'
  | 'World Activity'
  | 'Social';

export type MissionActionKind =
  | 'vocab_quiz'
  | 'word_blocks'
  | 'dialogue_roleplay'
  | 'world_activity'
  | 'social_action';

export type WorldActivityType =
  | 'fish_at_pier'
  | 'water_plants'
  | 'ride_vehicle'
  | 'sit_bench'
  | 'visit_landmark'
  | 'interact_animal'
  | 'inspect_furniture';

export type SocialActionType =
  | 'emote_wave'
  | 'emote_cheer'
  | 'visit_house'
  | 'try_shop_item'
  | 'send_chat'
  | 'pet_until';

export interface MissionActivityConfig {
  activityType: WorldActivityType;
  actionLabel: string;
  landmarkName?: string;
  /** Optional 2D game coordinates for landmark/spot activities */
  spotX?: number;
  spotY?: number;
  /** Optional 3D world coordinates (converted via worldToGame for upper zones) */
  spotWx?: number;
  spotWz?: number;
  vehicleId?: VehicleId;
  animalId?: AnimalId;
  buildingZone?: Exclude<ZoneId, 'outside'>;
}

export interface MissionSocialConfig {
  socialType: SocialActionType;
  actionLabel: string;
  suggestedPhrase?: string;
}

export interface LessonItem {
  npc: string;
  answer: string[];
  distractors: string[];
  typingCue: string;
  speechWrong: [string, string];
  indoHelp: string;
  /** Optional 4-choice options for Vocabulary Quiz missions */
  vocabOptions?: string[];
  vocabCorrect?: string;
}

export interface MainMissionDef {
  id: number;
  rankIndex: 0 | 1 | 2 | 3;
  regionId: WorldRegionId;
  category: MissionCategory;
  actionKind: MissionActionKind;
  title: string;
  instruction: string;
  instructionId: string;
  npcId: string;
  npcName: string;
  npcVoice: 'adult_male' | 'female' | 'robot' | 'until_playful';
  /** Globally unique prompt/question text for anti-duplicate validation */
  question: string;
  /** Spoken English learning line rewarded on completion */
  rewardPhraseEn: string;
  /** Indonesian explanation / Until Hint */
  indoHelp: string;
  /** Interactive challenge payload (used for Vocabulary, Grammar, Dialogue — and optional practice) */
  lessons: LessonItem[];
  activityConfig?: MissionActivityConfig;
  socialConfig?: MissionSocialConfig;
  rewardCoins: number;
}

export interface MissionSet {
  id?: number;
  category?: MissionCategory;
  actionKind?: MissionActionKind;
  title: string;
  npcName: string;
  npcVoice?: 'adult_male' | 'female' | 'robot' | 'until_playful';
  lessons: LessonItem[];
}

export type InteractTarget =
  | { type: 'mission_npc'; label: string; isMissionAction?: boolean }
  | { type: 'shop'; label: string; isMissionAction?: boolean }
  | { type: 'chest'; label: string; isMissionAction?: boolean }
  | { type: 'bridge'; label: string; isMissionAction?: boolean }
  | {
      type: 'world_activity_spot';
      missionId: number;
      activityType: WorldActivityType;
      actionLabel: string;
      x: number;
      y: number;
      label: string;
      isMissionAction?: boolean;
    }
  | {
      type: 'enter_building';
      zone: Exclude<ZoneId, 'outside'>;
      label: string;
      isMissionAction?: boolean;
      houseOwnerId?: PlayerId;
      houseOwnerName?: string;
      housePlotIndex?: number;
      houseRankIndex?: number;
      houseProfile?: HouseProfile;
      spawnOutsideX?: number;
      spawnOutsideY?: number;
    }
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
    title: 'Hover Capsule · 0.7x',
    scaleLabel: '0.7x',
    missionRange: '0 – 24 Missions',
    minMissions: 0,
    desc: 'Kapsul cokelat karamel hangat & putih mutiara mengilap dengan mata layar LED cyan menyala dan pendorong biru berdenyut.',
    skillTitle: 'Emergency Translator',
    skillDesc: 'Bantuan darurat Bahasa Indonesia saat sisa 1 hati.',
    shortSkill: 'Emergency Indo Hint (1♥)',
  },
  {
    ver: 'Until Scout',
    title: 'Cyber Cat Drone · 1.0x',
    scaleLabel: '1.0x',
    missionRange: '25 – 49 Missions',
    minMissions: 25,
    desc: 'Drone kucing cyber putih mutiara glossy & biru safir metalik, visor cyan neon, sayap berujung biru elektrik & riak udara biru.',
    skillTitle: 'Tactical Hint x2',
    skillDesc: 'Kuota Until Hint bertambah menjadi 2x per misi (bisa dipakai kapan saja).',
    shortSkill: '2x Until Hint / Misi',
  },
  {
    ver: 'Until Guardian',
    title: 'Mecha Knight · 1.35x',
    scaleLabel: '1.35x',
    missionRange: '50 – 74 Missions',
    minMissions: 50,
    desc: 'Ksatria mecha perak titanium & biru elektrik mengilap dengan inti kristal dada, halo punggung cyan terang & percikan energi biru naik.',
    skillTitle: 'Perfect Streak Bonus',
    skillDesc: 'Bonus +15 LexBux setiap menyelesaikan misi tanpa salah (Perfect) + 2x Hint.',
    shortSkill: '+15 LexBux Perfect · 2x Hint',
  },
  {
    ver: 'Until Sovereign',
    title: 'Celestial Dragon-Mecha · 1.75x',
    scaleLabel: '1.75x',
    missionRange: '75 – 100 Missions',
    minMissions: 75,
    desc: 'Roh naga-mecha emas murni bersinar & putih marmer dengan 4 sayap cahaya emas-oranye, ekor naga meliuk, mahkota kristal & bintang emas mengorbit.',
    skillTitle: 'Guardian Mastery',
    skillDesc: 'Otomatis petunjuk kata pertama di setiap soal & bonus +25% total LexBux.',
    shortSkill: 'Auto 1st-Word Hint · +25% LexBux',
  },
] as const;

export const SHOP_CATEGORY_LABELS: Record<ShopCategory, string> = {
  face: 'Face / Head',
  body: 'Body Type',
  hair: 'Hairstyle',
  hat: 'Hat',
  outfit: 'Outfit',
  pants: 'Pants',
  shoes: 'Shoes',
  accessory: 'Accessory',
  backVfx: 'Wing VFX',
  auraVfx: 'Aura VFX',
};

export const SHOP_TAB_LABELS: Record<ShopTabId, string> = {
  all: 'All',
  face: 'Face / Head',
  body: 'Body Type',
  hair: 'Hair',
  costume: 'Clothing & Shoes',
  accessory: 'Accessories & Effects',
};

export const CLOTHING_SUBTAB_LABELS: Record<ClothingSubTabId, string> = {
  all: 'All',
  outfit: 'Outfit',
  pants: 'Pants',
  shoes: 'Shoes',
};

export const SHOP_TIER_LABELS: Record<ShopItemTier, string> = {
  default: 'Default',
  murah: 'Starter',
  menengah: 'Classic',
  tinggi: 'Rare',
  sultan: 'Legend VFX',
  mythical: 'MYTHICAL',
};

export const SHOP_CATALOG: ShopItem[] = [
  /* ==================== FACE / HEAD ==================== */
  {
    id: 'face_chibi',
    category: 'face',
    shopTab: 'face',
    tier: 'murah',
    swatchColors: ['#FFCC99', '#F472B6'],
    name: 'Cute Chibi + Cat Headset',
    price: 60,
    desc: 'Expressive 3D face with rosy cheeks and a pastel 3D cat-ear gaming headset',
    buffLabel: '+5% LexBux Coins',
    coinBonusPct: 5,
  },
  {
    id: 'face_goofy',
    category: 'face',
    shopTab: 'face',
    tier: 'murah',
    swatchColors: ['#FFCC99', '#22D3EE'],
    name: 'Goofy Inventor Glasses',
    price: 75,
    desc: 'Playful 3D expression paired with oversized glossy round inventor glasses',
    buffLabel: '+5% Move Speed',
    speedBonusPct: 5,
  },
  {
    id: 'face_handsome',
    category: 'face',
    shopTab: 'face',
    tier: 'menengah',
    swatchColors: ['#FDBA74', '#2563EB'],
    name: 'Hero Pilot Shades & Comms',
    price: 220,
    desc: 'Confident 3D hero look with sleek sport shades and a glowing tactical earpiece',
    buffLabel: '+10% LexBux Coins',
    coinBonusPct: 10,
  },
  {
    id: 'face_pretty',
    category: 'face',
    shopTab: 'face',
    tier: 'menengah',
    swatchColors: ['#FFE0BD', '#EC4899'],
    name: 'Starlight Pearl Headset',
    price: 240,
    desc: 'Sweet sparkling 3D face framed by a rose-gold star headset & pearl ear cuffs',
    buffLabel: '+10% LexBux Coins',
    coinBonusPct: 10,
  },
  {
    id: 'face_horror',
    category: 'face',
    shopTab: 'face',
    tier: 'tinggi',
    swatchColors: ['#94A3B8', '#00F0FF'],
    name: 'Steel Mecha Head',
    price: 850,
    desc: 'Full 3D steel-plated mecha head with armored jaw, twin antennas & glowing LED eyes',
    buffLabel: '+15% LexBux · Mecha LED',
    hasVfx: true,
    coinBonusPct: 15,
  },
  {
    id: 'face_cyber_helmet',
    category: 'face',
    shopTab: 'face',
    tier: 'sultan',
    swatchColors: ['#F8FAFC', '#00F0FF'],
    name: 'Cyber Neon Visor Helmet',
    price: 1450,
    desc: 'Aerodynamic 3D cyber helmet with a curved wrap-around glowing neon cyan visor',
    buffLabel: '+20% LexBux · Neon Visor',
    hasVfx: true,
    coinBonusPct: 20,
  },
  {
    id: 'face_celestial_visor',
    category: 'face',
    shopTab: 'face',
    tier: 'mythical',
    swatchColors: ['#FACC15', '#38BDF8'],
    name: 'Celestial Halo Head',
    price: 6500,
    desc: 'Luminous 3D celestial head with golden wing crests & a floating rotating halo crown',
    buffLabel: '+25% LexBux · Floating Halo',
    hasVfx: true,
    coinBonusPct: 25,
  },
  {
    id: 'face_dragon_mask',
    category: 'face',
    shopTab: 'face',
    tier: 'mythical',
    swatchColors: ['#FFD700', '#EF4444'],
    name: 'Carved Golden Dragon Mask',
    price: 18000,
    desc: 'Sculpted pure-gold 3D dragon helm with carved snout, blazing eyes & swept twin horns',
    buffLabel: '+40% LexBux · Dragon Helm',
    hasVfx: true,
    coinBonusPct: 40,
  },

  /* ==================== BODY PROPORTIONS (DISTINCT 3D ANATOMY) ==================== */
  {
    id: 'body_standard',
    category: 'body',
    shopTab: 'body',
    tier: 'default',
    swatchColors: ['#2563EB', '#1E293B'],
    name: 'Standard Athletic Hero',
    price: 0,
    desc: 'Heroic humanoid anatomy with sculpted broad shoulders and articulated joints (Default)',
    buffLabel: 'Balanced Build (Default)',
    isDefaultFree: true,
  },
  {
    id: 'body_mini',
    category: 'body',
    shopTab: 'body',
    tier: 'murah',
    swatchColors: ['#34D399', '#38BDF8'],
    name: 'Cute Chibi Body',
    price: 90,
    desc: 'Adorable oversized head paired with a tiny rounded chibi torso & nimble limbs',
    buffLabel: '+10% Move Speed',
    speedBonusPct: 10,
  },
  {
    id: 'body_slim',
    category: 'body',
    shopTab: 'body',
    tier: 'menengah',
    swatchColors: ['#60A5FA', '#0F172A'],
    name: 'Slim Agile Runner',
    price: 260,
    desc: 'Sleek tall sculpted humanoid silhouette with tapered waist and articulated joints',
    buffLabel: '+8% Move Speed',
    speedBonusPct: 8,
  },
  {
    id: 'body_chubby',
    category: 'body',
    shopTab: 'body',
    tier: 'menengah',
    swatchColors: ['#F59E0B', '#FB923C'],
    name: 'Cute Plump Hero',
    price: 320,
    desc: 'Cheerful rounded plump torso and sturdy sculpted limbs with extra heart durability',
    buffLabel: '+1 Max Heart',
    extraHearts: 1,
  },
  {
    id: 'body_giant',
    category: 'body',
    shopTab: 'body',
    tier: 'tinggi',
    swatchColors: ['#FACC15', '#1D4ED8'],
    name: 'Athletic Titan Frame',
    price: 980,
    desc: 'Towering V-tapered athletic silhouette with broad sculpted shoulders and armored joints',
    buffLabel: '+15% LexBux Coins',
    coinBonusPct: 15,
  },
  {
    id: 'body_cyborg_mecha',
    category: 'body',
    shopTab: 'body',
    tier: 'sultan',
    swatchColors: ['#CBD5E1', '#00F0FF'],
    name: 'Cyborg Mecha Frame',
    price: 1750,
    desc: 'Full metallic robotic chassis with cylindrical hydraulic joints, layered chest armor & glowing reactor core',
    buffLabel: '+18% Speed · +2 Hearts · Reactor',
    hasVfx: true,
    speedBonusPct: 18,
    extraHearts: 2,
  },
  {
    id: 'body_aether_titan',
    category: 'body',
    shopTab: 'body',
    tier: 'mythical',
    swatchColors: ['#38BDF8', '#FDE047'],
    name: 'Aether Mecha Titan',
    price: 8500,
    desc: 'Advanced sky-titanium mecha body with hydraulic joints, spinning energy core & winged shoulder fins',
    buffLabel: '+25% Speed · +2 Hearts · Mythical',
    hasVfx: true,
    speedBonusPct: 25,
    extraHearts: 2,
  },
  {
    id: 'body_astral_knight',
    category: 'body',
    shopTab: 'body',
    tier: 'mythical',
    swatchColors: ['#818CF8', '#38BDF8'],
    name: 'Astral Elemental Body',
    price: 22000,
    desc: 'Semi-transparent luminous cosmic body with a glowing spinning crystal heart & radiant edge aura',
    buffLabel: '+45% LexBux · +3 Hearts · Astral',
    hasVfx: true,
    coinBonusPct: 45,
    extraHearts: 3,
  },

  /* ==================== LAYERED 3D HAIRSTYLES ==================== */
  {
    id: 'hair_spiky',
    category: 'hair',
    shopTab: 'hair',
    tier: 'murah',
    swatchColors: ['#3E2723', '#78350F'],
    name: 'Spiky Layered Hero Hair',
    price: 80,
    desc: 'Dynamic multi-layered sculpted spiky tufts with angled front bangs & swept crown locks',
    buffLabel: '+5% Move Speed',
    speedBonusPct: 5,
  },
  {
    id: 'hair_ponytail',
    category: 'hair',
    shopTab: 'hair',
    tier: 'murah',
    swatchColors: ['#78350F', '#FACC15'],
    name: 'Flowing Layered Ponytail',
    price: 160,
    desc: 'Voluminous multi-strand curved ponytail tied with a golden ribbon that sways gracefully',
    buffLabel: '+8% Move Speed',
    speedBonusPct: 8,
  },
  {
    id: 'hair_afro',
    category: 'hair',
    shopTab: 'hair',
    tier: 'menengah',
    swatchColors: ['#27272A', '#52525B'],
    name: 'Voluminous Curl Crown',
    price: 240,
    desc: 'Lush sculpted 3D curls layered in rich tonal volume around the crown and temples',
    buffLabel: '+10% LexBux Coins',
    coinBonusPct: 10,
  },
  {
    id: 'hair_twintails',
    category: 'hair',
    shopTab: 'hair',
    tier: 'menengah',
    swatchColors: ['#EC4899', '#38BDF8'],
    name: 'Swirling Twin-Tails',
    price: 310,
    desc: 'Multi-strand cascading pink twin-tails with layered bangs & bouncy crystal ribbon bows',
    buffLabel: '+10% LexBux Coins',
    coinBonusPct: 10,
  },
  {
    id: 'hair_wavy',
    category: 'hair',
    shopTab: 'hair',
    tier: 'tinggi',
    swatchColors: ['#0284C7', '#38BDF8'],
    name: 'Ocean Wave Layered Hair',
    price: 480,
    desc: 'Voluminous S-curved wavy locks cascading around the shoulders with flowing motion',
    buffLabel: '+14% LexBux · Wavy Sway',
    hasVfx: true,
    coinBonusPct: 14,
  },
  {
    id: 'hair_cyber_neon',
    category: 'hair',
    shopTab: 'hair',
    tier: 'tinggi',
    swatchColors: ['#22D3EE', '#A855F7'],
    name: 'Cyber Neon Layered Hair',
    price: 1150,
    desc: 'Sculpted anime-swept layers glowing with electric cyan-to-magenta emissive strand tips',
    buffLabel: '+20% LexBux · Neon Tips',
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
    desc: 'Blazing multi-layered curved fire locks with solar-gold gradient tips that flicker & sway',
    buffLabel: '+20% Speed · Flame Sway',
    hasVfx: true,
    speedBonusPct: 20,
  },
  {
    id: 'hair_galaxy_aurora',
    category: 'hair',
    shopTab: 'hair',
    tier: 'mythical',
    swatchColors: ['#8B5CF6', '#2DD4BF'],
    name: 'Galaxy Aurora Crystal Hair',
    price: 16000,
    desc: 'Flowing aurora-gradient locks tipped with glowing crystal prisms & a floating starlight tiara',
    buffLabel: '+35% LexBux · Crystal Glow',
    hasVfx: true,
    coinBonusPct: 35,
  },

  /* ==================== OUTFITS ==================== */
  {
    id: 'outfit_classic',
    category: 'outfit',
    shopTab: 'costume',
    tier: 'default',
    swatchColors: ['#2563EB', '#FFFFFF'],
    name: 'Classic Adventurer Tee',
    price: 0,
    desc: 'Iconic classic blue explorer tee with a crisp white chest emblem (Default)',
    buffLabel: 'Starter Outfit (Default)',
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
    desc: 'Bright red hoodie with white drawstrings, front pocket, and 3D hood',
    buffLabel: '+1 Max Heart',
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
    desc: 'Olive explorer vest with utility pockets, collar, and golden belt',
    buffLabel: '+1 Max Heart',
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
    desc: 'Sleek dark-blue futuristic armor traced with glowing cyan neon lines',
    buffLabel: '+2 Max Hearts · Neon Glow',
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
    desc: 'Luxury golden tuxedo jacket adorned with a gleaming star emblem',
    buffLabel: '+2 Max Hearts · +10% LexBux',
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
    desc: 'Cosmic purple emperor coat with high collar, gold shoulders, and star core',
    buffLabel: '+25% LexBux · +2 Hearts · Mythical',
    hasVfx: true,
    coinBonusPct: 25,
    extraHearts: 2,
  },

  /* ==================== PANTS ==================== */
  {
    id: 'pants_navy',
    category: 'pants',
    shopTab: 'costume',
    tier: 'default',
    swatchColors: ['#1E293B', '#334155'],
    name: 'Dark Navy Pants',
    price: 0,
    desc: 'Clean classic dark navy pants that match every outfit (Default)',
    buffLabel: 'Starter Pants (Default)',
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
    desc: 'Khaki cargo shorts with 3D side pockets built for fast exploring',
    buffLabel: '+5% Move Speed',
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
    desc: 'Classic blue explorer jeans finished with crisp 3D folded cuffs',
    buffLabel: '+10% LexBux Coins',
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
    desc: 'Futuristic black trousers accented with glowing cyan side strips',
    buffLabel: '+15% Move Speed · Neon',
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
    desc: 'Obsidian quantum armor trousers with cyan-magenta energy rails and gold guards',
    buffLabel: '+25% Speed · +15% LexBux · Quantum',
    hasVfx: true,
    speedBonusPct: 25,
    coinBonusPct: 15,
  },

  /* ==================== SHOES ==================== */
  {
    id: 'shoes_classic',
    category: 'shoes',
    shopTab: 'costume',
    tier: 'default',
    swatchColors: ['#EF4444', '#FFFFFF'],
    name: 'Red Classic Sneakers',
    price: 0,
    desc: 'Comfortable classic red sneakers with clean white soles (Default)',
    buffLabel: 'Starter Shoes (Default)',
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
    desc: 'Electric blue running sneakers with cushioned soles and speed stripes',
    buffLabel: '+15% Move Speed',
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
    desc: 'Sturdy dark-brown explorer boots with golden laces for any terrain',
    buffLabel: '+22% Move Speed',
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
    desc: 'Futuristic white-and-gold hover boots with glowing blue heel thrusters',
    buffLabel: '+30% Move Speed · Thruster',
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
    desc: 'Crimson-and-gold phoenix jet boots with wing fins and plasma boost trails',
    buffLabel: '+45% Speed · Phoenix Jet VFX',
    hasVfx: true,
    speedBonusPct: 45,
  },

  /* ==================== HATS & CROWNS ==================== */
  {
    id: 'cap',
    category: 'hat',
    shopTab: 'accessory',
    tier: 'murah',
    swatchColors: ['#EF4444', '#FACC15'],
    name: 'Red Explorer Cap',
    price: 50,
    desc: 'Bright red adventurer cap featuring an iconic gold front emblem',
    buffLabel: '+10% LexBux Coins',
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
    desc: 'Emerald green ranger hat accented with a warm amber band',
    buffLabel: '+20% LexBux Coins',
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
    desc: 'Majestic golden crown inset with gleaming ruby gems',
    buffLabel: '+25% LexBux Coins',
    coinBonusPct: 25,
  },

  /* ==================== ACCESSORIES & EFFECTS (VFX) ==================== */
  {
    id: 'acc_shades',
    category: 'accessory',
    shopTab: 'accessory',
    tier: 'murah',
    swatchColors: ['#0F172A', '#94A3B8'],
    name: 'Cool Shades',
    price: 65,
    desc: 'Stylish dark sunglasses that keep you looking sharp in bright sunshine',
    buffLabel: '1x Mistake Shield / Mission',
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
    desc: 'Glowing cyan futuristic visor built for laser-sharp mission focus',
    buffLabel: '1x Mistake Shield / Mission',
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
    desc: 'Colorful cap topped with a 3D propeller that spins continuously',
    buffLabel: '+10% Speed · Spinning Top',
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
    desc: 'Compact blue-and-yellow 3D school backpack for carrying adventure notes',
    buffLabel: '1x Mistake Shield / Mission',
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
    desc: 'Rugged explorer pack equipped with a protective radar antenna',
    buffLabel: '1x Mistake Shield / Mission',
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
    desc: 'Iconic golden blade carrying a protective aura on every mission',
    buffLabel: '1x Mistake Shield / Mission',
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
    desc: 'Royal golden crown surrounded by floating starlight sparkle particles',
    buffLabel: '+30% LexBux · Star VFX',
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
    desc: '3D energy wings on your back that flap smoothly as you explore',
    buffLabel: '+20% Speed · 1x Shield · Wing VFX',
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
    desc: 'Blazing ring of lightning and fire around your feet with energy step trails',
    buffLabel: '+30% LexBux · +12% Speed · Aura VFX',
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
    desc: 'Six-blade golden mecha wings radiating sky-light energy as they flap',
    buffLabel: '+30% Speed · +20% LexBux · 1x Shield',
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
    desc: 'Orbiting golden dragon energy rings paired with a glowing heavenly halo',
    buffLabel: '+60% LexBux · +40% Speed · +3 Hearts',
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
  // Outer-perimeter & park-border framing trees only (fields, roads, plazas & building fronts kept 100% open)
  { x: 420, y: 2140 },
  { x: 470, y: 2560 },
  { x: 980, y: 2660 },
  { x: 1020, y: 620 },
  { x: 2680, y: 1220 },
  { x: 2860, y: 1660 },
  { x: 2840, y: 2040 },
  { x: 2580, y: 2480 },
];
