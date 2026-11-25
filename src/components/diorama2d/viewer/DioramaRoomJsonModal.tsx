import React, { useEffect, useState } from 'react';
import { Check, Code2, Copy, Download, Upload, X } from 'lucide-react';
import { TableSlot } from '../../../types/game';
import { CustomRoomLayout } from '../../../utils/customRoomLayout';
import type { RoomCustomizationExtra } from '../../../utils/roomCustomizationTypes';
import { serializeRoomPresetV2Json } from '../../../utils/editor/roomPresetV2';
import type { DioramaRoomSize } from '../dioramaPerspective';

interface DioramaRoomJsonModalProps {
  open: boolean;
  roomSize?: DioramaRoomSize;
  customRoomLayout: CustomRoomLayout;
  slots: TableSlot[];
  customizationExtra?: RoomCustomizationExtra | null;
  onImportJson: (rawJson: string) => { ok: boolean; error?: string };
  onClose: () => void;
}

export const DioramaRoomJsonModal: React.FC<DioramaRoomJsonModalProps> = ({
  open,
  roomSize = 'STANDARD',
  customRoomLayout,
  slots,
  customizationExtra,
  onImportJson,
  onClose,
}) => {
  const [jsonText, setJsonText] = useState('');
  const [jsonCopied, setJsonCopied] = useState(false);
  const [jsonError, setJsonError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setJsonText(
        serializeRoomPresetV2Json({
          roomSize,
          room: customRoomLayout,
          slots,
          extra: customizationExtra,
        })
      );
      setJsonError(null);
      setJsonCopied(false);
    }
  }, [open, roomSize, customRoomLayout, slots, customizationExtra]);

  if (!open) return null;

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(jsonText);
      setJsonCopied(true);
      window.setTimeout(() => setJsonCopied(false), 1800);
    } catch {
      setJsonError('Clipboard unavailable — select and copy text manually.');
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([jsonText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `custom-level-${customRoomLayout.roomWidth}x${customRoomLayout.roomHeight}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleApplyImportedJson = () => {
    const res = onImportJson(jsonText);
    if (res.ok) {
      setJsonError(null);
      onClose();
    } else {
      setJsonError(res.error ?? 'Invalid custom level JSON');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[680px] rounded-2xl bg-[#16101B] border border-[#523F61] shadow-2xl p-4 space-y-3 text-[#FFFDF7]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-display font-bold text-sm">
            <Code2 className="w-4 h-4 text-[#38BDF8]" />
            <span>Custom Level JSON</span>
            <span className="text-[#A89BB0] font-mono text-xs font-normal">
              · {customRoomLayout.roomWidth}×{customRoomLayout.roomHeight} · {slots.length} tables
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close JSON modal"
            className="w-8 h-8 rounded-lg bg-[#261B2E] hover:bg-[#3A2947] text-[#D7C4AB] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#C7B7D0]">
          Copy or download this layout to save your custom level, or paste saved JSON below and click Load Level.
        </p>

        <textarea
          value={jsonText}
          onChange={(e) => {
            setJsonText(e.target.value);
            setJsonError(null);
          }}
          spellCheck={false}
          rows={13}
          className="w-full rounded-xl bg-[#0D0911] border border-[#473A4F] focus:border-[#38BDF8] focus:outline-none p-3 font-mono text-[11px] leading-relaxed text-[#E2E8F0] resize-y"
        />

        {jsonError && (
          <div className="text-xs font-mono text-[#FB7185]">{jsonError}</div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyJson}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#261B2E] hover:bg-[#382745] text-[#BAE6FD] font-display font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              {jsonCopied ? (
                <Check className="w-3.5 h-3.5 text-[#34D399]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{jsonCopied ? 'Copied' : 'Copy JSON'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadJson}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#261B2E] hover:bg-[#382745] text-[#FDE68A] font-display font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download .json</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleApplyImportedJson}
            className="min-h-[36px] px-4 py-1.5 rounded-lg bg-[#2E856E] hover:bg-[#369B80] text-white font-display font-bold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Load Level</span>
          </button>
        </div>
      </div>
    </div>
  );
};
