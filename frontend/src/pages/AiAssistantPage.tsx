import React, { useEffect, useState } from 'react';
import { api } from '../services/apiClient';
import {
  Sparkles,
  Check,
  X,
  Shield,
  Copy,
  ExternalLink,
  Filter,
  RefreshCw,
  Search,
  Eye,
  CheckCircle2,
  XCircle,
  Clock,
  Layers,
  ArrowRight,
  Database,
  Link2,
  AlertTriangle,
  Zap,
  Globe,
  TrendingUp,
} from 'lucide-react';

interface RecommendationItem {
  id: string;
  websiteId?: string;
  title?: string;
  category: string;
  type: string;
  suggestedAction: string;
  impactHypothesis: string;
  effort: string;
  confidence: number;
  status: 'PENDING' | 'ACCEPTED' | 'DISMISSED';
  evidence?: any;
  deduplicationKey?: string;
  acceptedTaskId?: string;
  acceptedTask?: any;
  decisionDate?: string;
  dismissedReason?: string;
  createdAt: string;
  website?: {
    id: string;
    domain: string;
    url: string;
  };
}

export const AiAssistantPage: React.FC = () => {
  const [websites, setWebsites] = useState<any[]>([]);
  const [selectedWebsiteId, setSelectedWebsiteId] = useState<string>('');
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [generating, setGenerating] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string>('');

  // Filters
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Evidence Drawer state
  const [selectedEvidenceRec, setSelectedEvidenceRec] = useState<RecommendationItem | null>(null);
  const [evidenceLoading, setEvidenceLoading] = useState<boolean>(false);

  // Dismiss modal state
  const [dismissModalRec, setDismissModalRec] = useState<RecommendationItem | null>(null);
  const [dismissReason, setDismissReason] = useState<string>('');

  // Load websites on mount
  useEffect(() => {
    async function initWebsites() {
      try {
        const sites = await api.getWebsites();
        const siteList = Array.isArray(sites) ? sites : [];
        setWebsites(siteList);
        if (siteList.length > 0 && !selectedWebsiteId) {
          setSelectedWebsiteId(siteList[0].id);
        }
      } catch (err) {
        console.error('Failed to load websites:', err);
      }
    }
    initWebsites();
  }, []);

  // Fetch recommendations whenever selectedWebsiteId or filters change
  const loadRecs = async () => {
    setLoading(true);
    try {
      const data = await api.getRecommendations({
        websiteId: selectedWebsiteId || undefined,
        category: categoryFilter !== 'ALL' ? categoryFilter : undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        search: searchQuery || undefined,
        limit: 100,
      });
      setRecommendations(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load recommendations:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecs();
  }, [selectedWebsiteId, categoryFilter, statusFilter]);

  const handleGenerateSynthesis = async () => {
    if (!selectedWebsiteId) {
      setFeedback('Please select a website first');
      return;
    }
    setGenerating(true);
    setFeedback('');
    try {
      const res = await api.generateRecommendations(selectedWebsiteId);
      setFeedback(`AI recommendation generation enqueued (Job ID: ${res.jobId || 'submitted'}). Synthesizing verified PostgreSQL audit data...`);
      setTimeout(() => {
        loadRecs();
      }, 3500);
    } catch (err: any) {
      setFeedback(`Generation failed: ${err.message}`);
    } finally {
      setGenerating(false);
    }
  };

  const handleAccept = async (id: string) => {
    try {
      const res = await api.decideRecommendation(id, 'ACCEPTED');
      if (res.createdTask || res.task) {
        const taskTitle = res.task?.title || res.createdTask?.title;
        setFeedback(`Recommendation accepted! Created task "${taskTitle}" in backlog.`);
      } else {
        setFeedback('Recommendation marked as ACCEPTED.');
      }
      await loadRecs();
    } catch (err: any) {
      alert(`Error accepting recommendation: ${err.message}`);
    }
  };

  const handleConfirmDismiss = async () => {
    if (!dismissModalRec) return;
    try {
      await api.decideRecommendation(dismissModalRec.id, 'DISMISSED', dismissReason);
      setFeedback(`Recommendation dismissed (Reason: ${dismissReason || 'No reason provided'}).`);
      setDismissModalRec(null);
      setDismissReason('');
      await loadRecs();
    } catch (err: any) {
      alert(`Error dismissing recommendation: ${err.message}`);
    }
  };

  const handleInspectEvidence = async (rec: RecommendationItem) => {
    setSelectedEvidenceRec(rec);
    setEvidenceLoading(true);
    try {
      const full = await api.getRecommendationEvidence(rec.id);
      setSelectedEvidenceRec((prev) => ({ ...prev, ...full }));
    } catch (err) {
      console.warn('Could not fetch extra evidence details, using cached snapshot:', err);
    } finally {
      setEvidenceLoading(false);
    }
  };

  const filteredRecs = recommendations.filter((rec) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      (rec.title && rec.title.toLowerCase().includes(q)) ||
      (rec.suggestedAction && rec.suggestedAction.toLowerCase().includes(q)) ||
      (rec.impactHypothesis && rec.impactHypothesis.toLowerCase().includes(q)) ||
      (rec.category && rec.category.toLowerCase().includes(q))
    );
  });

  // KPI Calculations
  const totalCount = recommendations.length;
  const pendingCount = recommendations.filter((r) => r.status === 'PENDING').length;
  const highConfidenceCount = recommendations.filter((r) => (r.confidence || 0) >= 0.85).length;
  const acceptedCount = recommendations.filter((r) => r.status === 'ACCEPTED').length;

  const getConfidenceBadge = (confidence: number) => {
    const pct = Math.round((confidence || 0) * 100);
    if (pct >= 85) {
      return (
        <span className="px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center gap-1 shrink-0">
          <Zap className="w-2.5 h-2.5 text-emerald-500" />
          {pct}% Confidence
        </span>
      );
    } else if (pct >= 70) {
      return (
        <span className="px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/30 flex items-center gap-1 shrink-0">
          <Zap className="w-2.5 h-2.5 text-amber-500" />
          {pct}% Confidence
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/30 flex items-center gap-1 shrink-0">
        <Zap className="w-2.5 h-2.5 text-orange-500" />
        {pct}% Confidence
      </span>
    );
  };

  const getEffortBadge = (effort: string) => {
    const eff = (effort || 'MEDIUM').toUpperCase();
    const colors: Record<string, string> = {
      LOW: 'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800/60',
      MEDIUM: 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/60',
      HIGH: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60',
    };
    return (
      <span className={`px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold border shrink-0 ${colors[eff] || colors.MEDIUM}`}>
        {eff} Effort
      </span>
    );
  };

  const getCategoryBadge = (category: string) => {
    const cat = category || 'TECHNICAL_SEO';
    const colors: Record<string, string> = {
      TECHNICAL_SEO: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-800/60',
      BACKLINK_RECOVERY: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800/60',
      CONTENT_GAP: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60',
      PAGE_SPEED: 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/40 dark:text-cyan-300 dark:border-cyan-800/60',
    };
    return (
      <span className={`px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold uppercase tracking-wider border shrink-0 ${colors[cat] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
        {cat.replace(/_/g, ' ')}
      </span>
    );
  };

  return (
    <div className="p-3.5 sm:p-6 lg:p-8 space-y-3.5 sm:space-y-6 relative bg-[#f8faf8] dark:bg-[#0c100f] text-[#111814] dark:text-[#f2f6f3] transition-colors duration-200">
      {/* 1. Header & Primary Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#dce5dc] dark:border-[#26332a] pb-3.5 sm:pb-6">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-orange-500/10 text-orange-600 border border-orange-500/20 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111814] dark:text-[#f2f6f3] flex items-center gap-2">
                <span>AI Marketing Assistant</span>
              </h1>
              <p className="text-xs sm:text-sm text-[#55635a] dark:text-[#8fa094] mt-1">
                Evidence-grounded growth recommendations synthesized from verified audit telemetry.
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={handleGenerateSynthesis}
          disabled={generating || !selectedWebsiteId}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-500/25 transition-all disabled:opacity-50 active:scale-95 shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
          <span>{generating ? 'Synthesizing...' : 'Run AI Synthesis'}</span>
        </button>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800/60 text-xs text-orange-800 dark:text-orange-300 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-orange-500 shrink-0" />
            <span className="font-semibold">{feedback}</span>
          </div>
          <button onClick={() => setFeedback('')} className="text-[#55635a] hover:text-[#111814] text-xs font-bold ml-3">
            ✕
          </button>
        </div>
      )}

      {/* 2. Executive KPI Strip (Compact 2x2 on Mobile) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] shadow-xs flex flex-col justify-between">
          <span className="text-[10px] sm:text-[11px] font-bold text-[#55635a] dark:text-[#8fa094] uppercase tracking-wider truncate">
            Total Recs
          </span>
          <div className="text-lg sm:text-2xl font-black text-[#111814] dark:text-white mt-1">
            {totalCount}
          </div>
          <div className="text-[9px] sm:text-[10px] text-orange-600 dark:text-orange-400 font-bold mt-0.5">
            Grounded In Data
          </div>
        </div>

        <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] shadow-xs flex flex-col justify-between">
          <span className="text-[10px] sm:text-[11px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider truncate">
            Pending Review
          </span>
          <div className="text-lg sm:text-2xl font-black text-amber-700 dark:text-amber-400 mt-1">
            {pendingCount}
          </div>
          <div className="text-[9px] sm:text-[10px] text-[#55635a] dark:text-[#8fa094] mt-0.5">
            Requires Decision
          </div>
        </div>

        <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] shadow-xs flex flex-col justify-between">
          <span className="text-[10px] sm:text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider truncate">
            High Confidence
          </span>
          <div className="text-lg sm:text-2xl font-black text-emerald-700 dark:text-emerald-400 mt-1">
            {highConfidenceCount}
          </div>
          <div className="text-[9px] sm:text-[10px] text-[#55635a] dark:text-[#8fa094] mt-0.5">
            Score ≥ 85%
          </div>
        </div>

        <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] shadow-xs flex flex-col justify-between">
          <span className="text-[10px] sm:text-[11px] font-bold text-purple-700 dark:text-purple-400 uppercase tracking-wider truncate">
            Accepted Tasks
          </span>
          <div className="text-lg sm:text-2xl font-black text-purple-700 dark:text-purple-400 mt-1">
            {acceptedCount}
          </div>
          <div className="text-[9px] sm:text-[10px] text-[#55635a] dark:text-[#8fa094] mt-0.5">
            Added To Backlog
          </div>
        </div>
      </div>

      {/* 3. Sleek Mobile Control Bar (Search + Integrated Dropdowns) */}
      <div className="bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] rounded-xl sm:rounded-2xl p-3 sm:p-4 space-y-2.5 shadow-xs">
        {/* Search Row */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#55635a] dark:text-[#8fa094]" />
            <input
              type="text"
              placeholder="Search recommendations by title, keyword, impact..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 sm:py-2 rounded-full bg-white dark:bg-[#151d19] border border-[#dce5dc] dark:border-[#26332a] text-xs text-[#111814] dark:text-white placeholder-[#8a988f] focus:outline-none focus:ring-2 focus:ring-orange-500 shadow-xs"
            />
          </div>
          <button
            onClick={loadRecs}
            className="p-1.5 sm:p-2 rounded-full bg-white dark:bg-[#151d19] hover:bg-slate-50 dark:hover:bg-[#222f27] border border-[#dce5dc] dark:border-[#26332a] text-[#55635a] dark:text-[#8fa094] hover:text-[#111814] dark:hover:text-white transition-all shadow-xs shrink-0 active:scale-95"
            title="Refresh List"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-orange-500 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* 3-Pill Filter Row (Clean Grid on Mobile) */}
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
          <select
            value={selectedWebsiteId}
            onChange={(e) => setSelectedWebsiteId(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-full bg-white dark:bg-[#151d19] border border-[#dce5dc] dark:border-[#26332a] text-[10px] sm:text-xs font-semibold text-[#111814] dark:text-white focus:outline-none focus:ring-1 focus:ring-orange-500 truncate shadow-xs"
          >
            <option value="">All Websites</option>
            {websites.map((w) => (
              <option key={w.id} value={w.id}>
                {w.domain || w.url}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-full bg-white dark:bg-[#151d19] border border-[#dce5dc] dark:border-[#26332a] text-[10px] sm:text-xs font-semibold text-[#111814] dark:text-white focus:outline-none focus:ring-1 focus:ring-orange-500 truncate shadow-xs"
          >
            <option value="ALL">All Categories</option>
            <option value="TECHNICAL_SEO">Technical SEO</option>
            <option value="BACKLINK_RECOVERY">Backlinks</option>
            <option value="CONTENT_GAP">Content Gap</option>
            <option value="PAGE_SPEED">Page Speed</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-full bg-white dark:bg-[#151d19] border border-[#dce5dc] dark:border-[#26332a] text-[10px] sm:text-xs font-semibold text-[#111814] dark:text-white focus:outline-none focus:ring-1 focus:ring-orange-500 truncate shadow-xs"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="ACCEPTED">Accepted</option>
            <option value="DISMISSED">Dismissed</option>
          </select>
        </div>
      </div>

      {/* 4. Recommendations Feed (Clean Native Mobile Cards) */}
      <div className="space-y-3 sm:space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs sm:text-sm font-bold text-[#111814] dark:text-white flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-orange-500" />
            <span>Prioritized Evidence Recommendations ({filteredRecs.length})</span>
          </h2>
        </div>

        {loading ? (
          <div className="p-10 text-center text-[#55635a] dark:text-[#8fa094] text-xs">
            <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-orange-500" />
            Loading recommendations...
          </div>
        ) : filteredRecs.length === 0 ? (
          <div className="p-8 sm:p-12 text-center text-[#55635a] dark:text-[#8fa094] text-xs bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] rounded-xl sm:rounded-2xl space-y-3">
            <Sparkles className="w-7 h-7 mx-auto text-orange-400" />
            <p className="font-semibold text-[#111814] dark:text-white">No recommendations match the current filters.</p>
            <button
              onClick={handleGenerateSynthesis}
              disabled={generating || !selectedWebsiteId}
              className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-sm shadow-orange-500/25 transition-all active:scale-95"
            >
              Run AI Recommendation Synthesis
            </button>
          </div>
        ) : (
          <div className="space-y-3 sm:space-y-4">
            {filteredRecs.map((rec) => (
              <div
                key={rec.id}
                className="bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] rounded-xl sm:rounded-2xl p-3.5 sm:p-5 hover:border-orange-500/40 transition-all flex flex-col justify-between gap-3 shadow-xs"
              >
                {/* Meta Badges Row */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {getCategoryBadge(rec.category)}
                  {getConfidenceBadge(rec.confidence)}
                  {getEffortBadge(rec.effort)}
                  {rec.website && (
                    <span className="text-[10px] text-[#55635a] dark:text-[#8fa094] flex items-center gap-1 font-mono shrink-0 ml-auto">
                      <Link2 className="w-2.5 h-2.5" />
                      {rec.website.domain || rec.website.url}
                    </span>
                  )}
                </div>

                {/* Recommendation Title */}
                <h3 className="text-xs sm:text-sm font-bold text-[#111814] dark:text-white leading-snug">
                  {rec.title || rec.suggestedAction}
                </h3>

                {/* Inner Content Box */}
                <div className="bg-white dark:bg-[#151d19] border border-[#dce5dc] dark:border-[#26332a] rounded-xl p-3 space-y-1.5 shadow-xs">
                  {rec.title && (
                    <div className="text-[11px] sm:text-xs text-[#2d3731] dark:text-[#dce5dc] font-medium leading-relaxed">
                      <span className="text-orange-600 dark:text-orange-400 font-bold">Suggested Action: </span>
                      {rec.suggestedAction}
                    </div>
                  )}

                  <div className="text-[11px] sm:text-xs text-[#55635a] dark:text-[#8fa094] leading-relaxed">
                    <span className="font-bold text-[#111814] dark:text-white">Impact: </span>
                    {rec.impactHypothesis}
                  </div>

                  {rec.evidence && (
                    <div className="pt-1 flex flex-wrap items-center gap-2 text-[10px] text-[#55635a] dark:text-[#8fa094]">
                      {rec.evidence.seoIssueIds?.length > 0 && (
                        <span className="flex items-center gap-1 text-rose-600 dark:text-rose-400 font-mono font-medium">
                          <AlertTriangle className="w-2.5 h-2.5" />
                          {rec.evidence.seoIssueIds.length} Issue(s) Cited
                        </span>
                      )}
                      {rec.evidence.backlinkIds?.length > 0 && (
                        <span className="flex items-center gap-1 text-purple-600 dark:text-purple-400 font-mono font-medium">
                          <Link2 className="w-2.5 h-2.5" />
                          {rec.evidence.backlinkIds.length} Backlink(s) Cited
                        </span>
                      )}
                      {rec.evidence.sampleUrls?.length > 0 && (
                        <span className="font-mono text-[#55635a] dark:text-[#8fa094]">
                          {rec.evidence.sampleUrls.length} Sample URL(s)
                        </span>
                      )}
                    </div>
                  )}

                  {rec.decisionDate && (
                    <div className="text-[9px] sm:text-[10px] text-[#55635a] dark:text-[#8fa094] flex items-center gap-1 pt-0.5">
                      <Clock className="w-2.5 h-2.5" />
                      Decision recorded on {new Date(rec.decisionDate).toLocaleDateString()}
                      {rec.dismissedReason && ` • Reason: "${rec.dismissedReason}"`}
                    </div>
                  )}
                </div>

                {/* Sleek Horizontal Action Bar (Fixed Mobile Layout) */}
                <div className="pt-2.5 border-t border-[#dce5dc] dark:border-[#26332a] flex items-center justify-between gap-2">
                  <button
                    onClick={() => handleInspectEvidence(rec)}
                    className="flex items-center justify-center gap-1 px-3 py-1.5 rounded-full bg-white dark:bg-[#151d19] hover:bg-slate-50 dark:hover:bg-[#222f27] border border-[#dce5dc] dark:border-[#26332a] text-[#111814] dark:text-white text-xs font-semibold transition-all shadow-xs active:scale-95 shrink-0"
                  >
                    <Eye className="w-3 h-3 text-orange-500" />
                    <span>Evidence</span>
                  </button>

                  {rec.status === 'PENDING' ? (
                    <div className="flex items-center gap-2 flex-1 justify-end">
                      <button
                        onClick={() => {
                          setDismissModalRec(rec);
                          setDismissReason('');
                        }}
                        className="px-3 py-1.5 rounded-full bg-white dark:bg-[#151d19] hover:bg-rose-50 text-[#55635a] dark:text-[#8fa094] hover:text-rose-600 border border-[#dce5dc] dark:border-[#26332a] text-xs font-semibold transition-all shadow-xs active:scale-95 shrink-0"
                      >
                        <X className="w-3 h-3 inline mr-1 text-rose-500" />
                        <span>Dismiss</span>
                      </button>
                      <button
                        onClick={() => handleAccept(rec.id)}
                        className="flex-1 sm:flex-none flex items-center justify-center gap-1 px-4 py-1.5 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-xs transition-all active:scale-95"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Accept & Task</span>
                      </button>
                    </div>
                  ) : rec.status === 'ACCEPTED' ? (
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Task Created</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#edf2ee] dark:bg-[#151d19] text-[#55635a] dark:text-[#8fa094] border border-[#dce5dc] dark:border-[#26332a] text-xs font-bold">
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Dismissed</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Slide-over Evidence Drawer */}
      {selectedEvidenceRec && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-black/40 backdrop-blur-xs flex justify-end">
          <div className="w-full sm:max-w-xl bg-white dark:bg-[#121915] border-l border-[#dce5dc] dark:border-[#26332a] h-full p-4 sm:p-6 overflow-y-auto no-scrollbar scrollbar-none space-y-4 sm:space-y-6 shadow-2xl flex flex-col justify-between">
            <div className="space-y-4 sm:space-y-6">
              {/* Drawer Header */}
              <div className="flex items-center justify-between pb-3 sm:pb-4 border-b border-[#dce5dc] dark:border-[#26332a]">
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4 text-orange-500" />
                  <h3 className="text-sm sm:text-base font-bold text-[#111814] dark:text-white">Recommendation Evidence Audit</h3>
                </div>
                <button
                  onClick={() => setSelectedEvidenceRec(null)}
                  className="p-1.5 rounded-full bg-[#edf2ee] dark:bg-[#1a231e] hover:bg-[#dfe7df] text-[#55635a] dark:text-[#8fa094] hover:text-[#111814] dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {evidenceLoading ? (
                <div className="p-8 text-center text-[#55635a] dark:text-[#8fa094] text-xs">
                  <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-orange-500" />
                  Loading verified evidence snapshot...
                </div>
              ) : (
                <div className="space-y-4 text-xs">
                  {/* Summary */}
                  <div className="bg-[#edf2ee] dark:bg-[#1a231e] p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border border-[#dce5dc] dark:border-[#26332a] space-y-2 shadow-xs">
                    <div className="flex items-center gap-2">
                      {getCategoryBadge(selectedEvidenceRec.category)}
                      {getConfidenceBadge(selectedEvidenceRec.confidence)}
                    </div>
                    <h4 className="text-xs sm:text-sm font-bold text-[#111814] dark:text-white">
                      {selectedEvidenceRec.title || selectedEvidenceRec.suggestedAction}
                    </h4>
                    <p className="text-[#55635a] dark:text-[#8fa094] leading-relaxed">{selectedEvidenceRec.impactHypothesis}</p>
                  </div>

                  {/* Evidence Payload */}
                  <div className="space-y-2">
                    <h5 className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#55635a] dark:text-[#8fa094] flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-orange-500" />
                      Verified PostgreSQL Traceability Data
                    </h5>
                    <div className="bg-[#edf2ee] dark:bg-[#1a231e] p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border border-[#dce5dc] dark:border-[#26332a] font-mono text-[10px] sm:text-[11px] text-[#2d3731] dark:text-[#dce5dc] overflow-x-auto space-y-2.5 shadow-xs">
                      <div>
                        <span className="text-[#55635a] dark:text-[#8fa094]">Deduplication Key: </span>
                        <span className="text-orange-600 dark:text-orange-400 font-bold">{selectedEvidenceRec.deduplicationKey || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="text-[#55635a] dark:text-[#8fa094]">Website ID: </span>
                        <span>{selectedEvidenceRec.websiteId || 'Unassigned (Legacy)'}</span>
                      </div>
                      <div>
                        <span className="text-[#55635a] dark:text-[#8fa094]">Status: </span>
                        <span className="font-bold">{selectedEvidenceRec.status}</span>
                      </div>
                      {selectedEvidenceRec.acceptedTaskId && (
                        <div>
                          <span className="text-[#55635a] dark:text-[#8fa094]">Linked Task ID: </span>
                          <span className="text-emerald-700 dark:text-emerald-400 font-bold">{selectedEvidenceRec.acceptedTaskId}</span>
                        </div>
                      )}
                      <div>
                        <span className="text-[#55635a] dark:text-[#8fa094] block mb-1">Raw Evidence Snapshot:</span>
                        <pre className="text-[#2d3731] dark:text-[#f2f6f3] bg-white dark:bg-[#151d19] p-2.5 rounded-lg border border-[#dce5dc] dark:border-[#26332a] whitespace-pre-wrap text-[10px]">
                          {JSON.stringify(selectedEvidenceRec.evidence, null, 2)}
                        </pre>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-[#dce5dc] dark:border-[#26332a] flex justify-end">
              <button
                onClick={() => setSelectedEvidenceRec(null)}
                className="px-4 sm:px-5 py-2 rounded-full bg-[#edf2ee] dark:bg-[#1a231e] hover:bg-[#dfe7df] text-[#111814] dark:text-white text-xs font-bold shadow-xs active:scale-95 transition-all"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dismiss Reason Modal */}
      {dismissModalRec && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#151d19] border border-[#dce5dc] dark:border-[#26332a] rounded-xl sm:rounded-2xl p-4 sm:p-6 max-w-md w-full space-y-3.5 shadow-2xl">
            <h3 className="text-sm font-bold text-[#111814] dark:text-white flex items-center gap-2">
              <XCircle className="w-4 h-4 text-rose-500" />
              <span>Dismiss Recommendation</span>
            </h3>
            <p className="text-xs text-[#55635a] dark:text-[#8fa094] leading-relaxed">
              Dismissing this recommendation will record your feedback and activate a 7-day cooldown to prevent duplicate synthesis.
            </p>
            <div>
              <label className="text-[11px] font-bold text-[#111814] dark:text-white block mb-1">
                Reason for Dismissal (Optional)
              </label>
              <textarea
                value={dismissReason}
                onChange={(e) => setDismissReason(e.target.value)}
                placeholder="e.g. Not aligned with current sprint priorities, planned for next quarter..."
                className="w-full px-3 py-2 rounded-xl bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] text-xs text-[#111814] dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500 h-20 resize-none shadow-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                onClick={() => setDismissModalRec(null)}
                className="px-3.5 py-1.5 rounded-full bg-[#edf2ee] dark:bg-[#1a231e] hover:bg-[#dfe7df] text-[#55635a] dark:text-[#8fa094] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDismiss}
                className="px-4 py-1.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs active:scale-95 transition-all"
              >
                Confirm Dismiss
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
