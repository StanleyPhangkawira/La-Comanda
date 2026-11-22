import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { DioramaRoomSize } from '../components/diorama2d/dioramaPerspective';
import type { StudioRenderer } from '../components/diorama2d/viewer/dioramaViewerFixtures';
import { exportDioramaSvgToPng } from '../utils/dioramaScreenshotExport';
import { soundFX } from '../utils/sound';

export interface UsePlaytestCaptureAndBgArgs {
  renderer: StudioRenderer;
  effectiveRoomSize: DioramaRoomSize;
  themeName: string;
  closeRoomEditor: () => void;
  closeShiftHud: () => void;
}

/**
 * Manages custom studio 2D backdrop upload/revocation and AI PNG screenshot capture state
 * cleanly outside `PlaytestStudioView.tsx`.
 */
export function usePlaytestCaptureAndBg({
  renderer,
  effectiveRoomSize,
  themeName,
  closeRoomEditor,
  closeShiftHud,
}: UsePlaytestCaptureAndBgArgs) {
  const [blackoutBg, setBlackoutBg] = useState<boolean>(false);
  const [customBgUrl, setCustomBgUrl] = useState<string | null>(null);
  const customBgInputRef = useRef<HTMLInputElement | null>(null);
  const customBgUrlRef = useRef<string | null>(null);
  customBgUrlRef.current = customBgUrl;

  const [aiScreenshotMode, setAiScreenshotMode] = useState<boolean>(false);
  const [aiShowLabels, setAiShowLabels] = useState<boolean>(true);
  const [aiExportStatus, setAiExportStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const playtestSvgElRef = useRef<SVGSVGElement | null>(null);

  const handlePlaytestSvgRef = useCallback((el: SVGSVGElement | null) => {
    playtestSvgElRef.current = el;
  }, []);

  useEffect(() => {
    if (renderer !== 'DIORAMA_2D' && aiScreenshotMode) {
      setAiScreenshotMode(false);
    }
  }, [renderer, aiScreenshotMode]);

  useEffect(() => {
    if (!aiScreenshotMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        soundFX.playUiClick();
        setAiScreenshotMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [aiScreenshotMode]);

  useEffect(() => {
    return () => {
      if (customBgUrlRef.current) URL.revokeObjectURL(customBgUrlRef.current);
    };
  }, []);

  const handleCustomBgFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const nextUrl = URL.createObjectURL(file);
    setCustomBgUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return nextUrl;
    });
  }, []);

  const handleClearCustomBg = useCallback(() => {
    soundFX.playUiClick();
    setCustomBgUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, []);

  const handleDownloadAiScreenshot = useCallback(async () => {
    const svgEl = playtestSvgElRef.current;
    if (!svgEl || aiExportStatus === 'saving') return;
    soundFX.playUiClick();
    setAiExportStatus('saving');
    try {
      const slug = themeName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const filename = `diorama-ai-guide-${slug || 'room'}-${effectiveRoomSize.toLowerCase()}.png`;
      await exportDioramaSvgToPng(svgEl, effectiveRoomSize, filename, 1920);
      setAiExportStatus('saved');
      window.setTimeout(() => setAiExportStatus('idle'), 1800);
    } catch {
      setAiExportStatus('idle');
    }
  }, [aiExportStatus, themeName, effectiveRoomSize]);

  const handleEnterAiScreenshot = useCallback(() => {
    if (renderer !== 'DIORAMA_2D') return;
    soundFX.playUiClick();
    closeRoomEditor();
    closeShiftHud();
    setAiScreenshotMode(true);
  }, [renderer, closeRoomEditor, closeShiftHud]);

  return {
    blackoutBg,
    setBlackoutBg,
    customBgUrl,
    customBgInputRef,
    aiScreenshotMode,
    setAiScreenshotMode,
    aiShowLabels,
    setAiShowLabels,
    aiExportStatus,
    handlePlaytestSvgRef,
    handleCustomBgFileChange,
    handleClearCustomBg,
    handleDownloadAiScreenshot,
    handleEnterAiScreenshot,
  };
}
