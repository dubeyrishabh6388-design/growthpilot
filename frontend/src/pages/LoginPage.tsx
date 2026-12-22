import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Compass,
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  Loader2,
  TrendingUp,
  Target,
  Zap,
  ShieldCheck,
  CheckCircle2,
  BarChart3,
  Sparkles,
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login, user } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberSession, setRememberSession] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // If already logged in, redirect to dashboard
  useEffect(() => {
    if (user) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please provide both email and password.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await login(email, password, rememberSession);
      navigate('/', { replace: true });
    } catch (err: any) {
      setError(err.message || 'Invalid credentials. Please verify your email and password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen min-h-[100dvh] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] w-full flex bg-white text-[#111814] font-sans antialiased">
      {/* =========================================================================
          LEFT SIDE: EXACT 50% WIDTH (50-50 SPLIT)
          Rich Enterprise Brand Highlights & Live Platform Telemetry
      ========================================================================= */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-8 sm:p-10 lg:p-14 xl:p-16 dark:bg-none dark:bg-[#0c100f] bg-gradient-to-br from-[#f3f8f5] via-[#edf4ef] to-[#e4ede7] border-b md:border-b-0 md:border-r border-[#d8e2da] relative overflow-hidden">
        {/* Soft background ambient blurs */}
        <div className="absolute -top-20 -left-20 w-80 h-80 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -right-20 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Top Header / Branding */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-11 h-11 rounded-2xl bg-gradient-to-tr from-orange-500 via-amber-500 to-orange-600 text-white shadow-md shadow-orange-500/25">
              <Compass className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-black tracking-tight text-[#111814]">
                  Growth<span className="text-orange-500">Pilot</span>
                </span>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-orange-500/10 text-orange-600 border border-orange-500/20">
                  AI OS
                </span>
              </div>
              <span className="text-[11px] font-medium text-[#55635a]">
                Autonomous Marketing & Growth Platform
              </span>
            </div>
          </div>

          <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/80 border border-[#d8e2da] text-[11px] font-semibold text-[#3b4b40] shadow-2xs backdrop-blur-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Systems Operational</span>
          </div>
        </div>

        {/* Center: Hero Pitch & Live Visual Preview */}
        <div className="relative z-10 my-auto py-8 sm:py-10 space-y-6 max-w-lg">
          {/* Main Headline */}
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-600 text-xs font-bold tracking-wide">
              <Zap className="w-3.5 h-3.5" />
              <span>Real-Time Market & SEO Intelligence</span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-[#111814] leading-[1.2]">
              The autonomous growth engine for data-driven teams.
            </h1>

            <p className="text-xs sm:text-sm text-[#55635a] leading-relaxed">
              Consolidate competitor vulnerability audits, keyword gap discovery, full-site telemetry, and automated campaign workflows in one unified cockpit.
            </p>
          </div>

          {/* Interactive Miniature Telemetry Card */}
          <div className="p-5 rounded-2xl bg-white/90 border border-[#d8e2da] shadow-sm space-y-4 backdrop-blur-xs">
            <div className="flex items-center justify-between border-b border-[#edf2ee] pb-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-orange-50 text-orange-600">
                  <BarChart3 className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-[#111814]">Live Performance Signals</span>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                +24.8% This Month
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-[#f8faf8] border border-[#e5ebe6]">
                <span className="block text-[11px] text-[#55635a] font-medium">Organic Traffic Reach</span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-lg font-extrabold text-[#111814]">142.8k</span>
                  <span className="text-[10px] font-bold text-emerald-600 flex items-center">
                    <TrendingUp className="w-3 h-3 mr-0.5" /> +18.4%
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#f8faf8] border border-[#e5ebe6]">
                <span className="block text-[11px] text-[#55635a] font-medium">Competitor Gaps Identified</span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-lg font-extrabold text-[#111814]">38 Gaps</span>
                  <span className="text-[10px] font-bold text-orange-600 flex items-center">
                    <Target className="w-3 h-3 mr-0.5" /> Actionable
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-[#55635a]">
              <Sparkles className="w-3.5 h-3.5 text-orange-500 shrink-0" />
              <span>AI Neural Engine actively auditing live competitor domains & rankings.</span>
            </div>
          </div>

          {/* Value Highlights Grid */}
          <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs">
            <div className="flex items-center gap-2 text-[#3b4b40] font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Dynamic Rival Discovery</span>
            </div>
            <div className="flex items-center gap-2 text-[#3b4b40] font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Automated Studio Drafts</span>
            </div>
            <div className="flex items-center gap-2 text-[#3b4b40] font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Socket-Level SSRF Safety</span>
            </div>
            <div className="flex items-center gap-2 text-[#3b4b40] font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Multi-Tenant Vault</span>
            </div>
          </div>
        </div>

        {/* Bottom Trust & Compliance Footer */}
        <div className="relative z-10 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#55635a] border-t border-[#d8e2da]/70">
          <div className="flex items-center gap-1.5 font-medium">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Enterprise Grade Security &bull; Encrypted Sessions</span>
          </div>
          <div>&copy; {new Date().getFullYear()} GrowthPilot Inc.</div>
        </div>
      </div>

      {/* =========================================================================
          RIGHT SIDE: EXACT 50% WIDTH (50-50 SPLIT)
          Elevated, Clean & Beautiful Sign In Experience
      ========================================================================= */}
      <div className="w-full min-w-0 lg:w-1/2 flex flex-col items-center px-4 py-5 sm:px-8 lg:p-14 xl:p-16 bg-white">
        <div className="w-full max-w-[420px] my-auto space-y-5 lg:space-y-6">
          <div className="lg:hidden flex items-center gap-3">
            <span className="grid place-items-center w-10 h-10 rounded-xl bg-orange-600 text-white">
              <Compass className="w-6 h-6" aria-hidden="true" />
            </span>
            <span className="text-[22px] font-black tracking-tight">Growth<span className="text-orange-600 dark:text-orange-400">Pilot</span></span>
          </div>
          <div className="space-y-2">
            <h2 className="text-[24px] sm:text-3xl font-extrabold tracking-tight text-[#111814]">
              Sign in to your account
            </h2>
            <p className="hidden lg:block text-sm text-[#55635a]">
              Enter your credentials below to access your workspace.
            </p>
          </div>

          {/* Clean Card Framing */}
          <div className="p-4 sm:p-7 lg:p-8 rounded-3xl bg-white border border-[#dce5dc] shadow-[0_8px_30px_rgb(0,0,0,0.04)] space-y-5">
            {/* Error Message */}
            {error && (
              <div role="alert" className="break-words p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-800">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span className="leading-relaxed font-semibold">{error}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email Field */}
              <div>
                <label htmlFor="login-email" className="block text-[14px] font-semibold text-[#111814] mb-1.5">
                  Email address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#55635a]">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    id="login-email" name="email" type="email" autoCapitalize="none" spellCheck={false} enterKeyHint="next"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    autoComplete="email"
                    required
                    className="w-full min-w-0 h-[48px] pl-10 pr-4 bg-[#f8faf8] border border-[#d6e0d8] rounded-xl text-[16px] text-[#111814] placeholder-[#65736a] focus:outline-none focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition shadow-xs"
                  />
                </div>
              </div>

              {/* Password Field */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="login-password" className="block text-[14px] font-semibold text-[#111814]">
                    Password
                  </label>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#55635a]">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    id="login-password" name="password" enterKeyHint="go" type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    autoComplete="current-password"
                    required
                    className="w-full min-w-0 h-[48px] pl-10 pr-[46px] bg-[#f8faf8] border border-[#d6e0d8] rounded-xl text-[16px] text-[#111814] placeholder-[#65736a] focus:outline-none focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition shadow-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 w-[44px] flex justify-center items-center text-[#55635a] hover:text-[#111814] transition cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Remember Session Option */}
              <div className="flex items-center justify-between text-[14px]">
                <label className="flex min-h-[44px] items-center gap-2 text-[#55635a] cursor-pointer hover:text-[#111814] transition select-none">
                  <input
                    type="checkbox"
                    checked={rememberSession}
                    onChange={(e) => setRememberSession(e.target.checked)}
                    className="rounded border-[#d6e0d8] text-orange-500 focus:ring-orange-500 cursor-pointer w-[18px] h-[18px] accent-orange-700"
                  />
                  <span className="font-medium">Remember this device</span>
                </label>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full h-[48px] mt-2 flex items-center justify-center gap-2 rounded-xl bg-orange-700 hover:bg-orange-800 active:scale-[0.99] text-white text-[16px] font-bold shadow-md shadow-orange-500/25 transition disabled:opacity-50 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Secure Environment Note */}
          <div className="hidden lg:flex items-center justify-center gap-2 text-xs text-[#55635a]">
            <Lock className="w-3.5 h-3.5" />
            <span>GrowthPilot &bull; Secure sign-in</span>
          </div>
        </div>
      </div>
    </div>
  );
};