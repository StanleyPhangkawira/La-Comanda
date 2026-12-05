import React from 'react';
import { useActiveCourse, useShowJaRomaji } from '../../courses/activeCourse';
import { getCourseCampaignLevels } from '../../courses/courseRegistry';
import { AudioVolumeControl } from '../AudioVolumeControl';
import { soundFX } from '../../utils/sound';
import { Download, RotateCcw, Upload, Wrench, X } from 'lucide-react';

interface MainMenuSettingsModalProps {
  clearedCount: number;
  isMusicMuted: boolean;
  isSfxMuted: boolean;
  musicVolume: number;
  sfxVolume: number;
  backupFeedback: { ok: boolean; text: string } | null;
  confirmingReset: boolean;
  onToggleMusicMute: () => void;
  onToggleSfxMute: () => void;
  onChangeMusicVolume: (volume: number) => void;
  onChangeSfxVolume: (volume: number) => void;
  onExportBackup: () => void;
  onTriggerImportBackup: () => void;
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
  confirmingReset,
  onToggleMusicMute,
  onToggleSfxMute,
  onChangeMusicVolume,
  onChangeSfxVolume,
  onExportBackup,
  onTriggerImportBackup,
  onOpenPlaytest,
  onStartConfirmReset,
  onCancelConfirmReset,
  onConfirmReset,
  onClose,
}) => {
  const [activeCourse] = useActiveCourse();
  const [showJaRomaji, setShowJaRomaji] = useShowJaRomaji();

  return (
  <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 z-50">
    <div className="max-w-[360px] sm:max-w-[490px] mobile-landscape:max-w-[520px] w-full cozy-slab-plum rounded-[22px] p-2">
      <div className="cozy-slab-cream rounded-[16px] p-3 text-[#2A1824] space-y-2.5 overflow-hidden">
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

        <div className="flex flex-col gap-2 mobile-landscape:grid mobile-landscape:grid-cols-12 mobile-landscape:gap-2.5 mobile-landscape:items-center">
          <div className="bg-[#F4EBD9] rounded-xl p-2 space-y-1.5 mobile-landscape:col-span-7">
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

          <div className="space-y-2 mobile-landscape:col-span-5">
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

            <div className="grid grid-cols-2 mobile-landscape:grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onExportBackup();
                }}
                className="py-2 px-3 rounded-xl bg-gradient-to-b from-[#FFFDF7] to-[#EFE4D1] text-[#2A1824] shadow-[0_3px_0_#BEA986] font-display font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Save</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onTriggerImportBackup();
                }}
                className="py-2 px-3 rounded-xl bg-gradient-to-b from-[#FFFDF7] to-[#EFE4D1] text-[#2A1824] shadow-[0_3px_0_#BEA986] font-display font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import Save</span>
              </button>
            </div>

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
