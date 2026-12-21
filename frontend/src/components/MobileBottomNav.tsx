import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Share2, FileText, Search, Menu } from 'lucide-react';

interface MobileBottomNavProps {
  onOpenDrawer: () => void;
  isDrawerOpen: boolean;
}

const BOTTOM_TABS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/social', label: 'Social', icon: Share2 },
  { to: '/content', label: 'Content', icon: FileText },
  { to: '/seo', label: 'SEO', icon: Search },
];

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ onOpenDrawer, isDrawerOpen }) => {
  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-[#f8faf8]/95 dark:bg-[#121915]/95 backdrop-blur-xl border-t border-[#dce5dc] dark:border-[#26332a] shadow-[0_-8px_25px_rgba(0,0,0,0.08)] dark:shadow-[0_-8px_25px_rgba(0,0,0,0.5)] transition-colors duration-200"
      aria-label="Mobile Bottom Navigation"
      style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 6px)' }}
    >
      <div className="grid grid-cols-5 h-14 items-center px-1">
        {BOTTOM_TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center h-full py-1 gap-1 text-[10px] font-bold tracking-tight transition-all active:scale-90 select-none ${
                  isActive
                    ? 'text-orange-500 dark:text-orange-400 font-extrabold'
                    : 'text-[#6b7a70] dark:text-[#8fa094] hover:text-[#111814] dark:hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div className="relative">
                    <Icon className={`w-5 h-5 transition-transform ${isActive ? 'scale-110' : ''}`} />
                    {isActive && (
                      <span className="absolute -top-1 -right-1 w-1.5 h-1.5 rounded-full bg-orange-500 ring-2 ring-white dark:ring-[#121915] animate-pulse" />
                    )}
                  </div>
                  <span className="leading-none">{tab.label}</span>
                </>
              )}
            </NavLink>
          );
        })}

        {/* 5th Tab: Menu trigger */}
        <button
          onClick={onOpenDrawer}
          aria-label="Open full menu"
          className={`flex flex-col items-center justify-center h-full py-1 gap-1 text-[10px] font-bold tracking-tight transition-all active:scale-90 select-none ${
            isDrawerOpen
              ? 'text-orange-500 dark:text-orange-400 font-extrabold'
              : 'text-[#6b7a70] dark:text-[#8fa094] hover:text-[#111814] dark:hover:text-white'
          }`}
        >
          <div className="relative">
            <Menu className={`w-5 h-5 transition-transform ${isDrawerOpen ? 'scale-110' : ''}`} />
          </div>
          <span className="leading-none">More</span>
        </button>
      </div>
    </nav>
  );
};
