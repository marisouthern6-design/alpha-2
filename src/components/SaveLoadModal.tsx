import { useRef, useState } from 'react';
import { Download, Trash2, Upload, X } from 'lucide-react';
import type { SaveData, SaveSlotSummary } from '../types/game';
import {
  deleteSlot,
  exportSaveJson,
  formatPlayTime,
  importSaveJson,
  listSaveSlots,
  saveToSlot,
} from '../systems/saveSystem';
import { getMap } from '../data/maps';
import { PortraitCanvas } from './PixelCanvas';
import { audio } from '../audio/sfx';

interface SaveLoadModalProps {
  mode: 'save' | 'load';
  currentSave?: SaveData;
  onClose: () => void;
  onLoad: (data: SaveData) => void;
  onSaved?: (slotId: string, saved: SaveData) => void;
}

export function SaveLoadModal({
  mode,
  currentSave,
  onClose,
  onLoad,
  onSaved,
}: SaveLoadModalProps) {
  const [slots, setSlots] = useState<SaveSlotSummary[]>(() => listSaveSlots());
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [confirmOverwrite, setConfirmOverwrite] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const refresh = () => setSlots(listSaveSlots());

  const handleSaveClick = (slot: SaveSlotSummary) => {
    if (!currentSave || slot.isAuto) return;
    if (!slot.empty && confirmOverwrite !== slot.slotId) {
      audio.cursor();
      setConfirmOverwrite(slot.slotId);
      setConfirmDelete(null);
      return;
    }
    const saved = saveToSlot(slot.slotId, currentSave);
    audio.saveChime();
    setConfirmOverwrite(null);
    setNotice(`Recorded progress to ${slot.slotId.replace('slot_', 'Slot ')}.`);
    refresh();
    onSaved?.(slot.slotId, saved);
  };

  const handleLoadClick = (slot: SaveSlotSummary) => {
    if (slot.empty || !slot.data) return;
    audio.confirm();
    onLoad(slot.data);
  };

  const handleDeleteClick = (slotId: string) => {
    if (confirmDelete !== slotId) {
      audio.cursor();
      setConfirmDelete(slotId);
      setConfirmOverwrite(null);
      return;
    }
    deleteSlot(slotId);
    audio.cancel();
    setConfirmDelete(null);
    setNotice('Save slot cleared.');
    refresh();
  };

  const handleExport = (data: SaveData) => {
    const json = exportSaveJson(data);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `duelist_unbound_${data.player.name.toLowerCase()}_${data.slotId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    audio.confirm();
    setNotice('JSON backup downloaded.');
  };

  const handleImportFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = importSaveJson(String(reader.result ?? ''));
      if (!parsed) {
        audio.cancel();
        setNotice('Invalid save file format.');
        return;
      }
      const saved = saveToSlot('slot_3', parsed);
      audio.saveChime();
      refresh();
      setNotice(`Imported "${saved.player.name}" into Slot 3.`);
    };
    reader.readAsText(file);
  };

  const formatTimestamp = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'save' ? 'Save Game' : 'Load Game'}
    >
      <div className="gba-frame w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* GX Blue-Steel Header */}
        <div className="gba-steel-header flex items-center justify-between px-4 py-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="gba-rivet" aria-hidden="true" />
            <div>
              <h2 className="font-pixel text-sm sm:text-base text-[#fff0a8]">
                {mode === 'save' ? 'SAVE GAME' : 'LOAD GAME'}
              </h2>
              <p className="text-[11px] text-sky-100/90">
                {mode === 'save'
                  ? 'Select a manual cartridge slot to save.'
                  : 'Select a saved file or import a JSON backup.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                handleImportFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="gba-btn gba-btn-cream flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-bold whitespace-nowrap"
              title="Import JSON backup into Slot 3"
            >
              <Upload className="w-3.5 h-3.5" />
              Import
            </button>
            <button
              onClick={() => {
                audio.cancel();
                onClose();
              }}
              className="p-1.5 text-white hover:text-[#fff0a8]"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Slot list */}
        <div className="p-4 sm:p-5 space-y-3 overflow-y-auto">
          {notice && (
            <div className="px-3 py-2 text-xs font-bold text-[#14532d] bg-[#dcfce7] border-2 border-[#15803d]">
              {notice}
            </div>
          )}

          {slots.map((slot) => {
            const label = slot.isAuto
              ? 'AUTO-SAVE'
              : `SLOT ${slot.slotId.replace('slot_', '')}`;
            const disabledInSaveMode = mode === 'save' && slot.isAuto;
            const d = slot.data;
            const mapName = d ? getMap(d.position.mapId).name : '';

            return (
              <div
                key={slot.slotId}
                className={`gba-inset flex items-center gap-3.5 p-3 transition-colors ${
                  disabledInSaveMode ? 'opacity-65' : 'hover:border-[#26568f]'
                }`}
              >
                <div className="w-16 h-16 shrink-0 border-2 border-[#142342] bg-[#0e1e38] flex items-center justify-center overflow-hidden">
                  {d ? (
                    <PortraitCanvas appearance={d.player.appearance} size={64} />
                  ) : (
                    <span className="font-pixel text-[9px] text-slate-400">EMPTY</span>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-[11px] text-[#4b5a75]">
                    <span className="font-pixel text-[10px] text-[#26568f] font-bold">
                      {label}
                    </span>
                    {d && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">{formatTimestamp(d.savedAt)}</span>
                      </>
                    )}
                  </div>
                  {d ? (
                    <>
                      <div className="font-pixel text-sm text-[#142342] truncate mt-0.5">
                        {d.player.name}
                      </div>
                      <div className="text-xs text-[#334155] truncate flex items-center gap-2 mt-0.5 font-medium">
                        <span>{mapName}</span>
                        <span aria-hidden="true" className="text-[#94a3b8]">·</span>
                        <span className="font-mono-num">{formatPlayTime(d.playTimeSeconds)}</span>
                        <span aria-hidden="true" className="text-[#94a3b8]">·</span>
                        <span className="font-mono-num">{d.player.reputation} Rep</span>
                        <span aria-hidden="true" className="text-[#94a3b8]">·</span>
                        <span className="font-mono-num text-[#a67a12] font-bold">{d.player.dp} DP</span>
                      </div>
                    </>
                  ) : (
                    <div className="text-xs text-[#64748b] mt-1">
                      {disabledInSaveMode
                        ? 'Updated automatically on map changes'
                        : 'No save data recorded'}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {mode === 'save' && !slot.isAuto && (
                    <button
                      onClick={() => handleSaveClick(slot)}
                      className={`gba-btn px-3 py-2 text-[11px] font-pixel whitespace-nowrap ${
                        confirmOverwrite === slot.slotId ? 'gba-btn-gold' : 'gba-btn-steel'
                      }`}
                    >
                      {confirmOverwrite === slot.slotId
                        ? 'CONFIRM'
                        : slot.empty
                          ? 'SAVE'
                          : 'OVERWRITE'}
                    </button>
                  )}

                  {mode === 'load' && !slot.empty && (
                    <button
                      onClick={() => handleLoadClick(slot)}
                      className="gba-btn gba-btn-gold px-3.5 py-2 text-[11px] font-pixel whitespace-nowrap"
                    >
                      LOAD
                    </button>
                  )}

                  {d && (
                    <>
                      <button
                        onClick={() => handleExport(d)}
                        className="gba-btn gba-btn-cream p-2"
                        title="Export JSON backup"
                        aria-label="Export backup"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteClick(slot.slotId)}
                        className={`gba-btn p-2 ${
                          confirmDelete === slot.slotId ? 'gba-btn-red' : 'gba-btn-cream text-[#b91c1c]'
                        }`}
                        title={
                          confirmDelete === slot.slotId
                            ? 'Click again to delete permanently'
                            : 'Delete save'
                        }
                        aria-label="Delete save"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
