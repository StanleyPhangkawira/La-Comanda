import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import {
  ALMANAC_CATALOG,
  findVocabItemForEnglishToken,
  findVocabItemForToken,
  getEnglishMultiwordPhrases,
} from '../data/vocabCatalog';
import { VocabItem } from '../types/game';

interface HighlightableSpanishTextProps {
  text: string;
  language?: 'es' | 'en';
  discoveredWordIds: string[];
  shiftNewWordIds?: string[];
  suppressWordIds?: string[];
  disableHints?: boolean;
  allowNewWordSpoilers?: boolean;
  hideGenderHint?: boolean;
  className?: string;
}

interface TextSegment {
  raw: string;
  vocabItem?: VocabItem;
}

const MULTIWORD_VOCAB = ALMANAC_CATALOG.filter((item) => item.headword.includes(' ')).sort(
  (a, b) => b.headword.length - a.headword.length
);

const ENGLISH_WRAPPER_PREFIX_RE =
  /^(?:Complete the (?:note|checklist|postcard|sign|welcome|schedule|message):|Type the Spanish (?:noun|verb|adjective|expression|phrase) for|How do you say)\s*/i;

const ENGLISH_GRAMMAR_PAREN_RE =
  /^\((?:all [^)]+|(?:in)?formal[^)]*|polite[^)]*|familiar[^)]*|spain[^)]*|plural[^)]*|singular[^)]*|masc\.?[^)]*|fem\.?[^)]*)\)/i;

function segmentSpanishText(text: string): TextSegment[] {
  if (!text) return [];
  const segments: TextSegment[] = [];
  let cursor = 0;

  while (cursor < text.length) {
    // Preserve whitespace runs as-is
    const wsMatch = text.slice(cursor).match(/^\s+/);
    if (wsMatch) {
      segments.push({ raw: wsMatch[0] });
      cursor += wsMatch[0].length;
      continue;
    }

    // Check multi-word phrases at word boundaries
    let matchedPhrase: { item: VocabItem; length: number } | null = null;
    const remaining = text.slice(cursor);
    const prevChar = cursor > 0 ? text[cursor - 1] : ' ';
    const atBoundaryStart = /[\s¡¿"'“‘([{-]/.test(prevChar) || cursor === 0;

    if (atBoundaryStart) {
      const remLower = remaining.toLowerCase();
      for (const phrase of MULTIWORD_VOCAB) {
        const hw = phrase.headword.toLowerCase();
        if (remLower.startsWith(hw)) {
          const afterChar = remaining[hw.length] ?? ' ';
          if (/[\s.,!?;:"'”’)\]}-]/.test(afterChar)) {
            matchedPhrase = { item: phrase, length: hw.length };
            break;
          }
        }
      }
    }

    if (matchedPhrase) {
      segments.push({
        raw: text.slice(cursor, cursor + matchedPhrase.length),
        vocabItem: matchedPhrase.item,
      });
      cursor += matchedPhrase.length;
      continue;
    }

    // Otherwise consume next non-whitespace token
    const tokMatch = remaining.match(/^\S+/);
    if (!tokMatch) break;
    const rawToken = tokMatch[0];
    const leadMatch = rawToken.match(/^[¡¿"'“‘([{-]+/);
    const trailMatch = rawToken.match(/[.,!?;:"'”’)\]}]+$/);
    const lead = leadMatch ? leadMatch[0] : '';
    const trail = trailMatch ? trailMatch[0] : '';
    const coreStart = lead.length;
    const coreEnd = rawToken.length - trail.length;
    const core = coreEnd > coreStart ? rawToken.slice(coreStart, coreEnd) : '';

    if (lead) segments.push({ raw: lead });
    if (core) {
      const item = findVocabItemForToken(core);
      segments.push({ raw: core, vocabItem: item });
    } else if (!lead && !trail) {
      segments.push({ raw: rawToken });
    }
    if (trail) segments.push({ raw: trail });

    cursor += rawToken.length;
  }

  return segments;
}

function segmentEnglishText(text: string): TextSegment[] {
  if (!text) return [];
  const segments: TextSegment[] = [];
  let cursor = 0;

  const prefixMatch = text.match(ENGLISH_WRAPPER_PREFIX_RE);
  if (prefixMatch) {
    segments.push({ raw: prefixMatch[0] });
    cursor = prefixMatch[0].length;
  }

  const englishMultiwordPhrases = getEnglishMultiwordPhrases();

  while (cursor < text.length) {
    const wsMatch = text.slice(cursor).match(/^\s+/);
    if (wsMatch) {
      segments.push({ raw: wsMatch[0] });
      cursor += wsMatch[0].length;
      continue;
    }

    const remaining = text.slice(cursor);
    const parenMatch = remaining.match(ENGLISH_GRAMMAR_PAREN_RE);
    if (parenMatch) {
      segments.push({ raw: parenMatch[0] });
      cursor += parenMatch[0].length;
      continue;
    }

    let matchedPhrase: { item: VocabItem; length: number } | null = null;
    const prevChar = cursor > 0 ? text[cursor - 1] : ' ';
    const atBoundaryStart = /[\s¡¿"'“‘([{-]/.test(prevChar) || cursor === 0;

    if (atBoundaryStart) {
      const remLower = remaining.toLowerCase();
      for (const entry of englishMultiwordPhrases) {
        if (remLower.startsWith(entry.phrase)) {
          const afterChar = remaining[entry.phrase.length] ?? ' ';
          if (/[\s.,!?;:"'”’)\]}-]/.test(afterChar)) {
            matchedPhrase = { item: entry.item, length: entry.phrase.length };
            break;
          }
        }
      }
    }

    if (matchedPhrase) {
      segments.push({
        raw: text.slice(cursor, cursor + matchedPhrase.length),
        vocabItem: matchedPhrase.item,
      });
      cursor += matchedPhrase.length;
      continue;
    }

    const tokMatch = remaining.match(/^\S+/);
    if (!tokMatch) break;
    const rawToken = tokMatch[0];
    const leadMatch = rawToken.match(/^[¡¿"'“‘([{-]+/);
    const trailMatch = rawToken.match(/(?:['’]s|[.,!?;:"'”’)\]}])+$/i);
    const lead = leadMatch ? leadMatch[0] : '';
    const trail = trailMatch ? trailMatch[0] : '';
    const coreStart = lead.length;
    const coreEnd = rawToken.length - trail.length;
    const core = coreEnd > coreStart ? rawToken.slice(coreStart, coreEnd) : '';

    if (lead) segments.push({ raw: lead });
    if (core) {
      const item = findVocabItemForEnglishToken(core);
      segments.push({ raw: core, vocabItem: item });
    } else if (!lead && !trail) {
      segments.push({ raw: rawToken });
    }
    if (trail) segments.push({ raw: trail });

    cursor += rawToken.length;
  }

  return segments;
}

export function findUndiscoveredItemsInChoice(
  text: string,
  discoveredWordIds: string[]
): VocabItem[] {
  const discSet = new Set(discoveredWordIds);
  const segs = segmentSpanishText(text);
  const seen = new Map<string, VocabItem>();
  for (const s of segs) {
    if (s.vocabItem && !discSet.has(s.vocabItem.id)) {
      seen.set(s.vocabItem.id, s.vocabItem);
    }
  }
  return Array.from(seen.values());
}

function formatPartOfSpeech(item: VocabItem, hideGenderHint: boolean): string {
  if (hideGenderHint && item.wordType === 'noun') {
    return 'noun';
  }
  return item.partOfSpeechLabel;
}

export const HighlightableSpanishText: React.FC<HighlightableSpanishTextProps> = ({
  text,
  language = 'es',
  discoveredWordIds,
  shiftNewWordIds = [],
  suppressWordIds = [],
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

  const discSet = new Set(discoveredWordIds);
  const shiftNewSet = new Set(shiftNewWordIds);
  const suppressSet = new Set(suppressWordIds);
  const segments = language === 'en' ? segmentEnglishText(text) : segmentSpanishText(text);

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
                language === 'en' ? `${seg.raw} — tap for Spanish` : `${seg.raw} — tap for English`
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
                <span className="block text-sm font-display font-bold text-[#FDE68A] leading-snug">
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
};

export const HighlightableBilingualText = HighlightableSpanishText;

