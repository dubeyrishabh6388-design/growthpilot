import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { MobileDrawer } from './components/MobileDrawer';
import { MobileBottomNav } from './components/MobileBottomNav';
import { LoginPage } from './pages/LoginPage';
import { ExecutiveDashboard } from './pages/ExecutiveDashboard';
import { SeoDashboard } from './pages/SeoDashboard';
import { WebsitesPortfolio } from './pages/WebsitesPortfolio';
import { SeoIssuesPage } from './pages/SeoIssuesPage';
import { PaidMediaPage } from './pages/PaidMediaPage';
import { ContentOperationsPage } from './pages/ContentOperationsPage';
import { SocialMediaPage } from './pages/SocialMediaPage';
import { BacklinksPage } from './pages/BacklinksPage';
import { CompetitorPage } from './pages/CompetitorPage';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { TasksPage } from './pages/TasksPage';
import { ReportsPage } from './pages/ReportsPage';
import { AuditLogPage } from './pages/AuditLogPage';
import { SettingsPage } from './pages/SettingsPage';
import { SocialCallbackPage } from './pages/SocialCallbackPage';
import { FloatingChatbot } from './components/FloatingChatbot';

const ProtectedLayout: React.FC = () => {
  const { user, loading } = useAuth();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const [chatOpen,setChatOpen] = useState(false);
  const {pathname,search} = useLocation();
  const content = React.useRef<HTMLElement>(null);
  React.useLayoutEffect(() => {
    content.current?.scrollTo(0,0);
    setIsDrawerOpen(false);
  },[pathname,search]);
  if (loading) {
    return (
      <div className="flex h-[100dvh] w-screen items-center justify-center bg-[#f8faf8] dark:bg-[#0c100f] text-[#111814] dark:text-[#f2f6f3]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs text-slate-500 dark:text-[#8fa094] font-medium">Loading GrowthPilot...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="gp-shell flex h-[100dvh] bg-[#f8faf8] dark:bg-[#0c100f] overflow-hidden text-[#111814] dark:text-[#f2f6f3] font-sans antialiased">
      {/* Desktop Sidebar (hidden on mobile) */}
      <Sidebar />

      {/* Mobile Slide-Over Drawer */}
      <MobileDrawer isOpen={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} />

      {/* Main App Container */}
      <div className="flex-1 flex flex-col min-w-0 h-[100dvh] overflow-hidden bg-[#f8faf8] dark:bg-[#0c100f] relative">
        <Header onChat={() => setChatOpen(true)} onOpenDrawer={() => setIsDrawerOpen(true)} />

        {/* Dynamic Viewport Scroll Container with bottom padding for mobile bar */}
        <main ref={content} className="flex-1 overflow-y-auto overflow-x-hidden min-h-0 bg-[#f8faf8] dark:bg-[#0c100f] pb-6 overscroll-contain transition-colors duration-200">
          <Outlet />
        </main>

        {/* Mobile Bottom Navigation Bar (hidden on desktop) */}
        <MobileBottomNav
          onOpenDrawer={() => setIsDrawerOpen(true)}
          isDrawerOpen={isDrawerOpen}
        />
      </div>

      {/* Floating AI Chatbot with Mobile Responsive Sheet Mode */}
      <FloatingChatbot isOpen={chatOpen} setIsOpen={setChatOpen} />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Login & OAuth Callback Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/social/callback/:platform" element={<SocialCallbackPage />} />

            {/* Protected Application Routes */}
            <Route element={<ProtectedLayout />}>
              <Route path="/" element={<ExecutiveDashboard />} />
              <Route path="/seo" element={<SeoDashboard />} />
              <Route path="/websites" element={<WebsitesPortfolio />} />
              <Route path="/seo-issues" element={<SeoIssuesPage />} />
              <Route path="/issues" element={<Navigate to="/seo-issues" replace />} />
              <Route path="/paid-media" element={<PaidMediaPage />} />
              <Route path="/content" element={<ContentOperationsPage />} />
              <Route path="/social" element={<SocialMediaPage />} />
              <Route path="/backlinks" element={<BacklinksPage />} />
              <Route path="/competitors" element={<CompetitorPage />} />
              <Route path="/ai-assistant" element={<AiAssistantPage />} />
              <Route path="/tasks" element={<TasksPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/audit-logs" element={<AuditLogPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
