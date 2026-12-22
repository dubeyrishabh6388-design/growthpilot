import { InstagramSettings } from './InstagramSettings';
import React, { useEffect, useState, useCallback } from 'react';
import { api } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import {
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Trash2,
  Search,
  BarChart3,
  Megaphone,
  Lock,
  Link2,
  X,
  ShieldCheck,
  Building2,
  AlertCircle,
  Shield,
  Key,
  Server,
  Database,
  Check,
  Clock,
  Layers,
  ArrowRight,
  Zap,
  Globe,
  Sliders
} from 'lucide-react';

interface IntegrationRecord {
  id: string;
  provider: string;
  externalAccountId?: string | null;
  displayName?: string | null;
  scopes?: string[];
  status: 'CONNECTED' | 'EXPIRED' | 'ERROR' | 'DISCONNECTED';
  lastSyncedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

type GoogleServiceType = 'GSC' | 'GA4' | 'GOOGLE_ADS';

interface GoogleServiceMeta {
  key: GoogleServiceType;
  title: string;
  category: string;
  description: string;
  scopeDescription: string;
  tags: string[];
  icon: React.ReactNode;
  brandColor: string;
  badgeBg: string;
}

const GOOGLE_SERVICES: GoogleServiceMeta[] = [
  {
    key: 'GSC',
    title: 'Google Search Console',
    category: 'SEO & Organic Search',
    description: 'Track organic search performance, queries, CTR, crawl health, and SERP indexation coverage.',
    scopeDescription: 'webmasters.readonly',
    tags: ['Clicks & Impr', 'SERP Position', 'Index Coverage'],
    icon: <Search className="w-5 h-5 text-blue-500" />,
    brandColor: 'border-blue-500/30 text-blue-600 dark:text-blue-400',
    badgeBg: 'bg-blue-500/10',
  },
  {
    key: 'GA4',
    title: 'Google Analytics 4',
    category: 'Digital Analytics & Attribution',
    description: 'Analyze multi-touch conversion funnels, attributed revenue, user engagement, and bounce metrics.',
    scopeDescription: 'analytics.readonly',
    tags: ['Conversion Funnels', 'Channel ROAS', 'User Journeys'],
    icon: <BarChart3 className="w-5 h-5 text-amber-500" />,
    brandColor: 'border-amber-500/30 text-amber-600 dark:text-amber-400',
    badgeBg: 'bg-amber-500/10',
  },
  {
    key: 'GOOGLE_ADS',
    title: 'Google Ads',
    category: 'Paid Search & Campaigns',
    description: 'Synchronize live campaign pacing, daily budget burn rate, ad group hierarchies, and blended ROAS.',
    scopeDescription: 'adwords (read-only audit)',
    tags: ['Live Pacing', 'CPC Efficiency', 'Target ROAS'],
    icon: <Megaphone className="w-5 h-5 text-emerald-500" />,
    brandColor: 'border-emerald-500/30 text-emerald-600 dark:text-emerald-400',
    badgeBg: 'bg-emerald-500/10',
  },
];

export const SettingsPage: React.FC = () => {
  const { user } = useAuth();
  const [instagramConnected,setInstagramConnected] = useState(false);
  const [integrations, setIntegrations] = useState<IntegrationRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [connectingService, setConnectingService] = useState<GoogleServiceType | null>(null);
  const [disconnectModalItem, setDisconnectModalItem] = useState<IntegrationRecord | null>(null);
  const [isDisconnecting, setIsDisconnecting] = useState<boolean>(false);
  const [isBackfilling, setIsBackfilling] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [activeSection, setActiveSection] = useState<'integrations' | 'vault' | 'schedules'>('integrations');

  const isAdmin = user?.role === 'ORG_ADMIN' || user?.role === 'SUPER_ADMIN';

  const loadIntegrations = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await api.getIntegrations();
      setIntegrations(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error('Failed to load integrations:', err);
      setErrorMessage(err.message || 'Failed to retrieve provider integrations.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadIntegrations();
  }, [loadIntegrations]);

  // Listen for OAuth completion messages posted from popup window
  useEffect(() => {
    const handleOAuthMessage = (event: MessageEvent) => {
      if (!event.data || typeof event.data !== 'object') return;

      if (event.data.type === 'GOOGLE_OAUTH_SUCCESS') {
        const serviceName = event.data.service || 'Google Service';
        setSuccessMessage(`Successfully connected ${serviceName}! Credentials encrypted and verified in vault.`);
        setConnectingService(null);
        loadIntegrations();
      } else if (event.data.type === 'GOOGLE_OAUTH_ERROR') {
        setErrorMessage(`Google OAuth connection failed: ${event.data.error || 'Authorization refused'}`);
        setConnectingService(null);
      }
    };

    window.addEventListener('message', handleOAuthMessage);
    return () => window.removeEventListener('message', handleOAuthMessage);
  }, [loadIntegrations]);

  const handleConnectGoogle = async (service: GoogleServiceType) => {
    if (!isAdmin) {
      setErrorMessage('Only Organization Administrators have permission to connect new integrations.');
      return;
    }

    setErrorMessage('');
    setConnectingService(service);

    try {
      const res = await api.initiateGoogleOAuth(service);
      if (!res || !res.authUrl) {
        throw new Error('Server did not return a valid Google authorization URL.');
      }

      const width = 600;
      const height = 720;
      const left = window.screen.width / 2 - width / 2;
      const top = window.screen.height / 2 - height / 2;

      const popup = window.open(
        res.authUrl,
        'google_oauth_popup',
        `toolbar=no, location=no, directories=no, status=no, menubar=no, scrollbars=yes, resizable=yes, copyhistory=no, width=${width}, height=${height}, top=${top}, left=${left}`
      );

      if (!popup) {
        setErrorMessage('Browser popup blocker prevented opening the authorization window. Please enable popups for this site.');
        setConnectingService(null);
      } else {
        const checkClosed = setInterval(() => {
          if (popup.closed) {
            clearInterval(checkClosed);
            setConnectingService(null);
            loadIntegrations();
          }
        }, 1000);
      }
    } catch (err: any) {
      console.error('OAuth initiation error:', err);
      const isConfigMissing = err.message && (err.message.includes('GOOGLE_OAUTH_NOT_CONFIGURED') || err.message.includes('CONFIG_REQUIRED'));
      if (isConfigMissing) {
        setErrorMessage(`Google Cloud OAuth is not configured on your server or your Google account is blocked by organization 2SV policy. You can use 'Instant Connect (Sandbox / Demo Mode)' on the card below to test without Google Cloud keys!`);
      } else {
        setErrorMessage(err.message || `Failed to initiate OAuth flow for ${service}.`);
      }
      setConnectingService(null);
    }
  };

  const handleConnectSandbox = async (service: GoogleServiceType) => {
    if (!isAdmin) {
      setErrorMessage('Only Organization Administrators have permission to connect integrations.');
      return;
    }
    if (service !== 'GSC' && service !== 'GA4') return;
    setConnectingService(service);
    setErrorMessage('');
    try {
      const res = await api.connectGoogleSandbox(service);
      setSuccessMessage(res.message || `Successfully connected ${service} in Sandbox Demonstration mode!`);
      await loadIntegrations();
    } catch (err: any) {
      setErrorMessage(err.message || `Failed to connect ${service} sandbox.`);
    } finally {
      setConnectingService(null);
    }
  };

  const handleSync = async (id: string, name: string) => {
    setSyncingId(id);
    setErrorMessage('');
    try {
      await api.syncIntegration(id);
      setSuccessMessage(`Sync queued successfully for ${name}.`);
      await loadIntegrations();
    } catch (err: any) {
      setErrorMessage(err.message || `Failed to sync metrics for ${name}.`);
    } finally {
      setSyncingId(null);
    }
  };

  const handleGscBackfill = async () => {
    setIsBackfilling(true);
    setErrorMessage('');
    try {
      const websites = await api.getWebsites();
      if (websites && websites.length > 0) {
        await api.syncGsc(websites[0].id, true);
        setSuccessMessage('90-day historical Search Console backfill job enqueued to BullMQ sync-queue.');
        await loadIntegrations();
      } else {
        setErrorMessage('No portfolio websites registered in workspace to backfill.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to dispatch 90-day backfill.');
    } finally {
      setIsBackfilling(false);
    }
  };

  const handleGa4Backfill = async () => {
    setIsBackfilling(true);
    setErrorMessage('');
    try {
      const websites = await api.getWebsites();
      if (websites && websites.length > 0) {
        await api.syncGa4(websites[0].id, true);
        setSuccessMessage('90-day historical Google Analytics 4 backfill job enqueued to BullMQ sync-queue.');
        await loadIntegrations();
      } else {
        setErrorMessage('No portfolio websites registered in workspace to backfill.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to dispatch GA4 90-day backfill.');
    } finally {
      setIsBackfilling(false);
    }
  };

  const confirmDisconnect = async () => {
    if (!disconnectModalItem) return;
    setIsDisconnecting(true);
    setErrorMessage('');

    try {
      await api.disconnectIntegration(disconnectModalItem.id);
      setSuccessMessage(`Successfully disconnected ${disconnectModalItem.displayName || disconnectModalItem.provider}. Encrypted credentials purged.`);
      setDisconnectModalItem(null);
      await loadIntegrations();
    } catch (err: any) {
      console.error('Disconnect error:', err);
      setErrorMessage(err.message || 'Failed to disconnect integration adapter.');
    } finally {
      setIsDisconnecting(false);
    }
  };

  const getIntegrationByProvider = (provider: string): IntegrationRecord | undefined => {
    return integrations.find((i) => i.provider === provider && i.status !== 'DISCONNECTED');
  };

  const otherIntegrations = integrations.filter(
    (i) => !['GSC', 'GA4', 'GOOGLE_ADS'].includes(i.provider)
  );

  const connectedCount = integrations.filter((i) => i.status === 'CONNECTED').length;
  const expiredCount = integrations.filter((i) => i.status === 'EXPIRED').length;

  return (
    <div className="gp-settings p-3.5 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 bg-[#f8faf8] dark:bg-[#0c100f] text-[#111814] dark:text-[#f2f6f3] transition-colors duration-200">
      {/* 1. Page Header with Refresh Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 sm:pb-6 border-b border-[#dce5dc] dark:border-[#26332a]">
        <div className="flex items-center gap-2.5">
          <div className="p-2 sm:p-2.5 rounded-xl bg-orange-500/10 text-orange-600 border border-orange-500/20 shrink-0">
            <Sliders className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111814] dark:text-[#f2f6f3] leading-tight">
              Settings & Integrations
            </h1>
            <p className="hidden lg:block text-xs sm:text-sm text-[#55635a] dark:text-[#8fa094] mt-1">
              Encrypted API credential vaults, OAuth connectors, and automated sync schedules.
            </p>
          </div>
        </div>

        <button
          onClick={() => loadIntegrations()}
          disabled={isLoading}
          className="self-start sm:self-auto flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs font-semibold rounded-full bg-white dark:bg-[#1a231e] hover:bg-slate-50 dark:hover:bg-[#222f27] text-[#111814] dark:text-white border border-[#dce5dc] dark:border-[#26332a] shadow-xs transition-all active:scale-95 shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-orange-500 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh Vault</span>
        </button>
      </div>

      {isAdmin && <InstagramSettings onConnected={setInstagramConnected} />}

      {/* 2. Executive Workspace Card & Security Strip */}
      <div className="bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] rounded-xl sm:rounded-2xl p-3.5 sm:p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-orange-500 text-white font-bold flex items-center justify-center text-sm shadow-md shadow-orange-500/25 shrink-0">
              {user?.name ? user.name.slice(0, 2).toUpperCase() : 'GP'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-[#111814] dark:text-white text-sm">
                  {user?.name || 'GrowthPilot Admin'}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20">
                  {user?.role || 'ORG_ADMIN'}
                </span>
              </div>
              <p className="text-[11px] text-[#55635a] dark:text-[#8fa094] mt-0.5 flex items-center gap-1">
                <span>{user?.email || 'admin@growthpilot.ai'}</span>
                <span>•</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-0.5">
                  <ShieldCheck className="w-3 h-3" /> Vault Protected
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[10px] sm:text-[11px] bg-white dark:bg-[#151d19] border border-[#dce5dc] dark:border-[#26332a] rounded-full px-3 py-1.5 text-[#55635a] dark:text-[#8fa094] self-start sm:self-auto shadow-xs">
            <Key className="w-3 h-3 text-orange-500" />
            <span>AES-256 GCM Encryption Active</span>
          </div>
        </div>

        {/* 2x2 Telemetry Grid on Mobile */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 mt-3.5 pt-3 border-t border-[#dce5dc] dark:border-[#26332a]">
          <div className="bg-white dark:bg-[#151d19] p-2.5 sm:p-3 rounded-xl border border-[#dce5dc] dark:border-[#26332a] shadow-xs">
            <span className="text-[10px] text-[#55635a] dark:text-[#8fa094] font-bold block uppercase tracking-wider">
              Connected APIs
            </span>
            <div className="text-base sm:text-xl font-black text-emerald-700 dark:text-emerald-400 mt-0.5">
              {connectedCount + Number(instagramConnected)} <span className="text-[10px] text-[#55635a] dark:text-[#8fa094] font-normal">Active</span>
            </div>
          </div>

          <div className="bg-white dark:bg-[#151d19] p-2.5 sm:p-3 rounded-xl border border-[#dce5dc] dark:border-[#26332a] shadow-xs">
            <span className="text-[10px] text-[#55635a] dark:text-[#8fa094] font-bold block uppercase tracking-wider">
              Sync Queue
            </span>
            <div className="text-base sm:text-xl font-black text-orange-600 dark:text-orange-400 mt-0.5">
              BullMQ <span className="text-[10px] text-[#55635a] dark:text-[#8fa094] font-normal">Live</span>
            </div>
          </div>

          <div className="bg-white dark:bg-[#151d19] p-2.5 sm:p-3 rounded-xl border border-[#dce5dc] dark:border-[#26332a] shadow-xs">
            <span className="text-[10px] text-[#55635a] dark:text-[#8fa094] font-bold block uppercase tracking-wider">
              SSRF Firewall
            </span>
            <div className="text-base sm:text-xl font-black text-[#111814] dark:text-white mt-0.5">
              Strict <span className="text-[10px] text-emerald-600 font-bold">100%</span>
            </div>
          </div>

          <div className="bg-white dark:bg-[#151d19] p-2.5 sm:p-3 rounded-xl border border-[#dce5dc] dark:border-[#26332a] shadow-xs">
            <span className="text-[10px] text-[#55635a] dark:text-[#8fa094] font-bold block uppercase tracking-wider">
              Other connector tokens
            </span>
            <div className="text-base sm:text-xl font-black text-[#111814] dark:text-white mt-0.5">
              {expiredCount > 0 ? (
                <span className="text-rose-600 text-sm font-bold">{expiredCount} Expired</span>
              ) : (
                <span className="text-emerald-600 dark:text-emerald-400 text-sm font-bold">{connectedCount?'No expiry reported':'None active'}</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* RBAC Notice (if not admin) */}
      {!isAdmin && (
        <div className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-2.5">
          <Lock className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            <strong>View-Only Permission:</strong> Only Organization Administrators can connect, synchronize, or revoke external API connections.
          </span>
        </div>
      )}

      {/* Alerts */}
      {successMessage && (
        <div className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-xs text-emerald-800 dark:text-emerald-300 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-semibold">{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage('')} className="text-[#55635a] hover:text-[#111814] font-bold ml-2">
            ✕
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-xs text-rose-800 dark:text-rose-300 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="font-semibold">{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage('')} className="text-[#55635a] hover:text-[#111814] font-bold ml-2">
            ✕
          </button>
        </div>
      )}

      {/* 3. Section Segmented Tabs (Clean Swipeable Mobile Bar) */}
      <div className="gp-settings-tabs flex items-center gap-1.5 p-1 bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] rounded-full text-xs font-semibold overflow-x-auto no-scrollbar shadow-xs">
        <button
          onClick={() => setActiveSection('integrations')}
          className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full transition-all whitespace-nowrap shrink-0 active:scale-95 ${
            activeSection === 'integrations'
              ? 'bg-orange-500 text-white font-bold shadow-xs'
              : 'text-[#55635a] dark:text-[#8fa094] hover:text-[#111814] dark:hover:text-white'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>API Connectors ({GOOGLE_SERVICES.length + otherIntegrations.length})</span>
        </button>
        <button
          onClick={() => setActiveSection('vault')}
          className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full transition-all whitespace-nowrap shrink-0 active:scale-95 ${
            activeSection === 'vault'
              ? 'bg-orange-500 text-white font-bold shadow-xs'
              : 'text-[#55635a] dark:text-[#8fa094] hover:text-[#111814] dark:hover:text-white'
          }`}
        >
          <Shield className="w-3.5 h-3.5" />
          <span>Security & Vault Policy</span>
        </button>
        <button
          onClick={() => setActiveSection('schedules')}
          className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full transition-all whitespace-nowrap shrink-0 active:scale-95 ${
            activeSection === 'schedules'
              ? 'bg-orange-500 text-white font-bold shadow-xs'
              : 'text-[#55635a] dark:text-[#8fa094] hover:text-[#111814] dark:hover:text-white'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Sync Schedules</span>
        </button>
      </div>

      {/* =========================================================================
          SECTION 1: API CONNECTORS
      ========================================================================= */}
      {activeSection === 'integrations' && (
        <div className="space-y-4 sm:space-y-6">
          {/* Google Marketing Cloud Subtitle */}
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#111814] dark:text-white flex items-center gap-2">
              <span>Google Marketing Cloud</span>
              <span className="text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-orange-50 text-orange-600 dark:bg-orange-950/40 dark:text-orange-400 border border-orange-200 dark:border-orange-800/60">
                Official OAuth 2.0
              </span>
            </h2>
            <p className="text-[11px] sm:text-xs text-[#55635a] dark:text-[#8fa094] mt-0.5">
              Direct telemetry connectors for organic traffic, user analytics, and ad spend pacing.
            </p>
          </div>

          {/* Service Cards Grid (Fluid 1-col on phone, 3-col on desktop) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 sm:gap-6">
            {GOOGLE_SERVICES.map((serviceMeta) => {
              const connectedItem = getIntegrationByProvider(serviceMeta.key);
              const isConnected = !!connectedItem && connectedItem.status === 'CONNECTED';
              const isExpired = !!connectedItem && connectedItem.status === 'EXPIRED';
              const isConnecting = connectingService === serviceMeta.key;
              const isSyncing = connectedItem && syncingId === connectedItem.id;

              return (
                <div
                  key={serviceMeta.key}
                  className="bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] rounded-xl sm:rounded-2xl p-3.5 sm:p-5 flex flex-col justify-between hover:border-orange-500/40 transition-all shadow-xs gap-3.5"
                >
                  <div className="space-y-3">
                    {/* Header: Icon + Title + Status Pill */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-xl bg-white dark:bg-[#151d19] border border-[#dce5dc] dark:border-[#26332a] shadow-xs shrink-0">
                          {serviceMeta.icon}
                        </div>
                        <div>
                          <h3 className="font-bold text-[#111814] dark:text-white text-xs sm:text-sm">
                            {serviceMeta.title}
                          </h3>
                          <p className="text-[10px] text-[#55635a] dark:text-[#8fa094]">
                            {serviceMeta.category}
                          </p>
                        </div>
                      </div>

                      {/* Status Badge */}
                      {isConnected ? (
                        <span className="px-2.5 py-1 rounded-full text-[9px] sm:text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1 shadow-xs shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
                          CONNECTED
                        </span>
                      ) : isExpired ? (
                        <span className="px-2.5 py-1 rounded-full text-[9px] sm:text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200 flex items-center gap-1 shadow-xs shrink-0">
                          <AlertTriangle className="w-2.5 h-2.5 text-rose-600" />
                          EXPIRED
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full text-[9px] sm:text-[10px] font-bold bg-white dark:bg-[#151d19] text-[#55635a] dark:text-[#8fa094] border border-[#dce5dc] dark:border-[#26332a] shadow-xs shrink-0">
                          READY
                        </span>
                      )}
                    </div>

                    {/* Capability Tags */}
                    <div className="flex flex-wrap items-center gap-1">
                      {serviceMeta.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-md bg-white dark:bg-[#151d19] border border-[#dce5dc] dark:border-[#26332a] text-[9px] font-semibold text-[#55635a] dark:text-[#8fa094]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    {/* Description */}
                    <p className="text-[11px] sm:text-xs text-[#55635a] dark:text-[#8fa094] leading-relaxed">
                      {serviceMeta.description}
                    </p>

                    {/* Connected Account Metadata Box */}
                    {connectedItem && (
                      <div className="bg-white dark:bg-[#151d19] rounded-xl p-2.5 sm:p-3 border border-[#dce5dc] dark:border-[#26332a] space-y-1.5 text-[11px] shadow-xs">
                        <div className="flex justify-between items-center text-[#55635a] dark:text-[#8fa094]">
                          <span>Account:</span>
                          <span className="font-mono text-[#111814] dark:text-white font-bold truncate max-w-[150px]">
                            {connectedItem.externalAccountId || 'Linked'}
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-[#55635a] dark:text-[#8fa094]">
                          <span>Last Synced:</span>
                          <span className="text-[#111814] dark:text-white font-medium">
                            {connectedItem.lastSyncedAt
                              ? new Date(connectedItem.lastSyncedAt).toLocaleString(undefined, {
                                  dateStyle: 'short',
                                  timeStyle: 'short',
                                })
                              : 'Never'}
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-[#55635a] dark:text-[#8fa094]">
                          <span>Scope:</span>
                          <span className="font-mono text-[10px] text-orange-600 dark:text-orange-400">
                            {serviceMeta.scopeDescription}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Card Actions Bar */}
                  <div className="pt-2.5 border-t border-[#dce5dc] dark:border-[#26332a] space-y-2">
                    {isConnected ? (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleSync(connectedItem.id, serviceMeta.title)}
                            disabled={!isAdmin || isSyncing}
                            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-full bg-white dark:bg-[#151d19] hover:bg-slate-50 dark:hover:bg-[#222f27] border border-[#dce5dc] dark:border-[#26332a] disabled:opacity-50 text-[#111814] dark:text-white text-xs font-semibold shadow-xs transition-all active:scale-95"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 text-orange-500 ${isSyncing ? 'animate-spin' : ''}`} />
                            <span>{isSyncing ? 'Syncing...' : 'Sync Now'}</span>
                          </button>

                          <button
                            onClick={() => setDisconnectModalItem(connectedItem)}
                            disabled={!isAdmin}
                            className="px-3.5 py-2 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 disabled:opacity-50 text-xs font-semibold transition-all flex items-center gap-1 shadow-xs active:scale-95 shrink-0"
                            title="Disconnect adapter"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Disconnect</span>
                          </button>
                        </div>

                        {serviceMeta.key === 'GSC' && (
                          <button
                            onClick={handleGscBackfill}
                            disabled={!isAdmin || isBackfilling}
                            className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-orange-50 dark:bg-orange-950/40 hover:bg-orange-100 text-orange-700 dark:text-orange-300 border border-orange-200 dark:border-orange-800/60 text-[11px] font-bold transition-all disabled:opacity-50 shadow-xs active:scale-95"
                          >
                            <RefreshCw className={`w-3 h-3 ${isBackfilling ? 'animate-spin' : ''}`} />
                            <span>{isBackfilling ? 'Backfilling...' : 'Run 90-Day GSC Backfill'}</span>
                          </button>
                        )}

                        {serviceMeta.key === 'GA4' && (
                          <button
                            onClick={handleGa4Backfill}
                            disabled={!isAdmin || isBackfilling}
                            className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 text-[11px] font-bold transition-all disabled:opacity-50 shadow-xs active:scale-95"
                          >
                            <RefreshCw className={`w-3 h-3 ${isBackfilling ? 'animate-spin' : ''}`} />
                            <span>{isBackfilling ? 'Backfilling...' : 'Run 90-Day GA4 Backfill'}</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="w-full space-y-2">
                        <button
                          onClick={() => handleConnectGoogle(serviceMeta.key)}
                          disabled={!isAdmin || isConnecting}
                          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-xs font-bold shadow-sm shadow-orange-500/25 transition-all active:scale-95"
                        >
                          <Link2 className={`w-3.5 h-3.5 ${isConnecting ? 'animate-spin' : ''}`} />
                          <span>{isConnecting ? 'Authorizing in popup...' : `Connect Real ${serviceMeta.title}`}</span>
                          <ExternalLink className="w-3 h-3 ml-auto opacity-80" />
                        </button>

                        {(serviceMeta.key === 'GSC' || serviceMeta.key === 'GA4') && (
                          <button
                            onClick={() => handleConnectSandbox(serviceMeta.key)}
                            disabled={!isAdmin || isConnecting}
                            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-full bg-white dark:bg-[#151d19] hover:bg-slate-50 dark:hover:bg-[#222f27] text-[#111814] dark:text-white border border-[#dce5dc] dark:border-[#26332a] text-[11px] font-semibold transition-all disabled:opacity-50 shadow-xs active:scale-95"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Instant Connect (Sandbox / Demo Mode)</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Other Connected Channels */}
          {otherIntegrations.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs sm:text-sm font-bold text-[#111814] dark:text-white">
                Social & Additional Adapters ({otherIntegrations.length})
              </h3>

              <div className="bg-white dark:bg-[#151d19] border border-[#dce5dc] dark:border-[#26332a] rounded-xl sm:rounded-2xl overflow-hidden shadow-xs divide-y divide-[#dce5dc] dark:divide-[#26332a]">
                {otherIntegrations.map((item) => (
                  <div key={item.id} className="p-3.5 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#111814] dark:text-white text-xs sm:text-sm">
                          {item.displayName || item.provider}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                          {item.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#55635a] dark:text-[#8fa094]">
                        Account ID: <span className="font-mono text-[#111814] dark:text-white">{item.externalAccountId || 'Default'}</span> • Synced:{' '}
                        {item.lastSyncedAt ? new Date(item.lastSyncedAt).toLocaleDateString() : 'Never'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleSync(item.id, item.displayName || item.provider)}
                        disabled={!isAdmin || syncingId === item.id}
                        className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#edf2ee] dark:bg-[#1a231e] hover:bg-[#dfe7df] text-[#111814] dark:text-white text-xs font-semibold shadow-xs"
                      >
                        <RefreshCw className={`w-3 h-3 text-orange-500 ${syncingId === item.id ? 'animate-spin' : ''}`} />
                        <span>Sync</span>
                      </button>
                      <button
                        onClick={() => setDisconnectModalItem(item)}
                        disabled={!isAdmin}
                        className="px-3.5 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold shadow-xs"
                      >
                        Disconnect
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          SECTION 2: SECURITY & VAULT POLICY
      ========================================================================= */}
      {activeSection === 'vault' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#151d19] border border-[#dce5dc] dark:border-[#26332a] rounded-xl sm:rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-orange-500/10 text-orange-600 border border-orange-500/20 shrink-0">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-[#111814] dark:text-white text-sm sm:text-base">
                  GrowthPilot Cryptographic Vault Architecture
                </h3>
                <p className="text-xs text-[#55635a] dark:text-[#8fa094]">
                  Zero plaintext credentials storage enforced across all API endpoints.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="p-3.5 rounded-xl bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] space-y-1 shadow-xs">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#111814] dark:text-white">
                  <Key className="w-3.5 h-3.5 text-orange-500" />
                  <span>AES-256-GCM Encryption</span>
                </div>
                <p className="text-[11px] text-[#55635a] dark:text-[#8fa094] leading-relaxed">
                  Access and refresh tokens are encrypted at rest using unique cryptographic salt and authenticated Galois/Counter Mode.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] space-y-1 shadow-xs">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#111814] dark:text-white">
                  <Server className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Socket-Level SSRF Firewall</span>
                </div>
                <p className="text-[11px] text-[#55635a] dark:text-[#8fa094] leading-relaxed">
                  All outgoing HTTP requests validate destination sockets, blocking loopback (127.0.0.1) and internal cloud metadata origins.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] space-y-1 shadow-xs">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#111814] dark:text-white">
                  <Database className="w-3.5 h-3.5 text-blue-500" />
                  <span>Strict Tenant Isolation</span>
                </div>
                <p className="text-[11px] text-[#55635a] dark:text-[#8fa094] leading-relaxed">
                  Every query is tagged with immutable tenant organization IDs. Cross-tenant leakage is mathematically impossible.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] space-y-1 shadow-xs">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#111814] dark:text-white">
                  <CheckCircle2 className="w-3.5 h-3.5 text-purple-600" />
                  <span>Immutable Audit Trail</span>
                </div>
                <p className="text-[11px] text-[#55635a] dark:text-[#8fa094] leading-relaxed">
                  Every credential creation, refresh, sync, or revocation records an append-only audit log with actor ID and UTC timestamp.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          SECTION 3: SYNC SCHEDULES
      ========================================================================= */}
      {activeSection === 'schedules' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#151d19] border border-[#dce5dc] dark:border-[#26332a] rounded-xl sm:rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-orange-500/10 text-orange-600 border border-orange-500/20 shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-[#111814] dark:text-white text-sm sm:text-base">
                  Automated Background Synchronization Cadence
                </h3>
                <p className="text-xs text-[#55635a] dark:text-[#8fa094]">
                  BullMQ distributed workers maintain freshness without user intervention.
                </p>
              </div>
            </div>

            <div className="space-y-2.5 divide-y divide-[#dce5dc] dark:divide-[#26332a]">
              <div className="pt-2 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-[#111814] dark:text-white">Google Search Console Sync</div>
                  <div className="text-[11px] text-[#55635a] dark:text-[#8fa094]">Daily 02:00 UTC (Queries, Clicks, Impressions, CTR)</div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                  CRON ACTIVE
                </span>
              </div>

              <div className="pt-2 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-[#111814] dark:text-white">Google Analytics 4 Sync</div>
                  <div className="text-[11px] text-[#55635a] dark:text-[#8fa094]">Every 6 Hours (Conversions, Sessions, ROAS)</div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                  CRON ACTIVE
                </span>
              </div>

              <div className="pt-2 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-[#111814] dark:text-white">Google Ads Campaign Pacing</div>
                  <div className="text-[11px] text-[#55635a] dark:text-[#8fa094]">Hourly Pacing Recalculation</div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                  CRON ACTIVE
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Disconnect Confirmation Modal */}
      {disconnectModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white dark:bg-[#151d19] border border-[#dce5dc] dark:border-[#26332a] rounded-xl sm:rounded-2xl max-w-md w-full p-4 sm:p-6 shadow-2xl space-y-4 animate-in fade-in-50 zoom-in-95">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-full bg-rose-50 border border-rose-200 text-rose-600 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#111814] dark:text-white">
                  Disconnect {disconnectModalItem.displayName || disconnectModalItem.provider}?
                </h3>
                <p className="text-[11px] sm:text-xs text-[#55635a] dark:text-[#8fa094] mt-1 leading-relaxed">
                  This will securely revoke access at the external provider and purge all encrypted credentials and refresh tokens from the GrowthPilot vault.
                </p>
                <div className="mt-2.5 p-2.5 rounded-xl bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] text-[10px] sm:text-[11px]">
                  <p className="font-bold text-[#111814] dark:text-white">Data Retention Notice:</p>
                  <p className="text-[#55635a] dark:text-[#8fa094] mt-0.5">
                    Synced performance metrics will remain preserved in your workspace historical records.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setDisconnectModalItem(null)}
                disabled={isDisconnecting}
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-[#55635a] dark:text-[#8fa094] hover:text-[#111814] dark:hover:text-white bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a]"
              >
                Cancel
              </button>
              <button
                onClick={confirmDisconnect}
                disabled={isDisconnecting}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 disabled:opacity-50 shadow-xs"
              >
                {isDisconnecting && <RefreshCw className="w-3 h-3 animate-spin" />}
                <span>{isDisconnecting ? 'Revoking...' : 'Confirm Disconnect'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
