import React from 'react';

interface SnapSlotLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

export const SnapSlotLogo: React.FC<SnapSlotLogoProps> = ({ 
  className = '', 
  size = 'md',
  showTagline = true,
}) => {
  const imgSizes = {
    sm: 'h-8 w-auto max-w-[110px]',
    md: 'h-10 w-auto max-w-[140px]',
    lg: 'h-12 w-auto max-w-[170px]'
  };

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      {/* Authentic SnapSlot brand logo uploaded by user */}
      <img
        src="/logo.jpg"
        alt="SnapSlot — Flexible Hourly Stays & Micro-Spaces"
        className={`${imgSizes[size]} object-contain rounded-xl shadow-xs`}
        onError={(e) => {
          // Fallback if image path has issue
          e.currentTarget.style.display = 'none';
        }}
      />
      <div className="flex flex-col leading-none">
        <span className="text-xl font-black tracking-tight text-slate-900 font-serif">
          Snap<span className="text-blue-600">Slot</span>
        </span>
        {showTagline && (
          <span className="text-[9px] uppercase tracking-widest text-slate-500 font-bold mt-0.5">
            Hourly Stays & Spaces
          </span>
        )}
      </div>
    </div>
  );
};
