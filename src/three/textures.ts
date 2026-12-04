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

export function createGrassStudTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(128, 128);
  // Checkerboard Roblox-inspired vibrant green grass
  ctx.fillStyle = '#38C172';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#2FB366';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillRect(64, 64, 64, 64);

  // Subtle plastic/blocky studs
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      const cx = col * 32 + 16;
      const cy = r * 32 + 16;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.beginPath();
      ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy, 18, 13);
}

export function createRoadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(128, 128);
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#94A3B8';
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

export function createNameplateSprite(
  text: string,
  textColor = '#E2E8F0',
  bgColor = 'rgba(15, 23, 42, 0.86)',
  scaleX = 2.4,
): THREE.Sprite {
  const [c, ctx] = createCanvas(256, 64);
  ctx.clearRect(0, 0, 256, 64);

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(8, 10, 240, 44, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.font = '800 24px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 33);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleX, scaleX * 0.25, 1);
  return sprite;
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
