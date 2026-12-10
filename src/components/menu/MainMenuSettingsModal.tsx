import React, { useState } from 'react';
import { useActiveCourse, useShowJaRomaji } from '../../courses/activeCourse';
import { getCourseCampaignLevels } from '../../courses/courseRegistry';
import { AudioVolumeControl } from '../AudioVolumeControl';
import { AccountSyncControl } from '../AccountSyncControl';
import { soundFX } from '../../utils/sound';
import { ClipboardPaste, Copy, Download, RotateCcw, Upload, Wrench, X } from 'lucide-react';

interface MainMenuSettingsModalProps {
  clearedCount: number;
  isMusicMuted: boolean;
  isSfxMuted: boolean;
  musicVolume: number;
  sfxVolume: number;
  backupFeedback: { ok: boolean; text: string } | null;
  manualBackupText: string | null;
  confirmingReset: boolean;
  onToggleMusicMute: () => void;
  onToggleSfxMute: () => void;
  onChangeMusicVolume: (volume: number) => void;
  onChangeSfxVolume: (volume: number) => void;
  onExportBackup: () => void;
  onCopyBackupCode: () => void;
  onDismissManualBackup: () => void;
  onTriggerImportBackup: () => void;
  onImportBackupText: (rawText: string) => boolean;
  onOpenPlaytest: () => void;
  onStartConfirmReset: () => void;
  onCancelConfirmReset: () => void;
  onConfirmReset: () => void;
  onClose: () => void;
}

export const MainMenuSettingsModal: React.FC<MainMenuSettingsModalProps> = ({
  clearedCount,
  isMusicMuted,
  isSfxMuted,
  musicVolume,
  sfxVolume,
  backupFeedback,
  manualBackupText,
  confirmingReset,
  onToggleMusicMute,
  onToggleSfxMute,
  onChangeMusicVolume,
  onChangeSfxVolume,
  onExportBackup,
  onCopyBackupCode,
  onDismissManualBackup,
  onTriggerImportBackup,
  onImportBackupText,
  onOpenPlaytest,
  onStartConfirmReset,
  onCancelConfirmReset,
  onConfirmReset,
  onClose,
}) => {
  const [activeCourse] = useActiveCourse();
  const [showJaRomaji, setShowJaRomaji] = useShowJaRomaji();
  const [pasteMode, setPasteMode] = useState(false);
  const [pasteValue, setPasteValue] = useState('');

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 z-50">
      <div className="max-w-[370px] sm:max-w-[520px] mobile-landscape:max-w-[560px] w-full cozy-slab-plum rounded-[22px] p-2 max-h-[94dvh] flex flex-col">
        <div className="cozy-slab-cream rounded-[16px] p-3 text-[#2A1824] space-y-2.5 overflow-y-auto">
          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-dashed border-[#DFCEB2]">
            <div>
              <h2 className="font-display font-bold text-base text-[#2A1824] leading-none">
                Audio &amp; Save Data
              </h2>
              <div className="text-[10px] font-mono font-bold text-[#694656] mt-0.5">
                Shifts Cleared: {clearedCount} / {getCourseCampaignLevels().length}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onClose();
              }}
              aria-label="Close settings"
              className="w-7 h-7 rounded-lg bg-gradient-to-b from-[#F7EFE2] to-[#E5D4B7] text-[#3D2432] shadow-[0_2px_0_#BEA986] flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex flex-col gap-2 mobile-landscape:grid mobile-landscape:grid-cols-12 mobile-landscape:gap-2.5 mobile-landscape:items-start">
            <div className="bg-[#F4EBD9] rounded-xl p-2 space-y-1.5 mobile-landscape:col-span-6">
              <AudioVolumeControl
                kind="music"
                variant="panel"
                volume={musicVolume}
                isMuted={isMusicMuted}
                onToggleMute={onToggleMusicMute}
                onChangeVolume={onChangeMusicVolume}
              />
              <AudioVolumeControl
                kind="sfx"
                variant="panel"
                volume={sfxVolume}
                isMuted={isSfxMuted}
                onToggleMute={onToggleSfxMute}
                onChangeVolume={onChangeSfxVolume}
              />
              {activeCourse === 'ja' && (
                <div className="flex items-center justify-between gap-2 pt-1.5 mt-1 border-t border-dashed border-[#DFCEB2]">
                  <span className="font-display font-bold text-xs text-[#2A1824]">
                    Romaji Hints (JA)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setShowJaRomaji(!showJaRomaji);
                    }}
                    className={`px-2.5 py-1 rounded-lg font-mono font-bold text-[11px] cursor-pointer transition-colors ${
                      showJaRomaji
                        ? 'bg-[#2B7A67] text-white shadow-[0_2px_0_#1A4E41]'
                        : 'bg-[#E5D4B7] text-[#5C3D4B] shadow-[0_2px_0_#BEA986]'
                    }`}
                  >
                    {showJaRomaji ? 'ON' : 'OFF'}
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-2 mobile-landscape:col-span-6">
              <AccountSyncControl variant="settings-card" />

              {backupFeedback && (
                <div
                  className={`text-[11px] font-display font-bold text-center px-2 py-1 rounded-lg ${
                    backupFeedback.ok
                      ? 'bg-[#E7F8F3] text-[#143D33]'
                      : 'bg-[#FCE8EC] text-rose-800'
                  }`}
                >
                  {backupFeedback.text}
                </div>
              )}

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setPasteMode(false);
                    onExportBackup();
                  }}
                  className="py-1.5 px-2.5 rounded-xl bg-gradient-to-b from-[#FFFDF7] to-[#EFE4D1] text-[#2A1824] shadow-[0_3px_0_#BEA986] active:translate-y-[1px] font-display font-bold text-[11px] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>Export Save</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setPasteMode(false);
                    onCopyBackupCode();
                  }}
                  className="py-1.5 px-2.5 rounded-xl bg-gradient-to-b from-[#FFFDF7] to-[#EFE4D1] text-[#2A1824] shadow-[0_3px_0_#BEA986] active:translate-y-[1px] font-display font-bold text-[11px] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5 shrink-0" />
                  <span>Copy Code</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setPasteMode(false);
                    onTriggerImportBackup();
                  }}
                  className="py-1.5 px-2.5 rounded-xl bg-gradient-to-b from-[#FFFDF7] to-[#EFE4D1] text-[#2A1824] shadow-[0_3px_0_#BEA986] active:translate-y-[1px] font-display font-bold text-[11px] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 shrink-0" />
                  <span>Import File</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    onDismissManualBackup();
                    setPasteMode((prev) => !prev);
                  }}
                  className={`py-1.5 px-2.5 rounded-xl shadow-[0_3px_0_#BEA986] active:translate-y-[1px] font-display font-bold text-[11px] inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                    pasteMode
                      ? 'bg-gradient-to-b from-[#E7F8F3] to-[#C6ECE2] text-[#143D33] shadow-[0_3px_0_#469A90]'
                      : 'bg-gradient-to-b from-[#FFFDF7] to-[#EFE4D1] text-[#2A1824]'
                  }`}
                >
                  <ClipboardPaste className="w-3.5 h-3.5 shrink-0" />
                  <span>Paste Code</span>
                </button>
              </div>

              {manualBackupText && (
                <div className="bg-[#F4EBD9] rounded-xl p-2 border border-[#DFCEB2] space-y-1.5">
                  <textarea
                    readOnly
                    value={manualBackupText}
                    onFocus={(e) => e.currentTarget.select()}
                    rows={3}
                    className="w-full rounded-lg bg-[#FFFDF7] border border-[#D4BFA0] p-1.5 font-mono text-[10px] text-[#2A1824] resize-none select-all"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      onDismissManualBackup();
                    }}
                    className="w-full py-1 rounded-lg bg-[#E5D4B7] text-[#3D2432] font-display font-bold text-[11px] cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              )}

              {pasteMode && (
                <div className="bg-[#F4EBD9] rounded-xl p-2 border border-[#DFCEB2] space-y-1.5">
                  <textarea
                    value={pasteValue}
                    onChange={(e) => setPasteValue(e.target.value)}
                    placeholder="Paste exported save code here..."
                    rows={3}
                    className="w-full rounded-lg bg-[#FFFDF7] border border-[#D4BFA0] p-1.5 font-mono text-[10px] text-[#2A1824] resize-none select-text"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playUiClick();
                        if (onImportBackupText(pasteValue)) {
                          setPasteValue('');
                          setPasteMode(false);
                        }
                      }}
                      className="py-1 rounded-lg bg-gradient-to-b from-[#3FB093] to-[#216654] text-white shadow-[0_2px_0_#144236] font-display font-bold text-[11px] cursor-pointer"
                    >
                      Restore
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playUiClick();
                        setPasteMode(false);
                      }}
                      className="py-1 rounded-lg bg-[#E5D4B7] text-[#3D2432] font-display font-bold text-[11px] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    onOpenPlaytest();
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-display font-bold text-[#2E856E] underline cursor-pointer"
                >
                  <Wrench className="w-3 h-3" />
                  <span>Playtest Tools</span>
                </button>

                {!confirmingReset ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      onStartConfirmReset();
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-display font-bold text-[#8C5B38] underline cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset Progress</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-3 text-[11px] font-display font-bold">
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playUiBack();
                        onConfirmReset();
                      }}
                      className="text-rose-700 underline cursor-pointer"
                    >
                      Confirm Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.playUiClick();
                        onCancelConfirmReset();
                      }}
                      className="text-[#4B303D] underline cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
