import React, { useEffect, useState } from 'react';
import { api } from '../services/apiClient';
import { MetricCard } from '../components/MetricCard';
import { SourceBadge } from '../components/SourceBadge';
import {
  Activity,
  Search,
  ExternalLink,
  Play,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';

export const SeoDashboard: React.FC = () => {
  const [organic, setOrganic] = useState<any>(null);
  const [websites, setWebsites] = useState<any[]>([]);
  const [crawling, setCrawling] = useState(false);
  const [crawlMessage, setCrawlMessage] = useState('');

  const loadData = async () => {
    try {
      const [orgData, sites] = await Promise.all([
        api.getOrganicAnalytics(),
        api.getWebsites(),
      ]);
      setOrganic(orgData);
      setWebsites(sites);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRunCrawl = async () => {
    if (websites.length === 0) return;
    setCrawling(true);
    setCrawlMessage(`Dispatched asynchronous crawl job for ${websites[0].domain} to BullMQ queue...`);
    try {
      const run = await api.triggerCrawl(websites[0].id, 3, 50);
      const crawlRunId = run.id;

      // Poll crawl status
      let attempts = 0;
      const pollInterval = setInterval(async () => {
        attempts++;
        try {
          const statusRun = await api.getCrawlRun(crawlRunId);
          if (statusRun.status === 'COMPLETED') {
            clearInterval(pollInterval);
            setCrawlMessage(`Crawl completed for ${websites[0].domain}: ${statusRun.pagesCrawled} pages inspected, health score: ${statusRun.healthScore}/100.`);
            setCrawling(false);
            await loadData();
          } else if (statusRun.status === 'FAILED') {
            clearInterval(pollInterval);
            setCrawlMessage(`Crawl failed: ${statusRun.errorMessage || 'Unknown error'}`);
            setCrawling(false);
          } else {
            setCrawlMessage(`Crawl running (${statusRun.status})... inspected ${statusRun.pagesCrawled || 0} pages`);
          }
        } catch {
          // ignore poll errors
        }

        if (attempts > 60) {
          clearInterval(pollInterval);
          setCrawling(false);
          setCrawlMessage('Crawl is still running in background. Check back shortly.');
        }
      }, 1500);
    } catch (err: any) {
      setCrawlMessage(`Crawl failed to dispatch: ${err.message}`);
      setCrawling(false);
    }
  };

  const primarySite = websites[0];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 bg-[#f8faf8] dark:bg-[#0c100f] text-[#111814] dark:text-[#f2f6f3] transition-colors duration-200">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 border-b border-[#dce5dc] dark:border-[#26332a] pb-4 sm:pb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111814] dark:text-[#f2f6f3]">
            Technical SEO & Search Performance
          </h1>
          <p className="text-xs sm:text-sm text-[#55635a] dark:text-[#8fa094] mt-1">
            Crawl findings, keyword movements, broken link detection, and remediation tasks.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleRunCrawl}
            disabled={crawling}
            className="flex items-center justify-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-500/20 active:scale-95 transition-all disabled:opacity-50 shrink-0"
          >
            <Play className={`w-3.5 h-3.5 ${crawling ? 'animate-pulse' : ''}`} />
            <span>{crawling ? 'Crawling Domain...' : 'Run New Crawl'}</span>
          </button>
        </div>
      </div>

      {crawlMessage && (
        <div className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800/60 text-xs text-orange-900 dark:text-orange-200 font-semibold flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-orange-600 shrink-0" />
            <span>{crawlMessage}</span>
          </div>
          <button onClick={() => setCrawlMessage('')} className="text-orange-600 hover:text-orange-800 font-bold">✕</button>
        </div>
      )}

      {/* KPI Cards (Compact 2-col on Mobile) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 md:gap-5">
        <MetricCard
          title="SEO Health Score"
          value={primarySite?.healthScore != null ? `${primarySite.healthScore}/100` : '—'}
          delta={undefined}
          isPositive={true}
          subtext={primarySite?.healthScore != null ? "Weighted audit algorithm" : "Pending crawl audit"}
          icon={Activity}
          badge="Audit Engine"
        />
        <MetricCard
          title="Pages Crawled"
          value={primarySite?.pagesCrawled != null ? `${primarySite.pagesCrawled} URLs` : '0 URLs'}
          subtext={primarySite?.lastCrawledAt ? `Last crawled: ${new Date(primarySite.lastCrawledAt).toLocaleDateString()}` : "Click 'Run New Crawl' to inspect"}
          icon={CheckCircle2}
          badge="Crawl Bounded"
        />
        <MetricCard
          title="Open SEO Findings"
          value={primarySite?.openIssuesCount != null ? `${primarySite.openIssuesCount}` : '0'}
          delta={undefined}
          isPositive={false}
          subtext="Requires specialist triage"
          icon={AlertTriangle}
          badge="Remediation"
        />
        <MetricCard
          title="Avg Search Position"
          value={
            organic?.topQueries && organic.topQueries.length > 0
              ? (
                  organic.topQueries.reduce((acc: number, q: any) => acc + (q.position || 0), 0) /
                  organic.topQueries.length
                ).toFixed(1)
              : '—'
          }
          delta={undefined}
          isPositive={true}
          subtext={
            organic?.topQueries && organic.topQueries.length > 0
              ? `Across ${organic.topQueries.length} tracked queries`
              : organic?.meta?.connected
              ? "Awaiting search console data"
              : "Search Console not connected"
          }
          icon={Search}
          badge="GSC Verified"
        />
      </div>

      {/* Top Search Queries Table */}
      <div className="bg-white border border-[#dce5dc] rounded-2xl overflow-hidden shadow-sm">
        <div className="p-5 border-b border-[#dce5dc] flex items-center justify-between bg-white">
          <div>
            <h2 className="text-base font-bold text-[#111814]">Top Organic Search Queries (GSC)</h2>
            <p className="text-xs text-[#55635a] mt-0.5">
              Verified search console clicks, impressions, CTR, and average SERP rankings.
            </p>
          </div>
          <a
            href="/seo-issues"
            className="text-xs text-orange-600 hover:text-orange-700 font-bold flex items-center gap-1"
          >
            <span>View All Issues & Triage</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
          <table className="w-full text-left text-xs min-w-[580px]">
            <thead className="bg-[#edf2ee] text-[#55635a] border-b border-[#dce5dc] uppercase font-bold">
              <tr>
                <th className="py-2.5 sm:py-3 px-3 sm:px-5">Query String</th>
                <th className="py-2.5 sm:py-3 px-3 sm:px-5 text-right">Clicks</th>
                <th className="py-2.5 sm:py-3 px-3 sm:px-5 text-right">Impressions</th>
                <th className="py-2.5 sm:py-3 px-3 sm:px-5 text-right">CTR</th>
                <th className="py-2.5 sm:py-3 px-3 sm:px-5 text-right">Avg Position</th>
                <th className="py-2.5 sm:py-3 px-3 sm:px-5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf2ee] text-[#111814]">
              {organic?.topQueries && organic.topQueries.length > 0 ? (
                organic.topQueries.map((row: any, idx: number) => (
                  <tr key={idx} className="hover:bg-[#f8faf8] transition-colors">
                    <td className="py-3.5 px-5 font-bold text-[#111814] flex items-center gap-2">
                      <Search className="w-3.5 h-3.5 text-orange-500" />
                      <span>{row.query}</span>
                    </td>
                    <td className="py-3.5 px-5 text-right font-black">{row.clicks.toLocaleString()}</td>
                    <td className="py-3.5 px-5 text-right text-[#55635a] font-medium">{row.impressions.toLocaleString()}</td>
                    <td className="py-3.5 px-5 text-right text-emerald-700 font-bold">{row.ctr}</td>
                    <td className="py-3.5 px-5 text-right">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#edf2ee] border border-[#dce5dc] font-bold text-[#111814]">
                        #{row.position}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-center">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Active
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#55635a]">
                    <p className="text-sm font-bold text-[#111814]">No Organic Search Data Available</p>
                    <p className="text-xs text-[#6b7a70] mt-1 max-w-md mx-auto">
                      {organic?.meta?.connected
                        ? "Google Search Console is connected. Execute a sync run from Settings or wait for the scheduled job to populate query analytics."
                        : "Connect Google Search Console in Workspace Settings to import live search clicks, queries, and SERP positions."}
                    </p>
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
