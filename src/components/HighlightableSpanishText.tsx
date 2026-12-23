import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { getActiveCourseId, getActiveCourseMeta } from '../courses/activeCourse';
import { VocabItem } from '../types/game';
import {
  MULTIWORD_BY_FIRST_WORD,
  segmentEnglishText,
  segmentSpanishText,
} from './highlightTextSegmentation';

export { MULTIWORD_BY_FIRST_WORD, segmentEnglishText, segmentSpanishText };

interface HighlightableSpanishTextProps {
  text: string;
  language?: 'es' | 'en';
  discoveredWordIds: string[];
  discoveredWordSet?: ReadonlySet<string>;
  shiftNewWordIds?: string[];
  shiftNewWordSet?: ReadonlySet<string>;
  suppressWordIds?: string[];
  suppressWordSet?: ReadonlySet<string>;
  disableHints?: boolean;
  allowNewWordSpoilers?: boolean;
  hideGenderHint?: boolean;
  className?: string;
}

const EMPTY_STRING_LIST: string[] = [];

function formatPartOfSpeech(item: VocabItem, hideGenderHint: boolean): string {
  if (hideGenderHint && item.wordType === 'noun') {
    return 'noun';
  }
  return item.partOfSpeechLabel;
}

export const HighlightableSpanishText: React.FC<HighlightableSpanishTextProps> = React.memo(({
  text,
  language = 'es',
  discoveredWordIds,
  discoveredWordSet,
  shiftNewWordIds = EMPTY_STRING_LIST,
  shiftNewWordSet,
  suppressWordIds = EMPTY_STRING_LIST,
  suppressWordSet,
  disableHints = false,
  allowNewWordSpoilers = true,
  hideGenderHint = false,
  className = '',
}) => {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [tooltipOffsetX, setTooltipOffsetX] = useState<number>(0);
  const [placeBelow, setPlaceBelow] = useState<boolean>(false);
  const containerRef = useRef<HTMLSpanElement | null>(null);
  const activeWordRef = useRef<HTMLSpanElement | null>(null);
  const activeTooltipRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    setOpenKey(null);
    setTooltipOffsetX(0);
    setPlaceBelow(false);
  }, [text, language]);

  useEffect(() => {
    if (!openKey) return;
    const handleOutside = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenKey(null);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenKey(null);
    };
    window.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      window.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [openKey]);

  useLayoutEffect(() => {
    if (!openKey || !activeWordRef.current || !activeTooltipRef.current) {
      setTooltipOffsetX(0);
      setPlaceBelow(false);
      return;
    }

    const wordRect = activeWordRef.current.getBoundingClientRect();
    const tipRect = activeTooltipRef.current.getBoundingClientRect();
    const drawerEl = activeWordRef.current.closest('.cozy-slab-cream');
    const bounds = drawerEl
      ? drawerEl.getBoundingClientRect()
      : { top: 8, left: 8, right: window.innerWidth - 8 };

    const safeLeft = bounds.left + 10;
    const safeRight = bounds.right - 10;
    const wordCenter = wordRect.left + wordRect.width / 2;
    const desiredLeft = wordCenter - tipRect.width / 2;
    const desiredRight = desiredLeft + tipRect.width;

    let shift = 0;
    if (desiredLeft < safeLeft) {
      shift = safeLeft - desiredLeft;
    } else if (desiredRight > safeRight) {
      shift = safeRight - desiredRight;
    }
    setTooltipOffsetX(Math.round(shift));
    setPlaceBelow(wordRect.top - tipRect.height - 14 < bounds.top + 4);
  }, [openKey]);

  const discSet = React.useMemo(
    () => discoveredWordSet ?? new Set(discoveredWordIds),
    [discoveredWordSet, discoveredWordIds]
  );
  const shiftNewSet = React.useMemo(
    () => shiftNewWordSet ?? new Set(shiftNewWordIds),
    [shiftNewWordSet, shiftNewWordIds]
  );
  const suppressSet = React.useMemo(
    () => suppressWordSet ?? new Set(suppressWordIds),
    [suppressWordSet, suppressWordIds]
  );
  const activeCourse = getActiveCourseId();
  const courseMeta = getActiveCourseMeta();
  const segments = React.useMemo(
    () => (language === 'en' ? segmentEnglishText(text) : segmentSpanishText(text)),
    [language, text, activeCourse]
  );

  return (
    <span ref={containerRef} className={className}>
      {segments.map((seg, idx) => {
        const item = seg.vocabItem;
        const isNewWord = Boolean(item && (shiftNewSet.has(item.id) || !discSet.has(item.id)));
        const isSuppressed = Boolean(item && suppressSet.has(item.id));
        const isAllowed = Boolean(
          item && !disableHints && (!isSuppressed || (allowNewWordSpoilers && isNewWord))
        );
        const isHighlighted = Boolean(isAllowed && isNewWord);

        if (!isAllowed || !item) {
          return <React.Fragment key={idx}>{seg.raw}</React.Fragment>;
        }

        const cardKey = `${language}_${item.id}_${idx}`;
        const isOpen = openKey === cardKey;
        const primaryGloss = language === 'en' ? item.headword : item.english;
        const posLabel = formatPartOfSpeech(item, hideGenderHint);

        return (
          <span
            key={cardKey}
            ref={isOpen ? activeWordRef : undefined}
            className={`relative inline-block align-baseline ${isHighlighted ? 'mx-0.5' : ''}`}
            onPointerEnter={(e) => {
              if (e.pointerType !== 'touch') {
                setTooltipOffsetX(0);
                setPlaceBelow(false);
                setOpenKey(cardKey);
              }
            }}
            onPointerLeave={(e) => {
              if (e.pointerType !== 'touch') {
                setOpenKey((prev) => (prev === cardKey ? null : prev));
              }
            }}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setTooltipOffsetX(0);
                setPlaceBelow(false);
                setOpenKey((prev) => (prev === cardKey ? null : cardKey));
              }}
              aria-label={
                language === 'en'
                  ? `${seg.raw} — tap for ${courseMeta.label}`
                  : `${seg.raw} — tap for English`
              }
              aria-expanded={isOpen}
              className={
                isHighlighted
                  ? `inline-flex items-center px-1.5 py-0.5 rounded-lg border-b-2 border-dotted border-[#D97706] font-extrabold leading-tight transition-colors cursor-pointer ${
                      isOpen
                        ? 'bg-[#FDE68A] text-[#2A1824]'
                        : 'bg-[#FEF3C7]/75 hover:bg-[#FDE68A]/85 text-[#4A2B0A]'
                    }`
                  : `inline-flex items-center px-0.5 -mx-0.5 rounded-md border-b border-dotted leading-tight transition-colors cursor-pointer ${
                      isOpen
                        ? 'bg-[#FDE68A] border-[#D97706] text-[#2A1824]'
                        : 'border-[#B89B72]/65 hover:border-[#D97706] hover:bg-[#FEF3C7]/65'
                    }`
              }
            >
              <span>{seg.raw}</span>
            </button>

            {isOpen && (
              <span
                ref={activeTooltipRef}
                role="tooltip"
                style={{
                  transform: `translateX(calc(-50% + ${tooltipOffsetX}px))`,
                }}
                className={`absolute left-1/2 z-50 w-max min-w-[132px] max-w-[220px] px-3 py-1.5 rounded-xl bg-[#2A1824] text-[#FFFDF7] border-2 border-[#F7BA55] shadow-[0_8px_18px_rgba(24,12,20,0.38)] text-center pointer-events-none ${
                  placeBelow ? 'top-full mt-2.5' : 'bottom-full mb-2.5'
                }`}
              >
                <span className="block text-sm font-sans font-bold text-[#FDE68A] leading-snug">
                  {primaryGloss}
                </span>
                <span className="block text-[10px] font-mono uppercase tracking-wide text-[#E8D8C0] mt-0.5">
                  {posLabel}
                </span>
                <span
                  aria-hidden="true"
                  style={{ transform: `translateX(calc(-50% - ${tooltipOffsetX}px))` }}
                  className={
                    placeBelow
                      ? 'absolute left-1/2 bottom-full -mb-[1px] w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-b-[6px] border-b-[#F7BA55]'
                      : 'absolute left-1/2 top-full -mt-[1px] w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[6px] border-t-[#F7BA55]'
                  }
                />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
});
