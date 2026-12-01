import { useEffect, useState } from 'react';
import { Info } from 'lucide-react';
import { authAPI, getOAuthRedirectUrl } from '../../services/api';

type Provider = 'google' | 'github' | 'apple';

interface OAuthButtonsProps {
  mode?: 'login' | 'register';
  redirectTo?: string;
}

const PROVIDER_ENV_HINTS: Record<Provider, string> = {
  google: 'Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to server/.env to enable Google Sign-In.',
  github: 'Add GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET to server/.env to enable GitHub Sign-In.',
  apple: 'Add APPLE_CLIENT_ID, APPLE_TEAM_ID, APPLE_KEY_ID and APPLE_PRIVATE_KEY to server/.env to enable Apple Sign-In.',
};

export default function OAuthButtons({ mode = 'login', redirectTo = '/dashboard' }: OAuthButtonsProps) {
  const [providers, setProviders] = useState<Record<Provider, boolean> | null>(null);
  const [setupHint, setSetupHint] = useState<string | null>(null);

  useEffect(() => {
    authAPI
      .getProviders()
      .then(res => setProviders(res.data.data?.providers || null))
      .catch(() => setProviders(null));
  }, []);

  const handleClick = (provider: Provider) => {
    setSetupHint(null);
    if (providers && !providers[provider]) {
      setSetupHint(PROVIDER_ENV_HINTS[provider]);
      return;
    }
    window.location.href = getOAuthRedirectUrl(provider, redirectTo);
  };

  const verb = mode === 'register' ? 'Sign up' : 'Continue';

  return (
    <div className="space-y-3">
      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-gray-200" />
        <span className="flex-shrink mx-3 text-xs font-body text-text-secondary">
          Or {verb.toLowerCase()} with
        </span>
        <div className="flex-grow border-t border-gray-200" />
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {/* Google */}
        <button
          type="button"
          onClick={() => handleClick('google')}
          className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-gray-200 bg-white hover:bg-offwhite hover:border-navy/30 text-xs font-body font-semibold text-navy transition-all shadow-sm"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
            />
          </svg>
          <span>Google</span>
        </button>

        {/* GitHub */}
        <button
          type="button"
          onClick={() => handleClick('github')}
          className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-gray-200 bg-white hover:bg-offwhite hover:border-navy/30 text-xs font-body font-semibold text-navy transition-all shadow-sm"
        >
          <svg className="w-4 h-4 fill-current text-navy" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
            />
          </svg>
          <span>GitHub</span>
        </button>

        {/* Apple */}
        <button
          type="button"
          onClick={() => handleClick('apple')}
          className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-navy bg-navy hover:bg-navy-700 text-xs font-body font-semibold text-white transition-all shadow-sm"
        >
          <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
          </svg>
          <span>Apple</span>
        </button>
      </div>

      {setupHint && (
        <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-navy flex items-start gap-2 font-body">
          <Info className="w-4 h-4 text-blue-primary flex-shrink-0 mt-0.5" />
          <span>{setupHint}</span>
        </div>
      )}
    </div>
  );
}
