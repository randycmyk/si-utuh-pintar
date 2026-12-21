import * as THREE from 'three';
import {
  BUILDINGS,
  EAST_PIER,
  INTERIOR_ROOMS,
  WORLD_ITEM_SPAWNS,
  WORLD_QUESTS,
} from '../data/world';
import { getNextActiveMission } from '../data/missions';
import { isDailyMainMissionLimitReached } from '../data/regions';
import {
  AnimalEntity,
  InteractTarget,
  MainMissionDef,
  NPCEntity,
  PersistedGameState,
  ZoneId,
} from '../types/game';
import { gameToWorld, getWalkableGroundY, worldToGame } from './terrain';
import { createMissionBadgeTexture, Label3DMeta } from './textures';
import { getLocalPlayer } from '../utils/storage';
import { getPlotDoorWorldPos, RESIDENTIAL_HOUSE_PLOTS } from './remoteHouses';

export interface ActiveMissionTarget {
  /** Unique ownerId matching an entity's regular 3D nameplate ownerId (if any) so we avoid duplicate labels */
  ownerId: string | null;
  /** Display name rendered inside "[MISI] <label>" */
  label: string;
  /** Zone where the target exists right now */
  zone: ZoneId;
  /** Canonical 2D game coordinates */
  x: number;
  y: number;
  /** Height above ground where the "[MISI]" badge and golden "!" sit */
  headHeight: number;
  /** Ground glowing ring radius */
  ringRadius: number;
  /** Interaction type that advances/completes this target */
  actionType: InteractTarget['type'];
  /** Specific key to match against an InteractTarget */
  matchKey: string;
}

function getBuildingDoorTarget(
  buildingId: Exclude<ZoneId, 'outside'>,
  labelOverride?: string,
): ActiveMissionTarget {
  const b = BUILDINGS.find((item) => item.id === buildingId) ?? BUILDINGS[0];
  return {
    ownerId: `building_${b.id}`,
    label: labelOverride ?? b.nameEn,
    zone: 'outside',
    x: b.doorX,
    y: b.doorY,
    headHeight: 3.1,
    ringRadius: 1.5,
    actionType: 'enter_building',
    matchKey: b.id,
  };
}

function getLocalPlotDoorTarget(
  localPlayerDisplayName: string,
  localAssignedPlotIndex: number,
  labelOverride?: string,
): ActiveMissionTarget {
  const plot =
    RESIDENTIAL_HOUSE_PLOTS[
      Math.max(0, Math.min(RESIDENTIAL_HOUSE_PLOTS.length - 1, localAssignedPlotIndex))
    ] ?? RESIDENTIAL_HOUSE_PLOTS[0];
  const doorWorld = getPlotDoorWorldPos(plot);
  const doorGame = worldToGame(doorWorld.doorWx, doorWorld.doorWz, 'outside');
  return {
    ownerId: `plot_house_${plot.id}`,
    label: labelOverride ?? `${localPlayerDisplayName}'s House (Plot #${plot.plotNumber})`,
    zone: 'outside',
    x: doorGame.x,
    y: doorGame.y,
    headHeight: 3.1,
    ringRadius: 1.5,
    actionType: 'enter_building',
    matchKey: 'house',
  };
}

function getExitDoorTarget(zone: Exclude<ZoneId, 'outside'>): ActiveMissionTarget {
  const room = INTERIOR_ROOMS[zone];
  return {
    ownerId: `exit_${zone}`,
    label: 'Exit Door',
    zone,
    x: room.exitX,
    y: room.exitY,
    headHeight: 2.1,
    ringRadius: 1.45,
    actionType: 'exit_building',
    matchKey: 'exit',
  };
}

function getOfficerBobTarget(missionNPC: NPCEntity, labelOverride?: string): ActiveMissionTarget {
  return {
    ownerId: 'npc_officer_bob',
    label: labelOverride ?? missionNPC.name,
    zone: 'outside',
    x: missionNPC.x,
    y: missionNPC.y,
    headHeight: 2.78,
    ringRadius: 1.15,
    actionType: 'mission_npc',
    matchKey: 'officer_bob',
  };
}

function getPickupTarget(
  state: PersistedGameState,
  itemId: 'wrench' | 'apple' | 'blue_book',
  zone: ZoneId,
  label: string,
): ActiveMissionTarget | null {
  const worldItem = state.worldItems?.find(
    (w) => w.itemId === itemId && w.originZone === zone && w.heldByPlayerId === null,
  );
  if (worldItem) {
    return {
      ownerId: `pickup_${zone}_${itemId}`,
      label,
      zone,
      x: worldItem.originPosition.x,
      y: worldItem.originPosition.y,
      headHeight: 1.85,
      ringRadius: 0.95,
      actionType: 'pickup_item',
      matchKey: itemId,
    };
  }
  const spawn = WORLD_ITEM_SPAWNS.find((s) => s.itemId === itemId && s.zone === zone);
  if (!spawn) return null;
  return {
    ownerId: `pickup_${zone}_${itemId}`,
    label,
    zone,
    x: spawn.x,
    y: spawn.y,
    headHeight: 1.85,
    ringRadius: 0.95,
    actionType: 'pickup_item',
    matchKey: itemId,
  };
}

function resolveMainMissionTarget(
  mission: MainMissionDef,
  state: PersistedGameState,
  missionNPC: NPCEntity,
  animals: AnimalEntity[],
  roamingBots: NPCEntity[],
  localAssignedPlotIndex: number,
): ActiveMissionTarget | null {
  const localPlayer = getLocalPlayer(state);
  const currentZone = localPlayer.currentZone;

  // A. Vocabulary Quiz / Grammar Word Blocks / Dialogue Roleplay -> target specific NPC
  if (
    mission.actionKind === 'vocab_quiz' ||
    mission.actionKind === 'word_blocks' ||
    mission.actionKind === 'dialogue_roleplay'
  ) {
    // Companion Until hovers directly beside player — no far-away beacon needed
    if (mission.npcId === 'until_companion') {
      return null;
    }
    if (currentZone !== 'outside') {
      return getExitDoorTarget(currentZone);
    }
    if (mission.npcId === 'officer_bob') {
      return getOfficerBobTarget(missionNPC, `#${mission.id} ${missionNPC.name}`);
    }
    const bot = roamingBots.find((b) => b.id === mission.npcId);
    if (bot) {
      const botKey = bot.id ?? mission.npcId;
      return {
        ownerId: `npc_${botKey}`,
        label: `#${mission.id} ${mission.npcName}`,
        zone: 'outside',
        x: bot.x,
        y: bot.y,
        headHeight: 2.72,
        ringRadius: 1.15,
        actionType: 'roaming_npc',
        matchKey: botKey,
      };
    }
    return null;
  }

  // B. 3D World Activity Missions
  if (mission.actionKind === 'world_activity' && mission.activityConfig) {
    const act = mission.activityConfig;

    if (
      act.activityType === 'fish_at_pier' ||
      act.activityType === 'water_plants' ||
      act.activityType === 'visit_landmark' ||
      act.activityType === 'sit_bench'
    ) {
      if (currentZone !== 'outside') {
        return getExitDoorTarget(currentZone);
      }
      let gx = act.spotX;
      let gy = act.spotY;
      if ((gx === undefined || gy === undefined) && act.spotWx !== undefined && act.spotWz !== undefined) {
        const gp = worldToGame(act.spotWx, act.spotWz, 'outside');
        gx = gp.x;
        gy = gp.y;
      }
      if (gx !== undefined && gy !== undefined) {
        return {
          ownerId: `world_activity_${mission.id}`,
          label: `#${mission.id} ${(act.landmarkName ?? act.actionLabel)}`,
          zone: 'outside',
          x: gx,
          y: gy,
          headHeight: 2.45,
          ringRadius: 1.5,
          actionType: 'world_activity_spot',
          matchKey: String(mission.id),
        };
      }
      return null;
    }

    if (act.activityType === 'ride_vehicle') {
      if (currentZone !== 'outside') {
        return getExitDoorTarget(currentZone);
      }
      const vid = act.vehicleId ?? 'bicycle';
      const pos = state.vehiclePositions[vid];
      if (!pos) return null;
      return {
        ownerId: `vehicle_${vid}`,
        label: `#${mission.id} ${(act.landmarkName ?? act.actionLabel)}`,
        zone: 'outside',
        x: pos.x,
        y: pos.y,
        headHeight: 2.05,
        ringRadius: 1.3,
        actionType: 'ride_vehicle',
        matchKey: vid,
      };
    }

    if (act.activityType === 'interact_animal') {
      if (currentZone !== 'outside') {
        return getExitDoorTarget(currentZone);
      }
      const animal = animals.find((a) => a.id === act.animalId);
      if (!animal) return null;
      return {
        ownerId: `animal_${animal.id}`,
        label: `#${mission.id} ${(act.landmarkName ?? act.actionLabel)}`,
        zone: 'outside',
        x: animal.x,
        y: animal.y,
        headHeight: 2.35,
        ringRadius: 1.25,
        actionType: 'animal',
        matchKey: animal.id,
      };
    }

    if (act.activityType === 'inspect_furniture') {
      const targetBuilding = act.buildingZone ?? 'school';
      if (currentZone === targetBuilding) {
        const room = INTERIOR_ROOMS[targetBuilding];
        const furn = room.furniture[0];
        if (!furn) return null;
        return {
          ownerId: `furn_${furn.id}`,
          label: `#${mission.id} ${furn.nameEn}`,
          zone: targetBuilding,
          x: furn.x + furn.w * 0.5,
          y: furn.y + furn.h * 0.5,
          headHeight: 2.05,
          ringRadius: 1.15,
          actionType: 'furniture',
          matchKey: furn.id,
        };
      }
      if (currentZone === 'outside') {
        if (targetBuilding === 'house') {
          return getLocalPlotDoorTarget(
            localPlayer.displayName,
            localAssignedPlotIndex,
            `#${mission.id} ${(act.landmarkName ?? act.actionLabel)}`,
          );
        }
        return getBuildingDoorTarget(targetBuilding, `#${mission.id} ${(act.landmarkName ?? act.actionLabel)}`);
      }
      return getExitDoorTarget(currentZone);
    }
  }

  // C. Social Action Missions
  if (mission.actionKind === 'social_action' && mission.socialConfig) {
    const soc = mission.socialConfig;
    if (soc.socialType === 'visit_house') {
      if (currentZone === 'outside') {
        return getLocalPlotDoorTarget(
          localPlayer.displayName,
          localAssignedPlotIndex,
          `#${mission.id} Visit House`,
        );
      }
      if (currentZone !== 'house') {
        return getExitDoorTarget(currentZone);
      }
      return null;
    }

    if ((soc.socialType === 'emote_wave' || soc.socialType === 'emote_cheer') && currentZone === 'outside') {
      if (mission.npcId !== 'until_companion') {
        if (mission.npcId === 'officer_bob') {
          return getOfficerBobTarget(missionNPC, `#${mission.id} ${soc.actionLabel}`);
        }
        const bot = roamingBots.find((b) => b.id === mission.npcId);
        if (bot) {
          const botKey = bot.id ?? mission.npcId;
          return {
            ownerId: `npc_${botKey}`,
            label: `#${mission.id} ${soc.actionLabel}`,
            zone: 'outside',
            x: bot.x,
            y: bot.y,
            headHeight: 2.72,
            ringRadius: 1.15,
            actionType: 'roaming_npc',
            matchKey: botKey,
          };
        }
      }
    }

    // try_shop_item, send_chat, pet_until are triggered directly via UI or Until — no misleading Bob beacon!
    return null;
  }

  return null;
}

/**
 * Global Active Mission Target Resolver (works across all 4 Rank Regions, Unique Missions 1..100, and World Quests):
 * Automatically follows the local player's current objective — whether it's a zone specialist NPC,
 * a 3D World Activity spot (pier, garden, landmark, bench), a rideable vehicle, an animal, or a building.
 */
export function resolveActiveMissionTarget(
  state: PersistedGameState,
  missionNPC: NPCEntity,
  animals: AnimalEntity[],
  localAssignedPlotIndex = 0,
  roamingBots: NPCEntity[] = [],
): ActiveMissionTarget | null {
  const localPlayer = getLocalPlayer(state);
  const heldItem = localPlayer.heldItem;
  const currentZone = localPlayer.currentZone;
  const ridingVehicle = localPlayer.ridingVehicle;
  const done = (id: string) => state.completedWorldQuests.includes(id as never);

  // 1. Active in-hand / active-vehicle World Quest step takes immediate contextual priority
  if (heldItem === 'wrench' && !done('wrench_to_bob')) {
    if (currentZone !== 'outside') return getExitDoorTarget(currentZone);
    return getOfficerBobTarget(missionNPC);
  }

  if (heldItem === 'apple' && !done('apple_to_teacher')) {
    if (currentZone === 'school') {
      const teacher = INTERIOR_ROOMS.school.npc!;
      return {
        ownerId: 'npc_teacher',
        label: teacher.name,
        zone: 'school',
        x: teacher.x,
        y: teacher.y,
        headHeight: 2.78,
        ringRadius: 1.15,
        actionType: 'interior_npc',
        matchKey: 'teacher',
      };
    }
    if (currentZone !== 'outside') return getExitDoorTarget(currentZone);
    return getBuildingDoorTarget('school', 'Smart School (Ms. Clara)');
  }

  if (heldItem === 'blue_book' && !done('book_to_market')) {
    if (currentZone === 'market') {
      const luna = INTERIOR_ROOMS.market.npc!;
      return {
        ownerId: 'npc_shopkeeper',
        label: luna.name,
        zone: 'market',
        x: luna.x,
        y: luna.y,
        headHeight: 2.78,
        ringRadius: 1.15,
        actionType: 'interior_npc',
        matchKey: 'shopkeeper',
      };
    }
    if (currentZone !== 'outside') return getExitDoorTarget(currentZone);
    return getBuildingDoorTarget('market', 'Town Market (Luna)');
  }

  if (heldItem === 'apple' && !done('feed_horse_apple')) {
    if (currentZone !== 'outside') return getExitDoorTarget(currentZone);
    const horse = animals.find((a) => a.id === 'horse');
    if (horse) {
      return {
        ownerId: 'animal_horse',
        label: 'Horse',
        zone: 'outside',
        x: horse.x,
        y: horse.y,
        headHeight: 2.8,
        ringRadius: 1.35,
        actionType: 'animal',
        matchKey: 'horse',
      };
    }
  }

  if (currentZone === 'outside' && ridingVehicle === 'bicycle' && !done('bike_to_school')) {
    return getBuildingDoorTarget('school', 'Smart School');
  }

  if (currentZone === 'outside' && ridingVehicle === 'boat' && !done('boat_to_east_island')) {
    return {
      ownerId: 'pier_east',
      label: 'East Island Pier',
      zone: 'outside',
      x: EAST_PIER.x + EAST_PIER.w / 2,
      y: EAST_PIER.y + EAST_PIER.h / 2,
      headHeight: 2.2,
      ringRadius: 1.65,
      actionType: 'ride_vehicle',
      matchKey: 'boat',
    };
  }

  // 2. Active Unique Main Mission (1..100 — NO modulo, routed to its exact NPC / Landmark / Activity!)
  // Once today's 10/10 Main Mission daily quota is complete, pause Main Mission routing until midnight reset
  // so players can enjoy World Quests, exploration, and social hangouts without speedrunning an entire Rank in one day.
  if (!isDailyMainMissionLimitReached(state.dailyCount, state.dailyDate)) {
    const activeMainMission = getNextActiveMission(state.completedMissionIds ?? []);
    if (activeMainMission) {
      return resolveMainMissionTarget(
        activeMainMission,
        state,
        missionNPC,
        animals,
        roamingBots,
        localAssignedPlotIndex,
      );
    }
  }

  // 3. After Daily 10/10 Main Missions (or all 100 complete), guide local player through remaining World Quests
  const nextQuest = WORLD_QUESTS.find((q) => !done(q.id));
  if (!nextQuest) {
    return null;
  }

  if (nextQuest.id === 'wrench_to_bob') {
    if (currentZone === 'house') {
      return getPickupTarget(state, 'wrench', 'house', 'Wrench');
    }
    if (currentZone === 'outside') {
      return getLocalPlotDoorTarget(localPlayer.displayName, localAssignedPlotIndex);
    }
    return getExitDoorTarget(currentZone);
  }

  if (nextQuest.id === 'apple_to_teacher') {
    if (currentZone === 'market') {
      return getPickupTarget(state, 'apple', 'market', 'Apple');
    }
    return currentZone === 'outside'
      ? getBuildingDoorTarget('market', 'Town Market')
      : getExitDoorTarget(currentZone);
  }

  if (nextQuest.id === 'bike_to_school') {
    if (currentZone !== 'outside') return getExitDoorTarget(currentZone);
    return {
      ownerId: 'vehicle_bicycle',
      label: 'Bicycle',
      zone: 'outside',
      x: state.vehiclePositions.bicycle.x,
      y: state.vehiclePositions.bicycle.y,
      headHeight: 2.05,
      ringRadius: 1.2,
      actionType: 'ride_vehicle',
      matchKey: 'bicycle',
    };
  }

  if (nextQuest.id === 'boat_to_east_island') {
    if (currentZone !== 'outside') return getExitDoorTarget(currentZone);
    return {
      ownerId: 'vehicle_boat',
      label: 'Wooden Boat',
      zone: 'outside',
      x: state.vehiclePositions.boat.x,
      y: state.vehiclePositions.boat.y,
      headHeight: 1.85,
      ringRadius: 1.45,
      actionType: 'ride_vehicle',
      matchKey: 'boat',
    };
  }

  if (nextQuest.id === 'feed_horse_apple') {
    if (currentZone !== 'outside') return getExitDoorTarget(currentZone);
    return getPickupTarget(state, 'apple', 'outside', 'Apple');
  }

  if (nextQuest.id === 'book_to_market') {
    if (currentZone === 'school') {
      return getPickupTarget(state, 'blue_book', 'school', 'Blue Book');
    }
    return currentZone === 'outside'
      ? getBuildingDoorTarget('school', 'Smart School')
      : getExitDoorTarget(currentZone);
  }

  return null;
}

/**
 * Determines whether a proximity InteractTarget represents a Primary Mission / Active Quest action
 * (gold/emerald pulsing "MISI UTAMA" button) vs a normal free-exploration interaction (calm neutral button).
 */
export function isTargetMissionAction(
  target: InteractTarget,
  activeMission: ActiveMissionTarget | null,
  state: PersistedGameState,
): boolean {
  const localPlayer = getLocalPlayer(state);
  const heldItem = localPlayer.heldItem;
  const currentZone = localPlayer.currentZone;

  // Delivering active quest items to Officer Bob, interior NPCs, or Horse
  if (
    target.type === 'mission_npc' &&
    heldItem === 'wrench' &&
    !state.completedWorldQuests.includes('wrench_to_bob')
  ) {
    return true;
  }

  if (
    target.type === 'interior_npc' &&
    ((target.npcId === 'teacher' &&
      heldItem === 'apple' &&
      !state.completedWorldQuests.includes('apple_to_teacher')) ||
      (target.npcId === 'shopkeeper' &&
        heldItem === 'blue_book' &&
        !state.completedWorldQuests.includes('book_to_market')))
  ) {
    return true;
  }

  if (
    target.type === 'animal' &&
    target.animalId === 'horse' &&
    heldItem === 'apple' &&
    !state.completedWorldQuests.includes('feed_horse_apple')
  ) {
    return true;
  }

  // Match directly against the currently active 3D Mission Beacon target!
  if (!activeMission || activeMission.zone !== currentZone) return false;
  if (target.type !== activeMission.actionType) return false;

  if (target.type === 'mission_npc') return activeMission.matchKey === 'officer_bob';
  if (target.type === 'roaming_npc') return target.npcId === activeMission.matchKey;
  if (target.type === 'world_activity_spot') {
    return String(target.missionId) === activeMission.matchKey;
  }
  if (target.type === 'enter_building') return target.zone === activeMission.matchKey;
  if (target.type === 'exit_building') return activeMission.matchKey === 'exit';
  if (target.type === 'pickup_item') return target.itemId === activeMission.matchKey;
  if (target.type === 'ride_vehicle') return target.vehicleId === activeMission.matchKey;
  if (target.type === 'animal') return target.animalId === activeMission.matchKey;
  if (target.type === 'interior_npc') return target.npcId === activeMission.matchKey;
  if (target.type === 'furniture') return true;

  return false;
}

/* ==================== GLOBAL 3D MISSION BEACON RIG ==================== */
export interface GlobalMissionBeaconRig {
  root: THREE.Group;
  exclamationGroup: THREE.Group;
  badgeSprite: THREE.Sprite;
  innerRing: THREE.Mesh;
  outerRing: THREE.Mesh;
  groundDisc: THREE.Mesh;
  currentBadgeLabel: string;
  dispose: () => void;
}

export function createGlobalMissionBeacon(): GlobalMissionBeaconRig {
  const root = new THREE.Group();
  root.visible = false;

  // 1. Glowing Golden Ground Target Ring (Inner Solid Ring + Pulsing Outer Halo + Warm Disc)
  const innerRingMat = new THREE.MeshBasicMaterial({
    color: '#FACC15',
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const innerRing = new THREE.Mesh(new THREE.RingGeometry(0.84, 1.04, 32), innerRingMat);
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.08;
  innerRing.renderOrder = 2;

  const outerRingMat = new THREE.MeshBasicMaterial({
    color: '#FEF08A',
    transparent: true,
    opacity: 0.6,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const outerRing = new THREE.Mesh(new THREE.RingGeometry(1.06, 1.24, 32), outerRingMat);
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.07;
  outerRing.renderOrder = 2;

  const groundDiscMat = new THREE.MeshBasicMaterial({
    color: '#F59E0B',
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const groundDisc = new THREE.Mesh(new THREE.CircleGeometry(0.86, 28), groundDiscMat);
  groundDisc.rotation.x = -Math.PI / 2;
  groundDisc.position.y = 0.06;
  groundDisc.renderOrder = 1;

  root.add(groundDisc, innerRing, outerRing);

  // 2. Gold-Framed "[MISI] Nama Target" Badge (zoom-locked via labelMeta)
  const initialBadge = createMissionBadgeTexture('Officer Bob');
  const badgeMat = new THREE.SpriteMaterial({
    map: initialBadge.texture,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const badgeSprite = new THREE.Sprite(badgeMat);
  badgeSprite.renderOrder = 6;
  const badgeMeta: Label3DMeta = {
    kind: 'mission',
    aspect: initialBadge.aspect,
    screenSize: 0.043,
    showRadius: Infinity,
    hiddenByDefault: false,
    ownerId: null,
  };
  badgeSprite.userData.labelMeta = badgeMeta;
  root.add(badgeSprite);

  // 3. 3D Glowing Golden Exclamation Mark ("!") spinning & bouncing above the badge
  const exclamationGroup = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#FACC15',
    emissive: '#F59E0B',
    emissiveIntensity: 0.9,
    roughness: 0.18,
    metalness: 0.72,
  });
  const highlightGoldMat = new THREE.MeshStandardMaterial({
    color: '#FEF08A',
    emissive: '#FACC15',
    emissiveIntensity: 1.0,
    roughness: 0.15,
    metalness: 0.5,
  });

  // Tapered upper bar of "!"
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.10, 0.72, 8), goldMat);
  bar.position.y = 0.42;
  // Glowing lower dot of "!"
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 10), highlightGoldMat);
  dot.position.y = -0.14;
  // Subtle rotating golden aura ring around the "!"
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.038, 8, 20),
    new THREE.MeshBasicMaterial({
      color: '#FEF08A',
      transparent: true,
      opacity: 0.65,
    }),
  );
  halo.position.y = 0.28;
  exclamationGroup.add(bar, dot, halo);
  root.add(exclamationGroup);

  return {
    root,
    exclamationGroup,
    badgeSprite,
    innerRing,
    outerRing,
    groundDisc,
    currentBadgeLabel: 'Officer Bob',
    dispose: () => {
      root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = (obj as THREE.Mesh | THREE.Sprite).material;
        if (mat && !Array.isArray(mat)) {
          if ('map' in mat && mat.map) (mat.map as THREE.Texture).dispose();
          mat.dispose();
        }
      });
    },
  };
}

export function updateGlobalMissionBeacon(
  beacon: GlobalMissionBeaconRig,
  target: ActiveMissionTarget | null,
  currentZone: ZoneId,
  timeSec: number,
  dialogOpen: boolean,
): void {
  if (!target || target.zone !== currentZone || dialogOpen) {
    beacon.root.visible = false;
    return;
  }

  beacon.root.visible = true;

  // Refresh "[MISI] Nama Target" badge texture only when target label changes
  if (beacon.currentBadgeLabel !== target.label) {
    beacon.currentBadgeLabel = target.label;
    const mat = beacon.badgeSprite.material as THREE.SpriteMaterial;
    if (mat.map) mat.map.dispose();
    const nextBadge = createMissionBadgeTexture(target.label);
    mat.map = nextBadge.texture;
    mat.needsUpdate = true;
    const meta = beacon.badgeSprite.userData.labelMeta as Label3DMeta;
    meta.aspect = nextBadge.aspect;
  }

  const wp = gameToWorld(target.x, target.y, currentZone);
  const groundY = currentZone === 'outside' ? getWalkableGroundY(wp.x, wp.z, false) : 0;
  beacon.root.position.set(wp.x, groundY, wp.z);

  // Position gold-framed "[MISI]" badge right above target's head
  beacon.badgeSprite.position.set(0, target.headHeight, 0);

  // Animate 3D Golden "!" bouncing & gently rotating right above the badge
  const bounce = Math.sin(timeSec * 4.4) * 0.2;
  beacon.exclamationGroup.position.set(0, target.headHeight + 0.88 + bounce, 0);
  beacon.exclamationGroup.rotation.y = timeSec * 1.9;

  // Animate pulsing golden ground target ring
  const pulse = (timeSec * 0.95) % 1;
  const rBase = target.ringRadius;
  const innerPulse = 1 + Math.sin(timeSec * 4.2) * 0.06;
  beacon.innerRing.scale.setScalar(rBase * innerPulse);
  beacon.groundDisc.scale.setScalar(rBase * innerPulse);
  beacon.outerRing.scale.setScalar(rBase * (1.0 + pulse * 0.45));
  (beacon.outerRing.material as THREE.MeshBasicMaterial).opacity = (1 - pulse) * 0.72;
}
