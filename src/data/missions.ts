import {
  MainMissionDef,
  MissionCategory,
  MissionSet,
  WorldRegionId,
} from '../types/game';
import { NOOB_MISSIONS } from './missionsRankNoob';
import { EXPLORER_MISSIONS } from './missionsRankExplorer';
import { ADVENTURER_MISSIONS } from './missionsRankAdventurer';
import { PRO_MISSIONS } from './missionsRankPro';

/**
 * Complete 100% unique 100-Mission curriculum across all 4 Ranks (NOOB 1–25, EXPLORER 26–50,
 * ADVENTURER 51–75, PRO 76–100). Zero modulo recycling, zero duplicate prompts,
 * balanced 5-category rotation per Rank, and spread across diverse NPCs & 3D world activities.
 */
export const MAIN_MISSIONS: MainMissionDef[] = [
  ...NOOB_MISSIONS,
  ...EXPLORER_MISSIONS,
  ...ADVENTURER_MISSIONS,
  ...PRO_MISSIONS,
];

export interface MissionCategoryStyle {
  label: string;
  labelId: string;
  shortTag: string;
  badgeClass: string;
  accentHex: string;
}

export const MISSION_CATEGORY_META: Record<MissionCategory, MissionCategoryStyle> = {
  Vocabulary: {
    label: 'Vocabulary',
    labelId: 'Kosakata',
    shortTag: '[Vocabulary]',
    badgeClass: 'bg-sky-500/20 text-sky-200 border-sky-400/50',
    accentHex: '#38BDF8',
  },
  Grammar: {
    label: 'Grammar',
    labelId: 'Susun Kalimat',
    shortTag: '[Grammar]',
    badgeClass: 'bg-violet-500/20 text-violet-200 border-violet-400/50',
    accentHex: '#A78BFA',
  },
  Dialogue: {
    label: 'Dialogue',
    labelId: 'Dialog Interaktif',
    shortTag: '[Dialogue]',
    badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50',
    accentHex: '#34D399',
  },
  'World Activity': {
    label: 'World Activity',
    labelId: 'Aktivitas Dunia 3D',
    shortTag: '[World Activity]',
    badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/50',
    accentHex: '#FBBF24',
  },
  Social: {
    label: 'Social',
    labelId: 'Aksi Sosial',
    shortTag: '[Social]',
    badgeClass: 'bg-pink-500/20 text-pink-200 border-pink-400/50',
    accentHex: '#F472B6',
  },
};

export function getMissionById(id: number): MainMissionDef | null {
  if (!Number.isFinite(id) || id < 1 || id > MAIN_MISSIONS.length) return null;
  return MAIN_MISSIONS.find((m) => m.id === id) ?? null;
}

/**
 * Returns the next uncompleted unique mission (1..100) without any modulo (%) looping.
 * Once all 100 missions are in `completedMissionIds`, returns null.
 */
export function getNextActiveMission(completedMissionIds: number[]): MainMissionDef | null {
  const doneSet = new Set(completedMissionIds);
  for (const mission of MAIN_MISSIONS) {
    if (!doneSet.has(mission.id)) {
      return mission;
    }
  }
  return null;
}

export function getMissionsByRank(rankIndex: 0 | 1 | 2 | 3): MainMissionDef[] {
  return MAIN_MISSIONS.filter((m) => m.rankIndex === rankIndex);
}

export function getMissionsByRegion(regionId: WorldRegionId): MainMissionDef[] {
  return MAIN_MISSIONS.filter((m) => m.regionId === regionId);
}

/**
 * Converts a quiz/grammar/dialogue MainMissionDef into the MissionSet shape used by DialogPanel.
 */
export function toMissionSet(mission: MainMissionDef): MissionSet {
  return {
    id: mission.id,
    title: mission.title,
    npcName: mission.npcName,
    category: mission.category,
    actionKind: mission.actionKind,
    npcVoice: mission.npcVoice,
    lessons: mission.lessons ?? [],
  };
}

export interface MissionValidationReport {
  valid: boolean;
  total: number;
  bobCount: number;
  categoryCountsByRank: Record<number, Record<MissionCategory, number>>;
  errors: string[];
}

/**
 * Automated uniqueness & distribution check across all 100 Main Missions.
 * Ensures zero duplicate titles, questions, instructions, or lesson prompts,
 * exact 5 missions per category per Rank, and Officer Bob capped at <= 5.
 */
export function validateUniqueMissions(): MissionValidationReport {
  const errors: string[] = [];
  const seenIds = new Set<number>();
  const seenTitles = new Set<string>();
  const seenQuestions = new Set<string>();
  const seenInstructions = new Set<string>();
  const seenLessonPrompts = new Set<string>();

  let bobCount = 0;
  const categoryCountsByRank: Record<number, Record<MissionCategory, number>> = {
    0: { Vocabulary: 0, Grammar: 0, Dialogue: 0, 'World Activity': 0, Social: 0 },
    1: { Vocabulary: 0, Grammar: 0, Dialogue: 0, 'World Activity': 0, Social: 0 },
    2: { Vocabulary: 0, Grammar: 0, Dialogue: 0, 'World Activity': 0, Social: 0 },
    3: { Vocabulary: 0, Grammar: 0, Dialogue: 0, 'World Activity': 0, Social: 0 },
  };

  if (MAIN_MISSIONS.length !== 100) {
    errors.push(`Expected 100 missions, found ${MAIN_MISSIONS.length}`);
  }

  for (let i = 0; i < MAIN_MISSIONS.length; i++) {
    const m = MAIN_MISSIONS[i];
    const expectedId = i + 1;
    if (m.id !== expectedId) {
      errors.push(`Index ${i} has id ${m.id}, expected ${expectedId}`);
    }
    if (seenIds.has(m.id)) errors.push(`Duplicate id: ${m.id}`);
    seenIds.add(m.id);

    const normTitle = m.title.trim().toLowerCase();
    if (seenTitles.has(normTitle)) errors.push(`Duplicate title at #${m.id}: "${m.title}"`);
    seenTitles.add(normTitle);

    const normQuestion = m.question.trim().toLowerCase();
    if (seenQuestions.has(normQuestion)) {
      errors.push(`Duplicate question at #${m.id}: "${m.question}"`);
    }
    seenQuestions.add(normQuestion);

    const normInstr = m.instruction.trim().toLowerCase();
    if (seenInstructions.has(normInstr)) {
      errors.push(`Duplicate instruction at #${m.id}: "${m.instruction}"`);
    }
    seenInstructions.add(normInstr);

    if (m.npcId === 'officer_bob') bobCount += 1;
    categoryCountsByRank[m.rankIndex][m.category] += 1;

    if (
      (m.actionKind === 'vocab_quiz' ||
        m.actionKind === 'word_blocks' ||
        m.actionKind === 'dialogue_roleplay') &&
      (!m.lessons || m.lessons.length === 0)
    ) {
      errors.push(`Mission #${m.id} (${m.actionKind}) is missing lessons`);
    }

    const isActionMission =
      m.actionKind === 'world_activity' || m.actionKind === 'social_action';
    const minExpectedSteps =
      m.rankIndex === 3
        ? isActionMission
          ? 3
          : 5
        : m.rankIndex === 2
          ? isActionMission
            ? 2
            : 4
          : m.rankIndex === 1
            ? isActionMission
              ? 2
              : 3
            : isActionMission
              ? 0
              : 1;
    if ((m.lessons?.length ?? 0) < minExpectedSteps) {
      errors.push(
        `Mission #${m.id} (Rank ${m.rankIndex} ${m.actionKind}) has ${m.lessons?.length ?? 0} steps (expected >= ${minExpectedSteps})`,
      );
    }

    if (m.lessons) {
      for (const lesson of m.lessons) {
        const normNpc = lesson.npc.trim().toLowerCase();
        if (seenLessonPrompts.has(normNpc)) {
          errors.push(`Duplicate lesson prompt at #${m.id}: "${lesson.npc}"`);
        }
        seenLessonPrompts.add(normNpc);
      }
    }
  }

  if (bobCount > 5) {
    errors.push(`Officer Bob has ${bobCount} missions (max allowed is 5)`);
  }

  for (const rankIdx of [0, 1, 2, 3]) {
    const counts = categoryCountsByRank[rankIdx];
    (Object.keys(counts) as MissionCategory[]).forEach((cat) => {
      if (counts[cat] !== 5) {
        errors.push(`Rank ${rankIdx} category "${cat}" has ${counts[cat]} missions (expected 5)`);
      }
    });
  }

  return {
    valid: errors.length === 0,
    total: MAIN_MISSIONS.length,
    bobCount,
    categoryCountsByRank,
    errors,
  };
}
