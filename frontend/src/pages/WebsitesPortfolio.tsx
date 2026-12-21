import React, { useEffect, useState } from 'react';
import { api } from '../services/apiClient';
import { Globe, Plus, ExternalLink, ShieldCheck, Play, Archive, CheckCircle } from 'lucide-react';

export const WebsitesPortfolio: React.FC = () => {
  const [websites, setWebsites] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [newUrl, setNewUrl] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [crawlingId, setCrawlingId] = useState<string | null>(null);

  const loadWebsites = async () => {
    setLoading(true);
    try {
      const data = await api.getWebsites();
      setWebsites(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWebsites();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUrl) return;
    setStatusMessage('');
    try {
      await api.createWebsite(newUrl);
      setStatusMessage(`Website ${newUrl} registered and verified successfully.`);
      setNewUrl('');
      setShowModal(false);
      await loadWebsites();
    } catch (err: any) {
      alert(`Registration failed: ${err.message}`);
    }
  };

  const handleCrawl = async (id: string, domain: string) => {
    setCrawlingId(id);
    setStatusMessage(`Dispatched asynchronous crawl for ${domain}... Analyzing pages in background.`);
    try {
      const run = await api.triggerCrawl(id, 3, 100);
      const crawlRunId = run.id;

      // Poll until background BullMQ worker completes
      let attempts = 0;
      const pollInterval = setInterval(async () => {
        attempts++;
        try {
          const statusRun = await api.getCrawlRun(crawlRunId);
          if (statusRun.status === 'COMPLETED') {
            clearInterval(pollInterval);
            setCrawlingId(null);
            setStatusMessage(`Crawl complete for ${domain}: Scanned ${statusRun.pagesCrawled} pages. Health score: ${statusRun.healthScore}/100.`);
            await loadWebsites();
          } else if (statusRun.status === 'FAILED') {
            clearInterval(pollInterval);
            setCrawlingId(null);
            setStatusMessage(`Crawl failed for ${domain}: ${statusRun.errorMessage || 'Unknown error'}`);
          } else {
            setStatusMessage(`Crawl in progress for ${domain} (${statusRun.status})... pages scanned: ${statusRun.pagesCrawled || 0}`);
          }
        } catch {
          // ignore poll error
        }

        if (attempts > 60) {
          clearInterval(pollInterval);
          setCrawlingId(null);
          setStatusMessage(`Crawl is still running in background for ${domain}. Check back shortly.`);
          await loadWebsites();
        }
      }, 1500);
    } catch (err: any) {
      setCrawlingId(null);
      setStatusMessage(`Crawl failed to dispatch: ${err.message}`);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-8 bg-[#f8faf8] dark:bg-[#0c100f] text-[#111814] dark:text-[#f2f6f3] transition-colors duration-200">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#dce5dc] dark:border-[#26332a] pb-4 sm:pb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111814] dark:text-[#f2f6f3]">
            Website Portfolio Registry
          </h1>
          <p className="text-xs sm:text-sm text-[#55635a] dark:text-[#8fa094] mt-1">
            Multi-brand website management, DNS verification, automated crawling schedules, and health indexes.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="flex items-center justify-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-500/20 active:scale-95 transition-all shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Register Website</span>
        </button>
      </div>

      {statusMessage && (
        <div className="p-4 rounded-2xl bg-orange-50 border border-orange-200 text-xs text-orange-900 font-semibold flex items-center gap-2 shadow-sm">
          <CheckCircle className="w-4 h-4 text-orange-600 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Websites Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-6">
        {websites.map((site) => (
          <div
            key={site.id}
            className="bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] rounded-xl sm:rounded-2xl p-4 sm:p-5 hover:border-orange-300 transition-all space-y-3.5 sm:space-y-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-600 dark:text-orange-400 shrink-0">
                  <Globe className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-[#111814] dark:text-white flex items-center gap-1.5 truncate">
                    <span className="truncate">{site.domain}</span>
                    {site.isVerified && (
                      <span title="Verified Domain" className="shrink-0">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#55635a] dark:text-[#8fa094] mt-0.5 font-medium truncate">{site.brandName}</div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-xs font-black text-[#111814] dark:text-white">
                  <span className="text-emerald-700 dark:text-emerald-400">{site.healthScore}</span>/100
                </div>
                <div className="text-[10px] text-[#6b7a70] dark:text-[#8fa094] font-semibold">Health Score</div>
              </div>
            </div>

            <div className="bg-white dark:bg-[#151d19] rounded-xl p-3 grid grid-cols-2 gap-2 text-xs border border-[#dce5dc] dark:border-[#26332a]">
              <div>
                <span className="text-[10px] text-[#55635a] dark:text-[#8fa094] block uppercase font-bold">Open Findings</span>
                <span className="font-bold text-rose-600 dark:text-rose-400 text-xs">{site.openIssuesCount} issues</span>
              </div>
              <div>
                <span className="text-[10px] text-[#55635a] dark:text-[#8fa094] block uppercase font-bold">Status</span>
                <span className="font-bold text-emerald-700 dark:text-emerald-400 text-xs">{site.status}</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#dce5dc] text-xs">
              <button
                onClick={() => handleCrawl(site.id, site.domain)}
                disabled={crawlingId === site.id}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white hover:bg-[#dfe8df] text-[#111814] border border-[#dce5dc] font-bold transition-all disabled:opacity-50"
              >
                <Play className={`w-3 h-3 text-orange-500 ${crawlingId === site.id ? 'animate-pulse' : ''}`} />
                <span>{crawlingId === site.id ? 'Crawling...' : 'Run Crawl'}</span>
              </button>

              <a
                href={site.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-[#55635a] hover:text-[#111814] font-semibold transition-colors"
              >
                <span>Visit Site</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        ))}
      </div>

      {/* Registration Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#dce5dc] rounded-xl sm:rounded-2xl p-4 sm:p-6 max-w-md w-full space-y-4 shadow-xl">
            <h2 className="text-base font-bold text-[#111814]">Register Website Portfolio Entity</h2>
            <p className="text-xs text-[#55635a]">
              Enter the target domain URL. GrowthPilot will normalize the hostname, perform pre-flight SSRF checks, and configure weekly scheduled audits.
            </p>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-[#111814] block mb-1.5">
                  Target Website URL
                </label>
                <input
                  type="text"
                  placeholder="https://example.com"
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#f8faf8] border border-[#dce5dc] text-xs text-[#111814] placeholder-[#8a998a] focus:outline-none focus:border-orange-500"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-[#55635a] hover:text-[#111814]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-500/20 transition-all"
                >
                  Confirm & Verify Domain
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
