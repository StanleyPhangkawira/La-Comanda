import React, { useState } from 'react';
import { COURSE_METAS, COURSE_ORDER, type CourseId, useActiveCourse } from '../courses/activeCourse';
import { switchActiveCourse } from '../courses/courseBundles';
import { soundFX } from '../utils/sound';

interface CourseSwitcherPillProps {
  compact?: boolean;
}

export const CourseSwitcherPill: React.FC<CourseSwitcherPillProps> = ({ compact = false }) => {
  const [activeCourse] = useActiveCourse();
  const [loadingCourse, setLoadingCourse] = useState<CourseId | null>(null);

  return (
    <div
      role="group"
      aria-label="Language course switcher"
      className={`inline-flex items-center gap-0.5 bg-[#22121B] rounded-xl shadow-[inset_0_2px_4px_rgba(0,0,0,0.4)] shrink-0 ${
        compact ? 'p-0.5' : 'p-1'
      }`}
    >
      {COURSE_ORDER.map((cid) => {
        const meta = COURSE_METAS[cid];
        const isActive = activeCourse === cid;
        const isLoading = loadingCourse === cid;
        return (
          <button
            key={cid}
            type="button"
            title={`${meta.label} (${meta.proficiencyLabel})`}
            aria-busy={isLoading}
            onClick={() => {
              if (cid === activeCourse && !loadingCourse) return;
              soundFX.playUiClick();
              setLoadingCourse(cid);
              void switchActiveCourse(cid).finally(() => {
                setLoadingCourse((prev) => (prev === cid ? null : prev));
              });
            }}
            className={`${
              compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'
            } font-mono font-bold rounded-lg transition-all cursor-pointer ${
              isActive
                ? 'bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] text-[#2A1824] shadow-[0_2px_0_#9A571A]'
                : isLoading
                ? 'text-[#FDE68A] opacity-80 animate-pulse'
                : 'text-[#E8D8C0]/80 hover:text-white'
            }`}
          >
            {meta.shortCode}
          </button>
        );
      })}
    </div>
  );
};
