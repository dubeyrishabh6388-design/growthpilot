const BASE_URL = '/api/v1';

export interface Reel {
  mode?: string;
  id: string;
  authorId: string;
  revision: number;
  status: 'PROCESSING' | 'CREATING' | 'WAITING' | 'CONFIRMING' | 'RENDERING' | 'READY' | 'QUEUED' | 'SIMULATED' | 'CANCELLED' | 'FAILED' | 'PUBLISHING' | 'NEEDS_REVIEW' | 'PUBLISHED';
  kind: 'VIDEO' | 'PHOTO';
  caption: string;
  scheduledAt: string;
  dryRun: boolean;
  error?: string;
  permalink?: string;
}

class ApiClient {
  private token: string | null = null;
  private refreshPromise: Promise<string | null> | null = null;
  private onAuthFailure: (() => void) | null = null;

  constructor() {
    try {
      this.token = localStorage.getItem('gp_token');
    } catch (e) {
      this.token = null;
    }
  }

  setAuthFailureCallback(cb: () => void) {
    this.onAuthFailure = cb;
  }

  /**
   * Sets the access token in memory and persists to localStorage for reload durability.
   */
  setToken(token: string | null) {
    this.token = token;
    try {
      if (token) {
        localStorage.setItem('gp_token', token);
      } else {
        localStorage.removeItem('gp_token');
        localStorage.removeItem('gp_user');
      }
    } catch (e) {
      // Storage access protected or restricted
    }
  }

  getToken(): string | null {
    if (!this.token) {
      try {
        this.token = localStorage.getItem('gp_token');
      } catch (e) {}
    }
    return this.token;
  }

  // Deprecated shim for backwards compatibility
  setTokens(token: string | null, _refreshToken?: string | null, _persistent: boolean = true) {
    this.setToken(token);
  }

  getRefreshToken(): string | null {
    // Refresh tokens are stored exclusively in HttpOnly cookies and not accessible to JS
    return null;
  }

  private handleAuthFailure() {
    this.setToken(null);
    try {
      localStorage.removeItem('gp_token');
      localStorage.removeItem('gp_user');
    } catch (e) {}
    if (this.onAuthFailure) {
      this.onAuthFailure();
    }
  }

  /**
   * Refreshes the access token using HttpOnly cookie via POST /api/v1/auth/refresh.
   * Concurrency-safe: multiple simultaneous 401s share the same inflight refresh promise.
   * Access token is saved strictly into in-memory variable (this.token).
   */
  async refreshAccessToken(): Promise<string | null> {
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = (async () => {
      try {
        console.log('[apiClient] dispatching POST /auth/refresh with credentials: include');
        const res = await fetch(`${BASE_URL}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-Auth-Transport': 'cookie',
          },
          body: JSON.stringify({}),
        });

        const json = await res.json();
        if (!res.ok || !json.success || !json.data?.token) {
          console.warn('[apiClient] Refresh rejected, invoking handleAuthFailure()');
          this.handleAuthFailure();
          return null;
        }

        this.setToken(json.data.token);
        return this.token;
      } catch (err) {
        console.error('[apiClient] Refresh exception:', err);
        this.handleAuthFailure();
        return null;
      } finally {
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}, isRetry: boolean = false, format: 'wrapped' | 'raw' | 'blob' = 'wrapped'): Promise<T> {
    const isAuthEndpoint = endpoint === '/auth/login' || endpoint === '/auth/refresh';

    if (!this.token) {
      try {
        this.token = localStorage.getItem('gp_token');
      } catch (e) {}
    }

    // If no token exists and requesting protected endpoint, attempt silent refresh via HttpOnly cookie first
    if (!this.token && !isAuthEndpoint && !isRetry) {
      await this.refreshAccessToken();
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      'X-Auth-Transport': 'cookie',
      ...(options.headers as Record<string, string>),
    };

    if (options.body instanceof FormData) delete headers['Content-Type'];
    if (this.token && !isAuthEndpoint) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const res = await fetch(`${BASE_URL}${endpoint}`, {
      ...options,
      credentials: 'include',
      headers,
    });

    // Handle 401 Unauthorized with automatic refresh and single retry
    if (res.status === 401 && !isRetry && !isAuthEndpoint) {
      const newToken = await this.refreshAccessToken();
      if (newToken) {
        const retryHeaders = {
          ...headers,
          'Authorization': `Bearer ${newToken}`,
        };
        return this.request<T>(endpoint, { ...options, headers: retryHeaders }, true, format);
      } else {
        throw new Error('Authentication session expired. Please sign in again.');
      }
    }

    if (format !== 'wrapped') {
      if (!res.ok) {
        const failure = await res.json().catch(() => ({}));
        throw Object.assign(new Error(failure.error?.message || failure.error || `Request failed (${res.status})`), {status: res.status});
      }
      if (format === 'blob') return await res.blob() as T;
      return res.status === 204 ? undefined as T : res.json();
    }
    const json = await res.json();

    if (!res.ok || !json.success) {
      throw new Error(json.error?.message || 'API request failed');
    }

    return json.data;
  }

  testInstagram() {
    return this.request<{
      account:'connected'|'mismatch'|'invalid'|'denied'|'unavailable';
      permission:'granted'|'missing'|'unknown'|'unchecked';
      limit:'available'|'exhausted'|'readable'|'unknown';
      checkedAt:string;
    }>('/social/reels/instagram', {method:'POST',body:JSON.stringify({test:true})}, false, 'raw');
  }

  lookupInstagram(token:string) {
    return this.request<{accountId:string; username:string}>('/social/reels/instagram',
      {method:'POST', body:JSON.stringify({lookup:true,token})}, false, 'raw');
  }

  reelInstagram(input?: {accountId:string; token:string}) {
    return this.request<{accountId:string|null; dryRun:boolean; available:boolean; lastCheck?:Awaited<ReturnType<ApiClient["testInstagram"]>>|null}>('/social/reels/instagram',
      input ? {method:'POST', body:JSON.stringify(input)} : {}, false, 'raw');
  }

  setReelAutomation(enabled:boolean) {
    return this.request('/social/reels/automation',{method:'POST',body:JSON.stringify({enabled})},false,'raw');
  }

  listReels() {
    return this.request<{automation?:{enabled:boolean;next:string|null}|null;items: Reel[]; dryRun: boolean; canApprove: boolean; canCreate: boolean; ownerId: string | null; userId: string}>('/social/reels', {}, false, 'raw');
  }

  createReel(body: FormData) {
    return this.request<{id:string}>('/social/reels', { method: 'POST', body }, false, 'raw');
  }

  changeReel({id, revision}: Reel, action: 'approve' | 'cancel' | 'reschedule', scheduledAt?: string) {
    return this.request(`/social/reels/${id}/${action}`, {
      method: 'POST', body: JSON.stringify({ revision, scheduledAt }),
    }, false, 'raw');
  }

  reviewClip(code: string, signal: AbortSignal) {
    return this.request<Blob>(`/social/reels/review/${encodeURIComponent(code)}`, {signal}, false, 'blob');
  }

  reelMedia(id: string, signal: AbortSignal) {
    return this.request<Blob>(`/social/reels/${id}/media`, { signal }, false, 'blob');
  }

  // Auth
  async login(email: string, password: string, rememberSession: boolean = true) {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        'X-Auth-Transport': 'cookie',
      },
      body: JSON.stringify({ email, password, rememberSession }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error?.message || 'Authentication failed');
    }

    const { token, user } = json.data;
    this.setToken(token);
    try {
      if (user) {
        localStorage.setItem('gp_user', JSON.stringify(user));
      }
    } catch (e) {}
    return { token, user };
  }

  async getMe() {
    const profile = await this.request<any>('/auth/me');
    try {
      if (profile) {
        localStorage.setItem('gp_user', JSON.stringify(profile));
      }
    } catch (e) {}
    return profile;
  }

  async logout() {
    const currentToken = this.token;
    this.setToken(null);
    try {
      localStorage.removeItem('gp_token');
      localStorage.removeItem('gp_user');
    } catch (e) {}

    try {
      await fetch(`${BASE_URL}/auth/logout`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
          'X-Auth-Transport': 'cookie',
          ...(currentToken ? { 'Authorization': `Bearer ${currentToken}` } : {}),
        },
        body: JSON.stringify({}),
      });
    } catch (e) {
      // Best-effort cleanup
    }
  }

  // Analytics & Dashboards
  async getExecutiveOverview() {
    return this.request<any>('/analytics/overview');
  }

  async getOrganicAnalytics() {
    return this.request<any>('/analytics/organic');
  }

  async getPaidAnalytics() {
    return this.request<any>('/analytics/paid');
  }

  // Websites
  async getWebsites(status?: string) {
    return this.request<any[]>(`/websites${status ? `?status=${status}` : ''}`);
  }

  async createWebsite(url: string, brandId?: string) {
    return this.request<any>('/websites', {
      method: 'POST',
      body: JSON.stringify({ url, brandId }),
    });
  }

  // Crawler & SEO Issues
  async triggerCrawl(websiteId: string, maxDepth: number = 3, pageCap: number = 100) {
    return this.request<any>(`/websites/${websiteId}/crawls`, {
      method: 'POST',
      body: JSON.stringify({ maxDepth, pageCap }),
    });
  }

  async getCrawlRun(crawlId: string) {
    return this.request<any>(`/crawls/${crawlId}`);
  }

  async getCrawlPages(crawlId: string) {
    return this.request<any[]>(`/crawls/${crawlId}/pages`);
  }

  async getJob(queueName: string, jobId: string) {
    return this.request<any>(`/jobs/${queueName}/${jobId}`);
  }

  async getSeoIssues(filters: Record<string, string> = {}) {
    const query = new URLSearchParams(filters).toString();
    return this.request<any[]>(`/seo-issues${query ? `?${query}` : ''}`);
  }

  async updateSeoIssue(id: string, updates: any) {
    return this.request<any>(`/seo-issues/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  }

  async createTaskFromIssue(issueId: string) {
    return this.request<any>(`/seo-issues/${issueId}/create-task`, {
      method: 'POST',
    });
  }

  async getOrgMembers(orgId: string) {
    return this.request<any[]>(`/organizations/${orgId}/members`);
  }

  // Content & Approvals (Phase 4 Upgraded)
  async getContentItems(params?: {
    status?: string;
    type?: string;
    websiteId?: string;
    brandId?: string;
    ownerId?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') query.append(k, String(v));
      });
    }
    const qStr = query.toString();
    return this.request<any[]>(`/content${qStr ? `?${qStr}` : ''}`);
  }

  async getContentItem(id: string) {
    return this.request<any>(`/content/${id}`);
  }

  async createContentItem(payload: any) {
    return this.request<any>('/content', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async updateContentItem(id: string, payload: any) {
    return this.request<any>(`/content/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  async deleteContentItem(id: string) {
    return this.request<any>(`/content/${id}`, {
      method: 'DELETE',
    });
  }

  async submitContentReview(id: string) {
    return this.request<any>(`/content/${id}/submit-review`, {
      method: 'POST',
    });
  }

  async requestContentChanges(id: string, feedback: string) {
    return this.request<any>(`/content/${id}/request-changes`, {
      method: 'POST',
      body: JSON.stringify({ feedback }),
    });
  }

  async approveContent(id: string, feedback?: string) {
    return this.request<any>(`/content/${id}/approve`, {
      method: 'POST',
      body: JSON.stringify({ feedback }),
    });
  }

  async rejectContent(id: string, feedback: string) {
    return this.request<any>(`/content/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ feedback }),
    });
  }

  async publishContent(id: string, publishedUrl?: string) {
    return this.request<any>(`/content/${id}/publish`, {
      method: 'POST',
      body: JSON.stringify({ publishedUrl }),
    });
  }

  async getContentRevisions(id: string) {
    return this.request<any[]>(`/content/${id}/revisions`);
  }

  async getContentComments(id: string) {
    return this.request<any[]>(`/content/${id}/comments`);
  }

  async addContentComment(id: string, content: string, parentId?: string, revisionNumber?: number) {
    return this.request<any>(`/content/${id}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content, parentId, revisionNumber }),
    });
  }

  async resolveContentComment(commentId: string) {
    return this.request<any>(`/content/comments/${commentId}/resolve`, {
      method: 'PATCH',
    });
  }

  async getContentCalendar(startDate?: string, endDate?: string, websiteId?: string) {
    const q = new URLSearchParams();
    if (startDate) q.append('startDate', startDate);
    if (endDate) q.append('endDate', endDate);
    if (websiteId) q.append('websiteId', websiteId);
    return this.request<any[]>(`/content/calendar?${q.toString()}`);
  }

  async rescheduleContent(id: string, scheduledFor: string | null) {
    return this.request<any>(`/content/${id}/reschedule`, {
      method: 'PATCH',
      body: JSON.stringify({ scheduledFor }),
    });
  }

  async getContentDashboard(websiteId?: string) {
    return this.request<any>(`/content/dashboard${websiteId ? `?websiteId=${websiteId}` : ''}`);
  }

  async getContentReviewQueue() {
    return this.request<any[]>('/content/review-queue');
  }

  // Tags & Assignments (Phase 4.1)
  async getContentTags() {
    return this.request<any[]>('/content/tags');
  }

  async createContentTag(payload: { name: string; colorHex?: string }) {
    return this.request<any>('/content/tags', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async deleteContentTag(tagId: string) {
    return this.request<any>(`/content/tags/${tagId}`, {
      method: 'DELETE',
    });
  }

  async attachContentTag(contentItemId: string, tagId: string) {
    return this.request<any>(`/content/${contentItemId}/tags`, {
      method: 'POST',
      body: JSON.stringify({ tagId }),
    });
  }

  async detachContentTag(contentItemId: string, tagId: string) {
    return this.request<any>(`/content/${contentItemId}/tags/${tagId}`, {
      method: 'DELETE',
    });
  }

  async getContentAssignments(contentItemId: string) {
    return this.request<any[]>(`/content/${contentItemId}/assignments`);
  }

  async createContentAssignment(contentItemId: string, payload: { userId: string; role?: string; dueDate?: string }) {
    return this.request<any>(`/content/${contentItemId}/assignments`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async deleteContentAssignment(assignmentId: string) {
    return this.request<any>(`/content/assignments/${assignmentId}`, {
      method: 'DELETE',
    });
  }

  async getMyAssignments() {
    return this.request<any[]>('/content/my-assignments');
  }

  // AI Content Endpoints
  async generateAiBrief(id: string, topic?: string, keyword?: string) {
    return this.request<any>(`/content/${id}/ai/brief`, {
      method: 'POST',
      body: JSON.stringify({ topic, keyword }),
    });
  }

  async generateAiOutline(id: string, title?: string, keyword?: string) {
    return this.request<any>(`/content/${id}/ai/outline`, {
      method: 'POST',
      body: JSON.stringify({ title, keyword }),
    });
  }

  async generateAiTitleSuggestions(id: string, topic?: string, keyword?: string) {
    return this.request<any>(`/content/${id}/ai/title-suggestions`, {
      method: 'POST',
      body: JSON.stringify({ topic, keyword }),
    });
  }

  async generateAiMetaDescription(id: string, title?: string, keyword?: string) {
    return this.request<any>(`/content/${id}/ai/meta-description`, {
      method: 'POST',
      body: JSON.stringify({ title, keyword }),
    });
  }

  async getApprovalsQueue() {
    return this.request<any[]>('/approvals/queue');
  }

  async decideApproval(approvalId: string, decision: 'APPROVED' | 'REJECTED' | 'CHANGES_REQUESTED', comment?: string) {
    return this.request<any>(`/approvals/${approvalId}/decision`, {
      method: 'POST',
      body: JSON.stringify({ decision, comment }),
    });
  }

  // Social Media Phase 5 Suite
  async getSocialPosts(params?: Record<string, any>) {
    const query = params ? `?${new URLSearchParams(params as any).toString()}` : '';
    return this.request<any[]>(`/social-posts${query}`);
  }

  async getSocialAccounts() {
    return this.request<any[]>('/social/accounts');
  }

  async connectSocialOAuth(platform: string, brandId?: string) {
    const query = brandId ? `?brandId=${encodeURIComponent(brandId)}` : '';
    return this.request<{ authUrl: string; state: string }>(`/social/oauth/connect/${platform}${query}`);
  }

  async callbackSocialOAuth(platform: string, code: string, state: string) {
    return this.request<any>(`/social/oauth/callback/${platform}`, {
      method: 'POST',
      body: JSON.stringify({ code, state }),
    });
  }

  async refreshSocialAccount(id: string) {
    return this.request<{ success: boolean; tokenExpiresAt: string }>(`/social/accounts/${id}/refresh`, {
      method: 'POST',
    });
  }

  async disconnectSocialAccount(id: string) {
    return this.request<{ disconnected: boolean }>(`/social/accounts/${id}`, {
      method: 'DELETE',
    });
  }

  async uploadSocialMedia(base64Data: string, filename: string, brandId?: string) {
    return this.request<any>('/social/media/upload', {
      method: 'POST',
      body: JSON.stringify({ base64Data, filename, brandId }),
    });
  }

  async getSocialCalendar(params?: Record<string, any>) {
    const query = params ? `?${new URLSearchParams(params as any).toString()}` : '';
    return this.request<any[]>(`/social/calendar${query}`);
  }

  async rescheduleSocialPost(id: string, scheduledAt: string, expectedVersion?: number) {
    return this.request<any>(`/social/${id}/reschedule`, {
      method: 'PATCH',
      body: JSON.stringify({ scheduledAt, expectedVersion }),
    });
  }

  async getSocialAnalytics(params?: Record<string, any>) {
    const query = params ? `?${new URLSearchParams(params as any).toString()}` : '';
    return this.request<any>(`/social/analytics${query}`);
  }

  async generateSocialAiCopy(topic: string, platform?: string, tone?: string, keywords?: string[]) {
    return this.request<any>('/social/ai/copywriter', {
      method: 'POST',
      body: JSON.stringify({ topic, platform, tone, keywords }),
    });
  }

  async createSocialPost(payload: any) {
    return this.request<any>('/social-posts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async updateSocialPost(id: string, payload: any) {
    return this.request<any>(`/social/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  async publishSocialPost(id: string) {
    return this.request<any>(`/social/${id}/publish`, {
      method: 'POST',
    });
  }

  async submitSocialPostReview(id: string) {
    return this.request<any>(`/social/${id}/submit-review`, {
      method: 'POST',
    });
  }

  async deleteSocialPost(id: string) {
    return this.request<any>(`/social/${id}`, {
      method: 'DELETE',
    });
  }

  // Tasks
  async getTasks(status?: string) {
    return this.request<any[]>(`/tasks${status ? `?status=${status}` : ''}`);
  }

  async updateTaskStatus(id: string, status: string) {
    return this.request<any>(`/tasks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  // AI Assistant & Recommendations
  async generateAi(prompt: string, type: string, topic?: string) {
    return this.request<any>('/ai/generate', {
      method: 'POST',
      body: JSON.stringify({ prompt, type, topic }),
    });
  }

  async getRecommendations(params?: {
    websiteId?: string;
    category?: string;
    status?: string;
    type?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const q = new URLSearchParams();
    if (params?.websiteId) q.append('websiteId', params.websiteId);
    if (params?.category) q.append('category', params.category);
    if (params?.status) q.append('status', params.status);
    if (params?.type) q.append('type', params.type);
    if (params?.search) q.append('search', params.search);
    if (params?.page) q.append('page', params.page.toString());
    if (params?.limit) q.append('limit', params.limit.toString());
    const qs = q.toString() ? `?${q.toString()}` : '';
    return this.request<any[]>(`/ai/recommendations${qs}`);
  }

  async generateRecommendations(websiteId: string, categories?: string[], forceRefresh?: boolean) {
    return this.request<any>(`/websites/${websiteId}/recommendations/generate`, {
      method: 'POST',
      body: JSON.stringify({ categories, forceRefresh }),
    });
  }

  async decideRecommendation(id: string, decision: 'ACCEPTED' | 'DISMISSED', reason?: string) {
    return this.request<any>(`/ai/recommendations/${id}/decision`, {
      method: 'POST',
      body: JSON.stringify({ decision, dismissedReason: reason, reason }),
    });
  }

  async getRecommendationEvidence(id: string) {
    return this.request<any>(`/ai/recommendations/${id}/evidence`);
  }

  // Backlinks
  async getBacklinks(websiteId: string, params?: { status?: string; attribute?: string; search?: string; page?: number; limit?: number }) {
    const q = new URLSearchParams();
    if (params?.status) q.append('status', params.status);
    if (params?.attribute) q.append('attribute', params.attribute);
    if (params?.search) q.append('search', params.search);
    if (params?.page) q.append('page', params.page.toString());
    if (params?.limit) q.append('limit', params.limit.toString());
    const qs = q.toString() ? `?${q.toString()}` : '';
    return this.request<any>(`/websites/${websiteId}/backlinks${qs}`);
  }

  async getBacklinkAnalytics(websiteId: string) {
    return this.request<any>(`/websites/${websiteId}/backlinks/analytics`);
  }

  async importBacklinksCsv(websiteId: string, csvData: string) {
    return this.request<any>('/backlinks/import', {
      method: 'POST',
      body: JSON.stringify({ websiteId, csvData }),
    });
  }

  async verifyBacklinks(websiteId: string, backlinkId?: string) {
    return this.request<any>(`/websites/${websiteId}/backlinks/verify`, {
      method: 'POST',
      body: JSON.stringify({ backlinkId }),
    });
  }

  async deleteBacklink(backlinkId: string) {
    return this.request<any>(`/backlinks/${backlinkId}`, {
      method: 'DELETE',
    });
  }

  // Competitor Intelligence
  async getCompetitors(websiteId: string) {
    return this.request<any[]>(`/websites/${websiteId}/competitors`);
  }

  async addCompetitor(websiteId: string, data: { domain: string; name: string }) {
    return this.request<any>(`/websites/${websiteId}/competitors`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateCompetitor(websiteId: string, competitorId: string, data: { name?: string; status?: 'ACTIVE' | 'ARCHIVED' }) {
    return this.request<any>(`/websites/${websiteId}/competitors/${competitorId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async deleteCompetitor(websiteId: string, competitorId: string) {
    return this.request<any>(`/websites/${websiteId}/competitors/${competitorId}`, {
      method: 'DELETE',
    });
  }

  async analyzeCompetitor(
    websiteId: string,
    competitorId: string,
    analysisType: 'FULL' | 'KEYWORD_GAP' | 'CONTENT_GAP' | 'BACKLINK_GAP' = 'FULL',
    allowSyntheticFixtures?: boolean
  ) {
    return this.request<any>(`/websites/${websiteId}/competitors/${competitorId}/analyze`, {
      method: 'POST',
      body: JSON.stringify({ analysisType, allowSyntheticFixtures }),
    });
  }

  async getCompetitorKeywordGap(
    websiteId: string,
    competitorId: string,
    params?: { gapCategory?: string; search?: string; page?: number; limit?: number }
  ) {
    const q = new URLSearchParams();
    if (params?.gapCategory) q.append('gapCategory', params.gapCategory);
    if (params?.search) q.append('search', params.search);
    if (params?.page) q.append('page', params.page.toString());
    if (params?.limit) q.append('limit', params.limit.toString());
    const qs = q.toString() ? `?${q.toString()}` : '';
    return this.request<any>(`/websites/${websiteId}/competitors/${competitorId}/keyword-gap${qs}`);
  }

  async getCompetitorContentGap(websiteId: string, competitorId: string) {
    return this.request<any[]>(`/websites/${websiteId}/competitors/${competitorId}/content-gap`);
  }

  async getCompetitorBacklinkGap(websiteId: string, competitorId: string) {
    return this.request<any[]>(`/websites/${websiteId}/competitors/${competitorId}/backlink-gap`);
  }

  async getCompetitorOpportunities(websiteId: string, status?: string) {
    const qs = status ? `?status=${encodeURIComponent(status)}` : '';
    return this.request<any[]>(`/websites/${websiteId}/competitors/opportunities${qs}`);
  }

  async convertCompetitorOpportunity(websiteId: string, opportunityId: string) {
    return this.request<any>(`/websites/${websiteId}/competitors/opportunities/${opportunityId}/convert`, {
      method: 'POST',
    });
  }

  async getCompetitorProviderStatus(websiteId: string) {
    return this.request<any>(`/websites/${websiteId}/competitors/provider-status`);
  }

  async runCompetitorAiDiscovery(websiteId: string, targetUrl?: string, nicheHint?: string) {
    return this.request<any>(`/websites/${websiteId}/competitors/ai-deep-intelligence`, {
      method: 'POST',
      body: JSON.stringify({ targetUrl, nicheHint }),
    });
  }

  async getLatestAiDiscovery(websiteId: string) {
    return this.request<{ latestAiDiscovery: any; lastAiDiscoveryAt: string | null }>(
      `/websites/${websiteId}/competitors/latest-ai-discovery`
    );
  }

  async createCampaignTask(data: { title: string; description?: string; priority?: string; labels?: string[] }) {
    return this.request<any>('/tasks', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async createContentDraft(data: { title: string; type?: string; targetKeyword?: string; brief?: string; websiteId?: string }) {
    return this.request<any>('/content', {
      method: 'POST',
      body: JSON.stringify({
        title: data.title,
        slug: data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
        type: data.type || 'BLOG_POST',
        targetKeyword: data.targetKeyword || '',
        brief: data.brief || '',
        websiteId: data.websiteId,
      }),
    });
  }

  // Integrations & Audit
  async getIntegrations() {
    return this.request<any[]>('/integrations');
  }

  async initiateGoogleOAuth(service: 'GSC' | 'GA4' | 'GOOGLE_ADS') {
    return this.request<{ authUrl: string; state: string; service: string }>(
      `/integrations/google/oauth/initiate?service=${service}`
    );
  }

  async callbackGoogleOAuth(service: string, code: string, state: string) {
    return this.request<{ integration: any; service: string }>(
      '/integrations/google/oauth/callback',
      {
        method: 'POST',
        body: JSON.stringify({ service, code, state }),
      }
    );
  }

  async disconnectIntegration(id: string) {
    return this.request<{ id: string; disconnected: boolean; provider: string; remoteRevocationSuccess: boolean }>(
      `/integrations/${id}`,
      {
        method: 'DELETE',
      }
    );
  }

  async syncIntegration(id: string) {
    return this.request<any>(`/integrations/${id}/sync`, {
      method: 'POST',
    });
  }

  async getGscSites() {
    return this.request<{ sites: Array<{ siteUrl: string; permissionLevel: string }> }>(
      '/integrations/google/gsc/sites'
    );
  }

  async bindGscProperty(websiteId: string, siteUrl: string) {
    return this.request<any>('/integrations/google/gsc/bind', {
      method: 'POST',
      body: JSON.stringify({ websiteId, siteUrl }),
    });
  }

  async syncGsc(websiteId: string, isBackfill: boolean = false) {
    return this.request<any>('/integrations/google/gsc/sync', {
      method: 'POST',
      body: JSON.stringify({ websiteId, isBackfill }),
    });
  }

  async getGa4Properties() {
    return this.request<{ properties: Array<{ propertyId: string; displayName: string; accountName?: string; propertyType?: string }> }>(
      '/integrations/google/ga4/properties'
    );
  }

  async bindGa4Property(websiteId: string, propertyId: string, propertyName?: string) {
    return this.request<any>('/integrations/google/ga4/bind', {
      method: 'POST',
      body: JSON.stringify({ websiteId, propertyId, propertyName }),
    });
  }

  async syncGa4(websiteId: string, isBackfill: boolean = false) {
    return this.request<any>('/integrations/google/ga4/sync', {
      method: 'POST',
      body: JSON.stringify({ websiteId, isBackfill }),
    });
  }

  async connectGoogleSandbox(service: 'GSC' | 'GA4') {
    return this.request<{ integration: any; message: string }>('/integrations/google/sandbox-connect', {
      method: 'POST',
      body: JSON.stringify({ service }),
    });
  }

  async getAuditLogs() {
    return this.request<any[]>('/audit-logs');
  }

  async aiChat(message: string, history?: Array<{ role: 'user' | 'assistant'; content: string }>, currentRoute?: string) {
    return this.request<{
      reply: string;
      quickSuggestions: string[];
      model: string;
      actionExecuted?: {
        type: string;
        title: string;
        status: string;
        details?: Record<string, any>;
      };
    }>('/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ message, history, currentRoute }),
    });
  }
}

export const api = new ApiClient();
