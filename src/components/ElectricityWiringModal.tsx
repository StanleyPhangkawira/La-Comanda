import React, { useMemo, useRef, useState, useEffect, useCallback } from 'react';
import { ALMANAC_CATALOG } from '../data/vocabCatalog';
import { VocabItem } from '../types/game';
import { soundFX } from '../utils/sound';
import { Zap, X, Check } from 'lucide-react';

interface ElectricityWiringModalProps {
  levelNumber: number;
  discoveredWordIds: string[];
  onSolved: () => void;
  onClose: () => void;
}

interface WirePair {
  id: string;
  spanish: string;
  english: string;
  color: string;
  shadowColor: string;
}

const WIRE_COLORS = [
  { color: '#F43F5E', shadowColor: '#9F1239' },
  { color: '#38BDF8', shadowColor: '#0369A1' },
  { color: '#FACC15', shadowColor: '#A16207' },
  { color: '#34D399', shadowColor: '#047857' },
  { color: '#C084FC', shadowColor: '#6B21A8' },
];

function formatEnglishShort(raw: string): string {
  const cleaned = raw
    .replace(/\s*\([^)]*\)/g, '')
    .split('/')[0]
    .trim();
  return cleaned || raw;
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const ElectricityWiringModal: React.FC<ElectricityWiringModalProps> = ({
  levelNumber,
  discoveredWordIds,
  onSolved,
  onClose,
}) => {
  const pairCount = levelNumber >= 75 ? 5 : levelNumber >= 35 ? 4 : 3;

  const { leftPairs, rightItems } = useMemo(() => {
    const discoveredSet = new Set(discoveredWordIds);
    const preferred = ALMANAC_CATALOG.filter(
      (item) =>
        (discoveredSet.has(item.id) || item.unlockShift < levelNumber) &&
        item.headword.length <= 20
    );
    const secondary = ALMANAC_CATALOG.filter(
      (item) => item.unlockShift <= levelNumber && item.headword.length <= 22
    );
    const pool = preferred.length >= pairCount ? preferred : secondary.length >= pairCount ? secondary : ALMANAC_CATALOG;

    const shuffled = shuffleArray<VocabItem>(pool);
    const picked: VocabItem[] = [];
    const seenEs = new Set<string>();
    const seenEn = new Set<string>();

    for (const item of shuffled) {
      const esKey = item.headword.trim().toLowerCase();
      const enShort = formatEnglishShort(item.english);
      const enKey = enShort.toLowerCase();
      if (!esKey || !enKey || seenEs.has(esKey) || seenEn.has(enKey)) continue;
      seenEs.add(esKey);
      seenEn.add(enKey);
      picked.push(item);
      if (picked.length >= pairCount) break;
    }

    const pairs: WirePair[] = picked.map((item, idx) => ({
      id: item.id,
      spanish: item.headword,
      english: formatEnglishShort(item.english),
      color: WIRE_COLORS[idx % WIRE_COLORS.length].color,
      shadowColor: WIRE_COLORS[idx % WIRE_COLORS.length].shadowColor,
    }));

    // Ensure right side isn't trivially identical in order to left side
    let shuffledRight = shuffleArray(pairs);
    if (
      shuffledRight.length > 1 &&
      shuffledRight.every((p, idx) => p.id === pairs[idx].id)
    ) {
      shuffledRight = [...shuffledRight.slice(1), shuffledRight[0]];
    }

    return { leftPairs: pairs, rightItems: shuffledRight };
  }, [levelNumber, discoveredWordIds, pairCount]);

  const boardRef = useRef<HTMLDivElement | null>(null);
  const leftNodeRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const rightNodeRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [errorPair, setErrorPair] = useState<{ leftId: string; rightId: string } | null>(null);
  const [dragWire, setDragWire] = useState<{
    leftId: string;
    x: number;
    y: number;
  } | null>(null);
  const [nodeCenters, setNodeCenters] = useState<{
    left: Record<string, { x: number; y: number }>;
    right: Record<string, { x: number; y: number }>;
  }>({ left: {}, right: {} });

  const measureCenters = useCallback(() => {
    const board = boardRef.current;
    if (!board) return;
    const bRect = board.getBoundingClientRect();
    const scaleX = board.offsetWidth > 0 ? bRect.width / board.offsetWidth : 1;
    const scaleY = board.offsetHeight > 0 ? bRect.height / board.offsetHeight : 1;
    const left: Record<string, { x: number; y: number }> = {};
    const right: Record<string, { x: number; y: number }> = {};

    for (const p of leftPairs) {
      const el = leftNodeRefs.current[p.id];
      if (el) {
        const r = el.getBoundingClientRect();
        left[p.id] = {
          x: (r.left - bRect.left + r.width / 2) / scaleX,
          y: (r.top - bRect.top + r.height / 2) / scaleY,
        };
      }
    }
    for (const p of rightItems) {
      const el = rightNodeRefs.current[p.id];
      if (el) {
        const r = el.getBoundingClientRect();
        right[p.id] = {
          x: (r.left - bRect.left + r.width / 2) / scaleX,
          y: (r.top - bRect.top + r.height / 2) / scaleY,
        };
      }
    }
    setNodeCenters((prev) => {
      const sameMap = (
        a: Record<string, { x: number; y: number }>,
        b: Record<string, { x: number; y: number }>
      ) => {
        const aKeys = Object.keys(a);
        const bKeys = Object.keys(b);
        if (aKeys.length !== bKeys.length) return false;
        for (const k of aKeys) {
          const av = a[k];
          const bv = b[k];
          if (
            !bv ||
            !Number.isFinite(bv.x) ||
            !Number.isFinite(bv.y) ||
            Math.abs(av.x - bv.x) >= 0.5 ||
            Math.abs(av.y - bv.y) >= 0.5
          ) {
            return false;
          }
        }
        return true;
      };
      if (sameMap(prev.left, left) && sameMap(prev.right, right)) return prev;
      return { left, right };
    });
  }, [leftPairs, rightItems]);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(measureCenters);
    const timerId = window.setTimeout(measureCenters, 80);
    const board = boardRef.current;
    let observer: ResizeObserver | null = null;
    if (board && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => measureCenters());
      observer.observe(board);
    }
    window.addEventListener('resize', measureCenters);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      observer?.disconnect();
      window.removeEventListener('resize', measureCenters);
    };
  }, [measureCenters]);

  const attemptConnect = useCallback(
    (leftId: string, rightId: string) => {
      if (matchedIds.includes(leftId) || matchedIds.includes(rightId)) return;
      if (leftId === rightId) {
        soundFX.playTileTap();
        const next = [...matchedIds, leftId];
        setMatchedIds(next);
        setSelectedLeftId(null);
        setErrorPair(null);
        if (next.length >= leftPairs.length) {
          window.setTimeout(() => {
            onSolved();
          }, 340);
        }
      } else {
        soundFX.playWrongPenalty();
        setErrorPair({ leftId, rightId });
        setSelectedLeftId(null);
        window.setTimeout(() => setErrorPair(null), 500);
      }
    },
    [matchedIds, leftPairs.length, onSolved]
  );

  useEffect(() => {
    if (!dragWire) return;
    const toLocalCoords = (clientX: number, clientY: number) => {
      const board = boardRef.current;
      if (!board) return { x: 0, y: 0 };
      const bRect = board.getBoundingClientRect();
      const scaleX = board.offsetWidth > 0 ? bRect.width / board.offsetWidth : 1;
      const scaleY = board.offsetHeight > 0 ? bRect.height / board.offsetHeight : 1;
      return {
        x: (clientX - bRect.left) / scaleX,
        y: (clientY - bRect.top) / scaleY,
      };
    };

    const handleMove = (e: PointerEvent) => {
      const pt = toLocalCoords(e.clientX, e.clientY);
      setDragWire((prev) => (prev ? { ...prev, x: pt.x, y: pt.y } : null));
    };
    const handleUp = (e: PointerEvent) => {
      const board = boardRef.current;
      if (board) {
        const pt = toLocalCoords(e.clientX, e.clientY);

        // Check proximity to any right terminal socket or button
        let hitRightId: string | null = null;
        let bestDist = 48;
        for (const p of rightItems) {
          const center = nodeCenters.right[p.id];
          if (!center) continue;
          const d = Math.hypot(pt.x - center.x, pt.y - center.y);
          if (d < bestDist) {
            bestDist = d;
            hitRightId = p.id;
          }
        }
        // Fallback element hit-test if dropped over the right word pill itself
        if (!hitRightId) {
          const el = document.elementFromPoint(e.clientX, e.clientY);
          const rightEl = el?.closest('[data-wire-right-id]') as HTMLElement | null;
          if (rightEl?.dataset.wireRightId) {
            hitRightId = rightEl.dataset.wireRightId;
          }
        }
        if (hitRightId) {
          attemptConnect(dragWire.leftId, hitRightId);
        }
      }
      setDragWire(null);
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [dragWire, rightItems, nodeCenters, attemptConnect]);

  const buildCablePath = (x1: number, y1: number, x2: number, y2: number) => {
    const dx = Math.max(38, Math.abs(x2 - x1) * 0.5);
    return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
  };

  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-xs flex items-center justify-center p-2 desktop:p-4 z-50">
      <div className="max-w-xl w-full cozy-slab-plum rounded-[22px] desktop:rounded-[32px] p-1.5 desktop:p-3 shadow-[0_0_55px_rgba(56,189,248,0.22)]">
        <div className="bg-gradient-to-b from-[#2E212B] to-[#1D141C] rounded-[16px] desktop:rounded-[24px] p-3 desktop:p-5 text-[#FFFDF7] space-y-2 desktop:space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 desktop:gap-3">
            <div className="flex items-center gap-2 desktop:gap-2.5">
              <div className="w-8 h-8 desktop:w-10 desktop:h-10 rounded-xl desktop:rounded-2xl bg-gradient-to-b from-[#FDE68A] to-[#EA9A35] text-[#2A1824] flex items-center justify-center shadow-[0_2px_0_#9A571A] desktop:shadow-[0_3px_0_#9A571A,inset_0_1.5px_0_rgba(255,255,255,0.7)]">
                <Zap className="w-4 h-4 desktop:w-5 desktop:h-5 fill-current" />
              </div>
              <div>
                <h3 className="text-base desktop:text-xl font-display font-bold text-[#FDE68A] leading-tight">
                  Breaker Panel
                </h3>
                <div className="text-[11px] desktop:text-xs font-mono font-bold text-[#D5C3A6]">
                  {matchedIds.length}/{leftPairs.length}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 desktop:w-9 desktop:h-9 rounded-xl bg-[#4B3242] hover:bg-[#5E4053] text-[#FDE68A] flex items-center justify-center shadow-[0_3px_0_#1D1119] active:translate-y-[2px] cursor-pointer"
              aria-label="Close Breaker Panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Interactive Wiring Board */}
          <div
            ref={boardRef}
            className={`relative rounded-xl desktop:rounded-2xl bg-[#191118] p-2.5 desktop:p-5 select-none touch-none shadow-[inset_0_3px_8px_rgba(0,0,0,0.45)] ${
              errorPair ? 'animate-shake-penalty' : ''
            }`}
          >
            {/* SVG Cable Layer */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none z-20"
              overflow="visible"
            >
              {matchedIds.map((id) => {
                const pair = leftPairs.find((p) => p.id === id);
                const cL = nodeCenters.left[id];
                const cR = nodeCenters.right[id];
                if (!pair || !cL || !cR) return null;
                const d = buildCablePath(cL.x, cL.y, cR.x, cR.y);
                return (
                  <g key={`wire-${id}`}>
                    <path
                      d={d}
                      fill="none"
                      stroke={pair.shadowColor}
                      strokeWidth="12"
                      strokeLinecap="round"
                    />
                    <path
                      d={d}
                      fill="none"
                      stroke={pair.color}
                      strokeWidth="7.5"
                      strokeLinecap="round"
                    />
                    <path
                      d={d}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeOpacity="0.45"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                    {/* Strain-relief cable plug ferrules seated directly over socket centers */}
                    <circle cx={cL.x} cy={cL.y} r="6.5" fill={pair.shadowColor} />
                    <circle cx={cL.x} cy={cL.y - 1} r="5.5" fill={pair.color} />
                    <circle cx={cR.x} cy={cR.y} r="6.5" fill={pair.shadowColor} />
                    <circle cx={cR.x} cy={cR.y - 1} r="5.5" fill={pair.color} />
                  </g>
                );
              })}

              {dragWire &&
                (() => {
                  const pair = leftPairs.find((p) => p.id === dragWire.leftId);
                  const cL = nodeCenters.left[dragWire.leftId];
                  if (!pair || !cL) return null;
                  const d = buildCablePath(cL.x, cL.y, dragWire.x, dragWire.y);
                  return (
                    <g>
                      <path
                        d={d}
                        fill="none"
                        stroke={pair.shadowColor}
                        strokeWidth="12"
                        strokeLinecap="round"
                      />
                      <path
                        d={d}
                        fill="none"
                        stroke={pair.color}
                        strokeWidth="7.5"
                        strokeLinecap="round"
                      />
                      <path
                        d={d}
                        fill="none"
                        stroke="#FFFFFF"
                        strokeOpacity="0.4"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                      <circle cx={cL.x} cy={cL.y} r="6" fill={pair.color} />
                      <circle cx={dragWire.x} cy={dragWire.y} r="6.5" fill={pair.shadowColor} />
                      <circle cx={dragWire.x} cy={dragWire.y - 1} r="5.5" fill={pair.color} />
                    </g>
                  );
                })()}
            </svg>

            {/* Left (Spanish) & Right (English) Terminals */}
            <div className="grid grid-cols-2 gap-6 desktop:gap-20 relative z-10">
              {/* Left Column */}
              <div className="flex flex-col gap-1.5 desktop:gap-3">
                {leftPairs.map((pair) => {
                  const isMatched = matchedIds.includes(pair.id);
                  const isSelected = selectedLeftId === pair.id || dragWire?.leftId === pair.id;
                  const isError = errorPair?.leftId === pair.id;
                  return (
                    <div
                      key={pair.id}
                      onPointerDown={(e) => {
                        if (isMatched) return;
                        e.preventDefault();
                        const board = boardRef.current;
                        if (board) {
                          const bRect = board.getBoundingClientRect();
                          const scaleX = board.offsetWidth > 0 ? bRect.width / board.offsetWidth : 1;
                          const scaleY =
                            board.offsetHeight > 0 ? bRect.height / board.offsetHeight : 1;
                          setDragWire({
                            leftId: pair.id,
                            x: (e.clientX - bRect.left) / scaleX,
                            y: (e.clientY - bRect.top) / scaleY,
                          });
                        }
                        setSelectedLeftId(pair.id);
                      }}
                      className={`relative flex items-center justify-between gap-1.5 desktop:gap-2 pl-2.5 pr-1.5 py-1.5 desktop:pl-3.5 desktop:pr-2 desktop:py-2.5 rounded-lg desktop:rounded-xl font-display font-bold text-xs desktop:text-base transition-all ${
                        isMatched
                          ? 'bg-[#1D3E34] text-[#86EFAC] shadow-[0_2px_0_#0D241E] desktop:shadow-[0_3px_0_#0D241E]'
                          : isError
                          ? 'bg-rose-900 text-rose-100 ring-2 ring-rose-400'
                          : isSelected
                          ? 'bg-[#54384B] text-[#FDE68A] ring-2 ring-[#FACC15] shadow-[0_2px_0_#291924] desktop:shadow-[0_3px_0_#291924]'
                          : 'bg-[#3B2836] hover:bg-[#493243] text-[#FFFDF7] shadow-[0_2px_0_#1D121A] desktop:shadow-[0_3px_0_#1D121A] cursor-grab active:cursor-grabbing'
                      }`}
                    >
                      <span className="truncate">{pair.spanish}</span>
                      <div
                        ref={(el) => {
                          leftNodeRefs.current[pair.id] = el;
                        }}
                        className="w-6 h-6 desktop:w-7 desktop:h-7 rounded-full flex items-center justify-center shrink-0 bg-[#241620] shadow-[inset_0_2px_3px_rgba(0,0,0,0.55)]"
                      >
                        <div
                          className="w-4 h-4 desktop:w-4.5 desktop:h-4.5 rounded-full flex items-center justify-center shadow-[0_1.5px_0_rgba(0,0,0,0.45)]"
                          style={{ backgroundColor: pair.color }}
                        >
                          {isMatched && <Check className="w-2.5 h-2.5 desktop:w-3 desktop:h-3 text-[#140B11]" strokeWidth={3.2} />}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Right Column */}
              <div className="flex flex-col gap-1.5 desktop:gap-3">
                {rightItems.map((pair) => {
                  const isMatched = matchedIds.includes(pair.id);
                  const isError = errorPair?.rightId === pair.id;
                  const activeColor = isMatched ? pair.color : '#8E7A88';
                  return (
                    <div
                      key={pair.id}
                      data-wire-right-id={pair.id}
                      onClick={() => {
                        if (isMatched || !selectedLeftId) return;
                        attemptConnect(selectedLeftId, pair.id);
                      }}
                      className={`relative flex items-center justify-between gap-1.5 desktop:gap-2 pl-1.5 pr-2.5 py-1.5 desktop:pl-2 desktop:pr-3.5 desktop:py-2.5 rounded-lg desktop:rounded-xl font-display font-bold text-xs desktop:text-base transition-all ${
                        isMatched
                          ? 'bg-[#1D3E34] text-[#86EFAC] shadow-[0_2px_0_#0D241E] desktop:shadow-[0_3px_0_#0D241E]'
                          : isError
                          ? 'bg-rose-900 text-rose-100 ring-2 ring-rose-400'
                          : selectedLeftId
                          ? 'bg-[#422D3C] hover:bg-[#543A4D] text-[#FFFDF7] shadow-[0_2px_0_#1D121A] desktop:shadow-[0_3px_0_#1D121A] cursor-pointer ring-1 ring-[#FDE68A]/40'
                          : 'bg-[#3B2836] text-[#E8D8C0] shadow-[0_2px_0_#1D121A] desktop:shadow-[0_3px_0_#1D121A]'
                      }`}
                    >
                      <div
                        ref={(el) => {
                          rightNodeRefs.current[pair.id] = el;
                        }}
                        className="w-6 h-6 desktop:w-7 desktop:h-7 rounded-full flex items-center justify-center shrink-0 bg-[#241620] shadow-[inset_0_2px_3px_rgba(0,0,0,0.55)]"
                      >
                        <div
                          className="w-4 h-4 desktop:w-4.5 desktop:h-4.5 rounded-full flex items-center justify-center shadow-[0_1.5px_0_rgba(0,0,0,0.45)]"
                          style={{ backgroundColor: activeColor }}
                        >
                          {isMatched && <Check className="w-2.5 h-2.5 desktop:w-3 desktop:h-3 text-[#140B11]" strokeWidth={3.2} />}
                        </div>
                      </div>
                      <span className="truncate text-right">{pair.english}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
