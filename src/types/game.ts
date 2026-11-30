export type ScreenState = 'SPLASH' | 'PLAYING';

export type InputMode = 'blocks' | 'typing' | 'speech';

export type ShopCategory = 'hat' | 'outfit' | 'shoes' | 'accessory';

export type ShopItemId =
  | 'cap'
  | 'hat_ranger'
  | 'hat_crown'
  | 'outfit_scout'
  | 'cape'
  | 'outfit_cyber'
  | 'shoes_sprint'
  | 'shoes_turbo'
  | 'shoes_rocket'
  | 'visor'
  | 'acc_pack'
  | 'sword';

export interface EquippedLoadout {
  hat: ShopItemId | null;
  outfit: ShopItemId | null;
  shoes: ShopItemId | null;
  accessory: ShopItemId | null;
}

export interface ShopItem {
  id: ShopItemId;
  category: ShopCategory;
  name: string;
  price: number;
  desc: string;
  buffLabel: string;
  coinBonusPct?: number;
  extraHearts?: number;
  speedBonusPct?: number;
  mistakeShield?: number;
}

export interface PersistedGameState {
  rankIndex: number;
  star: number;
  missionsInStar: number;
  totalMissions: number;
  activeLessonIdx: number;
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

export interface InteractTarget {
  type: 'mission_npc' | 'shop' | 'chest' | 'bridge';
  label: string;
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
    ver: 'Until v1.0',
    title: 'Mini Cat Bot',
    desc: 'Hovering companion with LED face',
    skillTitle: 'Emergency Translator',
    skillDesc: 'Bantuan darurat Bahasa Indonesia saat sisa 1 hati.',
    shortSkill: 'Emergency Indo Hint (1♥)',
  },
  {
    ver: 'Until v2.0',
    title: 'Scout Cat Bot',
    desc: 'Agile legs, blue scarf & radar pack',
    skillTitle: 'Tactical Hint x2',
    skillDesc: 'Kuota Until Hint bertambah menjadi 2x per misi (bisa dipakai kapan saja).',
    shortSkill: '2x Until Hint / Misi',
  },
  {
    ver: 'Until v3.0',
    title: 'Mecha Adventurer Cat',
    desc: 'Light armor & holographic visor',
    skillTitle: 'Perfect Streak Bonus',
    skillDesc: 'Bonus +15 LexBux setiap menyelesaikan misi tanpa salah (Perfect) + 2x Hint.',
    shortSkill: '+15 LexBux Perfect · 2x Hint',
  },
  {
    ver: 'Until v4.0',
    title: 'Cyber Guardian Cat',
    desc: 'Holo energy wings & gold aura',
    skillTitle: 'Guardian Mastery',
    skillDesc: 'Otomatis petunjuk kata pertama di setiap soal & bonus +25% total LexBux.',
    shortSkill: 'Auto 1st-Word Hint · +25% LexBux',
  },
] as const;

export const SHOP_CATEGORY_LABELS: Record<ShopCategory, string> = {
  hat: 'Topi',
  outfit: 'Baju',
  shoes: 'Sepatu',
  accessory: 'Aksesori',
};

export const SHOP_CATALOG: ShopItem[] = [
  // TOPI (Caps/Hats): +10% to +30% LexBux
  {
    id: 'cap',
    category: 'hat',
    name: 'Red Explorer Cap',
    price: 50,
    desc: 'Topi petualang merah cerah dengan emblem emas',
    buffLabel: '+10% Koin LexBux',
    coinBonusPct: 10,
  },
  {
    id: 'hat_ranger',
    category: 'hat',
    name: 'Emerald Ranger Hat',
    price: 110,
    desc: 'Topi rimba hijau zamrud beraksen pita amber',
    buffLabel: '+20% Koin LexBux',
    coinBonusPct: 20,
  },
  {
    id: 'hat_crown',
    category: 'hat',
    name: 'Royal Gold Crown',
    price: 220,
    desc: 'Mahkota emas berkilau dengan permata rubi',
    buffLabel: '+30% Koin LexBux',
    coinBonusPct: 30,
  },

  // BAJU (Outfits): +1 to +2 Max Hearts
  {
    id: 'outfit_scout',
    category: 'outfit',
    name: 'Scout Vest Jacket',
    price: 70,
    desc: 'Jaket rompi petualang hijau yang tangguh',
    buffLabel: '+1 Maks Hati (4♥)',
    extraHearts: 1,
  },
  {
    id: 'cape',
    category: 'outfit',
    name: 'Hero Cape Suit',
    price: 130,
    desc: 'Kostum pahlawan biru dengan jubah merah berkibar',
    buffLabel: '+1 Maks Hati (4♥)',
    extraHearts: 1,
  },
  {
    id: 'outfit_cyber',
    category: 'outfit',
    name: 'Cyber Knight Armor',
    price: 240,
    desc: 'Baju zirah titanium modern berpelindung emas',
    buffLabel: '+2 Maks Hati (5♥)',
    extraHearts: 2,
  },

  // SEPATU (Shoes): +15% to +30% Movement Speed
  {
    id: 'shoes_sprint',
    category: 'shoes',
    name: 'Crimson Sprint Shoes',
    price: 60,
    desc: 'Sepatu lari merah ringan untuk keliling pulau',
    buffLabel: '+15% Kecepatan Gerak',
    speedBonusPct: 15,
  },
  {
    id: 'shoes_turbo',
    category: 'shoes',
    name: 'Turbo Sky Boots',
    price: 135,
    desc: 'Sepatu bot biru langit dengan sayap kecepatan',
    buffLabel: '+22% Kecepatan Gerak',
    speedBonusPct: 22,
  },
  {
    id: 'shoes_rocket',
    category: 'shoes',
    name: 'Hyper Gold Jet-Boots',
    price: 230,
    desc: 'Sepatu jet emas dengan dorongan energi cepat',
    buffLabel: '+30% Kecepatan Gerak',
    speedBonusPct: 30,
  },

  // AKSESORI (Backpacks/Glasses): 1x Free Mistake Shield per Mission
  {
    id: 'visor',
    category: 'accessory',
    name: 'Cyber Visor',
    price: 80,
    desc: 'Kacamata visor cyan bercahaya futuristik',
    buffLabel: '1x Perisai Kesalahan / Misi',
    mistakeShield: 1,
  },
  {
    id: 'acc_pack',
    category: 'accessory',
    name: 'Explorer Backpack',
    price: 145,
    desc: 'Tas ransel petualang lengkap dengan radar pelindung',
    buffLabel: '1x Perisai Kesalahan / Misi',
    mistakeShield: 1,
  },
  {
    id: 'sword',
    category: 'accessory',
    name: 'Golden Hero Blade',
    price: 190,
    desc: 'Pedang emas ikonik dengan aura pelindung misi',
    buffLabel: '1x Perisai Kesalahan / Misi',
    mistakeShield: 1,
  },
];

export const WORLD_W = 1400;
export const WORLD_H = 1100;

export const SHOP_BUILDING = { x: 260, y: 310, w: 170, h: 115, doorX: 345, doorY: 440 };
export const RIVER = { x: 930, w: 120 };
export const BRIDGE = { x: 915, y: 495, w: 150, h: 115 };
export const CHEST = { x: 560, y: 270 };

export const TREES = [
  { x: 130, y: 200 },
  { x: 550, y: 160 },
  { x: 750, y: 220 },
  { x: 140, y: 520 },
  { x: 160, y: 840 },
  { x: 530, y: 920 },
  { x: 790, y: 890 },
  { x: 1180, y: 260 },
  { x: 1230, y: 540 },
  { x: 1170, y: 820 },
  { x: 730, y: 380 },
];

export const DEV_PRESETS = [
  { rank: 0, star: 1, title: 'NOOB ★1', sub: 'Until v1.0 · Word Blocks' },
  { rank: 1, star: 2, title: 'EXPLORER ★2', sub: 'Until v2.0 · Text Typing' },
  { rank: 1, star: 4, title: 'EXPLORER ★4', sub: 'Until v2.0 · Mic Speech' },
  { rank: 2, star: 3, title: 'ADVENTURER ★3', sub: 'Until v3.0 · Text Typing' },
  {
    rank: 3,
    star: 5,
    title: 'PRO ★5 — Cyber Guardian Until v4.0',
    sub: 'Auto 1st-Word Hint · +25% LexBux · Mic Speech',
    wide: true,
  },
] as const;
