import type {
  EquippedLoadout,
  StarterBodyStyle,
  StarterFaceStyle,
  StarterHairStyle,
  StarterOutfitCombo,
} from '../types/game';

export interface StarterBodyOption {
  id: StarterBodyStyle;
  label: string;
  shortLabel: string;
  desc: string;
}

export interface StarterHairOption {
  id: StarterHairStyle;
  label: string;
}

export interface StarterHairColorOption {
  hex: string;
  lightHex: string;
  label: string;
}

export interface StarterOutfitOption {
  id: StarterOutfitCombo;
  label: string;
  shirtHex: string;
  collarHex: string;
  stripeHex: string;
  sleeveHex: string;
  pantsHex: string;
  emblemTextColor: string;
}

export interface StarterFaceOption {
  id: StarterFaceStyle;
  label: string;
  emoji: string;
}

export const DEFAULT_STARTER_BODY: StarterBodyStyle = 'boy_standard';
export const DEFAULT_STARTER_HAIR: StarterHairStyle = 'neat';
export const DEFAULT_STARTER_HAIR_COLOR = '#3E2723';
export const DEFAULT_STARTER_OUTFIT_COMBO: StarterOutfitCombo = 'classic_blue';
export const DEFAULT_STARTER_FACE: StarterFaceStyle = 'happy';

export const STARTER_BODY_OPTIONS: StarterBodyOption[] = [
  {
    id: 'boy_standard',
    label: 'Laki-laki Standar',
    shortLabel: 'Laki-laki',
    desc: 'Postur standar seimbang',
  },
  {
    id: 'girl_standard',
    label: 'Perempuan Standar',
    shortLabel: 'Perempuan',
    desc: 'Postur ramping elegan',
  },
  {
    id: 'athletic',
    label: 'Atletis',
    shortLabel: 'Atletis',
    desc: 'Tinggi & bahu tegap',
  },
  {
    id: 'chibi',
    label: 'Chibi',
    shortLabel: 'Chibi',
    desc: 'Mungil & menggemaskan',
  },
];

export const STARTER_HAIR_OPTIONS: StarterHairOption[] = [
  { id: 'neat', label: 'Rapi Samping' },
  { id: 'spiky', label: 'Runcing' },
  { id: 'bob', label: 'Bob Pendek' },
  { id: 'ponytail', label: 'Kuncir' },
];

export const STARTER_HAIR_COLORS: StarterHairColorOption[] = [
  { hex: '#3E2723', lightHex: '#5D4037', label: 'Cokelat Tua' },
  { hex: '#1E293B', lightHex: '#334155', label: 'Hitam' },
  { hex: '#D97706', lightHex: '#F59E0B', label: 'Pirang' },
  { hex: '#9A3412', lightHex: '#C2410C', label: 'Merah Bata' },
  { hex: '#1D4ED8', lightHex: '#3B82F6', label: 'Biru' },
  { hex: '#DB2777', lightHex: '#EC4899', label: 'Pink' },
];

export const STARTER_OUTFIT_COMBOS: StarterOutfitOption[] = [
  {
    id: 'classic_blue',
    label: 'Biru Klasik',
    shirtHex: '#2563EB',
    collarHex: '#1D4ED8',
    stripeHex: '#60A5FA',
    sleeveHex: '#1D4ED8',
    pantsHex: '#1E293B',
    emblemTextColor: '#FFFFFF',
  },
  {
    id: 'crimson_sport',
    label: 'Merah Sport',
    shirtHex: '#DC2626',
    collarHex: '#B91C1C',
    stripeHex: '#FCA5A5',
    sleeveHex: '#B91C1C',
    pantsHex: '#1F2937',
    emblemTextColor: '#FFFFFF',
  },
  {
    id: 'emerald_scout',
    label: 'Hijau Petualang',
    shirtHex: '#059669',
    collarHex: '#047857',
    stripeHex: '#6EE7B7',
    sleeveHex: '#047857',
    pantsHex: '#78350F',
    emblemTextColor: '#FFFFFF',
  },
  {
    id: 'sunny_casual',
    label: 'Kuning Kasual',
    shirtHex: '#EAB308',
    collarHex: '#CA8A04',
    stripeHex: '#FEF08A',
    sleeveHex: '#CA8A04',
    pantsHex: '#1D4ED8',
    emblemTextColor: '#1E293B',
  },
  {
    id: 'lavender_star',
    label: 'Ungu Bintang',
    shirtHex: '#7C3AED',
    collarHex: '#6D28D9',
    stripeHex: '#C4B5FD',
    sleeveHex: '#6D28D9',
    pantsHex: '#1E293B',
    emblemTextColor: '#FFFFFF',
  },
  {
    id: 'coral_pink',
    label: 'Pink Koral',
    shirtHex: '#EC4899',
    collarHex: '#DB2777',
    stripeHex: '#F9A8D4',
    sleeveHex: '#DB2777',
    pantsHex: '#334155',
    emblemTextColor: '#FFFFFF',
  },
];

export const STARTER_FACE_OPTIONS: StarterFaceOption[] = [
  { id: 'happy', label: 'Ceria', emoji: '😊' },
  { id: 'cool', label: 'Keren', emoji: '😎' },
  { id: 'sweet', label: 'Manis', emoji: '🥰' },
  { id: 'playful', label: 'Kocak', emoji: '😜' },
];

const VALID_STARTER_BODIES = new Set<string>(STARTER_BODY_OPTIONS.map((o) => o.id));
const VALID_STARTER_HAIRS = new Set<string>(STARTER_HAIR_OPTIONS.map((o) => o.id));
const VALID_STARTER_OUTFITS = new Set<string>(STARTER_OUTFIT_COMBOS.map((o) => o.id));
const VALID_STARTER_FACES = new Set<string>(STARTER_FACE_OPTIONS.map((o) => o.id));
const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

export function getStarterOutfitCombo(comboId?: StarterOutfitCombo | string | null): StarterOutfitOption {
  return (
    STARTER_OUTFIT_COMBOS.find((c) => c.id === comboId) ?? STARTER_OUTFIT_COMBOS[0]
  );
}

export function getStarterHairColors(hex?: string | null): { main: string; light: string } {
  const clean = typeof hex === 'string' && HEX_COLOR_RE.test(hex) ? hex.toUpperCase() : DEFAULT_STARTER_HAIR_COLOR;
  const preset = STARTER_HAIR_COLORS.find((c) => c.hex.toUpperCase() === clean);
  if (preset) {
    return { main: preset.hex, light: preset.lightHex };
  }
  return { main: clean, light: clean };
}

export function sanitizeStarterFields(raw?: Partial<EquippedLoadout> | null): {
  starterBody: StarterBodyStyle;
  starterHair: StarterHairStyle;
  starterHairColor: string;
  starterOutfitCombo: StarterOutfitCombo;
  starterFace: StarterFaceStyle;
} {
  const starterBody: StarterBodyStyle =
    typeof raw?.starterBody === 'string' && VALID_STARTER_BODIES.has(raw.starterBody)
      ? (raw.starterBody as StarterBodyStyle)
      : DEFAULT_STARTER_BODY;
  const starterHair: StarterHairStyle =
    typeof raw?.starterHair === 'string' && VALID_STARTER_HAIRS.has(raw.starterHair)
      ? (raw.starterHair as StarterHairStyle)
      : DEFAULT_STARTER_HAIR;
  const starterHairColor =
    typeof raw?.starterHairColor === 'string' && HEX_COLOR_RE.test(raw.starterHairColor)
      ? raw.starterHairColor.toUpperCase()
      : DEFAULT_STARTER_HAIR_COLOR;
  const starterOutfitCombo: StarterOutfitCombo =
    typeof raw?.starterOutfitCombo === 'string' && VALID_STARTER_OUTFITS.has(raw.starterOutfitCombo)
      ? (raw.starterOutfitCombo as StarterOutfitCombo)
      : DEFAULT_STARTER_OUTFIT_COMBO;
  const starterFace: StarterFaceStyle =
    typeof raw?.starterFace === 'string' && VALID_STARTER_FACES.has(raw.starterFace)
      ? (raw.starterFace as StarterFaceStyle)
      : DEFAULT_STARTER_FACE;

  return {
    starterBody,
    starterHair,
    starterHairColor,
    starterOutfitCombo,
    starterFace,
  };
}

/**
 * Canonical appearance signature covering BOTH LexBux Shop slots AND free Starter Pack options.
 * Shared across LobbyAvatar3D, local 3D character, remote Multiplayer avatars, and Supabase Realtime sync.
 */
export function getAvatarAppearanceSignature(eq: EquippedLoadout): string {
  const starter = sanitizeStarterFields(eq);
  return [
    eq.face ?? '',
    eq.body ?? '',
    eq.hair ?? '',
    eq.hat ?? '',
    eq.outfit ?? '',
    eq.pants ?? '',
    eq.shoes ?? '',
    eq.accessory ?? '',
    eq.backVfx ?? '',
    eq.auraVfx ?? '',
    starter.starterBody,
    starter.starterHair,
    starter.starterHairColor,
    starter.starterOutfitCombo,
    starter.starterFace,
  ].join('|');
}
