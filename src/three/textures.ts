import * as THREE from 'three';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

export function configureColorTexture(
  tex: THREE.CanvasTexture,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createGrassStudTexture(
  maxAnisotropy: number,
  primary = '#43B86E',
  secondary = '#39A761',
  repX = 28,
  repY = 24,
): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(128, 128);
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = secondary;
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillRect(64, 64, 64, 64);

  // Subtle Roblox-inspired soft studs (low contrast so afternoon lighting shines naturally)
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      const cx = col * 32 + 16;
      const cy = r * 32 + 16;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.06)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }
  return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, repX, repY);
}

export function createRoadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(128, 128);
  // Warm coastal village paving stones
  ctx.fillStyle = '#D6C7B2';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#C8B69E';
  ctx.fillRect(0, 0, 64, 32);
  ctx.fillRect(32, 32, 64, 32);
  ctx.fillRect(64, 64, 64, 32);
  ctx.fillRect(0, 96, 64, 32);
  ctx.strokeStyle = '#A8967E';
  ctx.lineWidth = 3;
  for (let y = 0; y < 128; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y);
    ctx.stroke();
    const offset = (y / 32) % 2 === 0 ? 0 : 32;
    for (let x = offset; x < 128; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 32);
      ctx.stroke();
    }
  }
  return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, 6, 6);
}

export function createAsphaltRoadTexture(
  maxAnisotropy: number,
  horizontal = true,
): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256, 256);
  // Modern dark charcoal asphalt
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle asphalt grain
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let i = 0; i < 160; i++) {
    ctx.fillRect((i * 53) % 256, (i * 97) % 256, 3, 3);
  }

  if (horizontal) {
    // Sidewalk curb borders (top & bottom)
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(0, 0, 256, 20);
    ctx.fillRect(0, 236, 256, 20);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 22, 256, 5);
    ctx.fillRect(0, 229, 256, 5);

    // Double dashed yellow center line (2-lane modern road)
    ctx.fillStyle = '#FACC15';
    for (let x = 8; x < 256; x += 48) {
      ctx.fillRect(x, 123, 28, 10);
    }
  } else {
    // Vertical two-lane road
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(0, 0, 20, 256);
    ctx.fillRect(236, 0, 20, 256);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(22, 0, 5, 256);
    ctx.fillRect(229, 0, 5, 256);

    ctx.fillStyle = '#FACC15';
    for (let y = 8; y < 256; y += 48) {
      ctx.fillRect(123, y, 10, 28);
    }
  }

  return configureColorTexture(
    new THREE.CanvasTexture(c),
    maxAnisotropy,
    horizontal ? 6 : 1,
    horizontal ? 1 : 6,
  );
}

export function createFarmSoilTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(128, 128);
  ctx.fillStyle = '#7C4A22';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 16) {
    ctx.fillStyle = '#633817';
    ctx.fillRect(0, y, 128, 6);
    ctx.fillStyle = '#8F572B';
    ctx.fillRect(0, y + 8, 128, 4);
  }
  return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, 4, 4);
}

export function createCitadelTileTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(128, 128);
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(4, 4, 56, 56);
  ctx.fillRect(68, 68, 56, 56);
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 124, 124);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(60, 60, 8, 8);
  return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, 20, 16);
}

export function createSkyGradientTexture(
  zenithHex: string,
  midHex: string,
  horizonHex: string,
  sunGlowHex: string,
): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(64, 256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, zenithHex);
  grad.addColorStop(0.42, midHex);
  grad.addColorStop(0.62, horizonHex);
  grad.addColorStop(0.75, sunGlowHex);
  grad.addColorStop(1.0, horizonHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createWoodPlankTexture(
  maxAnisotropy: number,
  baseColor = '#B45309',
  grainColor = '#78350F',
): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(128, 128);
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = grainColor;
  for (let y = 0; y < 128; y += 26) {
    ctx.fillRect(0, y, 128, 3);
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(0, i * 26 + 8, 128, 4);
  }
  return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, 2, 2);
}

export function createFloorTileTexture(
  maxAnisotropy: number,
  primary: string,
  secondary: string,
  repX = 8,
  repY = 6,
): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(128, 128);
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = secondary;
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillRect(64, 64, 64, 64);
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.08)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 126, 126);
  return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, repX, repY);
}

export function createKenzoTorsoTexture(
  maxAnisotropy: number,
  outfit: string | null,
): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(128, 128);
  if (outfit === 'outfit_scout') {
    ctx.fillStyle = '#15803D';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#14532D';
    ctx.fillRect(58, 0, 12, 128);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(16, 76, 32, 26);
    ctx.fillRect(80, 76, 32, 26);
    ctx.fillStyle = '#FACC15';
    ctx.font = '900 56px "Fredoka", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('K', 64, 44);
  } else if (outfit === 'outfit_cyber') {
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(0, 0, 128, 18);
    ctx.fillRect(0, 102, 128, 16);
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.moveTo(64, 30);
    ctx.lineTo(90, 62);
    ctx.lineTo(64, 94);
    ctx.lineTo(38, 62);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 32px "Fredoka", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('K', 64, 62);
  } else {
    ctx.fillStyle = '#2563EB';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#1D4ED8';
    ctx.fillRect(0, 0, 128, 14);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 76px "Fredoka", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('K', 64, 66);
  }
  return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy);
}

export function createKenzoFaceTexture(maxAnisotropy: number, skinColor = '#FFCC99'): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(128, 128);
  ctx.fillStyle = skinColor;
  ctx.fillRect(0, 0, 128, 128);

  // Eyes
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(30, 44, 18, 24, 6);
  ctx.roundRect(80, 44, 18, 24, 6);
  ctx.fill();

  // Eye highlights
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(36, 51, 4.5, 0, Math.PI * 2);
  ctx.arc(86, 51, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Rosy cheeks
  ctx.fillStyle = 'rgba(244, 114, 182, 0.35)';
  ctx.beginPath();
  ctx.ellipse(24, 74, 10, 6, 0, 0, Math.PI * 2);
  ctx.ellipse(104, 74, 10, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Friendly Roblox smile
  ctx.strokeStyle = '#7C2D12';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(64, 76, 22, 0.18 * Math.PI, 0.82 * Math.PI);
  ctx.stroke();

  return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy);
}

export function createUntilFaceTexture(
  maxAnisotropy: number,
  rankIndex: number,
): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(128, 128);
  ctx.fillStyle = '#4E342E';
  ctx.fillRect(0, 0, 128, 128);

  // Dark LED screen
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(14, 18, 100, 56, 14);
  ctx.fill();

  if (rankIndex <= 1) {
    ctx.strokeStyle = rankIndex === 1 ? '#4ADE80' : '#38BDF8';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(28, 52);
    ctx.lineTo(42, 36);
    ctx.lineTo(56, 52);
    ctx.moveTo(72, 52);
    ctx.lineTo(86, 36);
    ctx.lineTo(100, 52);
    ctx.stroke();
  } else if (rankIndex === 2) {
    ctx.fillStyle = '#22D3EE';
    ctx.beginPath();
    ctx.roundRect(22, 32, 36, 18, 6);
    ctx.roundRect(70, 32, 36, 18, 6);
    ctx.fill();
  } else {
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.roundRect(24, 30, 34, 22, 6);
    ctx.roundRect(70, 30, 34, 22, 6);
    ctx.fill();
  }

  // Cute white muzzle & pink nose
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(64, 96, 36, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F472B6';
  ctx.beginPath();
  ctx.arc(64, 90, 9, 0, Math.PI * 2);
  ctx.fill();

  return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy);
}

export function createSignTexture(
  text: string,
  bgColor: string,
  textColor: string,
  maxAnisotropy: number,
  borderColor = '#FACC15',
): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512, 128);
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 112);

  ctx.fillStyle = textColor;
  ctx.font = '800 44px "Fredoka", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 66);

  return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy);
}

export type Label3DKind =
  | 'player'
  | 'until'
  | 'npc'
  | 'animal'
  | 'vehicle'
  | 'pickup'
  | 'pier'
  | 'landmark'
  | 'furniture'
  | 'mission';

export interface Label3DOptions {
  kind?: Label3DKind;
  showRadius?: number;
  screenSize?: number;
  hiddenByDefault?: boolean;
  ownerId?: string;
  borderColor?: string;
}

export interface Label3DMeta {
  kind: Label3DKind;
  aspect: number;
  screenSize: number;
  showRadius: number;
  hiddenByDefault: boolean;
  ownerId: string | null;
}

const DEFAULT_SHOW_RADIUS: Record<Label3DKind, number> = {
  player: Infinity,
  until: 0,
  npc: 14.5,
  animal: 7.4,
  vehicle: 7.4,
  pickup: 7.8,
  pier: 8.6,
  landmark: 15.0,
  furniture: 6.4,
  mission: Infinity,
};

const DEFAULT_SCREEN_SIZE: Record<Label3DKind, number> = {
  player: 0.030,
  until: 0.024,
  npc: 0.032,
  animal: 0.028,
  vehicle: 0.029,
  pickup: 0.028,
  pier: 0.028,
  landmark: 0.032,
  furniture: 0.028,
  mission: 0.041,
};

export function createNameplateSprite(
  text: string,
  textColor = '#E2E8F0',
  bgColor = 'rgba(15, 23, 42, 0.88)',
  scaleX = 2.0,
  options: Label3DOptions = {},
): THREE.Sprite {
  const kind: Label3DKind = options.kind ?? 'landmark';
  const fontSpec = '800 22px "Plus Jakarta Sans", Arial, sans-serif';

  // Measure tight pill width so short words ("Duck", "Cat") stay sleek and compact
  const [measureC, measureCtx] = createCanvas(32, 32);
  measureCtx.font = fontSpec;
  const textW = Math.ceil(measureCtx.measureText(text).width);
  void measureC;

  const padX = 22;
  const canvasH = 52;
  const canvasW = Math.max(108, Math.min(420, textW + padX * 2));
  const [c, ctx] = createCanvas(canvasW, canvasH);
  ctx.clearRect(0, 0, canvasW, canvasH);

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(4, 6, canvasW - 8, canvasH - 12, 20);
  ctx.fill();

  ctx.strokeStyle = options.borderColor ?? 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.font = fontSpec;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvasW / 2, canvasH / 2 + 1);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    opacity: 1,
    depthTest: true,
    depthWrite: false,
  });

  const aspect = canvasW / canvasH;
  const sprite = new THREE.Sprite(mat);
  const initH = Math.max(0.32, scaleX / Math.max(1.8, aspect));
  sprite.scale.set(initH * aspect, initH, 1);

  const hiddenByDefault = options.hiddenByDefault ?? kind === 'until';
  if (hiddenByDefault) {
    sprite.visible = false;
  }

  const meta: Label3DMeta = {
    kind,
    aspect,
    screenSize: options.screenSize ?? DEFAULT_SCREEN_SIZE[kind],
    showRadius: options.showRadius ?? DEFAULT_SHOW_RADIUS[kind],
    hiddenByDefault,
    ownerId: options.ownerId ?? null,
  };
  sprite.userData.labelMeta = meta;
  return sprite;
}

/** High-contrast golden-framed "[MISI] Nama Target" badge texture for active mission beacons */
export function createMissionBadgeTexture(targetName: string): {
  texture: THREE.CanvasTexture;
  aspect: number;
} {
  const tagText = 'MISI';
  const nameText = targetName;
  const tagFont = '900 18px "Plus Jakarta Sans", Arial, sans-serif';
  const nameFont = '800 22px "Plus Jakarta Sans", Arial, sans-serif';

  const [, mCtx] = createCanvas(32, 32);
  mCtx.font = tagFont;
  const tagW = Math.ceil(mCtx.measureText(tagText).width) + 18;
  mCtx.font = nameFont;
  const nameW = Math.ceil(mCtx.measureText(nameText).width);

  const canvasH = 60;
  const canvasW = Math.max(190, Math.min(480, 20 + tagW + 12 + nameW + 24));
  const [c, ctx] = createCanvas(canvasW, canvasH);
  ctx.clearRect(0, 0, canvasW, canvasH);

  // Outer golden glow border + dark high-contrast slate interior
  const bgGrad = ctx.createLinearGradient(0, 6, 0, canvasH - 6);
  bgGrad.addColorStop(0, 'rgba(30, 27, 75, 0.96)');
  bgGrad.addColorStop(1, 'rgba(15, 23, 42, 0.96)');
  ctx.fillStyle = bgGrad;
  ctx.beginPath();
  ctx.roundRect(5, 6, canvasW - 10, canvasH - 12, 24);
  ctx.fill();

  const goldGrad = ctx.createLinearGradient(0, 6, canvasW, canvasH - 6);
  goldGrad.addColorStop(0, '#FEF08A');
  goldGrad.addColorStop(0.5, '#FACC15');
  goldGrad.addColorStop(1, '#F59E0B');
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Golden "[MISI]" inner pill
  const pillX = 14;
  const pillY = 14;
  const pillH = canvasH - 28;
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, tagW, pillH, 14);
  ctx.fill();

  ctx.fillStyle = '#0F172A';
  ctx.font = tagFont;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tagText, pillX + tagW / 2, canvasH / 2 + 1);

  // Target Name in luminous warm gold-white
  ctx.fillStyle = '#FEF9C3';
  ctx.font = nameFont;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(nameText, pillX + tagW + 10, canvasH / 2 + 1);

  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  return { texture, aspect: canvasW / canvasH };
}

// Reusable scratch vector for zero-allocation per-frame 3D label updates
const _labelWorldPos = new THREE.Vector3();

function visitLabelObject(
  obj: THREE.Object3D,
  camera: THREE.PerspectiveCamera,
  fovTanHalf2: number,
  playerWx: number,
  playerWz: number,
  activeMissionOwnerId: string | null,
  dialogOpen: boolean,
): void {
  const meta = obj.userData?.labelMeta as Label3DMeta | undefined;
  if (meta && (obj as THREE.Sprite).isSprite) {
    const sprite = obj as THREE.Sprite;
    const mat = sprite.material as THREE.SpriteMaterial;

    // Always hide Until label during normal exploration, or hide regular nameplate if active [MISI] beacon owns this target
    if (
      meta.hiddenByDefault ||
      (dialogOpen && meta.kind !== 'mission') ||
      (meta.ownerId && activeMissionOwnerId && meta.ownerId === activeMissionOwnerId)
    ) {
      sprite.visible = false;
      return;
    }

    sprite.getWorldPosition(_labelWorldPos);

    // Distance culling relative to Kenzo so animals, piers, vehicles & furniture don't clutter or overlap
    if (Number.isFinite(meta.showRadius)) {
      const dx = _labelWorldPos.x - playerWx;
      const dz = _labelWorldPos.z - playerWz;
      const distSq = dx * dx + dz * dz;
      const maxR = meta.showRadius;
      if (distSq > maxR * maxR) {
        sprite.visible = false;
        return;
      }
      const dist = Math.sqrt(distSq);
      const fadeStart = maxR * 0.72;
      const alpha =
        dist <= fadeStart ? 1 : Math.max(0, 1 - (dist - fadeStart) / (maxR - fadeStart));
      if (alpha <= 0.04) {
        sprite.visible = false;
        return;
      }
      mat.opacity = alpha;
    } else {
      mat.opacity = 1;
    }

    sprite.visible = true;

    // Lock sprite height to a compact constant screen-height fraction regardless of camera zoom!
    const camDist = Math.max(2.0, camera.position.distanceTo(_labelWorldPos));
    const visibleHeightAtDist = camDist * fovTanHalf2;
    const rawWorldH = visibleHeightAtDist * meta.screenSize;
    const minH = meta.kind === 'mission' ? 0.30 : 0.21;
    const maxH = meta.kind === 'mission' ? 0.92 : 0.62;
    const clampedH = Math.max(minH, Math.min(maxH, rawWorldH));
    sprite.scale.set(clampedH * meta.aspect, clampedH, 1);
    return;
  }

  // Skip invisible subtrees (e.g. inactive interiors or inactive biomes) for speed
  if (!obj.visible) return;
  const children = obj.children;
  for (let i = 0; i < children.length; i++) {
    visitLabelObject(
      children[i],
      camera,
      fovTanHalf2,
      playerWx,
      playerWz,
      activeMissionOwnerId,
      dialogOpen,
    );
  }
}

/**
 * Updates all 3D nameplates in the active scene:
 * - Keeps screen-space pill size compact & locked during Zoom In / Zoom Out
 * - Applies proximity fade/culling so distant animals, vehicles, piers & items never overlap
 * - Hides Until label during exploration and hides duplicate regular tags under the active [MISI] beacon
 */
export function updateAll3DLabels(
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  playerWx: number,
  playerWz: number,
  activeMissionOwnerId: string | null,
  dialogOpen: boolean,
): void {
  const fovTanHalf2 = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
  const children = scene.children;
  for (let i = 0; i < children.length; i++) {
    visitLabelObject(
      children[i],
      camera,
      fovTanHalf2,
      playerWx,
      playerWz,
      activeMissionOwnerId,
      dialogOpen,
    );
  }
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(64, 64);
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.42)');
  grad.addColorStop(0.65, 'rgba(0, 0, 0, 0.16)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}
