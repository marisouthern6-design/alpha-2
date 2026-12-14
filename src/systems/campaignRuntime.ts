import type {
  CampaignEndingId,
  DialogueChoice,
  DialogueNode,
  GameMap,
  MapId,
  NpcDefinition,
  SaveData,
} from '../types/game';
import {
  EPISODE_BY_ID,
  MISSION_BY_ID,
  type CharacterEpisodeDef,
  type StoryMissionDef,
} from '../data/campaign';
import { getCurrentMission } from './storyMissionSystem';

/**
 * Finds a safe, non-solid walkable tile near target (x,y) on a GameMap
 * for dynamic story NPC placement.
 */
export function findWalkableSpotNear(
  map: GameMap,
  tx: number,
  ty: number,
  isSolidTile: (t: string) => boolean
): { x: number; y: number } {
  const blocked = (x: number, y: number): boolean => {
    if (x < 1 || y < 1 || x >= map.width - 1 || y >= map.height - 1) return true;
    const tile = map.tiles[y]?.[x];
    if (!tile || isSolidTile(tile)) return true;
    if (map.props.some((pr) => pr.solid && pr.x === x && pr.y === y)) return true;
    if (
      map.structures.some((st) =>
        st.solidRects.some(
          (r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h
        )
      )
    ) {
      return true;
    }
    if (map.warps.some((w) => w.x === x && w.y === y)) return true;
    return false;
  };

  for (let radius = 0; radius <= 6; radius++) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const cx = tx + dx;
        const cy = ty + dy;
        if (!blocked(cx, cy)) return { x: cx, y: cy };
      }
    }
  }
  return { x: map.defaultSpawn.x, y: map.defaultSpawn.y };
}

/**
 * Checks whether a dynamic story NPC override should move or spawn an NPC on `mapId`
 * for the currently active mission.
 */
export function getStoryNpcPlacementOverride(
  npcId: string,
  mapId: MapId,
  save?: SaveData
): { placeHere: boolean } {
  if (!save) return { placeHere: false };
  const activeMission = getCurrentMission(save);
  const isReplay = save.story?.replayingMissionId === activeMission.id;
  if (
    activeMission.locationMapId === mapId &&
    activeMission.keyNpcId === npcId &&
    (isReplay || !save.story?.completedMissionIds?.includes(activeMission.id))
  ) {
    return { placeHere: true };
  }
  if (save.story?.activeCharacterEpisodeId) {
    const ep = EPISODE_BY_ID[save.story.activeCharacterEpisodeId];
    if (ep && ep.characterId === npcId && ep.locationMapId === mapId) {
      return { placeHere: true };
    }
  }
  return { placeHere: false };
}

function checkConditionalNote(
  note: StoryMissionDef['conditionalNote'],
  save: SaveData
): boolean {
  if (!note) return false;
  if (note.flagKey !== undefined) {
    const val = save.story?.decisionFlags?.[note.flagKey] ?? save.flags[note.flagKey];
    if (note.flagValue !== undefined) {
      if (val !== note.flagValue) return false;
    } else if (!val) {
      return false;
    }
  }
  if (note.minBondNpc) {
    const bond =
      save.npcBonds?.[note.minBondNpc.npcId]?.friendship ??
      save.relationships[note.minBondNpc.npcId] ??
      0;
    if (bond < note.minBondNpc.value) return false;
  }
  return true;
}

/**
 * Converts any authored StoryMissionDef (across Prologue + Sagas 1..10) into a
 * playable branching DialogueNode map.
 */
export function buildMissionDialogueNodes(
  mission: StoryMissionDef,
  save: SaveData,
  npcLookup: (id: string) => NpcDefinition | undefined
): { entryNodeId: string; map: Record<string, DialogueNode> } {
  const nodes: Record<string, DialogueNode> = {};
  const baseNodes = mission.introDialogue.length > 0
    ? mission.introDialogue
    : [
        {
          id: `${mission.id}_fallback`,
          speaker: npcLookup(mission.keyNpcId)?.name ?? 'Narrator',
          speakerRole: 'system' as const,
          text: `${mission.title}: ${mission.objective}`,
        },
      ];

  const tailIds: string[] = [];
  for (let i = 0; i < baseNodes.length; i++) {
    const n = baseNodes[i];
    const nextN = baseNodes[i + 1];
    nodes[n.id] = {
      ...n,
      nextId: nextN ? nextN.id : undefined,
    };
    tailIds.push(n.id);
  }

  let lastId = tailIds[tailIds.length - 1];

  // Append conditional affinity/branch note if qualified
  if (mission.conditionalNote && checkConditionalNote(mission.conditionalNote, save)) {
    const condId = `${mission.id}_cond_note`;
    nodes[lastId] = { ...nodes[lastId], nextId: condId };
    nodes[condId] = {
      id: condId,
      speaker: npcLookup(mission.keyNpcId)?.name ?? 'Ally',
      speakerRole: npcLookup(mission.keyNpcId)?.role ?? 'system',
      portraitId: mission.keyNpcId,
      expression: 'happy',
      text: mission.conditionalNote.text,
    };
    lastId = condId;
  }

  // Handle Prologue Entrance Exam mission cleanly
  if (mission.id === 'prologue_05' && !save.flags?.entrance_exam_passed) {
    const examNodeId = `${mission.id}_exam_prompt`;
    nodes[lastId] = { ...nodes[lastId], nextId: examNodeId };
    nodes[examNodeId] = {
      id: examNodeId,
      speaker: 'Dr. Vellian Crowler',
      speakerRole: 'faculty',
      portraitId: 'crowler',
      text: 'Step to the podium when you are ready for your Written & Practical Entrance Exam!',
      choices: [
        {
          label: 'Begin Entrance Examination Now',
          nextId: null,
          effect: { openEntranceExam: true },
        },
        {
          label: 'Prepare First',
          nextId: null,
        },
      ],
    };
    return { entryNodeId: tailIds[0], map: nodes };
  }

  // Handle Duel / Boss / Tournament / Tag Duel missions
  const isDuelMission =
    Boolean(mission.opponentId) &&
    (mission.kind === 'duel' ||
      mission.kind === 'tag_duel' ||
      mission.kind === 'boss_duel' ||
      mission.kind === 'tournament');

  if (isDuelMission && mission.opponentId) {
    const oppName = npcLookup(mission.opponentId)?.name ?? mission.opponentId;
    const promptId = `${mission.id}_duel_prompt`;
    nodes[lastId] = { ...nodes[lastId], nextId: promptId };
    nodes[promptId] = {
      id: promptId,
      speaker: oppName,
      speakerRole: npcLookup(mission.opponentId)?.role ?? 'system',
      portraitId: mission.opponentId,
      expression: 'determined',
      text:
        mission.kind === 'boss_duel'
          ? `[BOSS DUEL — ${mission.title}] Your moves stand outside the model. Let the Duel Disk decide right here!`
          : `[STORY DUEL — ${mission.title}] Draw your opening five and show me who you really are, {player}!`,
      choices: [
        {
          label: `Duel ${oppName} Now!`,
          nextId: null,
          effect: {
            ...(mission.partnerNpcId ? { setTagPartner: mission.partnerNpcId } : {}),
            launchStoryDuel: mission.opponentId,
          },
        },
        {
          label: 'Edit Deck / Prepare First',
          nextId: null,
        },
      ],
    };
    return { entryNodeId: tailIds[0], map: nodes };
  }

  // Handle Branching Choice Missions (including Saga 10 Part V Final Core Decision)
  if (mission.branchChoices && mission.branchChoices.length > 0) {
    const choicePromptId = `${mission.id}_branch_prompt`;
    nodes[lastId] = { ...nodes[lastId], nextId: choicePromptId };
    const choices: DialogueChoice[] = mission.branchChoices.map((bc) => {
      const outcomeId = `${mission.id}_after_${bc.id}`;
      const chosenEnding = bc.decisionFlags.chosen_ending as CampaignEndingId | undefined;
      nodes[outcomeId] = {
        id: outcomeId,
        speaker: 'Story Choice Recorded',
        speakerRole: 'system',
        text: `${bc.consequenceHint}`,
        effect: {
          recordDecision: bc.decisionFlags,
          completeMissionChoice: { missionId: mission.id, choiceId: bc.id },
          ...(chosenEnding ? { triggerCampaignEnding: chosenEnding } : {}),
          ...(mission.rewardLoreId ? { unlockLore: mission.rewardLoreId } : {}),
        },
        nextId: null,
      };
      return {
        label: bc.label,
        nextId: outcomeId,
      };
    });

    nodes[choicePromptId] = {
      id: choicePromptId,
      speaker: npcLookup(mission.keyNpcId)?.name ?? 'Decision',
      speakerRole: npcLookup(mission.keyNpcId)?.role ?? 'system',
      portraitId: mission.keyNpcId,
      text: `${mission.objective}`,
      choices,
    };
    return { entryNodeId: tailIds[0], map: nodes };
  }

  // Handle Story Scene / Investigation / Puzzle / Infiltration missions
  const resolveId = `${mission.id}_resolve`;
  const isFinale = mission.id === 'saga10_08';
  const endingToTrigger = (save.story?.decisionFlags?.chosen_ending ??
    save.story?.endingId ??
    'liberation_unbound') as CampaignEndingId;

  if (isFinale) {
    const finaleEchoId = `${mission.id}_ending_echo`;
    const bondOf = (id: string) =>
      save.npcBonds?.[id]?.friendship ?? save.relationships?.[id] ?? 0;
    const endingSpeech: Record<
      CampaignEndingId,
      { speaker: string; role: DialogueNode['speakerRole']; portrait?: string; line: string }
    > = {
      liberation_unbound: {
        speaker: 'Jaden Yuki',
        role: 'slifer',
        portrait: 'jaden',
        line:
          bondOf('jaden') >= 20 || bondOf('yugi_passenger') >= 20
            ? 'Every last Crown of Null relay is dismantled! Even Yugi sent his grin from Domino Station—dueling belongs to open hands and wild hearts again, {player}!'
            : 'Crown of Null is history! Every duelist across the Academy and regional piers can finally draw without someone writing their script!',
      },
      synthesis_reconciled: {
        speaker: 'Renji Takamine',
        role: 'staff',
        portrait: 'renji',
        line:
          bondOf('renji') >= 20 || bondOf('bastion') >= 20
            ? 'Every control override is purged, {player}. Bastion and I published the open Year-Zero diagnostics under full student oversight—healing without coercion, just as Meridian first meant!'
            : 'Control locks purged cleanly—only transparent, strictly optional training diagnostics remain under Bastion’s Academy review.',
      },
      bastion_covenant: {
        speaker: 'Alexis Rhodes',
        role: 'obelisk',
        portrait: 'alexis',
        line:
          bondOf('alexis') >= 20 || bondOf('zane') >= 20
            ? 'Zane, Darius, Soraia, and our Academy guardians co-signed the Unbound Covenant charter this morning, {player}. No syndicate will seize that power again!'
            : 'The Core stands sealed behind the Covenant Guard—uniting Duel Academy and regional champions under shared accountability!',
      },
    };
    const picked = endingSpeech[endingToTrigger] ?? endingSpeech.liberation_unbound;
    nodes[lastId] = { ...nodes[lastId], nextId: finaleEchoId };
    nodes[finaleEchoId] = {
      id: finaleEchoId,
      speaker: picked.speaker,
      speakerRole: picked.role,
      portraitId: picked.portrait,
      expression: 'happy',
      text: picked.line,
      nextId: resolveId,
    };
  } else {
    nodes[lastId] = { ...nodes[lastId], nextId: resolveId };
  }

  nodes[resolveId] = {
    id: resolveId,
    speaker: npcLookup(mission.keyNpcId)?.name ?? 'Narrator',
    speakerRole: npcLookup(mission.keyNpcId)?.role ?? 'system',
    portraitId: mission.keyNpcId,
    expression: 'happy',
    text: isFinale
      ? endingToTrigger === 'synthesis_reconciled'
        ? 'Dawn breaks across Duel Academy Island. With transparent tools aiding recovery and full human freedom intact, Academy Legacy awaits!'
        : endingToTrigger === 'bastion_covenant'
          ? 'Dawn breaks across Duel Academy Island. United under the Covenant of the Unbound, every duelist steps boldly into Academy Legacy!'
          : 'Dawn breaks across Duel Academy Island. Unchained from predictive control, everyone stands ready for an unscripted future!'
      : `Objective Cleared: ${mission.summary}`,
    effect: {
      completeMission: mission.id,
      ...(mission.rewardLoreId ? { unlockLore: mission.rewardLoreId } : {}),
      ...(isFinale ? { triggerCampaignEnding: endingToTrigger } : {}),
    },
    nextId: null,
  };

  return { entryNodeId: tailIds[0], map: nodes };
}

/**
 * Converts any authored CharacterEpisodeDef into a playable DialogueNode map.
 */
export function buildCharacterEpisodeDialogueNodes(
  ep: CharacterEpisodeDef,
  npcLookup: (id: string) => NpcDefinition | undefined
): { entryNodeId: string; map: Record<string, DialogueNode> } {
  const nodes: Record<string, DialogueNode> = {};
  const scenes = ep.scenes.length > 0
    ? ep.scenes
    : [
        {
          id: `${ep.id}_scene_0`,
          speaker: ep.characterName,
          speakerRole: npcLookup(ep.characterId)?.role ?? ('staff' as const),
          text: ep.synopsis,
        },
      ];

  for (let i = 0; i < scenes.length; i++) {
    const s = scenes[i];
    const nextS = scenes[i + 1];
    nodes[s.id] = {
      ...s,
      nextId: nextS ? nextS.id : undefined,
      ...(i === 0 ? { effect: { ...(s.effect ?? {}), startCharacterEpisode: ep.id } } : {}),
    };
  }

  const lastSceneId = scenes[scenes.length - 1].id;
  if (ep.opponentId) {
    const duelNodeId = `${ep.id}_duel_prompt`;
    nodes[lastSceneId] = { ...nodes[lastSceneId], nextId: duelNodeId };
    nodes[duelNodeId] = {
      id: duelNodeId,
      speaker: ep.characterName,
      speakerRole: npcLookup(ep.characterId)?.role ?? 'staff',
      portraitId: ep.characterId,
      expression: 'happy',
      text: `[CHARACTER EPISODE: ${ep.title}] Ready for our match, {player}?`,
      choices: [
        {
          label: `Start Episode Duel vs ${ep.characterName}`,
          nextId: null,
          effect: {
            startCharacterEpisode: ep.id,
            launchStoryDuel: ep.opponentId,
          },
        },
        {
          label: 'Maybe Later',
          nextId: null,
        },
      ],
    };
  } else {
    const doneNodeId = `${ep.id}_done`;
    nodes[lastSceneId] = { ...nodes[lastSceneId], nextId: doneNodeId };
    nodes[doneNodeId] = {
      id: doneNodeId,
      speaker: ep.characterName,
      speakerRole: npcLookup(ep.characterId)?.role ?? 'staff',
      portraitId: ep.characterId,
      expression: 'happy',
      text: ep.completionQuote,
      effect: {
        completeCharacterEpisode: ep.id,
      },
      nextId: null,
    };
  }

  return { entryNodeId: scenes[0].id, map: nodes };
}

/**
 * Helper to inject a [STORY MISSION] or [EPISODE] choice ahead of an NPC's regular menu,
 * OR launch the story scene directly for story-specific encounters.
 */
export function resolveNpcDialogueWithCampaign(
  npc: NpcDefinition,
  baseEntryId: string,
  mapId: MapId,
  save: SaveData,
  npcLookup: (id: string) => NpcDefinition | undefined
): { entryNodeId: string; map: Record<string, DialogueNode> } {
  const activeMission = getCurrentMission(save);
  const activeEp = save.story?.activeCharacterEpisodeId
    ? EPISODE_BY_ID[save.story.activeCharacterEpisodeId]
    : undefined;

  const isEpisodeMatch =
    Boolean(activeEp) &&
    activeEp!.characterId === npc.id &&
    (activeEp!.locationMapId === mapId || activeEp!.opponentId === npc.id);

  if (isEpisodeMatch && activeEp) {
    return buildCharacterEpisodeDialogueNodes(activeEp, npcLookup);
  }

  const isReplay = save.story?.replayingMissionId === activeMission.id;
  const isMissionMatch =
    (isReplay || !save.story?.completedMissionIds?.includes(activeMission.id)) &&
    activeMission.keyNpcId === npc.id &&
    (activeMission.locationMapId === mapId || mapId === activeMission.locationMapId);

  if (isMissionMatch) {
    const storyPack = buildMissionDialogueNodes(activeMission, save, npcLookup);
    // Story-only / non-campus-service NPCs go straight into the story beat!
    const serviceNpcs = new Set([
      'crowler',
      'banner',
      'dorothy',
      'celeste',
      'fontaine',
      'sheppard',
      'librarian_aria',
      'harbor_scout',
    ]);
    if (!serviceNpcs.has(npc.id) || mapId === 'moving_train_car' || mapId === 'moving_train_lounge') {
      return storyPack;
    }

    // For faculty/shop NPCs, prepend a clean prompt letting players do the Story beat OR normal Academy services
    const gateId = `__story_gate_${activeMission.id}`;
    const mergedMap: Record<string, DialogueNode> = {
      ...npc.dialogue,
      ...storyPack.map,
      [gateId]: {
        id: gateId,
        speaker: npc.name,
        speakerRole: npc.role,
        portraitId: npc.id,
        expression: 'determined',
        text: `${activeMission.title}: ${activeMission.objective}`,
        choices: [
          {
            label: `[STORY] ${activeMission.title}`,
            nextId: storyPack.entryNodeId,
          },
          {
            label: `Regular ${npc.name} Options`,
            nextId: baseEntryId,
          },
        ],
      },
    };
    return { entryNodeId: gateId, map: mergedMap };
  }

  return { entryNodeId: baseEntryId, map: npc.dialogue };
}

export function getMissionDialogueById(
  missionId: string,
  save: SaveData,
  npcLookup: (id: string) => NpcDefinition | undefined
): { entryNodeId: string; map: Record<string, DialogueNode>; npcId: string } | null {
  const mission = MISSION_BY_ID[missionId];
  if (!mission) return null;
  const pack = buildMissionDialogueNodes(mission, save, npcLookup);
  return { ...pack, npcId: mission.keyNpcId };
}
