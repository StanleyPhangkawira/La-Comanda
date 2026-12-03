import React from 'react';
import {
  PracticeFilterMode,
  StarDifficulty,
  StepDefinition,
  TopicDefinition,
} from '../../types/game';
import { soundFX } from '../../utils/sound';
import { Play, Star, X } from 'lucide-react';

export type PendingPracticeTarget =
  | { kind: 'TOPIC'; topic: TopicDefinition }
  | { kind: 'RECIPE'; step: StepDefinition };

interface StudyHubPracticeModalProps {
  target: PendingPracticeTarget;
  practiceInputMode: PracticeFilterMode;
  setPracticeInputMode: (mode: PracticeFilterMode) => void;
  onSelectTopicDrill: (
    topic: TopicDefinition,
    difficulty: StarDifficulty,
    inputMode: PracticeFilterMode
  ) => void;
  onSelectStepDrill: (
    step: StepDefinition,
    difficulty: StarDifficulty,
    inputMode: PracticeFilterMode
  ) => void;
  onClose: () => void;
}

const INPUT_MODES = [
  { id: 'MIXED', label: 'Mixed' },
  { id: 'CHOICE_ONLY', label: 'Choices' },
  { id: 'WRITING_CLOZE', label: 'Typing' },
  { id: 'WORD_BANK', label: 'Word Bank' },
  { id: 'FILL_BLANKS', label: 'Fill Blanks' },
] as const;

const DIFFICULTY_OPTIONS: Array<{
  diff: StarDifficulty;
  tableCount: number;
  label: string;
  desc: string;
  cardClass: string;
}> = [
  {
    diff: 1,
    tableCount: 8,
    label: '1★ Relaxed',
    desc: 'Comfortable pace · Ideal for focus',
    cardClass:
      'bg-gradient-to-b from-[#E7F8F3] to-[#C8ECE3] hover:brightness-[1.02] text-[#143D33] shadow-[0_4px_0_#469A90]',
  },
  {
    diff: 2,
    tableCount: 10,
    label: '2★ Busy',
    desc: 'Brisk café rhythm',
    cardClass:
      'bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] hover:brightness-[1.02] text-[#4A2B0A] shadow-[0_4px_0_#C9832B]',
  },
  {
    diff: 3,
    tableCount: 12,
    label: '3★ Peak Rush',
    desc: 'Fast service challenge',
    cardClass:
      'bg-gradient-to-b from-[#FDE8EC] to-[#F6C8D1] hover:brightness-[1.02] text-[#4F1926] shadow-[0_4px_0_#B26070]',
  },
];

export const StudyHubPracticeModal: React.FC<StudyHubPracticeModalProps> = ({
  target,
  practiceInputMode,
  setPracticeInputMode,
  onSelectTopicDrill,
  onSelectStepDrill,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-2.5 desktop:p-4">
      <div className="max-w-lg mobile:max-w-[360px] mobile-landscape:max-w-[540px] w-full cozy-slab-plum rounded-[24px] desktop:rounded-[32px] p-2 desktop:p-3 animate-customer-pop">
        <div className="cozy-slab-cream rounded-[18px] desktop:rounded-[24px] p-3.5 desktop:p-6 text-[#2A1824] space-y-2.5 desktop:space-y-4">
          <div className="flex items-start justify-between gap-3 border-b-2 border-dashed border-[#DFCEB2] pb-3">
            <div className="min-w-0">
              <span className="text-xs font-display font-bold uppercase tracking-wider text-[#9A571A]">
                {target.kind === 'TOPIC'
                  ? 'Topic Practice · Exclusive'
                  : 'Grammar Recipe · Exclusive'}
              </span>
              <h2 className="text-xl desktop:text-2xl font-display font-bold text-[#2A1824] leading-tight">
                {target.kind === 'TOPIC'
                  ? `Topic ${target.topic.topicNumber}: ${target.topic.title}`
                  : `Recipe #${target.step.stepNumber}: ${target.step.title}`}
              </h2>
              <p className="text-xs font-semibold text-[#694656] mt-1">
                {target.kind === 'TOPIC' ? target.topic.situation : target.step.summary}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                soundFX.playUiBack();
                onClose();
              }}
              className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#F7EFE2] to-[#E5D4B7] hover:brightness-105 text-[#3D2432] shadow-[0_4px_0_#BEA986,inset_0_1.5px_0_rgba(255,255,255,0.8)] active:translate-y-[2px] flex items-center justify-center cursor-pointer shrink-0 transition-all"
              aria-label="Close difficulty picker"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F4EBD9] px-3 py-2 rounded-2xl shadow-[inset_0_2px_4px_rgba(42,24,36,0.08)]">
            <span className="text-xs font-display font-bold uppercase tracking-wider text-[#694656]">
              Question Style
            </span>
            <div className="flex flex-wrap items-center gap-1 bg-[#E8DBC5] p-1 rounded-xl">
              {INPUT_MODES.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setPracticeInputMode(opt.id);
                  }}
                  className={`px-2.5 py-1 rounded-lg font-display font-bold text-xs whitespace-nowrap transition-all cursor-pointer ${
                    practiceInputMode === opt.id
                      ? 'bg-gradient-to-b from-[#5A3A4A] to-[#412836] text-[#FDE68A] shadow-[0_2px_0_#24131D]'
                      : 'text-[#3D2432] hover:bg-[#DFCEB2]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 desktop:space-y-3 mobile-landscape:grid mobile-landscape:grid-cols-3 mobile-landscape:gap-2 mobile-landscape:space-y-0">
            {DIFFICULTY_OPTIONS.map((opt) => (
              <button
                key={opt.diff}
                type="button"
                onClick={() => {
                  soundFX.playUiNode();
                  if (target.kind === 'TOPIC') {
                    onSelectTopicDrill(target.topic, opt.diff, practiceInputMode);
                  } else {
                    onSelectStepDrill(target.step, opt.diff, practiceInputMode);
                  }
                  onClose();
                }}
                className={`w-full p-2.5 desktop:p-4 rounded-xl desktop:rounded-2xl text-left transition-all flex items-center justify-between gap-2 cursor-pointer active:translate-y-[3px] ${opt.cardClass}`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-0.5 text-[#D97706] shrink-0">
                      {Array.from({ length: opt.diff }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-[#F7BA55] text-[#B45309]" />
                      ))}
                    </span>
                    <span className="font-display font-bold text-sm desktop:text-base truncate">
                      {opt.label}
                    </span>
                  </div>
                  <div className="text-[11px] desktop:text-xs font-semibold opacity-85 mt-0.5 mobile-landscape:hidden">
                    {opt.tableCount} Tables · {opt.desc}
                  </div>
                </div>
                <Play className="w-4 h-4 fill-current shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
