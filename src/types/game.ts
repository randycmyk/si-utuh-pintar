export type ScreenState = 'SPLASH' | 'PLAYING';

export type InputMode = 'blocks' | 'typing' | 'speech';

export interface EquippedItems {
  cap: boolean;
  visor: boolean;
  cape: boolean;
  sword: boolean;
}

export type ShopItemId = keyof EquippedItems;

export interface ShopItem {
  id: ShopItemId;
  name: string;
  price: number;
  icon: string;
  desc: string;
}

export interface PersistedGameState {
  rankIndex: number;
  star: number;
  missionsInStar: number;
  totalMissions: number;
  coins: number;
  ownedItems: ShopItemId[];
  equippedItems: EquippedItems;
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

export const RANKS = ['NOOB', 'EXPLORER', 'BUILDER', 'PRO'] as const;

export const UNTIL_META = [
  { ver: 'Until v1.0', title: 'Mini Cat Bot', desc: 'Hovering companion with LED face' },
  { ver: 'Until v2.0', title: 'Scout Cat Bot', desc: 'Agile legs, blue scarf & radar pack' },
  { ver: 'Until v3.0', title: 'Mecha Engineer Cat', desc: 'Light armor & holographic visor' },
  { ver: 'Until v4.0', title: 'Cyber Guardian Cat', desc: 'Holo energy wings & gold aura' },
] as const;

export const SHOP_CATALOG: ShopItem[] = [
  { id: 'cap', name: 'Red Explorer Cap', price: 50, icon: '🧢', desc: 'Blocky red explorer cap' },
  { id: 'visor', name: 'Cyber Visor', price: 80, icon: '🕶️', desc: 'Glowing cyan visor' },
  { id: 'cape', name: 'Hero Cape', price: 120, icon: '🦸', desc: 'Flowing red hero cape' },
  { id: 'sword', name: 'Golden Sword', price: 150, icon: '⚔️', desc: 'Shiny blocky gold blade' },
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
  { rank: 2, star: 3, title: 'BUILDER ★3', sub: 'Until v3.0 · Text Typing' },
  { rank: 3, star: 5, title: 'PRO ★5 — Cyber Guardian Until v4.0', sub: 'Wings + Gold Aura · Mic Speech', wide: true },
] as const;
