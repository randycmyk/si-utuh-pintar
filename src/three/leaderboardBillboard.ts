import * as THREE from 'three';
import { RANKS } from '../types/game';
import { formatBillboardDate, formatPlayDuration } from '../utils/dailyPlaytime';
import { getWalkableGroundY } from './terrain';

type RankTier = (typeof RANKS)[number];

export interface LeaderboardEntry {
  playerId: string;
  displayName: string;
  rank: RankTier;
  rankIndex: number;
  completedMainMissions: number;
  coins: number;
  isLocal?: boolean;
}

export interface PlaytimeLeaderboardEntry {
  playerId: string;
  displayName: string;
  rank: RankTier;
  rankIndex: number;
  todayPlaySeconds: number;
  isOnline: boolean;
  isLocal?: boolean;
}

interface ZoneBillboardSpec {
  id: string;
  zoneTitle: string;
  zoneSubtitle: string;
  wx: number;
  wz: number;
  rotY: number;
  frameColor: string;
  pillarColor: string;
  accentColor: string;
  plinthColor: string;
  headerBg: string;
}

// =============================================================================
// UNIFIED WIDE-SCREEN 2:1 ARCHITECTURAL DIMENSIONS (ZERO PILLAR OVERLAP)
// - Screen mesh is ~35% wider (16.4m x 8.2m = exact 2:1 aspect ratio)
// - Canvas texture is 1400 x 700 (exact 2:1 aspect ratio, zero distortion)
// - Twin pillars stand strictly OUTSIDE screen edges (x = ±9.23m) and set back
//   in Z (z = -0.35m) so pillars never occlude a single pixel of the display.
// =============================================================================
const CANVAS_W = 1400;
const CANVAS_H = 700;
const SCREEN_W = 16.4;
const SCREEN_H = 8.2;
const CASING_W = SCREEN_W + 0.9; // 17.3m
const CASING_H = SCREEN_H + 0.72; // 8.92m
const CASING_D = 0.84;
const SCREEN_CENTER_Y = 6.6;
const PILLAR_TOP_R = 0.56;
const PILLAR_BOT_R = 0.68;
const PILLAR_X = SCREEN_W / 2 + PILLAR_BOT_R + 0.35; // 9.23m (strictly outside ±8.2m screen)
const PILLAR_Z = -0.35; // set behind the z = +0.46m front display plane

/**
 * 4 Giant Hall of Fame 3D Leaderboard Billboards placed prominently in the
 * central plaza of each of the 4 tiered Rank zones:
 *  1. Spawn Valley (Y = 0)
 *  2. Explorer Ridge (Y = 18)
 *  3. Adventurer Tech Plaza (Y = 42)
 *  4. PRO Golden Citadel (Y = 75)
 */
const ZONE_BILLBOARD_SPECS: readonly ZoneBillboardSpec[] = [
  {
    id: 'hall_spawn_valley',
    zoneTitle: 'SPAWN VALLEY · HALL OF FAME',
    zoneSubtitle: 'ZONE 1 · TOP PLAYERS & SERVER RECORDS',
    wx: 28,
    wz: -54,
    rotY: -0.34,
    frameColor: '#1E293B',
    pillarColor: '#475569',
    accentColor: '#38BDF8',
    plinthColor: '#CBD5E1',
    headerBg: '#0369A1',
  },
  {
    id: 'hall_explorer_ridge',
    zoneTitle: 'EXPLORER RIDGE · HALL OF FAME',
    zoneSubtitle: 'ZONE 2 · TOP EXPLORERS & SERVER RECORDS',
    wx: 40,
    wz: -282,
    rotY: -0.38,
    frameColor: '#064E3B',
    pillarColor: '#78350F',
    accentColor: '#34D399',
    plinthColor: '#94A3B8',
    headerBg: '#047857',
  },
  {
    id: 'hall_adventurer_plaza',
    zoneTitle: 'ADVENTURER PLAZA · HALL OF FAME',
    zoneSubtitle: 'ZONE 3 · TOP ADVENTURERS & SERVER RECORDS',
    wx: 18.5,
    wz: -616,
    rotY: -0.22,
    frameColor: '#0F172A',
    pillarColor: '#1E3A8A',
    accentColor: '#22D3EE',
    plinthColor: '#334155',
    headerBg: '#1D4ED8',
  },
  {
    id: 'hall_pro_citadel',
    zoneTitle: 'PRO GOLDEN CITADEL · HALL OF FAME',
    zoneSubtitle: 'ZONE 4 · GRAND CHAMPIONS & SERVER RECORDS',
    wx: 38,
    wz: -944,
    rotY: -0.32,
    frameColor: '#78350F',
    pillarColor: '#F8FAFC',
    accentColor: '#FACC15',
    plinthColor: '#E2E8F0',
    headerBg: '#B45309',
  },
];

interface ZoneBoardHandle {
  spec: ZoneBillboardSpec;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  crownMesh: THREE.Mesh;
}

export interface HallOfFameRig {
  group: THREE.Group;
  boards: ZoneBoardHandle[];
  lastSignature: string;
}

function makeMat(
  color: string,
  roughness = 0.55,
  metalness = 0.25,
  extra?: Partial<THREE.MeshStandardMaterialParameters>,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...extra,
  });
}

function createBackplateTexture(
  title: string,
  subtitle: string,
  spec: ZoneBillboardSpec,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = spec.accentColor;
  ctx.lineWidth = 10;
  ctx.strokeRect(16, 16, canvas.width - 32, canvas.height - 32);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 44px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#F8FAFC';
  ctx.fillText(title, canvas.width / 2, 118);

  ctx.font = '800 24px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = spec.accentColor;
  ctx.fillText(subtitle, canvas.width / 2, 174);

  ctx.font = '700 18px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(spec.zoneTitle, canvas.width / 2, 224);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

const RANK_PILL_COLORS: Record<RankTier, { bg: string; fg: string }> = {
  NOOB: { bg: '#0369A1', fg: '#E0F2FE' },
  EXPLORER: { bg: '#047857', fg: '#D1FAE5' },
  ADVENTURER: { bg: '#4338CA', fg: '#E0E7FF' },
  PRO: { bg: '#B45309', fg: '#FEF3C7' },
};

function drawLeaderboardCanvas(
  handle: ZoneBoardHandle,
  sortedTop: LeaderboardEntry[],
  onlineCount: number,
  serverLabel: string,
): void {
  const { canvas, ctx, spec } = handle;
  const W = canvas.width; // 1400
  const H = canvas.height; // 700
  const PAD_X = 68; // Generous >= 60px safe inner horizontal padding

  // Deep slate high-contrast background
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, '#0B1224');
  bgGrad.addColorStop(1, '#111C36');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Outer glowing border
  ctx.strokeStyle = spec.accentColor;
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  // Header Banner
  const headerGrad = ctx.createLinearGradient(36, 26, W - 36, 140);
  headerGrad.addColorStop(0, spec.headerBg);
  headerGrad.addColorStop(1, '#0F172A');
  ctx.fillStyle = headerGrad;
  ctx.beginPath();
  ctx.roundRect(36, 26, W - 72, 114, 18);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '900 40px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(`🏆 ${spec.zoneTitle}`, PAD_X, 66, W - PAD_X * 2 - 310);

  ctx.font = '700 21px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#E2E8F0';
  ctx.fillText(spec.zoneSubtitle, PAD_X, 110, W - PAD_X * 2 - 310);

  // Live online server pill on right of header (ending safely at W - PAD_X)
  const pillW = 280;
  const pillX = W - PAD_X - pillW;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
  ctx.beginPath();
  ctx.roundRect(pillX, 46, pillW, 72, 16);
  ctx.fill();
  ctx.strokeStyle = '#34D399';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#34D399';
  ctx.beginPath();
  ctx.arc(pillX + 28, 82, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.font = '800 23px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#ECFDF5';
  ctx.fillText(`Online: ${onlineCount}`, pillX + 48, 69);
  ctx.font = '700 17px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(serverLabel, pillX + 48, 98);

  // Table column headers (with generous >= 68px inner padding on both sides)
  const colY = 175;
  ctx.fillStyle = 'rgba(30, 41, 59, 0.88)';
  ctx.beginPath();
  ctx.roundRect(44, colY - 21, W - 88, 42, 12);
  ctx.fill();

  ctx.font = '800 19px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#94A3B8';
  ctx.textAlign = 'center';
  ctx.fillText('#', 96, colY + 1);
  ctx.textAlign = 'left';
  ctx.fillText('PLAYER', 152, colY + 1);
  ctx.textAlign = 'center';
  ctx.fillText('RANK', 665, colY + 1);
  ctx.fillText('MISSIONS', 955, colY + 1);
  ctx.textAlign = 'right';
  ctx.fillText('LEXBUX', W - 74, colY + 1);

  // Player Rows (Top 6)
  const startY = 236;
  const rowH = 68;
  const medals = ['🥇', '🥈', '🥉'];

  for (let i = 0; i < 6; i++) {
    const entry = sortedTop[i];
    const y = startY + i * rowH;

    if (entry) {
      const isHighlight = Boolean(entry.isLocal);
      ctx.fillStyle = isHighlight
        ? 'rgba(56, 189, 248, 0.25)'
        : i % 2 === 0
          ? 'rgba(30, 41, 59, 0.65)'
          : 'rgba(15, 23, 42, 0.65)';
      ctx.beginPath();
      ctx.roundRect(44, y - 28, W - 88, 58, 14);
      ctx.fill();

      if (isHighlight) {
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2.8;
        ctx.stroke();
      } else if (i === 0) {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Rank # / Medal (centered at x = 96, comfortably past 68px margin)
      ctx.textAlign = 'center';
      ctx.font =
        i < 3
          ? '800 30px system-ui, -apple-system, sans-serif'
          : '900 25px system-ui, -apple-system, sans-serif';
      ctx.fillStyle =
        i === 0 ? '#FACC15' : i === 1 ? '#E2E8F0' : i === 2 ? '#FDBA74' : '#94A3B8';
      ctx.fillText(i < 3 ? medals[i] : `${i + 1}`, 96, y + 2);

      // Player Name (+ YOU badge)
      const nameStr = (entry.displayName || 'Player').slice(0, 18);
      ctx.textAlign = 'left';
      ctx.font = '800 26px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = isHighlight ? '#7DD3FC' : '#FFFFFF';
      ctx.fillText(isHighlight ? `${nameStr} (YOU)` : nameStr, 152, y + 2, 395);

      // Rank Pill
      const pill = RANK_PILL_COLORS[entry.rank] ?? RANK_PILL_COLORS.NOOB;
      ctx.fillStyle = pill.bg;
      ctx.beginPath();
      ctx.roundRect(572, y - 18, 186, 38, 19);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.font = '800 20px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = pill.fg;
      ctx.fillText(`${entry.rank} ★${entry.rankIndex + 1}`, 665, y + 2);

      // Missions progress bar + count
      const missions = Math.max(0, Math.min(100, Math.floor(entry.completedMainMissions)));
      const barX = 830;
      const barW = 152;
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(barX, y - 9, barW, 20, 10);
      ctx.fill();
      ctx.fillStyle =
        missions >= 75
          ? '#FACC15'
          : missions >= 50
            ? '#22D3EE'
            : missions >= 25
              ? '#34D399'
              : '#38BDF8';
      ctx.beginPath();
      ctx.roundRect(barX, y - 9, Math.max(10, (barW * missions) / 100), 20, 10);
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.font = '800 22px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#E2E8F0';
      ctx.fillText(`${missions}/100`, barX + barW + 14, y + 2);

      // LexBux Coins (right-aligned with 74px safe right padding)
      ctx.textAlign = 'right';
      ctx.font = '900 26px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = '#FDE047';
      ctx.fillText(
        `🪙 ${Math.max(0, Math.floor(entry.coins)).toLocaleString('en-US')}`,
        W - 74,
        y + 2,
      );
    } else {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
      ctx.beginPath();
      ctx.roundRect(44, y - 28, W - 88, 58, 14);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.font = '700 20px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#475569';
      ctx.fillText(
        `#${i + 1} · Open Hall of Fame Slot — Complete Missions to Climb!`,
        W / 2,
        y + 2,
      );
    }
  }

  // Footer strip
  ctx.textAlign = 'center';
  ctx.font = '700 18px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(
    'Live Server Leaderboard · Updates Automatically as Players Complete Missions & Earn LexBux',
    W / 2,
    H - 42,
  );

  handle.texture.needsUpdate = true;
}

/**
 * Shared architectural frame builder for wide 2:1 Giant Billboards with support
 * pillars placed strictly OUTSIDE screen bounds (x = ±PILLAR_X, z = PILLAR_Z).
 */
function buildWideBillboardStructure(
  spec: ZoneBillboardSpec,
  includePillarRings: boolean,
): {
  boardGroup: THREE.Group;
  frameMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  lampMat: THREE.MeshStandardMaterial;
} {
  const boardGroup = new THREE.Group();
  const groundY = Math.max(0, getWalkableGroundY(spec.wx, spec.wz, false));
  boardGroup.position.set(spec.wx, groundY, spec.wz);
  boardGroup.rotation.y = spec.rotY;

  const frameMat = makeMat(spec.frameColor, 0.44, 0.46);
  const pillarMat = makeMat(spec.pillarColor, 0.54, 0.28);
  const plinthMat = makeMat(spec.plinthColor, 0.74, 0.1);
  const accentMat = makeMat(spec.accentColor, 0.2, 0.68, {
    emissive: spec.accentColor,
    emissiveIntensity: 0.65,
  });
  const lampMat = makeMat('#FEF9C3', 0.15, 0.1, {
    emissive: '#FDE047',
    emissiveIntensity: 0.95,
  });

  // 1) Stepped Monumental Base Plinth spanning wide outer pillars (grounded flush at y = 0)
  const baseStep1 = new THREE.Mesh(new THREE.BoxGeometry(21.0, 0.55, 4.6), plinthMat);
  baseStep1.position.y = 0.275;
  baseStep1.receiveShadow = true;
  baseStep1.castShadow = true;

  const baseStep2 = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.55, 3.6), frameMat);
  baseStep2.position.y = 0.825;
  baseStep2.receiveShadow = true;
  baseStep2.castShadow = true;

  const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(19.8, 0.16, 3.8), accentMat);
  baseTrim.position.y = 1.14;
  boardGroup.add(baseStep1, baseStep2, baseTrim);

  // 2) Twin Outer Support Pillars (strictly outside ±8.2m screen edge & offset to z = -0.35m)
  for (const side of [-1, 1]) {
    const px = side * PILLAR_X;
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(PILLAR_TOP_R, PILLAR_BOT_R, 10.2, 14),
      pillarMat,
    );
    pillar.position.set(px, 6.1, PILLAR_Z);
    pillar.castShadow = true;

    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.48, 1.5), accentMat);
    cap.position.set(px, 11.35, PILLAR_Z);

    // Sleek side mounting brackets connecting outer pillars cleanly into casing sides
    for (const by of [SCREEN_CENTER_Y - 2.6, SCREEN_CENTER_Y + 2.6]) {
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.42, 0.55), frameMat);
      bracket.position.set(side * (CASING_W / 2 + 0.25), by, PILLAR_Z + 0.12);
      boardGroup.add(bracket);
    }

    if (includePillarRings) {
      const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.12, 8, 16), accentMat);
      midRing.rotation.x = Math.PI / 2;
      midRing.position.set(px, 6.1, PILLAR_Z);
      boardGroup.add(midRing);
    }

    boardGroup.add(pillar, cap);
  }

  // 3) Wide 2:1 Billboard Casing & Top/Bottom Neon Rails
  const casing = new THREE.Mesh(new THREE.BoxGeometry(CASING_W, CASING_H, CASING_D), frameMat);
  casing.position.set(0, SCREEN_CENTER_Y, 0);
  casing.castShadow = true;
  boardGroup.add(casing);

  for (const ry of [SCREEN_CENTER_Y + CASING_H / 2 + 0.12, SCREEN_CENTER_Y - CASING_H / 2 - 0.12]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(CASING_W + 0.35, 0.26, CASING_D + 0.18), accentMat);
    rail.position.set(0, ry, 0);
    boardGroup.add(rail);
  }

  // Overhead Spotlight Canopy Bar + 4 Spotlights evenly illuminating the wider display
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.28, 1.65), frameMat);
  canopy.position.set(0, SCREEN_CENTER_Y + CASING_H / 2 + 0.36, 0.72);
  boardGroup.add(canopy);
  for (const lx of [-5.4, -1.8, 1.8, 5.4]) {
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.16, 0.45), lampMat);
    bulb.position.set(lx, SCREEN_CENTER_Y + CASING_H / 2 + 0.16, 1.18);
    boardGroup.add(bulb);
  }

  return { boardGroup, frameMat, accentMat, lampMat };
}

/**
 * Builds all 4 giant architectural 3D Hall of Fame Leaderboard Billboards across
 * Spawn Valley, Explorer Ridge, Adventurer Tech Plaza, and PRO Golden Citadel.
 */
export function buildZoneLeaderboards(maxAnisotropy: number): HallOfFameRig {
  const group = new THREE.Group();
  const boards: ZoneBoardHandle[] = [];

  for (const spec of ZONE_BILLBOARD_SPECS) {
    const { boardGroup, frameMat, accentMat } = buildWideBillboardStructure(spec, false);

    // Top 3D Trophy/Crown Finial Crest
    const crestBase = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.35, 0.65, 8), frameMat);
    crestBase.position.set(0, SCREEN_CENTER_Y + CASING_H / 2 + 0.72, 0);
    const crownMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.96, 0), accentMat);
    crownMesh.position.set(0, SCREEN_CENTER_Y + CASING_H / 2 + 1.95, 0);
    boardGroup.add(crestBase, crownMesh);

    // Front High-Resolution Dynamic Canvas Screen (1400 x 700 on 16.4m x 8.2m = exact 2:1)
    const canvas = document.createElement('canvas');
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
    const ctx = canvas.getContext('2d')!;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(8, maxAnisotropy);

    const screenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(SCREEN_W, SCREEN_H),
      new THREE.MeshBasicMaterial({ map: texture }),
    );
    screenMesh.position.set(0, SCREEN_CENTER_Y, CASING_D / 2 + 0.04);
    boardGroup.add(screenMesh);

    // Sleek Backside Branded Panel
    const backTex = createBackplateTexture('HALL OF FAME', 'SI UTUH PINTAR', spec, maxAnisotropy);
    const backMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(SCREEN_W, SCREEN_H),
      new THREE.MeshBasicMaterial({ map: backTex }),
    );
    backMesh.rotation.y = Math.PI;
    backMesh.position.set(0, SCREEN_CENTER_Y, -(CASING_D / 2 + 0.04));
    boardGroup.add(backMesh);

    group.add(boardGroup);
    boards.push({ spec, canvas, ctx, texture, crownMesh });
  }

  const rig: HallOfFameRig = {
    group,
    boards,
    lastSignature: '',
  };

  // Paint initial state immediately so billboards are never blank
  updateHallOfFameBillboards(rig, [], 1, 'Server 1', 0);
  return rig;
}

/**
 * Updates all 4 Hall of Fame Billboards cleanly whenever leaderboard records change.
 * Uses a fast string signature check so zero canvas redraws happen during idle frames.
 */
export function updateHallOfFameBillboards(
  rig: HallOfFameRig,
  entries: LeaderboardEntry[],
  onlineCount: number,
  serverLabel: string,
  timeSec: number,
): void {
  const crownBaseY = SCREEN_CENTER_Y + CASING_H / 2 + 1.95;
  for (let i = 0; i < rig.boards.length; i++) {
    const crown = rig.boards[i].crownMesh;
    crown.rotation.y = timeSec * 1.15 + i * 0.7;
    crown.position.y = crownBaseY + Math.sin(timeSec * 2.2 + i) * 0.18;
  }

  // Sort entries: highest missions completed -> highest LexBux coins -> alphabetical
  const sorted = [...entries]
    .sort((a, b) => {
      if (b.completedMainMissions !== a.completedMainMissions) {
        return b.completedMainMissions - a.completedMainMissions;
      }
      if (b.coins !== a.coins) {
        return b.coins - a.coins;
      }
      return a.displayName.localeCompare(b.displayName);
    })
    .slice(0, 6);

  let sig = `${onlineCount}|${serverLabel}`;
  for (let i = 0; i < sorted.length; i++) {
    const e = sorted[i];
    sig += `|${e.playerId}:${e.displayName}:${e.rankIndex}:${e.completedMainMissions}:${e.coins}:${e.isLocal ? 1 : 0}`;
  }

  if (sig === rig.lastSignature) return;
  rig.lastSignature = sig;

  for (let i = 0; i < rig.boards.length; i++) {
    drawLeaderboardCanvas(rig.boards[i], sorted, onlineCount, serverLabel);
  }
}

// =============================================================================
// 2ND GIANT 3D BILLBOARD IN EACH RANK ZONE: "TODAY'S PLAYTIME CHAMPIONS"
// Symmetrically paired opposite / beside the Mission Hall of Fame in all 4 zones
// =============================================================================

const PLAYTIME_BILLBOARD_SPECS: readonly ZoneBillboardSpec[] = [
  {
    id: 'playtime_spawn_valley',
    zoneTitle: 'SPAWN VALLEY · PLAYTIME CHAMPIONS',
    zoneSubtitle: "ZONE 1 · TODAY'S LONGEST ACTIVE ADVENTURERS",
    wx: -28,
    wz: -54,
    rotY: 0.34,
    frameColor: '#1E1B4B',
    pillarColor: '#334155',
    accentColor: '#F59E0B',
    plinthColor: '#CBD5E1',
    headerBg: '#B45309',
  },
  {
    id: 'playtime_explorer_ridge',
    zoneTitle: 'EXPLORER RIDGE · PLAYTIME CHAMPIONS',
    zoneSubtitle: "ZONE 2 · TODAY'S LONGEST ACTIVE EXPLORERS",
    wx: -40,
    wz: -282,
    rotY: 0.38,
    frameColor: '#064E3B',
    pillarColor: '#78350F',
    accentColor: '#FBBF24',
    plinthColor: '#94A3B8',
    headerBg: '#0F766E',
  },
  {
    id: 'playtime_adventurer_plaza',
    zoneTitle: 'ADVENTURER PLAZA · PLAYTIME CHAMPIONS',
    zoneSubtitle: "ZONE 3 · TODAY'S LONGEST ACTIVE HEROES",
    wx: -18.5,
    wz: -616,
    rotY: 0.22,
    frameColor: '#1E1B4B',
    pillarColor: '#312E81',
    accentColor: '#A855F7',
    plinthColor: '#334155',
    headerBg: '#6D28D9',
  },
  {
    id: 'playtime_pro_citadel',
    zoneTitle: 'PRO CITADEL · PLAYTIME CHAMPIONS',
    zoneSubtitle: "ZONE 4 · TODAY'S GRAND TIME LEGENDS",
    wx: -38,
    wz: -944,
    rotY: 0.32,
    frameColor: '#78350F',
    pillarColor: '#F8FAFC',
    accentColor: '#38BDF8',
    plinthColor: '#E2E8F0',
    headerBg: '#0369A1',
  },
];

interface PlaytimeBoardHandle {
  spec: ZoneBillboardSpec;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  chronoRing: THREE.Group;
}

export interface PlaytimeBillboardRig {
  group: THREE.Group;
  boards: PlaytimeBoardHandle[];
  lastSignature: string;
}

function drawPlaytimeLeaderboardCanvas(
  handle: PlaytimeBoardHandle,
  sortedAll: PlaytimeLeaderboardEntry[],
  playDate: string,
  onlineCount: number,
  serverLabel: string,
): void {
  const { canvas, ctx, spec } = handle;
  const W = canvas.width; // 1400
  const H = canvas.height; // 700
  const PAD_X = 68; // Generous >= 60px safe inner horizontal padding

  // Deep midnight-indigo gradient background distinct from Hall of Fame
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, '#0D1026');
  bgGrad.addColorStop(1, '#141B38');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Outer glowing border
  ctx.strokeStyle = spec.accentColor;
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  // Header Banner
  const headerGrad = ctx.createLinearGradient(36, 26, W - 36, 140);
  headerGrad.addColorStop(0, spec.headerBg);
  headerGrad.addColorStop(1, '#0F172A');
  ctx.fillStyle = headerGrad;
  ctx.beginPath();
  ctx.roundRect(36, 26, W - 72, 114, 18);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '900 40px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText("⏱️ TODAY'S PLAYTIME RECORD", PAD_X, 66, W - PAD_X * 2 - 335);

  ctx.font = '700 20px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#E2E8F0';
  ctx.fillText(spec.zoneSubtitle, PAD_X, 110, W - PAD_X * 2 - 335);

  // Date & Live Count Pill on Right of Header (ending safely at W - PAD_X)
  const pillW = 306;
  const pillX = W - PAD_X - pillW;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
  ctx.beginPath();
  ctx.roundRect(pillX, 44, pillW, 76, 16);
  ctx.fill();
  ctx.strokeStyle = spec.accentColor;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '900 23px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#FEF08A';
  ctx.fillText(`📅 ${formatBillboardDate(playDate)}`, pillX + pillW / 2, 68);

  ctx.font = '700 17px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#CBD5E1';
  ctx.fillText(`Online: ${onlineCount} · ${serverLabel}`, pillX + pillW / 2, 100);

  // Column Header Strip
  const colY = 175;
  ctx.fillStyle = 'rgba(30, 41, 59, 0.88)';
  ctx.beginPath();
  ctx.roundRect(44, colY - 21, W - 88, 42, 12);
  ctx.fill();

  ctx.font = '800 19px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#94A3B8';
  ctx.textAlign = 'center';
  ctx.fillText('#', 96, colY + 1);
  ctx.textAlign = 'left';
  ctx.fillText('PLAYER', 152, colY + 1);
  ctx.textAlign = 'center';
  ctx.fillText('RANK', 695, colY + 1);
  ctx.fillText('STATUS', 955, colY + 1);
  ctx.textAlign = 'right';
  ctx.fillText('PLAYTIME', W - 74, colY + 1);

  // Top 6 Rows
  const startY = 236;
  const rowH = 68;
  const medals = ['🥇', '🥈', '🥉'];
  const top6 = sortedAll.slice(0, 6);
  const localRankIdx = sortedAll.findIndex((e) => e.isLocal);

  for (let i = 0; i < 6; i++) {
    const entry = top6[i];
    const y = startY + i * rowH;

    if (entry) {
      const isHighlight = Boolean(entry.isLocal);
      ctx.fillStyle = isHighlight
        ? 'rgba(56, 189, 248, 0.25)'
        : i % 2 === 0
          ? 'rgba(30, 41, 59, 0.65)'
          : 'rgba(15, 23, 42, 0.65)';
      ctx.beginPath();
      ctx.roundRect(44, y - 28, W - 88, 58, 14);
      ctx.fill();

      if (isHighlight) {
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2.8;
        ctx.stroke();
      } else if (i === 0) {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Rank # / Medal
      ctx.textAlign = 'center';
      ctx.font =
        i < 3
          ? '800 30px system-ui, -apple-system, sans-serif'
          : '900 25px system-ui, -apple-system, sans-serif';
      ctx.fillStyle =
        i === 0 ? '#FACC15' : i === 1 ? '#E2E8F0' : i === 2 ? '#FDBA74' : '#94A3B8';
      ctx.fillText(i < 3 ? medals[i] : `${i + 1}`, 96, y + 2);

      // Player Name (+ YOU badge)
      const nameStr = (entry.displayName || 'Player').slice(0, 18);
      ctx.textAlign = 'left';
      ctx.font = '800 26px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = isHighlight ? '#7DD3FC' : '#FFFFFF';
      ctx.fillText(isHighlight ? `${nameStr} (YOU)` : nameStr, 152, y + 2, 425);

      // Rank Badge
      const pill = RANK_PILL_COLORS[entry.rank] ?? RANK_PILL_COLORS.NOOB;
      ctx.fillStyle = pill.bg;
      ctx.beginPath();
      ctx.roundRect(602, y - 18, 186, 38, 19);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.font = '800 20px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = pill.fg;
      ctx.fillText(`${entry.rank} ★${entry.rankIndex + 1}`, 695, y + 2);

      // Online / Today Status Pill
      ctx.fillStyle = entry.isOnline ? 'rgba(16, 185, 129, 0.22)' : 'rgba(71, 85, 105, 0.44)';
      ctx.beginPath();
      ctx.roundRect(888, y - 16, 134, 34, 17);
      ctx.fill();
      ctx.font = '800 18px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = entry.isOnline ? '#6EE7B7' : '#CBD5E1';
      ctx.fillText(entry.isOnline ? '● LIVE' : 'TODAY', 955, y + 2);

      // Accurate Playtime Duration (right-aligned with 74px safe right padding)
      ctx.textAlign = 'right';
      ctx.font = '900 30px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = i === 0 ? '#FDE047' : isHighlight ? '#7DD3FC' : '#38BDF8';
      ctx.fillText(formatPlayDuration(entry.todayPlaySeconds), W - 74, y + 2);
    } else {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
      ctx.beginPath();
      ctx.roundRect(44, y - 28, W - 88, 58, 14);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.font = '700 20px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#475569';
      ctx.fillText(
        `#${i + 1} · Open Daily Playtime Slot — Keep Exploring Today!`,
        W / 2,
        y + 2,
      );
    }
  }

  // Footer: highlight local player's position if outside Top 6, else show daily reset info
  if (localRankIdx >= 6 && sortedAll[localRankIdx]) {
    const me = sortedAll[localRankIdx];
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.beginPath();
    ctx.roundRect(44, H - 64, W - 88, 40, 12);
    ctx.fill();
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = '800 20px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#BAE6FD';
    ctx.fillText(
      `Your Position Today: #${localRankIdx + 1} · ${me.displayName} (${me.rank}) · ${formatPlayDuration(me.todayPlaySeconds)}`,
      W / 2,
      H - 44,
    );
  } else {
    ctx.textAlign = 'center';
    ctx.font = '700 18px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText(
      `Daily Playtime Champions (${playDate}) · Resets Automatically at Midnight`,
      W / 2,
      H - 42,
    );
  }

  handle.texture.needsUpdate = true;
}

/**
 * Builds all 4 giant 2nd 3D Billboards ("TODAY'S PLAYTIME CHAMPIONS") placed cleanly
 * opposite / alongside the Hall of Fame in Spawn Valley, Explorer Ridge,
 * Adventurer Tech Plaza, and PRO Golden Citadel.
 */
export function buildZonePlaytimeBillboards(maxAnisotropy: number): PlaytimeBillboardRig {
  const group = new THREE.Group();
  const boards: PlaytimeBoardHandle[] = [];

  for (const spec of PLAYTIME_BILLBOARD_SPECS) {
    const { boardGroup, frameMat, accentMat, lampMat } = buildWideBillboardStructure(spec, true);

    // Signature 3D Chronometer Halo Finial Crest (distinct from Mission Trophy Crystal)
    const crestBase = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.4, 0.65, 10), frameMat);
    crestBase.position.set(0, SCREEN_CENTER_Y + CASING_H / 2 + 0.72, 0);
    const chronoRing = new THREE.Group();
    chronoRing.position.set(0, SCREEN_CENTER_Y + CASING_H / 2 + 2.05, 0);
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.18, 10, 24), accentMat);
    const clockHandA = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.84, 0.14), lampMat);
    clockHandA.position.y = 0.28;
    const clockHandB = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.14, 0.14), lampMat);
    clockHandB.position.x = 0.22;
    const centerPin = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), accentMat);
    chronoRing.add(outerRing, clockHandA, clockHandB, centerPin);
    boardGroup.add(crestBase, chronoRing);

    // Front High-Resolution Dynamic Canvas Screen (1400 x 700 on 16.4m x 8.2m = exact 2:1)
    const canvas = document.createElement('canvas');
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
    const ctx = canvas.getContext('2d')!;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(8, maxAnisotropy);

    const screenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(SCREEN_W, SCREEN_H),
      new THREE.MeshBasicMaterial({ map: texture }),
    );
    screenMesh.position.set(0, SCREEN_CENTER_Y, CASING_D / 2 + 0.04);
    boardGroup.add(screenMesh);

    // Sleek Backside Branded Panel
    const backTex = createBackplateTexture(
      "TODAY'S PLAYTIME",
      'SI UTUH PINTAR · DAILY RECORD',
      spec,
      maxAnisotropy,
    );
    const backMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(SCREEN_W, SCREEN_H),
      new THREE.MeshBasicMaterial({ map: backTex }),
    );
    backMesh.rotation.y = Math.PI;
    backMesh.position.set(0, SCREEN_CENTER_Y, -(CASING_D / 2 + 0.04));
    boardGroup.add(backMesh);

    group.add(boardGroup);
    boards.push({ spec, canvas, ctx, texture, chronoRing });
  }

  const rig: PlaytimeBillboardRig = {
    group,
    boards,
    lastSignature: '',
  };

  updatePlaytimeBillboards(rig, [], '2026-01-01', 1, 'Server 1', 0);
  return rig;
}

/**
 * Updates all 4 "TODAY'S PLAYTIME RECORD" Billboards whenever minute-level playtime
 * records or player ranks change (zero redundant canvas redraws on idle frames).
 */
export function updatePlaytimeBillboards(
  rig: PlaytimeBillboardRig,
  entries: PlaytimeLeaderboardEntry[],
  playDate: string,
  onlineCount: number,
  serverLabel: string,
  timeSec: number,
): void {
  const chronoBaseY = SCREEN_CENTER_Y + CASING_H / 2 + 2.05;
  for (let i = 0; i < rig.boards.length; i++) {
    const chrono = rig.boards[i].chronoRing;
    chrono.rotation.y = timeSec * 0.9 + i * 0.8;
    chrono.position.y = chronoBaseY + Math.sin(timeSec * 2.0 + i) * 0.16;
  }

  const sortedAll = [...entries].sort((a, b) => {
    if (b.todayPlaySeconds !== a.todayPlaySeconds) {
      return b.todayPlaySeconds - a.todayPlaySeconds;
    }
    if (b.rankIndex !== a.rankIndex) {
      return b.rankIndex - a.rankIndex;
    }
    return a.displayName.localeCompare(b.displayName);
  });

  // Signature tracks minute-level displayed duration + player roster/rank/online state
  let sig = `${playDate}|${onlineCount}|${serverLabel}|${sortedAll.length}`;
  const localIdx = sortedAll.findIndex((e) => e.isLocal);
  const trackedLimit = Math.min(sortedAll.length, 6);
  for (let i = 0; i < trackedLimit; i++) {
    const e = sortedAll[i];
    const mins = Math.floor(Math.max(0, e.todayPlaySeconds) / 60);
    sig += `|${e.playerId}:${e.displayName}:${e.rankIndex}:${mins}:${e.isOnline ? 1 : 0}:${e.isLocal ? 1 : 0}`;
  }
  if (localIdx >= 6 && sortedAll[localIdx]) {
    const me = sortedAll[localIdx];
    const mins = Math.floor(Math.max(0, me.todayPlaySeconds) / 60);
    sig += `|ME:${localIdx}:${me.displayName}:${me.rankIndex}:${mins}`;
  }

  if (sig === rig.lastSignature) return;
  rig.lastSignature = sig;

  for (let i = 0; i < rig.boards.length; i++) {
    drawPlaytimeLeaderboardCanvas(rig.boards[i], sortedAll, playDate, onlineCount, serverLabel);
  }
}
