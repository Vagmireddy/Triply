import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { useAppDispatch } from '../../hooks/redux';
import { completeOAuthLogin, fetchMe } from '../../store/slices/authSlice';
import Spinner from '../../components/common/Spinner';

export default function OAuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const ranRef = useRef(false);

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;

    const code = searchParams.get('code');
    const redirect = searchParams.get('redirect') || '/dashboard';

    if (!code) {
      setError('Missing OAuth exchange code.');
      return;
    }

    dispatch(completeOAuthLogin(code))
      .then(async res => {
        if (completeOAuthLogin.fulfilled.match(res)) {
          await dispatch(fetchMe());
          navigate(redirect, { replace: true });
        } else {
          setError((res.payload as string) || 'Sign-in could not be completed.');
        }
      })
      .catch(() => setError('Unexpected error completing sign-in.'));
  }, [dispatch, navigate, searchParams]);

  return (
    <div className="bg-white rounded-2xl shadow-card border border-gray-100 p-8 text-center space-y-4">
      {error ? (
        <>
          <div className="w-12 h-12 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h1 className="font-heading font-bold text-xl text-navy">Sign-In Failed</h1>
          <p className="text-sm font-body text-text-secondary">{error}</p>
          <Link to="/login" className="btn-primary inline-flex mt-2">
            Back to Login
          </Link>
        </>
      ) : (
        <>
          <Spinner size="lg" className="mx-auto" />
          <h1 className="font-heading font-bold text-xl text-navy">Completing Sign-In...</h1>
          <p className="text-sm font-body text-text-secondary">
            Securing your TRIPLY session, just a moment.
          </p>
        </>
      )}
    </div>
  );
}
