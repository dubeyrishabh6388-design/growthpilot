import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Search,
  Users,
  DollarSign,
  Globe,
  AlertTriangle,
  FileText,
  Share2,
  Link2,
  CheckSquare,
  Sparkles,
  FileSpreadsheet,
  ShieldAlert,
  Sliders,
} from 'lucide-react';

interface NavSection {
  category: string;
  items: {
    to: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[];
}

const NAV_ITEMS: NavSection[] = [
  {
    category: 'INTELLIGENCE',
    items: [
      { to: '/', label: 'Executive Dashboard', icon: LayoutDashboard },
      { to: '/seo', label: 'SEO Intelligence', icon: Search },
      { to: '/competitors', label: 'Competitor Intelligence', icon: Users },
      { to: '/paid-media', label: 'Paid Media', icon: DollarSign },
    ],
  },
  {
    category: 'PORTFOLIO & ASSETS',
    items: [
      { to: '/websites', label: 'Websites Portfolio', icon: Globe },
      { to: '/seo-issues', label: 'SEO Issues & Triage', icon: AlertTriangle },
      { to: '/content', label: 'Content & Approvals', icon: FileText },
      { to: '/social', label: 'Social Operations', icon: Share2 },
      { to: '/backlinks', label: 'Backlinks & Outreach', icon: Link2 },
    ],
  },
  {
    category: 'COLLABORATION & GOVERNANCE',
    items: [
      { to: '/tasks', label: 'Tasks & Campaigns', icon: CheckSquare },
      { to: '/ai-assistant', label: 'AI Assistant', icon: Sparkles },
      { to: '/reports', label: 'Reports & Exports', icon: FileSpreadsheet },
      { to: '/audit-logs', label: 'Audit Trail', icon: ShieldAlert },
      { to: '/settings', label: 'Settings & Integrations', icon: Sliders },
    ],
  },
];

export const Sidebar: React.FC = () => {
  return (
    <aside className="hidden md:flex w-68 border-r border-[#dce5dc] dark:border-[#26332a] bg-[#edf2ee] dark:bg-[#121915] flex-col justify-between shrink-0 h-[100dvh] sticky top-0 overflow-y-auto transition-colors duration-200">
      <div>
        <div className="h-16 flex items-center px-6 border-b border-[#dce5dc] dark:border-[#26332a] gap-3 bg-[#edf2ee] dark:bg-[#121915]">
          <div className="w-9 h-9 rounded-xl bg-orange-500 flex items-center justify-center font-black text-white text-base shadow-md shadow-orange-500/20">
            GP
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-[#111814] dark:text-white leading-tight">GrowthPilot</div>
            <div className="text-xs text-orange-600 dark:text-orange-400 font-bold tracking-wide">ENTERPRISE OS</div>
          </div>
        </div>

        <nav className="p-4 space-y-6">
          {NAV_ITEMS.map((section) => (
            <div key={section.category}>
              <div className="px-3.5 text-xs font-bold uppercase tracking-wider text-[#55635a] dark:text-[#8fa094] mb-2.5">
                {section.category}
              </div>
              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/'}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold transition-all ${
                          isActive
                            ? 'bg-orange-500 text-white shadow-sm shadow-orange-500/30 font-bold'
                            : 'text-[#2d3731] dark:text-[#f2f6f3] hover:text-[#111814] dark:hover:text-white hover:bg-[#dfe8df] dark:hover:bg-[#1a251e]'
                        }`
                      }
                    >
                      <Icon className="w-[18px] h-[18px] shrink-0" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className="p-4 border-t border-[#dce5dc] dark:border-[#26332a] text-xs text-[#6b7a70] dark:text-[#637569] font-semibold text-center">
        GrowthPilot v1.0
      </div>
    </aside>
  );
};