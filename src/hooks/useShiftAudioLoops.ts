import { useCallback, useEffect, useState } from 'react';
import { GameScreen } from '../types/game';
import { OstTrackInfo, soundFX } from '../utils/sound';

interface UseShiftAudioLoopsParams {
  screen: GameScreen;
  shiftStatus: 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';
  showServerIntro: boolean;
  isTutorialOpen: boolean;
  isChefCooking: boolean;
  electricityOutage: boolean;
  hasActiveStylistDecorating: boolean;
}

export function useShiftAudioLoops(params: UseShiftAudioLoopsParams) {
  const {
    screen,
    shiftStatus,
    showServerIntro,
    isTutorialOpen,
    isChefCooking,
    electricityOutage,
    hasActiveStylistDecorating,
  } = params;

  const [isMusicMuted, setIsMusicMuted] = useState<boolean>(() => soundFX.isMusicMuted);
  const [isSfxMuted, setIsSfxMuted] = useState<boolean>(() => soundFX.isSfxMuted);
  const [musicVolume, setMusicVolume] = useState<number>(() => soundFX.musicVolume);
  const [sfxVolume, setSfxVolume] = useState<number>(() => soundFX.sfxVolume);
  const [currentOst, setCurrentOst] = useState<OstTrackInfo | null>(null);

  useEffect(() => {
    soundFX.preloadCoreSfx();
    return () => {
      soundFX.setCookingLoopActive(false);
      soundFX.setElectricOutageLoopActive(false);
      soundFX.setStylistDecorateLoopActive(false);
    };
  }, []);

  useEffect(() => {
    if (screen !== 'PLAYING') {
      const track = soundFX.playMenuOst();
      setCurrentOst(track);
    }
  }, [screen]);

  useEffect(() => {
    if (screen === 'PLAYING' && shiftStatus !== 'VICTORY' && shiftStatus !== 'GAME_OVER') {
      soundFX.setMusicPaused(shiftStatus !== 'PLAYING');
    }
  }, [screen, shiftStatus]);

  const isShiftSimulating =
    screen === 'PLAYING' &&
    shiftStatus === 'PLAYING' &&
    !showServerIntro &&
    !isTutorialOpen;

  useEffect(() => {
    soundFX.setCookingLoopActive(isShiftSimulating && isChefCooking && !electricityOutage);
    soundFX.setElectricOutageLoopActive(isShiftSimulating && electricityOutage);
    soundFX.setStylistDecorateLoopActive(
      isShiftSimulating && !electricityOutage && hasActiveStylistDecorating
    );
  }, [isShiftSimulating, isChefCooking, electricityOutage, hasActiveStylistDecorating]);

  const toggleMusicMute = useCallback(() => {
    soundFX.setMusicMuted(!soundFX.isMusicMuted);
    setIsMusicMuted(soundFX.isMusicMuted);
    setMusicVolume(soundFX.musicVolume);
  }, []);

  const toggleSfxMute = useCallback(() => {
    soundFX.setSfxMuted(!soundFX.isSfxMuted);
    setIsSfxMuted(soundFX.isSfxMuted);
    setSfxVolume(soundFX.sfxVolume);
  }, []);

  const handleChangeMusicVolume = useCallback((volume: number) => {
    soundFX.setMusicVolume(volume);
    setMusicVolume(soundFX.musicVolume);
    setIsMusicMuted(soundFX.isMusicMuted);
  }, []);

  const handleChangeSfxVolume = useCallback((volume: number) => {
    soundFX.setSfxVolume(volume);
    setSfxVolume(soundFX.sfxVolume);
    setIsSfxMuted(soundFX.isSfxMuted);
  }, []);

  return {
    isMusicMuted,
    isSfxMuted,
    musicVolume,
    sfxVolume,
    currentOst,
    setCurrentOst,
    toggleMusicMute,
    toggleSfxMute,
    handleChangeMusicVolume,
    handleChangeSfxVolume,
  };
}
