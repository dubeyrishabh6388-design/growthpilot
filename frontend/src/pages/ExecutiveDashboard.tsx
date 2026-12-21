import React, { useEffect, useState } from 'react';
import { api } from '../services/apiClient';
import { MetricCard } from '../components/MetricCard';
import { SourceBadge } from '../components/SourceBadge';
import {
  TrendingUp,
  Users,
  DollarSign,
  PieChart,
  AlertOctagon,
  CheckCircle,
  ExternalLink,
  RefreshCw,
  Plus,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export const ExecutiveDashboard: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [organicTrend, setOrganicTrend] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [overview, organic] = await Promise.all([
        api.getExecutiveOverview(),
        api.getOrganicAnalytics(),
      ]);
      setData(overview);
      setOrganicTrend(organic.timeSeries || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 sm:space-y-8 bg-[#f8faf8] dark:bg-[#0c100f] transition-colors duration-200">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111814] dark:text-[#f2f6f3]">
            Executive Marketing Intelligence
          </h1>
          <p className="text-xs sm:text-sm text-[#55635a] dark:text-[#8fa094] mt-1">
            Aggregated cross-channel performance, revenue attribution, and technical health monitoring.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-white dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] text-xs font-bold text-[#111814] dark:text-[#f2f6f3] hover:bg-[#edf2ee] dark:hover:bg-[#222f27] hover:border-orange-300 transition-all shadow-sm active:scale-95"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-orange-500 ${loading ? 'animate-spin' : ''}`} />
            <span>Sync Telemetry</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
        <MetricCard
          title="Organic Clicks (GSC)"
          value={data?.kpis?.organicClicks != null ? data.kpis.organicClicks.toLocaleString() : '—'}
          delta={data?.kpis?.organicClicks != null ? undefined : undefined}
          isPositive={true}
          subtext={
            data?.kpis?.organicClicks != null
              ? 'Search Console verified'
              : data?.meta?.channels?.gsc?.connected
              ? 'Integration connected (Awaiting data)'
              : 'Integration not connected'
          }
          icon={TrendingUp}
          badge="Organic"
        />

        <MetricCard
          title="Total Sessions (GA4)"
          value={data?.kpis?.totalSessions != null ? data.kpis.totalSessions.toLocaleString() : '—'}
          delta={undefined}
          isPositive={true}
          subtext={
            data?.kpis?.totalSessions != null
              ? 'Data-Driven Attribution'
              : data?.meta?.channels?.ga4?.connected
              ? 'Integration connected (Awaiting data)'
              : 'Integration not connected'
          }
          icon={Users}
          badge="Behavioral"
        />

        <MetricCard
          title="Paid Media Spend"
          value={data?.kpis?.paidSpendUSD != null ? `$${data.kpis.paidSpendUSD}` : '—'}
          delta={undefined}
          isPositive={true}
          subtext={
            data?.kpis?.paidSpendUSD != null
              ? 'Budget pacing on track'
              : data?.meta?.channels?.googleAds?.connected
              ? 'Integration connected (Awaiting data)'
              : 'Integration not connected'
          }
          icon={DollarSign}
          badge="Paid Ads"
        />

        <MetricCard
          title="Blended ROAS"
          value={data?.kpis?.blendedRoas != null ? `${data.kpis.blendedRoas}x` : '—'}
          delta={undefined}
          isPositive={true}
          subtext={
            data?.kpis?.blendedRoas != null
              ? 'Calculated attributed revenue'
              : 'Attributed conversion metrics pending'
          }
          icon={PieChart}
          badge="Attribution"
        />
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        <div className="bg-[#edf2ee] dark:bg-[#1a231e] border border-rose-200/80 dark:border-rose-900/50 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 flex items-center justify-center text-rose-600 dark:text-rose-400 shrink-0">
              <AlertOctagon className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#111814] dark:text-[#f2f6f3]">
                {data?.kpis?.criticalIssuesCount ?? 0} Critical SEO Issues Require Triage
              </div>
              <div className="text-xs text-[#55635a] dark:text-[#8fa094] mt-0.5">
                {(data?.kpis?.criticalIssuesCount ?? 0) > 0
                  ? 'Urgent SEO errors detected on tracked websites. Immediate remediation recommended.'
                  : 'No open critical technical SEO issues detected across tracked websites.'}
              </div>
            </div>
          </div>
          <a
            href="/seo-issues"
            className="text-xs font-bold text-rose-600 dark:text-rose-400 hover:text-rose-700 flex items-center justify-center gap-1 shrink-0 px-3 py-2 rounded-full bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 active:scale-95 transition-all"
          >
            <span>Triage Now</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="bg-[#edf2ee] dark:bg-[#1a231e] border border-orange-200/80 dark:border-orange-900/50 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="w-10 h-10 rounded-xl bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800/60 flex items-center justify-center text-orange-600 dark:text-orange-400 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#111814] dark:text-[#f2f6f3]">
                AI Optimization Recommendation Available
              </div>
              <div className="text-xs text-[#55635a] dark:text-[#8fa094] mt-0.5">
                Automated diagnostics analyze technical SEO, backlink health, and content gaps.
              </div>
            </div>
          </div>
          <a
            href="/ai-assistant"
            className="text-xs font-bold text-orange-600 dark:text-orange-400 hover:text-orange-700 flex items-center justify-center gap-1 shrink-0 px-3 py-2 rounded-full bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800/60 active:scale-95 transition-all"
          >
            <span>Review Recommendation</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Main Analytical Chart */}
      <div className="bg-white dark:bg-[#151d19] border border-[#dce5dc] dark:border-[#26332a] rounded-2xl p-4 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="text-base font-bold text-[#111814] dark:text-[#f2f6f3]">14-Day Organic Search Trend</h2>
            <p className="text-xs text-[#55635a] dark:text-[#8fa094] mt-0.5">
              Daily clicks and impression momentum across verified Google Search Console properties.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold shrink-0">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
              <span className="text-[#2d3731] dark:text-[#a2b3a7]">Organic Clicks</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#5c735c]" />
              <span className="text-[#2d3731] dark:text-[#a2b3a7]">Impressions (x10)</span>
            </div>
          </div>
        </div>

        <div className="h-72 w-full">
          {organicTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={organicTrend}>
                <defs>
                  <linearGradient id="clickGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" vertical={false} />
                <XAxis dataKey="date" stroke="#6b7a70" fontSize={11} tickLine={false} />
                <YAxis stroke="#6b7a70" fontSize={11} tickLine={false} />
                <Tooltip
                  cursor={{ stroke: '#ea580c', strokeWidth: 1.5, strokeDasharray: '3 3' }}
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-[#18241c] border border-[#27382d] rounded-xl px-3.5 py-2.5 shadow-2xl backdrop-blur-md">
                          <p className="text-[11px] font-medium text-slate-400">{label}</p>
                          <p className="text-sm font-bold text-orange-400 mt-1 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-orange-500" />
                            Clicks: {Number(payload[0].value).toLocaleString()}
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Area type="monotone" dataKey="clicks" stroke="#ea580c" strokeWidth={2.5} fillOpacity={1} fill="url(#clickGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center text-center p-6 bg-[#f8faf8] rounded-xl border border-dashed border-[#dce5dc]">
              <p className="text-sm font-bold text-[#111814]">No Organic Search Data Available</p>
              <p className="text-xs text-[#55635a] mt-1 max-w-sm">
                Connect Google Search Console or execute a sync run to populate empirical 14-day click and impression trends.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
