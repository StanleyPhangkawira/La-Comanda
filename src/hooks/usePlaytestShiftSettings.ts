import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundFX } from '../utils/sound';

export type ShiftVisualStyle = 'CLASSIC' | 'DIORAMA' | 'THREE_D';

export function usePlaytestShiftSettings() {
  const [unlockAllLevels, setUnlockAllLevels] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('la_comanda_debug_unlock_all') === '1';
    } catch {
      return false;
    }
  });
  const [playtestMode, setPlaytestMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('la_comanda_playtest_mode') === '1';
    } catch {
      return false;
    }
  });
  const [playtestInfPatience, setPlaytestInfPatience] = useState<boolean>(true);
  const [playtestAutoFill, setPlaytestAutoFill] = useState<boolean>(true);
  const [playtestSpeed, setPlaytestSpeed] = useState<1 | 2>(1);
  const [playtestBarOpen, setPlaytestBarOpen] = useState<boolean>(true);
  const [playtestBlackoutBg, setPlaytestBlackoutBg] = useState<boolean>(false);
  const [playtestCustomBgUrl, setPlaytestCustomBgUrl] = useState<string | null>(null);

  const playtestCustomBgUrlRef = useRef<string | null>(null);
  playtestCustomBgUrlRef.current = playtestCustomBgUrl;

  useEffect(() => {
    return () => {
      if (playtestCustomBgUrlRef.current) {
        URL.revokeObjectURL(playtestCustomBgUrlRef.current);
      }
    };
  }, []);

  const handlePlaytestBgUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const nextUrl = URL.createObjectURL(file);
    setPlaytestCustomBgUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return nextUrl;
    });
  }, []);

  const handleClearPlaytestBg = useCallback(() => {
    soundFX.playUiClick();
    setPlaytestCustomBgUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, []);

  const [visualStyle, setVisualStyle] = useState<ShiftVisualStyle>(() => {
    try {
      const saved = window.localStorage.getItem('la_comanda_visual_style_v2');
      if (saved === 'THREE_D' || saved === 'CLASSIC') {
        return saved;
      }
      if (saved === 'DIORAMA') {
        return 'THREE_D';
      }
      return 'THREE_D';
    } catch {
      return 'THREE_D';
    }
  });

  const handleToggleVisualStyle = useCallback(() => {
    soundFX.playUiClick();
    setVisualStyle((prev) => {
      const next: ShiftVisualStyle = prev === 'THREE_D' ? 'CLASSIC' : 'THREE_D';
      try {
        window.localStorage.setItem('la_comanda_visual_style_v2', next);
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  }, []);

  const handleToggleUnlockAll = useCallback(() => {
    setUnlockAllLevels((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('la_comanda_debug_unlock_all', next ? '1' : '0');
      } catch {
        // ignore storage failures
      }
      return next;
    });
  }, []);

  const handleTogglePlaytestMode = useCallback(() => {
    setPlaytestMode((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('la_comanda_playtest_mode', next ? '1' : '0');
      } catch {
        // ignore storage failures
      }
      return next;
    });
  }, []);

  const enablePlaytestMode = useCallback(() => {
    setPlaytestMode(true);
    try {
      window.localStorage.setItem('la_comanda_playtest_mode', '1');
    } catch {
      // ignore storage failures
    }
  }, []);

  return {
    unlockAllLevels,
    handleToggleUnlockAll,
    playtestMode,
    handleTogglePlaytestMode,
    enablePlaytestMode,
    playtestInfPatience,
    setPlaytestInfPatience,
    playtestAutoFill,
    setPlaytestAutoFill,
    playtestSpeed,
    setPlaytestSpeed,
    playtestBarOpen,
    setPlaytestBarOpen,
    playtestBlackoutBg,
    setPlaytestBlackoutBg,
    playtestCustomBgUrl,
    handlePlaytestBgUpload,
    handleClearPlaytestBg,
    visualStyle,
    handleToggleVisualStyle,
  };
}
