import React, { useEffect, useState } from 'react';
import { api } from '../services/apiClient';
import {
  Users,
  Target,
  Search,
  Plus,
  Play,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  ExternalLink,
  Trash2,
  Archive,
  RotateCcw,
  Sparkles,
  Link2,
  FileText,
  BarChart2,
  Layers,
  ArrowRight,
  Shield,
  Clock,
  Info,
  Brain,
  Zap,
  Check,
  CheckSquare,
  FileEdit,
  Globe,
  Cpu,
  ArrowUpRight,
} from 'lucide-react';

interface WebsiteItem {
  id: string;
  domain: string;
  url: string;
}

interface CompetitorDomainItem {
  id: string;
  domain: string;
  name: string;
  status: 'ACTIVE' | 'ARCHIVED';
  firstTrackedAt: string;
  lastAnalyzedAt?: string | null;
  _count?: {
    keywords: number;
    contentAudits: number;
    backlinkGaps: number;
    opportunities: number;
  };
}

interface KeywordRankingItem {
  id: string;
  keyword: string;
  searchIntent?: string | null;
  searchVolume: number | null;
  keywordDifficulty: number | null;
  cpc: number | null;
  competitorRank: number | null;
  competitorUrl: string | null;
  userRank: number | null;
  userUrl: string | null;
  gapCategory: string;
  dataSource: string;
  observedAt: string;
}

interface ContentAuditItem {
  id: string;
  keyword?: string | null;
  competitorUrl: string;
  userUrl?: string | null;
  crawlStatus: string;
  failureReason?: string | null;
  competitorTitle?: string | null;
  competitorWordCount: number | null;
  competitorH1Count: number | null;
  competitorH2Count: number | null;
  competitorSchemaTypes: string[];
  userTitle?: string | null;
  userWordCount: number | null;
  userH1Count: number | null;
  userH2Count: number | null;
  comparisonSummary?: {
    wordCountDelta?: number;
    hasUserMeta?: boolean;
    hasCompetitorMeta?: boolean;
  };
  auditedAt: string;
}

interface BacklinkGapItem {
  id: string;
  referringDomain: string;
  domainAuthority: number | null;
  competitorLinksCount: number;
  userLinksCount: number;
  targetCompetitorUrl?: string | null;
  dataSource: string;
  discoveredAt: string;
}

interface OpportunityItem {
  id: string;
  competitorDomainId: string;
  type: string;
  title: string;
  description: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  opportunityScore: number | string;
  confidence: number | string;
  formulaVersion: string;
  suggestedAction: string;
  status: string;
  recommendationId?: string | null;
  competitorDomain?: {
    domain: string;
    name: string;
  };
  evidence?: any;
}

export const CompetitorPage: React.FC = () => {
  const [websites, setWebsites] = useState<WebsiteItem[]>([]);
  const [selectedWebsiteId, setSelectedWebsiteId] = useState<string>('');
  const [competitors, setCompetitors] = useState<CompetitorDomainItem[]>([]);
  const [selectedCompetitorId, setSelectedCompetitorId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<
    'overview' | 'ai-intelligence' | 'competitors' | 'keywords' | 'content' | 'backlinks' | 'opportunities'
  >('overview');

  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // AI Neural Competitor Intelligence State
  const [aiAnalyzing, setAiAnalyzing] = useState<boolean>(false);
  const [aiProgressStep, setAiProgressStep] = useState<number>(0);
  const [aiScanSeconds, setAiScanSeconds] = useState<number>(0);
  const [aiCustomUrl, setAiCustomUrl] = useState<string>('');
  const [aiNicheHint, setAiNicheHint] = useState<string>('');
  const [aiResult, setAiResult] = useState<any>(null);
  const [selectedAiCompIdx, setSelectedAiCompIdx] = useState<number>(0);
  const [aiSubTab, setAiSubTab] = useState<'howToBeat' | 'whatTheyUse' | 'gapPoints' | 'overview'>('howToBeat');
  const [taskCreatedKeys, setTaskCreatedKeys] = useState<Record<string, boolean>>({});
  const [draftCreatedKeys, setDraftCreatedKeys] = useState<Record<string, boolean>>({});

  // Provider Status
  const [providerStatus, setProviderStatus] = useState<any>(null);

  // Tab Data States
  const [keywords, setKeywords] = useState<KeywordRankingItem[]>([]);
  const [keywordCategory, setKeywordCategory] = useState<string>('ALL');
  const [keywordSearch, setKeywordSearch] = useState<string>('');
  const [contentAudits, setContentAudits] = useState<ContentAuditItem[]>([]);
  const [backlinkGaps, setBacklinkGaps] = useState<BacklinkGapItem[]>([]);
  const [opportunities, setOpportunities] = useState<OpportunityItem[]>([]);

  // Add Competitor Modal
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [newDomain, setNewDomain] = useState<string>('');
  const [newName, setNewName] = useState<string>('');

  // 1. Initial Load: Fetch Websites
  useEffect(() => {
    async function loadWebsites() {
      try {
        setLoading(true);
        const res = await api.getWebsites();
        if (res && res.length > 0) {
          setWebsites(res);
          setSelectedWebsiteId(res[0].id);
        } else {
          setLoading(false);
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load websites');
        setLoading(false);
      }
    }
    loadWebsites();
  }, []);

  // 2. Fetch Competitors & Provider Status when website changes
  useEffect(() => {
    if (!selectedWebsiteId) return;

    async function loadCompetitorData() {
      try {
        setLoading(true);
        setError(null);

        const [comps, status, opps] = await Promise.all([
          api.getCompetitors(selectedWebsiteId),
          api.getCompetitorProviderStatus(selectedWebsiteId).catch(() => null),
          api.getCompetitorOpportunities(selectedWebsiteId).catch(() => []),
        ]);

        setCompetitors(comps || []);
        setProviderStatus(status);
        setOpportunities(opps || []);

        if (comps && comps.length > 0) {
          const activeComp = comps.find((c) => c.status === 'ACTIVE') || comps[0];
          setSelectedCompetitorId(activeComp.id);
        } else {
          setSelectedCompetitorId('');
        }

        const curr = websites.find((w) => w.id === selectedWebsiteId);
        if (curr) {
          setAiCustomUrl(curr.url || `https://${curr.domain}`);
          setAiNicheHint('');

          // 1. Check LocalStorage for instant restore on refresh
          const cacheKey = `growthpilot_competitor_ai_${selectedWebsiteId}`;
          const cached = localStorage.getItem(cacheKey);
          if (cached) {
            try {
              setAiResult(JSON.parse(cached));
            } catch (e) {
              console.warn('Failed to parse cached AI discovery:', e);
            }
          }

          // 2. Fetch latest AI discovery from Backend database (survives any device/session)
          api.getLatestAiDiscovery(selectedWebsiteId)
            .then((res) => {
              if (res?.latestAiDiscovery) {
                setAiResult(res.latestAiDiscovery);
                localStorage.setItem(cacheKey, JSON.stringify(res.latestAiDiscovery));
              }
            })
            .catch((err) => {
              console.warn('Could not fetch latest AI discovery from DB:', err);
            });
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load competitor data');
      } finally {
        setLoading(false);
      }
    }

    loadCompetitorData();
  }, [selectedWebsiteId]);

  // 3. Fetch Tab Deep-Dive Data when competitor or activeTab changes
  useEffect(() => {
    if (!selectedWebsiteId || !selectedCompetitorId) return;

    async function loadTabData() {
      try {
        if (activeTab === 'keywords') {
          const res = await api.getCompetitorKeywordGap(selectedWebsiteId, selectedCompetitorId, {
            gapCategory: keywordCategory,
            search: keywordSearch,
          });
          setKeywords(res || []);
        } else if (activeTab === 'content') {
          const res = await api.getCompetitorContentGap(selectedWebsiteId, selectedCompetitorId);
          setContentAudits(res || []);
        } else if (activeTab === 'backlinks') {
          const res = await api.getCompetitorBacklinkGap(selectedWebsiteId, selectedCompetitorId);
          setBacklinkGaps(res || []);
        } else if (activeTab === 'opportunities') {
          const opps = await api.getCompetitorOpportunities(selectedWebsiteId);
          setOpportunities(opps || []);
        }
      } catch (err: any) {
        console.error('Failed to load tab data:', err);
      }
    }

    loadTabData();
  }, [selectedWebsiteId, selectedCompetitorId, activeTab, keywordCategory, keywordSearch]);

  const activeCompetitorsCount = competitors.filter((c) => c.status === 'ACTIVE').length;
  const currentCompetitor = competitors.find((c) => c.id === selectedCompetitorId);

  // Handlers
  const handleAddCompetitor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDomain.trim() || !newName.trim()) return;

    try {
      setActionLoading(true);
      setError(null);
      await api.addCompetitor(selectedWebsiteId, {
        domain: newDomain.trim(),
        name: newName.trim(),
      });
      setShowAddModal(false);
      setNewDomain('');
      setNewName('');
      setSuccessMsg('Competitor domain registered successfully.');

      const updated = await api.getCompetitors(selectedWebsiteId);
      setCompetitors(updated);
      if (updated.length > 0) {
        setSelectedCompetitorId(updated[0].id);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to add competitor');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleArchive = async (comp: CompetitorDomainItem) => {
    const nextStatus = comp.status === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE';
    try {
      setActionLoading(true);
      await api.updateCompetitor(selectedWebsiteId, comp.id, { status: nextStatus });
      const updated = await api.getCompetitors(selectedWebsiteId);
      setCompetitors(updated);
      setSuccessMsg(`Competitor ${comp.domain} is now ${nextStatus.toLowerCase()}.`);
    } catch (err: any) {
      setError(err.message || 'Failed to update competitor status');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (comp: CompetitorDomainItem) => {
    if (!window.confirm(`Are you sure you want to permanently delete ${comp.name} (${comp.domain})?`)) {
      return;
    }
    try {
      setActionLoading(true);
      await api.deleteCompetitor(selectedWebsiteId, comp.id);
      const updated = await api.getCompetitors(selectedWebsiteId);
      setCompetitors(updated);
      if (selectedCompetitorId === comp.id) {
        setSelectedCompetitorId(updated.length > 0 ? updated[0].id : '');
      }
      setSuccessMsg(`Competitor ${comp.domain} deleted.`);
    } catch (err: any) {
      setError(err.message || 'Failed to delete competitor');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRunAnalysis = async (type: 'FULL' | 'KEYWORD_GAP' | 'CONTENT_GAP' | 'BACKLINK_GAP' = 'FULL') => {
    if (!selectedCompetitorId) return;
    try {
      setActionLoading(true);
      setError(null);
      const res = await api.analyzeCompetitor(
        selectedWebsiteId,
        selectedCompetitorId,
        type,
        // Allow fallback fixture simulation if provider credentials unset
        !providerStatus?.configured
      );
      setSuccessMsg(`Analysis job queued (${type}). Job ID: ${res.jobId || 'N/A'}`);

      // Refresh data after brief wait
      setTimeout(async () => {
        const [comps, opps] = await Promise.all([
          api.getCompetitors(selectedWebsiteId),
          api.getCompetitorOpportunities(selectedWebsiteId),
        ]);
        setCompetitors(comps);
        setOpportunities(opps);
        setActionLoading(false);
      }, 2500);
    } catch (err: any) {
      setError(err.message || 'Failed to start analysis job');
      setActionLoading(false);
    }
  };

  const handleConvertOpportunity = async (oppId: string) => {
    try {
      setActionLoading(true);
      await api.convertCompetitorOpportunity(selectedWebsiteId, oppId);
      setSuccessMsg('Opportunity converted to formal AI Recommendation in Phase 6.2 feed.');
      const opps = await api.getCompetitorOpportunities(selectedWebsiteId);
      setOpportunities(opps);
    } catch (err: any) {
      setError(err.message || 'Failed to convert opportunity');
    } finally {
      setActionLoading(false);
    }
  };

  // Run AI Competitor Intelligence
  const handleRunAiDiscovery = async () => {
    if (!selectedWebsiteId) return;
    let tickerInterval: any = null;
    let stepTimer1: any = null;
    let stepTimer2: any = null;
    let stepTimer3: any = null;

    try {
      setAiAnalyzing(true);
      setError(null);
      setAiProgressStep(1);
      setAiScanSeconds(0);

      const startTime = Date.now();
      tickerInterval = setInterval(() => {
        setAiScanSeconds(Math.floor((Date.now() - startTime) / 100) / 10);
      }, 100);

      stepTimer1 = setTimeout(() => setAiProgressStep(2), 1500);
      stepTimer2 = setTimeout(() => setAiProgressStep(3), 3200);
      stepTimer3 = setTimeout(() => setAiProgressStep(4), 5000);

      const res = await api.runCompetitorAiDiscovery(
        selectedWebsiteId,
        aiCustomUrl.trim() || undefined,
        aiNicheHint.trim() || undefined
      );

      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
      clearTimeout(stepTimer3);
      clearInterval(tickerInterval);

      setAiProgressStep(4);
      setAiResult(res);
      setSelectedAiCompIdx(0);

      // Persist in localStorage for instant restore on refresh
      const cacheKey = `growthpilot_competitor_ai_${selectedWebsiteId}`;
      localStorage.setItem(cacheKey, JSON.stringify(res));

      setSuccessMsg(
        `AI Intelligence complete! Discovered ${res.competitors?.length || 0} competitors for ${res.websiteDna?.domain || 'website'}.`
      );

      // Refresh competitors and opportunities list
      const [comps, opps] = await Promise.all([
        api.getCompetitors(selectedWebsiteId),
        api.getCompetitorOpportunities(selectedWebsiteId).catch(() => []),
      ]);
      setCompetitors(comps || []);
      setOpportunities(opps || []);
      if (comps && comps.length > 0 && !selectedCompetitorId) {
        setSelectedCompetitorId(comps[0].id);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to complete AI Competitor Intelligence');
    } finally {
      if (tickerInterval) clearInterval(tickerInterval);
      if (stepTimer1) clearTimeout(stepTimer1);
      if (stepTimer2) clearTimeout(stepTimer2);
      if (stepTimer3) clearTimeout(stepTimer3);
      setAiAnalyzing(false);
    }
  };

  // 1-Click: Create Task in Campaign Backlog
  const handleCreateTaskFromAi = async (comp: any, compKey: string) => {
    try {
      setActionLoading(true);
      await api.createCampaignTask({
        title: comp.howToBeatThem?.recommendedTask?.title || `Outrank ${comp.name}`,
        description: `${comp.howToBeatThem?.recommendedTask?.description || ''}\n\nStrategic Advantage: ${comp.howToBeatThem?.strategicAdvantage || ''}\n\nAction Blueprint:\n${(comp.howToBeatThem?.actionSteps || []).join('\n')}`,
        priority: comp.howToBeatThem?.recommendedTask?.priority || 'HIGH',
        labels: ['Competitor Intel', 'AI Neural Engine', comp.domain],
      });
      setTaskCreatedKeys((prev) => ({ ...prev, [compKey]: true }));
      setSuccessMsg(`Task "${comp.howToBeatThem?.recommendedTask?.title}" successfully created in Campaign Backlog!`);
    } catch (err: any) {
      setError(err.message || 'Failed to create campaign task');
    } finally {
      setActionLoading(false);
    }
  };

  // 1-Click: Draft Counter-Content in Studio
  const handleCreateDraftFromAi = async (comp: any, compKey: string) => {
    try {
      setActionLoading(true);
      await api.createContentDraft({
        title: comp.howToBeatThem?.targetContentIdea?.title || `Why choose us over ${comp.name}`,
        targetKeyword: comp.howToBeatThem?.targetContentIdea?.targetKeyword || `${comp.name} alternative`,
        type: 'BLOG_POST',
        brief: `Target Keyword: ${comp.howToBeatThem?.targetContentIdea?.targetKeyword || ''}\nFormat: ${comp.howToBeatThem?.targetContentIdea?.contentFormat || ''}\n\nCompetitor Vulnerabilities to Exploit:\n${(comp.gapPoints?.vulnerabilities || []).join('\n')}\n\nAction Blueprint:\n${(comp.howToBeatThem?.actionSteps || []).join('\n')}`,
        websiteId: selectedWebsiteId,
      });
      setDraftCreatedKeys((prev) => ({ ...prev, [compKey]: true }));
      setSuccessMsg(`Draft "${comp.howToBeatThem?.targetContentIdea?.title}" created in Content Studio!`);
    } catch (err: any) {
      setError(err.message || 'Failed to create content draft');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 bg-[#f8faf8] dark:bg-[#0c100f] text-[#111814] dark:text-[#f2f6f3] transition-colors duration-200">
      {/* 1. Header & Context Switcher */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-[#dce5dc] dark:border-[#26332a] pb-4 sm:pb-6">
        <div>
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="p-2 sm:p-2.5 rounded-2xl bg-orange-500/10 text-orange-600 border border-orange-500/20 shrink-0">
              <Users className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111814] dark:text-[#f2f6f3]">
                Competitor Intelligence
              </h1>
              <p className="text-xs sm:text-sm text-[#55635a] dark:text-[#8fa094] mt-1">
                Competitive SEO benchmarking, keyword and content gap analysis, and link intersect intelligence.
              </p>
            </div>
          </div>
        </div>

        {/* Website Selector & Primary Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
          <select
            value={selectedWebsiteId}
            onChange={(e) => setSelectedWebsiteId(e.target.value)}
            className="bg-white dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] text-[#111814] dark:text-[#f2f6f3] text-xs font-semibold rounded-full px-3.5 py-2 focus:ring-2 focus:ring-orange-500 focus:outline-none shadow-xs"
          >
            {websites.map((w) => (
              <option key={w.id} value={w.id}>
                {w.domain}
              </option>
            ))}
          </select>

          <button
            onClick={() => setShowAddModal(true)}
            disabled={activeCompetitorsCount >= 5}
            className="flex items-center justify-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white rounded-full text-xs font-bold transition shadow-md shadow-orange-500/25 active:scale-95 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Competitor ({activeCompetitorsCount}/5)</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <div className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-300 text-xs sm:text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="font-semibold">{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-rose-600 hover:text-rose-800 font-bold">
            ✕
          </button>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 text-xs sm:text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-semibold">{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-emerald-600 hover:text-emerald-800 font-bold">
            ✕
          </button>
        </div>
      )}

      {/* 2. Provider Status & Guidance Banner */}
      <div className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 shadow-xs">
        <div className="flex items-center gap-3">
          <Shield className="w-5 h-5 text-orange-500 shrink-0" />
          <div className="text-xs sm:text-sm">
            <span className="font-bold text-[#111814] dark:text-white">Data Provider Status: </span>
            {providerStatus?.configured ? (
              <span className="text-emerald-700 dark:text-emerald-400 font-bold">DataForSEO Labs Live API Connected</span>
            ) : (
              <span className="text-amber-700 dark:text-amber-400 font-bold">
                DataForSEO Unconfigured (Deterministic Synthetic Active)
              </span>
            )}
            <p className="text-[11px] text-[#55635a] dark:text-[#8fa094] mt-0.5">
              Strict Tenant Security & Socket-Level SSRF Protection enforced on all competitor page audits.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => {
              setActiveTab('ai-intelligence');
              if (!aiResult) {
                handleRunAiDiscovery();
              }
            }}
            disabled={aiAnalyzing}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 text-white text-xs font-bold rounded-full shadow-md shadow-orange-500/25 active:scale-95 transition disabled:opacity-50"
          >
            <Brain className="w-3.5 h-3.5" />
            <span>{aiAnalyzing ? 'AI Analyzing Rivals...' : '⚡ AI Competitor Discovery'}</span>
          </button>

          {selectedCompetitorId && (
            <button
              onClick={() => handleRunAnalysis('FULL')}
              disabled={actionLoading}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 bg-[#1a231e] hover:bg-[#26332a] text-[#f2f6f3] border border-[#26332a] text-xs font-bold rounded-full shadow-xs active:scale-95 transition disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5 text-orange-400" />
              <span>{actionLoading ? 'Analyzing...' : 'Run Full Analysis'}</span>
            </button>
          )}
        </div>
      </div>

      {/* 3. Competitor Selector Tabs */}
      {competitors.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1.5 border-b border-[#dce5dc] dark:border-[#26332a]">
          <span className="text-[10px] sm:text-xs font-bold uppercase text-[#55635a] dark:text-[#8fa094] mr-1.5 shrink-0">Tracked Rivals:</span>
          {competitors.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCompetitorId(c.id)}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-full text-xs font-bold transition shrink-0 active:scale-95 ${
                selectedCompetitorId === c.id
                  ? 'bg-orange-500 text-white shadow-xs'
                  : 'bg-white dark:bg-[#1a231e] text-[#55635a] dark:text-[#8fa094] hover:text-[#111814] dark:hover:text-white border border-[#dce5dc] dark:border-[#26332a]'
              }`}
            >
              <span>{c.name}</span>
              <span className="text-[10px] opacity-80">({c.domain})</span>
              {c.status === 'ARCHIVED' && (
                <span className="px-1.5 py-0.2 bg-amber-100 text-amber-800 rounded text-[9px] font-bold">Archived</span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* 4. Section Navigation Tabs (Swipeable Horizontal Scroll on Mobile) */}
      <div className="gp-competitor-tabs flex items-center gap-2 sm:gap-4 border-b border-[#dce5dc] dark:border-[#26332a] text-xs sm:text-sm overflow-x-auto no-scrollbar max-w-full pb-0.5">
        <button
          onClick={() => setActiveTab('overview')}
          className={`pb-2.5 font-bold transition flex items-center gap-1.5 border-b-2 whitespace-nowrap shrink-0 active:scale-95 ${
            activeTab === 'overview'
              ? 'text-orange-600 border-orange-500'
              : 'text-[#55635a] dark:text-[#8fa094] border-transparent hover:text-[#111814] dark:hover:text-white'
          }`}
        >
          <BarChart2 className="w-3.5 h-3.5" />
          <span>Overview</span>
        </button>
        <button
          onClick={() => setActiveTab('ai-intelligence')}
          className={`pb-2.5 font-bold transition flex items-center gap-1.5 border-b-2 whitespace-nowrap shrink-0 active:scale-95 ${
            activeTab === 'ai-intelligence'
              ? 'text-orange-600 border-orange-500'
              : 'text-[#55635a] dark:text-[#8fa094] border-transparent hover:text-[#111814] dark:hover:text-white'
          }`}
        >
          <Brain className="w-3.5 h-3.5 text-orange-500" />
          <span className="flex items-center gap-1">
            AI Competitor Intel
            <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-gradient-to-r from-orange-500 to-amber-500 text-white tracking-wider">
              AI
            </span>
          </span>
        </button>
        <button
          onClick={() => setActiveTab('keywords')}
          className={`pb-2.5 font-bold transition flex items-center gap-1.5 border-b-2 whitespace-nowrap shrink-0 active:scale-95 ${
            activeTab === 'keywords'
              ? 'text-orange-600 border-orange-500'
              : 'text-[#55635a] dark:text-[#8fa094] border-transparent hover:text-[#111814] dark:hover:text-white'
          }`}
        >
          <Search className="w-3.5 h-3.5" />
          <span>Keyword Gap</span>
        </button>
        <button
          onClick={() => setActiveTab('content')}
          className={`pb-2.5 font-bold transition flex items-center gap-1.5 border-b-2 whitespace-nowrap shrink-0 active:scale-95 ${
            activeTab === 'content'
              ? 'text-orange-600 border-orange-500'
              : 'text-[#55635a] dark:text-[#8fa094] border-transparent hover:text-[#111814] dark:hover:text-white'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Content Gap</span>
        </button>
        <button
          onClick={() => setActiveTab('backlinks')}
          className={`pb-2.5 font-bold transition flex items-center gap-1.5 border-b-2 whitespace-nowrap shrink-0 active:scale-95 ${
            activeTab === 'backlinks'
              ? 'text-orange-600 border-orange-500'
              : 'text-[#55635a] dark:text-[#8fa094] border-transparent hover:text-[#111814] dark:hover:text-white'
          }`}
        >
          <Link2 className="w-3.5 h-3.5" />
          <span>Backlink Gap</span>
        </button>
        <button
          onClick={() => setActiveTab('opportunities')}
          className={`pb-2.5 font-bold transition flex items-center gap-1.5 border-b-2 whitespace-nowrap shrink-0 active:scale-95 ${
            activeTab === 'opportunities'
              ? 'text-orange-600 border-orange-500'
              : 'text-[#55635a] dark:text-[#8fa094] border-transparent hover:text-[#111814] dark:hover:text-white'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Opportunities ({opportunities.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('competitors')}
          className={`pb-2.5 font-bold transition flex items-center gap-1.5 border-b-2 whitespace-nowrap shrink-0 active:scale-95 ${
            activeTab === 'competitors'
              ? 'text-orange-600 border-orange-500'
              : 'text-[#55635a] dark:text-[#8fa094] border-transparent hover:text-[#111814] dark:hover:text-white'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Competitors</span>
        </button>
      </div>

      {/* =========================================================================
          TAB 0: AI NEURAL COMPETITOR INTELLIGENCE
      ========================================================================= */}
      {activeTab === 'ai-intelligence' && (
        <div className="space-y-4 sm:space-y-6">
          {/* 1. Header & Live Execution Trigger */}
          <div className="p-4 sm:p-6 rounded-2xl bg-gradient-to-br from-[#111814] via-[#1a231e] to-[#0c100f] text-white border border-orange-500/30 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-80 h-80 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-6">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-500/20 border border-orange-500/40 text-orange-400 text-xs font-bold mb-3">
                  <Brain className="w-3.5 h-3.5" />
                  <span>Neural Engine &bull; Live DOM Crawler</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                  Autonomous Competitor Discovery & Deep Gap Intelligence
                </h2>
                <p className="text-xs sm:text-sm text-neutral-300 mt-1 max-w-2xl leading-relaxed">
                  Crawls your live website to extract business DNA, identifies top real-world competitors via autonomous AI, inspects what they are using, reveals their critical weaknesses, and builds a tactical gameplan to beat them.
                </p>
              </div>

              {/* Inputs & Execution Button */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto shrink-0">
                <input
                  type="text"
                  placeholder="Website URL (e.g. https://mywplan.com)"
                  value={aiCustomUrl}
                  onChange={(e) => setAiCustomUrl(e.target.value)}
                  disabled={aiAnalyzing}
                  className="bg-white/10 border border-white/20 text-white placeholder-neutral-400 text-xs rounded-full px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500 w-full sm:w-56"
                />
                <input
                  type="text"
                  placeholder="Industry / Category (Optional)"
                  value={aiNicheHint}
                  onChange={(e) => setAiNicheHint(e.target.value)}
                  disabled={aiAnalyzing}
                  className="bg-white/10 border border-white/20 text-white placeholder-neutral-400 text-xs rounded-full px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500 w-full sm:w-56"
                />
                <button
                  onClick={handleRunAiDiscovery}
                  disabled={aiAnalyzing || !selectedWebsiteId}
                  className="flex items-center justify-center gap-2 px-6 py-2.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-full text-xs font-black shadow-lg shadow-orange-500/30 active:scale-95 transition disabled:opacity-50 shrink-0"
                >
                  {aiAnalyzing ? (
                    <>
                      <RotateCcw className="w-4 h-4 animate-spin" />
                      <span>Analyzing Market...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4" />
                      <span>{aiResult ? 'Re-Analyze Competitors' : 'Run AI Competitor Intelligence'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Stepper Progress Bar */}
            {aiAnalyzing && (
              <div className="mt-6 pt-5 border-t border-white/10 space-y-3">
                <div className="flex items-center justify-between text-xs text-neutral-300 font-semibold">
                  <span className="text-orange-400 font-bold">Live Execution Pipeline:</span>
                  <span>Step {aiProgressStep} of 4</span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-[11px]">
                  <div
                    className={`p-2.5 rounded-xl border flex items-center gap-2 transition ${
                      aiProgressStep >= 1
                        ? 'bg-orange-500/20 border-orange-500/50 text-white'
                        : 'bg-white/5 border-white/10 text-neutral-400'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                    <span className="truncate">1. Crawling Website DNA</span>
                  </div>
                  <div
                    className={`p-2.5 rounded-xl border flex items-center gap-2 transition ${
                      aiProgressStep >= 2
                        ? 'bg-orange-500/20 border-orange-500/50 text-white'
                        : 'bg-white/5 border-white/10 text-neutral-400'
                    }`}
                  >
                    <Cpu className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                    <span className="truncate">2. Neural Market Reasoning</span>
                  </div>
                  <div
                    className={`p-2.5 rounded-xl border flex items-center gap-2 transition ${
                      aiProgressStep >= 3
                        ? 'bg-orange-500/20 border-orange-500/50 text-white'
                        : 'bg-white/5 border-white/10 text-neutral-400'
                    }`}
                  >
                    <Target className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                    <span className="truncate">3. Extracting Gaps & Tech</span>
                  </div>
                  <div
                    className={`p-2.5 rounded-xl border flex items-center gap-2 transition ${
                      aiProgressStep >= 4
                        ? 'bg-emerald-500/20 border-emerald-500/50 text-white'
                        : 'bg-white/5 border-white/10 text-neutral-400'
                    }`}
                  >
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate">4. Building Outrank Plan</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 2. Content Area: Loading Radar OR Results OR Empty State */}
          {aiAnalyzing ? (
            /* =========================================================================
               CAPTIVATING AI NEURAL RADAR & COMPETITOR SCANNER ANIMATION
            ========================================================================= */
            <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-b from-[#111814] via-[#16201a] to-[#0c100f] text-white border border-orange-500/40 shadow-2xl relative overflow-hidden text-center space-y-6 sm:space-y-8 animate-fadeIn">
              {/* Ambient Glow Orbs */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-orange-500/15 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -top-10 -right-10 w-48 h-48 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

              {/* Top Live Status Pill */}
              <div className="relative z-10 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-orange-500/15 border border-orange-500/30 text-orange-400 text-xs font-black tracking-wider uppercase shadow-inner">
                <span className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-ping" />
                <span>Scanning Market Space &bull; Live Neural Engine</span>
                <span className="ml-1 text-white/80 font-mono text-[11px] bg-black/40 px-2 py-0.5 rounded-full">
                  {aiScanSeconds.toFixed(1)}s
                </span>
              </div>

              {/* Centerpiece: Glowing Futuristic Radar */}
              <div className="relative z-10 flex justify-center items-center py-2 sm:py-4">
                <div className="relative w-56 h-56 sm:w-64 sm:h-64 rounded-full border border-orange-500/30 flex items-center justify-center animate-neural-glow bg-[#0a0e0c]/85 backdrop-blur-md shadow-2xl">
                  {/* Radar Concentric Rings */}
                  <div className="absolute inset-4 rounded-full border border-orange-500/20" />
                  <div className="absolute inset-10 rounded-full border border-orange-500/25 border-dashed animate-[spin_24s_linear_infinite]" />
                  <div className="absolute inset-16 rounded-full border border-orange-500/30" />
                  <div className="absolute inset-24 rounded-full border border-orange-500/35" />

                  {/* Crosshair Grids */}
                  <div className="absolute inset-x-0 top-1/2 h-px bg-orange-500/20" />
                  <div className="absolute inset-y-0 left-1/2 w-px bg-orange-500/20" />

                  {/* Pulsating Expanding Waves */}
                  <div className="absolute inset-8 rounded-full border border-orange-400/40 animate-radar-pulse" />
                  <div className="absolute inset-14 rounded-full border border-amber-400/30 animate-radar-pulse [animation-delay:0.8s]" />

                  {/* 360deg Rotating Radar Sweep Hand */}
                  <div className="absolute inset-0 rounded-full overflow-hidden animate-radar-sweep pointer-events-none">
                    <div className="w-1/2 h-1/2 origin-bottom-right bg-gradient-to-tl from-orange-500/45 via-orange-500/15 to-transparent rounded-tl-full" />
                  </div>

                  {/* Detected Competitor Radar Blips (Pulsating Nodes with Real Names if found) */}
                  <div className="absolute top-10 left-12 sm:left-14 flex items-center gap-1.5 z-20">
                    <span className="w-3 h-3 rounded-full bg-rose-500 animate-node-blink shadow-lg shadow-rose-500/80 shrink-0" />
                    <span className="text-[10px] font-bold text-rose-300 bg-black/80 border border-rose-500/30 px-2 py-0.5 rounded-full whitespace-nowrap shadow-md">
                      {aiResult?.competitors?.[0]?.name || 'Rival 1: Scanning...'}
                    </span>
                  </div>

                  <div className="absolute bottom-12 right-10 sm:right-12 flex items-center gap-1.5 z-20">
                    <span className="w-3 h-3 rounded-full bg-amber-400 animate-node-blink [animation-delay:0.6s] shadow-lg shadow-amber-400/80 shrink-0" />
                    <span className="text-[10px] font-bold text-amber-300 bg-black/80 border border-amber-500/30 px-2 py-0.5 rounded-full whitespace-nowrap shadow-md">
                      {aiResult?.competitors?.[1]?.name || 'Rival 2: Auditing...'}
                    </span>
                  </div>

                  <div className="absolute top-16 right-8 sm:right-10 flex items-center gap-1.5 z-20">
                    <span className="w-2.5 h-2.5 rounded-full bg-purple-400 animate-node-blink [animation-delay:1.2s] shadow-lg shadow-purple-400/80 shrink-0" />
                    <span className="text-[10px] font-bold text-purple-300 bg-black/80 border border-purple-500/30 px-2 py-0.5 rounded-full whitespace-nowrap shadow-md">
                      {aiResult?.competitors?.[2]?.name || 'Rival 3: Mapping...'}
                    </span>
                  </div>

                  <div className="absolute bottom-16 left-8 sm:left-10 flex items-center gap-1.5 z-20">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-node-blink [animation-delay:1.8s] shadow-lg shadow-emerald-400/80 shrink-0" />
                    <span className="text-[10px] font-bold text-emerald-300 bg-black/80 border border-emerald-500/30 px-2 py-0.5 rounded-full whitespace-nowrap shadow-md">
                      {aiResult?.competitors?.[3]?.name || 'Rival 4: Profiling...'}
                    </span>
                  </div>

                  {/* Central Core Pulse */}
                  <div className="relative z-10 w-12 h-12 rounded-full bg-gradient-to-tr from-orange-500 to-amber-500 flex items-center justify-center shadow-lg shadow-orange-500/50">
                    <Brain className="w-6 h-6 text-white animate-pulse" />
                  </div>
                </div>
              </div>

              {/* Animated Status Message & Step Explainer */}
              <div className="relative z-10 max-w-lg mx-auto space-y-2">
                <h3 className="text-lg sm:text-xl font-black text-white tracking-tight flex items-center justify-center gap-2">
                  <span>
                    {aiProgressStep <= 1 && '1. Crawling Live Website DNA...'}
                    {aiProgressStep === 2 && '2. Mapping Market Space & Identifying Rivals...'}
                    {aiProgressStep === 3 && '3. Analyzing Vulnerabilities & Feature Gaps...'}
                    {aiProgressStep >= 4 && '4. Synthesizing Battlecards & Outrank Playbook...'}
                  </span>
                </h3>
                <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed font-medium">
                  {aiProgressStep <= 1 && `Extracting semantic offerings, headings, and value proposition from ${aiCustomUrl || 'your website'}.`}
                  {aiProgressStep === 2 && 'Autonomous reasoning engine is matching live search keywords and direct commercial rivals.'}
                  {aiProgressStep === 3 && 'Inspecting competitor conversion hooks, marketing strategies, and customer pain points.'}
                  {aiProgressStep >= 4 && 'Compiling action blueprint, high-impact content ideas, and campaign backlog tasks.'}
                </p>
              </div>

              {/* Shimmer Preview Skeleton Cards */}
              <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl mx-auto pt-2">
                <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 text-left animate-pulse">
                  <div className="h-3 w-16 bg-white/20 rounded-full mb-2" />
                  <div className="h-4 w-28 bg-orange-400/40 rounded mb-1" />
                  <div className="h-2.5 w-20 bg-white/10 rounded" />
                </div>
                <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 text-left animate-pulse [animation-delay:0.3s]">
                  <div className="h-3 w-16 bg-white/20 rounded-full mb-2" />
                  <div className="h-4 w-32 bg-amber-400/40 rounded mb-1" />
                  <div className="h-2.5 w-24 bg-white/10 rounded" />
                </div>
                <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 text-left animate-pulse [animation-delay:0.6s]">
                  <div className="h-3 w-16 bg-white/20 rounded-full mb-2" />
                  <div className="h-4 w-24 bg-purple-400/40 rounded mb-1" />
                  <div className="h-2.5 w-20 bg-white/10 rounded" />
                </div>
              </div>
            </div>
          ) : aiResult ? (
            <div className="space-y-4 sm:space-y-6">
              {/* Business DNA Card */}
              <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] shadow-xs">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#dce5dc] dark:border-[#26332a] pb-3 mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400">
                      <Globe className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[#111814] dark:text-white flex items-center gap-2">
                        <span>Extracted Business DNA: {aiResult.websiteDna?.domain}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold">
                          Crawled & Verified
                        </span>
                      </h3>
                      <p className="text-xs text-[#55635a] dark:text-[#8fa094]">
                        {aiResult.websiteDna?.title || 'Target Website Profile'}
                      </p>
                    </div>
                  </div>
                  <div className="text-[11px] font-semibold text-[#55635a] dark:text-[#8fa094]">
                    Industry: <span className="text-orange-600 dark:text-orange-400 font-bold">{aiResult.websiteDna?.primaryIndustry}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-[#f8faf8] dark:bg-[#111814] border border-[#dce5dc] dark:border-[#26332a]">
                    <div className="text-[10px] font-bold uppercase text-[#55635a] dark:text-[#8fa094] mb-1">Target Audience & Market</div>
                    <div className="text-[#111814] dark:text-[#f2f6f3] font-medium leading-relaxed">
                      {aiResult.websiteDna?.targetAudience || 'Commercial & Enterprise decision makers'}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#f8faf8] dark:bg-[#111814] border border-[#dce5dc] dark:border-[#26332a]">
                    <div className="text-[10px] font-bold uppercase text-[#55635a] dark:text-[#8fa094] mb-1">Core Value Proposition</div>
                    <div className="text-[#111814] dark:text-[#f2f6f3] font-medium leading-relaxed">
                      {aiResult.websiteDna?.coreValueProposition || 'High-performance digital solutions.'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Discovered Competitors Selector Tabs */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#111814] dark:text-white flex items-center gap-2">
                    <Target className="w-4 h-4 text-orange-500" />
                    <span>Discovered Competitors ({aiResult.competitors?.length || 0})</span>
                  </h3>
                  <span className="text-xs text-[#55635a] dark:text-[#8fa094]">
                    Select a rival below to inspect their tech, weaknesses & outranking gameplan
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {(aiResult.competitors || []).map((comp: any, idx: number) => {
                    const isSelected = selectedAiCompIdx === idx;
                    return (
                      <button
                        key={comp.domain || idx}
                        onClick={() => setSelectedAiCompIdx(idx)}
                        className={`text-left p-3.5 sm:p-4 rounded-2xl border transition-all active:scale-[0.98] ${
                          isSelected
                            ? 'bg-orange-500/10 dark:bg-orange-950/30 border-orange-500 ring-2 ring-orange-500/20 shadow-sm'
                            : 'bg-white dark:bg-[#1a231e] border-[#dce5dc] dark:border-[#26332a] hover:border-orange-300 dark:hover:border-orange-800/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span
                            className={`text-[9px] px-2 py-0.5 rounded-full font-black uppercase tracking-wider ${
                              comp.threatLevel === 'DIRECT_RIVAL'
                                ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                                : comp.threatLevel === 'MARKET_LEADER'
                                ? 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300'
                                : 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
                            }`}
                          >
                            {comp.threatLevel?.replace('_', ' ')}
                          </span>
                          <span className="text-xs font-black text-orange-600 dark:text-orange-400">
                            {comp.overlapScore}% Overlap
                          </span>
                        </div>
                        <div className="font-bold text-sm text-[#111814] dark:text-white truncate">{comp.name}</div>
                        <div className="text-xs text-[#55635a] dark:text-[#8fa094] truncate mt-0.5">{comp.domain}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selected Competitor Deep Dive Panel */}
              {aiResult.competitors && aiResult.competitors[selectedAiCompIdx] && (
                <div className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] shadow-xs space-y-4 sm:space-y-6">
                  {/* Competitor Header */}
                  {(() => {
                    const currentComp = aiResult.competitors[selectedAiCompIdx];
                    const compKey = `${currentComp.domain}_${selectedAiCompIdx}`;
                    const isTaskCreated = taskCreatedKeys[compKey];
                    const isDraftCreated = draftCreatedKeys[compKey];

                    return (
                      <>
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#dce5dc] dark:border-[#26332a] pb-4">
                          <div>
                            <div className="flex items-center gap-2.5">
                              <h3 className="text-lg font-black text-[#111814] dark:text-white">
                                {currentComp.name}
                              </h3>
                              <a
                                href={`https://${currentComp.domain}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-orange-600 dark:text-orange-400 hover:underline flex items-center gap-1 font-semibold"
                              >
                                <span>{currentComp.domain}</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                            <p className="text-xs text-[#55635a] dark:text-[#8fa094] mt-1 max-w-2xl">
                              {currentComp.overview}
                            </p>
                          </div>

                          {/* Quick Actions */}
                          <div className="flex flex-wrap items-center gap-2">
                            {(() => {
                              const isAlreadyTracked = competitors.some(
                                (c) => c.domain.toLowerCase() === currentComp.domain.toLowerCase()
                              );
                              return isAlreadyTracked ? (
                                <span className="flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-500/20">
                                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                  <span>Tracked Rival</span>
                                </span>
                              ) : (
                                <button
                                  onClick={async () => {
                                    try {
                                      setActionLoading(true);
                                      await api.addCompetitor(selectedWebsiteId, {
                                        domain: currentComp.domain,
                                        name: currentComp.name,
                                      });
                                      const updated = await api.getCompetitors(selectedWebsiteId);
                                      setCompetitors(updated);
                                      setSuccessMsg(`Added ${currentComp.name} to Tracked Rivals!`);
                                    } catch (err: any) {
                                      setError(err.message || 'Failed to track competitor');
                                    } finally {
                                      setActionLoading(false);
                                    }
                                  }}
                                  disabled={actionLoading || activeCompetitorsCount >= 5}
                                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-xs transition active:scale-95 disabled:opacity-50"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>+ Track Rival ({activeCompetitorsCount}/5)</span>
                                </button>
                              );
                            })()}

                            <button
                              onClick={() => handleCreateTaskFromAi(currentComp, compKey)}
                              disabled={actionLoading || isTaskCreated}
                              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition active:scale-95 ${
                                isTaskCreated
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                  : 'bg-[#111814] dark:bg-white text-white dark:text-[#111814] hover:opacity-90'
                              }`}
                            >
                              {isTaskCreated ? <Check className="w-3.5 h-3.5" /> : <CheckSquare className="w-3.5 h-3.5" />}
                              <span>{isTaskCreated ? 'Task in Backlog' : 'Create Campaign Task'}</span>
                            </button>

                            <button
                              onClick={() => handleCreateDraftFromAi(currentComp, compKey)}
                              disabled={actionLoading || isDraftCreated}
                              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition active:scale-95 ${
                                isDraftCreated
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                  : 'bg-orange-500 hover:bg-orange-600 text-white shadow-xs'
                              }`}
                            >
                              {isDraftCreated ? <Check className="w-3.5 h-3.5" /> : <FileEdit className="w-3.5 h-3.5" />}
                              <span>{isDraftCreated ? 'Draft in Studio' : 'Draft in Content Studio'}</span>
                            </button>
                          </div>
                        </div>

                        {/* Sub-Tabs: How to Beat / What They Use / Gap Points */}
                        <div className="flex items-center gap-2 border-b border-[#dce5dc] dark:border-[#26332a] pb-1 overflow-x-auto no-scrollbar">
                          <button
                            onClick={() => setAiSubTab('howToBeat')}
                            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition shrink-0 ${
                              aiSubTab === 'howToBeat'
                                ? 'bg-orange-500 text-white shadow-xs'
                                : 'bg-[#edf2ee] dark:bg-[#111814] text-[#55635a] dark:text-[#8fa094] hover:text-[#111814] dark:hover:text-white'
                            }`}
                          >
                            🚀 How To Beat Them (Playbook)
                          </button>
                          <button
                            onClick={() => setAiSubTab('whatTheyUse')}
                            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition shrink-0 ${
                              aiSubTab === 'whatTheyUse'
                                ? 'bg-orange-500 text-white shadow-xs'
                                : 'bg-[#edf2ee] dark:bg-[#111814] text-[#55635a] dark:text-[#8fa094] hover:text-[#111814] dark:hover:text-white'
                            }`}
                          >
                            🛠️ What They Use (Tech & Tactics)
                          </button>
                          <button
                            onClick={() => setAiSubTab('gapPoints')}
                            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition shrink-0 ${
                              aiSubTab === 'gapPoints'
                                ? 'bg-orange-500 text-white shadow-xs'
                                : 'bg-[#edf2ee] dark:bg-[#111814] text-[#55635a] dark:text-[#8fa094] hover:text-[#111814] dark:hover:text-white'
                            }`}
                          >
                            🎯 Gap Points & Vulnerabilities
                          </button>
                        </div>

                        {/* Tab Content 1: How To Beat Them */}
                        {aiSubTab === 'howToBeat' && (
                          <div className="space-y-4">
                            {/* Strategic Advantage Callout */}
                            <div className="p-4 rounded-xl bg-orange-500/10 border border-orange-500/20 text-xs sm:text-sm">
                              <span className="font-black text-orange-600 dark:text-orange-400 uppercase tracking-wide text-[10px] block mb-1">
                                Core Strategic Differentiation:
                              </span>
                              <p className="text-[#111814] dark:text-white font-medium leading-relaxed">
                                {currentComp.howToBeatThem?.strategicAdvantage}
                              </p>
                            </div>

                            {/* 3 Action Steps */}
                            <div className="space-y-2">
                              <h4 className="text-xs font-bold uppercase tracking-wider text-[#55635a] dark:text-[#8fa094]">
                                Tactical Execution Blueprint:
                              </h4>
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                {(currentComp.howToBeatThem?.actionSteps || []).map((step: string, sIdx: number) => (
                                  <div
                                    key={sIdx}
                                    className="p-3.5 rounded-xl bg-[#f8faf8] dark:bg-[#111814] border border-[#dce5dc] dark:border-[#26332a] text-xs space-y-1.5"
                                  >
                                    <div className="w-5 h-5 rounded-full bg-orange-500 text-white text-[10px] font-black flex items-center justify-center">
                                      {sIdx + 1}
                                    </div>
                                    <p className="text-[#111814] dark:text-[#f2f6f3] font-medium leading-relaxed">
                                      {step.replace(/^\d+\.\s*/, '')}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* 1-Click Action Cards */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                              {/* Content Studio Card */}
                              <div className="p-4 rounded-xl bg-[#f8faf8] dark:bg-[#111814] border border-[#dce5dc] dark:border-[#26332a] space-y-2.5">
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-bold uppercase text-orange-600 dark:text-orange-400 flex items-center gap-1">
                                    <FileEdit className="w-3 h-3" />
                                    <span>Target Content Strategy</span>
                                  </span>
                                  <span className="text-[9px] px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300 font-bold">
                                    {currentComp.howToBeatThem?.targetContentIdea?.contentFormat || 'Article'}
                                  </span>
                                </div>
                                <div className="text-xs font-bold text-[#111814] dark:text-white">
                                  "{currentComp.howToBeatThem?.targetContentIdea?.title}"
                                </div>
                                <div className="text-[11px] text-[#55635a] dark:text-[#8fa094]">
                                  Target Keyword: <code className="bg-white dark:bg-[#1a231e] px-1.5 py-0.5 rounded text-orange-600 dark:text-orange-400 font-mono font-bold">{currentComp.howToBeatThem?.targetContentIdea?.targetKeyword}</code>
                                </div>
                                <button
                                  onClick={() => handleCreateDraftFromAi(currentComp, compKey)}
                                  disabled={actionLoading || isDraftCreated}
                                  className="w-full mt-2 py-2 px-3 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5"
                                >
                                  {isDraftCreated ? <Check className="w-3.5 h-3.5" /> : <FileEdit className="w-3.5 h-3.5" />}
                                  <span>{isDraftCreated ? 'Draft Created in Content Studio' : 'Draft in Content Studio (1-Click)'}</span>
                                </button>
                              </div>

                              {/* Campaign Task Card */}
                              <div className="p-4 rounded-xl bg-[#f8faf8] dark:bg-[#111814] border border-[#dce5dc] dark:border-[#26332a] space-y-2.5">
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                                    <CheckSquare className="w-3 h-3" />
                                    <span>Recommended Campaign Task</span>
                                  </span>
                                  <span className="text-[9px] px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 font-bold">
                                    {currentComp.howToBeatThem?.recommendedTask?.priority || 'HIGH'} PRIORITY
                                  </span>
                                </div>
                                <div className="text-xs font-bold text-[#111814] dark:text-white">
                                  {currentComp.howToBeatThem?.recommendedTask?.title}
                                </div>
                                <div className="text-[11px] text-[#55635a] dark:text-[#8fa094] line-clamp-2">
                                  {currentComp.howToBeatThem?.recommendedTask?.description}
                                </div>
                                <button
                                  onClick={() => handleCreateTaskFromAi(currentComp, compKey)}
                                  disabled={actionLoading || isTaskCreated}
                                  className="w-full mt-2 py-2 px-3 bg-[#111814] dark:bg-white text-white dark:text-[#111814] hover:opacity-90 disabled:opacity-50 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5"
                                >
                                  {isTaskCreated ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                                  <span>{isTaskCreated ? 'Task Added to Campaign Backlog' : 'Add to Campaign Backlog (1-Click)'}</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Tab Content 2: What They Use */}
                        {aiSubTab === 'whatTheyUse' && (
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <div className="p-4 rounded-xl bg-[#f8faf8] dark:bg-[#111814] border border-[#dce5dc] dark:border-[#26332a] space-y-2">
                              <div className="text-xs font-bold text-[#111814] dark:text-white flex items-center gap-1.5">
                                <Cpu className="w-3.5 h-3.5 text-orange-500" />
                                <span>Tech & Features Used</span>
                              </div>
                              <ul className="space-y-1.5 text-xs text-[#55635a] dark:text-[#8fa094]">
                                {(currentComp.whatTheyUse?.techAndFeatures || []).map((item: string, i: number) => (
                                  <li key={i} className="flex items-start gap-1.5">
                                    <span className="text-orange-500 font-bold">&bull;</span>
                                    <span>{item}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            <div className="p-4 rounded-xl bg-[#f8faf8] dark:bg-[#111814] border border-[#dce5dc] dark:border-[#26332a] space-y-2">
                              <div className="text-xs font-bold text-[#111814] dark:text-white flex items-center gap-1.5">
                                <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                                <span>Marketing & SEO Strategy</span>
                              </div>
                              <ul className="space-y-1.5 text-xs text-[#55635a] dark:text-[#8fa094]">
                                {(currentComp.whatTheyUse?.marketingAndSeo || []).map((item: string, i: number) => (
                                  <li key={i} className="flex items-start gap-1.5">
                                    <span className="text-emerald-500 font-bold">&bull;</span>
                                    <span>{item}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            <div className="p-4 rounded-xl bg-[#f8faf8] dark:bg-[#111814] border border-[#dce5dc] dark:border-[#26332a] space-y-2">
                              <div className="text-xs font-bold text-[#111814] dark:text-white flex items-center gap-1.5">
                                <Zap className="w-3.5 h-3.5 text-amber-500" />
                                <span>Conversion Hooks</span>
                              </div>
                              <ul className="space-y-1.5 text-xs text-[#55635a] dark:text-[#8fa094]">
                                {(currentComp.whatTheyUse?.conversionHooks || []).map((item: string, i: number) => (
                                  <li key={i} className="flex items-start gap-1.5">
                                    <span className="text-amber-500 font-bold">&bull;</span>
                                    <span>{item}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        )}

                        {/* Tab Content 3: Gap Points & Vulnerabilities */}
                        {aiSubTab === 'gapPoints' && (
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <div className="p-4 rounded-xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 space-y-2">
                              <div className="text-xs font-bold text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
                                <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                                <span>Competitor Weaknesses</span>
                              </div>
                              <ul className="space-y-1.5 text-xs text-rose-900 dark:text-rose-200">
                                {(currentComp.gapPoints?.vulnerabilities || []).map((item: string, i: number) => (
                                  <li key={i} className="flex items-start gap-1.5">
                                    <span className="text-rose-500 font-bold">&bull;</span>
                                    <span>{item}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            <div className="p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40 space-y-2">
                              <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Untapped Opportunities</span>
                              </div>
                              <ul className="space-y-1.5 text-xs text-emerald-900 dark:text-emerald-200">
                                {(currentComp.gapPoints?.untappedOpportunities || []).map((item: string, i: number) => (
                                  <li key={i} className="flex items-start gap-1.5">
                                    <span className="text-emerald-500 font-bold">&bull;</span>
                                    <span>{item}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            <div className="p-4 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 space-y-2">
                              <div className="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                                <Target className="w-3.5 h-3.5 text-amber-600" />
                                <span>Missing Features / Content</span>
                              </div>
                              <ul className="space-y-1.5 text-xs text-amber-900 dark:text-amber-200">
                                {(currentComp.gapPoints?.missingFeaturesOrContent || []).map((item: string, i: number) => (
                                  <li key={i} className="flex items-start gap-1.5">
                                    <span className="text-amber-500 font-bold">&bull;</span>
                                    <span>{item}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>
              )}
            </div>
          ) : (
            /* Empty State / Call to Action */
            <div className="p-8 sm:p-12 text-center rounded-2xl bg-white dark:bg-[#1a231e] border border-dashed border-[#dce5dc] dark:border-[#26332a] space-y-4">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-orange-500/10 text-orange-600 dark:text-orange-400 mx-auto flex items-center justify-center">
                <Brain className="w-6 h-6 sm:w-7 sm:h-7" />
              </div>
              <div className="max-w-md mx-auto space-y-1.5">
                <h3 className="text-base sm:text-lg font-bold text-[#111814] dark:text-white">
                  Discover Competitors with Autonomous AI
                </h3>
                <p className="text-xs text-[#55635a] dark:text-[#8fa094] leading-relaxed">
                  Enter your target website or pick one from the dropdown above. Our crawler will extract your business profile and proprietary AI will uncover your top market rivals, their vulnerabilities, and how to outrank them.
                </p>
              </div>
              <button
                onClick={handleRunAiDiscovery}
                disabled={aiAnalyzing || !selectedWebsiteId}
                className="px-6 py-2.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-full text-xs font-bold shadow-md shadow-orange-500/20 active:scale-95 transition"
              >
                <span>⚡ Run AI Competitor Intelligence</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 1: OVERVIEW
      ========================================================================= */}
      {activeTab === 'overview' && (
        <div className="space-y-4 sm:space-y-6">
          {/* Metrics Grid (Compact 2x2 on Mobile) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
            <div className="p-3 sm:p-5 rounded-xl sm:rounded-2xl bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] shadow-xs flex flex-col justify-between">
              <div className="text-[10px] sm:text-xs font-bold text-[#55635a] dark:text-[#8fa094] uppercase tracking-wider truncate">Active Competitors</div>
              <div className="text-lg sm:text-2xl font-black text-[#111814] dark:text-white mt-1 sm:mt-2 truncate">
                {activeCompetitorsCount} <span className="text-xs font-semibold text-[#55635a] dark:text-[#8fa094]">/ 5 Limit</span>
              </div>
              <div className="text-[9px] sm:text-[11px] text-orange-600 dark:text-orange-400 font-bold mt-1 flex items-center gap-1 truncate">
                <CheckCircle className="w-3 h-3 shrink-0" />
                <span>Isolated Data</span>
              </div>
            </div>

            <div className="p-3 sm:p-5 rounded-xl sm:rounded-2xl bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] shadow-xs flex flex-col justify-between">
              <div className="text-[10px] sm:text-xs font-bold text-[#55635a] dark:text-[#8fa094] uppercase tracking-wider truncate">High-Value Gaps</div>
              <div className="text-lg sm:text-2xl font-black text-emerald-700 dark:text-emerald-400 mt-1 sm:mt-2 truncate">
                {opportunities.filter((o) => o.priority === 'HIGH').length}
              </div>
              <div className="text-[9px] sm:text-[11px] text-[#55635a] dark:text-[#8fa094] mt-1 font-medium truncate">Score ≥ 0.70 Priority</div>
            </div>

            <div className="p-3 sm:p-5 rounded-xl sm:rounded-2xl bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] shadow-xs flex flex-col justify-between">
              <div className="text-[10px] sm:text-xs font-bold text-[#55635a] dark:text-[#8fa094] uppercase tracking-wider truncate">Active Rival</div>
              <div className="text-xs sm:text-base font-bold text-[#111814] dark:text-white truncate mt-1 sm:mt-2">
                {currentCompetitor ? currentCompetitor.domain : 'None'}
              </div>
              <div className="text-[9px] sm:text-[11px] text-[#55635a] dark:text-[#8fa094] mt-1 truncate">
                {currentCompetitor?.lastAnalyzedAt
                  ? `Analyzed ${new Date(currentCompetitor.lastAnalyzedAt).toLocaleDateString()}`
                  : 'Pending analysis'}
              </div>
            </div>

            <div className="p-3 sm:p-5 rounded-xl sm:rounded-2xl bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] shadow-xs flex flex-col justify-between">
              <div className="text-[10px] sm:text-xs font-bold text-[#55635a] dark:text-[#8fa094] uppercase tracking-wider truncate">Opp Pipeline</div>
              <div className="text-lg sm:text-2xl font-black text-orange-600 dark:text-orange-400 mt-1 sm:mt-2 truncate">
                {opportunities.filter((o) => o.status === 'CONVERTED_TO_RECOMMENDATION').length}
              </div>
              <div className="text-[9px] sm:text-[11px] text-[#55635a] dark:text-[#8fa094] mt-1 truncate">Converted Actions</div>
            </div>
          </div>

          {/* Quick Guide / Status */}
          <div className="p-4 sm:p-6 rounded-xl sm:rounded-2xl bg-white border border-[#dce5dc] shadow-xs">
            <h3 className="text-sm sm:text-base font-bold text-[#111814] mb-1.5 flex items-center gap-2">
              <Info className="w-4 h-4 text-orange-500" />
              Strategic Competitive SEO Methodology
            </h3>
            <p className="text-xs sm:text-sm text-[#55635a] leading-relaxed">
              GrowthPilot evaluates competitors across three deterministic pillars: <strong>Keyword Gap</strong> (identifying commercial queries where rivals outrank you), <strong>Content Gap</strong> (comparing structural on-page depth and schema markup), and <strong>Backlink Gap</strong> (discovering authoritative domains that link to rivals but not your site). Opportunities are scored using an immutable mathematical formula ($0.00–1.00$) before Google Gemini synthesizes actionable step-by-step hypotheses.
            </p>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: KEYWORD GAP
      ========================================================================= */}
      {activeTab === 'keywords' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            {/* Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar w-full sm:w-auto -mx-1 sm:mx-0 px-1 sm:px-0 py-0.5">
              {['ALL', 'MISSING_KEYWORD', 'RANKING_OPPORTUNITY', 'COMPETITOR_ADVANTAGE', 'SHARED_KEYWORD', 'USER_ADVANTAGE'].map(
                (cat) => (
                  <button
                    key={cat}
                    onClick={() => setKeywordCategory(cat)}
                    className={`px-3.5 py-1 rounded-full text-xs font-bold transition shrink-0 ${
                      keywordCategory === cat
                        ? 'bg-orange-500 text-white shadow-xs'
                        : 'bg-[#edf2ee] text-[#55635a] hover:text-[#111814] border border-[#dce5dc]'
                    }`}
                  >
                    {cat.replace(/_/g, ' ')}
                  </button>
                )
              )}
            </div>

            {/* Search Input */}
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-[#55635a] absolute left-3.5 top-2.5" />
              <input
                type="text"
                placeholder="Search keywords..."
                value={keywordSearch}
                onChange={(e) => setKeywordSearch(e.target.value)}
                className="w-full bg-white border border-[#dce5dc] rounded-full pl-9 pr-3 py-1.5 text-xs text-[#111814] placeholder-[#8a988f] focus:outline-none focus:ring-2 focus:ring-orange-500 shadow-xs"
              />
            </div>
          </div>

          {/* Keywords Table */}
          <div className="rounded-xl sm:rounded-2xl border border-[#dce5dc] overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0 bg-white shadow-xs">
            <table className="w-full text-left text-xs text-[#111814] min-w-[700px]">
              <thead className="bg-[#edf2ee] text-[#55635a] uppercase font-bold text-[11px] border-b border-[#dce5dc]">
                <tr>
                  <th className="px-4 py-3">Keyword</th>
                  <th className="px-4 py-3">Intent</th>
                  <th className="px-4 py-3 text-right">Volume</th>
                  <th className="px-4 py-3 text-right">KD</th>
                  <th className="px-4 py-3 text-center">Your Rank</th>
                  <th className="px-4 py-3 text-center">Rival Rank</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3 text-center">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dce5dc] font-mono">
                {keywords.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-[#55635a] font-sans">
                      No keyword gap data found. Run a Competitive Analysis to discover disparities.
                    </td>
                  </tr>
                ) : (
                  keywords.map((kw) => (
                    <tr key={kw.id} className="hover:bg-slate-50 transition">
                      <td className="px-4 py-3 font-sans font-medium text-[#111814]">{kw.keyword}</td>
                      <td className="px-4 py-3 font-sans">
                        <span className="px-2 py-0.5 rounded-full text-[10px] bg-[#edf2ee] border border-[#dce5dc] text-[#55635a]">
                          {kw.searchIntent || 'N/A'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-[#111814]">
                        {kw.searchVolume !== null ? kw.searchVolume.toLocaleString() : '—'}
                      </td>
                      <td className="px-4 py-3 text-right text-[#111814]">
                        {kw.keywordDifficulty !== null ? `${kw.keywordDifficulty}%` : '—'}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {kw.userRank !== null ? (
                          <span className="font-bold text-[#111814]">#{kw.userRank}</span>
                        ) : (
                          <span className="text-[#55635a]">Unranked</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {kw.competitorRank !== null ? (
                          <span className="font-bold text-brand-600">#{kw.competitorRank}</span>
                        ) : (
                          <span className="text-[#55635a]">Unranked</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-sans">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            kw.gapCategory === 'MISSING_KEYWORD'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : kw.gapCategory === 'RANKING_OPPORTUNITY'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : kw.gapCategory === 'COMPETITOR_ADVANTAGE'
                              ? 'bg-orange-50 text-orange-700 border border-orange-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {kw.gapCategory.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center font-sans text-[10px] text-[#55635a]">
                        {kw.dataSource}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: CONTENT GAP
      ========================================================================= */}
      {activeTab === 'content' && (
        <div className="space-y-4">
          <div className="rounded-xl sm:rounded-2xl border border-[#dce5dc] overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0 bg-white shadow-sm">
            <table className="w-full text-left text-xs text-[#111814] min-w-[640px]">
              <thead className="bg-[#edf2ee] text-[#55635a] uppercase font-semibold border-b border-[#dce5dc]">
                <tr>
                  <th className="px-4 py-3">Keyword & Target URL</th>
                  <th className="px-4 py-3 text-center">Word Count Diff</th>
                  <th className="px-4 py-3 text-center">H1 / H2 Delta</th>
                  <th className="px-4 py-3">Schema Markup</th>
                  <th className="px-4 py-3 text-center">Crawl Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dce5dc]">
                {contentAudits.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-[#55635a]">
                      No on-page content audits recorded. Run analysis to trigger secure page crawler.
                    </td>
                  </tr>
                ) : (
                  contentAudits.map((ca) => (
                    <tr key={ca.id} className="hover:bg-slate-50 transition">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#111814]">{ca.keyword || 'Page Benchmark'}</div>
                        <div className="text-[11px] text-brand-600 truncate max-w-sm mt-0.5">
                          {ca.competitorUrl}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center font-mono">
                        <div>Rival: {ca.competitorWordCount ?? 'N/A'} words</div>
                        <div className="text-[11px] text-[#55635a]">
                          You: {ca.userWordCount ?? 'N/A'} words
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center font-mono">
                        <div>
                          H1: {ca.competitorH1Count} (Rival) vs {ca.userH1Count ?? 0} (You)
                        </div>
                        <div className="text-[11px] text-[#55635a]">
                          H2: {ca.competitorH2Count} (Rival) vs {ca.userH2Count ?? 0} (You)
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {ca.competitorSchemaTypes.length > 0 ? (
                            ca.competitorSchemaTypes.map((st, i) => (
                              <span key={i} className="px-1.5 py-0.5 rounded-full bg-[#edf2ee] border border-[#dce5dc] text-[10px] text-[#55635a]">
                                {st}
                              </span>
                            ))
                          ) : (
                            <span className="text-[#55635a] text-xs">No Schema</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            ca.crawlStatus === 'SUCCESS'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {ca.crawlStatus}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 4: BACKLINK GAP
      ========================================================================= */}
      {activeTab === 'backlinks' && (
        <div className="space-y-4">
          <div className="rounded-xl sm:rounded-2xl border border-[#dce5dc] overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0 bg-white shadow-sm">
            <table className="w-full text-left text-xs text-[#111814] min-w-[600px]">
              <thead className="bg-[#edf2ee] text-[#55635a] uppercase font-semibold border-b border-[#dce5dc]">
                <tr>
                  <th className="px-4 py-3">Referring Domain</th>
                  <th className="px-4 py-3 text-center">Domain Authority</th>
                  <th className="px-4 py-3 text-center">Rival Links</th>
                  <th className="px-4 py-3 text-center">Your Links</th>
                  <th className="px-4 py-3 text-center">Provenance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dce5dc]">
                {backlinkGaps.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-[#55635a]">
                      No backlink intersect records found. Run analysis to inspect rival link acquisition.
                    </td>
                  </tr>
                ) : (
                  backlinkGaps.map((bg) => (
                    <tr key={bg.id} className="hover:bg-slate-50 transition">
                      <td className="px-4 py-3 font-semibold text-[#111814] flex items-center gap-2">
                        <Link2 className="w-3.5 h-3.5 text-brand-500" />
                        {bg.referringDomain}
                      </td>
                      <td className="px-4 py-3 text-center font-mono">
                        <span className="px-2 py-0.5 rounded-full bg-orange-50 text-brand-600 border border-orange-200 text-xs font-bold">
                          {bg.domainAuthority ?? 'N/A'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center font-mono text-[#111814]">
                        {bg.competitorLinksCount}
                      </td>
                      <td className="px-4 py-3 text-center font-mono text-rose-600">
                        {bg.userLinksCount} (Gap)
                      </td>
                      <td className="px-4 py-3 text-center text-[10px] text-[#55635a]">
                        {bg.dataSource}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 5: OPPORTUNITIES
      ========================================================================= */}
      {activeTab === 'opportunities' && (
        <div className="space-y-4">
          {opportunities.length === 0 ? (
            <div className="p-12 text-center text-[#55635a] rounded-2xl bg-[#edf2ee] border border-[#dce5dc]">
              <Sparkles className="w-8 h-8 text-brand-500 mx-auto mb-2 opacity-50" />
              <p>No competitive opportunities generated yet.</p>
              <p className="text-xs text-[#55635a] mt-1">
                Run a Full Analysis on any tracked competitor to compute high-value gaps.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
              {opportunities.map((opp) => (
                <div
                  key={opp.id}
                  className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-[#edf2ee] border border-[#dce5dc] hover:border-brand-500/40 transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-orange-50 text-brand-700 border border-orange-200">
                        {opp.type.replace(/_/g, ' ')}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-[#55635a]">Score:</span>
                        <span className="text-xs font-bold text-emerald-600 font-mono">
                          {Number(opp.opportunityScore).toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <h4 className="text-sm font-bold text-[#111814] mb-1.5">{opp.title}</h4>
                    <p className="text-xs text-[#55635a] mb-3 leading-relaxed">{opp.description}</p>

                    <div className="p-3 rounded-xl bg-white border border-[#dce5dc] mb-3">
                      <div className="text-[11px] font-semibold text-brand-600 uppercase mb-1">
                        Recommended Action Plan:
                      </div>
                      <p className="text-xs text-[#111814] whitespace-pre-line leading-relaxed">
                        {opp.suggestedAction}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[#dce5dc]">
                    <span className="text-[11px] text-[#55635a]">
                      Rival: {opp.competitorDomain?.domain || 'Competitor'}
                    </span>

                    {opp.status === 'CONVERTED_TO_RECOMMENDATION' ? (
                      <span className="text-xs text-brand-600 flex items-center gap-1 font-semibold">
                        <CheckCircle className="w-3.5 h-3.5" />
                        In Phase 6.2 Feed
                      </span>
                    ) : (
                      <button
                        onClick={() => handleConvertOpportunity(opp.id)}
                        disabled={actionLoading}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-medium transition"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Convert to Rec
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 6: COMPETITOR MANAGER
      ========================================================================= */}
      {activeTab === 'competitors' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {competitors.map((c) => (
              <div key={c.id} className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-[#edf2ee] border border-[#dce5dc] flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-base font-bold text-[#111814]">{c.name}</h3>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        c.status === 'ACTIVE'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {c.status}
                    </span>
                  </div>

                  <div className="text-xs text-brand-600 font-mono mb-4 flex items-center gap-1">
                    <ExternalLink className="w-3 h-3" />
                    {c.domain}
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs text-[#55635a] py-3 border-t border-b border-[#dce5dc] mb-4">
                    <div>
                      Keywords: <span className="font-bold text-[#111814]">{c._count?.keywords || 0}</span>
                    </div>
                    <div>
                      Backlinks: <span className="font-bold text-[#111814]">{c._count?.backlinkGaps || 0}</span>
                    </div>
                    <div>
                      Audits: <span className="font-bold text-[#111814]">{c._count?.contentAudits || 0}</span>
                    </div>
                    <div>
                      Opps: <span className="font-bold text-[#111814]">{c._count?.opportunities || 0}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    onClick={() => handleToggleArchive(c)}
                    className="text-xs text-[#55635a] hover:text-[#111814] flex items-center gap-1 transition"
                  >
                    {c.status === 'ACTIVE' ? (
                      <>
                        <Archive className="w-3.5 h-3.5" /> Archive
                      </>
                    ) : (
                      <>
                        <RotateCcw className="w-3.5 h-3.5" /> Reactivate
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => handleDelete(c)}
                    className="text-xs text-rose-600 hover:text-rose-700 flex items-center gap-1 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: ADD COMPETITOR
      ========================================================================= */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-[#dce5dc] rounded-xl sm:rounded-2xl w-full max-w-md p-4 sm:p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-[#111814] mb-1">Add Competitor Domain</h3>
            <p className="text-xs text-[#55635a] mb-4">
              Enter rival domain and display label. Limit: 5 active competitors per website.
            </p>

            <form onSubmit={handleAddCompetitor} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#111814] mb-1">Display Name</label>
                <input
                  type="text"
                  placeholder="e.g. Acme Rival Cloud"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  required
                  className="w-full bg-[#edf2ee] border border-[#dce5dc] rounded-xl px-3 py-2 text-sm text-[#111814] focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111814] mb-1">Competitor Domain</label>
                <input
                  type="text"
                  placeholder="e.g. competitor.com"
                  value={newDomain}
                  onChange={(e) => setNewDomain(e.target.value)}
                  required
                  className="w-full bg-[#edf2ee] border border-[#dce5dc] rounded-xl px-3 py-2 text-sm text-[#111814] focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
                <span className="text-[11px] text-[#55635a] mt-1 block">
                  Self-domain tracking is blocked. Protocols (https://) will be stripped automatically.
                </span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-sm text-[#55635a] hover:text-[#111814] transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-sm font-semibold transition"
                >
                  {actionLoading ? 'Saving...' : 'Register Competitor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompetitorPage;
