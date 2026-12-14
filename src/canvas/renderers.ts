import {
  AnimalEntity,
  BRIDGE,
  BRIDGE_SOUTH,
  CarryItemId,
  CHEST,
  EquippedLoadout,
  FacingDirection,
  NPCEntity,
  Particle,
  RANK_GATE,
  RIVER,
  TREES,
  UNTIL_META,
  VehicleId,
  VehiclePositions,
  WORLD_H,
  WORLD_W,
  WorldRegionId,
  ZoneId,
} from '../types/game';
import {
  getOrganicCoastFactor,
  ISLAND_RX,
  ISLAND_RZ,
  OUTSIDE_WORLD_SCALE,
} from '../three/terrain';
import {
  RANK_FORCEFIELD_GATES,
  UNIFIED_MAX_WZ,
  UNIFIED_MIN_WZ,
} from '../three/tieredWorld';
import { RESIDENTIAL_HOUSE_PLOTS } from '../three/remoteHouses';
import {
  BUILDINGS,
  INTERIOR_H,
  INTERIOR_ROOMS,
  type InteriorRoomDef,
  INTERIOR_W,
  WORLD_ITEM_SPAWNS,
} from '../data/world';
import {
  drawAnimal,
  drawCarryItemIcon,
  drawInteriorBaseRoom,
  drawOutsideBuilding,
  drawParkedVehicle,
  drawRiverPiers,
  drawVehicleBackLayer,
  drawVehicleFrontLayer,
  drawWorldPickupItem,
} from './worldEntities';

function drawKenzoShoe(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  loadout: EquippedLoadout,
  sideProfile = false,
): void {
  if (loadout.shoes === 'shoes_rocket') {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(x, y - 1, w, 6);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(x, y - 1, w, 2);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(x, y + 3.8, w, 2);
    if (sideProfile) {
      ctx.fillRect(x - 3, y + 2, 3.5, 3);
    } else {
      ctx.fillRect(x + w * 0.25, y + 5, 4, 3);
    }
  } else if (loadout.shoes === 'shoes_turbo') {
    ctx.fillStyle = '#78350F';
    ctx.fillRect(x, y - 1.5, w, 6.5);
    ctx.fillStyle = '#292524';
    ctx.fillRect(x, y + 3.8, w, 2);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(x + 2, y + 0.5, w - 4, 1.4);
  } else if (loadout.shoes === 'shoes_sprint') {
    ctx.fillStyle = '#2563EB';
    ctx.fillRect(x, y, w, 5.2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x, y + 3.5, w, 2);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(x + 1.5, y + 1.4, w - 3, 1.3);
  } else {
    // Red Classic Sneakers (Default)
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(x, y, w, 5);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x, y + 3.6, w, 1.7);
  }
}

function drawKenzoHatFrontOrBack(
  ctx: CanvasRenderingContext2D,
  bob: number,
  loadout: EquippedLoadout,
  isBack: boolean,
): void {
  if (loadout.hat === 'cap') {
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-13, -39 - bob, 26, 7);
    if (isBack) {
      // Rear cap trim & adjustable strap
      ctx.fillStyle = '#B91C1C';
      ctx.fillRect(-13, -33.5 - bob, 26, 3);
      ctx.fillStyle = '#7F1D1D';
      ctx.fillRect(-4, -33 - bob, 8, 2.2);
    } else {
      ctx.fillStyle = '#B91C1C';
      ctx.fillRect(-13, -33 - bob, 30, 3.5);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-3, -37.5 - bob, 6, 3.5);
    }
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
    if (!isBack) {
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(0, -37.5 - bob, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawKenzo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  walkPhase: number,
  facing: FacingDirection,
  loadout: EquippedLoadout,
  heldItem: CarryItemId | null = null,
  ridingVehicle: VehicleId | null = null,
  timeSec = 0,
  waveHand = false,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const isRiding = ridingVehicle !== null;
  const effectiveWalk = isRiding ? walkPhase * 0.45 : walkPhase;
  const bob = isRiding
    ? ridingVehicle === 'boat'
      ? -Math.sin(timeSec * 4) * 1.8
      : Math.abs(Math.sin(effectiveWalk)) * 1.4
    : Math.abs(Math.sin(walkPhase)) * 3;
  const legSwing = isRiding ? Math.sin(walkPhase) * 2.5 : Math.sin(walkPhase) * 6;
  const armSwing = isRiding ? 0 : -Math.sin(walkPhase) * 5;
  const rideOffsetY = ridingVehicle === 'boat' ? -5 : isRiding ? -4 : 0;

  const legColor =
    loadout.pants === 'pants_cargo'
      ? '#A16207'
      : loadout.pants === 'pants_denim'
        ? '#1D4ED8'
        : loadout.pants === 'pants_cyber'
          ? '#0F172A'
          : '#1E293B';
  const sleeveColor =
    loadout.outfit === 'outfit_hoodie'
      ? '#DC2626'
      : loadout.outfit === 'outfit_scout'
        ? '#3F6212'
        : loadout.outfit === 'outfit_cyber'
          ? '#1E293B'
          : loadout.outfit === 'outfit_champion'
            ? '#F59E0B'
            : '#1D4ED8';

  if (ridingVehicle) {
    drawVehicleBackLayer(ctx, ridingVehicle, facing, walkPhase, timeSec);
  }

  // ==================== SIDE PROFILE (LEFT / RIGHT) ====================
  if (facing === 'left' || facing === 'right') {
    const dir = facing === 'right' ? 1 : -1;

    // Ground shadow (skip when floating in boat)
    if (ridingVehicle !== 'boat') {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 22, isRiding ? 19 : 14, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(0, rideOffsetY);
    ctx.scale(dir, 1);

    // Explorer Backpack mounted on back (-X)
    if (loadout.accessory === 'acc_pack') {
      ctx.fillStyle = '#B45309';
      ctx.beginPath();
      ctx.roundRect(-14, -11 - bob, 8.5, 17, 3);
      ctx.fill();
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = '#D97706';
      ctx.fillRect(-13, -7 - bob, 5, 6);
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(-11, -12.5 - bob, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Back Arm (slightly darkened, swinging opposite front arm)
    ctx.save();
    ctx.translate(0, -8 - bob);
    ctx.rotate(-armSwing * 0.085);
    ctx.fillStyle = '#E5B285';
    ctx.fillRect(-3, 0, 5.5, 14);
    ctx.fillStyle = sleeveColor;
    ctx.fillRect(-3, -2, 5.5, 6.5);
    ctx.restore();

    // Back Leg + Shoe (swinging horizontally)
    ctx.save();
    ctx.translate(-1, 6 - bob);
    ctx.rotate(-legSwing * 0.08);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-3.5, 0, 7, 12.5);
    drawKenzoShoe(ctx, -3.5, 11, 10, loadout, true);
    ctx.restore();

    // Front Leg + Shoe
    ctx.save();
    ctx.translate(1, 6 - bob);
    ctx.rotate(legSwing * 0.08);
    ctx.fillStyle = legColor;
    ctx.fillRect(-3.5, 0, 7, 12.5);
    drawKenzoShoe(ctx, -3.5, 11, 10.5, loadout, true);
    ctx.restore();

    // Side Torso
    if (loadout.outfit === 'outfit_hoodie') {
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(-7, -12 - bob, 14, 20);
      ctx.strokeStyle = '#991B1B';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-7, -12 - bob, 14, 20);
    } else if (loadout.outfit === 'outfit_scout') {
      ctx.fillStyle = '#3F6212';
      ctx.fillRect(-7, -12 - bob, 14, 20);
      ctx.strokeStyle = '#365314';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-7, -12 - bob, 14, 20);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(0, 1 - bob, 5, 4);
    } else if (loadout.outfit === 'outfit_cyber') {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-7.5, -12 - bob, 15, 20);
      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-7.5, -12 - bob, 15, 20);
      ctx.fillStyle = '#22D3EE';
      ctx.fillRect(3.5, -5 - bob, 3, 5);
    } else if (loadout.outfit === 'outfit_champion') {
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(-7.5, -12 - bob, 15, 20);
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-7.5, -12 - bob, 15, 20);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(-7, 4.5 - bob, 14, 2.5);
    } else {
      ctx.fillStyle = '#2563EB';
      ctx.fillRect(-7, -12 - bob, 14, 20);
      ctx.strokeStyle = '#1E3A8A';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-7, -12 - bob, 14, 20);
    }

    // Side Head
    ctx.fillStyle = '#FFCC99';
    ctx.fillRect(-9, -33 - bob, 18, 21);
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-9, -33 - bob, 18, 21);

    // Side Hair (full back + top + front bangs)
    ctx.fillStyle = '#3E2723';
    ctx.fillRect(-10, -36 - bob, 20, 8);
    ctx.fillRect(-10, -32 - bob, 9, 17);
    ctx.fillRect(-4, -39 - bob, 9, 4);
    ctx.fillRect(5, -31 - bob, 5, 4);

    // Single Side Eye or Cyber Visor
    if (loadout.accessory === 'visor') {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-4, -25 - bob, 14, 7);
      ctx.fillStyle = '#22D3EE';
      ctx.fillRect(1, -23.5 - bob, 9, 4);
      ctx.fillStyle = '#ECFEFF';
      ctx.fillRect(4, -23 - bob, 4, 1.5);
    } else {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(3.2, -24 - bob, 3.5, 4.5);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(4.5, -23.5 - bob, 1.5, 1.5);
    }

    // Side Smile
    ctx.strokeStyle = '#7C2D12';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(6.5, -17.5 - bob, 2.8, 0.2 * Math.PI, 0.78 * Math.PI);
    ctx.stroke();

    // Side Hats
    if (loadout.hat === 'cap') {
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(-10.5, -39 - bob, 21, 7);
      ctx.fillStyle = '#B91C1C';
      ctx.fillRect(-10.5, -33 - bob, 27, 3.5);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(6, -37.5 - bob, 4, 3.5);
    } else if (loadout.hat === 'hat_ranger') {
      ctx.fillStyle = '#10B981';
      ctx.fillRect(-9.5, -42 - bob, 19, 9);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(-9.5, -36 - bob, 19, 3);
      ctx.fillStyle = '#047857';
      ctx.fillRect(-15, -33.5 - bob, 30, 3.5);
    } else if (loadout.hat === 'hat_crown') {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(-10, -33 - bob);
      ctx.lineTo(-9, -43 - bob);
      ctx.lineTo(-3, -38 - bob);
      ctx.lineTo(2, -45 - bob);
      ctx.lineTo(6, -38 - bob);
      ctx.lineTo(10, -43 - bob);
      ctx.lineTo(10, -33 - bob);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#B45309';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(6.5, -37 - bob, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Front Arm + Sword
    ctx.save();
    ctx.translate(0, -8 - bob);
    ctx.rotate(armSwing * 0.085);
    ctx.fillStyle = '#FFCC99';
    ctx.fillRect(-2.5, 0, 5.5, 14);
    ctx.fillStyle = sleeveColor;
    ctx.fillRect(-2.5, -2, 5.5, 6.5);

    if (heldItem) {
      drawCarryItemIcon(ctx, heldItem, 7, 11, 0.95);
    } else if (loadout.accessory === 'sword') {
      ctx.save();
      ctx.translate(2, 11);
      ctx.rotate(0.55);
      ctx.fillStyle = '#78350F';
      ctx.fillRect(-2, 0, 4, 8);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(-6, -2, 12, 3);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-2.5, -21, 5, 19);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(-1, -19, 2, 16);
      ctx.restore();
    }
    ctx.restore();

    ctx.restore(); // end rideOffsetY + dir

    if (ridingVehicle) {
      drawVehicleFrontLayer(ctx, ridingVehicle, facing, walkPhase, timeSec);
    }

    ctx.restore();
    return;
  }

  // ==================== BACK VIEW (UP) ====================
  if (facing === 'up') {
    if (ridingVehicle !== 'boat') {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 22, 16, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(0, rideOffsetY);

    // Legs & Shoes from behind
    ctx.fillStyle = legColor;
    ctx.fillRect(-10, 6 - bob + legSwing * 0.4, 8, 13);
    ctx.fillRect(2, 6 - bob - legSwing * 0.4, 8, 13);
    drawKenzoShoe(ctx, -11, 17 - bob + legSwing * 0.4, 9.5, loadout, false);
    drawKenzoShoe(ctx, 2, 17 - bob - legSwing * 0.4, 9.5, loadout, false);

    // Arms & Sleeves
    ctx.fillStyle = '#FFCC99';
    ctx.fillRect(-17, -9 - bob + armSwing * 0.4, 6, 15);
    ctx.fillRect(11, -9 - bob - armSwing * 0.4, 6, 15);
    ctx.fillStyle = sleeveColor;
    ctx.fillRect(-17, -11 - bob + armSwing * 0.4, 6, 7);
    ctx.fillRect(11, -11 - bob - armSwing * 0.4, 6, 7);

    // Held item or Golden Hero Blade in right hand (from behind, right hand is on +X side)
    if (heldItem) {
      drawCarryItemIcon(ctx, heldItem, 18, 2 - bob - armSwing * 0.4, 0.95);
    } else if (loadout.accessory === 'sword') {
      ctx.save();
      ctx.translate(15, 2 - bob - armSwing * 0.4);
      ctx.rotate(0.45);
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

    // Back of Torso (no front 'K' or front pockets)
    if (loadout.outfit === 'outfit_hoodie') {
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(-11, -12 - bob, 22, 20);
      ctx.strokeStyle = '#991B1B';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-11, -12 - bob, 22, 20);
      ctx.fillStyle = '#B91C1C';
      ctx.fillRect(-8, -12 - bob, 16, 7);
    } else if (loadout.outfit === 'outfit_scout') {
      ctx.fillStyle = '#3F6212';
      ctx.fillRect(-11, -12 - bob, 22, 20);
      ctx.strokeStyle = '#365314';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-11, -12 - bob, 22, 20);
      ctx.fillStyle = '#166534';
      ctx.fillRect(-1.5, -11 - bob, 3, 18);
    } else if (loadout.outfit === 'outfit_cyber') {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-11.5, -12 - bob, 23, 20);
      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-11.5, -12 - bob, 23, 20);
      ctx.fillStyle = '#22D3EE';
      ctx.fillRect(-2, -7 - bob, 4, 12);
    } else if (loadout.outfit === 'outfit_champion') {
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(-11.5, -12 - bob, 23, 20);
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-11.5, -12 - bob, 23, 20);
      ctx.fillStyle = '#92400E';
      ctx.fillRect(-11, 4.5 - bob, 22, 3);
    } else {
      ctx.fillStyle = '#2563EB';
      ctx.fillRect(-11, -12 - bob, 22, 20);
      ctx.strokeStyle = '#1E3A8A';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-11, -12 - bob, 22, 20);
      ctx.fillStyle = '#1D4ED8';
      ctx.fillRect(-8, -11 - bob, 16, 3);
    }

    // Explorer Backpack prominently displayed on back
    if (loadout.accessory === 'acc_pack') {
      ctx.fillStyle = '#B45309';
      ctx.beginPath();
      ctx.roundRect(-10, -10 - bob, 20, 17, 4);
      ctx.fill();
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#D97706';
      ctx.beginPath();
      ctx.roundRect(-7.5, -7 - bob, 15, 7, 2.5);
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-2, -2 - bob, 4, 2.5);
      // Radar antenna light on backpack
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(6, -10 - bob);
      ctx.lineTo(8, -16 - bob);
      ctx.stroke();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(8, -17 - bob, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Back of Head (neck peek + full back hair, NO face/eyes/smile)
    ctx.fillStyle = '#FFCC99';
    ctx.fillRect(-11, -33 - bob, 22, 21);
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-11, -33 - bob, 22, 21);

    // Full back hair covering head
    ctx.fillStyle = '#3E2723';
    ctx.fillRect(-12, -36 - bob, 24, 22);
    ctx.fillRect(-5, -39 - bob, 10, 4);
    ctx.fillStyle = '#2B1B17';
    ctx.fillRect(-11, -17 - bob, 22, 3);

    // Visor strap visible on back of head if equipped
    if (loadout.accessory === 'visor') {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-11.5, -24 - bob, 23, 4);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(-3, -23.2 - bob, 6, 2.4);
    }

    drawKenzoHatFrontOrBack(ctx, bob, loadout, true);

    ctx.restore(); // end rideOffsetY

    if (ridingVehicle) {
      drawVehicleFrontLayer(ctx, ridingVehicle, facing, walkPhase, timeSec);
    }

    ctx.restore();
    return;
  }

  // ==================== FRONT VIEW (DOWN — DEFAULT) ====================
  if (ridingVehicle !== 'boat') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 22, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(0, rideOffsetY);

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

  // Legs & Shoes (supports cargo shorts with exposed skin, denim cuffs, cyber neon strips)
  if (loadout.pants === 'pants_cargo') {
    ctx.fillStyle = legColor;
    ctx.fillRect(-10, 6 - bob + legSwing * 0.4, 8, 7.5);
    ctx.fillRect(2, 6 - bob - legSwing * 0.4, 8, 7.5);
    ctx.fillStyle = '#FFCC99';
    ctx.fillRect(-9.5, 13.5 - bob + legSwing * 0.4, 7, 5);
    ctx.fillRect(2.5, 13.5 - bob - legSwing * 0.4, 7, 5);
  } else {
    ctx.fillStyle = legColor;
    ctx.fillRect(-10, 6 - bob + legSwing * 0.4, 8, 13);
    ctx.fillRect(2, 6 - bob - legSwing * 0.4, 8, 13);
    if (loadout.pants === 'pants_denim') {
      ctx.fillStyle = '#60A5FA';
      ctx.fillRect(-10, 15.5 - bob + legSwing * 0.4, 8, 3);
      ctx.fillRect(2, 15.5 - bob - legSwing * 0.4, 8, 3);
    } else if (loadout.pants === 'pants_cyber') {
      ctx.fillStyle = '#22D3EE';
      ctx.fillRect(-10, 7 - bob + legSwing * 0.4, 1.8, 11);
      ctx.fillRect(8.2, 7 - bob - legSwing * 0.4, 1.8, 11);
    }
  }
  drawKenzoShoe(ctx, -11, 17 - bob + legSwing * 0.4, 9.5, loadout, false);
  drawKenzoShoe(ctx, 2, 17 - bob - legSwing * 0.4, 9.5, loadout, false);

  // Arms & Sleeves (supports cheerful waving arm animation on the Animated Splash Screen)
  if (waveHand) {
    // Raised waving arm (Kenzo's right arm on viewer's left)
    ctx.save();
    ctx.translate(-13, -9 - bob);
    ctx.rotate(-2.45 + Math.sin(timeSec * 8.5) * 0.34);
    ctx.fillStyle = '#FFCC99';
    ctx.fillRect(-3, 0, 6, 15);
    ctx.fillStyle = sleeveColor;
    ctx.fillRect(-3, -2, 6, 7);
    ctx.restore();

    // Relaxed other arm
    ctx.fillStyle = '#FFCC99';
    ctx.fillRect(11, -9 - bob, 6, 15);
    ctx.fillStyle = sleeveColor;
    ctx.fillRect(11, -11 - bob, 6, 7);
  } else {
    ctx.fillStyle = '#FFCC99';
    ctx.fillRect(-17, -9 - bob + armSwing * 0.4, 6, 15);
    ctx.fillRect(11, -9 - bob - armSwing * 0.4, 6, 15);
    ctx.fillStyle = sleeveColor;
    ctx.fillRect(-17, -11 - bob + armSwing * 0.4, 6, 7);
    ctx.fillRect(11, -11 - bob - armSwing * 0.4, 6, 7);
  }

  // Held Item (drawn in left/front hand) or Golden Hero Blade
  if (loadout.accessory === 'sword' && !heldItem) {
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
  if (loadout.outfit === 'outfit_hoodie') {
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(-11, -12 - bob, 22, 20);
    ctx.strokeStyle = '#991B1B';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-11, -12 - bob, 22, 20);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(-4, -10 - bob, 1.8, 8);
    ctx.fillRect(2.2, -10 - bob, 1.8, 8);
    ctx.fillStyle = '#B91C1C';
    ctx.fillRect(-8, 1 - bob, 16, 5.5);
  } else if (loadout.outfit === 'outfit_scout') {
    ctx.fillStyle = '#3F6212';
    ctx.fillRect(-11, -12 - bob, 22, 20);
    ctx.strokeStyle = '#365314';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-11, -12 - bob, 22, 20);
    ctx.fillStyle = '#CA8A04';
    ctx.fillRect(-8, 1 - bob, 5, 4);
    ctx.fillRect(3, 1 - bob, 5, 4);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-1, -11 - bob, 2, 18);
  } else if (loadout.outfit === 'outfit_cyber') {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-11.5, -12 - bob, 23, 20);
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-11.5, -12 - bob, 23, 20);
    ctx.fillStyle = '#22D3EE';
    ctx.beginPath();
    ctx.moveTo(0, -7 - bob);
    ctx.lineTo(4.5, -2.5 - bob);
    ctx.lineTo(0, 2 - bob);
    ctx.lineTo(-4.5, -2.5 - bob);
    ctx.closePath();
    ctx.fill();
  } else if (loadout.outfit === 'outfit_champion') {
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(-11.5, -12 - bob, 23, 20);
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-11.5, -12 - bob, 23, 20);
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(-4, -12 - bob);
    ctx.lineTo(4, -12 - bob);
    ctx.lineTo(0, -3 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(0, 1 - bob, 3.2, 0, Math.PI * 2);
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
  if (loadout.accessory === 'visor') {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-10, -25 - bob, 20, 7);
    ctx.fillStyle = '#22D3EE';
    ctx.fillRect(-8, -23.5 - bob, 16, 4);
    ctx.fillStyle = '#ECFEFF';
    ctx.fillRect(-6, -23 - bob, 5, 1.5);
  } else {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-6, -24 - bob, 3.5, 4.5);
    ctx.fillRect(2.5, -24 - bob, 3.5, 4.5);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-5.2, -23.5 - bob, 1.5, 1.5);
    ctx.fillRect(3.3, -23.5 - bob, 1.5, 1.5);
  }

  // Smile
  ctx.strokeStyle = '#7C2D12';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -17.5 - bob, 4, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // Hats
  drawKenzoHatFrontOrBack(ctx, bob, loadout, false);

  // Held item prominently in Kenzo's hand (front view)
  if (heldItem) {
    drawCarryItemIcon(ctx, heldItem, 16, 4 - bob - armSwing * 0.4, 1);
  }

  ctx.restore(); // end rideOffsetY

  if (ridingVehicle) {
    drawVehicleFrontLayer(ctx, ridingVehicle, facing, walkPhase, timeSec);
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
  facing: FacingDirection = 'down',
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
  const tailSway = Math.sin(timeSec * 5) * 2.5;

  const drawProAuraAndSparks = () => {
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
  };

  const drawProWingPair = () => {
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
  };

  const drawFrontBackLegs = () => {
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
  };

  // ==================== SIDE PROFILE (LEFT / RIGHT) ====================
  if (facing === 'left' || facing === 'right') {
    const dir = facing === 'right' ? 1 : -1;

    if (rankIndex === 3) {
      drawProAuraAndSparks();
    }

    // Ground shadow
    ctx.fillStyle = rankIndex === 3 ? 'rgba(245, 158, 11, 0.3)' : 'rgba(0, 0, 0, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 21, rankIndex >= 2 ? 14 : 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(dir, 1);

    // Swept-back Holo Wing for PRO (v4.0)
    if (rankIndex === 3) {
      const wingFlap = Math.sin(timeSec * 6) * 3;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.5)';
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-4, -5 + hover);
      ctx.lineTo(-30, -21 + hover + wingFlap);
      ctx.lineTo(-24, -6 + hover + wingFlap * 0.6);
      ctx.lineTo(-31, 0 + hover + wingFlap * 0.5);
      ctx.lineTo(-9, 6 + hover);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Tail curving behind (-X) with white tip
    ctx.strokeStyle = '#4E342E';
    ctx.lineWidth = rankIndex >= 2 ? 5 : 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-7, 4 + hover);
    ctx.quadraticCurveTo(-21, 1 + hover, -19, -9 + hover + tailSway);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-19, -9 + hover + tailSway, 3.4, 0, Math.PI * 2);
    ctx.fill();

    // Rear Backpack mounted on -X
    if (rankIndex === 1) {
      ctx.fillStyle = '#0284C7';
      ctx.beginPath();
      ctx.roundRect(-14.5, -5 + hover, 8, 12, 3);
      ctx.fill();
      ctx.strokeStyle = '#0369A1';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-11, -5 + hover);
      ctx.lineTo(-14, -16 + hover);
      ctx.stroke();
      ctx.fillStyle = Math.sin(timeSec * 8) > 0 ? '#4ADE80' : '#166534';
      ctx.beginPath();
      ctx.arc(-14, -17 + hover, 2.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (rankIndex === 2) {
      ctx.fillStyle = '#64748B';
      ctx.beginPath();
      ctx.roundRect(-15.5, -6 + hover, 9, 13, 3);
      ctx.fill();
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(-14, -3 + hover, 5, 4);
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-12, -6 + hover);
      ctx.lineTo(-16, -17 + hover);
      ctx.stroke();
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(-16, -18 + hover, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Side Legs / Thruster
    if (rankIndex === 0) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.58)';
      ctx.beginPath();
      ctx.moveTo(-5, 9 + hover);
      ctx.lineTo(5, 9 + hover);
      ctx.lineTo(-1, 18 + hover + Math.sin(timeSec * 20) * 2);
      ctx.closePath();
      ctx.fill();
    } else {
      const drawSideLeg = (swingDir: number, darker: boolean) => {
        ctx.save();
        ctx.translate(0, 8 + hover);
        ctx.rotate(legSwing * 0.08 * swingDir);
        ctx.fillStyle = darker ? '#3E2723' : '#4E342E';
        ctx.fillRect(-3, 0, 6, 9.5);
        if (rankIndex === 1) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(-3, 7.5, 7.5, 3.5);
        } else if (rankIndex === 2) {
          ctx.fillStyle = '#94A3B8';
          ctx.fillRect(-3.5, 5.5, 8.5, 5.5);
          ctx.fillStyle = '#F59E0B';
          ctx.fillRect(-2.5, 6.5, 6.5, 1.8);
        } else {
          ctx.fillStyle = '#E2E8F0';
          ctx.fillRect(-3.5, 5, 8.5, 5);
          ctx.fillStyle = '#FACC15';
          ctx.fillRect(-2.5, 6, 6.5, 2);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.7)';
          ctx.fillRect(-2, 10, 4, 3 + Math.sin(timeSec * 18));
        }
        ctx.restore();
      };
      drawSideLeg(-1, true);
      drawSideLeg(1, false);
    }

    // Side Body
    const bodyW = rankIndex >= 2 ? 20 : 18;
    const bodyH = rankIndex >= 1 ? 15 : 14;
    ctx.fillStyle = '#4E342E';
    ctx.beginPath();
    ctx.roundRect(-bodyW / 2, -4 + hover, bodyW, bodyH, 6);
    ctx.fill();
    ctx.strokeStyle = '#3E2723';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Front White Chest Peek (+X)
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(bodyW / 2 - 2.5, 3.5 + hover, 3.5, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Evolution side body gear
    if (rankIndex === 1) {
      ctx.fillStyle = '#0EA5E9';
      ctx.beginPath();
      ctx.roundRect(-9, -5 + hover, 18, 4.5, 2.5);
      ctx.fill();
      // Scarf tail fluttering behind (-X)
      ctx.beginPath();
      ctx.moveTo(-7, -2 + hover);
      ctx.lineTo(-17, 3 + hover + Math.sin(timeSec * 7) * 1.6);
      ctx.lineTo(-13, 6 + hover + Math.sin(timeSec * 7) * 1.6);
      ctx.lineTo(-5, -1 + hover);
      ctx.closePath();
      ctx.fill();
    } else if (rankIndex === 2) {
      ctx.fillStyle = '#CBD5E1';
      ctx.beginPath();
      ctx.roundRect(-4, -5 + hover, 8, 8, 2.5);
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(0, -1 + hover, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (rankIndex === 3) {
      ctx.fillStyle = '#E2E8F0';
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(-4.5, -6 + hover, 9, 9, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(0, -1.5 + hover, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cat Ears in Side Profile (back ear + front ear)
    const drawSideEar = (ox: number) => {
      ctx.fillStyle = '#4E342E';
      ctx.beginPath();
      ctx.moveTo(ox - 5, -20 + hover);
      ctx.lineTo(ox - 2, -32 + hover);
      ctx.lineTo(ox + 5, -22 + hover);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(ox - 3, -28.5 + hover);
      ctx.lineTo(ox - 2, -32 + hover);
      ctx.lineTo(ox + 1, -28 + hover);
      ctx.closePath();
      ctx.fill();
    };
    drawSideEar(-4);
    drawSideEar(2);

    // Side Head
    ctx.fillStyle = '#4E342E';
    ctx.beginPath();
    ctx.roundRect(-11, -24 + hover, 22, 21, 7);
    ctx.fill();
    ctx.strokeStyle = rankIndex === 3 ? '#FACC15' : '#3E2723';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    if (rankIndex === 3) {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(6, -28 + hover);
      ctx.lineTo(2, -22 + hover);
      ctx.lineTo(9, -22 + hover);
      ctx.closePath();
      ctx.fill();
    }

    // Side LED Face / Visor on +X
    if (rankIndex <= 1) {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(0, -21 + hover, 11, 10.5, 3.5);
      ctx.fill();
      ctx.strokeStyle = rankIndex === 1 ? '#4ADE80' : '#38BDF8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(3, -15 + hover);
      ctx.lineTo(5.8, -17.5 + hover);
      ctx.lineTo(8.5, -15 + hover);
      ctx.stroke();
    } else if (rankIndex === 2) {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(-1, -21 + hover, 12, 10.5, 3.5);
      ctx.fill();
      ctx.fillStyle = 'rgba(34, 211, 238, 0.58)';
      ctx.beginPath();
      ctx.roundRect(-2, -20.5 + hover, 15, 8.5, 3.5);
      ctx.fill();
      ctx.strokeStyle = '#67E8F9';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#ECFEFF';
      ctx.fillRect(3, -17.5 + hover, 7, 2);
    } else {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(-1, -21 + hover, 12, 10.5, 3.5);
      ctx.fill();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.72)';
      ctx.beginPath();
      ctx.roundRect(-2, -20 + hover, 14.5, 8, 3);
      ctx.fill();
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(4, -17.5 + hover, 5.5, 3);
    }

    // White Side Muzzle + Pink Nose (+X)
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(8, -8.5 + hover, 5.5, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F472B6';
    ctx.beginPath();
    ctx.arc(12.2, -9.5 + hover, 1.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    return;
  }

  // ==================== BACK VIEW (UP) ====================
  if (facing === 'up') {
    if (rankIndex === 3) {
      drawProAuraAndSparks();
    }

    // Ground shadow
    ctx.fillStyle = rankIndex === 3 ? 'rgba(245, 158, 11, 0.3)' : 'rgba(0, 0, 0, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 21, rankIndex >= 2 ? 15 : 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs or hover thruster
    drawFrontBackLegs();

    // Body back (Dark Brown, no front white chest patch)
    const bodyW = rankIndex >= 2 ? 24 : 20;
    const bodyH = rankIndex >= 1 ? 15 : 14;
    ctx.fillStyle = '#4E342E';
    ctx.beginPath();
    ctx.roundRect(-bodyW / 2, -4 + hover, bodyW, bodyH, 6);
    ctx.fill();
    ctx.strokeStyle = '#3E2723';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Back shoulder gear / scarf
    if (rankIndex === 1) {
      ctx.fillStyle = '#0EA5E9';
      ctx.beginPath();
      ctx.roundRect(-11, -5 + hover, 22, 4.5, 2.5);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-4, -1 + hover);
      ctx.lineTo(-9, 7 + hover + Math.sin(timeSec * 7) * 1.5);
      ctx.lineTo(-3, 8 + hover + Math.sin(timeSec * 7) * 1.5);
      ctx.lineTo(1, -1 + hover);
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
    } else if (rankIndex === 3) {
      drawProWingPair();
      ctx.fillStyle = '#E2E8F0';
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-16, -6 + hover, 7, 9, 3);
      ctx.roundRect(9, -6 + hover, 7, 9, 3);
      ctx.fill();
      ctx.stroke();
    }

    // Centered Backpacks on Until's back
    if (rankIndex === 1) {
      ctx.fillStyle = '#0284C7';
      ctx.beginPath();
      ctx.roundRect(-6.5, -2 + hover, 13, 11, 3);
      ctx.fill();
      ctx.strokeStyle = '#0369A1';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(3, -2 + hover);
      ctx.lineTo(6, -15 + hover);
      ctx.stroke();
      ctx.fillStyle = Math.sin(timeSec * 8) > 0 ? '#4ADE80' : '#166534';
      ctx.beginPath();
      ctx.arc(6, -16 + hover, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (rankIndex === 2) {
      ctx.fillStyle = '#64748B';
      ctx.beginPath();
      ctx.roundRect(-7.5, -3 + hover, 15, 12, 3);
      ctx.fill();
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(-4.5, 0 + hover, 9, 4);
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(4, -3 + hover);
      ctx.lineTo(8, -16 + hover);
      ctx.stroke();
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(8, -17 + hover, 2.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (rankIndex === 3) {
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.roundRect(-6, -3 + hover, 12, 11, 3);
      ctx.fill();
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(0, 2.5 + hover, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Swaying Tail rising from center-back
    ctx.strokeStyle = '#4E342E';
    ctx.lineWidth = rankIndex >= 2 ? 5 : 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 8 + hover);
    ctx.quadraticCurveTo(6 + tailSway, 10 + hover, 10 + tailSway * 1.4, -1 + hover);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(10 + tailSway * 1.4, -1 + hover, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Cat Ears (Dark Brown + White tips)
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

    // Back of Head (no LED screen, no eyes, no muzzle)
    ctx.fillStyle = '#4E342E';
    ctx.beginPath();
    ctx.roundRect(-13, -24 + hover, 26, 21, 7);
    ctx.fill();
    ctx.strokeStyle = rankIndex === 3 ? '#FACC15' : '#3E2723';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Subtle mechanical back-of-head detail
    ctx.fillStyle = '#3E2723';
    ctx.fillRect(-7, -16 + hover, 14, 2);
    if (rankIndex >= 2) {
      ctx.fillStyle = rankIndex === 3 ? '#FACC15' : '#38BDF8';
      ctx.fillRect(-4, -15.5 + hover, 8, 1.5);
    }
    if (rankIndex === 3) {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(0, -28 + hover);
      ctx.lineTo(-4.5, -22 + hover);
      ctx.lineTo(4.5, -22 + hover);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
    return;
  }

  // ==================== FRONT VIEW (DOWN — DEFAULT) ====================
  if (rankIndex === 3) {
    drawProAuraAndSparks();
    drawProWingPair();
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

  // ADVENTURER (v3.0): Engineer Tool Pack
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
  drawFrontBackLegs();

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
  currentZone: ZoneId;
  player: { x: number; y: number; walkPhase: number; facing: FacingDirection };
  untilBot: { x: number; y: number; walkPhase: number; facing: FacingDirection };
  missionNPC: NPCEntity;
  roamingBots: NPCEntity[];
  animals: AnimalEntity[];
  particles: Particle[];
  rankIndex: number;
  equippedLoadout: EquippedLoadout;
  heldItem: CarryItemId | null;
  ridingVehicle: VehicleId | null;
  vehiclePositions: VehiclePositions;
  highlightedFurnitureId: string | null;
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
    currentZone,
    player,
    untilBot,
    missionNPC,
    roamingBots,
    animals,
    particles,
    rankIndex,
    equippedLoadout,
    heldItem,
    ridingVehicle,
    vehiclePositions,
    highlightedFurnitureId,
    bridgeRepaired,
    chestOpened,
  } = params;

  ctx.clearRect(0, 0, viewW, viewH);

  // ==================== INTERIOR ROOM RENDERING ====================
  if (currentZone !== 'outside') {
    const room = INTERIOR_ROOMS[currentZone];
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, viewW, viewH);

    const dialogOffsetY = dialogOpen ? viewH * 0.2 : 0;
    let camX = player.x - viewW / 2;
    let camY = player.y - viewH / 2 + dialogOffsetY;
    camX = Math.max(0, Math.min(Math.max(0, INTERIOR_W - viewW), camX));
    camY = Math.max(0, Math.min(Math.max(0, INTERIOR_H - viewH), camY));

    const offsetX = viewW > INTERIOR_W ? (viewW - INTERIOR_W) / 2 : -camX;
    const offsetY = viewH > INTERIOR_H ? (viewH - INTERIOR_H) / 2 : -camY;

    ctx.save();
    ctx.translate(offsetX, offsetY);

    drawInteriorBaseRoom(ctx, currentZone, timeSec, heldItem, highlightedFurnitureId);

    const indoorList: Array<{ y: number; draw: () => void }> = [];

    if (room.npc) {
      const npcEntity: NPCEntity = {
        id: room.npc.id,
        name: room.npc.name,
        x: room.npc.x,
        y: room.npc.y,
        shirtColor: room.npc.shirtColor,
        skinColor: room.npc.skinColor,
        hatColor: room.npc.hatColor,
        isMissionNPC: true,
        isMoving: false,
        walkPhase: 0,
      };
      indoorList.push({
        y: npcEntity.y,
        draw: () => drawNPC(ctx, npcEntity, timeSec),
      });
    }

    indoorList.push({
      y: untilBot.y,
      draw: () => {
        drawUntil(
          ctx,
          untilBot.x,
          untilBot.y,
          1.0,
          timeSec,
          rankIndex,
          untilBot.walkPhase,
          untilBot.facing,
        );
        const uVer = UNTIL_META[Math.min(rankIndex, 3)].ver;
        ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
        ctx.beginPath();
        ctx.roundRect(untilBot.x - 30, untilBot.y - 48, 60, 15, 5);
        ctx.fill();
        ctx.fillStyle = rankIndex === 3 ? '#FDE047' : '#BAE6FD';
        ctx.fillText(uVer, untilBot.x, untilBot.y - 38);
      },
    });

    indoorList.push({
      y: player.y,
      draw: () => {
        drawKenzo(
          ctx,
          player.x,
          player.y,
          1.05,
          player.walkPhase,
          player.facing,
          equippedLoadout,
          heldItem,
          null,
          timeSec,
        );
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

    indoorList.sort((a, b) => a.y - b.y);
    indoorList.forEach((obj) => obj.draw());

    particles.forEach((p) => {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillRect(p.x, p.y, p.size, p.size);
    });
    ctx.globalAlpha = 1;

    ctx.restore();
    return;
  }

  // ==================== OUTSIDE OPEN-WORLD RENDERING ====================
  const dialogOffsetY = dialogOpen ? viewH * 0.22 : 0;
  let camX = player.x - viewW / 2;
  let camY = player.y - viewH / 2 + dialogOffsetY;
  camX = Math.max(0, Math.min(Math.max(0, WORLD_W - viewW), camX));
  camY = Math.max(0, Math.min(Math.max(0, WORLD_H - viewH), camY));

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

  // Stone roads connecting Town Market, Smart School, Kenzo's House & Bridge
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(190, 520, 740, 70);
  ctx.fillRect(310, 415, 70, 140); // Path to Town Market
  ctx.fillRect(644, 245, 68, 290); // Path to Smart School
  ctx.fillRect(172, 570, 62, 235); // Path to Kenzo's House
  ctx.fillRect(1050, 520, 260, 70); // East Island road

  // Spawn Pad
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

  // Wooden Boat Piers
  drawRiverPiers(ctx);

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

  // All 3 Enterable Buildings (Town Market, Kenzo's House, Smart School)
  BUILDINGS.forEach((b) => drawOutsideBuilding(ctx, b));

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

  // Outside Pickable World Items (hidden only if player is currently holding that exact item)
  WORLD_ITEM_SPAWNS.filter((s) => s.zone === 'outside' && s.itemId !== heldItem).forEach((s) => {
    drawWorldPickupItem(ctx, s.itemId, s.x, s.y, timeSec);
  });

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

  // Parked vehicles (skip the one Kenzo is currently riding)
  (['bicycle', 'boat', 'scooter'] as VehicleId[]).forEach((vId) => {
    if (ridingVehicle === vId) return;
    const pos = vehiclePositions[vId];
    drawList.push({
      y: pos.y,
      draw: () => drawParkedVehicle(ctx, vId, pos.x, pos.y, timeSec),
    });
  });

  // Roaming interactive animals
  animals.forEach((animal) => {
    drawList.push({
      y: animal.y,
      draw: () => drawAnimal(ctx, animal, timeSec),
    });
  });

  roamingBots.forEach((bot) => {
    drawList.push({ y: bot.y, draw: () => drawNPC(ctx, bot, timeSec) });
  });

  drawList.push({ y: missionNPC.y, draw: () => drawNPC(ctx, missionNPC, timeSec) });

  drawList.push({
    y: untilBot.y,
    draw: () => {
      drawUntil(
        ctx,
        untilBot.x,
        untilBot.y,
        1.05,
        timeSec,
        rankIndex,
        untilBot.walkPhase,
        untilBot.facing,
      );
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
      drawKenzo(
        ctx,
        player.x,
        player.y,
        1.05,
        player.walkPhase,
        player.facing,
        equippedLoadout,
        heldItem,
        ridingVehicle,
        timeSec,
      );
      ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.beginPath();
      ctx.roundRect(player.x - 26, player.y - (ridingVehicle ? 64 : 58), 52, 16, 6);
      ctx.fill();
      ctx.fillStyle = '#38BDF8';
      ctx.fillText('Kenzo', player.x, player.y - (ridingVehicle ? 53 : 47));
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

export interface MinimapRemotePlayerMarker {
  playerId: string;
  displayName: string;
  x: number;
  y: number;
}

export function renderMinimapScene(
  mCtx: CanvasRenderingContext2D,
  currentZone: ZoneId,
  player: { x: number; y: number },
  missionNPC: NPCEntity,
  roamingBots: NPCEntity[],
  bridgeRepaired: boolean,
  currentRegion: WorldRegionId = 'spawn_island',
  activeMissionTarget: { x: number; y: number; zone: ZoneId } | null = null,
  timeSec = 0,
  remotePlayers: readonly MinimapRemotePlayerMarker[] = [],
  showRemoteLabels = false,
  customInteriorRoom: InteriorRoomDef | null = null,
): void {
  const mw = mCtx.canvas.width || 96;
  const mh = mCtx.canvas.height || 96;
  const uiScale = mw / 96;
  mCtx.clearRect(0, 0, mw, mh);

  // Shared helper to draw a vivid pulsing red/gold concentric radar wave on the active mission target
  const drawMissionRadar = (tx: number, ty: number) => {
    const pad = 6 * uiScale;
    const cx = Math.max(pad, Math.min(mw - pad, tx));
    const cy = Math.max(pad, Math.min(mh - pad, ty));

    // Two staggered expanding circular radar waves (red & gold)
    for (let w = 0; w < 2; w++) {
      const phase = (timeSec * 0.95 + w * 0.5) % 1;
      const radius = (3.2 + phase * 12.5) * uiScale;
      const alpha = Math.max(0, (1 - phase) * 0.92);
      mCtx.save();
      mCtx.strokeStyle =
        w === 0
          ? `rgba(239, 68, 68, ${alpha.toFixed(3)})`
          : `rgba(250, 204, 21, ${alpha.toFixed(3)})`;
      mCtx.lineWidth = (1.9 - phase * 0.9) * uiScale;
      mCtx.beginPath();
      mCtx.arc(cx, cy, radius, 0, Math.PI * 2);
      mCtx.stroke();
      mCtx.restore();
    }

    // Pulsing core mission beacon dot (red ring + glowing gold core)
    const corePulse = (2.6 + Math.sin(timeSec * 6.5) * 0.55) * uiScale;
    mCtx.save();
    mCtx.fillStyle = '#EF4444';
    mCtx.beginPath();
    mCtx.arc(cx, cy, corePulse + 1.1 * uiScale, 0, Math.PI * 2);
    mCtx.fill();

    mCtx.fillStyle = '#FDE047';
    mCtx.strokeStyle = '#FFFFFF';
    mCtx.lineWidth = 0.85 * uiScale;
    mCtx.beginPath();
    mCtx.arc(cx, cy, corePulse, 0, Math.PI * 2);
    mCtx.fill();
    mCtx.stroke();
    mCtx.restore();
  };

  // Shared helper to draw softly pulsing cyan/bright-green multiplayer friend dots & optional short name labels
  const drawRemotePlayerMarkers = (
    projectX: (gx: number) => number,
    projectY: (gy: number) => number,
    dotRadiusBase: number,
  ) => {
    if (remotePlayers.length === 0) return;

    const edgePad = 4 * uiScale;
    for (let i = 0; i < remotePlayers.length; i++) {
      const rp = remotePlayers[i];
      const rx = Math.max(edgePad, Math.min(mw - edgePad, projectX(rp.x)));
      const ry = Math.max(edgePad, Math.min(mh - edgePad, projectY(rp.y)));

      // Soft gentle blink/pulse glow ring (cyan / bright emerald)
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 4.4 + i * 1.7);
      const haloR = (dotRadiusBase + 1.5 + pulse * 2.4) * uiScale;
      const haloAlpha = 0.25 + pulse * 0.55;

      mCtx.save();
      mCtx.fillStyle = `rgba(34, 211, 238, ${(haloAlpha * 0.45).toFixed(3)})`;
      mCtx.beginPath();
      mCtx.arc(rx, ry, haloR, 0, Math.PI * 2);
      mCtx.fill();

      mCtx.strokeStyle = `rgba(52, 211, 153, ${haloAlpha.toFixed(3)})`;
      mCtx.lineWidth = 1.15 * uiScale;
      mCtx.beginPath();
      mCtx.arc(rx, ry, haloR * 0.88, 0, Math.PI * 2);
      mCtx.stroke();

      // Vivid cyan-green core dot with high-contrast white outline
      mCtx.fillStyle = pulse > 0.5 ? '#22D3EE' : '#34D399';
      mCtx.strokeStyle = '#FFFFFF';
      mCtx.lineWidth = 1.1 * uiScale;
      mCtx.beginPath();
      mCtx.arc(rx, ry, dotRadiusBase * uiScale, 0, Math.PI * 2);
      mCtx.fill();
      mCtx.stroke();
      mCtx.restore();

      // Short player name pill beside dot when Minimap is hovered or zoomed
      if (showRemoteLabels) {
        const shortName = (rp.displayName || 'Teman').trim().slice(0, 9);
        if (shortName) {
          mCtx.save();
          const fontSize = Math.max(8, Math.round(6.6 * uiScale));
          mCtx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
          const textW = mCtx.measureText(shortName).width;
          const pillW = textW + 6;
          const pillH = fontSize + 4;

          // Prefer right of dot; flip left if close to right border
          let lx = rx + (dotRadiusBase + 2.5) * uiScale;
          if (lx + pillW > mw - 2) {
            lx = rx - (dotRadiusBase + 2.5) * uiScale - pillW;
          }
          lx = Math.max(2, Math.min(mw - pillW - 2, lx));
          const ly = Math.max(2, Math.min(mh - pillH - 2, ry - pillH / 2));

          mCtx.fillStyle = 'rgba(2, 6, 23, 0.86)';
          mCtx.strokeStyle = 'rgba(34, 211, 238, 0.78)';
          mCtx.lineWidth = 0.9;
          mCtx.beginPath();
          mCtx.roundRect(lx, ly, pillW, pillH, 3);
          mCtx.fill();
          mCtx.stroke();

          mCtx.fillStyle = '#CCFBF1';
          mCtx.textBaseline = 'middle';
          mCtx.textAlign = 'left';
          mCtx.fillText(shortName, lx + 3, ly + pillH / 2 + 0.5);
          mCtx.restore();
        }
      }
    }
  };

  if (currentZone !== 'outside') {
    const room = customInteriorRoom ?? INTERIOR_ROOMS[currentZone];
    const sx = mw / room.width;
    const sy = mh / room.height;
    mCtx.fillStyle = '#0F172A';
    mCtx.fillRect(0, 0, mw, mh);
    if (room.bounds) {
      const bx = room.bounds.minX * sx;
      const by = room.bounds.minY * sy;
      const bw = (room.bounds.maxX - room.bounds.minX) * sx;
      const bh = (room.bounds.maxY - room.bounds.minY) * sy;
      mCtx.fillStyle = room.wallColor;
      mCtx.fillRect(bx - 2 * uiScale, by - 2 * uiScale, bw + 4 * uiScale, bh + 4 * uiScale);
      mCtx.fillStyle = room.floorPrimary;
      mCtx.fillRect(bx, by, bw, bh);
    } else {
      mCtx.fillStyle = room.wallColor;
      mCtx.fillRect(0, 0, mw, mh);
      mCtx.fillStyle = room.floorPrimary;
      mCtx.fillRect(3 * uiScale, 6 * uiScale, mw - 6 * uiScale, mh - 10 * uiScale);
    }

    // Room floor zones (Front Porch wood, Garage concrete, room carpets)
    if (room.zoneSurfaces) {
      room.zoneSurfaces.forEach((z) => {
        mCtx.fillStyle = z.color;
        mCtx.fillRect(z.x * sx, z.y * sy, Math.max(4 * uiScale, z.w * sx), Math.max(4 * uiScale, z.h * sy));
      });
    }

    // Furniture & garage vehicles
    mCtx.fillStyle = 'rgba(15, 23, 42, 0.52)';
    room.furniture.forEach((f) => {
      mCtx.fillRect(f.x * sx, f.y * sy, Math.max(3 * uiScale, f.w * sx), Math.max(3 * uiScale, f.h * sy));
    });

    // Multi-room cutaway interior partition walls
    if (room.partitionWalls) {
      mCtx.fillStyle = '#78350F';
      room.partitionWalls.forEach((pw) => {
        mCtx.fillRect(pw.x * sx, pw.y * sy, Math.max(1.8 * uiScale, pw.w * sx), Math.max(1.8 * uiScale, pw.h * sy));
      });
    }

    // Main Exit Door
    mCtx.fillStyle = '#10B981';
    mCtx.fillRect(room.exitX * sx - 6 * uiScale, room.exitY * sy - 2.5 * uiScale, 12 * uiScale, 5 * uiScale);

    // Secondary Exits (e.g., Connected Garage Exit Door)
    if (room.secondaryExits) {
      mCtx.fillStyle = '#0EA5E9';
      room.secondaryExits.forEach((se) => {
        mCtx.fillRect(se.x * sx - 7 * uiScale, se.y * sy - 2.5 * uiScale, 14 * uiScale, 5 * uiScale);
      });
    }

    // Indoor NPC (Teacher / Shopkeeper)
    if (room.npc) {
      mCtx.fillStyle = '#FACC15';
      mCtx.beginPath();
      mCtx.arc(room.npc.x * sx, room.npc.y * sy, 3.6 * uiScale, 0, Math.PI * 2);
      mCtx.fill();
    }

    // Family Members (Papa in Creative Studio, Mama on Living Room Sofa)
    if (room.familyMembers) {
      room.familyMembers.forEach((fm) => {
        mCtx.fillStyle = fm.id === 'dad' ? '#60A5FA' : '#F472B6';
        mCtx.strokeStyle = '#FFFFFF';
        mCtx.lineWidth = 1 * uiScale;
        mCtx.beginPath();
        mCtx.arc(fm.x * sx, fm.y * sy, 3.2 * uiScale, 0, Math.PI * 2);
        mCtx.fill();
        mCtx.stroke();
      });
    }

    // Active Mission Radar Wave inside building (e.g., Wrench in Garage, Blue Book, Ms. Clara, Exit)
    if (activeMissionTarget && activeMissionTarget.zone === currentZone) {
      drawMissionRadar(activeMissionTarget.x * sx, activeMissionTarget.y * sy);
    }

    // Multiplayer Remote Players inside the same building zone
    drawRemotePlayerMarkers(
      (gx) => gx * sx,
      (gy) => gy * sy,
      3.1,
    );

    // Local Player
    mCtx.fillStyle = '#38BDF8';
    mCtx.strokeStyle = '#FFFFFF';
    mCtx.lineWidth = 1.5 * uiScale;
    mCtx.beginPath();
    mCtx.arc(player.x * sx, player.y * sy, 3.5 * uiScale, 0, Math.PI * 2);
    mCtx.fill();
    mCtx.stroke();
    return;
  }

  // Unified 4-Tier Open-World Minimap (Spawn Valley -> Explorer Ridge -> Tech Plaza -> PRO Golden Citadel)
  mCtx.fillStyle = '#0369A1';
  mCtx.fillRect(0, 0, mw, mh);

  // World-to-minimap projection covering Spawn Valley + all 3 long-span Northern Tiered Rank Zones (1,407u Z span)
  const minWz = UNIFIED_MIN_WZ - 25;
  const maxWz = UNIFIED_MAX_WZ + 25;
  const spanZ = maxWz - minWz;
  const padX = mw * 0.08;
  const padY = mh * 0.04;
  const mapScaleZ = (mh - padY * 2) / spanZ;
  const mapScaleX = Math.min((mw - padX * 2) / (ISLAND_RX * 2.15), mapScaleZ * 2.15);

  const worldXToMini = (wx: number) => mw / 2 + wx * mapScaleX;
  const worldZToMini = (wz: number) => padY + (wz - minWz) * mapScaleZ;
  const toMiniX = (gx: number) => worldXToMini((gx - WORLD_W / 2) * OUTSIDE_WORLD_SCALE);
  const toMiniY = (gy: number) => worldZToMini((gy - WORLD_H / 2) * OUTSIDE_WORLD_SCALE);

  const traceOrganicIsland = (scale: number) => {
    mCtx.beginPath();
    const steps = 44;
    for (let i = 0; i <= steps; i++) {
      const ang = (i / steps) * Math.PI * 2;
      const coast = getOrganicCoastFactor(ang) * scale;
      const wx = Math.cos(ang) * ISLAND_RX * coast;
      const wz = Math.sin(ang) * ISLAND_RZ * coast;
      const mx = worldXToMini(wx);
      const my = worldZToMini(wz);
      if (i === 0) mCtx.moveTo(mx, my);
      else mCtx.lineTo(mx, my);
    }
    mCtx.closePath();
  };

  // Helper to draw rectangular tiered zone landmass in exact 1:1 world coordinates
  const fillTierRect = (wx1: number, wx2: number, wz1: number, wz2: number, fill: string, stroke?: string) => {
    const x1 = worldXToMini(wx1);
    const x2 = worldXToMini(wx2);
    const y1 = worldZToMini(wz1);
    const y2 = worldZToMini(wz2);
    mCtx.fillStyle = fill;
    mCtx.fillRect(x1, y1, x2 - x1, y2 - y1);
    if (stroke) {
      mCtx.strokeStyle = stroke;
      mCtx.lineWidth = 0.85 * uiScale;
      mCtx.strokeRect(x1, y1, x2 - x1, y2 - y1);
    }
  };

  // Zona 1: Spawn Valley Organic Island Base
  traceOrganicIsland(1.06);
  mCtx.fillStyle = '#FDE68A';
  mCtx.fill();

  mCtx.save();
  traceOrganicIsland(0.98);
  mCtx.fillStyle = '#22A559';
  mCtx.fill();
  mCtx.clip();

  // Connecting roads in Spawn Valley
  mCtx.strokeStyle = 'rgba(226, 232, 240, 0.48)';
  mCtx.lineWidth = 1.4 * uiScale;
  mCtx.beginPath();
  mCtx.moveTo(toMiniX(1600), toMiniY(520));
  mCtx.lineTo(toMiniX(1600), toMiniY(2580));
  mCtx.moveTo(toMiniX(705), toMiniY(2340));
  mCtx.lineTo(toMiniX(705), toMiniY(2170));
  mCtx.lineTo(toMiniX(1600), toMiniY(2170));
  mCtx.moveTo(toMiniX(1600), toMiniY(1440));
  mCtx.lineTo(toMiniX(2550), toMiniY(1440));
  mCtx.lineTo(toMiniX(2550), toMiniY(2235));
  mCtx.lineTo(toMiniX(1600), toMiniY(2235));
  mCtx.stroke();

  // Central Alun-Alun Open Plaza & Fountain at (0, -24)
  mCtx.fillStyle = '#E2E8F0';
  mCtx.beginPath();
  mCtx.ellipse(
    worldXToMini(0),
    worldZToMini(-24),
    Math.max(4 * uiScale, 28 * mapScaleX),
    Math.max(2.5 * uiScale, 28 * mapScaleZ),
    0,
    0,
    Math.PI * 2,
  );
  mCtx.fill();
  mCtx.fillStyle = '#38BDF8';
  mCtx.beginPath();
  mCtx.arc(worldXToMini(0), worldZToMini(-24), Math.max(1.8 * uiScale, 7 * mapScaleZ), 0, Math.PI * 2);
  mCtx.fill();

  // River inside Spawn Valley
  const rx = toMiniX(RIVER.x);
  const rw = Math.max(2.6 * uiScale, RIVER.w * OUTSIDE_WORLD_SCALE * mapScaleX);
  mCtx.fillStyle = '#38BDF8';
  mCtx.fillRect(
    rx,
    worldZToMini(-170),
    rw,
    worldZToMini(246) - worldZToMini(-170),
  );

  // Signal Bridge & South Bridge
  mCtx.fillStyle = bridgeRepaired ? '#4ADE80' : '#EF4444';
  mCtx.fillRect(
    toMiniX(BRIDGE.x),
    toMiniY(BRIDGE.y),
    Math.max(3.6 * uiScale, BRIDGE.w * OUTSIDE_WORLD_SCALE * mapScaleX),
    Math.max(2.0 * uiScale, BRIDGE.h * OUTSIDE_WORLD_SCALE * mapScaleZ),
  );
  mCtx.fillStyle = '#F59E0B';
  mCtx.fillRect(
    toMiniX(BRIDGE_SOUTH.x),
    toMiniY(BRIDGE_SOUTH.y),
    Math.max(3.6 * uiScale, BRIDGE_SOUTH.w * OUTSIDE_WORLD_SCALE * mapScaleX),
    Math.max(2.0 * uiScale, BRIDGE_SOUTH.h * OUTSIDE_WORLD_SCALE * mapScaleZ),
  );
  mCtx.restore();

  // Spawn Valley Northern Ceremonial Avenue to Gate 1
  fillTierRect(-25, 25, -170, -126, '#CBD5E1');

  // Zona 2: Explorer Ridge (Grand Stone Ascent + South/North Plateaus + Blue Stream + Wooden Bridge)
  fillTierRect(-24, 24, -240, -170, '#94A3B8');
  fillTierRect(-115, 115, -322, -240, '#16A34A', '#4ADE80');
  fillTierRect(-115, 115, -352, -322, '#38BDF8');
  fillTierRect(-24, 24, -354, -320, '#B45309');
  fillTierRect(-115, 115, -460, -352, '#15803D', '#4ADE80');

  // Zona 3: Adventurer Tech Plaza (Cyber Ascent Ramp + Geometric Tech Plaza + 4 Reflecting Pools + Globe)
  fillTierRect(-24, 24, -550, -460, '#0284C7');
  fillTierRect(-112, 112, -800, -550, '#1E293B', '#38BDF8');
  fillTierRect(-53, -33, -635, -575, '#06B6D4');
  fillTierRect(33, 53, -635, -575, '#06B6D4');
  fillTierRect(-53, -33, -775, -715, '#06B6D4');
  fillTierRect(33, 53, -775, -715, '#06B6D4');
  mCtx.fillStyle = '#67E8F9';
  mCtx.beginPath();
  mCtx.arc(worldXToMini(0), worldZToMini(-675), 2.4 * uiScale, 0, Math.PI * 2);
  mCtx.fill();

  // Zona 4: PRO Golden Citadel (Arrival Pad + Twin Golden Ramps + Honor Balcony + Courtyard + Red Carpet + Palace)
  fillTierRect(-54, 54, -815, -800, '#CBD5E1');
  fillTierRect(-48, -28, -915, -815, '#F59E0B');
  fillTierRect(28, 48, -915, -815, '#F59E0B');
  fillTierRect(-25, 25, -915, -874, '#FDE047', '#FFFFFF');
  fillTierRect(-102, 102, -1145, -915, '#FEF3C7', '#FACC15');
  fillTierRect(-8, 8, -1065, -878, '#BE123C');
  fillTierRect(-40, 40, -1135, -1066, '#F59E0B');

  // 3 Glowing Rank Forcefield Gate Bars across the unified tier borders
  RANK_FORCEFIELD_GATES.forEach((gate) => {
    const gyPx = worldZToMini(gate.gateWz);
    const gx1 = worldXToMini(-gate.halfWidth * 0.92);
    const gx2 = worldXToMini(gate.halfWidth * 0.92);
    mCtx.strokeStyle = gate.colorHex;
    mCtx.lineWidth = 2.0 * uiScale;
    mCtx.beginPath();
    mCtx.moveTo(gx1, gyPx);
    mCtx.lineTo(gx2, gyPx);
    mCtx.stroke();
  });

  // Highlight active tier border subtly so player immediately reads which tier they occupy
  const activeTierBounds: Record<WorldRegionId, [number, number, number, number, string]> = {
    spawn_island: [-135, 135, -170, 195, 'rgba(74, 222, 128, 0.35)'],
    emerald_river: [-115, 115, -460, -240, 'rgba(52, 211, 153, 0.75)'],
    metro_town: [-112, 112, -800, -550, 'rgba(56, 189, 248, 0.82)'],
    sky_citadel: [-102, 102, -1145, -874, 'rgba(250, 204, 21, 0.9)'],
  };
  const [tx1, tx2, tz1, tz2, tierStroke] = activeTierBounds[currentRegion];
  if (currentRegion !== 'spawn_island') {
    mCtx.strokeStyle = tierStroke;
    mCtx.lineWidth = 1.35 * uiScale;
    mCtx.strokeRect(
      worldXToMini(tx1),
      worldZToMini(tz1),
      worldXToMini(tx2) - worldXToMini(tx1),
      worldZToMini(tz2) - worldZToMini(tz1),
    );
  }

  // Core Civic Buildings in Spawn Valley (Smart School & Town Market)
  BUILDINGS.forEach((b) => {
    if (b.id === 'house') return;
    mCtx.fillStyle = b.roofColor;
    mCtx.fillRect(
      toMiniX(b.x),
      toMiniY(b.y),
      Math.max(2.8 * uiScale, b.w * OUTSIDE_WORLD_SCALE * mapScaleX),
      Math.max(2.2 * uiScale, b.h * OUTSIDE_WORLD_SCALE * mapScaleZ),
    );
  });

  // 8 Dynamic Residential Housing Plots (Plot #1 – Plot #8) in Southwest Spawn Valley
  for (const plot of RESIDENTIAL_HOUSE_PLOTS) {
    const px = worldXToMini(plot.wx);
    const pz = worldZToMini(plot.wz);
    const pw = Math.max(2.4 * uiScale, 15.2 * mapScaleX);
    const ph = Math.max(2.0 * uiScale, 13.6 * mapScaleZ);
    mCtx.fillStyle = 'rgba(251, 191, 36, 0.45)';
    mCtx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
    mCtx.lineWidth = 0.65 * uiScale;
    mCtx.fillRect(px - pw / 2, pz - ph / 2, pw, ph);
    mCtx.strokeRect(px - pw / 2, pz - ph / 2, pw, ph);
  }

  // South Adventure Hills Rank Gate Marker
  mCtx.fillStyle = '#A855F7';
  mCtx.strokeStyle = '#FDE047';
  mCtx.lineWidth = 0.8 * uiScale;
  mCtx.beginPath();
  mCtx.arc(toMiniX(RANK_GATE.x), toMiniY(RANK_GATE.y), 1.9 * uiScale, 0, Math.PI * 2);
  mCtx.fill();
  mCtx.stroke();

  // Roaming Bots
  mCtx.fillStyle = '#E2E8F0';
  roamingBots.forEach((b) => {
    mCtx.beginPath();
    mCtx.arc(toMiniX(b.x), toMiniY(b.y), 1.1 * uiScale, 0, Math.PI * 2);
    mCtx.fill();
  });

  // Officer Bob (Mission NPC on East Island)
  mCtx.fillStyle = '#FACC15';
  mCtx.beginPath();
  mCtx.arc(toMiniX(missionNPC.x), toMiniY(missionNPC.y), 2.1 * uiScale, 0, Math.PI * 2);
  mCtx.fill();

  // Pulsing Red/Gold Radar Wave for Active Main Mission Target
  const radarTarget =
    activeMissionTarget && activeMissionTarget.zone === 'outside'
      ? activeMissionTarget
      : { x: missionNPC.x, y: missionNPC.y };
  drawMissionRadar(toMiniX(radarTarget.x), toMiniY(radarTarget.y));

  // Multiplayer Remote Players Radar Dots across ALL 4 unified tiers
  drawRemotePlayerMarkers(toMiniX, toMiniY, 2.3);

  // Local Player Marker
  const px = Math.max(4 * uiScale, Math.min(mw - 4 * uiScale, toMiniX(player.x)));
  const py = Math.max(4 * uiScale, Math.min(mh - 4 * uiScale, toMiniY(player.y)));
  mCtx.fillStyle = '#38BDF8';
  mCtx.strokeStyle = '#FFFFFF';
  mCtx.lineWidth = 1.2 * uiScale;
  mCtx.beginPath();
  mCtx.arc(px, py, 2.5 * uiScale, 0, Math.PI * 2);
  mCtx.fill();
  mCtx.stroke();
}
