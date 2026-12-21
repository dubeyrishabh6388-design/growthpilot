import React from 'react';
import { Database, ShieldCheck, Clock } from 'lucide-react';

interface SourceBadgeProps {
  source: string;
  freshness?: string;
  isReadOnly?: boolean;
}

export const SourceBadge: React.FC<SourceBadgeProps> = ({ source, freshness, isReadOnly }) => {
  return (
    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#edf2ee] border border-[#dce5dc] text-[#111814] shadow-xs">
      <Database className="w-3 h-3 text-orange-500" />
      <span>{source}</span>
      {isReadOnly && (
        <span className="ml-1 px-2 py-0.5 rounded-full text-[10px] bg-amber-100 text-amber-800 border border-amber-200 font-bold">
          Read-Only
        </span>
      )}
      {freshness && (
        <span className="flex items-center gap-1 text-[11px] text-[#55635a] border-l border-[#dce5dc] pl-1.5">
          <Clock className="w-2.5 h-2.5" />
          {freshness}
        </span>
      )}
    </div>
  );
};
