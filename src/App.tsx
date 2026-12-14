import { useCallback, useEffect, useState } from 'react';
import { TitleScreen } from './components/TitleScreen';
import { CharacterCreator } from './components/CharacterCreator';
import { OverworldView } from './components/OverworldView';
import { EndlessMode } from './components/EndlessMode';
import { OnlineHub } from './components/OnlineHub';
import { DeckBuilder } from './components/DeckBuilder';
import { BoardEditorModal } from './components/BoardEditorModal';
import { audio } from './audio/sfx';
import { getOverworldTrackForLocation } from './audio/soundtrack';
import type { StartupStage } from './engine/startupRenderer';
import { DEFAULT_APPEARANCE } from './data/appearance';
import { getMap } from './data/maps';
import type { BoardConfig } from './data/duelBoards';
import type { DeckDefinition } from './data/tcgCards';
import { loadAudioPreferences, saveAudioPreferences } from './systems/audioPreferences';
import { getValidatedActiveBoard, loadActiveBoardConfig } from './systems/boardStorage';
import {
  createOrUpdateCanonicalCharacter,
  ensureCanonicalFromExisting,
  saveCanonicalBoard,
} from './systems/canonicalCharacter';
import {
  loadCustomDecks,
  saveCustomDecks,
  saveOnlineAvatar,
  setActiveDeckId,
  type OnlineAvatarRecord,
} from './systems/modeStorage';
import { AUTO_SLOT, createNewSave, getMostRecentSave, saveToSlot } from './systems/saveSystem';
import type { CharacterAppearance, GameSettings, SaveData, ScreenMode } from './types/game';

type CreatorContext =
  | 'new_story'
  | 'edit_canonical'
  | 'edit_story_mirror'
  | 'edit_online_avatar';

export default function App() {
  const [screen, setScreen] = useState<ScreenMode>('TITLE');
  const [titleInitialStage, setTitleInitialStage] = useState<StartupStage>('BOOT_CREDIT');
  const [activeSave, setActiveSave] = useState<SaveData | null>(null);
  const [creatorContext, setCreatorContext] = useState<CreatorContext>('new_story');
  const [editingOnlineAvatar, setEditingOnlineAvatar] = useState<OnlineAvatarRecord | null>(null);
  const [deckBuilderOpen, setDeckBuilderOpen] = useState(false);
  const [deckBuilderInitialView, setDeckBuilderInitialView] = useState<'deck' | 'album'>('deck');
  const [boardEditorOpen, setBoardEditorOpen] = useState(false);

  const [bgmEnabled, setBgmEnabled] = useState<boolean>(() => loadAudioPreferences().bgmEnabled);
  const [boardConfig, setBoardConfig] = useState<BoardConfig>(() => loadActiveBoardConfig());

  useEffect(() => {
    const prefs = loadAudioPreferences();
    audio.configure({
      bgmEnabled: prefs.bgmEnabled,
      sfxEnabled: prefs.sfxEnabled,
      bgmVolume: prefs.bgmVolume,
      sfxVolume: prefs.sfxVolume,
    });
  }, []);

  const syncSettingsPatch = useCallback(
    (patch: Partial<GameSettings>) => {
      if (patch.bgmEnabled !== undefined) {
        setBgmEnabled(patch.bgmEnabled);
      }
      audio.configure({
        bgmEnabled: patch.bgmEnabled,
        sfxEnabled: patch.sfxEnabled,
        bgmVolume: patch.bgmVolume,
        sfxVolume: patch.sfxVolume,
      });
      setActiveSave((prev) => {
        if (!prev) return prev;
        const next: SaveData = {
          ...prev,
          settings: { ...prev.settings, ...patch },
        };
        saveToSlot(AUTO_SLOT, next);
        return next;
      });
    },
    []
  );

  const handleToggleBgm = useCallback(() => {
    const prefs = loadAudioPreferences();
    const nextEnabled = !prefs.bgmEnabled;
    saveAudioPreferences({ ...prefs, bgmEnabled: nextEnabled });
    syncSettingsPatch({ bgmEnabled: nextEnabled });
  }, [syncSettingsPatch]);

  const enterOverworldWithSave = useCallback((save: SaveData) => {
    setActiveSave(save);
    setScreen('OVERWORLD');
    const map = getMap(save.position.mapId);
    audio.startBgm(
      getOverworldTrackForLocation(
        save.position.mapId,
        map.isInterior,
        save.settings.timeOfDay
      )
    );
  }, []);

  const returnToTitleMenu = useCallback(() => {
    setTitleInitialStage('MAIN_MENU');
    setScreen('TITLE');
    audio.startBgm('anime_skys_the_limit');
  }, []);

  const canonical = ensureCanonicalFromExisting();
  const resolvedPlayerName =
    activeSave?.player.name ?? canonical?.name ?? getMostRecentSave()?.player.name ?? 'Ren';
  const resolvedAppearance: CharacterAppearance =
    activeSave?.player.appearance ??
    canonical?.appearance ??
    getMostRecentSave()?.player.appearance ??
    DEFAULT_APPEARANCE;

  return (
    <div className="w-full h-full overflow-hidden">
      {screen === 'TITLE' && (
        <TitleScreen
          initialStage={titleInitialStage}
          bgmEnabled={bgmEnabled}
          onToggleBgm={handleToggleBgm}
          onUpdateSettings={syncSettingsPatch}
          onNewGame={() => {
            setCreatorContext('new_story');
            setScreen('CHARACTER_CREATOR');
          }}
          onContinue={enterOverworldWithSave}
          onOpenCharacter={() => {
            setCreatorContext('edit_canonical');
            setScreen('CHARACTER_CREATOR');
          }}
          onOpenEndless={() => {
            setScreen('ENDLESS');
          }}
          onOpenOnline={() => {
            setScreen('ONLINE_HUB');
          }}
          onOpenDeckBuilder={() => {
            setDeckBuilderInitialView('deck');
            setDeckBuilderOpen(true);
          }}
          onOpenCollection={() => {
            setDeckBuilderInitialView('album');
            setDeckBuilderOpen(true);
          }}
          onOpenBoardEditor={() => {
            setBoardEditorOpen(true);
          }}
        />
      )}

      {screen === 'CHARACTER_CREATOR' && (
        <CharacterCreator
          initialName={
            creatorContext === 'new_story'
              ? canonical?.name ?? 'Ren'
              : creatorContext === 'edit_online_avatar'
                ? editingOnlineAvatar?.name ?? canonical?.name ?? 'Ren'
                : resolvedPlayerName
          }
          initialAppearance={
            creatorContext === 'new_story'
              ? canonical?.appearance ?? DEFAULT_APPEARANCE
              : creatorContext === 'edit_online_avatar'
                ? editingOnlineAvatar?.appearance ?? canonical?.appearance ?? DEFAULT_APPEARANCE
                : resolvedAppearance
          }
          activeSaveForUnlocks={activeSave ?? getMostRecentSave()}
          isEditingExisting={creatorContext !== 'new_story'}
          onCancel={() => {
            if (creatorContext === 'edit_story_mirror' && activeSave) {
              setScreen('OVERWORLD');
            } else if (creatorContext === 'edit_online_avatar') {
              setScreen('ONLINE_HUB');
            } else {
              returnToTitleMenu();
            }
          }}
          onConfirm={(
            name: string,
            appearance: CharacterAppearance,
            starterDeckId?: string,
            customStartingDeck?: DeckDefinition | null
          ) => {
            if (creatorContext === 'new_story') {
              if (customStartingDeck) {
                const existingDecks = loadCustomDecks();
                const filtered = existingDecks.filter((d) => d.id !== customStartingDeck.id);
                saveCustomDecks([customStartingDeck, ...filtered]);
                setActiveDeckId(customStartingDeck.id);
              } else if (starterDeckId) {
                setActiveDeckId(starterDeckId);
              }
              const fresh = createNewSave(
                name,
                appearance,
                AUTO_SLOT,
                starterDeckId ?? 'starter_hero',
                customStartingDeck
              );
              const saved = saveToSlot(AUTO_SLOT, fresh);
              enterOverworldWithSave(saved);
            } else if (creatorContext === 'edit_story_mirror' && activeSave) {
              createOrUpdateCanonicalCharacter(name, appearance);
              const updated = saveToSlot(AUTO_SLOT, {
                ...activeSave,
                player: {
                  ...activeSave.player,
                  name,
                  appearance,
                },
              });
              setActiveSave(updated);
              setScreen('OVERWORLD');
            } else if (creatorContext === 'edit_online_avatar') {
              saveOnlineAvatar(name, appearance, editingOnlineAvatar);
              setScreen('ONLINE_HUB');
            } else {
              createOrUpdateCanonicalCharacter(name, appearance);
              if (activeSave) {
                const updated = saveToSlot(AUTO_SLOT, {
                  ...activeSave,
                  player: {
                    ...activeSave.player,
                    name,
                    appearance,
                  },
                });
                setActiveSave(updated);
              }
              returnToTitleMenu();
            }
          }}
        />
      )}

      {screen === 'OVERWORLD' && activeSave && (
        <OverworldView
          save={activeSave}
          onSaveChange={(next) => setActiveSave(next)}
          onOpenMirror={() => {
            setCreatorContext('edit_story_mirror');
            setScreen('CHARACTER_CREATOR');
          }}
          onOpenDeckBuilder={() => {
            setDeckBuilderInitialView('deck');
            setDeckBuilderOpen(true);
          }}
          onOpenBoardEditor={() => setBoardEditorOpen(true)}
          playerBoardConfig={getValidatedActiveBoard(activeSave)}
          onReturnToTitle={returnToTitleMenu}
        />
      )}

      {screen === 'ENDLESS' && (
        <EndlessMode
          playerName={resolvedPlayerName}
          playerAppearance={resolvedAppearance}
          playerBoardConfig={boardConfig}
          onExit={returnToTitleMenu}
          onOpenDeckBuilder={() => {
            setDeckBuilderInitialView('deck');
            setDeckBuilderOpen(true);
          }}
          onOpenBoardEditor={() => setBoardEditorOpen(true)}
        />
      )}

      {screen === 'ONLINE_HUB' && (
        <OnlineHub
          onCreateOrEditAvatar={(existing) => {
            setEditingOnlineAvatar(existing);
            setCreatorContext('edit_online_avatar');
            setScreen('CHARACTER_CREATOR');
          }}
          onOpenDeckBuilder={() => {
            setDeckBuilderInitialView('deck');
            setDeckBuilderOpen(true);
          }}
          onOpenBoardEditor={() => setBoardEditorOpen(true)}
          onExit={returnToTitleMenu}
        />
      )}

      {deckBuilderOpen && (
        <DeckBuilder
          save={activeSave ?? getMostRecentSave()}
          initialView={deckBuilderInitialView}
          onClose={() => setDeckBuilderOpen(false)}
          onOpenBoardEditor={() => {
            setDeckBuilderOpen(false);
            setBoardEditorOpen(true);
          }}
        />
      )}

      {boardEditorOpen && (
        <BoardEditorModal
          save={activeSave ?? getMostRecentSave()}
          onSaveChange={(next) => setActiveSave(next)}
          onClose={() => {
            setBoardConfig(loadActiveBoardConfig());
            setBoardEditorOpen(false);
          }}
          onBoardEquipped={(cfg) => {
            setBoardConfig(cfg);
            saveCanonicalBoard(cfg);
          }}
        />
      )}
    </div>
  );
}
