import React from 'react';

export const LookSection: React.FC<{
  title: string;
  children: React.ReactNode;
}> = ({ title, children }) => (
  <div className="rounded-xl bg-[#211420]/90 border border-[#442C3D]/80 p-2.5 space-y-2">
    <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#F7BA55]/90">
      {title}
    </div>
    <div className="space-y-2">{children}</div>
  </div>
);

export const LookSlider: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix?: string;
  decimals?: number;
  onChange: (next: number) => void;
}> = ({ label, value, min, max, step, suffix = '', decimals = 2, onChange }) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between gap-2 text-[11px]">
      <span className="font-semibold text-[#EAD9C7] truncate">{label}</span>
      <span className="font-mono font-bold text-[#FDE68A] tabular-nums shrink-0">
        {value.toFixed(decimals)}
        {suffix}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="w-full h-1.5 rounded-full appearance-none bg-[#3B2536] accent-[#F7BA55] cursor-pointer"
    />
  </div>
);

export const LookColorRow: React.FC<{
  label: string;
  value: string;
  onChange: (hex: string) => void;
}> = ({ label, value, onChange }) => (
  <label className="flex items-center justify-between gap-2 text-[11px] cursor-pointer group">
    <span className="font-semibold text-[#EAD9C7] group-hover:text-white transition-colors truncate">
      {label}
    </span>
    <span className="flex items-center gap-1.5 shrink-0">
      <span className="font-mono text-[10px] uppercase text-[#C9B3A1] tabular-nums">
        {value}
      </span>
      <span
        className="relative w-7 h-5 rounded-md border border-white/25 shadow-inner overflow-hidden shrink-0"
        style={{ backgroundColor: value }}
      >
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
        />
      </span>
    </span>
  </label>
);

export const LookToggle: React.FC<{
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}> = ({ label, checked, onChange }) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    className="w-full flex items-center justify-between gap-2 text-[11px] cursor-pointer py-0.5"
  >
    <span className="font-semibold text-[#EAD9C7]">{label}</span>
    <span
      className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${
        checked ? 'bg-[#39A086] justify-end' : 'bg-[#3D2738] justify-start'
      }`}
    >
      <span className="w-4 h-4 rounded-full bg-[#FFFDF7] shadow-sm" />
    </span>
  </button>
);

export function LookSegmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: ReadonlyArray<{ value: T; label: string }>;
  onChange: (next: T) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="text-[11px] font-semibold text-[#EAD9C7]">{label}</div>
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`py-1 px-1.5 rounded-lg font-mono font-bold text-[10px] transition-colors cursor-pointer ${
                active
                  ? 'bg-[#F7BA55] text-[#22121B]'
                  : 'bg-[#2E1C2B] text-[#CDB7A6] hover:bg-[#3C2538]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
