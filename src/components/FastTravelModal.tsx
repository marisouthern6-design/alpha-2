import { Compass, Lock, MapPin, Navigation, Sparkles, X } from 'lucide-react';
import type { MapId, SaveData } from '../types/game';
import { getMap } from '../data/maps';
import { SECRET_LOCATIONS } from '../data/explorationData';
import { ALL_EXPLORABLE_MAPS } from '../data/storyCampaign';
import { audio } from '../audio/sfx';

interface FastTravelModalProps {
  save: SaveData;
  onSelectDestination: (mapId: MapId) => void;
  onClose: () => void;
}

export function FastTravelModal({
  save,
  onSelectDestination,
  onClose,
}: FastTravelModalProps) {
  const visitedSet = new Set<MapId>(save.visitedMaps);
  const discoveredSet = new Set<string>(save.exploration?.discoveredLocations ?? []);
  const outdoorMaps = ALL_EXPLORABLE_MAPS.filter((id) => !getMap(id).isInterior);
  const interiorMaps = ALL_EXPLORABLE_MAPS.filter((id) => getMap(id).isInterior);

  const secretOnly = SECRET_LOCATIONS.filter((loc) => getMap(loc.mapId).isSecret);
  const discoveredSecretIds = secretOnly
    .map((loc) => loc.mapId)
    .filter((id) => visitedSet.has(id) || discoveredSet.has(id));

  const renderSection = (title: string, ids: MapId[], isSecretSection = false) => (
    <div>
      <div className="font-pixel text-[10px] text-[#1b3b66] uppercase tracking-wider mb-1.5">
        {title} ({ids.filter((id) => visitedSet.has(id) || discoveredSet.has(id)).length}/{ids.length}{' '}
        {isSecretSection ? 'Unlocked' : 'Visited'})
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {ids.map((id) => {
          const map = getMap(id);
          const visited = visitedSet.has(id) || discoveredSet.has(id);
          const isHere = save.position.mapId === id;
          return (
            <button
              key={id}
              disabled={!visited || isHere}
              onClick={() => {
                audio.confirm();
                onSelectDestination(id);
              }}
              className={`gba-btn text-left p-2.5 flex items-center justify-between gap-2 ${
                isHere
                  ? 'bg-[#fef7dd] border-[#a67a12] text-[#142342] cursor-default'
                  : visited
                    ? 'gba-btn-cream bg-[#efe9d4] hover:bg-[#e3ebfa] text-[#142342]'
                    : 'bg-[#e3dec9] border-[#94a3b8] text-[#64748b] opacity-65 cursor-not-allowed'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-bold truncate">
                  {visited ? (
                    <MapPin className={`w-3.5 h-3.5 shrink-0 ${isHere ? 'text-[#a67a12]' : 'text-[#26568f]'}`} />
                  ) : (
                    <Lock className="w-3.5 h-3.5 shrink-0 text-[#64748b]" />
                  )}
                  <span className="truncate">{map.name}</span>
                  {typeof map.floorNumber === 'number' && (
                    <span className="font-pixel text-[8px] px-1 py-0.5 bg-[#dbeafe] text-[#1e3a8a] border border-[#93c5fd] shrink-0">
                      {map.floorNumber < 0 ? `B${Math.abs(map.floorNumber)}` : `${map.floorNumber}F`}
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-[#4b5a75] truncate mt-0.5">
                  {visited ? map.subtitle : 'Explore on foot once to unlock Fast Travel'}
                </div>
              </div>
              <span
                className={`font-pixel text-[8px] px-1.5 py-0.5 border shrink-0 ${
                  isHere
                    ? 'bg-[#e8b931] text-[#142342] border-[#142342]'
                    : visited
                      ? 'bg-[#26568f] text-white border-[#142342]'
                      : 'bg-[#cbd5e1] text-[#475569] border-[#64748b]'
                }`}
              >
                {isHere ? 'HERE' : visited ? 'WARP' : 'LOCKED'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070c17]/80 p-3">
      <div className="gba-frame w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="gba-steel-header px-4 py-2.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <span className="gba-rivet" aria-hidden="true" />
            <Compass className="w-4 h-4 text-[#fff0a8]" />
            <h2 className="font-pixel text-xs sm:text-sm text-[#fff0a8]">
              KAIBACORP ISLAND FAST TRAVEL ({visitedSet.size}/{ALL_EXPLORABLE_MAPS.length + discoveredSecretIds.length})
            </h2>
          </div>
          <button
            onClick={() => {
              audio.cancel();
              onClose();
            }}
            className="gba-btn gba-btn-cream px-2 py-1 text-xs"
            aria-label="Close Fast Travel"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="bg-[#ebe4cb] border-b-2 border-[#96a4bd] text-xs text-[#142342] flex flex-wrap items-center justify-between gap-2 px-4 py-2 shrink-0">
          <span className="flex items-center gap-1.5 font-medium">
            <Navigation className="w-3.5 h-3.5 text-[#26568f] shrink-0" />
            Warp instantly to any outdoor zone, building, or discovered secret dungeon.
          </span>
          <span className="font-pixel text-[9px] text-[#15803d] flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> SECRETS: {discoveredSecretIds.length}/{secretOnly.length}
          </span>
        </div>

        <div className="overflow-y-auto p-4 space-y-3 flex-1 bg-[#f6f2e2]">
          {renderSection('Outdoor Districts & Landmarks', outdoorMaps)}
          {renderSection('Campus Buildings & Stadiums', interiorMaps)}
          {discoveredSecretIds.length > 0 ? (
            renderSection('Discovered Secret Locations & Dungeons', discoveredSecretIds, true)
          ) : (
            <div className="gba-inset border-dashed border-[#96a4bd] bg-[#efe9d4] p-3 text-xs text-[#4b5a75]">
              Undiscovered Secret Locations ({secretOnly.length} hidden across Duel Academy Island): check foggy tides at Southern Harbor, Spirit Cavern ruins, Abandoned Grounds, and Volcano Ridge at dusk.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
