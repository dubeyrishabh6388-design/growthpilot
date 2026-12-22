import React, { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  LayoutDashboard,
  Search,
  Globe,
  AlertTriangle,
  FileText,
  Share2,
  DollarSign,
  Link2,
  Sparkles,
  CheckSquare,
  FileSpreadsheet,
  ShieldAlert,
  Sliders,
  Users,
  X,
  LogOut,
  Building2,
  Sun,
  Moon,
} from 'lucide-react';

interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const NAV_ITEMS = [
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

export const MobileDrawer: React.FC<MobileDrawerProps> = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();
  const { toggleTheme, isDark } = useTheme();

  // Prevent background scroll when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = '';
        window.removeEventListener('keydown', handleKeyDown);
      };
    } else {
      document.body.style.overflow = '';
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden flex">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-300 animate-fadeIn"
        aria-hidden="true"
      />

      {/* Drawer Sheet */}
      <aside
        className="gp-drawer relative w-[92vw] max-w-[320px] bg-[#edf2ee] dark:bg-[#121915] border-r border-[#dce5dc] dark:border-[#26332a] flex flex-col justify-between h-[100dvh] shadow-2xl z-10 transform transition-transform duration-300 ease-out animate-slideInLeft"
        role="dialog"
        aria-modal="true"
        aria-label="Navigation Menu"
      >
        {/* Drawer Header */}
        <div className="h-16 px-5 border-b border-[#dce5dc] dark:border-[#26332a] flex items-center justify-between bg-[#edf2ee] dark:bg-[#121915] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-orange-500 flex items-center justify-center font-black text-white text-base shadow-md shadow-orange-500/20">
              GP
            </div>
            <div>
              <div className="font-bold tracking-tight text-[#111814] dark:text-white leading-tight">GrowthPilot</div>
              <div className="text-xs text-orange-600 dark:text-orange-400 font-bold tracking-wide">ENTERPRISE OS</div>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg text-[#55635a] dark:text-[#8fa094] hover:bg-[#dfe8df] dark:hover:bg-[#1f2b23] transition-colors"
            >
              {isDark ? <Sun className="w-4 h-4 text-orange-400" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={onClose}
              aria-label="Close menu"
              className="p-2 rounded-lg text-[#55635a] dark:text-[#8fa094] hover:bg-[#dfe8df] dark:hover:bg-[#1f2b23] active:scale-95 transition-all"
            >
              <X className="w-5 h-5 text-[#111814] dark:text-white" />
            </button>
          </div>
        </div>

        {/* Organization Badge in Drawer */}
        <div className="px-4 pt-3 pb-1">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/70 dark:bg-[#18231c] border border-[#dce5dc] dark:border-[#26332a] text-xs font-semibold text-[#111814] dark:text-[#f2f6f3]">
            <Building2 className="w-4 h-4 text-orange-500 shrink-0" />
            <span className="truncate">{user?.organization?.name || 'GrowthPilot Intelligence'}</span>
          </div>
        </div>

        {/* Navigation List */}
        <nav className="flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-5 overscroll-contain">
          {NAV_ITEMS.map((section) => (
            <div key={section.category}>
              <div className="px-3 text-xs font-bold uppercase tracking-wider text-[#55635a] dark:text-[#8fa094] mb-1.5">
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
                      onClick={onClose}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2.5 rounded-xl text-[15px] font-semibold transition-all active:scale-[0.98] ${
                          isActive
                            ? 'bg-orange-500 text-white shadow-sm shadow-orange-500/30'
                            : 'text-[#2d3731] dark:text-[#f2f6f3] hover:text-[#111814] hover:bg-[#dfe8df] dark:hover:bg-[#1a251e]'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Drawer Footer: User Profile & Sign Out */}
        <div className="p-4 border-t border-[#dce5dc] dark:border-[#26332a] bg-[#edf2ee]/80 dark:bg-[#121915]/80 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-orange-500 to-amber-500 flex items-center justify-center text-xs font-bold text-white shadow-sm shrink-0">
                {user?.name ? user.name.slice(0, 2).toUpperCase() : 'GP'}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#111814] dark:text-white truncate">
                  {user?.name || 'Administrator'}
                </div>
                <div className="text-[10px] text-[#55635a] dark:text-[#8fa094] truncate">
                  {user?.email || 'admin@acmeglobal.com'}
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                onClose();
                logout();
              }}
              aria-label="Sign out" title="Sign out"
              className="p-2 rounded-xl text-[#55635a] dark:text-[#8fa094] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 active:scale-95 transition-all shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
          <div className="text-[10px] text-center text-[#6b7a70] dark:text-[#637569] mt-3 font-medium">
            GrowthPilot Native v2.0
          </div>
        </div>
      </aside>
    </div>
  );
};
