import React from 'react';
import { Music, Volume2, VolumeX } from 'lucide-react';
import { soundFX } from '../utils/sound';

interface AudioVolumeControlProps {
  kind: 'music' | 'sfx';
  volume: number;
  isMuted: boolean;
  onToggleMute: () => void;
  onChangeVolume: (volume: number) => void;
  variant?: 'header' | 'panel';
}

export const AudioVolumeControl: React.FC<AudioVolumeControlProps> = ({
  kind,
  volume,
  isMuted,
  onToggleMute,
  onChangeVolume,
  variant = 'header',
}) => {
  const effectiveVolume = isMuted ? 0 : volume;
  const pct = Math.round(effectiveVolume * 100);
  const isMusic = kind === 'music';
  const label = isMusic ? 'Music' : 'SFX';

  const sliderStyle = (
    variant === 'header'
      ? {
          '--slider-pct': `${pct}%`,
          '--slider-fill': isMuted ? '#7A5B6B' : isMusic ? '#F7BA55' : '#78C8BE',
          '--slider-track': '#22121B',
          '--slider-thumb': isMuted ? '#D6C4B0' : isMusic ? '#FFFBEB' : '#ECFEFF',
          '--slider-thumb-border': isMuted ? '#4A2F3D' : isMusic ? '#9A571A' : '#195042',
        }
      : {
          '--slider-pct': `${pct}%`,
          '--slider-fill': isMuted ? '#BCA98B' : isMusic ? '#EA9A35' : '#2E856E',
          '--slider-track': '#DFD1B8',
          '--slider-thumb': '#FFFDF7',
          '--slider-thumb-border': isMuted ? '#8C7A62' : isMusic ? '#9A571A' : '#17473B',
        }
  ) as React.CSSProperties;

  const handleMuteClick = () => {
    if (isMusic) {
      soundFX.playUiClick();
      onToggleMute();
    } else {
      const willUnmute = isMuted;
      onToggleMute();
      if (willUnmute) {
        window.setTimeout(() => soundFX.playUiClick(), 20);
      }
    }
  };

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = Number(e.target.value) / 100;
    onChangeVolume(next);
  };

  const handleSliderCommit = () => {
    if (!isMusic && !isMuted && volume > 0) {
      soundFX.playUiClick();
    }
  };

  const renderIcon = () => {
    if (isMusic) {
      return <Music className="w-3.5 h-3.5 shrink-0" />;
    }
    return isMuted || pct === 0 ? (
      <VolumeX className="w-3.5 h-3.5 shrink-0" />
    ) : (
      <Volume2 className="w-3.5 h-3.5 shrink-0" />
    );
  };

  if (variant === 'panel') {
    return (
      <div className="flex items-center gap-2.5 mobile:gap-2 bg-[#FFFDF7] rounded-xl px-2.5 py-2 mobile:px-2 mobile:py-1.5 shadow-[0_2px_0_#DFD1B8]">
        <button
          type="button"
          onClick={handleMuteClick}
          className={`min-w-[82px] mobile:min-w-[68px] px-2.5 py-1.5 mobile:px-2 mobile:py-1 rounded-lg font-display font-bold text-xs mobile:text-[11px] flex items-center justify-center gap-1.5 mobile:gap-1 cursor-pointer transition-all active:translate-y-[1px] shrink-0 whitespace-nowrap ${
            isMuted || pct === 0
              ? 'bg-gradient-to-b from-[#EFE6D5] to-[#DED0B8] text-[#694656] shadow-[0_2px_0_#BCA98B]'
              : isMusic
              ? 'bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] text-[#4A2B0A] shadow-[0_2px_0_#C9832B]'
              : 'bg-gradient-to-b from-[#E7F8F3] to-[#C8ECE3] text-[#143D33] shadow-[0_2px_0_#469A90]'
          }`}
          aria-label={isMuted ? `Unmute ${label}` : `Mute ${label}`}
        >
          {renderIcon()}
          <span>{label}</span>
        </button>

        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={pct}
          onChange={handleSliderChange}
          onPointerUp={handleSliderCommit}
          onKeyUp={handleSliderCommit}
          style={sliderStyle}
          className="bistro-slider flex-1 min-w-0"
          aria-label={`${label} volume`}
        />

        <span className="w-10 mobile:w-8 text-right font-mono font-extrabold text-xs mobile:text-[11px] text-[#3D2432] tabular-nums shrink-0">
          {pct}%
        </span>
      </div>
    );
  }

  return (
    <div
      className={`px-2.5 py-1.5 rounded-xl flex items-center gap-2 transition-colors ${
        isMuted || pct === 0
          ? 'bg-gradient-to-b from-[#3E2533] to-[#2F1A26] shadow-[0_4px_0_#1A0D14,inset_0_1.5px_0_rgba(255,255,255,0.08)]'
          : 'bg-gradient-to-b from-[#543646] to-[#402634] shadow-[0_4px_0_#201019,inset_0_1.5px_0_rgba(255,255,255,0.16)]'
      }`}
    >
      <button
        type="button"
        onClick={handleMuteClick}
        className={`flex items-center gap-1 font-display font-bold text-xs whitespace-nowrap cursor-pointer transition-opacity hover:opacity-90 shrink-0 ${
          isMuted || pct === 0
            ? 'text-[#C8B28E]'
            : isMusic
            ? 'text-[#FDE68A]'
            : 'text-[#BCECE3]'
        }`}
        aria-label={isMuted ? `Unmute ${label}` : `Mute ${label}`}
        title={isMuted ? `Unmute ${label}` : `Mute ${label}`}
      >
        {renderIcon()}
        <span>{label}</span>
      </button>

      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={pct}
        onChange={handleSliderChange}
        onPointerUp={handleSliderCommit}
        onKeyUp={handleSliderCommit}
        style={sliderStyle}
        className="bistro-slider w-16 sm:w-20"
        aria-label={`${label} volume`}
      />

      <span className="w-8 text-right font-mono font-bold text-[11px] text-[#E8D8C0] tabular-nums shrink-0">
        {pct}%
      </span>
    </div>
  );
};
