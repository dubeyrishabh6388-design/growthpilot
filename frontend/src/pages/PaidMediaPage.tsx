import React, { useEffect, useState } from 'react';
import { api } from '../services/apiClient';
import { MetricCard } from '../components/MetricCard';
import { SourceBadge } from '../components/SourceBadge';
import {
  DollarSign,
  TrendingUp,
  MousePointerClick,
  PieChart,
  ShieldAlert,
  Calendar,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export const PaidMediaPage: React.FC = () => {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    async function loadPaidData() {
      try {
        const res = await api.getPaidAnalytics();
        setData(res);
      } catch (err) {
        console.error(err);
      }
    }
    loadPaidData();
  }, []);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 bg-[#f8faf8] dark:bg-[#0c100f] text-[#111814] dark:text-[#f2f6f3] transition-colors duration-200">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#dce5dc] dark:border-[#26332a] pb-4 sm:pb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111814] dark:text-[#f2f6f3]">
            Paid Advertising & Campaigns
          </h1>
          <p className="text-xs sm:text-sm text-[#55635a] dark:text-[#8fa094] mt-1">
            Campaign hierarchy, daily spend pacing, impression share, CPC efficiency, and attributed conversion ROAS.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      {(() => {
        const hasData = Boolean(data?.timeSeries && data.timeSeries.length > 0);
        const totalClicks = hasData
          ? data.timeSeries.reduce((s: number, d: any) => s + (d.clicks || 0), 0)
          : null;
        const totalConversions = hasData
          ? data.timeSeries.reduce((s: number, d: any) => s + (d.conversions || 0), 0)
          : null;
        const totalSpend = hasData
          ? data.timeSeries.reduce((s: number, d: any) => s + parseFloat(d.spendUSD || 0), 0)
          : null;
        const avgCpc = totalClicks && totalClicks > 0 && totalSpend != null
          ? (totalSpend / totalClicks).toFixed(2)
          : null;
        const blendedRoas = data?.campaigns?.length > 0
          ? data.campaigns[0].roas
          : null;

        return (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 md:gap-5">
            <MetricCard
              title="Total Ad Spend (USD)"
              value={hasData && totalSpend != null ? `$${totalSpend.toFixed(2)}` : '—'}
              delta={hasData && data?.pacing?.burnRatePercent ? `${data.pacing.burnRatePercent}% Pacing` : undefined}
              isPositive={true}
              subtext={
                hasData && data?.pacing?.monthlyBudgetUSD
                  ? `Budget: $${Number(data.pacing.monthlyBudgetUSD).toLocaleString()} / month`
                  : data?.meta?.connected
                  ? 'Integration connected (Awaiting data)'
                  : 'Google Ads not connected'
              }
              icon={DollarSign}
              badge="Live Pacing"
            />
            <MetricCard
              title="Paid Clicks"
              value={totalClicks != null ? totalClicks.toLocaleString() : '—'}
              delta={undefined}
              isPositive={true}
              subtext={avgCpc ? `Avg CPC: $${avgCpc}` : 'Awaiting sync'}
              icon={MousePointerClick}
              badge="Clicks"
            />
            <MetricCard
              title="Conversions"
              value={totalConversions != null ? totalConversions.toLocaleString() : '—'}
              delta={undefined}
              isPositive={true}
              subtext={
                totalClicks && totalConversions
                  ? `CR: ${((totalConversions / totalClicks) * 100).toFixed(1)}%`
                  : 'Awaiting sync'
              }
              icon={TrendingUp}
              badge="Conversions"
            />
            <MetricCard
              title="Target ROAS"
              value={blendedRoas != null ? `${blendedRoas}x` : '—'}
              delta={undefined}
              isPositive={true}
              subtext="Attributed conversion value"
              icon={PieChart}
              badge="Performance"
            />
          </div>
        );
      })()}

      {/* Pacing & Daily Spend Chart */}
      <div className="bg-[#edf2ee] border border-[#dce5dc] rounded-xl sm:rounded-2xl p-4 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-4 sm:mb-6">
          <div>
            <h2 className="text-xs sm:text-sm font-bold text-[#111814]">Daily Spend & Pacing Timeline</h2>
            <p className="text-[11px] sm:text-xs text-[#55635a] mt-0.5">
              Daily budget consumption across active Search and Performance Max campaigns.
            </p>
          </div>
          <div className="self-start sm:self-auto text-[10px] sm:text-xs font-bold px-2.5 sm:px-3 py-1 rounded-full bg-white border border-[#dce5dc] text-[#111814] shadow-xs shrink-0">
            Status: {data?.pacing?.status || (data?.meta?.connected ? 'CONNECTED_NO_DATA' : 'NOT_CONFIGURED')}
          </div>
        </div>

        <div className="h-56 sm:h-64 w-full">
          {data?.timeSeries && data.timeSeries.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.timeSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" vertical={false} />
                <XAxis dataKey="date" stroke="#6b7a70" fontSize={11} tickLine={false} />
                <YAxis stroke="#6b7a70" fontSize={11} tickLine={false} />
                <Tooltip
                  cursor={false}
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-[#18241c] border border-[#27382d] rounded-xl px-3.5 py-2.5 shadow-2xl backdrop-blur-md">
                          <p className="text-[11px] font-medium text-slate-400">{label}</p>
                          <p className="text-sm font-bold text-orange-400 mt-1 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-orange-500" />
                            Spend: ${Number(payload[0].value).toFixed(2)}
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="spendUSD" fill="#ea580c" radius={[6, 6, 0, 0]} name="Spend ($)" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center text-center p-4 sm:p-6 bg-white rounded-xl border border-dashed border-[#dce5dc]">
              <p className="text-xs sm:text-sm font-bold text-[#111814]">No Paid Advertising Data Available</p>
              <p className="text-[11px] sm:text-xs text-[#55635a] mt-1 max-w-sm">
                Connect your Google Ads account to synchronize live campaign metrics, budget pacing, and attributed ROAS.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Campaigns Table */}
      <div className="bg-white border border-[#dce5dc] rounded-xl sm:rounded-2xl overflow-hidden shadow-xs">
        <div className="p-3.5 sm:p-5 border-b border-[#dce5dc] bg-[#edf2ee]">
          <h2 className="text-xs sm:text-sm font-bold text-[#111814]">Connected Google Ads Campaigns</h2>
          <p className="text-[11px] sm:text-xs text-[#55635a] mt-0.5">
            Synchronized campaign performance and efficiency metrics.
          </p>
        </div>

        <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
          <table className="w-full text-left text-xs min-w-[580px]">
            <thead className="bg-[#edf2ee] text-[#55635a] border-b border-[#dce5dc] uppercase font-bold text-[10px] sm:text-[11px]">
              <tr>
                <th className="py-2.5 sm:py-3 px-3 sm:px-5">Campaign Name</th>
                <th className="py-2.5 sm:py-3 px-3 sm:px-5 text-right">Spend</th>
                <th className="py-2.5 sm:py-3 px-3 sm:px-5 text-right">Clicks</th>
                <th className="py-2.5 sm:py-3 px-3 sm:px-5 text-right">Conversions</th>
                <th className="py-2.5 sm:py-3 px-3 sm:px-5 text-right">ROAS</th>
                <th className="py-2.5 sm:py-3 px-3 sm:px-5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#dce5dc] text-[#111814]">
              {data?.campaigns && data.campaigns.length > 0 ? (
                data.campaigns.map((camp: any) => (
                  <tr key={camp.id} className="hover:bg-slate-50">
                    <td className="py-2.5 sm:py-3.5 px-3 sm:px-5 font-bold text-[#111814]">{camp.name}</td>
                    <td className="py-2.5 sm:py-3.5 px-3 sm:px-5 text-right font-medium">${camp.spendUSD?.toLocaleString?.() || '0.00'}</td>
                    <td className="py-2.5 sm:py-3.5 px-3 sm:px-5 text-right text-[#55635a]">{camp.clicks?.toLocaleString?.() || 0}</td>
                    <td className="py-2.5 sm:py-3.5 px-3 sm:px-5 text-right text-[#111814]">{camp.conversions || 0}</td>
                    <td className="py-2.5 sm:py-3.5 px-3 sm:px-5 text-right text-orange-600 font-bold">{camp.roas}x</td>
                    <td className="py-2.5 sm:py-3.5 px-3 sm:px-5 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                        {camp.status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-6 sm:py-8 text-center text-[#55635a]">
                    <p className="font-bold text-xs sm:text-sm text-[#111814]">No campaigns synchronized</p>
                    <p className="text-[11px] sm:text-xs text-[#55635a] mt-1">Connect a Google Ads account to view active campaign hierarchies.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
