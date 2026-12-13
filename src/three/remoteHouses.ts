import * as THREE from 'three';
import { getWalkableGroundY } from './terrain';
import { RANKS } from '../types/game';

type RankTier = (typeof RANKS)[number];

export interface ResidentialPlotSpec {
  id: number;
  wx: number;
  wz: number;
  rotY: number;
}

/**
 * 12 well-spaced open residential plots in Spawn Valley's Residential District
 * (around Southwest Residential Avenue & Residential Park).
 * Carefully positioned clear of the local player's house (-134, +102),
 * Bicycle Garage (-113, +108), Spawn Pad (-96, +84), Central Blvd (|wx| <= 8),
 * Southwest Highway (wz in [80..91]), and the Central Alun-Alun.
 */
export const RESIDENTIAL_HOUSE_PLOTS: readonly ResidentialPlotSpec[] = [
  // Row A: South side of Southwest Residential Avenue (facing North toward the road)
  { id: 0, wx: -76, wz: 108, rotY: Math.PI },
  { id: 1, wx: -50, wz: 108, rotY: Math.PI },
  { id: 2, wx: -24, wz: 108, rotY: Math.PI },
  // Row B: North side of Southwest Residential Avenue (facing South toward the road)
  { id: 3, wx: -126, wz: 62, rotY: 0 },
  { id: 4, wx: -100, wz: 62, rotY: 0 },
  { id: 5, wx: -74, wz: 62, rotY: 0 },
  { id: 6, wx: -48, wz: 62, rotY: 0 },
  { id: 7, wx: -22, wz: 62, rotY: 0 },
  // Row C: Quiet Residential Park Lane (south of Row A, facing North)
  { id: 8, wx: -102, wz: 136, rotY: Math.PI },
  { id: 9, wx: -76, wz: 136, rotY: Math.PI },
  { id: 10, wx: -50, wz: 136, rotY: Math.PI },
  { id: 11, wx: -24, wz: 136, rotY: Math.PI },
];

export interface RemoteHouseTheme {
  rank: RankTier;
  badge: string;
  badgeBg: string;
  badgeFg: string;
  wallColor: string;
  trimColor: string;
  roofColor: string;
  doorColor: string;
  windowGlow: string;
  accentColor: string;
  plinthColor: string;
  scale: number;
}

const RANK_HOUSE_THEMES: readonly RemoteHouseTheme[] = [
  {
    rank: 'NOOB',
    badge: 'NOOB ★1',
    badgeBg: '#0369A1',
    badgeFg: '#E0F2FE',
    wallColor: '#FFF7ED',
    trimColor: '#92400E',
    roofColor: '#DC2626',
    doorColor: '#78350F',
    windowGlow: '#FEF08A',
    accentColor: '#38BDF8',
    plinthColor: '#94A3B8',
    scale: 1.0,
  },
  {
    rank: 'EXPLORER',
    badge: 'EXPLORER ★2',
    badgeBg: '#047857',
    badgeFg: '#D1FAE5',
    wallColor: '#ECFDF5',
    trimColor: '#065F46',
    roofColor: '#10B981',
    doorColor: '#7C2D12',
    windowGlow: '#FDE68A',
    accentColor: '#34D399',
    plinthColor: '#64748B',
    scale: 1.06,
  },
  {
    rank: 'ADVENTURER',
    badge: 'ADVENTURER ★3',
    badgeBg: '#4338CA',
    badgeFg: '#E0E7FF',
    wallColor: '#F1F5F9',
    trimColor: '#1E293B',
    roofColor: '#2563EB',
    doorColor: '#0F172A',
    windowGlow: '#67E8F9',
    accentColor: '#22D3EE',
    plinthColor: '#334155',
    scale: 1.12,
  },
  {
    rank: 'PRO',
    badge: 'PRO ★4',
    badgeBg: '#B45309',
    badgeFg: '#FEF3C7',
    wallColor: '#FFFBEB',
    trimColor: '#D97706',
    roofColor: '#F59E0B',
    doorColor: '#78350F',
    windowGlow: '#FDE047',
    accentColor: '#FACC15',
    plinthColor: '#E2E8F0',
    scale: 1.18,
  },
];

function makeStd(
  color: string,
  roughness = 0.72,
  metalness = 0.08,
  extra?: Partial<THREE.MeshStandardMaterialParameters>,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...extra,
  });
}

function createHouseSignTexture(
  displayName: string,
  theme: RemoteHouseTheme,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 176;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Outer card background
  const r = 24;
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(8, 8, canvas.width - 16, canvas.height - 16, r);
  ctx.fill();

  // Colored border matching player rank
  ctx.lineWidth = 7;
  ctx.strokeStyle = theme.accentColor;
  ctx.stroke();

  // Rank pill header
  ctx.fillStyle = theme.badgeBg;
  ctx.beginPath();
  ctx.roundRect(146, 22, 220, 38, 18);
  ctx.fill();

  ctx.font = '800 22px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = theme.badgeFg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(theme.badge, canvas.width / 2, 42);

  // Clean owner title: "[displayName]'s House"
  const safeName = (displayName.trim() || 'Player').slice(0, 16);
  const title = `${safeName}'s House`;
  ctx.font = '900 38px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(title, canvas.width / 2, 108, canvas.width - 56);

  // Subtle subtitle
  ctx.font = '700 18px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText('ONLINE RESIDENT', canvas.width / 2, 146);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export interface RemoteHouseInstance {
  playerId: string;
  plotId: number;
  group: THREE.Group;
  displayName: string;
  rankIndex: number;
  wx: number;
  wz: number;
}

/**
 * Picks a deterministic preferred plot if open, otherwise the first free plot.
 * Returns null if all 12 residential plots are currently occupied.
 */
export function allocateResidentialPlot(
  playerId: string,
  usedPlotIds: Set<number>,
): ResidentialPlotSpec | null {
  let hash = 0;
  for (let i = 0; i < playerId.length; i++) {
    hash = (hash * 31 + playerId.charCodeAt(i)) >>> 0;
  }
  const start = hash % RESIDENTIAL_HOUSE_PLOTS.length;
  for (let offset = 0; offset < RESIDENTIAL_HOUSE_PLOTS.length; offset++) {
    const plot = RESIDENTIAL_HOUSE_PLOTS[(start + offset) % RESIDENTIAL_HOUSE_PLOTS.length];
    if (!usedPlotIds.has(plot.id)) {
      return plot;
    }
  }
  return null;
}

/**
 * Builds a multi-part 3D house grounded at y = 0 for an online remote player.
 * Visual architecture & trims scale with the player's Rank (NOOB -> PRO).
 * Front door faces +Z in local coordinates (rotated by plot.rotY).
 */
export function createRemotePlayerHouse3D(
  displayName: string,
  rankIndex: number,
  plot: ResidentialPlotSpec,
  maxAnisotropy: number,
): THREE.Group {
  const safeRankIdx = Math.max(0, Math.min(RANK_HOUSE_THEMES.length - 1, Math.floor(rankIndex)));
  const theme = RANK_HOUSE_THEMES[safeRankIdx];
  const root = new THREE.Group();
  const groundY = Math.max(0, getWalkableGroundY(plot.wx, plot.wz, false));
  root.position.set(plot.wx, groundY, plot.wz);
  root.rotation.y = plot.rotY;

  const s = theme.scale;
  const houseBody = new THREE.Group();
  houseBody.scale.setScalar(s);

  const wallMat = makeStd(theme.wallColor, 0.72, 0.04);
  const trimMat = makeStd(theme.trimColor, 0.52, safeRankIdx >= 2 ? 0.45 : 0.12);
  const roofMat = makeStd(theme.roofColor, safeRankIdx === 3 ? 0.34 : 0.62, safeRankIdx === 3 ? 0.65 : 0.14);
  const doorMat = makeStd(theme.doorColor, 0.65, 0.15);
  const plinthMat = makeStd(theme.plinthColor, 0.78, 0.08);
  const accentMat = makeStd(theme.accentColor, 0.28, 0.55, {
    emissive: theme.accentColor,
    emissiveIntensity: safeRankIdx >= 2 ? 0.55 : 0.18,
  });
  const windowMat = makeStd(theme.windowGlow, 0.18, 0.15, {
    emissive: theme.windowGlow,
    emissiveIntensity: 0.65,
  });
  const yardMat = makeStd('#CBD5E1', 0.85, 0.04);

  // 1) Paved yard pad + front walkway (grounded at y = 0)
  const yardPad = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.24, 10.6), yardMat);
  yardPad.position.set(0, 0.12, 0.6);
  yardPad.receiveShadow = true;
  root.add(yardPad);

  const walkway = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.26, 4.4), plinthMat);
  walkway.position.set(0, 0.13, 5.8);
  walkway.receiveShadow = true;
  root.add(walkway);

  // 2) Foundation plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.65, 7.2), plinthMat);
  plinth.position.set(0, 0.325, -0.2);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  houseBody.add(plinth);

  // 3) Main walls
  const wallH = safeRankIdx >= 2 ? 4.6 : 4.1;
  const walls = new THREE.Mesh(new THREE.BoxGeometry(8.2, wallH, 6.6), wallMat);
  walls.position.set(0, 0.65 + wallH / 2, -0.2);
  walls.castShadow = true;
  walls.receiveShadow = true;
  houseBody.add(walls);

  // Corner decorative pilasters / trims
  for (const cx of [-4.08, 4.08]) {
    for (const cz of [-3.48, 3.08]) {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.42, wallH + 0.12, 0.42), trimMat);
      pilaster.position.set(cx, 0.65 + wallH / 2, cz);
      pilaster.castShadow = true;
      houseBody.add(pilaster);
    }
  }

  // 4) Roof architecture per Rank
  const roofBaseY = 0.65 + wallH;
  if (safeRankIdx === 2) {
    // ADVENTURER: Sleek modern dual-tier tech roof with glowing cyan perimeter strip
    const upperRoof = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.55, 7.6), roofMat);
    upperRoof.position.set(0, roofBaseY + 0.28, -0.2);
    upperRoof.castShadow = true;
    const neonStrip = new THREE.Mesh(new THREE.BoxGeometry(9.35, 0.18, 7.75), accentMat);
    neonStrip.position.set(0, roofBaseY + 0.62, -0.2);
    const skylight = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.35, 4.4), trimMat);
    skylight.position.set(0, roofBaseY + 1.25, -0.4);
    skylight.castShadow = true;
    const skylightGlass = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.72, 4.52), windowMat);
    skylightGlass.position.set(0, roofBaseY + 1.3, -0.4);
    houseBody.add(upperRoof, neonStrip, skylight, skylightGlass);
  } else {
    // Pitched hip/pyramid roof for NOOB, EXPLORER, and PRO (with PRO gold spire & crest)
    const roofH = safeRankIdx === 3 ? 3.5 : safeRankIdx === 1 ? 3.0 : 2.7;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(6.55, roofH, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, roofBaseY + roofH / 2, -0.2);
    roof.castShadow = true;
    const eaveBand = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.3, 7.3), trimMat);
    eaveBand.position.set(0, roofBaseY + 0.12, -0.2);
    houseBody.add(roof, eaveBand);

    if (safeRankIdx === 0 || safeRankIdx === 1) {
      // Cozy stone chimney
      const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.5, 0.95), plinthMat);
      chimney.position.set(2.4, roofBaseY + 1.55, -1.6);
      chimney.castShadow = true;
      houseBody.add(chimney);
    }
    if (safeRankIdx === 3) {
      // PRO Royal golden roof crown spire
      const spireBase = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 0.8, 8), accentMat);
      spireBase.position.set(0, roofBaseY + roofH + 0.25, -0.2);
      const spireOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), accentMat);
      spireOrb.position.set(0, roofBaseY + roofH + 1.15, -0.2);
      houseBody.add(spireBase, spireOrb);
    }
  }

  // 5) Front Porch, Door, and Glowing Windows
  const porchFloor = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.45, 1.9), plinthMat);
  porchFloor.position.set(0, 0.225, 3.9);
  porchFloor.receiveShadow = true;
  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.28, 2.2), roofMat);
  porchRoof.position.set(0, 3.55, 4.0);
  porchRoof.castShadow = true;
  for (const px of [-1.85, 1.85]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.05, 8), trimMat);
    post.position.set(px, 1.98, 4.7);
    post.castShadow = true;
    houseBody.add(post);
  }
  houseBody.add(porchFloor, porchRoof);

  // Front Door + brass handle
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.75, 0.24), trimMat);
  doorFrame.position.set(0, 2.02, 3.12);
  const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.56, 2.52, 0.28), doorMat);
  doorLeaf.position.set(0, 1.94, 3.16);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), accentMat);
  knob.position.set(0.52, 1.85, 3.34);
  houseBody.add(doorFrame, doorLeaf, knob);

  // Front Windows (Left & Right) + Side Windows
  for (const wx of [-2.55, 2.55]) {
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.55, 0.22), trimMat);
    winFrame.position.set(wx, 2.55, 3.12);
    const winGlass = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.26, 0.26), windowMat);
    winGlass.position.set(wx, 2.55, 3.15);
    houseBody.add(winFrame, winGlass);
  }
  for (const sideX of [-4.12, 4.12]) {
    const sFrame = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.5, 2.2), trimMat);
    sFrame.position.set(sideX, 2.55, -0.2);
    const sGlass = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.22, 1.88), windowMat);
    sGlass.position.set(sideX, 2.55, -0.2);
    houseBody.add(sFrame, sGlass);
  }

  // Front glowing yard lanterns (Explorer, Adventurer, PRO)
  if (safeRankIdx >= 1) {
    for (const lx of [-2.4, 2.4]) {
      const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 2.1, 8), trimMat);
      lampPost.position.set(lx, 1.05, 5.4);
      const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), windowMat);
      lampBulb.position.set(lx, 2.22, 5.4);
      root.add(lampPost, lampBulb);
    }
  }

  root.add(houseBody);

  // 6) Crisp Front Yard Owner Nameplate Sign ("[displayName]'s House" + Rank)
  const signGroup = new THREE.Group();
  signGroup.position.set(3.6, 0, 6.2);
  const postMat = makeStd('#1E293B', 0.45, 0.5);
  for (const px of [-1.45, 1.45]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.6, 8), postMat);
    p.position.set(px, 1.3, 0);
    p.castShadow = true;
    signGroup.add(p);
  }
  const signTex = createHouseSignTexture(displayName, theme, maxAnisotropy);
  const signBackMat = makeStd('#0F172A', 0.6, 0.2);
  const signFaceMat = new THREE.MeshBasicMaterial({ map: signTex });
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.32, 0.18), [
    signBackMat,
    signBackMat,
    signBackMat,
    signBackMat,
    signFaceMat,
    signFaceMat,
  ]);
  signBoard.position.set(0, 2.55, 0);
  signBoard.castShadow = true;
  signGroup.add(signBoard);
  root.add(signGroup);

  return root;
}
