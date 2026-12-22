import React, { useEffect, useState, useMemo } from 'react';
import { api } from '../services/apiClient';
import {
  FileText,
  Plus,
  CheckCircle,
  Clock,
  Send,
  Calendar as CalendarIcon,
  Check,
  X,
  MessageSquare,
  Sparkles,
  Search,
  Filter,
  History,
  AlertCircle,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Eye,
  Edit3,
  Trash2,
  Share2,
  RefreshCw,
  Sliders,
  CheckSquare,
  ArrowRight,
  HelpCircle,
  User,
  Globe,
  Tag,
  Users,
  AlertTriangle,
} from 'lucide-react';

export const ContentOperationsPage: React.FC = () => {
  // State
  const [activeTab, setActiveTab] = useState<'library' | 'editor' | 'calendar' | 'reviews'>('library');
  const [items, setItems] = useState<any[]>([]);
  const [websites, setWebsites] = useState<any[]>([]);
  const [selectedItem, setSelectedItem] = useState<any | null>(null);
  const [dashboardMetrics, setDashboardMetrics] = useState<any | null>(null);
  const [reviewQueue, setReviewQueue] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [websiteFilter, setWebsiteFilter] = useState('');

  // Editor Form State
  const [editorTitle, setEditorTitle] = useState('');
  const [editorSlug, setEditorSlug] = useState('');
  const [editorType, setEditorType] = useState('BLOG_POST');
  const [editorTargetKeyword, setEditorTargetKeyword] = useState('');
  const [editorSecondaryKeywords, setEditorSecondaryKeywords] = useState('');
  const [editorSeoTitle, setEditorSeoTitle] = useState('');
  const [editorMetaDescription, setEditorMetaDescription] = useState('');
  const [editorBody, setEditorBody] = useState('');
  const [editorWebsiteId, setEditorWebsiteId] = useState('');
  const [editorScheduledFor, setEditorScheduledFor] = useState('');
  const [editorChangeSummary, setEditorChangeSummary] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  // Comments, Assignments & Revisions drawers
  const [comments, setComments] = useState<any[]>([]);
  const [revisions, setRevisions] = useState<any[]>([]);
  const [newCommentText, setNewCommentText] = useState('');
  const [replyParentId, setReplyParentId] = useState<string | null>(null);
  const [activeSidePanel, setActiveSidePanel] = useState<'metadata' | 'assignments' | 'history' | 'comments' | 'ai'>('metadata');

  // Concurrency & Collaboration state (Phase 4.1)
  const [conflictWarning, setConflictWarning] = useState(false);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [tags, setTags] = useState<any[]>([]);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('#6366F1');
  const [assignUserId, setAssignUserId] = useState('');
  const [assignRole, setAssignRole] = useState('WRITER');
  const [assignDueDate, setAssignDueDate] = useState('');
  const [orgMembers, setOrgMembers] = useState<any[]>([]);

  // Review & Workflow Actions
  const [reviewerFeedback, setReviewerFeedback] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiResult, setAiResult] = useState<any | null>(null);

  // Calendar state
  const [calendarDate, setCalendarDate] = useState(new Date());

  // Load Data
  const loadStudioData = async () => {
    setLoading(true);
    try {
      const [contentData, metricsData, queueData, websitesData] = await Promise.all([
        api.getContentItems({
          search: searchQuery || undefined,
          status: statusFilter || undefined,
          type: typeFilter || undefined,
          websiteId: websiteFilter || undefined,
        }),
        api.getContentDashboard(),
        api.getContentReviewQueue(),
        api.getWebsites(),
      ]);

      setItems(Array.isArray(contentData) ? contentData : (contentData as any)?.items || []);
      setDashboardMetrics(metricsData || null);
      setReviewQueue(Array.isArray(queueData) ? queueData : (queueData as any)?.queue || []);
      setWebsites(Array.isArray(websitesData) ? websitesData : []);
    } catch (err: any) {
      setFeedbackMsg({ text: err.message || 'Failed to load content data', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudioData();
  }, [searchQuery, statusFilter, typeFilter, websiteFilter]);

  // Open item in Editor
  const openEditor = async (item: any) => {
    setSelectedItem(item);
    setConflictWarning(false);
    setEditorTitle(item.title || '');
    setEditorSlug(item.slug || '');
    setEditorType(item.type || 'BLOG_POST');
    setEditorTargetKeyword(item.targetKeyword || '');
    setEditorSecondaryKeywords(Array.isArray(item.secondaryKeywords) ? item.secondaryKeywords.join(', ') : '');
    setEditorSeoTitle(item.seoTitle || item.title || '');
    setEditorMetaDescription(item.metaDescription || '');
    setEditorBody(item.bodyMarkdown || '');
    setEditorWebsiteId(item.websiteId || '');
    setEditorScheduledFor(item.scheduledFor ? new Date(item.scheduledFor).toISOString().slice(0, 16) : '');
    setEditorChangeSummary('');
    setLastSaved(new Date(item.updatedAt || Date.now()));
    setActiveTab('editor');

    // Load revisions, comments, assignments, and tags
    try {
      const [revs, comms, assigns, allTags] = await Promise.all([
        api.getContentRevisions(item.id),
        api.getContentComments(item.id),
        api.getContentAssignments(item.id).catch(() => []),
        api.getContentTags().catch(() => []),
      ]);
      setRevisions(revs);
      setComments(comms);
      setAssignments(assigns || []);
      setTags(allTags || []);

      if (item.organizationId) {
        api.getOrgMembers(item.organizationId).then(setOrgMembers).catch(() => {});
      }
    } catch (err) {
      console.warn('Failed to load item revisions/comments:', err);
    }
  };

  // Create New Item from Modal
  const handleCreateNew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editorTitle.trim()) return;
    try {
      const created = await api.createContentItem({
        title: editorTitle,
        slug: editorSlug || undefined,
        type: editorType,
        targetKeyword: editorTargetKeyword || undefined,
        secondaryKeywords: editorSecondaryKeywords.split(',').map((k) => k.trim()).filter(Boolean),
        seoTitle: editorSeoTitle || editorTitle,
        metaDescription: editorMetaDescription || undefined,
        bodyMarkdown: editorBody || `# ${editorTitle}\n\nEnter article content here...`,
        websiteId: editorWebsiteId || undefined,
        scheduledFor: editorScheduledFor ? new Date(editorScheduledFor).toISOString() : undefined,
      });

      setShowCreateModal(false);
      setFeedbackMsg({ text: `Content item "${created.title}" created successfully in DRAFT state.`, type: 'success' });
      await loadStudioData();
      openEditor(created);
    } catch (err: any) {
      setFeedbackMsg({ text: err.message, type: 'error' });
    }
  };

  // Save / Update active item with OCC (expectedVersion)
  const handleSaveItem = async () => {
    if (!selectedItem) return;
    setIsSaving(true);
    try {
      const updated = await api.updateContentItem(selectedItem.id, {
        title: editorTitle,
        slug: editorSlug,
        type: editorType,
        targetKeyword: editorTargetKeyword,
        secondaryKeywords: editorSecondaryKeywords.split(',').map((k) => k.trim()).filter(Boolean),
        seoTitle: editorSeoTitle,
        metaDescription: editorMetaDescription,
        bodyMarkdown: editorBody,
        websiteId: editorWebsiteId || null,
        scheduledFor: editorScheduledFor ? new Date(editorScheduledFor).toISOString() : null,
        changeSummary: editorChangeSummary || undefined,
        expectedVersion: selectedItem.version,
      });

      setSelectedItem(updated);
      setConflictWarning(false);
      setLastSaved(new Date());
      setEditorChangeSummary('');
      setFeedbackMsg({ text: `Article saved to PostgreSQL (Version ${updated.version}).`, type: 'success' });

      // Refresh revisions
      const revs = await api.getContentRevisions(selectedItem.id);
      setRevisions(revs);
      await loadStudioData();
    } catch (err: any) {
      if (
        err.message?.includes('CONCURRENT_MODIFICATION') ||
        err.message?.includes('409') ||
        err.code === 'CONCURRENT_MODIFICATION'
      ) {
        setConflictWarning(true);
        setFeedbackMsg({
          text: 'Conflict detected (HTTP 409): Another user or session updated this content. Please reload the latest version to prevent overwriting.',
          type: 'error',
        });
      } else {
        setFeedbackMsg({ text: err.message, type: 'error' });
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleReloadLatest = async () => {
    if (!selectedItem) return;
    try {
      const refreshed = await api.getContentItem(selectedItem.id);
      await openEditor(refreshed);
      setConflictWarning(false);
      setFeedbackMsg({ text: `Reloaded latest Version ${refreshed.version}.`, type: 'info' });
    } catch (err: any) {
      setFeedbackMsg({ text: err.message, type: 'error' });
    }
  };

  const handleAttachTag = async (tagId: string) => {
    if (!selectedItem || !tagId) return;
    try {
      await api.attachContentTag(selectedItem.id, tagId);
      const refreshed = await api.getContentItem(selectedItem.id);
      setSelectedItem(refreshed);
      setFeedbackMsg({ text: 'Tag attached.', type: 'success' });
    } catch (err: any) {
      setFeedbackMsg({ text: err.message, type: 'error' });
    }
  };

  const handleDetachTag = async (tagId: string) => {
    if (!selectedItem || !tagId) return;
    try {
      await api.detachContentTag(selectedItem.id, tagId);
      const refreshed = await api.getContentItem(selectedItem.id);
      setSelectedItem(refreshed);
      setFeedbackMsg({ text: 'Tag removed.', type: 'info' });
    } catch (err: any) {
      setFeedbackMsg({ text: err.message, type: 'error' });
    }
  };

  const handleCreateTag = async () => {
    if (!newTagName.trim()) return;
    try {
      const tag = await api.createContentTag({ name: newTagName.trim(), colorHex: newTagColor });
      setTags((prev) => [...prev, tag]);
      setNewTagName('');
      if (selectedItem) {
        await handleAttachTag(tag.id);
      }
    } catch (err: any) {
      setFeedbackMsg({ text: err.message, type: 'error' });
    }
  };

  const handleCreateAssignment = async () => {
    if (!selectedItem || !assignUserId) return;
    try {
      const assignment = await api.createContentAssignment(selectedItem.id, {
        userId: assignUserId,
        role: assignRole,
        dueDate: assignDueDate ? new Date(assignDueDate).toISOString() : undefined,
      });
      setAssignments((prev) => [assignment, ...prev]);
      setAssignUserId('');
      setAssignDueDate('');
      setFeedbackMsg({ text: 'Collaborator assigned successfully.', type: 'success' });
    } catch (err: any) {
      setFeedbackMsg({ text: err.message, type: 'error' });
    }
  };

  const handleDeleteAssignment = async (assignmentId: string) => {
    try {
      await api.deleteContentAssignment(assignmentId);
      setAssignments((prev) => prev.filter((a) => a.id !== assignmentId));
      setFeedbackMsg({ text: 'Assignment removed.', type: 'info' });
    } catch (err: any) {
      setFeedbackMsg({ text: err.message, type: 'error' });
    }
  };

  // Workflow Action Handlers
  const handleSubmitReview = async () => {
    if (!selectedItem) return;
    try {
      await api.submitContentReview(selectedItem.id);
      setFeedbackMsg({ text: 'Content submitted for editorial review (IN_REVIEW).', type: 'success' });
      const refreshed = await api.getContentItem(selectedItem.id);
      openEditor(refreshed);
      await loadStudioData();
    } catch (err: any) {
      setFeedbackMsg({ text: err.message, type: 'error' });
    }
  };

  const handleRequestChanges = async () => {
    if (!selectedItem) return;
    if (!reviewerFeedback.trim()) {
      alert('Feedback is required when requesting revisions.');
      return;
    }
    try {
      await api.requestContentChanges(selectedItem.id, reviewerFeedback);
      setReviewerFeedback('');
      setFeedbackMsg({ text: 'Revisions requested. Content moved to CHANGES_REQUESTED.', type: 'info' });
      const refreshed = await api.getContentItem(selectedItem.id);
      openEditor(refreshed);
      await loadStudioData();
    } catch (err: any) {
      setFeedbackMsg({ text: err.message, type: 'error' });
    }
  };

  const handleApprove = async () => {
    if (!selectedItem) return;
    try {
      await api.approveContent(selectedItem.id, reviewerFeedback || 'Approved for publication.');
      setReviewerFeedback('');
      setFeedbackMsg({ text: 'Content approved for publication (APPROVED).', type: 'success' });
      const refreshed = await api.getContentItem(selectedItem.id);
      openEditor(refreshed);
      await loadStudioData();
    } catch (err: any) {
      setFeedbackMsg({ text: err.message, type: 'error' });
    }
  };

  const handlePublish = async () => {
    if (!selectedItem) return;
    try {
      const publishedUrl = `https://${selectedItem.website?.domain || 'acmecloud.io'}/blog/${selectedItem.slug || selectedItem.id}`;
      await api.publishContent(selectedItem.id, publishedUrl);
      setFeedbackMsg({ text: `Article officially PUBLISHED at ${publishedUrl}`, type: 'success' });
      const refreshed = await api.getContentItem(selectedItem.id);
      openEditor(refreshed);
      await loadStudioData();
    } catch (err: any) {
      setFeedbackMsg({ text: err.message, type: 'error' });
    }
  };

  // Comments
  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem || !newCommentText.trim()) return;
    try {
      await api.addContentComment(selectedItem.id, newCommentText, replyParentId || undefined, selectedItem.version);
      setNewCommentText('');
      setReplyParentId(null);
      const comms = await api.getContentComments(selectedItem.id);
      setComments(comms);
      setFeedbackMsg({ text: 'Comment added.', type: 'info' });
    } catch (err: any) {
      setFeedbackMsg({ text: err.message, type: 'error' });
    }
  };

  const handleResolveComment = async (commentId: string) => {
    try {
      await api.resolveContentComment(commentId);
      const comms = await api.getContentComments(selectedItem.id);
      setComments(comms);
    } catch (err: any) {
      setFeedbackMsg({ text: err.message, type: 'error' });
    }
  };

  // AI Generation Handlers
  const handleAiAction = async (action: 'brief' | 'outline' | 'title' | 'meta') => {
    if (!selectedItem) return;
    setAiGenerating(true);
    setAiResult(null);
    try {
      let res;
      if (action === 'brief') {
        res = await api.generateAiBrief(selectedItem.id, editorTitle, editorTargetKeyword);
      } else if (action === 'outline') {
        res = await api.generateAiOutline(selectedItem.id, editorTitle, editorTargetKeyword);
      } else if (action === 'title') {
        res = await api.generateAiTitleSuggestions(selectedItem.id, editorTitle, editorTargetKeyword);
      } else if (action === 'meta') {
        res = await api.generateAiMetaDescription(selectedItem.id, editorTitle, editorTargetKeyword);
      }
      setAiResult(res);
    } catch (err: any) {
      setAiResult({ error: err.message });
    } finally {
      setAiGenerating(false);
    }
  };

  // Metrics helper
  const wordCount = useMemo(() => {
    if (!editorBody.trim()) return 0;
    return editorBody.trim().split(/\s+/).filter(Boolean).length;
  }, [editorBody]);

  const readTime = useMemo(() => Math.max(1, Math.ceil(wordCount / 200)), [wordCount]);

  // Status Badge Helper
  const getStatusBadge = (status: string) => {
    const map: Record<string, { bg: string; text: string; border: string }> = {
      DRAFT: { bg: 'bg-[#edf2ee]', text: 'text-[#55635a]', border: 'border-[#dce5dc]' },
      IN_REVIEW: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
      CHANGES_REQUESTED: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
      APPROVED: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
      SCHEDULED: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
      PUBLISHED: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
      REJECTED: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
      ARCHIVED: { bg: 'bg-gray-100', text: 'text-gray-600', border: 'border-gray-200' },
    };
    const s = map[status] || { bg: 'bg-[#edf2ee]', text: 'text-[#55635a]', border: 'border-[#dce5dc]' };
    return (
      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide uppercase border ${s.bg} ${s.text} ${s.border}`}>
        {status.replace('_', ' ')}
      </span>
    );
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 bg-[#f8faf8] dark:bg-[#0c100f] text-[#111814] dark:text-[#f2f6f3] transition-colors duration-200">
      {/* Top Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#dce5dc] dark:border-[#26332a] pb-4 sm:pb-6">
        <div>
          <div className="flex items-center gap-2.5 sm:gap-3">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111814] dark:text-[#f2f6f3] flex items-center gap-2.5">
              <span>Content Studio & Workflow Engine</span>
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-[#55635a] dark:text-[#8fa094] mt-1">
            SEO-optimized content drafting, editorial calendar, anti-self-approval finite state machine, and threaded collaboration.
          </p>
        </div>

        {/* Global Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3">
          <div className="gp-content-tabs flex rounded-full bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] p-1.5 text-xs font-semibold shadow-xs overflow-x-auto no-scrollbar max-w-full">
            <button
              onClick={() => setActiveTab('library')}
              className={`px-3 sm:px-3.5 py-1.5 rounded-full transition-all whitespace-nowrap shrink-0 active:scale-95 ${
                activeTab === 'library' ? 'bg-orange-500 text-white shadow-xs font-bold' : 'text-[#55635a] dark:text-[#8fa094] hover:text-[#111814] dark:hover:text-white'
              }`}
            >
              Library ({items.length})
            </button>
            <button
              onClick={() => {
                if (!selectedItem && items.length > 0) openEditor(items[0]);
                setActiveTab('editor');
              }}
              className={`px-3 sm:px-3.5 py-1.5 rounded-full transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 active:scale-95 ${
                activeTab === 'editor' ? 'bg-orange-500 text-white shadow-xs font-bold' : 'text-[#55635a] dark:text-[#8fa094] hover:text-[#111814] dark:hover:text-white'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Studio Editor</span>
            </button>
            <button
              onClick={() => setActiveTab('calendar')}
              className={`px-3 sm:px-3.5 py-1.5 rounded-full transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 active:scale-95 ${
                activeTab === 'calendar' ? 'bg-orange-500 text-white shadow-xs font-bold' : 'text-[#55635a] dark:text-[#8fa094] hover:text-[#111814] dark:hover:text-white'
              }`}
            >
              <CalendarIcon className="w-3.5 h-3.5" />
              <span>Editorial Calendar</span>
            </button>
            <button
              onClick={() => setActiveTab('reviews')}
              className={`px-3 sm:px-3.5 py-1.5 rounded-full transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 active:scale-95 ${
                activeTab === 'reviews' ? 'bg-orange-500 text-white shadow-xs font-bold' : 'text-[#55635a] dark:text-[#8fa094] hover:text-[#111814] dark:hover:text-white'
              }`}
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span>Review Queue</span>
              {reviewQueue.length > 0 && (
                <span className="w-4 h-4 rounded-full bg-rose-500 text-[10px] font-bold flex items-center justify-center text-white">
                  {reviewQueue.length}
                </span>
              )}
            </button>
          </div>

          <button
            onClick={() => {
              setEditorTitle('');
              setEditorSlug('');
              setEditorTargetKeyword('');
              setEditorSecondaryKeywords('');
              setEditorSeoTitle('');
              setEditorMetaDescription('');
              setEditorBody('');
              setShowCreateModal(true);
            }}
            className="flex items-center justify-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-500/25 transition-all shrink-0 active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>New Content Asset</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedbackMsg && (
        <div
          className={`p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border text-xs flex items-center justify-between transition-all ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300'
              : feedbackMsg.type === 'error'
              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-300'
              : 'bg-orange-50 dark:bg-orange-950/40 border-orange-200 dark:border-orange-800/60 text-orange-800 dark:text-orange-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedbackMsg.type === 'success' ? (
              <CheckCircle className="w-4 h-4 text-emerald-600" />
            ) : feedbackMsg.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-600" />
            ) : (
              <HelpCircle className="w-4 h-4 text-orange-600" />
            )}
            <span className="font-semibold">{feedbackMsg.text}</span>
          </div>
          <button onClick={() => setFeedbackMsg(null)} className="text-[#55635a] dark:text-[#8fa094] hover:text-[#111814] dark:hover:text-white">✕</button>
        </div>
      )}

      {/* KPI Overview Strip (Compact on Mobile) */}
      {dashboardMetrics && (
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2 sm:gap-3">
          <div className="p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] shadow-xs">
            <span className="text-[10px] sm:text-[11px] text-[#55635a] dark:text-[#8fa094] font-bold truncate block">Total Assets</span>
            <p className="text-base sm:text-xl font-black text-[#111814] dark:text-white mt-0.5 sm:mt-1">{dashboardMetrics.total || dashboardMetrics.metrics?.totalCount || 0}</p>
          </div>
          <div className="p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] shadow-xs">
            <span className="text-[10px] sm:text-[11px] text-[#55635a] dark:text-[#8fa094] font-bold truncate block">Drafts</span>
            <p className="text-base sm:text-xl font-black text-[#111814] dark:text-white mt-0.5 sm:mt-1">{dashboardMetrics.byStatus?.DRAFT ?? dashboardMetrics.metrics?.draftCount ?? 0}</p>
          </div>
          <div className="p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] shadow-xs">
            <span className="text-[10px] sm:text-[11px] text-amber-700 dark:text-amber-400 font-bold truncate block">In Review</span>
            <p className="text-base sm:text-xl font-black text-amber-700 dark:text-amber-400 mt-0.5 sm:mt-1">{dashboardMetrics.byStatus?.IN_REVIEW ?? dashboardMetrics.metrics?.inReviewCount ?? 0}</p>
          </div>
          <div className="p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] shadow-xs">
            <span className="text-[10px] sm:text-[11px] text-rose-700 dark:text-rose-400 font-bold truncate block">Changes Req</span>
            <p className="text-base sm:text-xl font-black text-rose-700 dark:text-rose-400 mt-0.5 sm:mt-1">{dashboardMetrics.byStatus?.CHANGES_REQUESTED ?? dashboardMetrics.metrics?.changesRequestedCount ?? 0}</p>
          </div>
          <div className="p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] shadow-xs">
            <span className="text-[10px] sm:text-[11px] text-emerald-700 dark:text-emerald-400 font-bold truncate block">Approved</span>
            <p className="text-base sm:text-xl font-black text-emerald-700 dark:text-emerald-400 mt-0.5 sm:mt-1">{dashboardMetrics.byStatus?.APPROVED ?? dashboardMetrics.metrics?.approvedCount ?? 0}</p>
          </div>
          <div className="p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] shadow-xs">
            <span className="text-[10px] sm:text-[11px] text-purple-700 dark:text-purple-400 font-bold truncate block">Published</span>
            <p className="text-base sm:text-xl font-black text-purple-700 dark:text-purple-400 mt-0.5 sm:mt-1">{dashboardMetrics.byStatus?.PUBLISHED ?? dashboardMetrics.metrics?.publishedCount ?? 0}</p>
          </div>
          <div className="p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] shadow-xs">
            <span className="text-[10px] sm:text-[11px] text-orange-700 dark:text-orange-400 font-bold truncate block">Scheduled</span>
            <p className="text-base sm:text-xl font-black text-orange-700 dark:text-orange-400 mt-0.5 sm:mt-1">{dashboardMetrics.byStatus?.SCHEDULED ?? dashboardMetrics.metrics?.scheduledUpcomingCount ?? 0}</p>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 1: CONTENT LIBRARY */}
      {/* ==================================================================== */}
      {activeTab === 'library' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5 sm:gap-3 p-3 sm:p-4 bg-white border border-[#dce5dc] rounded-xl sm:rounded-2xl shadow-xs">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 flex-1">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#55635a] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by title, keyword, content..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 sm:py-2 bg-[#edf2ee] border border-[#dce5dc] rounded-full text-xs text-[#111814] placeholder-[#8a988f] focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              {/* Scrollable Filters Row on Mobile */}
              <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar py-0.5 max-w-full">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="py-1.5 px-3 bg-[#edf2ee] border border-[#dce5dc] rounded-full text-[11px] sm:text-xs font-semibold text-[#111814] focus:outline-none shrink-0"
                >
                  <option value="">All Statuses</option>
                  <option value="DRAFT">Draft</option>
                  <option value="IN_REVIEW">In Review</option>
                  <option value="CHANGES_REQUESTED">Changes Requested</option>
                  <option value="APPROVED">Approved</option>
                  <option value="SCHEDULED">Scheduled</option>
                  <option value="PUBLISHED">Published</option>
                  <option value="REJECTED">Rejected</option>
                </select>

                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="py-1.5 px-3 bg-[#edf2ee] border border-[#dce5dc] rounded-full text-[11px] sm:text-xs font-semibold text-[#111814] focus:outline-none shrink-0"
                >
                  <option value="">All Formats</option>
                  <option value="BLOG_POST">Blog Post</option>
                  <option value="LANDING_PAGE">Landing Page</option>
                  <option value="CASE_STUDY">Case Study</option>
                  <option value="EMAIL_NEWSLETTER">Newsletter</option>
                  <option value="SOCIAL_SNIPPET">Social Snippet</option>
                </select>

                <select
                  value={websiteFilter}
                  onChange={(e) => setWebsiteFilter(e.target.value)}
                  className="py-1.5 px-3 bg-[#edf2ee] border border-[#dce5dc] rounded-full text-[11px] sm:text-xs font-semibold text-[#111814] focus:outline-none shrink-0"
                >
                  <option value="">All Websites</option>
                  {websites.map((w) => (
                    <option key={w.id} value={w.id}>{w.domain}</option>
                  ))}
                </select>
              </div>
            </div>

            <button
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('');
                setTypeFilter('');
                setWebsiteFilter('');
              }}
              className="text-[11px] sm:text-xs text-[#55635a] hover:text-[#111814] font-semibold flex items-center justify-center gap-1.5 self-end sm:self-auto py-1 shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5 text-orange-500" />
              <span>Reset</span>
            </button>
          </div>

          {/* Table */}
          <div className="bg-white border border-[#dce5dc] rounded-xl sm:rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
              <table className="w-full text-left text-xs min-w-[680px]">
                <thead className="bg-[#edf2ee] text-[#55635a] border-b border-[#dce5dc] uppercase font-bold text-[11px]">
                  <tr>
                    <th className="py-3 px-5">Title & Target Keyword</th>
                    <th className="py-3 px-4">Format</th>
                    <th className="py-3 px-4">Website</th>
                    <th className="py-3 px-4">Author</th>
                    <th className="py-3 px-4">Rev</th>
                    <th className="py-3 px-4">Words</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dce5dc] text-[#111814]">
                  {items.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-[#55635a]">
                        No content assets match your query. Click "New Content Asset" to write one.
                      </td>
                    </tr>
                  ) : (
                    items.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3.5 px-5">
                          <button
                            onClick={() => openEditor(item)}
                            className="font-bold text-[#111814] hover:text-orange-600 text-left line-clamp-1"
                          >
                            {item.title}
                          </button>
                          {item.targetKeyword && (
                            <span className="text-[11px] text-orange-600 font-semibold flex items-center gap-1 mt-0.5">
                              <Sparkles className="w-3 h-3 text-orange-500" />
                              <span>{item.targetKeyword}</span>
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-[#55635a]">{item.type?.replace('_', ' ')}</td>
                        <td className="py-3.5 px-4 text-[#55635a]">{item.website?.domain || '—'}</td>
                        <td className="py-3.5 px-4 text-[#111814] font-medium">{item.ownerName || item.owner?.name || 'Unassigned'}</td>
                        <td className="py-3.5 px-4 text-[#55635a] font-mono">v{item.version}</td>
                        <td className="py-3.5 px-4 text-[#55635a]">{item.wordCount || 0}</td>
                        <td className="py-3.5 px-4">{getStatusBadge(item.status)}</td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => openEditor(item)}
                              className="px-3 py-1 rounded-full bg-[#edf2ee] hover:bg-[#dfe7df] text-[#111814] text-xs font-semibold flex items-center gap-1 transition-all shadow-xs"
                            >
                              <Edit3 className="w-3.5 h-3.5 text-orange-500" />
                              <span>Edit</span>
                            </button>
                            {item.status === 'DRAFT' && (
                              <button
                                onClick={async () => {
                                  await api.submitContentReview(item.id);
                                  await loadStudioData();
                                  setFeedbackMsg({ text: 'Submitted for review.', type: 'success' });
                                }}
                                className="px-3.5 py-1 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold flex items-center gap-1 shadow-xs transition-all"
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span>Submit</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 2: STUDIO EDITOR & WORKFLOW WORKSPACE */}
      {/* ==================================================================== */}
      {activeTab === 'editor' && (
        <div className="space-y-4">
          {!selectedItem ? (
            <div className="p-12 text-center bg-white border border-[#dce5dc] rounded-2xl shadow-xs">
              <FileText className="w-8 h-8 text-[#55635a] mx-auto mb-3" />
              <p className="text-sm text-[#111814] font-bold">No article selected for editing</p>
              <p className="text-xs text-[#55635a] mt-1">Select an existing asset from the Library or create a new one.</p>
              <button
                onClick={() => setActiveTab('library')}
                className="mt-4 px-5 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-full text-xs font-bold shadow-xs transition-all"
              >
                Go to Library
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left / Main Editor Column (8 cols) */}
              <div className="lg:col-span-8 space-y-4">
                {/* Workflow Status Header Bar */}
                <div className="p-4 bg-[#edf2ee] border border-[#dce5dc] rounded-2xl flex flex-wrap items-center justify-between gap-4 shadow-xs">
                  <div className="flex items-center gap-3">
                    {getStatusBadge(selectedItem.status)}
                    <span className="text-xs text-[#55635a] font-mono">v{selectedItem.version}</span>
                    <span className="text-xs text-[#dce5dc]">•</span>
                    <span className="text-xs text-[#55635a] flex items-center gap-1 font-medium">
                      <Clock className="w-3.5 h-3.5 text-[#55635a]" />
                      <span>{wordCount} words (~{readTime} min read)</span>
                    </span>
                    {selectedItem.scheduledFor && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] bg-cyan-100 border border-cyan-300 text-cyan-800 flex items-center gap-1 font-mono font-semibold">
                        <Clock className="w-3 h-3 text-cyan-600" />
                        <span>BullMQ Queue: {new Date(selectedItem.scheduledFor).toLocaleString()}</span>
                      </span>
                    )}
                    {lastSaved && (
                      <span className="text-[11px] text-emerald-700 flex items-center gap-1 font-semibold">
                        <Check className="w-3 h-3" />
                        <span>Saved</span>
                      </span>
                    )}
                  </div>

                  {/* Workflow Action Buttons */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleSaveItem}
                      disabled={isSaving}
                      className="px-4 py-1.5 rounded-full bg-white hover:bg-slate-50 border border-[#dce5dc] text-[#111814] text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs"
                    >
                      <Check className="w-3.5 h-3.5 text-orange-500" />
                      <span>{isSaving ? 'Saving...' : 'Save Draft'}</span>
                    </button>

                    {/* Workflow State Machine Controls */}
                    {selectedItem.status === 'DRAFT' && (
                      <button
                        onClick={handleSubmitReview}
                        className="px-4 py-1.5 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Submit for Review</span>
                      </button>
                    )}

                    {selectedItem.status === 'CHANGES_REQUESTED' && (
                      <button
                        onClick={handleSubmitReview}
                        className="px-4 py-1.5 rounded-full bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Resubmit for Review</span>
                      </button>
                    )}

                    {selectedItem.status === 'IN_REVIEW' && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={handleApprove}
                          className="px-4 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all"
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </button>
                        <button
                          onClick={handleRequestChanges}
                          className="px-4 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs"
                        >
                          <span>Request Changes</span>
                        </button>
                      </div>
                    )}

                    {selectedItem.status === 'APPROVED' && (
                      <button
                        onClick={handlePublish}
                        className="px-4 py-1.5 rounded-full bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Publish Live</span>
                      </button>
                    )}

                    {selectedItem.status === 'PUBLISHED' && selectedItem.publishedUrl && (
                      <a
                        href={selectedItem.publishedUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-1.5 rounded-full bg-purple-100 text-purple-800 border border-purple-300 text-xs font-bold flex items-center gap-1.5 shadow-xs"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>View Live</span>
                      </a>
                    )}
                  </div>
                </div>

                {/* Optimistic Concurrency Control (OCC) Conflict Banner */}
                {conflictWarning && (
                  <div className="p-4 bg-rose-50 border border-rose-300 rounded-2xl flex items-center justify-between gap-4 text-xs">
                    <div className="flex items-center gap-3 text-rose-800">
                      <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                      <div>
                        <p className="font-bold text-rose-900">Concurrent Modification Conflict Detected (HTTP 409)</p>
                        <p className="text-[11px] text-rose-700">
                          Another user or session saved a newer version of this content. Please reload to avoid overwriting recent edits.
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={handleReloadLatest}
                      className="px-4 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-full text-xs font-bold flex items-center gap-1.5 shrink-0 shadow-xs"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Reload Latest Version</span>
                    </button>
                  </div>
                )}

                {/* Title & Slug Inputs */}
                <div className="space-y-3 p-5 bg-white border border-[#dce5dc] rounded-2xl shadow-xs">
                  <div>
                    <label className="block text-[11px] font-bold text-[#111814] uppercase tracking-wider mb-1.5">
                      Article Title
                    </label>
                    <input
                      type="text"
                      value={editorTitle}
                      onChange={(e) => setEditorTitle(e.target.value)}
                      placeholder="e.g. 10 Proven Strategies to Reduce B2B SaaS Churn in 2026"
                      className="w-full px-4 py-2.5 bg-[#edf2ee] border border-[#dce5dc] rounded-xl text-sm text-[#111814] font-bold focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#55635a] mb-1">
                        URL Slug
                      </label>
                      <input
                        type="text"
                        value={editorSlug}
                        onChange={(e) => setEditorSlug(e.target.value)}
                        placeholder="e.g. b2b-saas-churn-reduction-2026"
                        className="w-full px-3.5 py-2 bg-[#edf2ee] border border-[#dce5dc] rounded-xl text-xs font-mono text-[#111814] focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#55635a] mb-1">
                        Target Keyword
                      </label>
                      <input
                        type="text"
                        value={editorTargetKeyword}
                        onChange={(e) => setEditorTargetKeyword(e.target.value)}
                        placeholder="e.g. saas churn reduction"
                        className="w-full px-3.5 py-2 bg-[#edf2ee] border border-[#dce5dc] rounded-xl text-xs font-semibold text-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Markdown Editor Area */}
                <div className="p-5 bg-white border border-[#dce5dc] rounded-2xl space-y-2 shadow-xs">
                  <div className="flex items-center justify-between text-xs text-[#55635a] pb-2 border-b border-[#dce5dc]">
                    <span className="font-bold text-[#111814]">Markdown Content Body</span>
                    <span className="font-mono text-[11px]">{wordCount} Words</span>
                  </div>

                  <textarea
                    rows={18}
                    value={editorBody}
                    onChange={(e) => setEditorBody(e.target.value)}
                    placeholder="# Enter markdown content here..."
                    className="w-full p-4 bg-[#edf2ee] border border-[#dce5dc] rounded-xl text-xs font-mono text-[#111814] leading-relaxed focus:outline-none focus:ring-2 focus:ring-orange-500 resize-y"
                  />

                  <div>
                    <label className="block text-[11px] text-[#55635a] mt-2">
                      Version Change Summary (Notes for Revision Snapshot)
                    </label>
                    <input
                      type="text"
                      value={editorChangeSummary}
                      onChange={(e) => setEditorChangeSummary(e.target.value)}
                      placeholder="e.g. Added section 3 on retention benchmarks"
                      className="w-full px-3 py-1.5 bg-[#edf2ee] border border-[#dce5dc] rounded-xl text-xs text-[#111814] mt-1 focus:outline-none focus:border-brand-500"
                    />
                  </div>
                </div>
              </div>

              {/* Right Side Panel: SEO Metadata, History, Collaboration, AI (4 cols) */}
              <div className="lg:col-span-4 space-y-4">
                {/* Panel Tab Bar */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1 p-1 bg-[#edf2ee] border border-[#dce5dc] rounded-2xl text-xs font-medium">
                  <button
                    onClick={() => setActiveSidePanel('metadata')}
                    className={`py-1.5 rounded-xl text-center transition-all ${
                      activeSidePanel === 'metadata' ? 'bg-brand-500 text-white font-semibold shadow-sm' : 'text-[#55635a] hover:text-[#111814]'
                    }`}
                  >
                    SEO
                  </button>
                  <button
                    onClick={() => setActiveSidePanel('assignments')}
                    className={`py-1.5 rounded-xl text-center transition-all flex items-center justify-center gap-1 ${
                      activeSidePanel === 'assignments' ? 'bg-brand-500 text-white font-semibold shadow-sm' : 'text-[#55635a] hover:text-[#111814]'
                    }`}
                  >
                    <Users className="w-3 h-3" />
                    <span>Team</span>
                    {assignments.length > 0 && (
                      <span className="w-3.5 h-3.5 rounded-full bg-white text-[#111814] text-[10px] flex items-center justify-center font-bold">
                        {assignments.length}
                      </span>
                    )}
                  </button>
                  <button
                    onClick={() => setActiveSidePanel('history')}
                    className={`py-1.5 rounded-xl text-center transition-all ${
                      activeSidePanel === 'history' ? 'bg-brand-500 text-white font-semibold shadow-sm' : 'text-[#55635a] hover:text-[#111814]'
                    }`}
                  >
                    History ({revisions.length})
                  </button>
                  <button
                    onClick={() => setActiveSidePanel('comments')}
                    className={`py-1.5 rounded-xl text-center transition-all flex items-center justify-center gap-1 ${
                      activeSidePanel === 'comments' ? 'bg-brand-500 text-white font-semibold shadow-sm' : 'text-[#55635a] hover:text-[#111814]'
                    }`}
                  >
                    <span>Notes</span>
                    {comments.length > 0 && (
                      <span className="w-3.5 h-3.5 rounded-full bg-white text-[#111814] text-[10px] flex items-center justify-center font-bold">
                        {comments.length}
                      </span>
                    )}
                  </button>
                  <button
                    onClick={() => setActiveSidePanel('ai')}
                    className={`py-1.5 rounded-xl text-center transition-all flex items-center justify-center gap-1 ${
                      activeSidePanel === 'ai' ? 'bg-brand-500 text-white font-semibold shadow-sm' : 'text-[#55635a] hover:text-[#111814]'
                    }`}
                  >
                    <Sparkles className="w-3 h-3 text-brand-500" />
                    <span>AI Tools</span>
                  </button>
                </div>

                {/* Subpanel 1: SEO Metadata */}
                {activeSidePanel === 'metadata' && (
                  <div className="p-5 bg-white border border-[#dce5dc] rounded-2xl space-y-4 text-xs shadow-sm">
                    <h3 className="font-semibold text-[#111814] text-sm">SEO Meta Attributes</h3>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[#55635a] font-medium">SEO Title (Max 60)</label>
                        <span className={`text-[11px] font-mono ${editorSeoTitle.length > 60 ? 'text-rose-600' : 'text-[#55635a]'}`}>
                          {editorSeoTitle.length}/60
                        </span>
                      </div>
                      <input
                        type="text"
                        value={editorSeoTitle}
                        onChange={(e) => setEditorSeoTitle(e.target.value)}
                        className="w-full px-3 py-2 bg-[#edf2ee] border border-[#dce5dc] rounded-xl text-xs text-[#111814] focus:outline-none focus:border-brand-500"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[#55635a] font-medium">Meta Description (Max 160)</label>
                        <span className={`text-[11px] font-mono ${editorMetaDescription.length > 160 ? 'text-rose-600' : 'text-[#55635a]'}`}>
                          {editorMetaDescription.length}/160
                        </span>
                      </div>
                      <textarea
                        rows={3}
                        value={editorMetaDescription}
                        onChange={(e) => setEditorMetaDescription(e.target.value)}
                        className="w-full px-3 py-2 bg-[#edf2ee] border border-[#dce5dc] rounded-xl text-xs text-[#111814] focus:outline-none focus:border-brand-500 resize-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[#55635a] font-medium mb-1">Secondary Keywords (Comma-separated)</label>
                      <input
                        type="text"
                        value={editorSecondaryKeywords}
                        onChange={(e) => setEditorSecondaryKeywords(e.target.value)}
                        placeholder="e.g. churn rate, retention, saas metrics"
                        className="w-full px-3 py-2 bg-[#edf2ee] border border-[#dce5dc] rounded-xl text-xs text-[#111814] focus:outline-none focus:border-brand-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[#55635a] font-medium mb-1">Scheduled Publication Date</label>
                      <input
                        type="datetime-local"
                        value={editorScheduledFor}
                        onChange={(e) => setEditorScheduledFor(e.target.value)}
                        className="w-full px-3 py-2 bg-[#edf2ee] border border-[#dce5dc] rounded-xl text-xs text-[#111814] focus:outline-none focus:border-brand-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[#55635a] font-medium mb-1">Assigned Website</label>
                      <select
                        value={editorWebsiteId}
                        onChange={(e) => setEditorWebsiteId(e.target.value)}
                        className="w-full px-3 py-2 bg-[#edf2ee] border border-[#dce5dc] rounded-xl text-xs text-[#111814] focus:outline-none focus:border-brand-500"
                      >
                        <option value="">No website assigned</option>
                        {websites.map((w) => (
                          <option key={w.id} value={w.id}>{w.domain}</option>
                        ))}
                      </select>
                    </div>

                    {/* Reviewer Action Box if In Review */}
                    {selectedItem.status === 'IN_REVIEW' && (
                      <div className="pt-3 border-t border-[#dce5dc] space-y-2">
                        <label className="block text-amber-700 font-semibold text-xs">
                          Reviewer Decision Feedback
                        </label>
                        <textarea
                          rows={2}
                          value={reviewerFeedback}
                          onChange={(e) => setReviewerFeedback(e.target.value)}
                          placeholder="Provide actionable feedback or verification notes..."
                          className="w-full px-3 py-2 bg-[#edf2ee] border border-[#dce5dc] rounded-xl text-xs text-[#111814] focus:outline-none focus:border-brand-500"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={handleApprove}
                            className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold"
                          >
                            Approve
                          </button>
                          <button
                            onClick={handleRequestChanges}
                            className="flex-1 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold"
                          >
                            Changes Req
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Subpanel: Team Assignments & Content Tags (Phase 4.1) */}
                {activeSidePanel === 'assignments' && (
                  <div className="p-5 bg-white border border-[#dce5dc] rounded-2xl space-y-5 text-xs shadow-sm">
                    {/* Content Tags */}
                    <div>
                      <div className="flex items-center gap-1.5 mb-2">
                        <Tag className="w-3.5 h-3.5 text-brand-500" />
                        <h3 className="font-semibold text-[#111814] text-sm">Content Tags</h3>
                      </div>

                      {/* Active tags */}
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {selectedItem.tags && selectedItem.tags.length > 0 ? (
                          selectedItem.tags.map((t: any) => (
                            <span
                              key={t.id}
                              className="px-2 py-0.5 rounded-full text-[11px] bg-[#edf2ee] border border-[#dce5dc] text-[#55635a] flex items-center gap-1"
                            >
                              <span>{t.name}</span>
                              <button
                                onClick={() => handleDetachTag(t.id)}
                                className="text-[#55635a] hover:text-[#111814]"
                              >
                                ×
                              </button>
                            </span>
                          ))
                        ) : (
                          <span className="text-[#55635a] text-[11px]">No tags assigned yet.</span>
                        )}
                      </div>

                      {/* Attach existing tag */}
                      <div className="flex gap-2 mb-2">
                        <select
                          id="attach-tag-select"
                          className="flex-1 px-2.5 py-1.5 bg-[#edf2ee] border border-[#dce5dc] rounded-xl text-xs text-[#111814] focus:outline-none focus:border-brand-500"
                          defaultValue=""
                          onChange={(e) => {
                            if (e.target.value) {
                              handleAttachTag(e.target.value);
                              e.target.value = '';
                            }
                          }}
                        >
                          <option value="" disabled>
                            Select tag to attach...
                          </option>
                          {tags
                            .filter((t) => !selectedItem.tags?.some((st: any) => st.id === t.id))
                            .map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.name}
                              </option>
                            ))}
                        </select>
                      </div>

                      {/* Create new tag */}
                      <div className="flex gap-1.5 pt-2 border-t border-[#dce5dc]">
                        <input
                          type="text"
                          value={newTagName}
                          onChange={(e) => setNewTagName(e.target.value)}
                          placeholder="New tag name..."
                          className="flex-1 px-2.5 py-1.5 bg-[#edf2ee] border border-[#dce5dc] rounded-xl text-xs text-[#111814] focus:outline-none focus:border-brand-500"
                        />
                        <button
                          onClick={handleCreateTag}
                          className="px-3 py-1.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-semibold"
                        >
                          Add
                        </button>
                      </div>
                    </div>

                    {/* Editorial Collaborator Assignments */}
                    <div className="pt-3 border-t border-[#dce5dc]">
                      <div className="flex items-center gap-1.5 mb-2">
                        <Users className="w-3.5 h-3.5 text-brand-500" />
                        <h3 className="font-semibold text-[#111814] text-sm">Editorial Assignments</h3>
                      </div>

                      <div className="space-y-2 mb-3">
                        {assignments.length > 0 ? (
                          assignments.map((a: any) => (
                            <div
                              key={a.id}
                              className="p-2.5 bg-[#edf2ee] border border-[#dce5dc] rounded-xl flex items-center justify-between text-[11px]"
                            >
                              <div>
                                <span className="font-semibold text-[#111814] block">{a.user?.name || a.userId}</span>
                                <span className="text-[10px] text-[#55635a] font-mono">Role: {a.role}</span>
                                {a.dueDate && (
                                  <span className="text-[10px] text-[#55635a] block">
                                    Due: {new Date(a.dueDate).toLocaleDateString()}
                                  </span>
                                )}
                              </div>
                              <button
                                onClick={() => handleDeleteAssignment(a.id)}
                                className="p-1 hover:bg-rose-100 text-[#55635a] hover:text-rose-600 rounded-lg transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))
                        ) : (
                          <span className="text-[#55635a] text-[11px]">No collaborators assigned.</span>
                        )}
                      </div>

                      {/* Add Assignment Form */}
                      <div className="space-y-2 pt-2 border-t border-[#dce5dc]">
                        <div>
                          <label className="text-[10px] text-[#55635a] block mb-1">Assign Collaborator</label>
                          <select
                            value={assignUserId}
                            onChange={(e) => setAssignUserId(e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-[#edf2ee] border border-[#dce5dc] rounded-xl text-xs text-[#111814] focus:outline-none focus:border-brand-500"
                          >
                            <option value="">Select team member...</option>
                            {orgMembers.map((m: any) => (
                              <option key={m.userId || m.id} value={m.userId || m.id}>
                                {m.user?.name || m.name || m.user?.email || m.userId} ({m.role || 'MEMBER'})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[10px] text-[#55635a] block mb-1">Role</label>
                            <select
                              value={assignRole}
                              onChange={(e) => setAssignRole(e.target.value)}
                              className="w-full px-2 py-1.5 bg-[#edf2ee] border border-[#dce5dc] rounded-xl text-xs text-[#111814] focus:outline-none focus:border-brand-500"
                            >
                              <option value="WRITER">Writer</option>
                              <option value="EDITOR">Editor</option>
                              <option value="SEO_REVIEWER">SEO Reviewer</option>
                              <option value="FINAL_APPROVER">Final Approver</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-[10px] text-[#55635a] block mb-1">Due Date</label>
                            <input
                              type="date"
                              value={assignDueDate}
                              onChange={(e) => setAssignDueDate(e.target.value)}
                              className="w-full px-2 py-1.5 bg-[#edf2ee] border border-[#dce5dc] rounded-xl text-xs text-[#111814] focus:outline-none focus:border-brand-500"
                            />
                          </div>
                        </div>

                        <button
                          onClick={handleCreateAssignment}
                          disabled={!assignUserId}
                          className="w-full py-1.5 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white rounded-xl text-xs font-semibold transition-all mt-1"
                        >
                          Assign Collaborator
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Subpanel 2: Revision Snapshots */}
                {activeSidePanel === 'history' && (
                  <div className="p-5 bg-white border border-[#dce5dc] rounded-2xl space-y-3 text-xs max-h-[500px] overflow-y-auto shadow-sm">
                    <h3 className="font-semibold text-[#111814] text-sm">PostgreSQL Revision History</h3>
                    <p className="text-[11px] text-[#55635a]">
                      Snapshots automatically recorded on every content update.
                    </p>

                    {revisions.length === 0 ? (
                      <p className="text-[#55635a] py-4">No revisions logged yet.</p>
                    ) : (
                      <div className="space-y-2.5">
                        {revisions.map((rev) => (
                          <div key={rev.id} className="p-3 bg-[#edf2ee] border border-[#dce5dc] rounded-xl space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-mono font-semibold text-brand-600">Version {rev.version}</span>
                              <span className="text-[10px] text-[#55635a] font-mono">
                                {new Date(rev.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                            <p className="text-[#111814] font-medium">{rev.changeSummary || 'Draft update'}</p>
                            <div className="text-[10px] text-[#55635a] flex items-center justify-between pt-1">
                              <span>By: {rev.editor?.name || 'Author'}</span>
                              <span>{rev.wordCount || 0} words</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Subpanel 3: Collaboration & Threaded Comments */}
                {activeSidePanel === 'comments' && (
                  <div className="p-5 bg-white border border-[#dce5dc] rounded-2xl space-y-4 text-xs shadow-sm">
                    <h3 className="font-semibold text-[#111814] text-sm">Threaded Editorial Feedback</h3>

                    {/* Comments List */}
                    <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
                      {comments.length === 0 ? (
                        <p className="text-[#55635a] py-3 text-center">No editorial comments yet.</p>
                      ) : (
                        comments.map((c) => (
                          <div
                            key={c.id}
                            className={`p-3 rounded-xl border space-y-1.5 ${
                              c.isResolved ? 'bg-[#edf2ee]/50 border-[#dce5dc] opacity-70' : 'bg-[#edf2ee] border-[#dce5dc]'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-[#111814]">{c.author?.name || 'Reviewer'}</span>
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] text-[#55635a] font-mono">v{c.revisionNumber}</span>
                                {c.isResolved ? (
                                  <span className="text-[10px] text-emerald-600 flex items-center gap-0.5">
                                    <Check className="w-3 h-3" /> Resolved
                                  </span>
                                ) : (
                                  <button
                                    onClick={() => handleResolveComment(c.id)}
                                    className="text-[10px] text-brand-600 hover:text-brand-700 underline"
                                  >
                                    Resolve
                                  </button>
                                )}
                              </div>
                            </div>
                            <p className="text-[#111814] leading-relaxed">{c.content}</p>

                            {/* Thread Replies */}
                            {Array.isArray(c.replies) && c.replies.length > 0 && (
                              <div className="pl-3 border-l-2 border-[#dce5dc] space-y-1.5 mt-2 pt-1">
                                {c.replies.map((reply: any) => (
                                  <div key={reply.id} className="text-[11px]">
                                    <span className="font-semibold text-[#55635a]">{reply.author?.name}: </span>
                                    <span className="text-[#111814]">{reply.content}</span>
                                  </div>
                                ))}
                              </div>
                            )}

                            {!c.isResolved && (
                              <button
                                onClick={() => setReplyParentId(c.id)}
                                className="text-[10px] text-[#55635a] hover:text-[#111814] pt-1"
                              >
                                {replyParentId === c.id ? 'Replying...' : 'Reply'}
                              </button>
                            )}
                          </div>
                        ))
                      )}
                    </div>

                    {/* New Comment Input */}
                    <form onSubmit={handleAddComment} className="space-y-2 pt-2 border-t border-[#dce5dc]">
                      {replyParentId && (
                        <div className="flex items-center justify-between text-[11px] text-brand-600">
                          <span>Replying to thread</span>
                          <button onClick={() => setReplyParentId(null)} className="text-[#55635a] hover:text-[#111814]">✕</button>
                        </div>
                      )}
                      <textarea
                        rows={2}
                        value={newCommentText}
                        onChange={(e) => setNewCommentText(e.target.value)}
                        placeholder={replyParentId ? 'Write a reply...' : 'Add editorial comment or feedback...'}
                        className="w-full px-3 py-2 bg-[#edf2ee] border border-[#dce5dc] rounded-xl text-xs text-[#111814] focus:outline-none focus:border-brand-500 resize-none"
                      />
                      <button
                        type="submit"
                        className="w-full py-1.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>{replyParentId ? 'Post Reply' : 'Post Comment'}</span>
                      </button>
                    </form>
                  </div>
                )}

                {/* Subpanel 4: AI Content Foundation Tools */}
                {activeSidePanel === 'ai' && (
                  <div className="p-5 bg-white border border-[#dce5dc] rounded-2xl space-y-4 text-xs shadow-sm">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-brand-500" />
                      <h3 className="font-semibold text-[#111814] text-sm">AI Content Assistant</h3>
                    </div>

                    <p className="text-[11px] text-[#55635a] leading-relaxed">
                      Assists with content briefs, outlines, title ideas and meta descriptions. Draft suggestions are never automatically committed or approved.
                    </p>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => handleAiAction('brief')}
                        disabled={aiGenerating}
                        className="p-2.5 rounded-xl bg-[#edf2ee] border border-[#dce5dc] hover:border-brand-500/50 text-left transition-all"
                      >
                        <span className="font-semibold text-[#111814] block">Content Brief</span>
                        <span className="text-[10px] text-[#55635a]">Audience & angles</span>
                      </button>
                      <button
                        onClick={() => handleAiAction('outline')}
                        disabled={aiGenerating}
                        className="p-2.5 rounded-xl bg-[#edf2ee] border border-[#dce5dc] hover:border-brand-500/50 text-left transition-all"
                      >
                        <span className="font-semibold text-[#111814] block">Article Outline</span>
                        <span className="text-[10px] text-[#55635a]">H2/H3 architecture</span>
                      </button>
                      <button
                        onClick={() => handleAiAction('title')}
                        disabled={aiGenerating}
                        className="p-2.5 rounded-xl bg-[#edf2ee] border border-[#dce5dc] hover:border-brand-500/50 text-left transition-all"
                      >
                        <span className="font-semibold text-[#111814] block">Title Ideas</span>
                        <span className="text-[10px] text-[#55635a]">High-CTR variants</span>
                      </button>
                      <button
                        onClick={() => handleAiAction('meta')}
                        disabled={aiGenerating}
                        className="p-2.5 rounded-xl bg-[#edf2ee] border border-[#dce5dc] hover:border-brand-500/50 text-left transition-all"
                      >
                        <span className="font-semibold text-[#111814] block">Meta Description</span>
                        <span className="text-[10px] text-[#55635a]">&lt;160 char summary</span>
                      </button>
                    </div>

                    {aiGenerating && (
                      <div className="p-4 rounded-xl bg-orange-50 border border-orange-200 text-brand-600 text-center animate-pulse">
                        Generating AI recommendations...
                      </div>
                    )}

                    {aiResult && (
                      <div className="p-3.5 rounded-xl bg-[#edf2ee] border border-[#dce5dc] space-y-2">
                        {aiResult.error ? (
                          <div className="text-amber-700">
                            <span className="font-semibold block mb-1">Configuration Notice:</span>
                            <span className="text-[11px] text-[#55635a]">{aiResult.error}</span>
                          </div>
                        ) : (
                          <div>
                            <span className="font-semibold text-emerald-700 block mb-1">Generated Draft Suggestion:</span>
                            <pre className="text-[11px] text-[#111814] whitespace-pre-wrap font-sans bg-white p-2.5 rounded-xl border border-[#dce5dc] max-h-[180px] overflow-y-auto">
                              {aiResult.generatedText}
                            </pre>
                            <button
                              onClick={() => {
                                setEditorBody((prev) => `${prev}\n\n${aiResult.generatedText}`);
                                setFeedbackMsg({ text: 'Appended AI text to markdown draft.', type: 'info' });
                              }}
                              className="mt-2 text-[10px] px-2.5 py-1 bg-brand-500 hover:bg-brand-600 text-white rounded-lg font-medium"
                            >
                              Insert Into Draft
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 3: EDITORIAL CALENDAR */}
      {/* ==================================================================== */}
      {activeTab === 'calendar' && (
        <div className="p-4 sm:p-6 bg-white border border-[#dce5dc] rounded-xl sm:rounded-2xl space-y-4 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-[#dce5dc]">
            <div>
              <h2 className="text-base font-bold text-[#111814] flex items-center gap-2">
                <CalendarIcon className="w-5 h-5 text-brand-500" />
                <span>Editorial Scheduling Calendar</span>
              </h2>
              <p className="text-xs text-[#55635a] mt-0.5">
                Visual roadmap of upcoming publications, launches, and content deadlines.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setCalendarDate(new Date(calendarDate.setMonth(calendarDate.getMonth() - 1)))}
                className="p-1.5 rounded-full bg-[#edf2ee] hover:bg-[#dfe7df] text-[#111814]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold text-[#111814] px-2">
                {calendarDate.toLocaleDateString('default', { month: 'long', year: 'numeric' })}
              </span>
              <button
                onClick={() => setCalendarDate(new Date(calendarDate.setMonth(calendarDate.getMonth() + 1)))}
                className="p-1.5 rounded-full bg-[#edf2ee] hover:bg-[#dfe7df] text-[#111814]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Calendar Grid */}
          <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0"><div className="grid grid-cols-7 gap-1.5 sm:gap-2 text-center text-xs min-w-[640px]">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-2 text-[#55635a] font-bold uppercase text-[10px] tracking-wider">
                {d}
              </div>
            ))}

            {/* Render 35 day cells */}
            {Array.from({ length: 35 }).map((_, idx) => {
              const dayNum = (idx % 31) + 1;
              const dateObj = new Date(calendarDate.getFullYear(), calendarDate.getMonth(), dayNum);
              const dateStr = dateObj.toISOString().slice(0, 10);
              const dayItems = items.filter(
                (it) => it.scheduledFor && new Date(it.scheduledFor).toISOString().slice(0, 10) === dateStr
              );

              return (
                <div
                  key={idx}
                  className="min-h-[100px] p-2 bg-[#edf2ee] border border-[#dce5dc] rounded-xl text-left flex flex-col justify-between hover:border-orange-500/40 transition-all shadow-xs"
                >
                  <span className="text-[11px] font-mono text-[#55635a] font-bold">{dayNum}</span>

                  <div className="space-y-1 my-1 flex-1 overflow-hidden">
                    {dayItems.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => openEditor(item)}
                        className="p-1.5 rounded-lg bg-white border border-[#dce5dc] text-[10px] text-[#111814] font-medium cursor-pointer hover:border-orange-500 transition-colors line-clamp-2 shadow-xs"
                      >
                        {item.title}
                      </div>
                    ))}
                  </div>

                  {dayItems.length > 0 && (
                    <span className="text-[9px] text-orange-600 font-bold text-right">{dayItems.length} scheduled</span>
                  )}
                </div>
              );
            })}
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 4: APPROVAL & REVIEW QUEUE */}
      {/* ==================================================================== */}
      {activeTab === 'reviews' && (
        <div className="space-y-4">
          <div className="p-4 bg-white border border-[#dce5dc] rounded-2xl flex items-center justify-between shadow-xs">
            <div>
              <h2 className="text-base font-bold text-[#111814] flex items-center gap-2">
                <CheckSquare className="w-5 h-5 text-orange-500" />
                <span>Editorial Review & Approvals Queue</span>
              </h2>
              <p className="text-xs text-[#55635a] mt-0.5">
                Multi-stage editorial governance enforcing strict Anti-Self-Approval rules.
              </p>
            </div>
            <span className="text-xs px-3 py-1 rounded-full bg-orange-100 text-orange-800 border border-orange-200 font-bold">
              {reviewQueue.length} Pending Actions
            </span>
          </div>

          <div className="bg-white border border-[#dce5dc] rounded-xl sm:rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
              <table className="w-full text-left text-xs min-w-[620px]">
                <thead className="bg-[#edf2ee] text-[#55635a] border-b border-[#dce5dc] uppercase font-bold text-[10px] sm:text-[11px]">
                  <tr>
                    <th className="py-3 px-5">Asset Title</th>
                    <th className="py-3 px-4">Author</th>
                    <th className="py-3 px-4">Submitted At</th>
                    <th className="py-3 px-4">Revision</th>
                    <th className="py-3 px-4">Website</th>
                    <th className="py-3 px-4 text-right">Review Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dce5dc] text-[#111814]">
                  {reviewQueue.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-[#55635a]">
                        No articles currently awaiting editorial review. Good job!
                      </td>
                    </tr>
                  ) : (
                    reviewQueue.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3.5 px-5 font-bold text-[#111814]">{item.title}</td>
                        <td className="py-3.5 px-4 text-[#55635a]">{item.owner?.name || 'Author'}</td>
                        <td className="py-3.5 px-4 text-[#55635a] font-mono">
                          {new Date(item.updatedAt).toLocaleDateString()}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-orange-600 font-bold">v{item.version}</td>
                        <td className="py-3.5 px-4 text-[#55635a]">{item.website?.domain || '—'}</td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => openEditor(item)}
                            className="px-4 py-1.5 rounded-full bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs transition-all shadow-xs"
                          >
                            Review & Decide
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: CREATE NEW CONTENT ASSET */}
      {/* ==================================================================== */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#dce5dc] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#dce5dc]">
              <h3 className="text-base font-bold text-[#111814] flex items-center gap-2">
                <FileText className="w-5 h-5 text-orange-500" />
                <span>Create New Content Asset</span>
              </h3>
              <button onClick={() => setShowCreateModal(false)} className="text-[#55635a] hover:text-[#111814] font-bold">✕</button>
            </div>

            <form onSubmit={handleCreateNew} className="space-y-3 text-xs">
              <div>
                <label className="block text-[#111814] font-bold mb-1">Article Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Complete Guide to Enterprise SEO Automation"
                  value={editorTitle}
                  onChange={(e) => setEditorTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#edf2ee] border border-[#dce5dc] rounded-xl text-[#111814] text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#55635a] font-bold mb-1">Format Type</label>
                  <select
                    value={editorType}
                    onChange={(e) => setEditorType(e.target.value)}
                    className="w-full px-3 py-2 bg-[#edf2ee] border border-[#dce5dc] rounded-xl text-[#111814] text-xs focus:outline-none"
                  >
                    <option value="BLOG_POST">Blog Post</option>
                    <option value="LANDING_PAGE">Landing Page</option>
                    <option value="CASE_STUDY">Case Study</option>
                    <option value="EMAIL_NEWSLETTER">Newsletter</option>
                    <option value="SOCIAL_SNIPPET">Social Snippet</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#55635a] font-bold mb-1">Website Target</label>
                  <select
                    value={editorWebsiteId}
                    onChange={(e) => setEditorWebsiteId(e.target.value)}
                    className="w-full px-3 py-2 bg-[#edf2ee] border border-[#dce5dc] rounded-xl text-[#111814] text-xs focus:outline-none"
                  >
                    <option value="">Unassigned</option>
                    {websites.map((w) => (
                      <option key={w.id} value={w.id}>{w.domain}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[#55635a] font-bold mb-1">Target Keyword</label>
                <input
                  type="text"
                  placeholder="e.g. enterprise seo automation"
                  value={editorTargetKeyword}
                  onChange={(e) => setEditorTargetKeyword(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#edf2ee] border border-[#dce5dc] rounded-xl text-[#111814] text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div>
                <label className="block text-[#55635a] font-bold mb-1">Initial Draft Notes / Brief</label>
                <textarea
                  rows={3}
                  placeholder="Outline key points, target personas, or goals..."
                  value={editorBody}
                  onChange={(e) => setEditorBody(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#edf2ee] border border-[#dce5dc] rounded-xl text-[#111814] text-xs focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#dce5dc]">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-full bg-[#edf2ee] hover:bg-[#dfe7df] text-[#55635a] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-orange-500 hover:bg-orange-600 text-white font-bold shadow-xs shadow-orange-500/25"
                >
                  Create Draft
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
