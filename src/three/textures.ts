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

export interface StarterShirtTextureStyle {
  shirtHex: string;
  collarHex: string;
  stripeHex: string;
  emblemTextColor: string;
  emblemChar?: string;
}

export function createKenzoTorsoTexture(
  maxAnisotropy: number,
  outfit: string | null,
  starterShirt?: StarterShirtTextureStyle,
): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(128, 128);
  if (outfit === 'outfit_hoodie') {
    // Red Explorer Hoodie: bright crimson fleece, collar hem, crisp white drawstrings, kangaroo pocket
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(0, 0, 128, 128);
    // Collar hood rim & inner shadow
    ctx.fillStyle = '#991B1B';
    ctx.fillRect(0, 0, 128, 16);
    ctx.fillStyle = '#B91C1C';
    ctx.beginPath();
    ctx.arc(64, 10, 28, 0, Math.PI);
    ctx.fill();
    // Crisp white hoodie drawstrings with silver aglets
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(46, 14, 6, 44);
    ctx.fillRect(76, 14, 6, 44);
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(45, 56, 8, 6);
    ctx.fillRect(75, 56, 8, 6);
    // Explorer chest patch
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.roundRect(86, 28, 24, 20, 5);
    ctx.fill();
    ctx.fillStyle = '#991B1B';
    ctx.font = '900 14px "Fredoka", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('K', 98, 39);
    // Front kangaroo hoodie pocket + lower ribbed hem
    ctx.fillStyle = '#B91C1C';
    ctx.beginPath();
    ctx.moveTo(22, 74);
    ctx.lineTo(106, 74);
    ctx.lineTo(116, 110);
    ctx.lineTo(12, 110);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#991B1B';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#7F1D1D';
    ctx.fillRect(0, 114, 128, 14);
  } else if (outfit === 'outfit_scout') {
    // Green Scout Jacket: olive adventure jacket, lapels, khaki pockets, central zipper & scout badge
    ctx.fillStyle = '#3F6212';
    ctx.fillRect(0, 0, 128, 128);
    // Collar & V-neck inner shirt
    ctx.fillStyle = '#365314';
    ctx.fillRect(0, 0, 128, 16);
    ctx.fillStyle = '#FEF3C7';
    ctx.beginPath();
    ctx.moveTo(46, 0);
    ctx.lineTo(82, 0);
    ctx.lineTo(64, 28);
    ctx.closePath();
    ctx.fill();
    // Khaki shoulder straps & central gold zipper
    ctx.fillStyle = '#A16207';
    ctx.fillRect(8, 14, 16, 114);
    ctx.fillRect(104, 14, 16, 114);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(61, 24, 6, 104);
    // Chest pockets with tan flaps & gold buttons
    ctx.fillStyle = '#65A30D';
    ctx.fillRect(18, 36, 34, 24);
    ctx.fillRect(76, 36, 34, 24);
    ctx.fillStyle = '#CA8A04';
    ctx.fillRect(18, 36, 34, 8);
    ctx.fillRect(76, 36, 34, 8);
    ctx.fillRect(18, 76, 34, 26);
    ctx.fillRect(76, 76, 34, 26);
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(35, 44, 3.5, 0, Math.PI * 2);
    ctx.arc(93, 44, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (outfit === 'outfit_cyber') {
    // Cyber Tech Armor: sleek dark navy plates with glowing neon cyan energy circuit lines
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, 128, 128);
    // Layered dark-slate chest armor plates
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(8, 14, 112, 98);
    // Glowing neon cyan circuit seams
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 16, 108, 94);
    ctx.beginPath();
    ctx.moveTo(10, 36);
    ctx.lineTo(44, 52);
    ctx.moveTo(118, 36);
    ctx.lineTo(84, 52);
    ctx.moveTo(10, 90);
    ctx.lineTo(44, 74);
    ctx.moveTo(118, 90);
    ctx.lineTo(84, 74);
    ctx.stroke();
    // Central glowing cyan reactor core
    ctx.fillStyle = '#0284C7';
    ctx.beginPath();
    ctx.moveTo(64, 32);
    ctx.lineTo(92, 62);
    ctx.lineTo(64, 92);
    ctx.lineTo(36, 62);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#67E8F9';
    ctx.beginPath();
    ctx.moveTo(64, 42);
    ctx.lineTo(82, 62);
    ctx.lineTo(64, 82);
    ctx.lineTo(46, 62);
    ctx.closePath();
    ctx.fill();
    // Collar & waist tech trim
    ctx.fillStyle = '#22D3EE';
    ctx.fillRect(24, 6, 80, 6);
    ctx.fillRect(20, 114, 88, 6);
  } else if (outfit === 'outfit_champion') {
    // Golden Champion Suit: radiant gold blazer jacket, crisp white V-shirt, crimson tie, 5-point star emblem
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(0, 0, 128, 128);
    // Bright metallic gold sheen panels
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(8, 8, 112, 100);
    // Inner white tuxedo shirt V + red champion tie
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(40, 0);
    ctx.lineTo(88, 0);
    ctx.lineTo(64, 52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.moveTo(58, 0);
    ctx.lineTo(70, 0);
    ctx.lineTo(68, 38);
    ctx.lineTo(64, 48);
    ctx.lineTo(60, 38);
    ctx.closePath();
    ctx.fill();
    // Dark navy royal jacket lapels
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.moveTo(28, 0);
    ctx.lineTo(42, 0);
    ctx.lineTo(64, 54);
    ctx.lineTo(48, 56);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(100, 0);
    ctx.lineTo(86, 0);
    ctx.lineTo(64, 54);
    ctx.lineTo(80, 56);
    ctx.closePath();
    ctx.fill();
    // Champion 5-point star badge on chest
    ctx.fillStyle = '#FEF08A';
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    const cx = 64;
    const cy = 78;
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 22 : 9.5;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Lower royal belt band
    ctx.fillStyle = '#92400E';
    ctx.fillRect(0, 110, 128, 18);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(48, 111, 32, 16);
  } else if (outfit === 'outfit_galactic_emperor') {
    // Galactic Emperor Coat: deep cosmic indigo-violet velvet, radiant gold trim, galaxy core emblem
    const grad = ctx.createLinearGradient(0, 0, 128, 128);
    grad.addColorStop(0, '#311068');
    grad.addColorStop(0.5, '#4C1D95');
    grad.addColorStop(1, '#1E1B4B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    // Subtle nebula stars
    ctx.fillStyle = 'rgba(254, 240, 138, 0.75)';
    for (const [sx, sy, sr] of [
      [20, 26, 2],
      [106, 22, 2.2],
      [26, 88, 1.8],
      [102, 82, 2],
      [88, 44, 1.5],
      [38, 52, 1.5],
    ]) {
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    // Royal metallic gold lapels & front coat trim
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(0, 0, 128, 12);
    ctx.fillRect(58, 10, 12, 118);
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 10, 112, 106);
    // Diagonal golden emperor sash
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.moveTo(14, 12);
    ctx.lineTo(34, 12);
    ctx.lineTo(114, 104);
    ctx.lineTo(94, 104);
    ctx.closePath();
    ctx.fill();
    // Radiant Galactic Star Core on chest
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(64, 56, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(64, 56, 7.5, 0, Math.PI * 2);
    ctx.fill();
    // Sovereign gold waist belt
    ctx.fillStyle = '#D97706';
    ctx.fillRect(0, 106, 128, 16);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(46, 106, 36, 16);
  } else {
    // Classic Starter Tee (supports customizable free Starter Pack color combos & player initial)
    const shirtHex = starterShirt?.shirtHex ?? '#2563EB';
    const collarHex = starterShirt?.collarHex ?? '#1D4ED8';
    const stripeHex = starterShirt?.stripeHex ?? '#60A5FA';
    const emblemColor = starterShirt?.emblemTextColor ?? '#FFFFFF';
    const emblemChar = starterShirt?.emblemChar || 'K';

    ctx.fillStyle = shirtHex;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = collarHex;
    ctx.fillRect(0, 0, 128, 14);
    ctx.fillStyle = stripeHex;
    ctx.fillRect(0, 14, 128, 6);
    // Clean sporty chest stripe accent
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(0, 108, 128, 10);
    ctx.fillStyle = emblemColor;
    ctx.font = '900 72px "Fredoka", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emblemChar, 64, 68);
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

/**
 * Transparent 256x256 classic Roblox expressive face decal mapped cleanly onto the front
 * vertical cylindrical face wall of Kenzo's and NPCs' classic rounded-cylinder Roblox heads.
 * Positioned with generous upper-forehead margin so layered Roblox bangs never overlap brows/eyes.
 */
export function createExpressiveFaceOverlayTexture(
  maxAnisotropy: number,
  faceId: string | null,
): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  if (faceId === 'face_chibi') {
    // Cute Chibi Face: symmetrical glossy anime eyes, sweet rosy cheeks, cute ":3" smile
    ctx.strokeStyle = '#5D4037';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(82, 82, 18, Math.PI * 1.16, Math.PI * 1.84);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(174, 82, 18, Math.PI * 1.16, Math.PI * 1.84);
    ctx.stroke();

    for (const ex of [82, 174]) {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.ellipse(ex, 124, 24, 29, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.ellipse(ex, 134, 15, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 8, 112, 8.5, 0, Math.PI * 2);
      ctx.arc(ex + 8, 132, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(244, 114, 182, 0.56)';
    ctx.beginPath();
    ctx.ellipse(46, 158, 20, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(210, 158, 20, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#9A3412';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.arc(116, 170, 12, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.arc(140, 170, 12, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
  } else if (faceId === 'face_goofy') {
    // Funny Goofy Face: playful cartoon mismatched eyes, cheerful big grin & cute tongue
    ctx.strokeStyle = '#3E2723';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(56, 82);
    ctx.quadraticCurveTo(82, 62, 106, 80);
    ctx.moveTo(150, 88);
    ctx.quadraticCurveTo(176, 72, 202, 82);
    ctx.stroke();

    // Left big cartoon eye
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(82, 120, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(91, 124, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(88, 120, 3.8, 0, Math.PI * 2);
    ctx.fill();

    // Right comical smaller eye
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(176, 122, 18.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(168, 118, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(165, 115, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Big cheerful goofy smile with buck teeth & tongue
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.arc(128, 160, 46, 0.05 * Math.PI, 0.95 * Math.PI);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(105, 160, 21, 16);
    ctx.fillRect(130, 160, 21, 16);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 3.5;
    ctx.strokeRect(105, 160, 21, 16);
    ctx.strokeRect(130, 160, 21, 16);

    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.ellipse(152, 198, 17, 18, 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9F1239';
    ctx.lineWidth = 3.5;
    ctx.stroke();
  } else if (faceId === 'face_handsome') {
    // Handsome Cool Face: symmetrical bold brows, confident sapphire eyes, heroic smile
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.moveTo(52, 90);
    ctx.lineTo(106, 98);
    ctx.lineTo(103, 108);
    ctx.lineTo(50, 100);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(204, 90);
    ctx.lineTo(150, 98);
    ctx.lineTo(153, 108);
    ctx.lineTo(206, 100);
    ctx.closePath();
    ctx.fill();

    for (const ex of [82, 174]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(ex - 22, 114, 44, 21, 8);
      ctx.fill();
      ctx.fillStyle = '#1D4ED8';
      ctx.beginPath();
      ctx.arc(ex, 124.5, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(ex, 124.5, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 4, 120, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(ex - 23, 116);
      ctx.lineTo(ex + 23, 116);
      ctx.stroke();
    }

    ctx.strokeStyle = '#7C2D12';
    ctx.lineWidth = 7.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(96, 180);
    ctx.quadraticCurveTo(132, 192, 164, 170);
    ctx.stroke();
  } else if (faceId === 'face_pretty') {
    // Pretty Sweet Face: sparkling starry eyes with graceful lashes, warm blush, sweet smile
    ctx.strokeStyle = '#6D28D9';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(82, 92, 22, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(174, 92, 22, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    for (const [idx, ex] of [82, 174].entries()) {
      const side = idx === 0 ? -1 : 1;
      ctx.fillStyle = '#1E1B4B';
      ctx.beginPath();
      ctx.ellipse(ex, 124, 22, 26, 0, 0, Math.PI * 2);
      ctx.fill();

      const iris = ctx.createLinearGradient(ex, 102, ex, 148);
      iris.addColorStop(0, '#6366F1');
      iris.addColorStop(0.6, '#EC4899');
      iris.addColorStop(1, '#FBCFE8');
      ctx.fillStyle = iris;
      ctx.beginPath();
      ctx.ellipse(ex, 128, 16, 18.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1E1B4B';
      ctx.beginPath();
      ctx.arc(ex, 126, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 7, 114, 7, 0, Math.PI * 2);
      ctx.arc(ex + 8, 134, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex + side * 18, 108);
      ctx.lineTo(ex + side * 30, 100);
      ctx.moveTo(ex + side * 20, 116);
      ctx.lineTo(ex + side * 30, 113);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(244, 114, 182, 0.45)';
    ctx.beginPath();
    ctx.ellipse(48, 158, 19, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(208, 158, 19, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#F43F5E';
    ctx.beginPath();
    ctx.arc(128, 174, 20, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9F1239';
    ctx.lineWidth = 4;
    ctx.stroke();
  } else if (faceId === 'face_horror') {
    // Cool Ninja Face (Kid-Friendly Hero Ninja): blue forehead headband + focused glowing cyan eyes + navy cloth mask
    // Forehead ninja headband
    ctx.fillStyle = '#1D4ED8';
    ctx.fillRect(0, 44, 256, 36);
    ctx.fillStyle = '#1E3A8A';
    ctx.fillRect(0, 74, 256, 6);

    // Metallic forehead plate with hero bolt emblem
    ctx.fillStyle = '#CBD5E1';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(82, 48, 92, 28, 6);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#0EA5E9';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(114, 62);
    ctx.lineTo(128, 55);
    ctx.lineTo(142, 62);
    ctx.lineTo(128, 69);
    ctx.closePath();
    ctx.stroke();

    // Focused heroic ninja brows & eyes
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(54, 96);
    ctx.lineTo(106, 106);
    ctx.lineTo(103, 114);
    ctx.lineTo(52, 104);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(202, 96);
    ctx.lineTo(150, 106);
    ctx.lineTo(153, 114);
    ctx.lineTo(204, 104);
    ctx.closePath();
    ctx.fill();

    for (const ex of [82, 174]) {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(ex - 23, 116, 46, 22, 8);
      ctx.fill();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(ex, 127, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.arc(ex - 3, 124, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Lower cloth ninja mask with cyan tech trim
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.moveTo(0, 154);
    ctx.quadraticCurveTo(128, 140, 256, 154);
    ctx.lineTo(256, 256);
    ctx.lineTo(0, 256);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(24, 168);
    ctx.quadraticCurveTo(128, 156, 232, 168);
    ctx.stroke();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(76, 198);
    ctx.lineTo(180, 198);
    ctx.stroke();
  } else if (faceId === 'face_celestial_visor') {
    // Celestial Cyber Visor underlying face: heroic smile + golden celestial cheek runes
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(42, 152);
    ctx.lineTo(66, 162);
    ctx.moveTo(214, 152);
    ctx.lineTo(190, 162);
    ctx.stroke();
    // Glowing cyan visor eyes peek underneath 3D visor
    for (const ex of [84, 172]) {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(ex - 20, 114, 40, 20, 8);
      ctx.fill();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(ex, 124, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    // Confident celestial grin
    ctx.strokeStyle = '#7C2D12';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(128, 164, 24, 0.16 * Math.PI, 0.84 * Math.PI);
    ctx.stroke();
  } else if (faceId === 'face_dragon_mask') {
    // Golden Mecha Dragon Mask face base: golden mechanical cheek plates & blazing amber-ruby eyes
    ctx.fillStyle = '#B45309';
    ctx.fillRect(14, 72, 228, 134);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(24, 80, 208, 118);
    // Dragon armor vents
    ctx.fillStyle = '#78350F';
    ctx.fillRect(40, 162, 54, 10);
    ctx.fillRect(162, 162, 54, 10);
    ctx.fillRect(54, 178, 148, 10);
    // Glowing blazing dragon eyes
    for (const [ex, dir] of [
      [84, 1],
      [172, -1],
    ] as const) {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.moveTo(ex - 26 * dir, 108);
      ctx.lineTo(ex + 22 * dir, 120);
      ctx.lineTo(ex + 16 * dir, 140);
      ctx.lineTo(ex - 24 * dir, 134);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(ex, 125, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(ex, 125, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (faceId === 'starter_cool') {
    // Starter Cool Expression: confident angled brows, bright focused eyes, cool smirk
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.moveTo(56, 90);
    ctx.lineTo(104, 96);
    ctx.lineTo(102, 104);
    ctx.lineTo(54, 98);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(200, 90);
    ctx.lineTo(152, 96);
    ctx.lineTo(154, 104);
    ctx.lineTo(202, 98);
    ctx.closePath();
    ctx.fill();

    for (const ex of [82, 174]) {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(ex - 19, 108, 38, 28, 10);
      ctx.fill();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(ex, 125, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 6, 117, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = '#7C2D12';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(96, 176);
    ctx.quadraticCurveTo(132, 190, 162, 166);
    ctx.stroke();
  } else if (faceId === 'starter_sweet') {
    // Starter Sweet Expression: sparkling warm eyes with delicate lashes, rosy cheeks & sweet smile
    ctx.strokeStyle = '#6D4C41';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(82, 90, 18, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(174, 90, 18, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    for (const [idx, ex] of [82, 174].entries()) {
      const side = idx === 0 ? -1 : 1;
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.ellipse(ex, 124, 18, 23, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 6, 115, 6.5, 0, Math.PI * 2);
      ctx.arc(ex + 6, 132, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Cute delicate outer eyelashes
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex + side * 14, 110);
      ctx.lineTo(ex + side * 24, 103);
      ctx.moveTo(ex + side * 16, 118);
      ctx.lineTo(ex + side * 25, 115);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(244, 114, 182, 0.48)';
    ctx.beginPath();
    ctx.ellipse(48, 158, 19, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(208, 158, 19, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#9F1239';
    ctx.lineWidth = 7.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(128, 162, 26, 0.16 * Math.PI, 0.84 * Math.PI);
    ctx.stroke();
  } else if (faceId === 'starter_playful') {
    // Starter Playful Expression: cheerful wink + wide happy grin & cute playful tongue
    ctx.strokeStyle = '#5D4037';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(60, 82);
    ctx.quadraticCurveTo(82, 70, 104, 82);
    ctx.moveTo(154, 92);
    ctx.quadraticCurveTo(174, 82, 196, 92);
    ctx.stroke();

    // Open bright left eye
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(66, 102, 30, 40, 13);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(76, 114, 7.5, 0, Math.PI * 2);
    ctx.fill();

    // Cheerful winking right eye (>)
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(158, 110);
    ctx.lineTo(186, 122);
    ctx.lineTo(158, 134);
    ctx.stroke();

    ctx.fillStyle = 'rgba(251, 146, 60, 0.42)';
    ctx.beginPath();
    ctx.ellipse(50, 156, 16, 9.5, 0, 0, Math.PI * 2);
    ctx.ellipse(206, 156, 16, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Big playful open grin + pink tongue
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.arc(128, 162, 36, 0.06 * Math.PI, 0.94 * Math.PI);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.ellipse(142, 194, 14, 15, 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9F1239';
    ctx.lineWidth = 3;
    ctx.stroke();
  } else {
    // Classic Kid-Friendly Roblox Default Smile (starter_happy): clean symmetrical oval eyes + happy warm smile
    ctx.strokeStyle = '#5D4037';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(64, 88);
    ctx.quadraticCurveTo(82, 80, 100, 88);
    ctx.moveTo(156, 88);
    ctx.quadraticCurveTo(174, 80, 192, 88);
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(66, 102, 30, 42, 13);
    ctx.roundRect(160, 102, 30, 42, 13);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(76, 114, 7.5, 0, Math.PI * 2);
    ctx.arc(170, 114, 7.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(244, 114, 182, 0.34)';
    ctx.beginPath();
    ctx.ellipse(50, 156, 16, 9.5, 0, 0, Math.PI * 2);
    ctx.ellipse(206, 156, 16, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#7C2D12';
    ctx.lineWidth = 9.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(128, 156, 38, 0.16 * Math.PI, 0.84 * Math.PI);
    ctx.stroke();
  }

  return configureColorTexture(new THREE.CanvasTexture(c), maxAnisotropy);
}

export function createUntilFaceTexture(
  maxAnisotropy: number,
  rankIndex: number,
): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(128, 128);
  // Base head casing color matches each bright, glossy physical evolution
  if (rankIndex >= 3) {
    ctx.fillStyle = '#FFFDF7'; // Sovereign luminous marble-white casing
  } else if (rankIndex === 2) {
    ctx.fillStyle = '#EEF2F7'; // Guardian bright titanium-silver casing
  } else if (rankIndex === 1) {
    ctx.fillStyle = '#FFFFFF'; // Scout glossy pearl-white casing
  } else {
    ctx.fillStyle = '#A06238'; // Cadet warm caramel-brown casing
  }
  ctx.fillRect(0, 0, 128, 128);

  // Evolution metallic trim border around visor frame
  if (rankIndex >= 3) {
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 7;
    ctx.strokeRect(4, 4, 120, 120);
  } else if (rankIndex === 2) {
    ctx.strokeStyle = '#00E5FF';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 120, 120);
  } else if (rankIndex === 1) {
    ctx.strokeStyle = '#00D8FF';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 120, 120);
  } else {
    ctx.strokeStyle = '#FFFDF9';
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, 120, 120);
  }

  // Sleek visor glass backing (rich deep cyan-slate or warm amber-navy for crisp emissive contrast)
  ctx.fillStyle = rankIndex >= 3 ? '#2B1800' : '#081828';
  ctx.beginPath();
  ctx.roundRect(10, 16, 108, 66, 16);
  ctx.fill();

  if (rankIndex === 0) {
    // Stage 1 — NOOB (Until Cadet): Bright glowing #00F0FF cyan ^ ^ LED eyes with outer bloom
    ctx.shadowColor = '#00F0FF';
    ctx.shadowBlur = 12;
    ctx.strokeStyle = '#00F0FF';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(26, 56);
    ctx.lineTo(41, 38);
    ctx.lineTo(56, 56);
    ctx.moveTo(72, 56);
    ctx.lineTo(87, 38);
    ctx.lineTo(102, 56);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#E0FFFF';
    ctx.lineWidth = 3.5;
    ctx.stroke();
  } else if (rankIndex === 1) {
    // Stage 2 — EXPLORER (Until Scout): Vivid glowing neon-cyan cyber cat LED visor eyes
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.34)';
    ctx.lineWidth = 2;
    for (let sy = 24; sy <= 74; sy += 8) {
      ctx.beginPath();
      ctx.moveTo(14, sy);
      ctx.lineTo(114, sy);
      ctx.stroke();
    }
    ctx.shadowColor = '#00F0FF';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#00F0FF';
    ctx.beginPath();
    ctx.ellipse(40, 49, 16, 12, -0.14, 0, Math.PI * 2);
    ctx.ellipse(88, 49, 16, 12, 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(42, 46, 7, 8, 0, 0, Math.PI * 2);
    ctx.ellipse(90, 46, 7, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (rankIndex === 2) {
    // Stage 3 — ADVENTURER (Until Guardian): Electric cyan glowing mecha knight visor eyes
    ctx.shadowColor = '#00F0FF';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#00E5FF';
    ctx.beginPath();
    ctx.moveTo(16, 35);
    ctx.lineTo(59, 43);
    ctx.lineTo(55, 60);
    ctx.lineTo(20, 56);
    ctx.closePath();
    ctx.moveTo(112, 35);
    ctx.lineTo(69, 43);
    ctx.lineTo(73, 60);
    ctx.lineTo(108, 56);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(23, 41);
    ctx.lineTo(52, 46);
    ctx.lineTo(50, 54);
    ctx.lineTo(25, 51);
    ctx.closePath();
    ctx.moveTo(105, 41);
    ctx.lineTo(76, 46);
    ctx.lineTo(78, 54);
    ctx.lineTo(103, 51);
    ctx.closePath();
    ctx.fill();
  } else {
    // Stage 4 — PRO (Until Sovereign): Blazing golden-sun crystal eyes with white starlight core
    const drawCrystalEye = (cx: number, cy: number) => {
      const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 26);
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(0.4, '#FFF59D');
      grad.addColorStop(0.75, '#FFD700');
      grad.addColorStop(1, 'rgba(255, 153, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, 26, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFD700';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 17);
      ctx.lineTo(cx + 16, cy);
      ctx.lineTo(cx, cy + 17);
      ctx.lineTo(cx - 16, cy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 10);
      ctx.lineTo(cx + 9, cy);
      ctx.lineTo(cx, cy + 10);
      ctx.lineTo(cx - 9, cy);
      ctx.closePath();
      ctx.fill();
    };
    drawCrystalEye(40, 49);
    drawCrystalEye(88, 49);
  }

  // Cute white muzzle & cat nose
  ctx.fillStyle = rankIndex >= 2 ? '#FFFFFF' : '#FFF8F0';
  ctx.beginPath();
  ctx.ellipse(64, 96, 36, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = rankIndex >= 3 ? '#F59E0B' : rankIndex === 2 ? '#0EA5E9' : '#F472B6';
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

// Reusable scratch vectors for zero-allocation per-frame 3D label updates
const _labelWorldPos = new THREE.Vector3();
const _labelParentScale = new THREE.Vector3();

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

    // Lock sprite height to a compact constant screen-height fraction regardless of camera zoom or parent scale!
    const camDist = Math.max(2.0, camera.position.distanceTo(_labelWorldPos));
    const visibleHeightAtDist = camDist * fovTanHalf2;
    const rawWorldH = visibleHeightAtDist * meta.screenSize;
    const minH = meta.kind === 'mission' ? 0.30 : 0.21;
    const maxH = meta.kind === 'landmark' ? 14.0 : meta.kind === 'mission' ? 0.92 : 0.62;
    const clampedH = Math.max(minH, Math.min(maxH, rawWorldH));
    if (sprite.parent) {
      sprite.parent.getWorldScale(_labelParentScale);
    } else {
      _labelParentScale.set(1, 1, 1);
    }
    const invX = 1 / Math.max(0.05, Math.abs(_labelParentScale.x));
    const invY = 1 / Math.max(0.05, Math.abs(_labelParentScale.y));
    sprite.scale.set(clampedH * meta.aspect * invX, clampedH * invY, 1);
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
