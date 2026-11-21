import React from 'react';
import { Diorama2DThemeSpec } from '../diorama2dThemes';
import { buildDioramaWallGeometry } from '../dioramaPerspective';

interface OpenAirPanoramaProps {
  theme: Diorama2DThemeSpec;
  g: ReturnType<typeof buildDioramaWallGeometry>;
  horizonY: number;
  backWallSpan: number;
}

export const DioramaOpenAirPanoramaSVG: React.FC<OpenAirPanoramaProps> = ({
  theme,
  g,
  horizonY,
  backWallSpan,
}) => {
  const { id, exterior } = theme;

  if (id === 'streetside') {
    return (
      <g>
        {/* Sunlit Distant European Townhouse Row & Café Storefronts Across the Street */}
        <g>
          <circle cx="720" cy={horizonY - 260} r="320" fill="#FEF08A" fillOpacity="0.18" />
          {/* Distant Street Storefronts with Striped Awnings & Outdoor Café Tables */}
          {[
            { bx: -540, w: 205, col: '#D6A488', awnA: '#D9485B', awnB: '#FFFDF7' },
            { bx: -325, w: 195, col: '#E5BE9E', awnA: '#EA7B34', awnB: '#FFFDF7' },
            { bx: -120, w: 210, col: '#CC8B74', awnA: '#D9485B', awnB: '#FFFDF7' },
            { bx: 100, w: 215, col: '#E0B594', awnA: '#2E856E', awnB: '#FFFDF7' },
            { bx: 325, w: 210, col: '#D49A7C', awnA: '#D9485B', awnB: '#FFFDF7' },
            { bx: 545, w: 225, col: '#E8C5A0', awnA: '#EA7B34', awnB: '#FFFDF7' },
            { bx: 780, w: 210, col: '#C98972', awnA: '#D9485B', awnB: '#FFFDF7' },
            { bx: 1000, w: 215, col: '#E2BA97', awnA: '#2E856E', awnB: '#FFFDF7' },
            { bx: 1225, w: 210, col: '#D4987A', awnA: '#EA7B34', awnB: '#FFFDF7' },
            { bx: 1445, w: 215, col: '#C8856F', awnA: '#D9485B', awnB: '#FFFDF7' },
            { bx: 1670, w: 210, col: '#DFB290', awnA: '#2E856E', awnB: '#FFFDF7' },
          ].map((b, i) => {
            const bh = 165 + ((i * 29) % 55);
            const topY = horizonY - bh - 34;
            return (
              <g key={`sky-st-${i}`}>
                <rect x={b.bx} y={topY} width={b.w} height={bh + 30} rx="5" fill={b.col} />
                <rect x={b.bx - 3} y={topY} width={b.w + 6} height="10" rx="3" fill="#B5755C" />
                {/* Upper arched shuttered windows */}
                {[0, 1, 2].map((col) => (
                  <g key={col} transform={`translate(${b.bx + 32 + col * 62}, ${topY + 34})`}>
                    <rect x="-15" y="-12" width="30" height="42" rx="12" fill="#8DB8D6" stroke="#FFFDF7" strokeWidth="2.5" />
                    <rect x="-17" y="26" width="34" height="8" rx="3" fill="#7D4532" />
                    <circle cx="-8" cy="24" r="5" fill="#4A8E4D" />
                    <circle cx="2" cy="23" r="5" fill="#FB7185" />
                    <circle cx="10" cy="24" r="4.5" fill="#70B56E" />
                  </g>
                ))}
                {/* Ground-floor striped café awning */}
                {[0, 1, 2, 3, 4, 5].map((sIdx) => {
                  const sw = (b.w - 28) / 6;
                  return (
                    <rect
                      key={sIdx}
                      x={b.bx + 14 + sIdx * sw}
                      y={horizonY - 92}
                      width={sw + 0.5}
                      height="24"
                      rx="2"
                      fill={sIdx % 2 === 0 ? b.awnA : b.awnB}
                    />
                  );
                })}
                {/* Storefront window + warm café interior */}
                <rect x={b.bx + 22} y={horizonY - 68} width={b.w - 44} height="34" rx="4" fill="#6E4A3A" />
                <rect x={b.bx + 28} y={horizonY - 62} width={b.w - 56} height="24" rx="3" fill="#FDE68A" fillOpacity="0.62" />
              </g>
            );
          })}
        </g>

        {/* Distant Sidewalk & European Cobble/Asphalt Street with Zebra Crosswalks */}
        <rect x="-1800" y={horizonY - 40} width="5040" height="44" fill="#DFC9AE" />
        <rect x="-1800" y={horizonY - 40} width="5040" height="6" fill="#C4AB8D" />
        <rect x="-1800" y={horizonY + 4} width="5040" height="78" fill="#7A818E" />
        {/* Left & Right Corner Zebra Crosswalks */}
        <g fill="#F5F0E4" fillOpacity="0.88">
          {[86, 134, 182, 230].map((cx, i) => (
            <polygon key={`cw-tl-${i}`} points={`${cx},${horizonY + 12} ${cx + 28},${horizonY + 12} ${cx + 16},${horizonY + 62} ${cx - 12},${horizonY + 62}`} />
          ))}
          {[1045, 1093, 1141, 1189].map((cx, i) => (
            <polygon key={`cw-tr-${i}`} points={`${cx},${horizonY + 12} ${cx + 28},${horizonY + 12} ${cx + 40},${horizonY + 62} ${cx + 12},${horizonY + 62}`} />
          ))}
        </g>

        {/* Lush Street Chestnut Trees & Parked Mint Scooter along Back Sidewalk */}
        {[-420, -140, 145, 725, 1010, 1340, 1650].map((tx, i) => (
          <g key={`st-tree-${i}`} transform={`translate(${tx}, ${horizonY - 36})`}>
            <ellipse cx="0" cy="6" rx="22" ry="6" fill="#8C745D" fillOpacity="0.55" />
            <rect x="-7" y="-32" width="14" height="38" rx="4" fill="#6E4735" />
            <circle cx="-22" cy="-54" r="28" fill="#3E7C41" />
            <circle cx="22" cy="-52" r="26" fill="#468C48" />
            <circle cx="0" cy="-72" r="36" fill="#5CA359" />
            <circle cx="-10" cy="-80" r="20" fill="#7FC476" />
          </g>
        ))}

        {/* Cute Vintage Mint Scooter parked across the street */}
        <g transform={`translate(930, ${horizonY - 14})`}>
          <circle cx="-14" cy="10" r="7" fill="#334155" />
          <circle cx="14" cy="10" r="7" fill="#334155" />
          <path d="M -18 6 Q -10 -12 8 -6 L 16 6 Z" fill="#5EEAD4" />
          <rect x="6" y="-20" width="4" height="16" rx="2" fill="#2DD4BF" />
          <circle cx="12" cy="-16" r="4" fill="#FEF08A" />
        </g>

        {/* Flanking Left European Townhouse Facade (Terracotta + Red/White Striped Awning + Balcony) */}
        <g>
          <polygon points="-1800,66 125,66 12,1240 -1800,1240" fill="#DFC9AE" />
          <polygon points="104,66 128,66 16,1240 -12,1240" fill="#BEA488" />
          <polygon points="-1800,-620 44,-620 44,320 -132,980 -1800,980" fill="#C4856A" />
          <polygon points="-580,-460 12,-460 12,295 -146,880 -580,880" fill="#D99C7E" />
          {/* Arched Shuttered Windows & Flower Boxes */}
          {[
            { x: -102, y: 110 },
            { x: -152, y: 345 },
            { x: -202, y: 585 },
          ].map((win, idx) => (
            <g key={`l-shop-${idx}`} transform={`translate(${win.x}, ${win.y}) skewY(-16)`}>
              <rect x="-72" y="-56" width="132" height="104" rx="18" fill="#5C3428" />
              <rect x="-64" y="-48" width="116" height="88" rx="12" fill="#BAE6FD" fillOpacity="0.88" />
              <rect x="-10" y="-48" width="7" height="88" fill="#FFFDF7" />
              <rect x="-64" y="-6" width="116" height="6" fill="#FFFDF7" />
              <rect x="-72" y="34" width="132" height="18" rx="5" fill="#7D432B" />
              <circle cx="-42" cy="30" r="8" fill="#4A8E4D" />
              <circle cx="-18" cy="27" r="9" fill="#FB7185" />
              <circle cx="8" cy="29" r="8" fill="#70B56E" />
              <circle cx="32" cy="27" r="9" fill="#FBBF24" />
            </g>
          ))}
          {/* Red & White Striped Café Storefront Awning */}
          <g transform="translate(-32, 232) skewY(-16)">
            {[0, 1, 2, 3, 4, 5].map((sIdx) => (
              <rect
                key={`l-awn-${sIdx}`}
                x={-84 + sIdx * 28}
                y="-22"
                width="28"
                height="38"
                rx="3"
                fill={sIdx % 2 === 0 ? '#D9485B' : '#FFFDF7'}
              />
            ))}
          </g>
          {/* Lush Foreground Boulevard Tree & European Street Sign on Left Sidewalk */}
          <g transform="translate(-52, 540)">
            <ellipse cx="0" cy="68" rx="34" ry="11" fill="#7A6558" fillOpacity="0.45" />
            <rect x="-10" y="0" width="20" height="72" rx="6" fill="#6D4432" />
            <circle cx="-32" cy="-24" r="38" fill="#3A7A3D" />
            <circle cx="30" cy="-20" r="34" fill="#468C48" />
            <circle cx="0" cy="-54" r="46" fill="#5CA359" />
            <circle cx="-14" cy="-64" r="24" fill="#7FC476" />
          </g>
          <g transform="translate(-14, 675)">
            <rect x="-2.5" y="0" width="5" height="54" rx="2" fill="#475569" />
            <circle cx="0" cy="-6" r="15" fill="#DC2626" stroke="#FFFDF7" strokeWidth="2.5" />
            <rect x="-9" y="-9" width="18" height="6" rx="2" fill="#FFFDF7" />
          </g>
        </g>

        {/* Flanking Right European Townhouse Facade with Wrought-Iron Balconies */}
        <g>
          <polygon points="1315,66 3240,66 3240,1240 1435,1240" fill="#DFC9AE" />
          <polygon points="1312,66 1336,66 1460,1240 1432,1240" fill="#BEA488" />
          <polygon points="1396,-620 3240,-620 3240,980 1568,980 1396,320" fill="#B5745C" />
          <polygon points="1428,-460 2020,-460 2020,880 1582,880 1428,295" fill="#CE8E74" />
          {[
            { x: 1545, y: 120 },
            { x: 1592, y: 355 },
            { x: 1640, y: 590 },
          ].map((win, idx) => (
            <g key={`r-shop-${idx}`} transform={`translate(${win.x}, ${win.y}) skewY(16)`}>
              <rect x="-64" y="-56" width="132" height="104" rx="16" fill="#4A2A22" />
              <rect x="-56" y="-48" width="116" height="88" rx="10" fill="#BAE6FD" fillOpacity="0.86" />
              <rect x="0" y="-48" width="7" height="88" fill="#FFFDF7" />
              <rect x="-56" y="-6" width="116" height="6" fill="#FFFDF7" />
              {/* Wrought-iron balcony railing */}
              <rect x="-66" y="24" width="136" height="24" rx="3" fill="none" stroke="#1F2937" strokeWidth="3.5" />
              {[-48, -28, -8, 12, 32, 52].map((bx) => (
                <line key={bx} x1={bx} y1="24" x2={bx} y2="48" stroke="#1F2937" strokeWidth="2.5" />
              ))}
            </g>
          ))}
        </g>

        {/* Open-Air Piazza Back Edge: Ornate Low Wrought-Iron Fence, Parked Bicycles, Cast-Iron Streetlamps & Overhead String Lights */}
        <g transform={`translate(720, ${g.floorBackLeft.y - 2})`}>
          {/* Low ornate wrought-iron fence segments & brick planters */}
          {[-380, -45, 210].map((fx, idx) => (
            <g key={`st-fen-${idx}`} transform={`translate(${fx}, -32)`}>
              <rect x="-86" y="0" width="172" height="6" rx="2" fill="#27272A" />
              <rect x="-86" y="22" width="172" height="6" rx="2" fill="#27272A" />
              {[-78, -56, -34, -12, 10, 32, 54, 76].map((bx) => (
                <rect key={bx} x={bx} y="-4" width="4" height="34" rx="1.5" fill="#27272A" />
              ))}
            </g>
          ))}
          {/* Leafy terracotta planter boxes separating fence sections */}
          {[-215, 118].map((px, idx) => (
            <g key={`st-plt-${idx}`} transform={`translate(${px}, -26)`}>
              <rect x="-46" y="0" width="92" height="26" rx="5" fill="#B5684C" />
              <rect x="-50" y="-4" width="100" height="7" rx="3" fill="#D48C6C" />
              <circle cx="-26" cy="-10" r="12" fill="#3E7C41" />
              <circle cx="-6" cy="-14" r="13" fill="#5CA359" />
              <circle cx="14" cy="-11" r="12" fill="#468C48" />
              <circle cx="30" cy="-9" r="10" fill="#FB7185" />
            </g>
          ))}

          {/* Cute Parked Coral & Teal Bicycles leaning against the back fence */}
          {[
            { x: -340, col: '#E11D48' },
            { x: 255, col: '#0D9488' },
          ].map((bike, bIdx) => (
            <g key={`bike-${bIdx}`} transform={`translate(${bike.x}, -16)`}>
              <circle cx="-18" cy="6" r="12" fill="none" stroke="#27272A" strokeWidth="3" />
              <circle cx="18" cy="6" r="12" fill="none" stroke="#27272A" strokeWidth="3" />
              <path d="M -18 6 L -2 -12 L 18 6 M -2 -12 L -14 -12 M 12 -16 L 18 6" fill="none" stroke={bike.col} strokeWidth="3.2" strokeLinecap="round" />
            </g>
          ))}

          {/* Right-Side Open-Air Timber Kitchen Kiosk with Orange & White Striped Awning */}
          <g transform={`translate(${(backWallSpan * 0.36).toFixed(1)}, -6)`}>
            <rect x="-125" y="-116" width="270" height="16" rx="4" fill="#6D4432" />
            <rect x="-120" y="-102" width="12" height="106" rx="3" fill="#5A3628" />
            <rect x="130" y="-102" width="12" height="106" rx="3" fill="#5A3628" />
            {Array.from({ length: 10 }, (_, sIdx) => (
              <rect
                key={`k-awn-${sIdx}`}
                x={-112 + sIdx * 24.4}
                y="-102"
                width="24.6"
                height="34"
                rx="2"
                fill={sIdx % 2 === 0 ? '#EA7B34' : '#FFFDF7'}
              />
            ))}
          </g>

          {/* Cast-Iron Boulevard Streetlamps with Warm Draped Bistro Fairy Lights */}
          {[-0.48, 0.08, 0.48].map((frac, sIdx) => {
            const lx = frac * (backWallSpan + 40);
            return (
              <g key={`st-lamp-${sIdx}`} transform={`translate(${lx.toFixed(1)}, 0)`}>
                <rect x="-5" y="-142" width="10" height="146" rx="3" fill="#27272A" />
                <rect x="-10" y="-16" width="20" height="18" rx="4" fill="#3F3F46" />
                <polygon points="-12,-142 12,-142 8,-168 -8,-168" fill="#FEF08A" stroke="#27272A" strokeWidth="3" />
                <polygon points="-16,-168 16,-168 0,-182" fill="#27272A" />
                <circle cx="0" cy="-154" r="32" fill={`url(#dioramaLampGlow-${id})`} />
              </g>
            );
          })}
          {/* Draped string lights between streetlamps */}
          {[
            [-0.48, 0.08],
            [0.08, 0.48],
          ].map(([fA, fB], segIdx) => {
            const x1 = fA * (backWallSpan + 40);
            const x2 = fB * (backWallSpan + 40);
            const midX = (x1 + x2) / 2;
            const yTop = -146;
            return (
              <g key={`st-str-${segIdx}`}>
                <path d={`M ${x1} ${yTop} Q ${midX} ${yTop + 42} ${x2} ${yTop}`} fill="none" stroke="#3F3F46" strokeWidth="2.4" />
                {[0.16, 0.33, 0.5, 0.67, 0.84].map((t, bi) => {
                  const bx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * midX + t * t * x2;
                  const by = (1 - t) * (1 - t) * yTop + 2 * (1 - t) * t * (yTop + 42) + t * t * yTop;
                  return (
                    <g key={bi} transform={`translate(${bx.toFixed(1)}, ${(by + 5).toFixed(1)})`}>
                      <circle cx="0" cy="0" r="14" fill={`url(#dioramaLampGlow-${id})`} />
                      <circle cx="0" cy="0" r="4.5" fill="#FEF08A" />
                    </g>
                  );
                })}
              </g>
            );
          })}
        </g>
      </g>
    );
  }

  if (id === 'rooftop') {
    return (
      <g>
        {/* Golden-Hour Sunset Sky Clouds & Warm Sun Glow */}
        <g>
          <circle cx="720" cy={horizonY - 120} r="440" fill="#FDE68A" fillOpacity="0.22" />
          {[
            { cx: -320, cy: -165, rx: 190, ry: 42 },
            { cx: 180, cy: -210, rx: 220, ry: 46 },
            { cx: 740, cy: -185, rx: 240, ry: 48 },
            { cx: 1320, cy: -200, rx: 210, ry: 44 },
            { cx: 1780, cy: -160, rx: 180, ry: 40 },
          ].map((cl, idx) => (
            <ellipse
              key={`rt-cld-${idx}`}
              cx={cl.cx}
              cy={cl.cy}
              rx={cl.rx}
              ry={cl.ry}
              fill="#FFF7ED"
              fillOpacity="0.45"
            />
          ))}
        </g>

        {/* Warm Pastel Sunset City Skyline Across Horizon */}
        {Array.from({ length: 22 }, (_, bIdx) => {
          const bx = -920 + bIdx * 150;
          const bh = 135 + ((bIdx * 53) % 145);
          const bw = 132;
          const yBase = horizonY + 14;
          return (
            <g key={`city-twr-${bIdx}`}>
              <rect
                x={bx}
                y={yBase - bh}
                width={bw}
                height={bh + 120}
                rx="5"
                fill={bIdx % 2 === 0 ? exterior.panoramaBuildingA : exterior.panoramaBuildingB}
              />
              {[0, 1, 2, 3].map((row) =>
                [0, 1, 2].map((col) => {
                  if ((bIdx + row + col) % 4 === 0) return null;
                  return (
                    <rect
                      key={`${row}-${col}`}
                      x={bx + 18 + col * 34}
                      y={yBase - bh + 22 + row * 28}
                      width="16"
                      height="16"
                      rx="2"
                      fill="#FEF3C7"
                      fillOpacity="0.52"
                    />
                  );
                })
              )}
            </g>
          );
        })}

        {/* Neighboring Warm Brick Rooftop Apartment Buildings + Iconic Left Wooden Water Tower */}
        <g>
          {/* Left Brick Apartment Rooftop + Classic Wooden Water Tower */}
          <polygon points="-1800,80 120,80 -60,1240 -1800,1240" fill="#9E6250" />
          <polygon points="-320,65 110,65 -65,920 -320,920" fill="#B57560" />
          <polygon points="-320,65 118,65 108,82 -320,82" fill="#E6D2B8" />
          {/* Wooden Water Tower on Left Rooftop */}
          <g transform="translate(-85, -10)">
            <line x1="-26" y1="68" x2="-16" y2="10" stroke="#4D3127" strokeWidth="6" />
            <line x1="26" y1="68" x2="16" y2="10" stroke="#4D3127" strokeWidth="6" />
            <line x1="-22" y1="42" x2="22" y2="42" stroke="#4D3127" strokeWidth="4" />
            <rect x="-32" y="-44" width="64" height="58" rx="6" fill="#8C5B42" stroke="#4D3127" strokeWidth="2.5" />
            <line x1="-32" y1="-22" x2="32" y2="-22" stroke="#3F2720" strokeWidth="3" />
            <line x1="-32" y1="-4" x2="32" y2="-4" stroke="#3F2720" strokeWidth="3" />
            <polygon points="-38,-44 0,-74 38,-44" fill="#6D4432" stroke="#4D3127" strokeWidth="2.5" />
          </g>

          {/* Two Cream Café Patio Umbrellas along Outer Left Deck Edge */}
          {[
            { x: -12, y: 405 },
            { x: -32, y: 555 },
          ].map((umb, uIdx) => (
            <g key={`rt-umb-${uIdx}`} transform={`translate(${umb.x}, ${umb.y})`}>
              <ellipse cx="0" cy="48" rx="44" ry="18" fill="#54332A" fillOpacity="0.28" />
              <rect x="-3.5" y="0" width="7" height="48" rx="2" fill="#64748B" />
              <ellipse cx="0" cy="-4" rx="56" ry="30" fill="#E8DCC4" stroke="#B8A382" strokeWidth="2.5" />
              <ellipse cx="0" cy="-9" rx="52" ry="26" fill="#FFFDF5" />
              <line x1="-48" y1="-8" x2="48" y2="-8" stroke="#E2D2B5" strokeWidth="1.8" />
              <line x1="0" y1="-34" x2="0" y2="16" stroke="#E2D2B5" strokeWidth="1.8" />
              <circle cx="0" cy="-9" r="5" fill="#B89B72" />
            </g>
          ))}

          {/* Right Neighboring Brick Apartment Building with Chimneys */}
          <polygon points="1320,80 3240,80 3240,1240 1500,1240" fill="#8E5444" />
          <polygon points="1330,65 1760,65 1760,920 1505,920" fill="#A66654" />
          <polygon points="1322,65 1760,65 1760,82 1332,82" fill="#E6D2B8" />
          <rect x="1480" y="18" width="24" height="48" rx="3" fill="#7D4334" />
          <rect x="1520" y="26" width="20" height="40" rx="3" fill="#6D382B" />

          {/* Slatted Wooden Pergola Canopy Over Right-Side Outdoor Kitchen */}
          <g transform={`translate(${(g.floorBackRight.x - 70).toFixed(1)}, ${(g.floorBackRight.y + 85).toFixed(1)})`}>
            <rect x="-44" y="0" width="12" height="190" rx="3" fill="#6D4432" />
            <rect x="96" y="0" width="12" height="190" rx="3" fill="#6D4432" />
            {Array.from({ length: 8 }, (_, sIdx) => (
              <polygon
                key={`rt-perg-${sIdx}`}
                points={`${-56 + sIdx * 6},${-28 + sIdx * 24} ${118 + sIdx * 6},${-28 + sIdx * 24} ${124 + sIdx * 6},${-15 + sIdx * 24} ${-50 + sIdx * 6},${-15 + sIdx * 24}`}
                fill={sIdx % 2 === 0 ? '#9E6240' : '#854D32'}
                stroke="#5A3320"
                strokeWidth="1.5"
              />
            ))}
          </g>
        </g>

        {/* Open-Air Dark Wrought-Iron Back Railing, Potted Olive/Cypress Trees & Tall Timber Festoon Light Posts */}
        <g>
          <rect
            x={g.floorBackLeft.x - 16}
            y={g.floorBackLeft.y - 48}
            width={backWallSpan + 32}
            height="48"
            fill="#1F2937"
            fillOpacity="0.14"
          />
          <rect
            x={g.floorBackLeft.x - 18}
            y={g.floorBackLeft.y - 52}
            width={backWallSpan + 36}
            height="7"
            rx="3.5"
            fill="#334155"
          />
          {Array.from({ length: 16 }, (_, pIdx) => {
            const px = g.floorBackLeft.x + (backWallSpan * pIdx) / 15;
            return (
              <rect
                key={`rt-bal-${pIdx}`}
                x={px - 2.5}
                y={g.floorBackLeft.y - 50}
                width="5"
                height="50"
                rx="1.5"
                fill="#334155"
              />
            );
          })}

          {/* Potted Olive & Cypress Trees Lining the Rooftop Railing */}
          {[0.06, 0.24, 0.32, 0.66, 0.75, 0.94].map((frac, tIdx) => {
            const tx = g.floorBackLeft.x + backWallSpan * frac;
            const ty = g.floorBackLeft.y - 6;
            return (
              <g key={`rt-tree-${tIdx}`} transform={`translate(${tx.toFixed(1)}, ${ty.toFixed(1)})`}>
                <polygon points="-14,0 14,0 11,-24 -11,-24" fill="#9A4E38" />
                <rect x="-16" y="-28" width="32" height="6" rx="2" fill="#B8684C" />
                <circle cx="-12" cy="-42" r="16" fill="#3A7A3D" />
                <circle cx="12" cy="-40" r="15" fill="#468C48" />
                <circle cx="0" cy="-54" r="19" fill="#5CA359" />
              </g>
            );
          })}

          {/* Tall Timber String-Light Posts & Warm Draped Festoon Bulbs + Lanterns */}
          {[0, 0.28, 0.72, 1].map((frac, sIdx) => {
            const px = g.floorBackLeft.x + backWallSpan * frac;
            return (
              <g key={`fest-pole-${sIdx}`}>
                <rect
                  x={px - 7}
                  y={g.floorBackLeft.y - 196}
                  width="14"
                  height="198"
                  rx="4"
                  fill="#7D4B34"
                />
                {(sIdx === 1 || sIdx === 2) && (
                  <g transform={`translate(${px}, ${g.floorBackLeft.y - 166})`}>
                    <circle cx="0" cy="0" r="26" fill={`url(#dioramaLampGlow-${id})`} />
                    <rect x="-8" y="-12" width="16" height="22" rx="4" fill="#FEF08A" stroke="#4D3127" strokeWidth="2.5" />
                  </g>
                )}
              </g>
            );
          })}
          {[
            [0, 0.28],
            [0.28, 0.72],
            [0.72, 1],
          ].map(([fA, fB], seg) => {
            const x1 = g.floorBackLeft.x + backWallSpan * fA;
            const x2 = g.floorBackLeft.x + backWallSpan * fB;
            const yPole = g.floorBackLeft.y - 188;
            const midX = (x1 + x2) / 2;
            return (
              <g key={`fest-arc-${seg}`}>
                <path
                  d={`M ${x1} ${yPole} Q ${midX} ${yPole + 54} ${x2} ${yPole}`}
                  fill="none"
                  stroke="#4D3127"
                  strokeWidth="3"
                />
                {[0.15, 0.32, 0.5, 0.68, 0.85].map((t, bIdx) => {
                  const bx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * midX + t * t * x2;
                  const by = (1 - t) * (1 - t) * yPole + 2 * (1 - t) * t * (yPole + 54) + t * t * yPole;
                  return (
                    <g key={bIdx} transform={`translate(${bx.toFixed(1)}, ${(by + 7).toFixed(1)})`}>
                      <circle cx="0" cy="0" r="18" fill={`url(#dioramaLampGlow-${id})`} />
                      <circle cx="0" cy="0" r="5.5" fill="#FEF08A" />
                    </g>
                  );
                })}
              </g>
            );
          })}
        </g>
      </g>
    );
  }

  return null;
};
