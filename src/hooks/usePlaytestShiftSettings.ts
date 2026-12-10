import { useCallback, useState } from 'react';
import { soundFX } from '../utils/sound';

export type ShiftVisualStyle = 'CLASSIC' | 'DIORAMA' | 'THREE_D' | 'THREE_D_PBR';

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
  const [playtestAllUpgrades, setPlaytestAllUpgrades] = useState<boolean>(false);
  const [playtestBarOpen, setPlaytestBarOpen] = useState<boolean>(true);

  const [visualStyle, setVisualStyle] = useState<ShiftVisualStyle>(() => {
    try {
      const saved = window.localStorage.getItem('la_comanda_visual_style_v2');
      if (saved === 'THREE_D' || saved === 'THREE_D_PBR') {
        return saved;
      }
      return 'THREE_D_PBR';
    } catch {
      return 'THREE_D_PBR';
    }
  });

  const [experimentalWorldMode, setExperimentalWorldMode] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('la_comanda_exp_world_v1');
      if (saved === '0') return false;
      return true;
    } catch {
      return true;
    }
  });

  const persistVisualPair = (nextStyle: ShiftVisualStyle, nextExp: boolean) => {
    setVisualStyle(nextStyle);
    setExperimentalWorldMode(nextExp);
    try {
      window.localStorage.setItem('la_comanda_visual_style_v2', nextStyle);
      window.localStorage.setItem('la_comanda_exp_world_v1', nextExp ? '1' : '0');
    } catch {
      // Ignore storage write errors
    }
  };

  const handleToggleExperimentalWorldMode = useCallback(() => {
    soundFX.playUiClick();
    setExperimentalWorldMode((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('la_comanda_exp_world_v1', next ? '1' : '0');
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  }, []);

  const handleCycleVisualMode = useCallback(
    (allowExp: boolean) => {
      soundFX.playUiClick();
      if (!allowExp) {
        const nextStyle: ShiftVisualStyle = visualStyle === 'THREE_D_PBR' ? 'THREE_D' : 'THREE_D_PBR';
        persistVisualPair(nextStyle, experimentalWorldMode);
        return;
      }
      if (visualStyle === 'THREE_D') {
        persistVisualPair('THREE_D_PBR', false);
      } else if (!experimentalWorldMode) {
        persistVisualPair('THREE_D_PBR', true);
      } else {
        persistVisualPair('THREE_D', false);
      }
    },
    [visualStyle, experimentalWorldMode]
  );

  const handleToggleVisualStyle = useCallback(() => {
    handleCycleVisualMode(false);
  }, [handleCycleVisualMode]);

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
    playtestAllUpgrades,
    setPlaytestAllUpgrades,
    playtestBarOpen,
    setPlaytestBarOpen,
    visualStyle,
    handleToggleVisualStyle,
    handleCycleVisualMode,
    experimentalWorldMode,
    handleToggleExperimentalWorldMode,
  };
}
