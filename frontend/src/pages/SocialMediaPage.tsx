import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ReelStudio } from './ReelStudio';
import { api } from '../services/apiClient';
import {
  Share2,
  Calendar,
  Clock,
  AlertCircle,
  CheckCircle,
  Send,
  Sparkles,
  BarChart3,
  Layers,
  Link2,
  RefreshCw,
  Trash2,
  Upload,
  ExternalLink,
  ChevronRight,
  Info,
} from 'lucide-react';

type TabType = 'studio' | 'dashboard' | 'accounts' | 'composer' | 'calendar' | 'history' | 'analytics';

export const SocialMediaPage: React.FC = () => {
  const [params,setParams] = useSearchParams();
  const tab = params.get('tab');
  const activeTab:TabType = tab && ['studio','accounts','composer','calendar','history','analytics'].includes(tab) ? tab as TabType : 'dashboard';
  function setActiveTab(next:TabType) {
    const query = new URLSearchParams(params);
    if(next==='dashboard') query.delete('tab');
    else query.set('tab',next);
    setParams(query);
  }
  const [posts, setPosts] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [calendarPosts, setCalendarPosts] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Composer Form State
  const [content, setContent] = useState('');
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(['TWITTER', 'LINKEDIN']);
  const [scheduledDate, setScheduledDate] = useState('');
  const [mediaUrls, setMediaUrls] = useState<string[]>([]);
  const [customOverrides, setCustomOverrides] = useState<Record<string, string>>({});
  const [activePreviewPlatform, setActivePreviewPlatform] = useState<string>('TWITTER');

  // AI Copywriter State
  const [aiTopic, setAiTopic] = useState('');
  const [aiTone, setAiTone] = useState('professional');
  const [aiKeywords, setAiKeywords] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  // Load Initial Data
  const loadInitialData = async () => {
    setLoading(true);
    try {
      const [postsData, accountsData, calData, analyticsData] = await Promise.all([
        api.getSocialPosts(),
        api.getSocialAccounts().catch(() => []),
        api.getSocialCalendar().catch(() => []),
        api.getSocialAnalytics().catch(() => null),
      ]);
      setPosts(Array.isArray(postsData) ? postsData : (postsData as any)?.posts || []);
      setAccounts(Array.isArray(accountsData) ? accountsData : []);
      setCalendarPosts(Array.isArray(calData) ? calData : []);
      setAnalytics(analyticsData || null);
    } catch (err: any) {
      console.error('[SocialMediaPage] Error loading data:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();

    const handleAuthMessage = (e: MessageEvent) => {
      if (e.data?.type === 'SOCIAL_AUTH_SUCCESS') {
        loadInitialData();
        setFeedback({
          type: 'success',
          message: `Social account for ${e.data.platform || 'Provider'} connected successfully!`,
        });
      }
    };

    window.addEventListener('message', handleAuthMessage);
    return () => {
      window.removeEventListener('message', handleAuthMessage);
    };
  }, []);

  // Platform Definitions & Limits
  const platformMeta: Record<string, { name: string; color: string; limit: number; desc: string }> = {
    TWITTER: {
      name: 'X (Twitter)',
      color: 'from-sky-500 to-blue-600',
      limit: 280,
      desc: '280 chars, max 4 images or 1 video',
    },
    LINKEDIN: {
      name: 'LinkedIn',
      color: 'from-blue-600 to-cyan-700',
      limit: 3000,
      desc: '3,000 chars, business network formatting',
    },
    META: {
      name: 'Facebook Pages',
      color: 'from-indigo-600 to-blue-500',
      limit: 63206,
      desc: 'Full length rich updates & link previews',
    },
    INSTAGRAM: {
      name: 'Instagram',
      color: 'from-pink-600 to-purple-600',
      limit: 2200,
      desc: 'Requires image/video URL, 2,200 chars',
    },
    YOUTUBE: {
      name: 'YouTube',
      color: 'from-red-600 to-rose-700',
      limit: 5000,
      desc: 'Video asset required, title & description',
    },
  };

  // Toggle Platform Selection
  const togglePlatform = (p: string) => {
    if (selectedPlatforms.includes(p)) {
      if (selectedPlatforms.length > 1) {
        setSelectedPlatforms(selectedPlatforms.filter((item) => item !== p));
      }
    } else {
      setSelectedPlatforms([...selectedPlatforms, p]);
    }
  };

  // Handle Create Post (Draft, Schedule, or Instant Live Publish)
  const handleCreatePost = async (submitForReview = true, publishImmediately = false) => {
    if (!content.trim()) {
      setFeedback({ type: 'error', message: 'Post content cannot be empty.' });
      return;
    }

    // Build targets only for connected accounts of selected platforms
    const targets = selectedPlatforms
      .map((p) => {
        const matchedAccount = accounts.find((a) => a.platform === p);
        if (!matchedAccount) return null;
        return {
          accountId: matchedAccount.id,
          platform: p,
          customContent: customOverrides[p] || undefined,
        };
      })
      .filter((t): t is { accountId: string; platform: string; customContent: string | undefined } => t !== null);

    try {
      const payload: any = {
        content,
        mediaUrls,
        scheduledAt: scheduledDate ? new Date(scheduledDate).toISOString() : new Date(Date.now() + 86400000).toISOString(),
        targets,
        platforms: selectedPlatforms,
      };

      const res = await api.createSocialPost(payload);
      if (publishImmediately && res?.id) {
        await api.publishSocialPost(res.id);
      } else if (submitForReview && res?.id) {
        await api.submitSocialPostReview(res.id).catch(() => {});
      }

      setFeedback({
        type: 'success',
        message: publishImmediately
          ? 'Social post successfully created and published live!'
          : submitForReview
          ? 'Social post created and submitted to Approvals queue.'
          : 'Social post saved as draft.',
      });
      setContent('');
      setScheduledDate('');
      setMediaUrls([]);
      setCustomOverrides({});
      await loadInitialData();
      setActiveTab('history');
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  // Handle Instant Publish for Existing Draft Post
  const handlePublishPost = async (postId: string) => {
    try {
      await api.publishSocialPost(postId);
      setFeedback({
        type: 'success',
        message: 'Social post published live successfully!',
      });
      await loadInitialData();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to publish post.' });
    }
  };

  // Handle Connect OAuth
  const handleConnectOAuth = async (platform: string) => {
    try {
      const res = await api.connectSocialOAuth(platform);
      if (res?.authUrl) {
        // Open provider authorization dialog
        window.open(res.authUrl, '_blank', 'width=600,height=700');
        setFeedback({
          type: 'success',
          message: `OAuth authorization initiated for ${platform}. Complete authorization in the popup window.`,
        });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  // Handle Disconnect Account
  const handleDisconnect = async (accountId: string) => {
    if (!confirm('Are you sure you want to disconnect this social account?')) return;
    try {
      await api.disconnectSocialAccount(accountId);
      setFeedback({ type: 'success', message: 'Account disconnected successfully.' });
      await loadInitialData();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  // Handle Token Refresh
  const handleRefresh = async (accountId: string) => {
    try {
      await api.refreshSocialAccount(accountId);
      setFeedback({ type: 'success', message: 'Account token refreshed successfully.' });
      await loadInitialData();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  // Handle AI Copywriter Generation
  const handleGenerateAi = async () => {
    if (!aiTopic.trim()) return;
    setAiLoading(true);
    try {
      const keywords = aiKeywords
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);
      const res = await api.generateSocialAiCopy(aiTopic, activePreviewPlatform, aiTone, keywords);
      if (res?.caption) {
        setContent(res.caption);
        setFeedback({
          type: 'success',
          message: `AI generated copy applied to composer for ${activePreviewPlatform}!`,
        });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setAiLoading(false);
    }
  };

  // Active platform character limit computation
  const activeLimit = platformMeta[activePreviewPlatform]?.limit || 280;
  const activeText = customOverrides[activePreviewPlatform] || content;
  const charsRemaining = activeLimit - activeText.length;

  return (
    <div className="gp-social p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6 bg-[#f8faf8] dark:bg-[#0c100f] transition-colors duration-200">
      {/* Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-[#dce5dc] dark:border-[#26332a] pb-4 sm:pb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111814] dark:text-[#f2f6f3] flex items-center gap-2.5 sm:gap-3">
            <Share2 className="w-5 h-5 sm:w-6 sm:h-6 text-orange-500 shrink-0" />
            <span>Social Operations & Publishing</span>
          </h1>
          <p className="hidden lg:block text-xs sm:text-sm text-[#55635a] dark:text-[#8fa094] mt-1">
            Enterprise multi-channel social management, AES-256-GCM OAuth vault, OCC composer, calendar and analytics.
          </p>
        </div>

        {/* Navigation Tabs (Mobile Horizontally Scrollable) */}
        <label className="lg:hidden flex items-center gap-3 font-semibold">Section
          <select className="flex-1 min-w-0 px-3 rounded-xl bg-white border border-[#dce5dc]" value={activeTab} onChange={e=>setActiveTab(e.target.value as TabType)}>
            <option value="dashboard">Dashboard</option>
            <option value="studio">Reel Studio</option>
            <option value="accounts">Accounts</option>
            <option value="composer">Composer</option>
            <option value="calendar">Calendar</option>
            <option value="history">History</option>
            <option value="analytics">Analytics</option>
          </select>
        </label>
        <div className="hidden lg:flex items-center gap-1 bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] p-1.5 rounded-full shadow-xs overflow-x-auto no-scrollbar max-w-full">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: Layers },
            { id: 'studio', label: 'Reel Studio', icon: Sparkles },
            { id: 'accounts', label: 'Accounts', icon: Link2 },
            { id: 'composer', label: 'Composer', icon: Send },
            { id: 'calendar', label: 'Calendar', icon: Calendar },
            { id: 'history', label: 'History', icon: Clock },
            { id: 'analytics', label: 'Analytics', icon: BarChart3 },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabType)}
                className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap shrink-0 active:scale-95 ${
                  isActive
                    ? 'bg-orange-500 text-white shadow-xs shadow-orange-500/20'
                    : 'text-[#55635a] dark:text-[#8fa094] hover:text-[#111814] dark:hover:text-white hover:bg-white dark:hover:bg-[#222f27]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Global Alert Notification */}
      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-xs flex items-center justify-between transition-all ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600" />
            )}
            <span className="font-semibold">{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-[#55635a] hover:text-[#111814]">
            ✕
          </button>
        </div>
      )}

      {/* TAB 1: DASHBOARD */}
      {(activeTab === 'studio' || activeTab === 'calendar') && <ReelStudio calendar={activeTab === 'calendar'} />}
      {activeTab === 'dashboard' && (
        <div className="space-y-4 sm:space-y-6">
          {/* Quick Metric Cards (Compact 2-col on Mobile) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
            <div className="bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] rounded-xl sm:rounded-2xl p-3 sm:p-5 shadow-xs flex flex-col justify-between">
              <span className="text-[10px] sm:text-xs text-[#55635a] dark:text-[#8fa094] uppercase font-bold tracking-wider truncate">Connected Accounts</span>
              <div className="text-lg sm:text-2xl font-black text-[#111814] dark:text-white mt-0.5 sm:mt-1">{accounts.length}</div>
              <span className="text-[9px] sm:text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1 mt-1 truncate">
                <CheckCircle className="w-3 h-3 text-emerald-600 shrink-0" /> OAuth Active
              </span>
            </div>
            <div className="bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] rounded-xl sm:rounded-2xl p-3 sm:p-5 shadow-xs flex flex-col justify-between">
              <span className="text-[10px] sm:text-xs text-[#55635a] dark:text-[#8fa094] uppercase font-bold tracking-wider truncate">Scheduled Posts</span>
              <div className="text-lg sm:text-2xl font-black text-[#111814] dark:text-white mt-0.5 sm:mt-1">
                {posts.filter((p) => p.status === 'SCHEDULED').length}
              </div>
              <span className="text-[9px] sm:text-[11px] text-orange-700 dark:text-orange-400 font-semibold flex items-center gap-1 mt-1 truncate">
                <Clock className="w-3 h-3 text-orange-600 shrink-0" /> Delayed Queue
              </span>
            </div>
            <div className="bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] rounded-xl sm:rounded-2xl p-3 sm:p-5 shadow-xs flex flex-col justify-between">
              <span className="text-[10px] sm:text-xs text-[#55635a] dark:text-[#8fa094] uppercase font-bold tracking-wider truncate">Published Posts</span>
              <div className="text-lg sm:text-2xl font-black text-[#111814] dark:text-white mt-0.5 sm:mt-1">
                {posts.filter((p) => p.status === 'PUBLISHED').length}
              </div>
              <span className="text-[9px] sm:text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1 mt-1 truncate">
                <CheckCircle className="w-3 h-3 text-emerald-600 shrink-0" /> Real Dispatches
              </span>
            </div>
            <div className="bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] rounded-xl sm:rounded-2xl p-3 sm:p-5 shadow-xs flex flex-col justify-between">
              <span className="text-[10px] sm:text-xs text-[#55635a] dark:text-[#8fa094] uppercase font-bold tracking-wider truncate">Pending Approvals</span>
              <div className="text-lg sm:text-2xl font-black text-[#111814] dark:text-white mt-0.5 sm:mt-1">
                {posts.filter((p) => p.status === 'PENDING_APPROVAL' || p.status === 'IN_REVIEW').length}
              </div>
              <span className="text-[9px] sm:text-[11px] text-amber-700 dark:text-amber-400 font-semibold flex items-center gap-1 mt-1 truncate">
                <AlertCircle className="w-3 h-3 text-amber-600 shrink-0" /> Review Queue
              </span>
            </div>
          </div>

          {/* Quick Actions & Recent Posts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white border border-[#dce5dc] rounded-2xl p-6 space-y-4 shadow-xs">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#111814]">Recent Social Posts</h2>
                <button
                  onClick={() => setActiveTab('composer')}
                  className="px-4 py-1.5 bg-orange-500 hover:bg-orange-600 text-white rounded-full text-xs font-bold shadow-xs transition-all"
                >
                  + New Post
                </button>
              </div>
              <div className="space-y-3">
                {posts.slice(0, 5).map((post) => (
                  <div
                    key={post.id}
                    className="p-4 bg-[#edf2ee] border border-[#dce5dc] rounded-xl flex items-center justify-between shadow-xs"
                  >
                    <div className="space-y-1 max-w-lg">
                      <p className="text-xs text-[#111814] font-bold line-clamp-1">{post.content}</p>
                      <div className="flex items-center gap-2 text-[11px] text-[#55635a]">
                        <span>v{post.version || 1}</span>
                        <span>•</span>
                        <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                        <span>•</span>
                        <span>{post.targets?.length || 0} Targets</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[11px] px-3 py-0.5 rounded-full font-bold border ${
                          post.status === 'PUBLISHED'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                            : post.status === 'SCHEDULED'
                            ? 'bg-orange-100 text-orange-800 border-orange-200'
                            : 'bg-amber-100 text-amber-800 border-amber-200'
                        }`}
                      >
                        {post.status}
                      </span>
                      {post.status !== 'PUBLISHED' && (
                        <button
                          onClick={() => handlePublishPost(post.id)}
                          className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-[11px] font-bold flex items-center gap-1 shadow-xs transition-all"
                        >
                          <Send className="w-2.5 h-2.5" />
                          <span>Publish Now</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {posts.length === 0 && (
                  <p className="text-xs text-[#55635a] py-4 text-center">No social posts drafted or published yet.</p>
                )}
              </div>
            </div>

            <div className="bg-white border border-[#dce5dc] rounded-2xl p-6 space-y-4 shadow-xs">
              <h2 className="text-sm font-bold text-[#111814]">Quick Network Status</h2>
              <div className="space-y-3">
                {['TWITTER', 'LINKEDIN', 'META', 'YOUTUBE'].map((plat) => {
                  const acc = accounts.find((a) => a.platform === plat);
                  const meta = platformMeta[plat];
                  return (
                    <div
                      key={plat}
                      className="p-3 bg-[#edf2ee] border border-[#dce5dc] rounded-xl flex items-center justify-between"
                    >
                      <div>
                        <div className="text-xs font-bold text-[#111814]">{meta.name}</div>
                        <div className="text-[10px] text-[#55635a]">{acc ? acc.displayName : 'Not Connected'}</div>
                      </div>
                      <span
                        className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold ${
                          acc ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-white text-[#55635a] border border-[#dce5dc]'
                        }`}
                      >
                        {acc ? 'Active' : 'Unlinked'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CONNECTED ACCOUNTS & OAUTH */}
      {activeTab === 'accounts' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#dce5dc] rounded-2xl p-6 shadow-xs">
            <h2 className="text-sm font-bold text-[#111814] mb-1">Connected Social Accounts & OAuth Vault</h2>
            <p className="text-xs text-[#55635a] mb-6">
              All credentials are encrypted with AES-256-GCM using authenticated key envelopes and isolated tenant boundaries.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {['TWITTER', 'LINKEDIN', 'META', 'YOUTUBE'].map((plat) => {
                const acc = accounts.find((a) => a.platform === plat);
                const meta = platformMeta[plat];
                return (
                  <div key={plat} className="p-5 bg-[#edf2ee] border border-[#dce5dc] rounded-2xl space-y-4 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#111814]">{meta.name}</span>
                      <span
                        className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold ${
                          acc ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-white text-[#55635a] border border-[#dce5dc]'
                        }`}
                      >
                        {acc ? 'CONNECTED' : 'DISCONNECTED'}
                      </span>
                    </div>

                    <p className="text-[11px] text-[#55635a] leading-relaxed">{meta.desc}</p>

                    {acc ? (
                      <div className="space-y-3 pt-3 border-t border-[#dce5dc]">
                        <div className="text-xs font-bold text-[#111814]">{acc.displayName}</div>
                        {acc.accountHandle && <div className="text-[11px] text-[#55635a]">{acc.accountHandle}</div>}
                        <div className="flex items-center gap-2 pt-2">
                          <button
                            onClick={() => handleRefresh(acc.id)}
                            className="flex-1 py-1.5 px-3 bg-white hover:bg-slate-50 text-[#111814] text-xs font-semibold rounded-full border border-[#dce5dc] flex items-center justify-center gap-1 shadow-xs"
                          >
                            <RefreshCw className="w-3 h-3 text-orange-500" /> Refresh
                          </button>
                          <button
                            onClick={() => handleDisconnect(acc.id)}
                            className="py-1.5 px-3 bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold rounded-full border border-rose-200 shadow-xs"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleConnectOAuth(plat)}
                        className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-full text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm shadow-orange-500/20"
                      >
                        <Link2 className="w-3.5 h-3.5" /> Connect via OAuth
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: COMPOSER & AI STUDIO */}
      {activeTab === 'composer' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Composer Column */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white border border-[#dce5dc] rounded-2xl p-6 space-y-5 shadow-xs">
              <h2 className="text-sm font-bold text-[#111814]">Omni-Channel Social Composer</h2>

              {/* Network Selector */}
              <div>
                <label className="text-xs font-bold text-[#111814] block mb-2">Publish To Platforms</label>
                <div className="flex flex-wrap gap-2">
                  {Object.keys(platformMeta).map((plat) => {
                    const isSelected = selectedPlatforms.includes(plat);
                    return (
                      <button
                        key={plat}
                        type="button"
                        onClick={() => togglePlatform(plat)}
                        className={`px-4 py-1.5 rounded-full text-xs font-bold border transition-all ${
                          isSelected
                            ? 'bg-orange-500 border-orange-500 text-white shadow-xs shadow-orange-500/20'
                            : 'bg-[#edf2ee] border-[#dce5dc] text-[#55635a] hover:text-[#111814]'
                        }`}
                      >
                        {platformMeta[plat].name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Content Input Area */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#111814]">Shared Post Content</span>
                  <span className={`font-mono text-xs ${charsRemaining < 0 ? 'text-rose-600 font-bold' : 'text-[#55635a]'}`}>
                    {charsRemaining} chars remaining for {platformMeta[activePreviewPlatform]?.name}
                  </span>
                </div>
                <textarea
                  rows={5}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="What's happening? Share insights, milestones, or link articles..."
                  className="w-full bg-[#edf2ee] border border-[#dce5dc] rounded-2xl p-3.5 text-xs text-[#111814] placeholder-[#8a988f] focus:outline-none focus:ring-2 focus:ring-orange-500 transition-all resize-none"
                />
              </div>

              {/* Schedule Date Time */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-[#111814] block mb-1.5">Schedule Publication Time</label>
                  <input
                    type="datetime-local"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="w-full bg-[#edf2ee] border border-[#dce5dc] rounded-xl px-3 py-2 text-xs text-[#111814] focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#111814] block mb-1.5">Media Attachment URL</label>
                  <input
                    type="text"
                    placeholder="https://example.com/asset.jpg"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && e.currentTarget.value) {
                        setMediaUrls([...mediaUrls, e.currentTarget.value]);
                        e.currentTarget.value = '';
                      }
                    }}
                    className="w-full bg-[#edf2ee] border border-[#dce5dc] rounded-xl px-3 py-2 text-xs text-[#111814] placeholder-[#8a988f] focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              {/* Media Preview Chips */}
              {mediaUrls.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {mediaUrls.map((url, i) => (
                    <div
                      key={i}
                      className="px-3 py-1 rounded-full bg-[#edf2ee] border border-[#dce5dc] text-xs text-[#111814] flex items-center gap-2"
                    >
                      <span className="truncate max-w-[200px]">{url}</span>
                      <button
                        onClick={() => setMediaUrls(mediaUrls.filter((_, idx) => idx !== i))}
                        className="text-rose-500 hover:text-rose-700 font-bold"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#dce5dc]">
                <button
                  type="button"
                  onClick={() => handleCreatePost(false, false)}
                  className="px-5 py-2.5 bg-white hover:bg-slate-50 text-[#111814] border border-[#dce5dc] rounded-full text-xs font-bold shadow-xs transition-all"
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  onClick={() => handleCreatePost(true, false)}
                  className="px-5 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-full text-xs font-bold flex items-center gap-2 shadow-sm shadow-orange-500/25 transition-all"
                >
                  <Calendar className="w-3.5 h-3.5" /> Schedule / Review
                </button>
                <button
                  type="button"
                  onClick={() => handleCreatePost(false, true)}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-bold flex items-center gap-2 shadow-sm shadow-emerald-600/25 transition-all"
                >
                  <Send className="w-3.5 h-3.5" /> Publish Live Now
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: AI Copywriter & Live Visual Preview */}
          <div className="space-y-6">
            {/* AI Copywriter Card */}
            <div className="bg-white border border-[#dce5dc] rounded-2xl p-5 space-y-4 shadow-xs">
              <div className="flex items-center gap-2 text-orange-600">
                <Sparkles className="w-4 h-4" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#111814]">AI Social Copywriter</h3>
              </div>
              <div className="space-y-3">
                <input
                  type="text"
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  placeholder="Topic: e.g. SaaS Q3 product release..."
                  className="w-full bg-[#edf2ee] border border-[#dce5dc] rounded-xl px-3.5 py-2 text-xs text-[#111814] placeholder-[#8a988f] focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <input
                  type="text"
                  value={aiKeywords}
                  onChange={(e) => setAiKeywords(e.target.value)}
                  placeholder="Keywords: growth, engineering, automation"
                  className="w-full bg-[#edf2ee] border border-[#dce5dc] rounded-xl px-3.5 py-2 text-xs text-[#111814] placeholder-[#8a988f] focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={handleGenerateAi}
                  className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-full text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm shadow-orange-500/25 transition-all"
                >
                  {aiLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>Generate Platform Draft</span>
                </button>
              </div>
            </div>

            {/* Live Visual Preview Card */}
            <div className="bg-white border border-[#dce5dc] rounded-2xl p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between border-b border-[#dce5dc] pb-3">
                <span className="text-xs font-bold text-[#111814]">Live Visual Preview</span>
                <div className="flex gap-1">
                  {selectedPlatforms.map((p) => (
                    <button
                      key={p}
                      onClick={() => setActivePreviewPlatform(p)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        activePreviewPlatform === p ? 'bg-orange-500 text-white' : 'text-[#55635a] hover:text-[#111814] bg-[#edf2ee]'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              {/* Feed Preview Mockup */}
              <div className="bg-[#edf2ee] border border-[#dce5dc] rounded-2xl p-4 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-orange-500 flex items-center justify-center text-xs font-bold text-white shadow-xs">
                    GP
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#111814]">GrowthPilot Official</div>
                    <div className="text-[10px] text-[#55635a]">@growthpilot • Just now</div>
                  </div>
                </div>

                <p className="text-xs text-[#2d3731] whitespace-pre-wrap leading-relaxed">
                  {activeText || 'Your drafted copy will be formatted and previewed in real time here...'}
                </p>

                {mediaUrls.length > 0 && (
                  <div className="rounded-xl overflow-hidden border border-[#dce5dc] bg-white h-32 flex items-center justify-center text-xs text-[#55635a]">
                    Media Attached ({mediaUrls.length} files)
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CALENDAR */}
      {activeTab === 'calendar' && (
        <div className="bg-white border border-[#dce5dc] rounded-xl sm:rounded-2xl p-4 sm:p-6 space-y-4 sm:space-y-6 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#111814]">Social Editorial Calendar</h2>
            <div className="text-xs text-[#55635a] font-medium">{calendarPosts.length} posts scheduled</div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {calendarPosts.map((item) => (
              <div key={item.id} className="p-4 bg-[#edf2ee] border border-[#dce5dc] rounded-2xl space-y-3 shadow-xs">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-orange-600 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {item.scheduledAt ? new Date(item.scheduledAt).toLocaleString() : 'Unscheduled'}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] bg-white border border-[#dce5dc] text-[#111814] font-bold">
                    {item.status}
                  </span>
                </div>
                <p className="text-xs text-[#111814] line-clamp-2 font-medium">{item.content}</p>
                <div className="text-[11px] text-[#55635a] flex items-center justify-between pt-2 border-t border-[#dce5dc]">
                  <span>Author: {item.author?.name || 'Marketer'}</span>
                  <span className="font-mono text-orange-600 font-bold">v{item.version}</span>
                </div>
              </div>
            ))}
            {calendarPosts.length === 0 && (
              <p className="text-xs text-[#55635a] py-8 text-center col-span-full">No posts scheduled in the calendar.</p>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: PUBLISHING HISTORY */}
      {activeTab === 'history' && (
        <div className="bg-white border border-[#dce5dc] rounded-2xl p-6 space-y-4 shadow-xs">
          <h2 className="text-sm font-bold text-[#111814]">Publishing Pipeline & Target Results</h2>
          <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
            <table className="w-full text-left text-xs min-w-[640px]">
              <thead className="bg-[#edf2ee] text-[#55635a] border-b border-[#dce5dc] uppercase text-[10px] font-bold tracking-wider">
                <tr>
                  <th className="py-3 px-4">Content</th>
                  <th className="py-3 px-4">Version</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Targets & Published IDs</th>
                  <th className="py-3 px-4">Created Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dce5dc] text-[#111814]">
                {posts.map((post) => (
                  <tr key={post.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 px-4 max-w-xs truncate font-bold text-[#111814]">{post.content}</td>
                    <td className="py-3.5 px-4 font-mono text-orange-600 font-bold">v{post.version || 1}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          post.status === 'PUBLISHED'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : post.status === 'SCHEDULED'
                            ? 'bg-orange-100 text-orange-800 border border-orange-200'
                            : 'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {post.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 space-y-1">
                      {post.targets?.map((t: any) => (
                        <div key={t.id} className="flex items-center gap-1.5 text-[11px]">
                          <span className="font-bold text-[#111814]">{t.platform}:</span>
                          {t.publishedUrl ? (
                            <a
                              href={t.publishedUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-orange-600 hover:underline flex items-center gap-1 font-semibold"
                            >
                              <span>{t.providerPostId}</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          ) : (
                            <span className="text-[#55635a]">{t.status}</span>
                          )}
                        </div>
                      ))}
                    </td>
                    <td className="py-3.5 px-4 text-[#55635a]">{new Date(post.createdAt).toLocaleDateString()}</td>
                    <td className="py-3.5 px-4 text-right">
                      {post.status !== 'PUBLISHED' ? (
                        <button
                          onClick={() => handlePublishPost(post.id)}
                          className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-[11px] font-bold inline-flex items-center gap-1 shadow-xs transition-all"
                        >
                          <Send className="w-2.5 h-2.5" />
                          <span>Publish Now</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-emerald-600 font-bold inline-flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" /> Live
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
                {posts.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-[#55635a]">
                      No publishing history records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: ANALYTICS */}
      {activeTab === 'analytics' && (
        <div className="bg-white border border-[#dce5dc] rounded-xl sm:rounded-2xl p-4 sm:p-6 space-y-4 sm:space-y-6 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#111814]">Social Engagement & Performance Analytics</h2>
              <p className="text-xs text-[#55635a] mt-0.5">
                Metrics synced directly from official platform APIs without fabricated data.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-5 bg-[#edf2ee] border border-[#dce5dc] rounded-2xl shadow-xs">
              <span className="text-[10px] uppercase font-bold text-[#55635a] tracking-wider">Total Impressions</span>
              <div className="text-2xl font-extrabold text-[#111814] mt-1">{analytics?.metrics?.impressions ?? 0}</div>
            </div>
            <div className="p-5 bg-[#edf2ee] border border-[#dce5dc] rounded-2xl shadow-xs">
              <span className="text-[10px] uppercase font-bold text-[#55635a] tracking-wider">Total Reach</span>
              <div className="text-2xl font-extrabold text-[#111814] mt-1">{analytics?.metrics?.reach ?? 0}</div>
            </div>
            <div className="p-5 bg-[#edf2ee] border border-[#dce5dc] rounded-2xl shadow-xs">
              <span className="text-[10px] uppercase font-bold text-[#55635a] tracking-wider">Total Engagements</span>
              <div className="text-2xl font-extrabold text-[#111814] mt-1">
                {(analytics?.metrics?.likes ?? 0) + (analytics?.metrics?.comments ?? 0) + (analytics?.metrics?.shares ?? 0)}
              </div>
            </div>
            <div className="p-5 bg-[#edf2ee] border border-[#dce5dc] rounded-2xl shadow-xs">
              <span className="text-[10px] uppercase font-bold text-[#55635a] tracking-wider">Engagement Rate</span>
              <div className="text-2xl font-extrabold text-orange-600 mt-1">
                {analytics?.metrics?.engagementRate ?? 0}%
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
