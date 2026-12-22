import React, { useEffect, useState } from 'react';
import { api } from '../services/apiClient';
import { ShieldCheck, User, Clock, Terminal } from 'lucide-react';

export const AuditLogPage: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);

  useEffect(() => {
    async function loadLogs() {
      try {
        const data = await api.getAuditLogs();
        setLogs(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error(err);
      }
    }
    loadLogs();
  }, []);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 bg-[#f8faf8] dark:bg-[#0c100f] text-[#111814] dark:text-[#f2f6f3] transition-colors duration-200">
      {/* Header */}
      <div className="border-b border-[#dce5dc] dark:border-[#26332a] pb-4 sm:pb-6">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111814] dark:text-[#f2f6f3]">
          Security & Governance Audit Trail
        </h1>
        <p className="text-xs sm:text-sm text-[#55635a] dark:text-[#8fa094] mt-1">
          Cryptographically timestamped action logs: logins, crawler runs, integrations, approvals, and report exports.
        </p>
      </div>

      {/* Log Feed */}
      <div className="bg-white border border-[#dce5dc] rounded-xl sm:rounded-2xl overflow-hidden shadow-xs">
        <div className="gp-audit overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[560px]">
            <thead className="bg-[#edf2ee] text-[#55635a] border-b border-[#dce5dc] uppercase font-bold text-[11px]">
              <tr>
                <th className="py-2.5 sm:py-3.5 px-3 sm:px-5">Timestamp (UTC)</th>
                <th className="py-2.5 sm:py-3.5 px-3 sm:px-5">Actor</th>
                <th className="py-2.5 sm:py-3.5 px-3 sm:px-5">Action Event</th>
                <th className="py-2.5 sm:py-3.5 px-3 sm:px-5">Entity Target</th>
                <th className="py-2.5 sm:py-3.5 px-3 sm:px-5">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#dce5dc] text-[#111814]">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                  <td data-label="Time (UTC)" className="py-4 px-5 text-[#55635a] font-mono text-[11px]">
                    {new Date(log.occurredAt).toUTCString()}
                  </td>
                  <td data-label="Actor" className="py-4 px-5">
                    <div className="font-bold text-[#111814]">{log.actorName}</div>
                    <div className="text-[11px] text-[#55635a]">{log.actorEmail}</div>
                  </td>
                  <td data-label="Action" className="py-4 px-5 font-mono text-[11px] text-orange-600 font-bold">
                    {log.action}
                  </td>
                  <td data-label="Target" className="py-4 px-5 text-[#2d3731]">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#edf2ee] border border-[#dce5dc] text-[10px] font-mono font-medium">
                      {log.entityType}
                    </span>
                  </td>
                  <td data-label="Outcome" className="py-4 px-5">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                      {log.outcome}
                    </span>
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#55635a]">
                    No audit records logged yet.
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
