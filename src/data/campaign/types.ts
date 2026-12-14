import type {
  CampaignEndingId,
  DialogueNode,
  MapId,
  SaveData,
} from '../../types/game';

export type SagaId =
  | 'prologue'
  | 'saga_1'
  | 'saga_2'
  | 'saga_3'
  | 'saga_4'
  | 'saga_5'
  | 'saga_6'
  | 'saga_7'
  | 'saga_8'
  | 'saga_9'
  | 'saga_10';

export type MissionGameplayKind =
  | 'story_scene'
  | 'duel'
  | 'tag_duel'
  | 'investigation'
  | 'puzzle'
  | 'tournament'
  | 'infiltration'
  | 'boss_duel'
  | 'branch_choice';

export interface SagaDef {
  id: SagaId;
  order: number;
  label: string;
  title: string;
  subtitle: string;
  theme: string;
  legacyChapterMap: number; // 1..6 for legacy compatibility
  unlockSummary: string;
}

export interface MissionChoiceDef {
  id: string;
  label: string;
  consequenceHint: string;
  decisionFlags: Record<string, string | boolean | number>;
  bondAdjustments?: Record<string, number>;
  nextMissionId?: string;
}

export interface StoryMissionDef {
  id: string;
  sagaId: SagaId;
  order: number;
  title: string;
  subtitle: string;
  kind: MissionGameplayKind;
  locationMapId: MapId;
  locationLabel: string;
  keyNpcId: string;
  opponentId?: string;
  partnerNpcId?: string;
  objective: string;
  summary: string;
  /** Full authored narrative beats played when initiating/completing this mission */
  introDialogue: DialogueNode[];
  completionDialogue?: DialogueNode[];
  /** Optional branching choice presented at resolution of this mission */
  branchChoices?: MissionChoiceDef[];
  /** Explicit next mission ID unless overridden by branchChoices */
  nextMissionId?: string | null;
  /** Decision/bond check that alters dialogue flavor or ally availability */
  conditionalNote?: {
    flagKey?: string;
    flagValue?: string | boolean | number;
    minBondNpc?: { npcId: string; value: number };
    text: string;
  };
  /** Optional prerequisite flag (in addition to previous mission order) */
  requiredFlag?: string;
  /** Optional legacy chapter clear sync */
  setsLegacyFlag?: string;
  setsStoryChapter?: number;
  rewardDp: number;
  rewardRep: number;
  rewardCards?: Record<string, number>;
  rewardClothing?: string[];
  rewardTitle?: string;
  rewardLoreId?: string;
  replayable: boolean;
}

export interface CharacterEpisodeDef {
  id: string;
  characterId: string;
  characterName: string;
  roleLabel: string;
  title: string;
  subtitle: string;
  unlockAfterSaga: SagaId;
  minBond: number;
  locationMapId: MapId;
  locationLabel: string;
  kind: 'duel' | 'tag_duel' | 'investigation' | 'heart_to_heart';
  opponentId?: string;
  synopsis: string;
  scenes: DialogueNode[];
  completionQuote: string;
  downstreamImpact: string;
  decisionKey: string;
  rewardDp: number;
  rewardRep: number;
  rewardBond: number;
  rewardCards?: Record<string, number>;
  rewardClothing?: string[];
  rewardTitle?: string;
}

export interface MeridianLoreDef {
  id: string;
  code: string;
  title: string;
  category: 'research_log' | 'field_report' | 'witness_note' | 'archive_file';
  sagaSource: SagaId;
  author: string;
  body: string;
}

export interface CampaignEndingDef {
  id: CampaignEndingId;
  title: string;
  subtitle: string;
  themeColor: string;
  qualificationHint: string;
  isUnlockedByState: (save: SaveData) => boolean;
  climaxSummary: string;
  epilogueBeats: Array<{ speaker: string; text: string }>;
  characterFates: Array<{ character: string; role: string; outcome: string }>;
  worldStateImpact: string;
  rewardTitle: string;
  rewardCards: Record<string, number>;
  rewardDp: number;
  creditsTagline: string;
}

export interface PostGameContractDef {
  id: string;
  category:
    | 'grand_circuit'
    | 'rival_rematch'
    | 'legendary_hunt'
    | 'boss_challenge'
    | 'sanctuary_trial'
    | 'epilogue_bond';
  title: string;
  subtitle: string;
  locationMapId: MapId;
  locationLabel: string;
  opponentId: string;
  startingLp: number;
  difficulty: 'rival' | 'boss';
  description: string;
  unlockNote: string;
  rewardDp: number;
  rewardRep: number;
  rewardCards?: Record<string, number>;
  rewardTitle?: string;
}
