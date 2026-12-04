import {
  BuildingDef,
  CARRY_ITEMS,
  EAST_PIER,
  INTERIOR_H,
  INTERIOR_ROOMS,
  INTERIOR_W,
  InteriorFurniture,
  WEST_PIER,
  WORLD_ITEM_SPAWNS,
} from '../data/world';
import {
  AnimalEntity,
  CarryItemId,
  FacingDirection,
  VehicleId,
  ZoneId,
} from '../types/game';

/* ==================== CARRYABLE ITEM SPRITES ==================== */
export function drawCarryItemIcon(
  ctx: CanvasRenderingContext2D,
  itemId: CarryItemId,
  x: number,
  y: number,
  scale = 1,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (itemId === 'apple') {
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(0, 1, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#991B1B';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Highlight
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(-2.2, -1.2, 1.8, 0, Math.PI * 2);
    ctx.fill();
    // Stem & leaf
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -4.8);
    ctx.lineTo(1, -8);
    ctx.stroke();
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.ellipse(3.5, -6.5, 3, 1.6, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (itemId === 'golden_key') {
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(-4, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(-4, 0, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(0, -1.5, 9, 3);
    ctx.fillRect(4, 1.5, 2, 3);
    ctx.fillRect(7, 1.5, 2, 3.5);
  } else if (itemId === 'wrench') {
    ctx.save();
    ctx.rotate(-0.55);
    ctx.fillStyle = '#CBD5E1';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-2, -6, 4, 13, 1.5);
    ctx.fill();
    ctx.stroke();
    // Wrench C-head
    ctx.beginPath();
    ctx.arc(0, -6.5, 4.5, 0.35 * Math.PI, 2.15 * Math.PI);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.fillRect(-1.6, -10.5, 3.2, 4.2);
    ctx.restore();
  } else if (itemId === 'blue_book') {
    ctx.fillStyle = '#2563EB';
    ctx.strokeStyle = '#1E3A8A';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-6, -6.5, 12, 13, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(4.5, -5.5, 2, 11);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-3.5, -3.5, 6.5, 2.5);
    ctx.fillStyle = '#93C5FD';
    ctx.fillRect(-3.5, 1, 5.5, 1.8);
  } else if (itemId === 'watering_can') {
    ctx.fillStyle = '#10B981';
    ctx.strokeStyle = '#065F46';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-5, -3, 10, 9, 2);
    ctx.fill();
    ctx.stroke();
    // Handle
    ctx.strokeStyle = '#047857';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(-5, 0, 3.8, 0.5 * Math.PI, 1.5 * Math.PI);
    ctx.stroke();
    // Spout
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(4.5, 2);
    ctx.lineTo(10, -4);
    ctx.stroke();
    ctx.fillStyle = '#34D399';
    ctx.beginPath();
    ctx.arc(10.5, -4.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // medicine
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-5, -4, 10, 10.5, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EC4899';
    ctx.fillRect(-3.5, -7, 7, 3.2);
    // Red cross
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-1.2, -1.5, 2.4, 6);
    ctx.fillRect(-3, 0.3, 6, 2.4);
  }

  ctx.restore();
}

export function drawWorldPickupItem(
  ctx: CanvasRenderingContext2D,
  itemId: CarryItemId,
  x: number,
  y: number,
  timeSec: number,
): void {
  const meta = CARRY_ITEMS[itemId];
  const floatY = Math.sin(timeSec * 4.2 + x * 0.03) * 3;

  ctx.save();
  // Ground glow
  ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
  ctx.beginPath();
  ctx.ellipse(x, y + 9, 13, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  drawCarryItemIcon(ctx, itemId, x, y + floatY, 1.15);

  // Label pill
  ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  const label = meta.nameEn;
  const w = ctx.measureText(label).width + 10;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 24 + floatY, w, 14, 5);
  ctx.fill();
  ctx.fillStyle = '#FEF08A';
  ctx.fillText(label, x, y - 14 + floatY);
  ctx.restore();
}

/* ==================== VEHICLES (PARKED & RIDING 4-WAY) ==================== */
export function drawVehicleBackLayer(
  ctx: CanvasRenderingContext2D,
  vehicleId: VehicleId,
  facing: FacingDirection,
  walkPhase: number,
  timeSec: number,
): void {
  ctx.save();
  if (vehicleId === 'boat') {
    const bob = Math.sin(timeSec * 4) * 1.8;
    // Water ripples
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (facing === 'left' || facing === 'right') {
      ctx.ellipse(0, 17 + bob, 28, 9, 0, 0, Math.PI * 2);
    } else {
      ctx.ellipse(0, 15 + bob, 19, 13, 0, 0, Math.PI * 2);
    }
    ctx.stroke();

    // Boat hull back
    ctx.fillStyle = '#92400E';
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 1.8;
    if (facing === 'left' || facing === 'right') {
      ctx.beginPath();
      ctx.moveTo(-24, 4 + bob);
      ctx.lineTo(24, 4 + bob);
      ctx.lineTo(18, 18 + bob);
      ctx.lineTo(-18, 18 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#B45309';
      ctx.fillRect(-16, 6 + bob, 32, 4);
    } else {
      ctx.beginPath();
      ctx.ellipse(0, 10 + bob, 16, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#78350F';
      ctx.beginPath();
      ctx.ellipse(0, 10 + bob, 11, 15, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (vehicleId === 'bicycle') {
    const wheelSpin = walkPhase * 1.4;
    if (facing === 'left' || facing === 'right') {
      const dir = facing === 'right' ? 1 : -1;
      ctx.scale(dir, 1);
      // Wheels
      const drawWheel = (wx: number) => {
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(wx, 15, 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(wx - Math.cos(wheelSpin) * 7, 15 - Math.sin(wheelSpin) * 7);
        ctx.lineTo(wx + Math.cos(wheelSpin) * 7, 15 + Math.sin(wheelSpin) * 7);
        ctx.stroke();
      };
      drawWheel(-14);
      drawWheel(14);
      // Red frame
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-14, 15);
      ctx.lineTo(-2, 4);
      ctx.lineTo(10, 4);
      ctx.lineTo(14, 15);
      ctx.moveTo(-2, 4);
      ctx.lineTo(2, 15);
      ctx.lineTo(-14, 15);
      ctx.stroke();
      // Handlebars
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(10, 4);
      ctx.lineTo(11, -4);
      ctx.lineTo(7, -5);
      ctx.stroke();
    } else {
      // Front/Back wheel & frame
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(-3.5, 8, 7, 16, 3);
      ctx.fill();
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(-3, 0, 6, 12);
    }
  } else if (vehicleId === 'scooter') {
    if (facing === 'left' || facing === 'right') {
      const dir = facing === 'right' ? 1 : -1;
      ctx.scale(dir, 1);
      // Small wheels
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(-11, 18, 5, 0, Math.PI * 2);
      ctx.arc(12, 18, 5, 0, Math.PI * 2);
      ctx.fill();
      // Deck
      ctx.fillStyle = '#06B6D4';
      ctx.strokeStyle = '#155E75';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-14, 13, 27, 4.5, 2);
      ctx.fill();
      ctx.stroke();
      // Stem & headlight
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(11, 14);
      ctx.lineTo(9, -6);
      ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(12, -3, 2.6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(-3.5, 12, 7, 11, 2.5);
      ctx.fill();
      ctx.fillStyle = '#06B6D4';
      ctx.beginPath();
      ctx.roundRect(-9, 13, 18, 5, 2.5);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawVehicleFrontLayer(
  ctx: CanvasRenderingContext2D,
  vehicleId: VehicleId,
  facing: FacingDirection,
  walkPhase: number,
  timeSec: number,
): void {
  ctx.save();
  if (vehicleId === 'boat') {
    const bob = Math.sin(timeSec * 4) * 1.8;
    const oarSwing = Math.sin(walkPhase * 1.2) * 0.45;
    if (facing === 'left' || facing === 'right') {
      // Front side rim of wooden boat
      ctx.fillStyle = '#B45309';
      ctx.strokeStyle = '#451A03';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-22, 8 + bob);
      ctx.lineTo(22, 8 + bob);
      ctx.lineTo(17, 17 + bob);
      ctx.lineTo(-17, 17 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Animated oar
      ctx.save();
      ctx.translate(0, 10 + bob);
      ctx.rotate(oarSwing);
      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(-4, 14);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.fillStyle = '#B45309';
      ctx.strokeStyle = '#451A03';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 10 + bob, 15, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.fill();
      ctx.stroke();
    }
  } else if (vehicleId === 'bicycle' && facing === 'down') {
    // Handlebars visible in front when facing down
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-12, -1);
    ctx.lineTo(12, -1);
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-14, -2.5, 4, 3);
    ctx.fillRect(10, -2.5, 4, 3);
  } else if (vehicleId === 'scooter' && facing === 'down') {
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 13);
    ctx.lineTo(0, -4);
    ctx.moveTo(-10, -4);
    ctx.lineTo(10, -4);
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(0, -1, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawParkedVehicle(
  ctx: CanvasRenderingContext2D,
  vehicleId: VehicleId,
  x: number,
  y: number,
  timeSec: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.1, 1.1);

  if (vehicleId !== 'boat') {
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 20, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawVehicleBackLayer(ctx, vehicleId, 'right', 0, timeSec);
  drawVehicleFrontLayer(ctx, vehicleId, 'right', 0, timeSec);

  // Label
  const name =
    vehicleId === 'bicycle' ? 'Bicycle' : vehicleId === 'boat' ? 'Wooden Boat' : 'Scooter';
  ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(name).width + 12;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.beginPath();
  ctx.roundRect(-w / 2, -26, w, 15, 5);
  ctx.fill();
  ctx.fillStyle = '#38BDF8';
  ctx.fillText(name, 0, -15.5);

  ctx.restore();
}

/* ==================== ROAMING ANIMALS (4-DIRECTIONAL) ==================== */
export function drawAnimal(
  ctx: CanvasRenderingContext2D,
  animal: AnimalEntity,
  timeSec: number,
): void {
  ctx.save();
  ctx.translate(animal.x, animal.y);

  const bob = animal.isMoving
    ? Math.abs(Math.sin(animal.walkPhase)) * 2.5
    : Math.sin(timeSec * 3 + animal.homeX) * 0.8;
  const legSwing = animal.isMoving ? Math.sin(animal.walkPhase) * 3.5 : 0;
  const isSide = animal.facing === 'left' || animal.facing === 'right';
  const dir = animal.facing === 'left' ? -1 : 1;

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, animal.id === 'horse' ? 18 : 11, animal.id === 'horse' ? 18 : 10, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  if (isSide) ctx.scale(dir, 1);

  if (animal.id === 'chicken') {
    // Legs
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-3, 5 - bob);
    ctx.lineTo(-3 + legSwing * 0.5, 11);
    ctx.moveTo(3, 5 - bob);
    ctx.lineTo(3 - legSwing * 0.5, 11);
    ctx.stroke();

    // Body
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0 - bob, isSide ? 9.5 : 8, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Head + Comb
    const hx = isSide ? 7 : 0;
    const hy = -7 - bob;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(hx, hy, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(hx, hy - 5.5, 2.3, 0, Math.PI * 2);
    ctx.arc(hx - 2, hy - 4.8, 1.8, 0, Math.PI * 2);
    ctx.fill();

    if (animal.facing !== 'up') {
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      if (isSide) {
        ctx.moveTo(hx + 4.5, hy - 1);
        ctx.lineTo(hx + 9, hy + 0.5);
        ctx.lineTo(hx + 4.5, hy + 2);
      } else {
        ctx.moveTo(-2, hy + 1);
        ctx.lineTo(2, hy + 1);
        ctx.lineTo(0, hy + 4.5);
      }
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#0F172A';
      if (isSide) {
        ctx.fillRect(hx + 1.5, hy - 2.2, 1.8, 2);
      } else {
        ctx.fillRect(-3, hy - 2, 1.8, 2);
        ctx.fillRect(1.2, hy - 2, 1.8, 2);
      }
    }
  } else if (animal.id === 'cat') {
    const tailSway = Math.sin(timeSec * 5) * 2.5;
    // Tail
    ctx.strokeStyle = '#EA580C';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(isSide ? -9 : 5, 2 - bob);
    ctx.quadraticCurveTo(isSide ? -16 : 12, -3 - bob, isSide ? -14 : 10, -9 - bob + tailSway);
    ctx.stroke();

    // Legs
    ctx.fillStyle = '#FB923C';
    ctx.fillRect(-6, 4 - bob + legSwing * 0.4, 3.5, 7);
    ctx.fillRect(2.5, 4 - bob - legSwing * 0.4, 3.5, 7);

    // Body
    ctx.fillStyle = '#FB923C';
    ctx.strokeStyle = '#C2410C';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(isSide ? -9 : -7, -4 - bob, isSide ? 18 : 14, 10, 4);
    ctx.fill();
    ctx.stroke();

    // Head + ears
    const hx = isSide ? 7 : 0;
    const hy = -9 - bob;
    ctx.fillStyle = '#FB923C';
    ctx.beginPath();
    ctx.moveTo(hx - 5, hy - 2);
    ctx.lineTo(hx - 6, hy - 9);
    ctx.lineTo(hx - 1, hy - 5);
    ctx.moveTo(hx + 5, hy - 2);
    ctx.lineTo(hx + 6, hy - 9);
    ctx.lineTo(hx + 1, hy - 5);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hx, hy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (animal.facing !== 'up') {
      ctx.fillStyle = '#0F172A';
      if (isSide) {
        ctx.fillRect(hx + 2, hy - 2, 1.8, 2.2);
      } else {
        ctx.fillRect(-3.2, hy - 2, 1.8, 2.2);
        ctx.fillRect(1.5, hy - 2, 1.8, 2.2);
      }
      ctx.fillStyle = '#F472B6';
      ctx.beginPath();
      ctx.arc(isSide ? hx + 5 : 0, hy + 1, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (animal.id === 'duck') {
    // Feet
    ctx.fillStyle = '#F97316';
    ctx.fillRect(-4, 6 - bob + legSwing * 0.3, 3.5, 5);
    ctx.fillRect(1, 6 - bob - legSwing * 0.3, 3.5, 5);

    // Body
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#CA8A04';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 1 - bob, isSide ? 10 : 8, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Head
    const hx = isSide ? 7 : 0;
    const hy = -7 - bob;
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(hx, hy, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (animal.facing !== 'up') {
      ctx.fillStyle = '#F97316';
      if (isSide) {
        ctx.beginPath();
        ctx.roundRect(hx + 3.5, hy - 1, 6.5, 3.6, 1.5);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.roundRect(-3.5, hy + 0.5, 7, 3.5, 1.5);
        ctx.fill();
      }
      ctx.fillStyle = '#0F172A';
      if (isSide) {
        ctx.fillRect(hx + 1.5, hy - 2.5, 1.8, 2);
      } else {
        ctx.fillRect(-2.8, hy - 2.5, 1.8, 2);
        ctx.fillRect(1.2, hy - 2.5, 1.8, 2);
      }
    }
  } else {
    // HORSE (larger, majestic chestnut horse)
    // Tail
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(isSide ? -16 : 0, -2 - bob);
    ctx.quadraticCurveTo(isSide ? -23 : 4, 4 - bob, isSide ? -21 : 3, 12 - bob + Math.sin(timeSec * 4) * 2);
    ctx.stroke();

    // Legs
    ctx.fillStyle = '#78350F';
    if (isSide) {
      ctx.fillRect(-13 + legSwing * 0.6, 3 - bob, 4.5, 14);
      ctx.fillRect(-7 - legSwing * 0.6, 3 - bob, 4.5, 14);
      ctx.fillRect(6 - legSwing * 0.6, 3 - bob, 4.5, 14);
      ctx.fillRect(11 + legSwing * 0.6, 3 - bob, 4.5, 14);
    } else {
      ctx.fillRect(-9, 3 - bob + legSwing * 0.4, 5, 14);
      ctx.fillRect(4, 3 - bob - legSwing * 0.4, 5, 14);
    }

    // Body
    ctx.fillStyle = '#92400E';
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(isSide ? -16 : -11, -10 - bob, isSide ? 32 : 22, 16, 6);
    ctx.fill();
    ctx.stroke();

    // Saddle blanket
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(isSide ? -6 : -7, -10 - bob, isSide ? 12 : 14, 7);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(isSide ? -6 : -7, -4 - bob, isSide ? 12 : 14, 2);

    // Neck & Head
    const hx = isSide ? 14 : 0;
    const hy = -20 - bob;
    ctx.fillStyle = '#92400E';
    ctx.beginPath();
    ctx.roundRect(isSide ? 8 : -6, -21 - bob, isSide ? 10 : 12, 16, 4);
    ctx.fill();
    // Mane
    ctx.fillStyle = '#451A03';
    ctx.fillRect(isSide ? 6 : -3, -24 - bob, isSide ? 4 : 6, 14);
    // Head snout
    ctx.fillStyle = '#92400E';
    ctx.beginPath();
    ctx.roundRect(isSide ? hx - 2 : -7, hy - 4, isSide ? 14 : 14, 10, 4);
    ctx.fill();
    ctx.stroke();
    // Ears
    ctx.fillStyle = '#78350F';
    ctx.fillRect(hx - 2, hy - 9, 3.5, 6);
    ctx.fillRect(hx + 2, hy - 9, 3.5, 6);

    if (animal.facing !== 'up') {
      ctx.fillStyle = '#0F172A';
      if (isSide) {
        ctx.fillRect(hx + 4, hy - 1.5, 2.2, 2.6);
      } else {
        ctx.fillRect(-4.5, hy - 1, 2.2, 2.6);
        ctx.fillRect(2.3, hy - 1, 2.2, 2.6);
      }
      ctx.fillStyle = '#FDE68A';
      ctx.fillRect(isSide ? hx + 9 : -2.5, hy + 2, isSide ? 3 : 5, 3);
    }
  }

  ctx.restore();

  // Name badge
  ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  const labelY = animal.id === 'horse' ? -36 - bob : -22 - bob;
  const labelW = ctx.measureText(animal.nameEn).width + 10;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
  ctx.beginPath();
  ctx.roundRect(-labelW / 2, labelY - 10, labelW, 14, 5);
  ctx.fill();
  ctx.fillStyle = '#A7F3D0';
  ctx.fillText(animal.nameEn, 0, labelY);

  ctx.restore();
}

/* ==================== OUTSIDE BUILDINGS & PIERS ==================== */
export function drawOutsideBuilding(ctx: CanvasRenderingContext2D, b: BuildingDef): void {
  ctx.save();
  // Drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(b.x + 8, b.y + 12, b.w, b.h);

  // Walls
  ctx.fillStyle = b.wallColor;
  ctx.fillRect(b.x, b.y + 30, b.w, b.h - 30);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  ctx.strokeRect(b.x, b.y + 30, b.w, b.h - 30);

  // Roof + Trim
  ctx.fillStyle = b.roofColor;
  ctx.fillRect(b.x - 8, b.y, b.w + 16, 38);
  ctx.fillStyle = b.trimColor;
  ctx.fillRect(b.x - 8, b.y + 30, b.w + 16, 10);

  // Signboard
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(b.x + 16, b.y + 6, b.w - 32, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#FDE047';
  ctx.font = '800 11.5px "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(b.signText, b.x + b.w / 2, b.y + 21);

  // Windows
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(b.x + 16, b.y + 56, 34, 30);
  ctx.fillRect(b.x + b.w - 50, b.y + 56, 34, 30);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(b.x + 16, b.y + 56, 34, 30);
  ctx.strokeRect(b.x + b.w - 50, b.y + 56, 34, 30);

  // Active Door + Welcome Mat
  ctx.fillStyle = '#92400E';
  ctx.fillRect(b.doorX - 18, b.y + b.h - 46, 36, 46);
  ctx.strokeStyle = '#451A03';
  ctx.lineWidth = 2;
  ctx.strokeRect(b.doorX - 18, b.y + b.h - 46, 36, 46);
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(b.doorX + 10, b.y + b.h - 22, 3, 0, Math.PI * 2);
  ctx.fill();

  // Glowing entry doormat
  ctx.fillStyle = 'rgba(52, 211, 153, 0.35)';
  ctx.beginPath();
  ctx.roundRect(b.doorX - 24, b.y + b.h + 2, 48, 14, 5);
  ctx.fill();
  ctx.strokeStyle = '#34D399';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.restore();
}

export function drawRiverPiers(ctx: CanvasRenderingContext2D): void {
  const drawPier = (p: { x: number; y: number; w: number; h: number }, label: string) => {
    ctx.save();
    ctx.fillStyle = '#92400E';
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 2;
    ctx.strokeRect(p.x, p.y, p.w, p.h);
    for (let px = p.x + 12; px < p.x + p.w; px += 12) {
      ctx.beginPath();
      ctx.moveTo(px, p.y);
      ctx.lineTo(px, p.y + p.h);
      ctx.stroke();
    }
    ctx.fillStyle = '#FEF3C7';
    ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, p.x + p.w / 2, p.y - 5);
    ctx.restore();
  };

  drawPier(WEST_PIER, 'BOAT PIER');
  drawPier(EAST_PIER, 'EAST PIER');
}

/* ==================== DETAILED INTERIOR FURNITURE & ROOMS ==================== */
export function drawInteriorFurniture(
  ctx: CanvasRenderingContext2D,
  f: InteriorFurniture,
  isHighlighted: boolean,
): void {
  ctx.save();
  // Drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.fillRect(f.x + 4, f.y + 6, f.w, f.h);

  if (f.kind === 'bed') {
    ctx.fillStyle = '#78350F';
    ctx.beginPath();
    ctx.roundRect(f.x, f.y, f.w, f.h, 6);
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(f.x + 6, f.y + 6, 30, f.h - 12);
    ctx.fillStyle = '#2563EB';
    ctx.fillRect(f.x + 36, f.y + 6, f.w - 42, f.h - 12);
    ctx.fillStyle = '#60A5FA';
    ctx.fillRect(f.x + 36, f.y + 6, 12, f.h - 12);
  } else if (f.kind === 'bookshelf' || f.kind === 'snack_shelf') {
    ctx.fillStyle = '#78350F';
    ctx.fillRect(f.x, f.y, f.w, f.h);
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 2;
    ctx.strokeRect(f.x, f.y, f.w, f.h);
    const colors =
      f.kind === 'bookshelf'
        ? ['#EF4444', '#3B82F6', '#10B981', '#FACC15', '#A855F7', '#F97316']
        : ['#F59E0B', '#EC4899', '#38BDF8', '#22C55E', '#EF4444', '#FACC15'];
    for (let i = 0; i < 8; i++) {
      const bx = f.x + 6 + i * ((f.w - 12) / 8);
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(bx, f.y + 8, (f.w - 18) / 8, f.h - 16);
    }
  } else if (f.kind === 'desk' || f.kind === 'table') {
    ctx.fillStyle = '#B45309';
    ctx.beginPath();
    ctx.roundRect(f.x, f.y, f.w, f.h, 5);
    ctx.fill();
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(f.x + 6, f.y + 6, f.w - 12, 8);
  } else if (f.kind === 'chair') {
    ctx.fillStyle = '#92400E';
    ctx.beginPath();
    ctx.roundRect(f.x, f.y, f.w, f.h, 5);
    ctx.fill();
    ctx.fillStyle = '#B45309';
    ctx.fillRect(f.x + 4, f.y + 4, f.w - 8, 8);
  } else if (f.kind === 'toolbox') {
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.roundRect(f.x, f.y, f.w, f.h, 5);
    ctx.fill();
    ctx.strokeStyle = '#7F1D1D';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(f.x + f.w / 2 - 12, f.y + f.h / 2 - 4, 24, 8);
  } else if (f.kind === 'blackboard') {
    ctx.fillStyle = '#14532D';
    ctx.fillRect(f.x, f.y, f.w, f.h);
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 4;
    ctx.strokeRect(f.x, f.y, f.w, f.h);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 13px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ENGLISH CLASS · A B C', f.x + f.w / 2, f.y + 22);
  } else if (f.kind === 'globe') {
    ctx.fillStyle = '#78350F';
    ctx.fillRect(f.x + 12, f.y + 34, 24, 10);
    ctx.fillStyle = '#0EA5E9';
    ctx.beginPath();
    ctx.arc(f.x + 24, f.y + 20, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.arc(f.x + 19, f.y + 16, 7, 0, Math.PI * 2);
    ctx.arc(f.x + 30, f.y + 24, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.kind === 'fruit_stand') {
    ctx.fillStyle = '#92400E';
    ctx.fillRect(f.x, f.y, f.w, f.h);
    ctx.fillStyle = '#EF4444';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(f.x + 20 + i * 28, f.y + 22, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#22C55E';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(f.x + 20 + i * 28, f.y + 44, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (f.kind === 'register') {
    ctx.fillStyle = '#78350F';
    ctx.fillRect(f.x, f.y, f.w, f.h);
    ctx.fillStyle = '#334155';
    ctx.fillRect(f.x + 42, f.y + 8, 42, 28);
    ctx.fillStyle = '#4ADE80';
    ctx.fillRect(f.x + 48, f.y + 13, 30, 10);
  } else if (f.kind === 'medicine_counter') {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(f.x, f.y, f.w, f.h);
    ctx.strokeStyle = '#0EA5E9';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(f.x, f.y, f.w, f.h);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(f.x + f.w / 2 - 4, f.y + 14, 8, 30);
    ctx.fillRect(f.x + f.w / 2 - 15, f.y + 25, 30, 8);
  } else {
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(f.x, f.y, f.w, f.h);
  }

  if (isHighlighted) {
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(f.x - 2, f.y - 2, f.w + 4, f.h + 4);
  }

  // English label over furniture
  ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  const tw = ctx.measureText(f.nameEn).width + 10;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
  ctx.beginPath();
  ctx.roundRect(f.x + f.w / 2 - tw / 2, f.y - 16, tw, 14, 4);
  ctx.fill();
  ctx.fillStyle = isHighlighted ? '#FEF08A' : '#E2E8F0';
  ctx.fillText(f.nameEn, f.x + f.w / 2, f.y - 6);

  ctx.restore();
}

export function drawInteriorBaseRoom(
  ctx: CanvasRenderingContext2D,
  zone: Exclude<ZoneId, 'outside'>,
  timeSec: number,
  heldItem: CarryItemId | null,
  highlightedFurnitureId: string | null,
): void {
  const room = INTERIOR_ROOMS[zone];

  // Floor checkerboard / planks
  const tile = 40;
  for (let r = 0; r < Math.ceil(INTERIOR_H / tile); r++) {
    for (let c = 0; c < Math.ceil(INTERIOR_W / tile); c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? room.floorPrimary : room.floorSecondary;
      ctx.fillRect(c * tile, r * tile, tile, tile);
    }
  }

  // Cozy center rug for house
  if (zone === 'house') {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.beginPath();
    ctx.roundRect(210, 210, 220, 120, 14);
    ctx.fill();
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // Top & Side Walls
  ctx.fillStyle = room.wallColor;
  ctx.fillRect(0, 0, INTERIOR_W, 56);
  ctx.fillRect(0, 0, 24, INTERIOR_H);
  ctx.fillRect(INTERIOR_W - 24, 0, 24, INTERIOR_H);
  ctx.fillRect(0, INTERIOR_H - 22, INTERIOR_W, 22);

  // Wall Title Banner
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.beginPath();
  ctx.roundRect(INTERIOR_W / 2 - 115, 10, 230, 32, 8);
  ctx.fill();
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '800 14px "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${room.titleEn} (${room.titleId})`, INTERIOR_W / 2, 31);

  // Exit Door Mat at bottom center
  ctx.fillStyle = '#059669';
  ctx.beginPath();
  ctx.roundRect(room.exitX - 44, room.exitY - 14, 88, 30, 8);
  ctx.fill();
  ctx.strokeStyle = '#6EE7B7';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('EXIT DOOR', room.exitX, room.exitY + 5);

  // Furniture
  room.furniture.forEach((f) => {
    drawInteriorFurniture(ctx, f, f.id === highlightedFurnitureId);
  });

  // Pickable items inside this room (hidden only if player is already holding that exact item)
  WORLD_ITEM_SPAWNS.filter((s) => s.zone === zone && s.itemId !== heldItem).forEach((spawn) => {
    drawWorldPickupItem(ctx, spawn.itemId, spawn.x, spawn.y, timeSec);
  });
}
