import React, { memo } from "react";

interface KPICardProps {
  title: string;
  value: string | number;
}

export const KPICard = memo(({ title, value }: KPICardProps) => {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 flex flex-col justify-center text-right overflow-hidden">
      <h3 className="text-sm text-slate-400 font-medium tracking-wide uppercase truncate">{title}</h3>
      <p className="text-2xl font-bold text-white mt-1 tabular-nums truncate">{value}</p>
    </div>
  );
});
KPICard.displayName = "KPICard";
