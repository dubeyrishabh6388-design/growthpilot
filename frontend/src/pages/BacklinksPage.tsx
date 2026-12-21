import React, { useEffect, useState } from 'react';
import { api } from '../services/apiClient';
import {
  Link2,
  Upload,
  ExternalLink,
  CheckCircle,
  Shield,
  RefreshCw,
  Trash2,
  Search,
  Globe,
  TrendingUp,
  TrendingDown,
  Layers,
  AlertCircle,
  Clock,
  ChevronDown,
} from 'lucide-react';

interface BacklinkItem {
  id: string;
  sourceUrl: string;
  sourceDomain: string;
  targetUrl: string;
  anchorText?: string;
  anchorCategory?: string;
  attributes?: string[];
  relAttribute?: string;
  httpStatus?: number | null;
  provider?: string;
  status: 'ACTIVE' | 'LOST' | 'REDIRECTED' | 'UNKNOWN';
  verificationResult?: string | null;
  firstSeenAt: string;
  lastSeenAt: string;
  lastVerifiedAt?: string | null;
  history?: Array<{
    id: string;
    previousStatus: string;
    newStatus: string;
    httpStatus?: number | null;
    recordedAt: string;
    reason?: string;
  }>;
}

interface BacklinkAnalytics {
  totalBacklinks: number;
  referringDomainsCount: number;
  statusBreakdown: {
    active: number;
    lost: number;
    redirected: number;
    unknown: number;
  };
  attributesBreakdown: {
    dofollow: number;
    nofollow: number;
    sponsored: number;
    ugc: number;
    dofollowRatio: number;
  };
  gainedLast30Days: number;
  lostLast30Days: number;
  anchorDistribution: Record<string, number>;
  topAnchors: Array<{ text: string; count: number }>;
  lastVerifiedAt: string | null;
}

export const BacklinksPage: React.FC = () => {
  const [websites, setWebsites] = useState<any[]>([]);
  const [selectedSiteId, setSelectedSiteId] = useState<string>('');
  const [backlinks, setBacklinks] = useState<BacklinkItem[]>([]);
  const [analytics, setAnalytics] = useState<BacklinkAnalytics | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [verifying, setVerifying] = useState<boolean>(false);

  // Filters & Search
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [attributeFilter, setAttributeFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals & Messages
  const [showImport, setShowImport] = useState<boolean>(false);
  const [csvText, setCsvText] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [selectedHistoryItem, setSelectedHistoryItem] = useState<BacklinkItem | null>(null);

  const loadData = async (siteId?: string) => {
    const targetSiteId = siteId || selectedSiteId;
    if (!targetSiteId) return;

    try {
      setLoading(true);
      const [blResponse, analyticsResponse] = await Promise.all([
        api.getBacklinks(targetSiteId, {
          status: statusFilter,
          attribute: attributeFilter,
          search: searchQuery,
        }),
        api.getBacklinkAnalytics(targetSiteId).catch(() => null),
      ]);

      const items = Array.isArray(blResponse)
        ? blResponse
        : blResponse?.items || [];
      setBacklinks(items);
      if (analyticsResponse) {
        setAnalytics(analyticsResponse);
      }
    } catch (err: any) {
      console.error('Failed to load backlinks data:', err);
      setErrorMessage(err.message || 'Failed to fetch backlink data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initWebsites = async () => {
      try {
        const sites = await api.getWebsites();
        const siteList = Array.isArray(sites) ? sites : [];
        setWebsites(siteList);
        if (siteList.length > 0 && !selectedSiteId) {
          const firstId = siteList[0].id;
          setSelectedSiteId(firstId);
          loadData(firstId);
        }
      } catch (err) {
        console.error('Failed to load websites list:', err);
      }
    };
    initWebsites();
  }, []);

  useEffect(() => {
    if (selectedSiteId) {
      loadData(selectedSiteId);
    }
  }, [selectedSiteId, statusFilter, attributeFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  const handleImportCsv = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSiteId || !csvText.trim()) return;

    try {
      const res = await api.importBacklinksCsv(selectedSiteId, csvText);
      setStatusMessage(res.message || 'Backlinks imported successfully');
      setCsvText('');
      setShowImport(false);
      await loadData();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to import CSV');
    }
  };

  const handleVerifyAll = async () => {
    if (!selectedSiteId) return;
    try {
      setVerifying(true);
      const res = await api.verifyBacklinks(selectedSiteId);
      setStatusMessage(res.message || 'Verification job enqueued. Track progress in background.');
      setTimeout(() => loadData(), 2000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to trigger verification');
    } finally {
      setVerifying(false);
    }
  };

  const handleVerifySingle = async (blId: string) => {
    if (!selectedSiteId) return;
    try {
      const res = await api.verifyBacklinks(selectedSiteId, blId);
      setStatusMessage(res.message || 'Single backlink verification enqueued');
      setTimeout(() => loadData(), 1500);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to verify backlink');
    }
  };

  const handleDelete = async (blId: string) => {
    if (!confirm('Are you sure you want to remove this backlink record?')) return;
    try {
      await api.deleteBacklink(blId);
      setStatusMessage('Backlink record deleted.');
      await loadData();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to delete backlink');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            Active
          </span>
        );
      case 'LOST':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
            Lost
          </span>
        );
      case 'REDIRECTED':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            Redirected
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
            Unknown
          </span>
        );
    }
  };

  const getAnchorBadge = (cat?: string) => {
    switch (cat) {
      case 'BRANDED':
        return <span className="text-[10px] px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 font-mono font-bold">Branded</span>;
      case 'EXACT_MATCH':
        return <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-mono font-bold">Exact Match</span>;
      case 'PARTIAL_MATCH':
        return <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 font-mono font-bold">Partial</span>;
      case 'IMAGE_EMPTY':
        return <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 font-mono font-bold">Image/Empty</span>;
      default:
        return <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#edf2ee] border border-[#dce5dc] text-[#55635a] font-mono font-bold">Generic</span>;
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 bg-[#f8faf8] dark:bg-[#0c100f] text-[#111814] dark:text-[#f2f6f3] transition-colors duration-200">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#dce5dc] dark:border-[#26332a] pb-4 sm:pb-6">
        <div>
          <div className="flex items-center gap-2.5 sm:gap-3">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111814] dark:text-[#f2f6f3] flex items-center gap-2">
              <Link2 className="w-6 h-6 text-orange-500" />
              <span>Backlink Intelligence & Outreach</span>
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-[#55635a] dark:text-[#8fa094] mt-1">
            Inbound hyperlink discovery, real-time HTTP verification, anchor text classification, and history state transitions.
          </p>
        </div>

        {/* Website Selector & Primary Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
          <select
            value={selectedSiteId}
            onChange={(e) => setSelectedSiteId(e.target.value)}
            className="px-4 py-2 rounded-full bg-white border border-[#dce5dc] text-xs text-[#111814] font-semibold focus:outline-none focus:border-orange-500 shadow-xs"
          >
            {websites.map((site) => (
              <option key={site.id} value={site.id}>
                {site.domain}
              </option>
            ))}
          </select>

          <button
            onClick={handleVerifyAll}
            disabled={verifying || !selectedSiteId}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-white hover:bg-slate-50 border border-[#dce5dc] text-[#111814] text-xs font-semibold shadow-xs transition-all disabled:opacity-50"
            title="Verify status of all tracked backlinks via background worker"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${verifying ? 'animate-spin text-orange-500' : 'text-orange-500'}`} />
            <span>{verifying ? 'Queueing...' : 'Verify Links'}</span>
          </button>

          <button
            onClick={() => setShowImport(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-500/25 transition-all"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import CSV</span>
          </button>
        </div>
      </div>

      {/* Status & Error Alerts */}
      {statusMessage && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{statusMessage}</span>
          </div>
          <button onClick={() => setStatusMessage('')} className="text-slate-400 hover:text-white">✕</button>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage('')} className="text-slate-400 hover:text-white">✕</button>
        </div>
      )}

      {/* KPI Metrics Dashboard */}
      {analytics && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 md:gap-5">
          {/* Card 1: Total Backlinks */}
          <div className="p-3 sm:p-5 rounded-xl sm:rounded-2xl bg-[#edf2ee] border border-[#dce5dc] shadow-xs relative overflow-hidden flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#55635a]">Total Backlinks</span>
              <div className="p-2 rounded-xl bg-orange-500/10 text-orange-600">
                <Link2 className="w-4 h-4" />
              </div>
            </div>
            <div className="text-lg sm:text-2xl font-black text-[#111814] mt-1 sm:mt-2 truncate">
              {analytics.totalBacklinks.toLocaleString()}
            </div>
            <div className="flex items-center gap-2 mt-2 text-[11px] text-[#55635a]">
              <span className="text-emerald-700 font-semibold">{analytics.statusBreakdown.active} Active</span>
              <span>•</span>
              <span className="text-rose-700 font-semibold">{analytics.statusBreakdown.lost} Lost</span>
            </div>
          </div>

          {/* Card 2: Referring Domains */}
          <div className="p-3 sm:p-5 rounded-xl sm:rounded-2xl bg-[#edf2ee] border border-[#dce5dc] shadow-xs relative overflow-hidden flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#55635a]">Referring Domains</span>
              <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-700">
                <Globe className="w-4 h-4" />
              </div>
            </div>
            <div className="text-lg sm:text-2xl font-black text-[#111814] mt-1 sm:mt-2 truncate">
              {analytics.referringDomainsCount.toLocaleString()}
            </div>
            <div className="text-[11px] text-[#55635a] mt-2 font-medium">
              Unique root referring hostnames
            </div>
          </div>

          {/* Card 3: Dofollow Ratio */}
          <div className="p-3 sm:p-5 rounded-xl sm:rounded-2xl bg-[#edf2ee] border border-[#dce5dc] shadow-xs relative overflow-hidden flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#55635a]">Dofollow Equity Ratio</span>
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-700">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="text-lg sm:text-2xl font-black text-[#111814] mt-1 sm:mt-2 truncate">
              {analytics.attributesBreakdown.dofollowRatio}%
            </div>
            <div className="flex items-center gap-2 mt-2 text-[11px] text-[#55635a]">
              <span>{analytics.attributesBreakdown.dofollow} Dofollow</span>
              <span>•</span>
              <span>{analytics.attributesBreakdown.nofollow} Nofollow</span>
            </div>
          </div>

          {/* Card 4: Gained & Lost (30d) */}
          <div className="p-3 sm:p-5 rounded-xl sm:rounded-2xl bg-[#edf2ee] border border-[#dce5dc] shadow-xs relative overflow-hidden flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#55635a]">Link Velocity (30d)</span>
              <div className="p-2 rounded-xl bg-purple-500/10 text-purple-700">
                <Layers className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-center gap-4 mt-2">
              <div>
                <span className="text-xs text-[#55635a]">Gained:</span>
                <span className="text-lg font-bold text-emerald-700 ml-1.5">+{analytics.gainedLast30Days}</span>
              </div>
              <div>
                <span className="text-xs text-[#55635a]">Lost:</span>
                <span className="text-lg font-bold text-rose-700 ml-1.5">-{analytics.lostLast30Days}</span>
              </div>
            </div>
            <div className="text-[11px] text-[#55635a] mt-2 flex items-center gap-1.5">
              <Clock className="w-3 h-3" />
              <span>Verified: {analytics.lastVerifiedAt ? new Date(analytics.lastVerifiedAt).toLocaleDateString() : 'Pending'}</span>
            </div>
          </div>
        </div>
      )}

      {/* Anchor Text Distribution Strip */}
      {analytics?.anchorDistribution && (
        <div className="p-4 rounded-2xl bg-white border border-[#dce5dc] flex flex-wrap items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-[#111814]">
            <Layers className="w-4 h-4 text-orange-500" />
            <span>Anchor Classification:</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-orange-800 font-bold">
              Branded: {analytics.anchorDistribution.BRANDED || 0}
            </span>
            <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
              Exact Match: {analytics.anchorDistribution.EXACT_MATCH || 0}
            </span>
            <span className="px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-800 font-bold">
              Partial Match: {analytics.anchorDistribution.PARTIAL_MATCH || 0}
            </span>
            <span className="px-3 py-1 rounded-full bg-[#edf2ee] border border-[#dce5dc] text-[#55635a] font-bold">
              Generic: {analytics.anchorDistribution.GENERIC || 0}
            </span>
            <span className="px-3 py-1 rounded-full bg-purple-50 border border-purple-200 text-purple-800 font-bold">
              Image/Empty: {analytics.anchorDistribution.IMAGE_EMPTY || 0}
            </span>
          </div>
        </div>
      )}

      {/* Explorer Controls: Search & Filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-80">
          <Search className="w-3.5 h-3.5 text-[#55635a] absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search domain, URL, or anchor text..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-full bg-white border border-[#dce5dc] text-xs text-[#111814] placeholder-[#8a988f] focus:outline-none focus:ring-2 focus:ring-orange-500 shadow-xs"
          />
        </form>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 rounded-full bg-white border border-[#dce5dc] text-xs font-semibold text-[#111814] focus:outline-none shadow-xs"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active Only</option>
            <option value="LOST">Lost Only</option>
            <option value="REDIRECTED">Redirected Only</option>
            <option value="UNKNOWN">Unknown Only</option>
          </select>

          {/* Rel Attribute Filter */}
          <select
            value={attributeFilter}
            onChange={(e) => setAttributeFilter(e.target.value)}
            className="px-4 py-2 rounded-full bg-white border border-[#dce5dc] text-xs font-semibold text-[#111814] focus:outline-none shadow-xs"
          >
            <option value="ALL">All Rel Attributes</option>
            <option value="dofollow">Dofollow</option>
            <option value="nofollow">Nofollow</option>
            <option value="sponsored">Sponsored</option>
            <option value="ugc">UGC</option>
          </select>
        </div>
      </div>

      {/* Backlinks Table */}
      <div className="bg-white border border-[#dce5dc] rounded-2xl overflow-hidden shadow-xs">
        <div className="p-5 border-b border-[#dce5dc] flex items-center justify-between bg-[#edf2ee]">
          <div>
            <h2 className="text-sm font-bold text-[#111814]">Tracked Backlinks & Referring Pages</h2>
            <p className="text-xs text-[#55635a] mt-0.5">
              Verified inbound hyperlinks with DOM presence evaluation and SSRF-safe automated verification.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 font-bold">
            <Shield className="w-3 h-3 text-emerald-600" />
            <span>Strict Tenant Isolation & Safe Disavowal</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#edf2ee] text-[#55635a] border-b border-[#dce5dc] uppercase font-bold text-[11px]">
              <tr>
                <th className="py-3.5 px-5">Source Domain & URL</th>
                <th className="py-3.5 px-5">Target URL</th>
                <th className="py-3.5 px-5">Anchor Text & Category</th>
                <th className="py-3.5 px-5">Rel Attribute</th>
                <th className="py-3.5 px-5 text-center">Status</th>
                <th className="py-3.5 px-5">Last Verified</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#dce5dc] text-[#111814]">
              {backlinks.map((bl) => (
                <tr key={bl.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-4 px-5">
                    <div className="font-bold text-[#111814] flex items-center gap-1.5">
                      <Link2 className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                      <span>{bl.sourceDomain}</span>
                      <a
                        href={bl.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#55635a] hover:text-[#111814]"
                        title="Open Source URL"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <div className="text-[11px] text-[#55635a] truncate max-w-xs mt-0.5">
                      {bl.sourceUrl}
                    </div>
                  </td>

                  <td className="py-4 px-5 font-mono text-[11px] text-orange-600 font-medium max-w-xs truncate">
                    {bl.targetUrl}
                  </td>

                  <td className="py-4 px-5">
                    <div className="font-semibold text-[#111814]">
                      "{bl.anchorText || '(empty)'}"
                    </div>
                    <div className="mt-1">
                      {getAnchorBadge(bl.anchorCategory)}
                    </div>
                  </td>

                  <td className="py-4 px-5">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#edf2ee] text-[10px] font-mono text-[#55635a] border border-[#dce5dc]">
                      {bl.relAttribute || bl.attributes?.[0] || 'dofollow'}
                    </span>
                  </td>

                  <td className="py-4 px-5 text-center">
                    {getStatusBadge(bl.status)}
                    {bl.httpStatus && (
                      <div className="text-[10px] text-[#55635a] mt-1 font-mono">
                        HTTP {bl.httpStatus}
                      </div>
                    )}
                  </td>

                  <td className="py-4 px-5 text-[11px] text-[#55635a]">
                    <div>
                      {bl.lastVerifiedAt
                        ? new Date(bl.lastVerifiedAt).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'Never'}
                    </div>
                    {bl.history && bl.history.length > 0 && (
                      <button
                        onClick={() => setSelectedHistoryItem(bl)}
                        className="text-[10px] text-orange-600 font-bold hover:underline mt-0.5 flex items-center gap-1"
                      >
                        <Clock className="w-2.5 h-2.5" />
                        <span>{bl.history.length} events</span>
                      </button>
                    )}
                  </td>

                  <td className="py-4 px-5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleVerifySingle(bl.id)}
                        className="p-1.5 rounded-full bg-[#edf2ee] hover:bg-[#dfe7df] text-[#111814] transition-colors"
                        title="Verify this link now"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-orange-500" />
                      </button>
                      <button
                        onClick={() => handleDelete(bl.id)}
                        className="p-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors"
                        title="Delete record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {backlinks.length === 0 && !loading && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#55635a]">
                    <div className="max-w-sm mx-auto space-y-2">
                      <Link2 className="w-8 h-8 text-[#55635a] mx-auto" />
                      <p className="text-sm font-bold text-[#111814]">No Backlink Records Found</p>
                      <p className="text-xs text-[#55635a]">
                        Upload your existing backlink profile via CSV or trigger live verification.
                      </p>
                      <button
                        onClick={() => setShowImport(true)}
                        className="mt-3 px-4 py-2 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-xs"
                      >
                        Import CSV
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CSV Import Modal */}
      {showImport && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#dce5dc] rounded-xl sm:rounded-2xl p-4 sm:p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#111814] flex items-center gap-2">
                <Upload className="w-4 h-4 text-orange-500" />
                <span>Import Backlinks via CSV</span>
              </h2>
              <button
                onClick={() => setShowImport(false)}
                className="text-[#55635a] hover:text-[#111814] text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-[#55635a]">
              Paste CSV rows or exported spreadsheets with columns:
              <br />
              <code className="text-orange-700 bg-orange-50 px-1 py-0.5 rounded font-mono">Source URL, Target URL, Anchor Text, Rel Attribute</code>
            </p>

            <form onSubmit={handleImportCsv} className="space-y-4">
              <textarea
                rows={6}
                placeholder={`Source URL,Target URL,Anchor,Rel\nhttps://techcrunch.com/article, https://${websites.find(s => s.id === selectedSiteId)?.domain || 'example.com'}, Best AI Platform, dofollow`}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#edf2ee] border border-[#dce5dc] text-xs text-[#111814] font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                required
              />

              <div className="flex items-center justify-between pt-2">
                <span className="text-[11px] text-[#55635a]">
                  Duplicates are updated idempotently without row duplication.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowImport(false)}
                    className="px-4 py-2 rounded-full text-xs font-semibold text-[#55635a] hover:text-[#111814]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-xs shadow-orange-500/25"
                  >
                    Import Records
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* History Inspection Modal */}
      {selectedHistoryItem && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#dce5dc] rounded-xl sm:rounded-2xl p-4 sm:p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#111814] flex items-center gap-2">
                <Clock className="w-4 h-4 text-orange-500" />
                <span>Backlink State Transition History</span>
              </h2>
              <button
                onClick={() => setSelectedHistoryItem(null)}
                className="text-[#55635a] hover:text-[#111814] text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="text-xs text-[#55635a] font-mono truncate">
              {selectedHistoryItem.sourceUrl}
            </div>

            <div className="space-y-3 max-h-80 overflow-y-auto">
              {selectedHistoryItem.history?.map((h) => (
                <div
                  key={h.id}
                  className="p-3.5 rounded-2xl bg-[#edf2ee] border border-[#dce5dc] text-xs space-y-1.5 shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[#111814] font-semibold">
                      {h.previousStatus} → <span className="text-orange-600 font-bold">{h.newStatus}</span>
                    </span>
                    <span className="text-[10px] text-[#55635a] font-mono">
                      {new Date(h.recordedAt).toLocaleString()}
                    </span>
                  </div>
                  {h.httpStatus && (
                    <div className="text-[11px] text-[#55635a]">
                      HTTP Status: <span className="font-mono text-[#111814] font-semibold">{h.httpStatus}</span>
                    </div>
                  )}
                  {h.reason && (
                    <div className="text-[11px] text-[#55635a] italic">
                      Reason: {h.reason}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedHistoryItem(null)}
                className="px-5 py-2 rounded-full bg-[#edf2ee] hover:bg-[#dfe7df] text-[#111814] text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
