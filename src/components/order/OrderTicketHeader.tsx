import React from 'react';
import { Phone, X } from 'lucide-react';
import { ActivePhoneCall, CustomerParty, TicketQuestion } from '../../types/game';
import { BistroSuitEmblemSVG } from '../floor/FloorSharedWidgetsSVGs';
import { VoxelCustomerSVG } from '../VoxelCustomerSVG';

interface OrderTicketHeaderProps {
  activeMenuSource: 'TABLE' | 'PHONE' | null;
  activeParty: CustomerParty | null;
  selectedSlotIndex: number | null;
  activePhoneCall: ActivePhoneCall | null;
  activeTicketQuestion: TicketQuestion;
  archetypeLabel?: string;
  onCloseMenu: () => void;
}

export const OrderTicketHeader: React.FC<OrderTicketHeaderProps> = ({
  activeMenuSource,
  activeParty,
  selectedSlotIndex,
  activePhoneCall,
  activeTicketQuestion,
  archetypeLabel,
  onCloseMenu,
}) => {
  const leadCustomer = activeParty?.customers[0];

  return (
    <div className="flex items-center justify-between gap-2 pb-2 desktop:pb-3 border-b-2 border-dashed border-[#DFCEB2]">
      {activeMenuSource === 'TABLE' &&
      activeParty &&
      selectedSlotIndex !== null &&
      leadCustomer ? (
        <div className="flex items-center gap-2 desktop:gap-2.5 min-w-0">
          <div className="w-10 h-10 desktop:w-14 desktop:h-14 rounded-xl desktop:rounded-2xl bg-[#F4EBD9] shadow-[inset_0_2px_4px_rgba(42,24,36,0.1)] flex items-center justify-center shrink-0 overflow-hidden">
            <svg viewBox="-22 -36 44 50" className="w-9 h-9 desktop:w-12 desktop:h-12">
              <VoxelCustomerSVG
                x={0}
                y={8}
                variant={leadCustomer.avatarVariant}
                archetype={activeParty.archetype}
                facing="front"
                served={false}
                isCurrentTarget={true}
                seatIndex={0}
                size="normal"
                scaleMult={1.08}
                isAngry={activeParty.hearts <= 1}
                colorId={activeParty.colorId}
              />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-display font-bold text-sm desktop:text-lg text-[#2A1824] leading-none">
                Table {selectedSlotIndex + 1} · {activeParty.size}p
              </span>
              <svg viewBox="-12 -12 24 24" className="w-4 h-4 desktop:w-5 desktop:h-5 shrink-0">
                <BistroSuitEmblemSVG colorId={activeParty.colorId} size={0.95} />
              </svg>
            </div>
            <div className="font-display font-bold text-[11px] desktop:text-xs text-[#694656] mt-0.5 desktop:mt-1 truncate">
              {archetypeLabel} · {activeTicketQuestion.dishName}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 desktop:gap-2.5 min-w-0">
          <div className="w-8 h-8 desktop:w-11 desktop:h-11 rounded-xl desktop:rounded-2xl bg-[#E7F8F3] shadow-[inset_0_2px_4px_rgba(20,61,51,0.14)] flex items-center justify-center shrink-0">
            <Phone className="w-4 h-4 desktop:w-5 desktop:h-5 text-[#143D33]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-display font-bold text-sm desktop:text-lg text-[#2A1824] leading-none">
                Phone Takeout
              </span>
              <span className="px-1.5 py-0.5 rounded-md bg-[#14B8A6] text-white font-mono text-[9px] desktop:text-[10px] font-extrabold">
                TO-GO
              </span>
            </div>
            <div className="font-display font-bold text-[11px] desktop:text-xs text-[#694656] mt-0.5 desktop:mt-1 truncate">
              {activePhoneCall?.callerName} · {activeTicketQuestion.dishName}
            </div>
          </div>
        </div>
      )}

      <button
        onClick={onCloseMenu}
        className="w-7 h-7 desktop:w-9 desktop:h-9 rounded-lg desktop:rounded-xl bg-gradient-to-b from-[#F7EFE2] to-[#E5D4B7] hover:brightness-105 text-[#3D2432] shadow-[0_2px_0_#BEA986] desktop:shadow-[0_3px_0_#BEA986,inset_0_1.5px_0_rgba(255,255,255,0.8)] active:translate-y-[2px] flex items-center justify-center cursor-pointer transition-all shrink-0"
        title="Close Menu Book"
        aria-label="Close Menu Book"
      >
        <X className="w-3.5 h-3.5 desktop:w-4 desktop:h-4" />
      </button>
    </div>
  );
};
