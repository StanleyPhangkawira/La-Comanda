import React, { useState, useEffect, useRef } from 'react';
import { ALMANAC_CATALOG, findVocabItemForToken } from '../data/vocabCatalog';
import { VocabItem } from '../types/game';

interface HighlightableSpanishTextProps {
  text: string;
  discoveredWordIds: string[];
  disableHints?: boolean;
  className?: string;
}

interface TextSegment {
  raw: string;
  vocabItem?: VocabItem;
}

const MULTIWORD_VOCAB = ALMANAC_CATALOG.filter((item) => item.headword.includes(' ')).sort(
  (a, b) => b.headword.length - a.headword.length
);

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
    const atBoundaryStart = /[\s¡¿"'([{-]/.test(prevChar) || cursor === 0;

    if (atBoundaryStart) {
      const remLower = remaining.toLowerCase();
      for (const phrase of MULTIWORD_VOCAB) {
        const hw = phrase.headword.toLowerCase();
        if (remLower.startsWith(hw)) {
          const afterChar = remaining[hw.length] ?? ' ';
          if (/[\s.,!?;:"')\]}-]/.test(afterChar)) {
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
    const leadMatch = rawToken.match(/^[¡¿"'([{-]+/);
    const trailMatch = rawToken.match(/[.,!?;:"')\]}]+$/);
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

export const HighlightableSpanishText: React.FC<HighlightableSpanishTextProps> = ({
  text,
  discoveredWordIds,
  disableHints = false,
  className = '',
}) => {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const containerRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    setOpenKey(null);
  }, [text]);

  useEffect(() => {
    if (!openKey) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenKey(null);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [openKey]);

  const discSet = new Set(discoveredWordIds);
  const segments = segmentSpanishText(text);

  return (
    <span ref={containerRef} className={className}>
      {segments.map((seg, idx) => {
        const item = seg.vocabItem;
        const isNewWord = Boolean(item && !discSet.has(item.id) && !disableHints);

        if (!isNewWord || !item) {
          return <React.Fragment key={idx}>{seg.raw}</React.Fragment>;
        }

        const cardKey = `${item.id}_${idx}`;
        const isOpen = openKey === cardKey;

        return (
          <span
            key={cardKey}
            className="relative inline-block align-baseline mx-0.5"
            onMouseEnter={() => setOpenKey(cardKey)}
            onMouseLeave={() => setOpenKey((prev) => (prev === cardKey ? null : prev))}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setOpenKey((prev) => (prev === cardKey ? null : cardKey));
              }}
              aria-label={seg.raw}
              className="inline-flex items-center px-2 py-0.5 rounded-xl border-2 border-[#F7BA55] bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#4A2B0A] shadow-[0_2px_0_#D97706] font-extrabold leading-tight transition-transform hover:-translate-y-0.5 cursor-pointer"
            >
              <span>{seg.raw}</span>
            </button>

            {isOpen && (
              <span
                role="tooltip"
                className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 z-50 min-w-[160px] max-w-[240px] px-3 py-2 rounded-xl bg-[#2A1824] text-[#FFFDF7] border-2 border-[#F7BA55] shadow-xl text-center pointer-events-none"
              >
                <span className="block text-sm font-display font-bold text-[#FDE68A] leading-snug">
                  {item.english}
                </span>
                <span className="block text-[11px] font-medium text-[#E8D8C0] mt-0.5">
                  {item.partOfSpeechLabel}
                </span>
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
};
