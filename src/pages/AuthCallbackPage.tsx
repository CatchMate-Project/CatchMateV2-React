import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth } from '@/stores/authStore';
import { toast } from '@/stores/toastStore';
import { Logo } from '@/components/Logo';

export default function AuthCallbackPage() {
  const navigate = useNavigate();
  const processed = useRef(false);

  useEffect(() => {
    // StrictMode double-invokes effects in dev; the first run consumes the URL
    // params via replaceState, so we must guard against a second run.
    if (processed.current) return;
    processed.current = true;

    const params = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    
    const accessToken = params.get('access_token') || hashParams.get('access_token');
    const signupToken = params.get('signup_token') || hashParams.get('signup_token');

    if (signupToken) {
      window.history.replaceState({}, '', '/signup');
      const nextParams = new URLSearchParams();
      nextParams.set('signup_token', signupToken);
      navigate(`/signup?${nextParams.toString()}`, { replace: true });
      return;
    }

    if (!accessToken) {
      toast.error('로그인 정보를 받지 못했습니다.');
      navigate('/login', { replace: true });
      return;
    }

    auth.setAccessToken(accessToken);
    auth.setReady();
    window.history.replaceState({}, '', '/auth/callback');
    navigate('/', { replace: true });
  }, [navigate]);

  return (
    <div className="mx-auto flex min-h-[calc(100vh-3.5rem)] max-w-md flex-col items-center justify-center px-6 py-12">
      <div className="text-center">
        <div className="mb-3 flex justify-center">
          <Logo size={56} className="shadow-glow-team rounded-2xl animate-pulse" />
        </div>
        <p className="text-sm text-slate-500">로그인 처리 중...</p>
      </div>
    </div>
  );
}
