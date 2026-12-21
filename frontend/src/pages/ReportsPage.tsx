import React, { useState } from 'react';
import { FileSpreadsheet, Download, CheckCircle, FileText } from 'lucide-react';
import { api } from '../services/apiClient';

export const ReportsPage: React.FC = () => {
  const [downloading, setDownloading] = useState(false);
  const [feedback, setFeedback] = useState('');

  const handleExportCsv = async () => {
    setDownloading(true);
    try {
      const token = api.getToken();
      const response = await fetch('/api/v1/reports/runs/sample/download', {
        credentials: 'include',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (!response.ok) {
        throw new Error('Failed to generate report download');
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `growthpilot-executive-report-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setFeedback('Report CSV successfully generated and downloaded.');
    } catch (err: any) {
      alert(err.message);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 bg-[#f8faf8] dark:bg-[#0c100f] text-[#111814] dark:text-[#f2f6f3] transition-colors duration-200">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#dce5dc] dark:border-[#26332a] pb-4 sm:pb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111814] dark:text-[#f2f6f3] flex flex-wrap items-center gap-2 sm:gap-3">
            <span>Management Reports & Data Exports</span>
            <span className="text-xs px-3 py-0.5 rounded-full bg-orange-100 dark:bg-orange-950 text-orange-800 dark:text-orange-300 border border-orange-200 dark:border-orange-800 font-bold">
              PDF & CSV Engine
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-[#55635a] dark:text-[#8fa094] mt-1">
            Generate executive summaries, SEO audit exports, and paid pacing logs preserving all source definitions.
          </p>
        </div>
      </div>

      {feedback && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Templates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-[#edf2ee] border border-[#dce5dc] rounded-xl sm:rounded-2xl p-4 sm:p-6 space-y-3.5 sm:space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-white border border-[#dce5dc] flex items-center justify-center text-orange-600 shadow-xs">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#111814]">Executive Performance Pack</h3>
            <p className="text-xs text-[#55635a] mt-1 leading-relaxed">
              Blended cross-channel overview: GSC clicks, GA4 sessions, Ads spend, and calculated ROAS.
            </p>
          </div>
          <button
            onClick={handleExportCsv}
            disabled={downloading}
            className="w-full flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-xs shadow-orange-500/20 transition-all disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{downloading ? 'Preparing Export...' : 'Download CSV Export'}</span>
          </button>
        </div>

        <div className="bg-[#edf2ee] border border-[#dce5dc] rounded-xl sm:rounded-2xl p-4 sm:p-6 space-y-3.5 sm:space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-white border border-[#dce5dc] flex items-center justify-center text-orange-600 shadow-xs">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#111814]">SEO Technical Audit & Findings</h3>
            <p className="text-xs text-[#55635a] mt-1 leading-relaxed">
              Complete crawl log with URL-level evidence, severity weighting, recommendations, and status.
            </p>
          </div>
          <button
            onClick={handleExportCsv}
            disabled={downloading}
            className="w-full flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-slate-50 border border-[#dce5dc] text-[#111814] text-xs font-bold shadow-xs transition-all disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5 text-orange-500" />
            <span>Download Audit CSV</span>
          </button>
        </div>
      </div>
    </div>
  );
};
