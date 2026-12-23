import React from 'react';

export function LexPunchLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <img
        src={`${import.meta.env.BASE_URL}lexpunch-logo.png`}
        alt="LexPunch Logo"
        className="h-10 w-10 rounded-xl object-cover shadow-sm ring-1 ring-purple-400/30"
      />
      {!compact && (
        <div>
          <div className="font-heading text-lg font-bold tracking-tight text-[#17151D] dark:text-[#F8F7FA]">
            Lex<span className="text-[#AB2CB3]">Punch</span>
          </div>
          <div className="text-[11px] font-medium tracking-wide text-slate-500 dark:text-slate-400">
            by LexionTech Solution
          </div>
        </div>
      )}
    </div>
  );
}
