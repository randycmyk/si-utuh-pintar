import * as THREE from 'three';
import { getWalkableGroundY } from './terrain';
import { RANKS, type HouseProfile, type YardDecorType } from '../types/game';

type RankTier = (typeof RANKS)[number];

export const TOTAL_HOUSING_PLOTS = 8;

export interface ResidentialPlotSpec {
  /** Zero-based plot index 0..7 (displayed to players as Plot #1 .. Plot #8) */
  id: number;
  /** Human-readable 1-based plot number (1..8) */
  plotNumber: number;
  wx: number;
  wz: number;
  /** Front door faces +Z in local space; rotY = 0 faces South (+Z), rotY = PI faces North (-Z) */
  rotY: number;
}

/**
 * 8 neatly organized Residential Housing Plots (Plot #1 – Plot #8) lining
 * Spawn Valley's Southwest Residential Avenue (Row A on North side facing South,
 * Row B on South side facing North).
 * Every plot has generous spacing and stays clear of Spawn Pad (-96, 84),
 * Bicycle Garage (-113.25, 108), Central Blvd (|wx| <= 10), and Southwest Highway.
 */
export const RESIDENTIAL_HOUSE_PLOTS: readonly ResidentialPlotSpec[] = [
  // Row A: North side of Residential Avenue (facing South toward road)
  { id: 0, plotNumber: 1, wx: -128, wz: 56, rotY: 0 },
  { id: 1, plotNumber: 2, wx: -96, wz: 56, rotY: 0 },
  { id: 2, plotNumber: 3, wx: -64, wz: 56, rotY: 0 },
  { id: 3, plotNumber: 4, wx: -32, wz: 56, rotY: 0 },
  // Row B: South side of Residential Avenue (facing North toward road)
  { id: 4, plotNumber: 5, wx: -142, wz: 112, rotY: Math.PI },
  { id: 5, plotNumber: 6, wx: -84, wz: 112, rotY: Math.PI },
  { id: 6, plotNumber: 7, wx: -56, wz: 112, rotY: Math.PI },
  { id: 7, plotNumber: 8, wx: -28, wz: 112, rotY: Math.PI },
];

export interface PlotDoorCoordinates {
  /** Exact 3D world coordinates of the front gate / porch trigger */
  doorWx: number;
  doorWz: number;
  /** Safe 3D world coordinates just outside the gate when exiting the house */
  spawnOutsideWx: number;
  spawnOutsideWz: number;
}

/** Computes front-door trigger and safe exit coordinates in 3D world space for any plot. */
export function getPlotDoorWorldPos(plot: ResidentialPlotSpec): PlotDoorCoordinates {
  const forwardX = Math.sin(plot.rotY);
  const forwardZ = Math.cos(plot.rotY);
  return {
    doorWx: plot.wx + forwardX * 6.9,
    doorWz: plot.wz + forwardZ * 6.9,
    spawnOutsideWx: plot.wx + forwardX * 9.2,
    spawnOutsideWz: plot.wz + forwardZ * 9.2,
  };
}

export interface VacantPlotVisual {
  plotId: number;
  baseGroup: THREE.Group;
  vacantSignGroup: THREE.Group;
}

export interface DynamicHouseInstance {
  playerId: string;
  plotId: number;
  group: THREE.Group;
  displayName: string;
  rankIndex: number;
  houseProfile: HouseProfile;
  profileSig: string;
  wx: number;
  wz: number;
  rotY: number;
  isLocal: boolean;
}

export interface HousingParticipant {
  playerId: string;
  displayName: string;
  rankIndex: number;
  assignedPlotIndex: number | null;
  houseProfile: HouseProfile;
  isLocal: boolean;
}

export interface ResolvedPlotAssignment extends HousingParticipant {
  plotIndex: number;
}

/**
 * Deterministically picks an available plot index (0..7) not in `occupied`.
 * Prefers `preferred` if valid & free, then tries a stable hash start, then linear scan.
 */
export function pickAvailablePlotIndex(
  playerId: string,
  occupied: ReadonlySet<number>,
  preferred?: number | null,
): number {
  if (
    typeof preferred === 'number' &&
    Number.isInteger(preferred) &&
    preferred >= 0 &&
    preferred < TOTAL_HOUSING_PLOTS &&
    !occupied.has(preferred)
  ) {
    return preferred;
  }

  let hash = 0;
  for (let i = 0; i < playerId.length; i++) {
    hash = (hash * 31 + playerId.charCodeAt(i)) >>> 0;
  }
  const start = hash % TOTAL_HOUSING_PLOTS;
  for (let offset = 0; offset < TOTAL_HOUSING_PLOTS; offset++) {
    const candidate = (start + offset) % TOTAL_HOUSING_PLOTS;
    if (!occupied.has(candidate)) {
      return candidate;
    }
  }
  return start;
}

/**
 * Resolves a 100% collision-free mapping of online players -> unique plotIndex (0..7).
 * Respects each player's synced Presence `assignedPlotIndex` first, breaking any rare
 * simultaneous-join tie deterministically by `playerId` so EVERY screen shows identical plots.
 */
export function resolveUniquePlotAssignments(
  participants: HousingParticipant[],
): ResolvedPlotAssignment[] {
  // Sort deterministically by playerId so every client resolves any conflict identically
  const sorted = [...participants].sort((a, b) => a.playerId.localeCompare(b.playerId));
  const used = new Set<number>();
  const resolved: ResolvedPlotAssignment[] = [];

  // Pass 1: honor valid non-conflicting Presence-claimed plots
  const waiting: HousingParticipant[] = [];
  for (const p of sorted) {
    const claimed = p.assignedPlotIndex;
    if (
      typeof claimed === 'number' &&
      Number.isInteger(claimed) &&
      claimed >= 0 &&
      claimed < TOTAL_HOUSING_PLOTS &&
      !used.has(claimed)
    ) {
      used.add(claimed);
      resolved.push({ ...p, plotIndex: claimed });
    } else {
      waiting.push(p);
    }
  }

  // Pass 2: assign lowest open plot to anyone without a claimed plot or who lost a tie
  for (const p of waiting) {
    if (used.size >= TOTAL_HOUSING_PLOTS) break; // All 8 plots currently full
    let chosen = -1;
    for (let idx = 0; idx < TOTAL_HOUSING_PLOTS; idx++) {
      if (!used.has(idx)) {
        chosen = idx;
        break;
      }
    }
    if (chosen >= 0) {
      used.add(chosen);
      resolved.push({ ...p, plotIndex: chosen });
    }
  }

  return resolved;
}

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

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function createVacantSignTexture(plotNumber: number, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  // Plot # pill header
  ctx.fillStyle = '#0F766E';
  drawRoundedRect(ctx, 136, 26, 240, 44, 16);
  ctx.fill();
  ctx.font = '900 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#CCFBF1';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`RESIDENTIAL PLOT #${plotNumber}`, canvas.width / 2, 48);

  // Main English label
  ctx.font = '900 42px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#F8FAFC';
  ctx.fillText('Vacant Lot', canvas.width / 2, 132);

  // Indonesian clarity sub-label
  ctx.font = '700 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#CBD5E1';
  ctx.fillText('(Kavling Kosong)', canvas.width / 2, 190);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

interface HouseSignTheme {
  rank: RankTier;
  badgeBg: string;
  badgeFg: string;
  borderColor: string;
}

const HOUSE_SIGN_THEMES: readonly HouseSignTheme[] = [
  { rank: 'NOOB', badgeBg: '#B45309', badgeFg: '#FEF3C7', borderColor: '#F59E0B' },
  { rank: 'EXPLORER', badgeBg: '#0369A1', badgeFg: '#E0F2FE', borderColor: '#38BDF8' },
  { rank: 'ADVENTURER', badgeBg: '#0E7490', badgeFg: '#CFFAFE', borderColor: '#22D3EE' },
  { rank: 'PRO', badgeBg: '#A16207', badgeFg: '#FEF9C3', borderColor: '#FACC15' },
];

function createOwnerGateSignTexture(
  displayName: string,
  rankIndex: number,
  houseLevel: 1 | 2 | 3 | 4,
  plotNumber: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const safeIdx = Math.max(0, Math.min(HOUSE_SIGN_THEMES.length - 1, Math.floor(rankIndex)));
  const theme = HOUSE_SIGN_THEMES[safeIdx];
  const clean = (displayName.trim() || 'Player').slice(0, 16);

  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Dark rich placard background
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Colored border matching player's Rank tier
  ctx.strokeStyle = theme.borderColor;
  ctx.lineWidth = 12;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  // Top Plot + Rank badge
  ctx.fillStyle = theme.badgeBg;
  drawRoundedRect(ctx, 104, 24, 560, 50, 18);
  ctx.fill();
  ctx.font = '900 25px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = theme.badgeFg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`PLOT #${plotNumber}  ·  RANK ${theme.rank} · LV.${houseLevel}`, canvas.width / 2, 49);

  // Primary owner text: "[displayName]'s House"
  const title = `${clean}'s House`;
  ctx.font = '900 50px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(title, canvas.width / 2, 132);

  // Subtitle showing full formatted rank & visit prompt
  ctx.font = '800 28px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = theme.borderColor;
  ctx.fillText(`(Rank ${theme.rank}) · Welcome Visitors!`, canvas.width / 2, 198);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds the permanent ground boundary frame & toggleable "Vacant Lot (Kavling Kosong)"
 * signboard for all 8 residential plots (Plot #1 – Plot #8) in Spawn Valley.
 */
export function buildVacantHousingPlots(maxAnisotropy: number): {
  group: THREE.Group;
  plots: Map<number, VacantPlotVisual>;
} {
  const group = new THREE.Group();
  const plots = new Map<number, VacantPlotVisual>();

  const curbMat = makeStd('#CBD5E1', 0.85, 0.05);
  const lawnPadMat = makeStd('#4ADE80', 0.9, 0.02);
  const postMat = makeStd('#475569', 0.6, 0.3);
  const postCapMat = makeStd('#F59E0B', 0.35, 0.4, {
    emissive: '#D97706',
    emissiveIntensity: 0.3,
  });
  const apronMat = makeStd('#94A3B8', 0.88, 0.04);
  const signPostMat = makeStd('#78350F', 0.82, 0.08);
  const signBackMat = makeStd('#0F172A', 0.65, 0.15);

  for (const plot of RESIDENTIAL_HOUSE_PLOTS) {
    const baseGroup = new THREE.Group();
    const gy = Math.max(0, getWalkableGroundY(plot.wx, plot.wz, false));
    baseGroup.position.set(plot.wx, gy, plot.wz);
    baseGroup.rotation.y = plot.rotY;

    // 1) Crisp manicured plot lawn pad (grounded at y = 0.03 to avoid Z-fighting)
    const lawn = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.08, 13.6), lawnPadMat);
    lawn.position.set(0, 0.04, 0);
    lawn.receiveShadow = true;
    baseGroup.add(lawn);

    // 2) Perimeter stone curb border (with open front driveway gap on +Z edge)
    const backCurb = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.2, 0.42), curbMat);
    backCurb.position.set(0, 0.1, -6.9);
    backCurb.receiveShadow = true;
    const leftCurb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 13.8), curbMat);
    leftCurb.position.set(-7.6, 0.1, 0);
    leftCurb.receiveShadow = true;
    const rightCurb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 13.8), curbMat);
    rightCurb.position.set(7.6, 0.1, 0);
    rightCurb.receiveShadow = true;
    const frontLeftCurb = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.2, 0.42), curbMat);
    frontLeftCurb.position.set(-5.2, 0.1, 6.9);
    const frontRightCurb = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.2, 0.42), curbMat);
    frontRightCurb.position.set(5.2, 0.1, 6.9);
    baseGroup.add(backCurb, leftCurb, rightCurb, frontLeftCurb, frontRightCurb);

    // Front paved entrance apron connecting the plot to Residential Avenue
    const apron = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.1, 2.2), apronMat);
    apron.position.set(0, 0.05, 7.2);
    apron.receiveShadow = true;
    baseGroup.add(apron);

    // 3) 4 Corner Boundary Surveyor Posts with amber reflector caps
    for (const cx of [-7.55, 7.55]) {
      for (const cz of [-6.85, 6.85]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.3, 8), postMat);
        post.position.set(cx, 0.65, cz);
        post.castShadow = true;
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 8), postCapMat);
        cap.position.set(cx, 1.38, cz);
        baseGroup.add(post, cap);
      }
    }

    // 4) Toggleable "Vacant Lot (Kavling Kosong)" signboard (hidden when a player owns the plot)
    const vacantSignGroup = new THREE.Group();
    vacantSignGroup.position.set(0, 0, 1.6);

    for (const px of [-1.6, 1.6]) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.6, 8), signPostMat);
      sp.position.set(px, 1.3, 0);
      sp.castShadow = true;
      vacantSignGroup.add(sp);
    }

    const vTex = createVacantSignTexture(plot.plotNumber, maxAnisotropy);
    const vFaceMat = new THREE.MeshBasicMaterial({ map: vTex });
    const vBoard = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.0, 0.2), [
      signBackMat,
      signBackMat,
      signBackMat,
      signBackMat,
      vFaceMat,
      vFaceMat,
    ]);
    vBoard.position.set(0, 2.55, 0);
    vBoard.castShadow = true;
    vacantSignGroup.add(vBoard);

    baseGroup.add(vacantSignGroup);
    group.add(baseGroup);
    plots.set(plot.id, { plotId: plot.id, baseGroup, vacantSignGroup });
  }

  return { group, plots };
}

/**
 * Builds a distinctive, composite 3D house grounded on the player's assigned plot,
 * personalized by the owner's synced `houseProfile` (`houseLevel`, `wallColor`, `roofColor`, `yardDecorType`):
 *  - Level 1 (NOOB): Warm Wooden Cottage in owner's wall/roof colors
 *  - Level 2 (EXPLORER): Modern 1-Story Stone House with owner's wall/roof accents & terrace
 *  - Level 3 (ADVENTURER): 2-Story Futuristic Villa with owner's custom palette, balcony & scooter bay
 *  - Level 4 (PRO): Grand Golden-Marble Mansion with fluted pillars, red carpet & custom royal roof
 */
export function createPlayerHouse3D(
  displayName: string,
  rankIndex: number,
  houseProfile: HouseProfile,
  plot: ResidentialPlotSpec,
  maxAnisotropy: number,
): THREE.Group {
  const tier = Math.max(0, Math.min(3, Math.floor(rankIndex)));
  const level = houseProfile.houseLevel;
  const wallColor = houseProfile.wallColor || '#FEF3C7';
  const roofColor = houseProfile.roofColor || '#B91C1C';

  const root = new THREE.Group();
  const groundY = Math.max(0, getWalkableGroundY(plot.wx, plot.wz, false));
  root.position.set(plot.wx, groundY, plot.wz);
  root.rotation.y = plot.rotY;

  if (level === 1) {
    buildNoobWoodenCottage(root, wallColor, roofColor);
  } else if (level === 2) {
    buildExplorerModernStoneHouse(root, wallColor, roofColor);
  } else if (level === 3) {
    buildAdventurerFuturisticVilla(root, wallColor, roofColor);
  } else {
    buildProGoldenMarbleMansion(root, wallColor, roofColor);
  }

  // Unique Front Yard Decoration driven by owner's houseProfile.yardDecorType
  buildYardDecor(root, houseProfile.yardDecorType, roofColor);

  // Front Gate Owner Nameplate Sign: "[displayName]'s House (Rank [RANK])"
  const signGroup = new THREE.Group();
  signGroup.position.set(4.5, 0, 6.4);
  const postMat = makeStd('#1E293B', 0.4, 0.55);
  for (const px of [-1.75, 1.75]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.75, 8), postMat);
    post.position.set(px, 1.375, 0);
    post.castShadow = true;
    signGroup.add(post);
  }
  const signTex = createOwnerGateSignTexture(displayName, tier, level, plot.plotNumber, maxAnisotropy);
  const signSideMat = makeStd('#0F172A', 0.55, 0.25);
  const signFaceMat = new THREE.MeshBasicMaterial({ map: signTex });
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.5, 0.2), [
    signSideMat,
    signSideMat,
    signSideMat,
    signSideMat,
    signFaceMat,
    signFaceMat,
  ]);
  signBoard.position.set(0, 2.65, 0);
  signBoard.castShadow = true;
  signGroup.add(signBoard);
  root.add(signGroup);

  return root;
}

/**
 * Renders distinct front-yard landscaping/monuments per owner's `yardDecorType`
 * so neighboring plots never share identical front yards.
 */
function buildYardDecor(root: THREE.Group, decorType: YardDecorType, accentColor: string): void {
  if (decorType === 'flower_garden') {
    const timberMat = makeStd('#78350F', 0.85, 0.05);
    const soilMat = makeStd('#57534E', 0.95, 0);
    const bushMat = makeStd('#16A34A', 0.8, 0.02);
    const flowerColors = ['#F43F5E', '#FACC15', '#EC4899', '#A855F7', '#FB923C'];
    const flowerMats = flowerColors.map((c) => makeStd(c, 0.55, 0.05));

    for (const side of [-1, 1]) {
      const bedX = side * 4.2;
      const bedZ = side > 0 ? 4.25 : 4.75;
      const box = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.42, 1.45), timberMat);
      box.position.set(bedX, 0.21, bedZ);
      box.castShadow = true;
      const soil = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.1, 1.18), soilMat);
      soil.position.set(bedX, 0.44, bedZ);
      root.add(box, soil);

      for (let i = 0; i < 5; i++) {
        const fx = bedX - 1.1 + i * 0.55;
        const fz = bedZ + (i % 2 === 0 ? -0.2 : 0.2);
        const shrub = new THREE.Mesh(new THREE.SphereGeometry(0.26, 7, 7), bushMat);
        shrub.position.set(fx, 0.62, fz);
        const bloom = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 7, 7),
          flowerMats[(i + (side > 0 ? 2 : 0)) % flowerMats.length],
        );
        bloom.position.set(fx, 0.88, fz);
        root.add(shrub, bloom);
      }
    }
    return;
  }

  if (decorType === 'garden_lamps') {
    const baseMat = makeStd('#475569', 0.72, 0.18);
    const poleMat = makeStd('#1E293B', 0.42, 0.45);
    const capMat = makeStd(accentColor, 0.45, 0.25);
    const glowMat = makeStd('#FEF08A', 0.15, 0.1, {
      emissive: '#FACC15',
      emissiveIntensity: 0.95,
    });
    for (const [lx, lz] of [
      [-2.5, 5.75],
      [2.3, 5.75],
      [-5.1, 4.7],
    ] as const) {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.24, 8), baseMat);
      base.position.set(lx, 0.12, lz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.25, 8), poleMat);
      pole.position.set(lx, 1.28, lz);
      pole.castShadow = true;
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), glowMat);
      globe.position.set(lx, 2.56, lz);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.24, 8), capMat);
      cap.position.set(lx, 2.9, lz);
      root.add(base, pole, globe, cap);
    }
    return;
  }

  if (decorType === 'neon_fountain') {
    const ftnGroup = new THREE.Group();
    ftnGroup.position.set(-4.7, 0, 4.8);
    const darkMat = makeStd('#0F172A', 0.35, 0.55);
    const neonMat = makeStd('#22D3EE', 0.15, 0.35, {
      emissive: '#06B6D4',
      emissiveIntensity: 0.95,
    });
    const waterMat = makeStd('#67E8F9', 0.12, 0.2, {
      emissive: '#0EA5E9',
      emissiveIntensity: 0.72,
    });
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.6, 0.48, 12), darkMat);
    basin.position.y = 0.24;
    basin.castShadow = true;
    const neonRim = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.08, 8, 18), neonMat);
    neonRim.rotation.x = Math.PI / 2;
    neonRim.position.y = 0.5;
    const water = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.28, 0.14, 14), waterMat);
    water.position.y = 0.44;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.35, 8), darkMat);
    pillar.position.y = 0.95;
    const holoRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.065, 8, 16), neonMat);
    holoRing.position.y = 1.95;
    holoRing.rotation.x = 0.45;
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), waterMat);
    crystal.position.y = 1.95;
    ftnGroup.add(basin, neonRim, water, pillar, holoRing, crystal);
    root.add(ftnGroup);
    return;
  }

  if (decorType === 'pine_hedge') {
    const hedgeMat = makeStd('#15803D', 0.85, 0.02);
    const pineMat = makeStd('#047857', 0.8, 0.02);
    const potMat = makeStd('#E2E8F0', 0.7, 0.06);
    for (const side of [-1, 1]) {
      const hx = side * 4.4;
      const hz = side > 0 ? 4.3 : 4.8;
      const hedge = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.78, 0.95), hedgeMat);
      hedge.position.set(hx, 0.39, hz);
      hedge.castShadow = true;
      root.add(hedge);
    }
    for (const [tx, tz] of [
      [-5.6, 5.1],
      [-3.1, 5.1],
    ] as const) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.48, 8), potMat);
      pot.position.set(tx, 0.24, tz);
      const tier1 = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.15, 7), pineMat);
      tier1.position.set(tx, 1.05, tz);
      tier1.castShadow = true;
      const tier2 = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.92, 7), hedgeMat);
      tier2.position.set(tx, 1.75, tz);
      tier2.castShadow = true;
      root.add(pot, tier1, tier2);
    }
    return;
  }

  if (decorType === 'stone_lanterns') {
    const stoneMat = makeStd('#94A3B8', 0.88, 0.04);
    const darkStoneMat = makeStd('#64748B', 0.86, 0.06);
    const lanternGlowMat = makeStd('#FEF08A', 0.2, 0.05, {
      emissive: '#F59E0B',
      emissiveIntensity: 0.9,
    });
    for (const [lx, lz] of [
      [-4.6, 4.9],
      [-2.5, 5.6],
      [2.4, 5.6],
    ] as const) {
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.34, 0.68), darkStoneMat);
      ped.position.set(lx, 0.17, lz);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.92, 6), stoneMat);
      shaft.position.set(lx, 0.8, lz);
      shaft.castShadow = true;
      const firebox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.46), lanternGlowMat);
      firebox.position.set(lx, 1.48, lz);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.64, 0.38, 4), darkStoneMat);
      roof.position.set(lx, 1.88, lz);
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      root.add(ped, shaft, firebox, roof);
    }
    return;
  }

  // 'royal_statue': Marble-and-gold courtyard mini-fountain with sparkling spire
  const ftnGroup = new THREE.Group();
  ftnGroup.position.set(-4.65, 0, 4.75);
  const marbleMat = makeStd('#FFFBEB', 0.28, 0.12);
  const goldMat = makeStd('#FACC15', 0.2, 0.82, {
    emissive: '#D97706',
    emissiveIntensity: 0.28,
  });
  const waterMat = makeStd('#38BDF8', 0.12, 0.2, {
    emissive: '#0EA5E9',
    emissiveIntensity: 0.68,
  });
  const basinOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.65, 0.56, 16), marbleMat);
  basinOuter.position.y = 0.28;
  basinOuter.castShadow = true;
  const basinGoldRim = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.09, 8, 20), goldMat);
  basinGoldRim.rotation.x = Math.PI / 2;
  basinGoldRim.position.y = 0.56;
  const basinWater = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.32, 0.14, 16), waterMat);
  basinWater.position.y = 0.48;
  const centerStem = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.45, 12), marbleMat);
  centerStem.position.y = 0.95;
  const upperBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.42, 0.3, 14), goldMat);
  upperBowl.position.y = 1.68;
  const waterJet = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), goldMat);
  waterJet.position.y = 2.24;
  ftnGroup.add(basinOuter, basinGoldRim, basinWater, centerStem, upperBowl, waterJet);
  root.add(ftnGroup);
}

/**
 * LEVEL 1 (NOOB): Warm Wooden Cottage ("Pondok Kayu Hangat")
 * Uses the owner's custom `wallColor` and `roofColor`.
 */
function buildNoobWoodenCottage(root: THREE.Group, wallColor: string, roofColor: string): void {
  const woodWallMat = makeStd(wallColor, 0.8, 0.04);
  const timberBeamMat = makeStd('#78350F', 0.86, 0.05);
  const roofMat = makeStd(roofColor, 0.66, 0.08);
  const roofRidgeMat = makeStd('#572411', 0.72, 0.1);
  const stoneMat = makeStd('#94A3B8', 0.88, 0.06);
  const doorMat = makeStd('#92400E', 0.7, 0.1);
  const winGlowMat = makeStd('#FEF08A', 0.2, 0.1, {
    emissive: '#F59E0B',
    emissiveIntensity: 0.65,
  });
  const walkwayMat = makeStd('#D6D3D1', 0.9, 0.02);

  // Foundation plinth & flagstone walkway
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.52, 6.8), stoneMat);
  plinth.position.set(0, 0.26, -0.8);
  plinth.receiveShadow = true;
  const walk = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 4.2), walkwayMat);
  walk.position.set(0, 0.06, 4.5);
  walk.receiveShadow = true;
  root.add(plinth, walk);

  // Main wooden cottage body + vertical timber corner logs
  const body = new THREE.Mesh(new THREE.BoxGeometry(8.2, 3.8, 6.2), woodWallMat);
  body.position.set(0, 2.42, -0.8);
  body.castShadow = true;
  body.receiveShadow = true;
  root.add(body);

  for (const cx of [-4.05, 4.05]) {
    for (const cz of [-3.85, 2.25]) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 3.9, 8), timberBeamMat);
      log.position.set(cx, 2.42, cz);
      log.castShadow = true;
      root.add(log);
    }
  }

  // Pitched cottage roof (4-sided hip pyramid + warm ridge beam + cozy chimney)
  const roof = new THREE.Mesh(new THREE.ConeGeometry(6.5, 2.9, 4), roofMat);
  roof.position.set(0, 5.72, -0.8);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.08, 1, 0.88);
  roof.castShadow = true;
  const eave = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.28, 7.2), roofRidgeMat);
  eave.position.set(0, 4.35, -0.8);
  eave.castShadow = true;
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.4, 0.95), stoneMat);
  chimney.position.set(2.5, 5.8, -1.8);
  chimney.castShadow = true;
  root.add(roof, eave, chimney);

  // Cozy wooden porch + front door + warm glowing windows
  const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.36, 1.7), timberBeamMat);
  porchDeck.position.set(0, 0.34, 3.05);
  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.22, 1.9), roofMat);
  porchRoof.position.set(0, 3.45, 3.05);
  for (const px of [-1.75, 1.75]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 3.0, 8), timberBeamMat);
    post.position.set(px, 1.9, 3.72);
    root.add(post);
  }
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.55, 0.22), doorMat);
  door.position.set(0, 1.8, 2.34);
  const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), makeStd('#FACC15', 0.25, 0.8));
  doorKnob.position.set(0.5, 1.72, 2.48);
  root.add(porchDeck, porchRoof, door, doorKnob);

  for (const wx of [-2.6, 2.6]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.45, 0.2), timberBeamMat);
    frame.position.set(wx, 2.45, 2.32);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.26, 1.15, 0.24), winGlowMat);
    glass.position.set(wx, 2.45, 2.35);
    root.add(frame, glass);
  }
}

/**
 * LEVEL 2 (EXPLORER): Modern 1-Story Stone House ("Rumah Batu Modern 1 Lantai")
 * Uses the owner's custom `wallColor` and `roofColor`.
 */
function buildExplorerModernStoneHouse(root: THREE.Group, wallColor: string, roofColor: string): void {
  const stoneWallMat = makeStd(wallColor, 0.62, 0.08);
  const slateBaseMat = makeStd('#475569', 0.8, 0.12);
  const accentMat = makeStd(roofColor, 0.42, 0.25);
  const darkTrimMat = makeStd('#1E293B', 0.45, 0.3);
  const deckWoodMat = makeStd('#B45309', 0.76, 0.06);
  const glassMat = makeStd('#BAE6FD', 0.15, 0.25, {
    emissive: '#38BDF8',
    emissiveIntensity: 0.48,
  });

  // Wide stone foundation + paved front terrace patio
  const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.58, 7.6), slateBaseMat);
  basePlinth.position.set(0, 0.29, -1.0);
  basePlinth.receiveShadow = true;
  const terrace = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.34, 2.8), deckWoodMat);
  terrace.position.set(0, 0.17, 3.6);
  terrace.receiveShadow = true;
  const walkway = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.12, 2.4), slateBaseMat);
  walkway.position.set(0, 0.06, 6.0);
  walkway.receiveShadow = true;
  root.add(basePlinth, terrace, walkway);

  // Main modern stone volume + owner-colored vertical architectural accent wing
  const mainVol = new THREE.Mesh(new THREE.BoxGeometry(9.8, 4.1, 6.8), stoneWallMat);
  mainVol.position.set(0, 2.63, -1.0);
  mainVol.castShadow = true;
  mainVol.receiveShadow = true;

  const accentWing = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.25, 7.05), accentMat);
  accentWing.position.set(-2.9, 2.65, -1.0);
  accentWing.castShadow = true;

  // Sleek modern cantilevered mono-pitch roof with skylight
  const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.46, 8.6), accentMat);
  roofSlab.position.set(0, 4.86, -0.6);
  roofSlab.rotation.x = -0.05;
  roofSlab.castShadow = true;
  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(11.35, 0.16, 8.75), darkTrimMat);
  roofTrim.position.set(0, 4.65, -0.6);
  roofTrim.rotation.x = -0.05;
  const skylight = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.24, 2.0), glassMat);
  skylight.position.set(1.4, 5.18, -1.2);
  root.add(mainVol, accentWing, roofSlab, roofTrim, skylight);

  // Front terrace canopy pillars & sleek railings
  for (const px of [-4.4, 4.4]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.3, 0.32), stoneWallMat);
    col.position.set(px, 2.35, 4.7);
    col.castShadow = true;
    root.add(col);
  }
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.14, 0.16), darkTrimMat);
    rail.position.set(side * 2.9, 1.15, 4.75);
    const railGlass = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.72, 0.08), glassMat);
    railGlass.position.set(side * 2.9, 0.72, 4.75);
    root.add(rail, railGlass);
  }

  // Modern glass entry door + panoramic horizontal windows
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.95, 0.26), darkTrimMat);
  doorFrame.position.set(0, 2.04, 2.42);
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(1.65, 2.6, 0.3), glassMat);
  doorGlass.position.set(0, 2.0, 2.46);
  const rightWinFrame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.85, 0.24), darkTrimMat);
  rightWinFrame.position.set(2.9, 2.55, 2.42);
  const rightWinGlass = new THREE.Mesh(new THREE.BoxGeometry(2.85, 1.52, 0.28), glassMat);
  rightWinGlass.position.set(2.9, 2.55, 2.46);
  const leftWinFrame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.85, 0.24), stoneWallMat);
  leftWinFrame.position.set(-2.9, 2.55, 2.54);
  const leftWinGlass = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.52, 0.28), glassMat);
  leftWinGlass.position.set(-2.9, 2.55, 2.58);
  root.add(doorFrame, doorGlass, rightWinFrame, rightWinGlass, leftWinFrame, leftWinGlass);
}

/**
 * LEVEL 3 (ADVENTURER): 2-Story Futuristic Villa ("Villa Futuristik 2 Lantai")
 * Uses owner's `wallColor` and `roofColor` paired with cyan tech glass & balcony.
 */
function buildAdventurerFuturisticVilla(root: THREE.Group, wallColor: string, roofColor: string): void {
  const mainWallMat = makeStd(wallColor, 0.38, 0.22);
  const darkSlateMat = makeStd('#0F172A', 0.36, 0.5);
  const roofAccentMat = makeStd(roofColor, 0.32, 0.45);
  const cyanNeonMat = makeStd('#22D3EE', 0.16, 0.4, {
    emissive: '#06B6D4',
    emissiveIntensity: 0.92,
  });
  const cyanGlassMat = makeStd('#67E8F9', 0.12, 0.3, {
    emissive: '#0891B2',
    emissiveIntensity: 0.55,
    transparent: true,
    opacity: 0.86,
  });

  // Raised cyber foundation pad + glowing walkway
  const pad = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.44, 8.6), darkSlateMat);
  pad.position.set(0.2, 0.22, -0.6);
  pad.receiveShadow = true;
  const walk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 3.2), darkSlateMat);
  walk.position.set(-1.3, 0.06, 5.2);
  for (const sx of [-2.45, -0.15]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.15, 3.0), cyanNeonMat);
    strip.position.set(sx, 0.08, 5.2);
    root.add(strip);
  }
  root.add(pad, walk);

  // Ground Floor Main Residence
  const floor1 = new THREE.Mesh(new THREE.BoxGeometry(8.6, 3.8, 6.8), mainWallMat);
  floor1.position.set(-1.5, 2.34, -0.8);
  floor1.castShadow = true;
  floor1.receiveShadow = true;

  // Second Floor Cantilevered Futuristic Story in owner's roofAccentMat
  const floor2 = new THREE.Mesh(new THREE.BoxGeometry(9.2, 3.4, 5.6), roofAccentMat);
  floor2.position.set(-1.3, 5.94, -1.4);
  floor2.castShadow = true;
  const floor2Cap = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.36, 7.6), mainWallMat);
  floor2Cap.position.set(-1.3, 7.82, -0.7);
  floor2Cap.castShadow = true;
  const roofNeon = new THREE.Mesh(new THREE.BoxGeometry(9.95, 0.16, 7.75), cyanNeonMat);
  roofNeon.position.set(-1.3, 7.6, -0.7);
  root.add(floor1, floor2, floor2Cap, roofNeon);

  // Upper 2nd-Floor Balcony Deck + Glowing Cyan Glass Balustrade
  const balconyDeck = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.32, 2.4), mainWallMat);
  balconyDeck.position.set(-1.3, 4.3, 2.35);
  balconyDeck.castShadow = true;
  const balconyGlass = new THREE.Mesh(new THREE.BoxGeometry(9.1, 1.05, 0.12), cyanGlassMat);
  balconyGlass.position.set(-1.3, 4.98, 3.45);
  const balconyRail = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.12, 0.16), cyanNeonMat);
  balconyRail.position.set(-1.3, 5.52, 3.45);
  root.add(balconyDeck, balconyGlass, balconyRail);

  // Panoramic Cyan Glass Facade (1st & 2nd floor) + futuristic glowing entry door
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.0, 0.28), darkSlateMat);
  doorFrame.position.set(-1.3, 1.94, 2.62);
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(1.72, 2.65, 0.32), cyanGlassMat);
  doorPanel.position.set(-1.3, 1.9, 2.66);
  const win1L = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.2, 0.26), cyanGlassMat);
  win1L.position.set(-4.1, 2.35, 2.62);
  const win1R = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.2, 0.26), cyanGlassMat);
  win1R.position.set(1.4, 2.35, 2.62);
  const win2Full = new THREE.Mesh(new THREE.BoxGeometry(7.8, 2.15, 0.26), cyanGlassMat);
  win2Full.position.set(-1.3, 5.95, 1.44);
  root.add(doorFrame, doorPanel, win1L, win1R, win2Full);

  // Side Covered Bicycle / Scooter Garage Bay (on +X side)
  const garageFloor = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.22, 6.2), makeStd('#334155', 0.65, 0.2));
  garageFloor.position.set(4.8, 0.45, -0.5);
  const garageRoof = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.28, 6.5), roofAccentMat);
  garageRoof.position.set(4.8, 3.6, -0.5);
  garageRoof.castShadow = true;
  const garageNeonArch = new THREE.Mesh(new THREE.BoxGeometry(4.15, 0.14, 0.24), cyanNeonMat);
  garageNeonArch.position.set(4.8, 3.44, 2.68);
  const garageBackWall = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.1, 0.28), darkSlateMat);
  garageBackWall.position.set(4.8, 2.0, -3.55);
  const garageOuterPostF = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.2, 0.26), mainWallMat);
  garageOuterPostF.position.set(6.6, 2.0, 2.5);
  const garageOuterPostB = garageOuterPostF.clone();
  garageOuterPostB.position.set(6.6, 2.0, -3.4);
  root.add(garageFloor, garageRoof, garageNeonArch, garageBackWall, garageOuterPostF, garageOuterPostB);

  // Parked futuristic mini-scooter silhouette inside the garage bay
  const scootDeck = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 1.45), cyanNeonMat);
  scootDeck.position.set(4.8, 0.82, 0.2);
  const scootStem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.15, 8), mainWallMat);
  scootStem.position.set(4.8, 1.38, 0.8);
  const scootBar = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.08), darkSlateMat);
  scootBar.position.set(4.8, 1.95, 0.8);
  const wheelMat = makeStd('#0F172A', 0.7, 0.2);
  const w1 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 10), wheelMat);
  w1.rotation.z = Math.PI / 2;
  w1.position.set(4.8, 0.74, 0.82);
  const w2 = w1.clone();
  w2.position.set(4.8, 0.74, -0.45);
  root.add(scootDeck, scootStem, scootBar, w1, w2);
}

/**
 * LEVEL 4 (PRO): Grand Golden-Marble Mansion ("Mansion Emas-Marmer Megah")
 * Uses owner's `wallColor` polished facade + `roofColor` royal crown roof + gold pillars.
 */
function buildProGoldenMarbleMansion(root: THREE.Group, wallColor: string, roofColor: string): void {
  const marbleWallMat = makeStd(wallColor, 0.26, 0.14);
  const creamStoneMat = makeStd('#F8FAFC', 0.32, 0.12);
  const goldMat = makeStd('#FACC15', 0.2, 0.82, {
    emissive: '#D97706',
    emissiveIntensity: 0.25,
  });
  const royalRoofMat = makeStd(roofColor, 0.34, 0.52);
  const redCarpetMat = makeStd('#DC2626', 0.85, 0.04);
  const warmWinMat = makeStd('#FEF08A', 0.16, 0.2, {
    emissive: '#F59E0B',
    emissiveIntensity: 0.78,
  });

  // Grand Marble Plinth & Stepped Entrance Staircase
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.68, 8.6), creamStoneMat);
  plinth.position.set(0, 0.34, -1.3);
  plinth.receiveShadow = true;
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.34, 1.3), creamStoneMat);
  step1.position.set(0, 0.17, 3.45);
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.18, 0.8), creamStoneMat);
  step2.position.set(0, 0.09, 4.25);
  root.add(plinth, step1, step2);

  // Plush Royal Red Carpet with Gold Trim leading from front gate up to the grand doors
  const carpet = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.07, 4.2), redCarpetMat);
  carpet.position.set(0, 0.06, 5.2);
  const carpetStep = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.07, 1.9), redCarpetMat);
  carpetStep.position.set(0, 0.38, 3.35);
  for (const gx of [-1.1, 1.1]) {
    const goldEdge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 4.2), goldMat);
    goldEdge.position.set(gx, 0.07, 5.2);
    root.add(goldEdge);
  }
  root.add(carpet, carpetStep);

  // 2-Story Polished Mansion Body + Side Wings in owner's wallColor
  const centerHall = new THREE.Mesh(new THREE.BoxGeometry(7.6, 7.2, 6.8), marbleWallMat);
  centerHall.position.set(0, 4.28, -1.3);
  centerHall.castShadow = true;
  centerHall.receiveShadow = true;

  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.6, 5.4, 5.8), marbleWallMat);
    wing.position.set(side * 4.8, 3.38, -1.5);
    wing.castShadow = true;
    const wingCap = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.34, 6.1), goldMat);
    wingCap.position.set(side * 4.8, 6.22, -1.5);
    root.add(wing, wingCap);
  }
  root.add(centerHall);

  // 4 Classical White-and-Gold Front Columns + Grand Pediment Crown & Spire
  for (const px of [-3.2, -1.4, 1.4, 3.2]) {
    const colBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.34, 0.68), goldMat);
    colBase.position.set(px, 0.85, 2.55);
    const colShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 6.4, 12), creamStoneMat);
    colShaft.position.set(px, 4.15, 2.55);
    colShaft.castShadow = true;
    const colCap = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.32, 0.72), goldMat);
    colCap.position.set(px, 7.45, 2.55);
    root.add(colBase, colShaft, colCap);
  }

  const pedimentBase = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.56, 7.9), goldMat);
  pedimentBase.position.set(0, 7.95, -0.75);
  pedimentBase.castShadow = true;
  const domeRoof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 2.7, 4), royalRoofMat);
  domeRoof.position.set(0, 9.55, -1.1);
  domeRoof.rotation.y = Math.PI / 4;
  domeRoof.castShadow = true;
  const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), goldMat);
  spire.position.set(0, 11.2, -1.1);
  root.add(pedimentBase, domeRoof, spire);

  // Grand Double Golden Doors + Glowing Palace Windows (1st & 2nd floor)
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.4, 0.28), goldMat);
  doorFrame.position.set(0, 2.38, 2.12);
  const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(2.05, 3.05, 0.32), makeStd('#78350F', 0.45, 0.3));
  doorLeaf.position.set(0, 2.32, 2.16);
  const doorGoldBand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.05, 0.36), goldMat);
  doorGoldBand.position.set(0, 2.32, 2.18);
  root.add(doorFrame, doorLeaf, doorGoldBand);

  for (const wx of [-4.8, 4.8]) {
    const w1 = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.9, 0.24), warmWinMat);
    w1.position.set(wx, 2.5, 1.44);
    const w2 = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.5, 0.24), warmWinMat);
    w2.position.set(wx, 4.8, 1.44);
    root.add(w1, w2);
  }
  const upperCenterWin = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.0, 0.24), warmWinMat);
  upperCenterWin.position.set(0, 5.7, 2.14);
  root.add(upperCenterWin);
}
