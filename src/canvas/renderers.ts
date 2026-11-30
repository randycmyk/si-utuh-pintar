import {
  BRIDGE,
  CHEST,
  EquippedLoadout,
  NPCEntity,
  Particle,
  RIVER,
  SHOP_BUILDING,
  TREES,
  UNTIL_META,
  WORLD_H,
  WORLD_W,
} from '../types/game';

export function drawKenzo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  walkPhase: number,
  facingX: number,
  loadout: EquippedLoadout,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const bob = Math.abs(Math.sin(walkPhase)) * 3;
  const legSwing = Math.sin(walkPhase) * 6;
  const armSwing = -Math.sin(walkPhase) * 5;

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 22, 16, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // ACCESSORY: Explorer Backpack (behind torso)
  if (loadout.accessory === 'acc_pack') {
    ctx.fillStyle = '#B45309';
    ctx.beginPath();
    ctx.roundRect(-14, -12 - bob, 28, 19, 4);
    ctx.fill();
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(12, -8 - bob, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // OUTFIT: Hero Cape Suit (flowing red cape behind torso)
  if (loadout.outfit === 'cape') {
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.moveTo(-12, -10 - bob);
    ctx.lineTo(12, -10 - bob);
    ctx.lineTo(17 + Math.sin(walkPhase) * 2, 16 - bob);
    ctx.lineTo(-17 + Math.sin(walkPhase) * 2, 16 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#991B1B';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Legs
  ctx.fillStyle = loadout.outfit === 'outfit_cyber' ? '#475569' : '#1E293B';
  ctx.fillRect(-10, 6 - bob + legSwing * 0.4, 8, 13);
  ctx.fillRect(2, 6 - bob - legSwing * 0.4, 8, 13);

  // SHOES (Default vs Sprint / Turbo / Rocket Jet-Boots)
  const leftShoeY = 17 - bob + legSwing * 0.4;
  const rightShoeY = 17 - bob - legSwing * 0.4;
  if (loadout.shoes === 'shoes_rocket') {
    // Hyper Gold Jet-Boots with glowing jet flames
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-11.5, leftShoeY - 1, 9.5, 6);
    ctx.fillRect(2, rightShoeY - 1, 9.5, 6);
    ctx.fillStyle = '#92400E';
    ctx.fillRect(-11.5, leftShoeY + 3.5, 9.5, 2);
    ctx.fillRect(2, rightShoeY + 3.5, 9.5, 2);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(-9, leftShoeY + 5, 4, 3);
    ctx.fillRect(4.5, rightShoeY + 5, 4, 3);
  } else if (loadout.shoes === 'shoes_turbo') {
    // Turbo Sky Boots
    ctx.fillStyle = '#0EA5E9';
    ctx.fillRect(-11, leftShoeY - 1, 9, 6);
    ctx.fillRect(2, rightShoeY - 1, 9, 6);
    ctx.fillStyle = '#E0F2FE';
    ctx.fillRect(-11, leftShoeY + 3.5, 9, 2);
    ctx.fillRect(2, rightShoeY + 3.5, 9, 2);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(-12.5, leftShoeY, 2, 2.5);
    ctx.fillRect(10.5, rightShoeY, 2, 2.5);
  } else if (loadout.shoes === 'shoes_sprint') {
    // Crimson Sprint Shoes with crisp white sole
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-11, leftShoeY, 9.5, 5);
    ctx.fillRect(2, rightShoeY, 9.5, 5);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-11, leftShoeY + 3.5, 9.5, 1.8);
    ctx.fillRect(2, rightShoeY + 3.5, 9.5, 1.8);
  } else {
    // Default shoes
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-11, leftShoeY, 9, 5);
    ctx.fillRect(2, rightShoeY, 9, 5);
  }

  // Arms & Sleeves
  ctx.fillStyle = '#FFCC99';
  ctx.fillRect(-17, -9 - bob + armSwing * 0.4, 6, 15);
  ctx.fillRect(11, -9 - bob - armSwing * 0.4, 6, 15);
  const sleeveColor =
    loadout.outfit === 'outfit_scout'
      ? '#15803D'
      : loadout.outfit === 'outfit_cyber'
        ? '#CBD5E1'
        : '#1D4ED8';
  ctx.fillStyle = sleeveColor;
  ctx.fillRect(-17, -11 - bob + armSwing * 0.4, 6, 7);
  ctx.fillRect(11, -11 - bob - armSwing * 0.4, 6, 7);

  // ACCESSORY: Golden Hero Blade
  if (loadout.accessory === 'sword') {
    ctx.save();
    ctx.translate(15, 2 - bob - armSwing * 0.4);
    ctx.rotate(-0.45);
    ctx.fillStyle = '#78350F';
    ctx.fillRect(-2, 0, 4, 8);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(-6, -2, 12, 3);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-2.5, -22, 5, 20);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(-1, -20, 2, 17);
    ctx.restore();
  }

  // Torso / Outfit
  if (loadout.outfit === 'outfit_scout') {
    ctx.fillStyle = '#15803D';
    ctx.fillRect(-11, -12 - bob, 22, 20);
    ctx.strokeStyle = '#14532D';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-11, -12 - bob, 22, 20);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(-8, 1 - bob, 5, 4);
    ctx.fillRect(3, 1 - bob, 5, 4);
    ctx.fillStyle = '#FACC15';
    ctx.font = '900 11px "Fredoka", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('K', 0, -5 - bob);
  } else if (loadout.outfit === 'outfit_cyber') {
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(-11.5, -12 - bob, 23, 20);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-11.5, -12 - bob, 23, 20);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-11, -11.5 - bob, 22, 3);
    ctx.fillRect(-10, 4.5 - bob, 20, 2.5);
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.moveTo(0, -7 - bob);
    ctx.lineTo(4.5, -2.5 - bob);
    ctx.lineTo(0, 2 - bob);
    ctx.lineTo(-4.5, -2.5 - bob);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#2563EB';
    ctx.fillRect(-11, -12 - bob, 22, 20);
    ctx.strokeStyle = '#1E3A8A';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-11, -12 - bob, 22, 20);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 15px "Fredoka", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('K', 0, -1.5 - bob);
  }

  // Head
  ctx.fillStyle = '#FFCC99';
  ctx.fillRect(-11, -33 - bob, 22, 21);
  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(-11, -33 - bob, 22, 21);

  // Hair
  ctx.fillStyle = '#3E2723';
  ctx.fillRect(-12, -36 - bob, 24, 8);
  ctx.fillRect(-12, -32 - bob, 4, 8);
  ctx.fillRect(8, -32 - bob, 4, 8);
  ctx.fillRect(-5, -39 - bob, 10, 4);

  // Eyes or Cyber Visor
  const eyeShift = facingX > 0.2 ? 1.5 : facingX < -0.2 ? -1.5 : 0;
  if (loadout.accessory === 'visor') {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-10, -25 - bob, 20, 7);
    ctx.fillStyle = '#22D3EE';
    ctx.fillRect(-8, -23.5 - bob, 16, 4);
    ctx.fillStyle = '#ECFEFF';
    ctx.fillRect(-6 + eyeShift, -23 - bob, 5, 1.5);
  } else {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-6 + eyeShift, -24 - bob, 3.5, 4.5);
    ctx.fillRect(2.5 + eyeShift, -24 - bob, 3.5, 4.5);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-5.2 + eyeShift, -23.5 - bob, 1.5, 1.5);
    ctx.fillRect(3.3 + eyeShift, -23.5 - bob, 1.5, 1.5);
  }

  // Smile
  ctx.strokeStyle = '#7C2D12';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(eyeShift * 0.5, -17.5 - bob, 4, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // HATS (Red Explorer Cap / Emerald Ranger Hat / Royal Gold Crown)
  if (loadout.hat === 'cap') {
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-13, -39 - bob, 26, 7);
    ctx.fillStyle = '#B91C1C';
    ctx.fillRect(-13, -33 - bob, 30, 3.5);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-3, -37.5 - bob, 6, 3.5);
  } else if (loadout.hat === 'hat_ranger') {
    ctx.fillStyle = '#10B981';
    ctx.fillRect(-11, -42 - bob, 22, 9);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(-11, -36 - bob, 22, 3);
    ctx.fillStyle = '#047857';
    ctx.fillRect(-17, -33.5 - bob, 34, 3.5);
  } else if (loadout.hat === 'hat_crown') {
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(-12, -33 - bob);
    ctx.lineTo(-11, -44 - bob);
    ctx.lineTo(-5, -38 - bob);
    ctx.lineTo(0, -46 - bob);
    ctx.lineTo(5, -38 - bob);
    ctx.lineTo(11, -44 - bob);
    ctx.lineTo(12, -33 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(0, -37.5 - bob, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawUntil(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  timeSec: number,
  rankIndex = 0,
  walkPhase = 0,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const isHoverOnly = rankIndex === 0;
  const isPro = rankIndex >= 3;
  const hover = isHoverOnly
    ? Math.sin(timeSec * 4.2) * 4.5
    : isPro
      ? Math.sin(timeSec * 3.5) * 3.2 - 3
      : -Math.abs(Math.sin(walkPhase)) * 2.5;
  const legSwing = Math.sin(walkPhase) * 4.5;

  // PRO (v4.0): Golden Aura + Orbiting Gold Sparks + Holographic Wings
  if (rankIndex === 3) {
    const auraGrad = ctx.createRadialGradient(0, -6 + hover, 6, 0, -6 + hover, 36);
    auraGrad.addColorStop(0, 'rgba(250, 204, 21, 0.42)');
    auraGrad.addColorStop(0.65, 'rgba(56, 189, 248, 0.22)');
    auraGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(0, -6 + hover, 36, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 4; i++) {
      const a = timeSec * 2.6 + (i * Math.PI) / 2;
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 26, -8 + hover + Math.sin(a) * 14, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    const wingFlap = Math.sin(timeSec * 6) * 3;
    const drawWing = (dir: number) => {
      ctx.save();
      ctx.scale(dir, 1);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(9, -6 + hover);
      ctx.lineTo(31, -22 + hover + wingFlap);
      ctx.lineTo(27, -7 + hover + wingFlap * 0.6);
      ctx.lineTo(34, -2 + hover + wingFlap * 0.5);
      ctx.lineTo(14, 6 + hover);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#BAE6FD';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(12, -3 + hover);
      ctx.lineTo(26, -15 + hover + wingFlap * 0.8);
      ctx.stroke();
      ctx.restore();
    };
    drawWing(1);
    drawWing(-1);
  }

  // Ground shadow
  ctx.fillStyle = rankIndex === 3 ? 'rgba(245, 158, 11, 0.3)' : 'rgba(0, 0, 0, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 21, rankIndex >= 2 ? 15 : 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // EXPLORER (v2.0): Mini Radar Backpack
  if (rankIndex === 1) {
    ctx.fillStyle = '#0284C7';
    ctx.beginPath();
    ctx.roundRect(7, -6 + hover, 9, 13, 3);
    ctx.fill();
    ctx.strokeStyle = '#0369A1';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(12, -6 + hover);
    ctx.lineTo(15, -17 + hover);
    ctx.stroke();
    ctx.fillStyle = Math.sin(timeSec * 8) > 0 ? '#4ADE80' : '#166534';
    ctx.beginPath();
    ctx.arc(15, -18 + hover, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // BUILDER (v3.0): Engineer Tool Pack
  if (rankIndex === 2) {
    ctx.fillStyle = '#64748B';
    ctx.beginPath();
    ctx.roundRect(8, -7 + hover, 10, 14, 3);
    ctx.fill();
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(10, -4 + hover, 6, 4);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(14, -7 + hover);
    ctx.lineTo(19, -18 + hover);
    ctx.stroke();
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(19, -19 + hover, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tail (Dark Brown with WHITE tip)
  const tailSway = Math.sin(timeSec * 5) * 2.5;
  ctx.strokeStyle = '#4E342E';
  ctx.lineWidth = rankIndex >= 2 ? 5 : 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(9, 4 + hover);
  ctx.quadraticCurveTo(22, 0 + hover, 20, -10 + hover + tailSway);
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(20, -10 + hover + tailSway, 3.4, 0, Math.PI * 2);
  ctx.fill();

  // Legs or hover thruster
  if (rankIndex === 0) {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.58)';
    ctx.beginPath();
    ctx.moveTo(-6, 9 + hover);
    ctx.lineTo(6, 9 + hover);
    ctx.lineTo(0, 18 + hover + Math.sin(timeSec * 20) * 2);
    ctx.closePath();
    ctx.fill();
  } else if (rankIndex === 1) {
    ctx.fillStyle = '#4E342E';
    ctx.fillRect(-8, 8 + hover + legSwing * 0.45, 5.5, 10);
    ctx.fillRect(2.5, 8 + hover - legSwing * 0.45, 5.5, 10);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-8.5, 16 + hover + legSwing * 0.45, 6.5, 3.5);
    ctx.fillRect(2, 16 + hover - legSwing * 0.45, 6.5, 3.5);
  } else if (rankIndex === 2) {
    ctx.fillStyle = '#4E342E';
    ctx.fillRect(-9, 8 + hover + legSwing * 0.4, 6.5, 10);
    ctx.fillRect(2.5, 8 + hover - legSwing * 0.4, 6.5, 10);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(-10, 14 + hover + legSwing * 0.4, 8, 5.5);
    ctx.fillRect(2, 14 + hover - legSwing * 0.4, 8, 5.5);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(-9, 15 + hover + legSwing * 0.4, 6, 1.8);
    ctx.fillRect(3, 15 + hover - legSwing * 0.4, 6, 1.8);
  } else {
    ctx.fillStyle = '#4E342E';
    ctx.fillRect(-9, 8 + hover, 6.5, 9);
    ctx.fillRect(2.5, 8 + hover, 6.5, 9);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(-10, 13 + hover, 8, 5);
    ctx.fillRect(2, 13 + hover, 8, 5);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-9, 14 + hover, 6, 2);
    ctx.fillRect(3, 14 + hover, 6, 2);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.7)';
    ctx.fillRect(-8, 18 + hover, 4, 3 + Math.sin(timeSec * 18));
    ctx.fillRect(4, 18 + hover, 4, 3 + Math.sin(timeSec * 18));
  }

  // Body (Dark Brown dominant)
  const bodyW = rankIndex >= 2 ? 24 : 20;
  const bodyH = rankIndex >= 1 ? 15 : 14;
  ctx.fillStyle = '#4E342E';
  ctx.beginPath();
  ctx.roundRect(-bodyW / 2, -4 + hover, bodyW, bodyH, 6);
  ctx.fill();
  ctx.strokeStyle = '#3E2723';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // White chest patch
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(0, 3.5 + hover, 6.2, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Evolution body gear
  if (rankIndex === 1) {
    ctx.fillStyle = '#0EA5E9';
    ctx.beginPath();
    ctx.roundRect(-11, -5 + hover, 22, 4.5, 2.5);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-10, -2 + hover);
    ctx.lineTo(-17, 4 + hover + Math.sin(timeSec * 7) * 1.5);
    ctx.lineTo(-12, 6 + hover + Math.sin(timeSec * 7) * 1.5);
    ctx.lineTo(-6, -1 + hover);
    ctx.closePath();
    ctx.fill();
  } else if (rankIndex === 2) {
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.roundRect(-15, -5 + hover, 6, 8, 2);
    ctx.roundRect(9, -5 + hover, 6, 8, 2);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(0, 2 + hover, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (rankIndex === 3) {
    ctx.fillStyle = '#E2E8F0';
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-16, -6 + hover, 7, 9, 3);
    ctx.roundRect(9, -6 + hover, 7, 9, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(0, 2.5 + hover, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Cat ears (Dark Brown base + WHITE ear tips)
  ctx.fillStyle = '#4E342E';
  ctx.beginPath();
  ctx.moveTo(-12, -20 + hover);
  ctx.lineTo(-14.5, -32 + hover);
  ctx.lineTo(-4, -23 + hover);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(-13.8, -28.5 + hover);
  ctx.lineTo(-14.5, -32 + hover);
  ctx.lineTo(-10.5, -29 + hover);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#4E342E';
  ctx.beginPath();
  ctx.moveTo(12, -20 + hover);
  ctx.lineTo(14.5, -32 + hover);
  ctx.lineTo(4, -23 + hover);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(13.8, -28.5 + hover);
  ctx.lineTo(14.5, -32 + hover);
  ctx.lineTo(10.5, -29 + hover);
  ctx.closePath();
  ctx.fill();

  // Head
  ctx.fillStyle = '#4E342E';
  ctx.beginPath();
  ctx.roundRect(-13, -24 + hover, 26, 21, 7);
  ctx.fill();
  ctx.strokeStyle = rankIndex === 3 ? '#FACC15' : '#3E2723';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  if (rankIndex === 3) {
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(0, -28 + hover);
    ctx.lineTo(-4.5, -22 + hover);
    ctx.lineTo(4.5, -22 + hover);
    ctx.closePath();
    ctx.fill();
  }

  // Face screen / visor
  if (rankIndex <= 1) {
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(-10, -21 + hover, 20, 11, 4);
    ctx.fill();

    ctx.strokeStyle = rankIndex === 1 ? '#4ADE80' : '#38BDF8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-7, -15 + hover);
    ctx.lineTo(-4.5, -17.5 + hover);
    ctx.lineTo(-2, -15 + hover);
    ctx.moveTo(2, -15 + hover);
    ctx.lineTo(4.5, -17.5 + hover);
    ctx.lineTo(7, -15 + hover);
    ctx.stroke();
  } else if (rankIndex === 2) {
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(-11, -21 + hover, 22, 11, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(34, 211, 238, 0.55)';
    ctx.beginPath();
    ctx.roundRect(-13.5, -20.5 + hover, 27, 8.5, 3.5);
    ctx.fill();
    ctx.strokeStyle = '#67E8F9';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#ECFEFF';
    ctx.fillRect(-10, -17.5 + hover, 8, 2);
    ctx.fillRect(3, -17.5 + hover, 6, 2);
  } else {
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(-11, -21 + hover, 22, 11, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.beginPath();
    ctx.roundRect(-12.5, -20 + hover, 25, 8, 3);
    ctx.fill();
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(-8, -17.5 + hover, 5, 3);
    ctx.fillRect(3, -17.5 + hover, 5, 3);
  }

  // White muzzle
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(0, -8.5 + hover, 7.5, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F472B6';
  ctx.beginPath();
  ctx.arc(0, -9.5 + hover, 1.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawNPC(ctx: CanvasRenderingContext2D, npc: NPCEntity, timeSec: number): void {
  ctx.save();
  ctx.translate(npc.x, npc.y);

  const bob = npc.isMoving
    ? Math.abs(Math.sin(npc.walkPhase)) * 2.5
    : Math.sin(timeSec * 2.2) * 1;

  ctx.fillStyle = 'rgba(0,0,0,0.26)';
  ctx.beginPath();
  ctx.ellipse(0, 20, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#334155';
  ctx.fillRect(-9, 6 - bob, 7, 13);
  ctx.fillRect(2, 6 - bob, 7, 13);

  ctx.fillStyle = npc.shirtColor;
  ctx.fillRect(-11, -12 - bob, 22, 19);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(-11, -12 - bob, 22, 19);

  ctx.fillStyle = npc.skinColor;
  ctx.fillRect(-16, -9 - bob, 5, 14);
  ctx.fillRect(11, -9 - bob, 5, 14);

  ctx.fillStyle = npc.skinColor;
  ctx.fillRect(-10, -32 - bob, 20, 20);

  ctx.fillStyle = npc.hatColor;
  ctx.fillRect(-11, -35 - bob, 22, 7);
  if (npc.isMissionNPC) {
    ctx.fillStyle = '#1E3A8A';
    ctx.fillRect(-11, -30 - bob, 25, 3);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-3, -34 - bob, 6, 3.5);
  }

  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-5, -24 - bob, 3, 4);
  ctx.fillRect(2, -24 - bob, 3, 4);

  ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  const textW = ctx.measureText(npc.name).width + 12;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
  ctx.beginPath();
  ctx.roundRect(-textW / 2, -52 - bob, textW, 16, 6);
  ctx.fill();
  ctx.fillStyle = npc.isMissionNPC ? '#FDE047' : '#E2E8F0';
  ctx.fillText(npc.name, 0, -41 - bob);

  if (npc.isMissionNPC) {
    const bounce = Math.sin(timeSec * 5) * 4;
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(0, -68 + bounce, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 15px "Fredoka", Arial, sans-serif';
    ctx.fillText('!', 0, -63 + bounce);
  }

  ctx.restore();
}

export interface WorldRenderParams {
  ctx: CanvasRenderingContext2D;
  viewW: number;
  viewH: number;
  timeSec: number;
  dialogOpen: boolean;
  player: { x: number; y: number; walkPhase: number; facingX: number };
  untilBot: { x: number; y: number; walkPhase: number };
  missionNPC: NPCEntity;
  roamingBots: NPCEntity[];
  particles: Particle[];
  rankIndex: number;
  equippedLoadout: EquippedLoadout;
  bridgeRepaired: boolean;
  chestOpened: boolean;
}

export function renderWorldScene(params: WorldRenderParams): void {
  const {
    ctx,
    viewW,
    viewH,
    timeSec,
    dialogOpen,
    player,
    untilBot,
    missionNPC,
    roamingBots,
    particles,
    rankIndex,
    equippedLoadout,
    bridgeRepaired,
    chestOpened,
  } = params;

  const dialogOffsetY = dialogOpen ? viewH * 0.22 : 0;
  let camX = player.x - viewW / 2;
  let camY = player.y - viewH / 2 + dialogOffsetY;
  camX = Math.max(0, Math.min(Math.max(0, WORLD_W - viewW), camX));
  camY = Math.max(0, Math.min(Math.max(0, WORLD_H - viewH), camY));

  ctx.clearRect(0, 0, viewW, viewH);

  // Fill surrounding ocean water when viewport exceeds WORLD_W / WORLD_H
  ctx.fillStyle = '#0284C7';
  ctx.fillRect(0, 0, viewW, viewH);

  const offsetX = viewW > WORLD_W ? (viewW - WORLD_W) / 2 : -camX;
  const offsetY = viewH > WORLD_H ? (viewH - WORLD_H) / 2 : -camY;

  ctx.save();
  ctx.translate(offsetX, offsetY);

  // Island base grass
  ctx.fillStyle = '#4ADE80';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // Blocky grass studs
  const tileSize = 64;
  const startCol = Math.max(0, Math.floor(camX / tileSize));
  const endCol = Math.min(Math.ceil(WORLD_W / tileSize) - 1, Math.ceil((camX + viewW) / tileSize));
  const startRow = Math.max(0, Math.floor(camY / tileSize));
  const endRow = Math.min(Math.ceil(WORLD_H / tileSize) - 1, Math.ceil((camY + viewH) / tileSize));

  for (let r = startRow; r <= endRow; r++) {
    for (let c = startCol; c <= endCol; c++) {
      const tx = c * tileSize;
      const ty = r * tileSize;
      if ((r + c) % 2 === 0) {
        ctx.fillStyle = '#22C55E';
        ctx.fillRect(tx, ty, tileSize, tileSize);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.arc(tx + 16, ty + 16, 4, 0, Math.PI * 2);
      ctx.arc(tx + 48, ty + 16, 4, 0, Math.PI * 2);
      ctx.arc(tx + 16, ty + 48, 4, 0, Math.PI * 2);
      ctx.arc(tx + 48, ty + 48, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Stone roads & Spawn Pad
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(190, 520, 740, 70);
  ctx.fillRect(310, 415, 70, 140);
  ctx.fillRect(1050, 520, 260, 70);
  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.roundRect(355, 505, 130, 110, 14);
  ctx.fill();
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#475569';
  ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SPAWN PAD', 420, 565);

  // River with animated waves
  ctx.fillStyle = '#0EA5E9';
  ctx.fillRect(RIVER.x, 0, RIVER.w, WORLD_H);
  ctx.fillStyle = '#38BDF8';
  for (let ry = 0; ry < WORLD_H; ry += 48) {
    const waveShift = Math.sin(timeSec * 2.5 + ry * 0.05) * 10;
    ctx.fillRect(RIVER.x + 22 + waveShift, ry, 28, 8);
    ctx.fillRect(RIVER.x + 68 - waveShift, ry + 22, 24, 7);
  }
  ctx.fillStyle = '#B45309';
  ctx.fillRect(RIVER.x - 8, 0, 8, WORLD_H);
  ctx.fillRect(RIVER.x + RIVER.w, 0, 8, WORLD_H);

  // Signal Bridge (Broken vs Repaired)
  if (!bridgeRepaired) {
    ctx.fillStyle = '#92400E';
    ctx.fillRect(BRIDGE.x, BRIDGE.y + 8, 42, BRIDGE.h - 16);
    ctx.fillRect(BRIDGE.x + BRIDGE.w - 42, BRIDGE.y + 8, 42, BRIDGE.h - 16);
    ctx.save();
    ctx.translate(BRIDGE.x + 66, BRIDGE.y + 42);
    ctx.rotate(0.24);
    ctx.fillStyle = '#78350F';
    ctx.fillRect(0, 0, 32, 16);
    ctx.restore();

    const blink = Math.sin(timeSec * 6) > 0;
    ctx.fillStyle = '#334155';
    ctx.fillRect(BRIDGE.x - 4, BRIDGE.y - 12, 12, 26);
    ctx.fillStyle = blink ? '#EF4444' : '#7F1D1D';
    ctx.beginPath();
    ctx.arc(BRIDGE.x + 2, BRIDGE.y - 14, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(239, 68, 68, 0.95)';
    ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BROKEN BRIDGE', BRIDGE.x + BRIDGE.w / 2, BRIDGE.y - 4);
  } else {
    ctx.fillStyle = '#B45309';
    ctx.fillRect(BRIDGE.x, BRIDGE.y + 6, BRIDGE.w, BRIDGE.h - 12);
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 3;
    ctx.strokeRect(BRIDGE.x, BRIDGE.y + 6, BRIDGE.w, BRIDGE.h - 12);
    for (let px = BRIDGE.x + 15; px < BRIDGE.x + BRIDGE.w; px += 20) {
      ctx.beginPath();
      ctx.moveTo(px, BRIDGE.y + 6);
      ctx.lineTo(px, BRIDGE.y + BRIDGE.h - 6);
      ctx.stroke();
    }
    ctx.fillStyle = '#10B981';
    ctx.beginPath();
    ctx.arc(BRIDGE.x + 4, BRIDGE.y - 10, 8, 0, Math.PI * 2);
    ctx.arc(BRIDGE.x + BRIDGE.w - 4, BRIDGE.y - 10, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#A7F3D0';
    ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SIGNAL ONLINE', BRIDGE.x + BRIDGE.w / 2, BRIDGE.y - 6);
  }

  // LexBux Shop building
  const sb = SHOP_BUILDING;
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(sb.x + 8, sb.y + 12, sb.w, sb.h);
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(sb.x, sb.y + 30, sb.w, sb.h - 30);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  ctx.strokeRect(sb.x, sb.y + 30, sb.w, sb.h - 30);
  ctx.fillStyle = '#2563EB';
  ctx.fillRect(sb.x - 8, sb.y, sb.w + 16, 38);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(sb.x - 8, sb.y + 30, sb.w + 16, 10);
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(sb.x + 22, sb.y + 6, sb.w - 44, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#FDE047';
  ctx.font = '800 12px "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LEXBUX SHOP', sb.x + sb.w / 2, sb.y + 21);
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(sb.x + 18, sb.y + 56, 36, 32);
  ctx.fillRect(sb.x + sb.w - 54, sb.y + 56, 36, 32);
  ctx.fillStyle = '#92400E';
  ctx.fillRect(sb.doorX - 18, sb.y + sb.h - 46, 36, 46);

  // Explorer Treasure Chest
  ctx.save();
  ctx.translate(CHEST.x, CHEST.y);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 18, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = chestOpened ? '#78350F' : '#B45309';
  ctx.fillRect(-16, -8, 32, 20);
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-16, -8, 32, 20);
  if (!chestOpened) {
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-4, -1, 8, 7);
  }
  ctx.restore();

  // Y-sorted render list
  const drawList: Array<{ y: number; draw: () => void }> = [];

  TREES.forEach((tr) => {
    drawList.push({
      y: tr.y,
      draw: () => {
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.beginPath();
        ctx.ellipse(tr.x, tr.y + 10, 22, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#78350F';
        ctx.fillRect(tr.x - 8, tr.y - 16, 16, 26);
        ctx.fillStyle = '#15803D';
        ctx.fillRect(tr.x - 24, tr.y - 54, 48, 40);
        ctx.fillStyle = '#16A34A';
        ctx.fillRect(tr.x - 20, tr.y - 60, 40, 30);
      },
    });
  });

  roamingBots.forEach((bot) => {
    drawList.push({ y: bot.y, draw: () => drawNPC(ctx, bot, timeSec) });
  });

  drawList.push({ y: missionNPC.y, draw: () => drawNPC(ctx, missionNPC, timeSec) });

  drawList.push({
    y: untilBot.y,
    draw: () => {
      drawUntil(ctx, untilBot.x, untilBot.y, 1.05, timeSec, rankIndex, untilBot.walkPhase);
      const uVer = UNTIL_META[Math.min(rankIndex, 3)].ver;
      ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.beginPath();
      ctx.roundRect(untilBot.x - 30, untilBot.y - 50, 60, 15, 5);
      ctx.fill();
      ctx.fillStyle = rankIndex === 3 ? '#FDE047' : '#BAE6FD';
      ctx.fillText(uVer, untilBot.x, untilBot.y - 40);
    },
  });

  drawList.push({
    y: player.y,
    draw: () => {
      drawKenzo(ctx, player.x, player.y, 1.05, player.walkPhase, player.facingX, equippedLoadout);
      ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.beginPath();
      ctx.roundRect(player.x - 26, player.y - 58, 52, 16, 6);
      ctx.fill();
      ctx.fillStyle = '#38BDF8';
      ctx.fillText('Kenzo', player.x, player.y - 47);
    },
  });

  drawList.sort((a, b) => a.y - b.y);
  drawList.forEach((obj) => obj.draw());

  // Waypoint arrow to Officer Bob
  const distToMission = Math.hypot(missionNPC.x - player.x, missionNPC.y - player.y);
  if (distToMission > 95 && !dialogOpen) {
    const ang = Math.atan2(missionNPC.y - player.y, missionNPC.x - player.x);
    const ax = player.x + Math.cos(ang) * 52;
    const ay = player.y + Math.sin(ang) * 52;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(ang);
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-7, -8);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-7, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Particles
  particles.forEach((p) => {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillRect(p.x, p.y, p.size, p.size);
  });
  ctx.globalAlpha = 1;

  ctx.restore();
}

export function renderMinimapScene(
  mCtx: CanvasRenderingContext2D,
  player: { x: number; y: number },
  missionNPC: NPCEntity,
  roamingBots: NPCEntity[],
  bridgeRepaired: boolean,
): void {
  const mw = 96;
  const mh = 96;
  const sx = mw / WORLD_W;
  const sy = mh / WORLD_H;

  mCtx.clearRect(0, 0, mw, mh);
  mCtx.fillStyle = '#15803D';
  mCtx.fillRect(0, 0, mw, mh);

  mCtx.fillStyle = '#0EA5E9';
  mCtx.fillRect(RIVER.x * sx, 0, RIVER.w * sx, mh);

  mCtx.fillStyle = bridgeRepaired ? '#22C55E' : '#EF4444';
  mCtx.fillRect(BRIDGE.x * sx, BRIDGE.y * sy, BRIDGE.w * sx, BRIDGE.h * sy);

  mCtx.fillStyle = '#F59E0B';
  mCtx.fillRect(SHOP_BUILDING.x * sx, SHOP_BUILDING.y * sy, SHOP_BUILDING.w * sx, SHOP_BUILDING.h * sy);

  mCtx.fillStyle = '#CBD5E1';
  roamingBots.forEach((b) => {
    mCtx.beginPath();
    mCtx.arc(b.x * sx, b.y * sy, 2, 0, Math.PI * 2);
    mCtx.fill();
  });

  mCtx.fillStyle = '#FACC15';
  mCtx.beginPath();
  mCtx.arc(missionNPC.x * sx, missionNPC.y * sy, 3.8, 0, Math.PI * 2);
  mCtx.fill();

  mCtx.fillStyle = '#38BDF8';
  mCtx.strokeStyle = '#FFFFFF';
  mCtx.lineWidth = 1.5;
  mCtx.beginPath();
  mCtx.arc(player.x * sx, player.y * sy, 4, 0, Math.PI * 2);
  mCtx.fill();
  mCtx.stroke();
}
