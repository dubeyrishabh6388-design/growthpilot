import React from 'react';
import { LucideIcon, ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  delta?: string;
  isPositive?: boolean;
  subtext?: string;
  icon: LucideIcon;
  badge?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  delta,
  isPositive = true,
  subtext,
  icon: Icon,
  badge,
}) => {
  return (
    <div className="bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] rounded-2xl p-4 sm:p-5 hover:border-orange-300 hover:shadow-md transition-all flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-[#55635a] dark:text-[#8fa094] min-w-0 break-words lg:truncate">
          {title}
        </span>
        <div className="hidden min-[390px]:flex w-8 h-8 rounded-xl bg-orange-500/10 border border-orange-500/20 items-center justify-center text-orange-600 dark:text-orange-400 shrink-0">
          <Icon className="w-4 h-4" />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-2xl font-bold tracking-tight text-[#111814] dark:text-white min-w-0 break-words lg:truncate">
          {value}
        </span>
        {delta && (
          <div
            className={`flex items-center text-xs font-bold px-2 py-0.5 rounded-full shrink-0 ${
              isPositive
                ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60'
                : 'text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60'
            }`}
          >
            {isPositive ? <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" /> : <ArrowDownRight className="w-3.5 h-3.5 mr-0.5" />}
            {delta}
          </div>
        )}
      </div>

      <div className="mt-2.5 flex items-center justify-between text-xs text-[#55635a] dark:text-[#8fa094] gap-2">
        <span className="min-w-0 break-words lg:truncate">{subtext || 'Compared to last period'}</span>
        {badge && (
          <span className="text-xs px-2 py-0.5 rounded-full bg-white dark:bg-[#121915] border border-[#dce5dc] dark:border-[#26332a] text-[#55635a] dark:text-[#8fa094] font-semibold shrink-0 hidden xs:inline-block">
            {badge}
          </span>
        )}
      </div>
    </div>
  );
};