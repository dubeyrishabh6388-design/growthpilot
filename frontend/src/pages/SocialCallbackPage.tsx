import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { api } from '../services/apiClient';
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

export const SocialCallbackPage: React.FC = () => {
  const { platform } = useParams<{ platform: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [status, setStatus] = useState<'processing' | 'success' | 'error'>('processing');
  const [message, setMessage] = useState<string>('Exchanging authorization code with provider...');

  useEffect(() => {
    async function completeOAuth() {
      const code = searchParams.get('code');
      const state = searchParams.get('state');
      const error = searchParams.get('error');
      const errorDescription = searchParams.get('error_description');

      if (error) {
        setStatus('error');
        setMessage(errorDescription || `Provider returned error: ${error}`);
        return;
      }

      if (!code || !state || !platform) {
        setStatus('error');
        setMessage('Missing code, state, or platform parameter in callback URL.');
        return;
      }

      try {
        console.log(`[SocialCallback] Completing OAuth for ${platform}...`);
        await api.callbackSocialOAuth(platform, code, state);
        setStatus('success');
        setMessage(`Successfully linked ${platform.toUpperCase()} account!`);

        // Notify parent window if opened as popup
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage(
            {
              type: 'SOCIAL_AUTH_SUCCESS',
              platform: platform.toUpperCase(),
            },
            '*'
          );
          setTimeout(() => {
            window.close();
          }, 1500);
        } else {
          setTimeout(() => {
            navigate('/social');
          }, 2000);
        }
      } catch (err: any) {
        console.error('[SocialCallback] Failed:', err);
        setStatus('error');
        setMessage(err.message || 'Failed to complete OAuth token exchange.');
      }
    }

    completeOAuth();
  }, [platform, searchParams, navigate]);

  return (
    <div className="min-h-screen bg-[#f8faf8] flex items-center justify-center p-6 font-sans">
      <div className="max-w-md w-full bg-white border border-[#dce5dc] rounded-3xl p-8 shadow-xl text-center space-y-4">
        {status === 'processing' && (
          <>
            <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center mx-auto">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
            <h2 className="text-lg font-bold text-[#111814]">
              Connecting {platform ? platform.toUpperCase() : 'Social Account'}
            </h2>
            <p className="text-xs text-[#55635a]">{message}</p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-bold text-[#111814]">Connection Verified</h2>
            <p className="text-xs text-emerald-700 font-medium">{message}</p>
            <p className="text-[11px] text-[#55635a]">
              {window.opener ? 'This popup window will close automatically...' : 'Redirecting to your social dashboard...'}
            </p>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-bold text-[#111814]">Authorization Failed</h2>
            <p className="text-xs text-rose-700 font-medium">{message}</p>
            <div className="pt-2">
              <button
                onClick={() => (window.opener ? window.close() : navigate('/social'))}
                className="px-5 py-2 bg-[#111814] text-white rounded-full text-xs font-semibold hover:bg-black transition-all"
              >
                {window.opener ? 'Close Window' : 'Back to Social Hub'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
