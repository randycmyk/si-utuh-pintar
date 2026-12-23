import { INTERIOR_ROOMS } from '../data/world';
import type { CarryItemId, NPCEntity, PlayerActionState, ZoneId } from '../types/game';
import type { KenzoRig } from './models';
import { worldToGame } from './terrain';

export interface SeatSnapSpot {
  wx: number;
  wz: number;
  yaw: number;
  seatHeightOffset: number;
  label: string;
}

// Curated outdoor seating points matching exact bench, gazebo, jetty & balcony coordinates
export const OUTDOOR_SEAT_SPOTS: SeatSnapSpot[] = [
  // 4 Alun-Alun Spawn Valley Wooden Park Benches around (wx = 0, wz = -24) at radius 22.5
  ...[Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75].map((ang, i) => ({
    wx: Math.cos(ang) * 22.5,
    wz: -24 + Math.sin(ang) * 22.5,
    yaw: -ang + Math.PI / 2,
    seatHeightOffset: 0.42,
    label: `Bangku Alun-Alun ${i + 1}`,
  })),
  // West Park Wooden Gazebo edge (gx=1190, gy=1690 -> wx=-61.5, wz=13.5)
  {
    wx: -61.5,
    wz: 18.2,
    yaw: 0,
    seatHeightOffset: 0.36,
    label: 'Gazebo Kayu',
  },
  // Waterfront Wooden Jetty edge (southwest bay pier)
  {
    wx: -138,
    wz: 204,
    yaw: 0,
    seatHeightOffset: 0.22,
    label: 'Dermaga Kayu',
  },
  {
    wx: -133.6,
    wz: 192,
    yaw: Math.PI / 2,
    seatHeightOffset: 0.22,
    label: 'Tepi Dermaga',
  },
  // Explorer Ridge Expedition Campfire Log Benches (around campfire at wx = -46, wz = -284)
  {
    wx: -39.5,
    wz: -284.5,
    yaw: -Math.PI / 2,
    seatHeightOffset: 0.42,
    label: 'Bangku Api Unggun Kemah',
  },
  {
    wx: -46,
    wz: -276.8,
    yaw: Math.PI,
    seatHeightOffset: 0.42,
    label: 'Bangku Api Unggun Kemah',
  },
  // Adventurer Tech Plaza Reflecting Pool Ledge
  {
    wx: -31,
    wz: -605,
    yaw: Math.PI / 2,
    seatHeightOffset: 0.3,
    label: 'Tepi Kolam Tech Plaza',
  },
  {
    wx: 31,
    wz: -605,
    yaw: -Math.PI / 2,
    seatHeightOffset: 0.3,
    label: 'Tepi Kolam Tech Plaza',
  },
  // PRO Golden Citadel Honor Balcony overlooking Spawn Valley
  {
    wx: 0,
    wz: -879,
    yaw: 0,
    seatHeightOffset: 0.25,
    label: 'Balkon Kehormatan PRO',
  },
];

export interface SeatSnapResult {
  gx: number;
  gy: number;
  yaw: number;
  seatHeightOffset: number;
  label: string;
}

/**
 * Checks if player is close to a bench, gazebo, jetty, or indoor sofa/chair/bed
 * so "Sit (Duduk)" snaps neatly onto the furniture or falls back to casual ground sitting.
 */
export function findNearbySeatSpot(
  zone: ZoneId,
  wx: number,
  wz: number,
  gx: number,
  gy: number,
): SeatSnapResult | null {
  if (zone === 'outside') {
    let best: SeatSnapSpot | null = null;
    let bestDist = 6.2;
    for (const spot of OUTDOOR_SEAT_SPOTS) {
      const d = Math.hypot(wx - spot.wx, wz - spot.wz);
      if (d < bestDist) {
        bestDist = d;
        best = spot;
      }
    }
    if (!best) return null;
    const gp = worldToGame(best.wx, best.wz, 'outside');
    return {
      gx: gp.x,
      gy: gp.y,
      yaw: best.yaw,
      seatHeightOffset: best.seatHeightOffset,
      label: best.label,
    };
  }

  // Indoor furniture snap (Sofa, Bed, Chair)
  const room = INTERIOR_ROOMS[zone];
  let bestFurn: (typeof room.furniture)[number] | null = null;
  let bestDist = 78;
  for (const f of room.furniture) {
    if (f.kind !== 'sofa' && f.kind !== 'chair' && f.kind !== 'bed' && f.kind !== 'master_bed') {
      continue;
    }
    const cx = f.x + f.w * 0.5;
    const cy = f.y + f.h * 0.5;
    const d = Math.hypot(gx - cx, gy - cy);
    if (d < bestDist) {
      bestDist = d;
      bestFurn = f;
    }
  }
  if (!bestFurn) return null;

  return {
    gx: bestFurn.x + bestFurn.w * 0.5,
    gy: bestFurn.y + bestFurn.h + 10,
    yaw: 0,
    seatHeightOffset: bestFurn.kind === 'sofa' ? 0.32 : 0.25,
    label: bestFurn.nameId,
  };
}

/**
 * Applies expressive 3D character poses for all 7 PlayerActionStates.
 * Used identically for the local player and remote multiplayer avatars.
 */
export function applyCharacterActionPose(
  rig: KenzoRig,
  actionState: PlayerActionState,
  walkPhase: number,
  timeSec: number,
  heldItem: CarryItemId | null,
  seatHeightOffset = 0,
): void {
  // Reset auxiliary transforms before applying active state
  rig.bodyGroup.rotation.set(0, 0, 0);
  rig.headGroup.rotation.set(0, 0, 0);
  rig.leftArmPivot.rotation.set(0, 0, 0);
  rig.rightArmPivot.rotation.set(0, 0, 0);
  rig.leftLegPivot.rotation.set(0, 0, 0);
  rig.rightLegPivot.rotation.set(0, 0, 0);

  if (actionState === 'sit') {
    // Neat seated pose (raised onto bench height when snapped, or comfy floor sit)
    const sitY = seatHeightOffset > 0 ? seatHeightOffset - 0.36 : -0.34;
    rig.bodyGroup.position.set(0, sitY, 0);
    rig.bodyGroup.rotation.x = -0.05;
    rig.leftLegPivot.rotation.x = -1.42;
    rig.rightLegPivot.rotation.x = -1.42;
    rig.leftLegPivot.rotation.z = 0.08;
    rig.rightLegPivot.rotation.z = -0.08;
    rig.leftArmPivot.rotation.x = -0.32;
    rig.leftArmPivot.rotation.z = 0.14;
    rig.rightArmPivot.rotation.x = heldItem ? -0.68 : -0.32;
    rig.rightArmPivot.rotation.z = heldItem ? 0 : -0.14;
    // Gentle relaxed breathing head motion
    rig.headGroup.rotation.y = Math.sin(timeSec * 1.4) * 0.08;
    return;
  }

  if (actionState === 'jump') {
    // Joyful midair jump pose with tucked knees & balanced arms
    rig.bodyGroup.position.set(0, 0.06, 0);
    rig.bodyGroup.rotation.x = 0.08;
    rig.leftLegPivot.rotation.x = -0.58;
    rig.rightLegPivot.rotation.x = 0.34;
    rig.leftArmPivot.rotation.x = -1.85;
    rig.leftArmPivot.rotation.z = 0.32;
    rig.rightArmPivot.rotation.x = heldItem ? -0.95 : -1.85;
    rig.rightArmPivot.rotation.z = heldItem ? 0 : -0.32;
    return;
  }

  if (actionState === 'wave') {
    // Friendly energetic wave overhead + cheerful head tilt
    const waveOsc = Math.sin(timeSec * 14);
    rig.bodyGroup.position.set(0, Math.abs(Math.sin(timeSec * 4.5)) * 0.04, 0);
    rig.headGroup.rotation.z = Math.sin(timeSec * 7) * 0.12;
    rig.rightArmPivot.rotation.x = -2.62;
    rig.rightArmPivot.rotation.z = -0.38 + waveOsc * 0.42;
    rig.leftArmPivot.rotation.x = -0.12;
    rig.leftArmPivot.rotation.z = 0.12;
    return;
  }

  if (actionState === 'cheer') {
    // Joyful two-handed celebration bounce
    const bounce = Math.abs(Math.sin(timeSec * 9.5));
    const sway = Math.sin(timeSec * 11) * 0.22;
    rig.bodyGroup.position.set(0, bounce * 0.34, 0);
    rig.headGroup.rotation.x = -0.12;
    rig.headGroup.rotation.z = sway * 0.5;
    rig.leftArmPivot.rotation.x = -2.78;
    rig.leftArmPivot.rotation.z = 0.28 + sway;
    rig.rightArmPivot.rotation.x = -2.78;
    rig.rightArmPivot.rotation.z = -0.28 - sway;
    rig.leftLegPivot.rotation.x = -bounce * 0.28;
    rig.rightLegPivot.rotation.x = bounce * 0.22;
    return;
  }

  if (actionState === 'sprint') {
    // Fast athletic sprint with wider stride, dynamic pump & forward lean
    const swing = Math.sin(walkPhase) * 1.05;
    const bob = Math.abs(Math.cos(walkPhase)) * 0.15;
    rig.bodyGroup.position.set(0, bob, 0);
    rig.bodyGroup.rotation.x = 0.17;
    rig.leftLegPivot.rotation.x = swing;
    rig.rightLegPivot.rotation.x = -swing;
    rig.leftArmPivot.rotation.x = -swing * 0.96;
    rig.leftArmPivot.rotation.z = 0.12;
    rig.rightArmPivot.rotation.x = heldItem ? -0.68 + swing * 0.2 : swing * 0.96;
    rig.rightArmPivot.rotation.z = heldItem ? 0 : -0.12;
    return;
  }

  if (actionState === 'walk') {
    const swing = Math.sin(walkPhase) * 0.65;
    const bob = Math.abs(Math.cos(walkPhase)) * 0.08;
    rig.bodyGroup.position.set(0, bob, 0);
    rig.leftLegPivot.rotation.x = swing;
    rig.rightLegPivot.rotation.x = -swing;
    rig.leftArmPivot.rotation.x = -swing * 0.78;
    rig.rightArmPivot.rotation.x = heldItem ? -0.62 + swing * 0.15 : swing * 0.78;
    return;
  }

  // Idle pose with gentle life-like breathing
  rig.bodyGroup.position.set(0, Math.sin(timeSec * 2.4) * 0.015, 0);
  rig.rightArmPivot.rotation.x = heldItem ? -0.62 : 0;
}

/**
 * Generates themed interactive NPCs for Zones 2, 3, and 4 using exact 3D world-to-game coordinates
 * so EVERY single zone in the 4-tier open world has lively, talkable bilingual NPCs.
 */
export function createUpperZoneInteractiveNPCs(): (NPCEntity & { yaw: number })[] {
  const defs: Array<{
    id: string;
    name: string;
    wx: number;
    wz: number;
    shirtColor: string;
    skinColor: string;
    hatColor: string;
  }> = [
    // Zona 2: Explorer Ridge (Y = 18)
    {
      id: 'bot_ranger_kai',
      name: 'Ranger Kai',
      wx: -33,
      wz: -287,
      shirtColor: '#16A34A',
      skinColor: '#FDBA74',
      hatColor: '#78350F',
    },
    {
      id: 'bot_captain_zara',
      name: 'Captain Zara',
      wx: 34,
      wz: -412,
      shirtColor: '#0284C7',
      skinColor: '#FED7AA',
      hatColor: '#1E3A8A',
    },
    {
      id: 'bot_botanist_lina',
      name: 'Botanist Lina',
      wx: -36,
      wz: -385,
      shirtColor: '#10B981',
      skinColor: '#FDE68A',
      hatColor: '#065F46',
    },
    {
      id: 'bot_river_tono',
      name: 'River Guide Tono',
      wx: 12,
      wz: -312,
      shirtColor: '#0EA5E9',
      skinColor: '#FDBA74',
      hatColor: '#0369A1',
    },
    // Zona 3: Adventurer Tech Plaza (Y = 42)
    {
      id: 'bot_tech_aria',
      name: 'Tech Aria',
      wx: -20,
      wz: -658,
      shirtColor: '#06B6D4',
      skinColor: '#FFEDD5',
      hatColor: '#0F172A',
    },
    {
      id: 'bot_prof_pixel',
      name: 'Prof. Pixel',
      wx: 26,
      wz: -746,
      shirtColor: '#3B82F6',
      skinColor: '#E2E8F0',
      hatColor: '#38BDF8',
    },
    {
      id: 'bot_engineer_ken',
      name: 'Engineer Ken',
      wx: -22,
      wz: -604,
      shirtColor: '#6366F1',
      skinColor: '#FED7AA',
      hatColor: '#312E81',
    },
    {
      id: 'bot_stylist_nia',
      name: 'Stylist Nia',
      wx: 24,
      wz: -618,
      shirtColor: '#EC4899',
      skinColor: '#FFEDD5',
      hatColor: '#9D174D',
    },
    // Zona 4: PRO Golden Citadel (Y = 75)
    {
      id: 'bot_guard_aurelia',
      name: 'Captain Aurelia',
      wx: -15,
      wz: -904,
      shirtColor: '#F59E0B',
      skinColor: '#FED7AA',
      hatColor: '#FEF08A',
    },
    {
      id: 'bot_sage_orion',
      name: 'Grand Sage Orion',
      wx: 18,
      wz: -1036,
      shirtColor: '#EAB308',
      skinColor: '#FDBA74',
      hatColor: '#FFFFFF',
    },
    {
      id: 'bot_archivist_lyra',
      name: 'Archivist Lyra',
      wx: -30,
      wz: -968,
      shirtColor: '#A855F7',
      skinColor: '#FFEDD5',
      hatColor: '#FDE047',
    },
    {
      id: 'bot_herald_atlas',
      name: 'Herald Atlas',
      wx: 32,
      wz: -968,
      shirtColor: '#D97706',
      skinColor: '#FDBA74',
      hatColor: '#FEF9C3',
    },
  ];

  return defs.map((d) => {
    const g = worldToGame(d.wx, d.wz, 'outside');
    return {
      id: d.id,
      name: d.name,
      x: g.x,
      y: g.y,
      homeX: g.x,
      homeY: g.y,
      tx: g.x + 20,
      ty: g.y + 12,
      shirtColor: d.shirtColor,
      skinColor: d.skinColor,
      hatColor: d.hatColor,
      isMissionNPC: false,
      isMoving: true,
      walkPhase: 0,
      wait: 0.6,
      yaw: 0,
    };
  });
}
