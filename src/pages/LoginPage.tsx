import { Navigate } from 'react-router-dom';
import { API_BASE_URL } from '@/lib/axios';
import { useAuthReady, useIsAuthenticated } from '@/stores/authStore';
import { Logo } from '@/components/Logo';

export default function LoginPage() {
  const ready = useAuthReady();
  const loggedIn = useIsAuthenticated();

  if (ready && loggedIn) {
    return <Navigate to="/" replace />;
  }

  const handleKakao = () => {
    window.location.href = `${API_BASE_URL}/api/oauth/authorize/kakao`;
  };

  const handleGoogle = () => {
    window.location.href = `${API_BASE_URL}/api/oauth/authorize/google`;
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-3.5rem)] max-w-md flex-col items-center justify-center px-6 py-12">
      <div className="mb-10 text-center">
        <div className="mb-3 flex justify-center">
          <Logo size={64} className="shadow-glow-team rounded-2xl" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Catchmate</h1>
        <p className="mt-2 text-sm text-slate-500">
          스포츠 팬들을 위한 직관 메이트 매칭 서비스
        </p>
      </div>
      <div className="flex w-full flex-col gap-3">
        <button
          onClick={handleKakao}
          className="btn relative h-12 bg-[#FEE500] text-base text-slate-900 hover:bg-[#FDE100]"
        >
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            className="absolute left-5 h-[22px] w-[22px]"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M12 3C7.029 3 3 6.134 3 10c0 2.502 1.587 4.683 3.93 6.012L5.66 20.14l4.697-3.13c.532.052 1.077.078 1.643.078 4.971 0 9-3.134 9-7s-4.029-7-9-7z" />
          </svg>
          카카오로 로그인
        </button>
        <button
          onClick={handleGoogle}
          className="btn relative h-12 border border-slate-200 bg-white text-base text-slate-900 shadow-sm hover:bg-slate-50"
        >
          <img 
            src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" 
            alt="Google" 
            className="absolute left-5 h-[22px] w-[22px]" 
          />
          구글로 로그인
        </button>
      </div>
    </div>
  );
}
