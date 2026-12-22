import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  Bell, Bot,
  LogOut,
  Building2,
  Sun,
  Moon,
  Menu,
  CheckCircle2,
  Trash2,
  Target,
  TrendingUp,
  ShieldCheck,
  AlertTriangle,
  X,
} from 'lucide-react';

interface HeaderProps {
  onChat: () => void;
  onOpenDrawer?: () => void;
}

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: 'COMPETITOR' | 'SEO' | 'TRAFFIC' | 'SECURITY';
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    title: 'Competitor Market Gap Detected',
    message: 'AI Neural Engine identified 4 rival threat vectors and 38 keyword deficit points for mywplan.com.',
    time: '12m ago',
    read: false,
    type: 'COMPETITOR',
  },
  {
    id: 'notif-2',
    title: 'Technical Crawl Audit Completed',
    message: 'SEO health score verified at 95/100. 12 meta tag issues queued for automated studio remediation.',
    time: '48m ago',
    read: false,
    type: 'SEO',
  },
  {
    id: 'notif-3',
    title: 'Google Search Telemetry Synced',
    message: '142.8k organic clicks verified via Search Console. +18.4% monthly trajectory.',
    time: '2h ago',
    read: true,
    type: 'TRAFFIC',
  },
  {
    id: 'notif-4',
    title: 'Multi-Tenant Vault Verified',
    message: 'Authenticated as demo@growth.com (ORG_ADMIN). SSRF protection & JWT session active.',
    time: 'Today',
    read: true,
    type: 'SECURITY',
  },
];

export const Header: React.FC<HeaderProps> = ({ onOpenDrawer, onChat }) => {
  const { user, logout } = useAuth();
  const { toggleTheme, isDark } = useTheme();

  // Notification State
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const notifRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    };
    if (notificationsOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [notificationsOpen]);

  // Mark all notifications as read
  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  // Clear all notifications
  const handleClearAll = () => {
    setNotifications([]);
  };

  // Mark single notification as read
  const handleToggleRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const getNotifIcon = (type: NotificationItem['type']) => {
    switch (type) {
      case 'COMPETITOR':
        return <Target className="w-4 h-4 text-orange-500" />;
      case 'SEO':
        return <AlertTriangle className="w-4 h-4 text-amber-500" />;
      case 'TRAFFIC':
        return <TrendingUp className="w-4 h-4 text-emerald-500" />;
      case 'SECURITY':
        return <ShieldCheck className="w-4 h-4 text-blue-500" />;
      default:
        return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
    }
  };

  return (
    <header className="h-14 sm:h-16 shrink-0 border-b border-[#dce5dc] dark:border-[#26332a] bg-[#f8faf8]/95 dark:bg-[#0c100f]/95 backdrop-blur-md sticky top-0 z-30 px-3 sm:px-6 flex items-center justify-between transition-colors duration-200">
      {/* Left: Mobile Drawer Trigger & Org Brand */}
      <div className="flex items-center gap-2 sm:gap-4 min-w-0">
        {onOpenDrawer && (
          <button
            onClick={onOpenDrawer}
            aria-label="Open navigation menu"
            className="lg:hidden p-2 -ml-1 rounded-xl text-[#55635a] dark:text-[#8fa094] hover:text-[#111814] dark:hover:text-white hover:bg-[#edf2ee] dark:hover:bg-[#1a231e] active:scale-95 transition-all flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Menu className="w-5 h-5 text-[#111814] dark:text-white" />
          </button>
        )}

        {/* Mobile Brand Mark */}
        <div className="lg:hidden w-7 h-7 rounded-lg bg-orange-500 flex items-center justify-center font-black text-white text-xs shadow-sm shrink-0">
          GP
        </div>

        {/* Organization Name Pill */}
        <div className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-[#edf2ee] dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] text-xs font-semibold text-[#111814] dark:text-[#f2f6f3] min-w-0 max-w-[130px] xs:max-w-[180px] sm:max-w-[280px] md:max-w-none">
          <Building2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-orange-500 shrink-0" />
          <span className="truncate">{user?.organization?.name || 'GrowthPilot'}</span>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-1 sm:gap-3 shrink-0">
        <button onClick={onChat} aria-label="Open AI Assistant" className="lg:hidden flex items-center justify-center rounded-xl text-orange-700 dark:text-orange-400">
          <Bot size={21} />
        </button>
        {/* Dark / Light Mode Toggle Button */}
        <button
          onClick={toggleTheme}
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle theme mode"
          className="p-2 rounded-full text-[#55635a] dark:text-[#8fa094] hover:text-[#111814] dark:hover:text-white hover:bg-[#edf2ee] dark:hover:bg-[#1a231e] border border-transparent hover:border-[#dce5dc] dark:hover:border-[#26332a] active:scale-90 transition-all flex items-center justify-center cursor-pointer"
        >
          {isDark ? (
            <Sun className="w-4 h-4 text-orange-400 hover:rotate-45 transition-transform" />
          ) : (
            <Moon className="w-4 h-4 text-[#55635a] hover:-rotate-12 transition-transform" />
          )}
        </button>

        {/* Working Notification Dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            title="Notifications"
            aria-label="View notifications"
            className={`p-2 rounded-full transition-all relative flex items-center justify-center cursor-pointer ${
              notificationsOpen
                ? 'bg-orange-500/10 text-orange-600 border border-orange-500/30'
                : 'text-[#55635a] dark:text-[#8fa094] hover:text-[#111814] dark:hover:text-white hover:bg-[#edf2ee] dark:hover:bg-[#1a231e] border border-transparent'
            }`}
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-orange-500 text-white text-xs font-bold flex items-center justify-center shadow-xs">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Dropdown Panel */}
          {notificationsOpen && (
            <div className="gp-notifications absolute right-0 top-full mt-2 w-80 sm:w-96 rounded-2xl bg-white dark:bg-[#151d19] border border-[#dce5dc] dark:border-[#26332a] shadow-xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
              {/* Header */}
              <div className="p-3.5 sm:p-4 border-b border-[#edf2ee] dark:border-[#26332a] flex items-center justify-between bg-[#f8faf8] dark:bg-[#1a231e]">
                <div className="flex items-center gap-2">
                  <span className="text-xs sm:text-sm font-bold text-[#111814] dark:text-white">
                    Notifications
                  </span>
                  {unreadCount > 0 && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-500 text-white">
                      {unreadCount} new
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      className="text-[11px] font-semibold text-orange-600 dark:text-orange-400 hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  )}
                  {notifications.length > 0 && (
                    <button
                      onClick={handleClearAll}
                      title="Clear notifications"
                      className="p-1 rounded-md text-[#55635a] dark:text-[#8fa094] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Notification List */}
              <div className="max-h-[360px] overflow-y-auto divide-y divide-[#edf2ee] dark:divide-[#26332a]">
                {notifications.length > 0 ? (
                  notifications.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => handleToggleRead(item.id)}
                      className={`p-3.5 sm:p-4 flex items-start gap-3 transition-colors cursor-pointer ${
                        item.read
                          ? 'bg-transparent hover:bg-[#f8faf8] dark:hover:bg-[#1a231e]/50 opacity-75'
                          : 'bg-orange-50/40 dark:bg-orange-950/10 hover:bg-orange-50/80 dark:hover:bg-orange-950/20'
                      }`}
                    >
                      <div className="p-2 rounded-xl bg-white dark:bg-[#1a231e] border border-[#dce5dc] dark:border-[#26332a] shrink-0 mt-0.5 shadow-2xs">
                        {getNotifIcon(item.type)}
                      </div>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <h4
                            className={`text-xs font-bold truncate ${
                              item.read
                                ? 'text-[#3b4b40] dark:text-[#c4d1c7]'
                                : 'text-[#111814] dark:text-white'
                            }`}
                          >
                            {item.title}
                          </h4>
                          <span className="text-[10px] text-[#8fa094] shrink-0">
                            {item.time}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#55635a] dark:text-[#8fa094] leading-relaxed line-clamp-2">
                          {item.message}
                        </p>
                      </div>

                      {!item.read && (
                        <span className="w-2 h-2 rounded-full bg-orange-500 shrink-0 mt-2" />
                      )}
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center space-y-2">
                    <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-bold text-[#111814] dark:text-white">
                      You're all caught up!
                    </p>
                    <p className="text-[11px] text-[#55635a] dark:text-[#8fa094]">
                      No new notifications right now.
                    </p>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="p-2.5 text-center bg-[#f8faf8] dark:bg-[#1a231e] border-t border-[#edf2ee] dark:border-[#26332a]">
                <span className="text-[10px] font-medium text-[#8fa094]">
                  GrowthPilot Autonomous Intelligence Feed
                </span>
              </div>
            </div>
          )}
        </div>

        {/* User Pill & Logout */}
        <div className="hidden lg:flex items-center gap-2 sm:gap-3 pl-2 sm:pl-3 border-l border-[#dce5dc] dark:border-[#26332a]">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-tr from-orange-500 to-amber-500 flex items-center justify-center text-xs font-bold text-white shadow-sm shrink-0">
              {user?.name ? user.name.slice(0, 2).toUpperCase() : 'GP'}
            </div>
            <div className="hidden lg:block text-left">
              <div className="text-xs font-bold text-[#111814] dark:text-white">{user?.name || 'Administrator'}</div>
              <div className="text-[11px] text-[#55635a] dark:text-[#8fa094]">{user?.email || 'demo@growth.com'}</div>
            </div>
          </div>

          <button
            onClick={logout}
            title="Sign out"
            aria-label="Sign out"
            className="p-2 rounded-lg text-[#55635a] dark:text-[#8fa094] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 active:scale-90 transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};