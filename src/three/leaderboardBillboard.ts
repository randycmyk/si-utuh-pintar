import * as THREE from 'three';
import { RANKS } from '../types/game';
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
    wx: 26,
    wz: -54,
    rotY: -0.36,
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
    wx: 38,
    wz: -282,
    rotY: -0.42,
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
    wx: 0,
    wz: -616,
    rotY: 0,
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
    wx: 36,
    wz: -944,
    rotY: -0.34,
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

function createBackplateTexture(spec: ZoneBillboardSpec, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = spec.accentColor;
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, canvas.width - 28, canvas.height - 28);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 42px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#F8FAFC';
  ctx.fillText('HALL OF FAME', canvas.width / 2, 126);

  ctx.font = '800 22px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = spec.accentColor;
  ctx.fillText('SI UTUH PINTAR', canvas.width / 2, 182);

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
  const W = canvas.width;
  const H = canvas.height;

  // Deep slate high-contrast background
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, '#0B1224');
  bgGrad.addColorStop(1, '#111C36');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Outer glowing border
  ctx.strokeStyle = spec.accentColor;
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, W - 20, H - 20);

  // Header Banner
  const headerGrad = ctx.createLinearGradient(20, 20, W - 20, 122);
  headerGrad.addColorStop(0, spec.headerBg);
  headerGrad.addColorStop(1, '#0F172A');
  ctx.fillStyle = headerGrad;
  ctx.beginPath();
  ctx.roundRect(22, 22, W - 44, 104, 16);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '900 36px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(`🏆 ${spec.zoneTitle}`, 44, 58);

  ctx.font = '700 20px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#E2E8F0';
  ctx.fillText(spec.zoneSubtitle, 44, 98);

  // Live online server pill on right of header
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.beginPath();
  ctx.roundRect(W - 294, 42, 250, 62, 14);
  ctx.fill();
  ctx.strokeStyle = '#34D399';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#34D399';
  ctx.beginPath();
  ctx.arc(W - 266, 73, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.font = '800 21px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#ECFDF5';
  ctx.fillText(`Online: ${onlineCount}`, W - 248, 62);
  ctx.font = '700 16px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(serverLabel, W - 248, 88);

  // Table column headers
  const colY = 152;
  ctx.fillStyle = 'rgba(30, 41, 59, 0.85)';
  ctx.beginPath();
  ctx.roundRect(24, colY - 18, W - 48, 38, 10);
  ctx.fill();

  ctx.font = '800 18px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#94A3B8';
  ctx.textAlign = 'center';
  ctx.fillText('#', 64, colY + 2);
  ctx.textAlign = 'left';
  ctx.fillText('PLAYER', 110, colY + 2);
  ctx.textAlign = 'center';
  ctx.fillText('RANK', 485, colY + 2);
  ctx.fillText('MISSIONS', 690, colY + 2);
  ctx.textAlign = 'right';
  ctx.fillText('LEXBUX', W - 48, colY + 2);

  // Player Rows (Top 6)
  const startY = 204;
  const rowH = 66;
  const medals = ['🥇', '🥈', '🥉'];

  for (let i = 0; i < 6; i++) {
    const entry = sortedTop[i];
    const y = startY + i * rowH;

    if (entry) {
      const isHighlight = Boolean(entry.isLocal);
      ctx.fillStyle = isHighlight
        ? 'rgba(56, 189, 248, 0.24)'
        : i % 2 === 0
          ? 'rgba(30, 41, 59, 0.62)'
          : 'rgba(15, 23, 42, 0.62)';
      ctx.beginPath();
      ctx.roundRect(24, y - 24, W - 48, 56, 12);
      ctx.fill();

      if (isHighlight) {
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      } else if (i === 0) {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Rank # / Medal
      ctx.textAlign = 'center';
      ctx.font = i < 3 ? '800 28px system-ui, -apple-system, sans-serif' : '900 24px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = i === 0 ? '#FACC15' : i === 1 ? '#E2E8F0' : i === 2 ? '#FDBA74' : '#94A3B8';
      ctx.fillText(i < 3 ? medals[i] : `${i + 1}`, 64, y + 4);

      // Player Name (+ YOU badge)
      const nameStr = (entry.displayName || 'Player').slice(0, 16);
      ctx.textAlign = 'left';
      ctx.font = '800 25px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = isHighlight ? '#7DD3FC' : '#FFFFFF';
      ctx.fillText(isHighlight ? `${nameStr} (YOU)` : nameStr, 110, y + 4, 290);

      // Rank Pill
      const pill = RANK_PILL_COLORS[entry.rank] ?? RANK_PILL_COLORS.NOOB;
      ctx.fillStyle = pill.bg;
      ctx.beginPath();
      ctx.roundRect(410, y - 15, 150, 36, 18);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.font = '800 18px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = pill.fg;
      ctx.fillText(`${entry.rank} ★${entry.rankIndex + 1}`, 485, y + 4);

      // Missions progress bar + count
      const missions = Math.max(0, Math.min(100, Math.floor(entry.completedMainMissions)));
      const barX = 602;
      const barW = 112;
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(barX, y - 8, barW, 18, 9);
      ctx.fill();
      ctx.fillStyle = missions >= 75 ? '#FACC15' : missions >= 50 ? '#22D3EE' : missions >= 25 ? '#34D399' : '#38BDF8';
      ctx.beginPath();
      ctx.roundRect(barX, y - 8, Math.max(8, (barW * missions) / 100), 18, 9);
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.font = '800 20px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#E2E8F0';
      ctx.fillText(`${missions}/100`, barX + barW + 10, y + 2);

      // LexBux Coins
      ctx.textAlign = 'right';
      ctx.font = '900 24px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#FDE047';
      ctx.fillText(`🪙 ${Math.max(0, Math.floor(entry.coins)).toLocaleString('en-US')}`, W - 46, y + 4);
    } else {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
      ctx.beginPath();
      ctx.roundRect(24, y - 24, W - 48, 56, 12);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.font = '700 19px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#475569';
      ctx.fillText(`#${i + 1} · Open Hall of Fame Slot — Complete Missions to Climb!`, W / 2, y + 4);
    }
  }

  // Footer strip
  ctx.textAlign = 'center';
  ctx.font = '700 17px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(
    'Live Server Leaderboard · Updates Automatically as Players Complete Missions & Earn LexBux',
    W / 2,
    H - 28,
  );

  handle.texture.needsUpdate = true;
}

/**
 * Builds all 4 giant architectural 3D Hall of Fame Leaderboard Billboards across
 * Spawn Valley, Explorer Ridge, Adventurer Tech Plaza, and PRO Golden Citadel.
 */
export function buildZoneLeaderboards(maxAnisotropy: number): HallOfFameRig {
  const group = new THREE.Group();
  const boards: ZoneBoardHandle[] = [];

  for (const spec of ZONE_BILLBOARD_SPECS) {
    const boardGroup = new THREE.Group();
    const groundY = Math.max(0, getWalkableGroundY(spec.wx, spec.wz, false));
    boardGroup.position.set(spec.wx, groundY, spec.wz);
    boardGroup.rotation.y = spec.rotY;

    const frameMat = makeMat(spec.frameColor, 0.45, 0.45);
    const pillarMat = makeMat(spec.pillarColor, 0.52, 0.3);
    const plinthMat = makeMat(spec.plinthColor, 0.72, 0.12);
    const accentMat = makeMat(spec.accentColor, 0.22, 0.65, {
      emissive: spec.accentColor,
      emissiveIntensity: 0.65,
    });
    const lampMat = makeMat('#FEF9C3', 0.15, 0.1, {
      emissive: '#FDE047',
      emissiveIntensity: 0.95,
    });

    // 1) Stepped Monumental Base Plinth (grounded at y = 0)
    const baseStep1 = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.55, 4.4), plinthMat);
    baseStep1.position.y = 0.275;
    baseStep1.receiveShadow = true;
    baseStep1.castShadow = true;

    const baseStep2 = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.55, 3.4), frameMat);
    baseStep2.position.y = 0.825;
    baseStep2.receiveShadow = true;
    baseStep2.castShadow = true;

    const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.16, 3.6), accentMat);
    baseTrim.position.y = 1.14;
    boardGroup.add(baseStep1, baseStep2, baseTrim);

    // 2) Twin Architectural Support Pillars
    for (const px of [-5.8, 5.8]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.68, 9.6, 12), pillarMat);
      pillar.position.set(px, 5.8, 0);
      pillar.castShadow = true;

      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.48, 1.55), accentMat);
      cap.position.set(px, 10.65, 0);
      boardGroup.add(pillar, cap);
    }

    // 3) Giant Billboard Casing & Accent Frame (12.4m x 7.75m screen!)
    const screenCenterY = 6.35;
    const casing = new THREE.Mesh(new THREE.BoxGeometry(13.1, 8.35, 0.82), frameMat);
    casing.position.set(0, screenCenterY, 0);
    casing.castShadow = true;
    boardGroup.add(casing);

    // Top & Bottom Glowing Neon/Gold Trim Rails
    for (const ry of [screenCenterY + 4.25, screenCenterY - 4.25]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.26, 0.98), accentMat);
      rail.position.set(0, ry, 0);
      boardGroup.add(rail);
    }

    // Overhead Spotlight Canopy Bar + 3 Spotlights
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.28, 1.65), frameMat);
    canopy.position.set(0, screenCenterY + 4.48, 0.72);
    boardGroup.add(canopy);
    for (const lx of [-3.8, 0, 3.8]) {
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.16, 0.45), lampMat);
      bulb.position.set(lx, screenCenterY + 4.28, 1.18);
      boardGroup.add(bulb);
    }

    // 4) Top 3D Trophy/Crown Finial Crest
    const crestBase = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.35, 0.65, 8), frameMat);
    crestBase.position.set(0, screenCenterY + 4.85, 0);
    const crownMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.92, 0), accentMat);
    crownMesh.position.set(0, screenCenterY + 6.05, 0);
    boardGroup.add(crestBase, crownMesh);

    // 5) Front High-Resolution Dynamic Canvas Screen
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 640;
    const ctx = canvas.getContext('2d')!;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(8, maxAnisotropy);

    const screenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(12.2, 7.62),
      new THREE.MeshBasicMaterial({ map: texture }),
    );
    screenMesh.position.set(0, screenCenterY, 0.44);
    boardGroup.add(screenMesh);

    // 6) Sleek Backside Branded Panel
    const backTex = createBackplateTexture(spec, maxAnisotropy);
    const backMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(12.2, 7.62),
      new THREE.MeshBasicMaterial({ map: backTex }),
    );
    backMesh.rotation.y = Math.PI;
    backMesh.position.set(0, screenCenterY, -0.44);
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
  // Subtle continuous rotation of each billboard's 3D trophy crystal
  for (let i = 0; i < rig.boards.length; i++) {
    const crown = rig.boards[i].crownMesh;
    crown.rotation.y = timeSec * 1.15 + i * 0.7;
    crown.position.y = 12.4 + Math.sin(timeSec * 2.2 + i) * 0.18;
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

  // Build compact signature to skip redundant canvas repaints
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
