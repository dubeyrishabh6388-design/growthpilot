import React, { useEffect, useState } from 'react';
import { api } from '../services/apiClient';
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  ArrowRight,
  Filter,
  CheckSquare,
  ExternalLink,
} from 'lucide-react';

export const SeoIssuesPage: React.FC = () => {
  const [issues, setIssues] = useState<any[]>([]);
  const [filterSeverity, setFilterSeverity] = useState('');
  const [filterStatus, setFilterStatus] = useState('OPEN');
  const [feedback, setFeedback] = useState('');

  const loadIssues = async () => {
    try {
      const filters: Record<string, string> = {};
      if (filterSeverity) filters.severity = filterSeverity;
      if (filterStatus) filters.status = filterStatus;
      const data = await api.getSeoIssues(filters);
      setIssues(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadIssues();
  }, [filterSeverity, filterStatus]);

  const handleCreateTask = async (issueId: string) => {
    try {
      const task = await api.createTaskFromIssue(issueId);
      setFeedback(`Task "${task.title}" created successfully and assigned to team backlog.`);
      await loadIssues();
    } catch (err: any) {
      alert(`Error creating task: ${err.message}`);
    }
  };

  const handleStatusChange = async (issueId: string, newStatus: string) => {
    try {
      await api.updateSeoIssue(issueId, { status: newStatus });
      await loadIssues();
    } catch (err: any) {
      alert(`Error updating issue: ${err.message}`);
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'CRITICAL':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'HIGH':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'MEDIUM':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 bg-[#f8faf8] dark:bg-[#0c100f] text-[#111814] dark:text-[#f2f6f3] transition-colors duration-200">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#dce5dc] dark:border-[#26332a] pb-4 sm:pb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111814] dark:text-[#f2f6f3] flex items-center gap-2.5 sm:gap-3">
            <span>Technical SEO Findings & Remediation</span>
            <span className="text-xs px-3 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200 font-bold">
              {issues.length} Findings Identified
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-[#55635a] dark:text-[#8fa094] mt-1">
            Automated crawler inspections: broken links, redirect chains, metadata gaps, indexability, and heading issues.
          </p>
        </div>

        {/* Quick Stats or Actions */}
        <div className="hidden sm:flex items-center gap-2 text-xs text-[#55635a] dark:text-[#8fa094]">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Continuous Crawler Active</span>
        </div>
      </div>

      {/* Interactive Active Tabs Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] p-1.5 rounded-full shadow-xs overflow-x-auto no-scrollbar">
          {[
            { id: 'OPEN', label: 'Open Findings', icon: AlertTriangle },
            { id: 'IN_PROGRESS', label: 'In Progress', icon: Clock },
            { id: 'RESOLVED', label: 'Resolved', icon: CheckCircle },
            { id: '', label: 'All Findings', icon: Filter },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = filterStatus === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setFilterStatus(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap active:scale-95 cursor-pointer ${
                  isActive
                    ? 'bg-orange-500 text-white shadow-xs shadow-orange-500/25 font-bold'
                    : 'text-[#55635a] dark:text-[#8fa094] hover:text-[#111814] dark:hover:text-white hover:bg-white dark:hover:bg-[#222f27]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {isActive && (
                  <span className="ml-0.5 px-2 py-0.5 rounded-full text-[10px] bg-white/25 text-white font-black">
                    {issues.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Severity Filter Dropdown */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[#55635a] dark:text-[#8fa094]">Severity:</span>
          <select
            value={filterSeverity}
            onChange={(e) => setFilterSeverity(e.target.value)}
            className="px-3.5 py-2 rounded-full bg-white dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] text-xs font-semibold text-[#111814] dark:text-[#f2f6f3] focus:outline-none shadow-xs"
          >
            <option value="">All Severities</option>
            <option value="CRITICAL">Critical (-15 pts)</option>
            <option value="HIGH">High (-8 pts)</option>
            <option value="MEDIUM">Medium (-3 pts)</option>
            <option value="LOW">Low (-1 pt)</option>
          </select>
        </div>
      </div>

      {feedback && (
        <div className="p-4 rounded-2xl bg-orange-50 border border-orange-200 text-xs text-orange-800 flex items-center justify-between">
          <span className="font-semibold">{feedback}</span>
          <button onClick={() => setFeedback('')} className="text-[#55635a] hover:text-[#111814]">✕</button>
        </div>
      )}

      {/* Issues Table */}
      <div className="bg-white border border-[#dce5dc] rounded-xl sm:rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
          <table className="w-full text-left text-xs min-w-[620px]">
            <thead className="bg-[#edf2ee] text-[#55635a] border-b border-[#dce5dc] uppercase font-bold text-[11px]">
              <tr>
                <th className="py-2.5 sm:py-3.5 px-3 sm:px-5">Severity</th>
                <th className="py-2.5 sm:py-3.5 px-3 sm:px-5">Finding & Rule</th>
                <th className="py-2.5 sm:py-3.5 px-3 sm:px-5">Target URL</th>
                <th className="py-2.5 sm:py-3.5 px-3 sm:px-5">Assigned Owner</th>
                <th className="py-2.5 sm:py-3.5 px-3 sm:px-5">Status</th>
                <th className="py-2.5 sm:py-3.5 px-3 sm:px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#dce5dc] text-[#111814]">
              {issues.map((issue) => (
                <tr key={issue.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-4 px-5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase ${getSeverityBadge(
                        issue.severity
                      )}`}
                    >
                      {issue.severity}
                    </span>
                  </td>
                  <td className="py-4 px-5 max-w-xs">
                    <div className="font-bold text-[#111814]">{issue.ruleKey}</div>
                    <div className="text-[11px] text-[#55635a] mt-1 line-clamp-2">
                      {issue.recommendation}
                    </div>
                  </td>
                  <td className="py-4 px-5 text-orange-600 max-w-xs truncate font-mono text-[11px]">
                    <a href={issue.url} target="_blank" rel="noreferrer" className="hover:underline flex items-center gap-1">
                      <span>{issue.url}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  </td>
                  <td className="py-4 px-5 text-[#2d3731] font-medium">
                    {issue.ownerName}
                  </td>
                  <td className="py-4 px-5">
                    <select
                      value={issue.status}
                      onChange={(e) => handleStatusChange(issue.id, e.target.value)}
                      className="px-3 py-1 rounded-full bg-[#edf2ee] border border-[#dce5dc] text-[11px] font-semibold text-[#111814]"
                    >
                      <option value="OPEN">OPEN</option>
                      <option value="IN_PROGRESS">IN PROGRESS</option>
                      <option value="RESOLVED">RESOLVED</option>
                      <option value="IGNORED">IGNORED</option>
                    </select>
                  </td>
                  <td className="py-4 px-5 text-right space-x-2">
                    {!issue.taskId ? (
                      <button
                        onClick={() => handleCreateTask(issue.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs shadow-xs transition-all"
                      >
                        <CheckSquare className="w-3 h-3" />
                        <span>Create Task</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-emerald-700 font-bold">Task Assigned</span>
                    )}
                  </td>
                </tr>
              ))}
              {issues.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#55635a]">
                    No SEO findings match the selected filters.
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
