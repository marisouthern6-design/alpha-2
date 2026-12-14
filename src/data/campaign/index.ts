import type { SagaId, StoryMissionDef, SagaDef, CharacterEpisodeDef, MeridianLoreDef, CampaignEndingDef, PostGameContractDef } from './types';
import { SAGAS_PROLOGUE_TO_3, MISSIONS_PROLOGUE_TO_3 } from './prologueAndSagas1to3';
import { SAGAS_4_TO_6, MISSIONS_4_TO_6 } from './sagas4to6';
import { SAGAS_7_TO_10, MISSIONS_7_TO_10 } from './sagas7to10';
import { CHARACTER_EPISODES } from './characterEpisodes';
import {
  CAMPAIGN_ENDINGS,
  MERIDIAN_LORE_ENTRIES,
  POSTGAME_CONTRACTS,
} from './postGameCampaign';

export * from './types';
export { CHARACTER_EPISODES, CAMPAIGN_ENDINGS, MERIDIAN_LORE_ENTRIES, POSTGAME_CONTRACTS };

export const ALL_SAGAS: SagaDef[] = [
  ...SAGAS_PROLOGUE_TO_3,
  ...SAGAS_4_TO_6,
  ...SAGAS_7_TO_10,
].sort((a, b) => a.order - b.order);

export const ALL_MAIN_MISSIONS: StoryMissionDef[] = [
  ...MISSIONS_PROLOGUE_TO_3,
  ...MISSIONS_4_TO_6,
  ...MISSIONS_7_TO_10,
].sort((a, b) => a.order - b.order);

export const SAGA_BY_ID: Record<SagaId, SagaDef> = Object.fromEntries(
  ALL_SAGAS.map((s) => [s.id, s])
) as Record<SagaId, SagaDef>;

export const MISSION_BY_ID: Record<string, StoryMissionDef> = Object.fromEntries(
  ALL_MAIN_MISSIONS.map((m) => [m.id, m])
);

export const EPISODE_BY_ID: Record<string, CharacterEpisodeDef> = Object.fromEntries(
  CHARACTER_EPISODES.map((e) => [e.id, e])
);

export const LORE_BY_ID: Record<string, MeridianLoreDef> = Object.fromEntries(
  MERIDIAN_LORE_ENTRIES.map((l) => [l.id, l])
);

export const POSTGAME_BY_ID: Record<string, PostGameContractDef> = Object.fromEntries(
  POSTGAME_CONTRACTS.map((p) => [p.id, p])
);

export function getSagaOrder(sagaId?: string): number {
  if (!sagaId) return 0;
  return SAGA_BY_ID[sagaId as SagaId]?.order ?? 0;
}
