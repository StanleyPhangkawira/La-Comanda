import React from 'react';

export interface FloorSharedSvgDefsProps {
  variant: 'CLASSIC' | 'DIORAMA' | 'DIORAMA_3D';
  skyTop: string;
  skyBottom: string;
  accentGlow?: string;
}

export const FloorSharedSvgDefs: React.FC<FloorSharedSvgDefsProps> = React.memo(
  ({ variant, skyTop, skyBottom, accentGlow = '#FFFBEB' }) => {
    const isClassic = variant === 'CLASSIC';
    const is3D = variant === 'DIORAMA_3D';

    return (
      <defs>
        {/* Shared Tip Popup & Upgrade Arrow Gradients (hosted statically once per SVG stage) */}
        <linearGradient id="tip-grad-checkout" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#D1FAE5" />
          <stop offset="48%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
        <linearGradient id="tip-grad-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#EA9A35" />
        </linearGradient>
        <linearGradient id="tip-grad-heart" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE4E6" />
          <stop offset="48%" stopColor="#FB7185" />
          <stop offset="100%" stopColor="#E11D48" />
        </linearGradient>
        <linearGradient id="tip-grad-alert" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FECDD3" />
          <stop offset="45%" stopColor="#F43F5E" />
          <stop offset="100%" stopColor="#BE123C" />
        </linearGradient>
        <linearGradient id="upArrGrad_shared" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#D9F99D" />
          <stop offset="45%" stopColor="#4ADE80" />
          <stop offset="100%" stopColor="#15803D" />
        </linearGradient>

        <radialGradient id="softFloorEllipseShadow" cx="42%" cy="42%" r="60%">
          <stop offset="0%" stopColor="#2B1106" stopOpacity="0.32" />
          <stop offset="65%" stopColor="#3B1708" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#3B1708" stopOpacity="0" />
        </radialGradient>

        {/* 2D-only room/wall/sunbeam/sconce gradients pruned when rendering over 3D WebGL */}
        {!is3D && (
          <>
            {isClassic && (
              <>
                <clipPath id="diningFloorClip">
                  <polygon points="37,74 1142,74 1155,798 16,798" />
                </clipPath>
                <clipPath id="kitchenFloorClip">
                  <polygon points="1148,74 1403,74 1424,798 1161,798" />
                </clipPath>
              </>
            )}

            <linearGradient id="amberCastShadowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#3B1506" stopOpacity="0.30" />
              <stop offset="52%" stopColor="#4A1C08" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#5E2808" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="tealCastShadowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#082F2E" stopOpacity="0.30" />
              <stop offset="55%" stopColor="#0F4A47" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#0F4A47" stopOpacity="0" />
            </linearGradient>

            <radialGradient id="rugSlotShadowGrad" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#32111C" stopOpacity="0.58" />
              <stop offset="68%" stopColor="#4A1C2A" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#5D2D36" stopOpacity="0" />
            </radialGradient>

            <linearGradient id="wallTopShadowGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#3B1606" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#3B1606" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="wallLeftShadowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3B1606" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#3B1606" stopOpacity="0" />
            </linearGradient>

            {isClassic && (
              <>
                <linearGradient id="kitchenWallTopShadowGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#082F2E" stopOpacity="0.26" />
                  <stop offset="100%" stopColor="#082F2E" stopOpacity="0" />
                </linearGradient>

                <linearGradient id="kitchenLeftShadowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#082F2E" stopOpacity="0.20" />
                  <stop offset="100%" stopColor="#082F2E" stopOpacity="0" />
                </linearGradient>
              </>
            )}

            {isClassic ? (
              <>
                <linearGradient id="windowSunbeamGrad" x1="0%" y1="0%" x2="38%" y2="100%">
                  <stop offset="0%" stopColor="#FFFBEB" stopOpacity="0.34" />
                  <stop offset="48%" stopColor="#FEF3C7" stopOpacity="0.14" />
                  <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
                </linearGradient>

                <linearGradient id="bottomWindowSunbeamGrad" x1="50%" y1="100%" x2="35%" y2="0%">
                  <stop offset="0%" stopColor="#FFFBEB" stopOpacity="0.36" />
                  <stop offset="50%" stopColor="#FEF3C7" stopOpacity="0.15" />
                  <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
                </linearGradient>

                <linearGradient id="diningAmbientLight" x1="20%" y1="0%" x2="85%" y2="100%">
                  <stop offset="0%" stopColor="#FFF7D6" stopOpacity="0.14" />
                  <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.02" />
                  <stop offset="100%" stopColor="#7C2D12" stopOpacity="0.14" />
                </linearGradient>
              </>
            ) : (
              <>
                <linearGradient id="windowSunbeamGrad" x1="0%" y1="0%" x2="38%" y2="100%">
                  <stop offset="0%" stopColor={accentGlow} stopOpacity="0.28" />
                  <stop offset="50%" stopColor={accentGlow} stopOpacity="0.1" />
                  <stop offset="100%" stopColor={accentGlow} stopOpacity="0" />
                </linearGradient>

                <linearGradient id="diningAmbientLight" x1="20%" y1="0%" x2="85%" y2="100%">
                  <stop offset="0%" stopColor={accentGlow} stopOpacity="0.1" />
                  <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.02" />
                  <stop offset="100%" stopColor="#1E0D17" stopOpacity="0.14" />
                </linearGradient>
              </>
            )}

            <radialGradient id="sconceWarmHalo" cx="50%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.42" />
              <stop offset="55%" stopColor="#FBBF24" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="stationGoldenGlowGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.82" />
              <stop offset="42%" stopColor="#FACC15" stopOpacity="0.54" />
              <stop offset="74%" stopColor="#F59E0B" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="stationGoldenOuterGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FDE047" stopOpacity="0.62" />
              <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#D97706" stopOpacity="0" />
            </radialGradient>

            {isClassic && (
              <radialGradient id="roomVignette" cx="46%" cy="46%" r="64%">
                <stop offset="60%" stopColor="#1E0D17" stopOpacity="0" />
                <stop offset="100%" stopColor="#1A0A14" stopOpacity="0.24" />
              </radialGradient>
            )}

            <linearGradient id="windowSkyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={skyTop} />
              <stop offset="100%" stopColor={skyBottom} />
            </linearGradient>
          </>
        )}
      </defs>
    );
  }
);
