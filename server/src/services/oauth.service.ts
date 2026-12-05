import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { Request } from 'express';
import { UnauthorizedError, ValidationError } from '../utils/errors';

export type OAuthProvider = 'google' | 'github' | 'apple';

export interface OAuthProfile {
  provider: OAuthProvider;
  providerUserId: string;
  email: string;
  emailVerified: boolean;
  name: string;
  avatarUrl?: string;
}

interface OAuthStatePayload {
  provider: OAuthProvider;
  nonce: string;
  mode: 'login' | 'link';
  linkUserId?: string;
  redirectTo?: string;
  clientUrl?: string;
}

const STATE_SECRET = process.env.JWT_SECRET || 'triply-secret-key';

// Single-use short-lived code store so JWTs never appear in callback URLs
const oneTimeCodes = new Map<string, { userId: string; expiresAt: number; mode: 'login' | 'link' }>();

// Cached Apple JWKS public keys
let appleJwksCache: { keys: Array<Record<string, unknown> & { kid: string }>; expiresAt: number } | null = null;

export function isValidProvider(val: string): val is OAuthProvider {
  return val === 'google' || val === 'github' || val === 'apple';
}

export function getConfiguredProviders(): Record<OAuthProvider, boolean> {
  return {
    google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    github: Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET),
    apple: Boolean(
      process.env.APPLE_CLIENT_ID &&
        process.env.APPLE_TEAM_ID &&
        process.env.APPLE_KEY_ID &&
        process.env.APPLE_PRIVATE_KEY
    ),
  };
}

const DEFAULT_PROD_CLIENT_URL = 'https://triply-web-ecru.vercel.app';
const DEFAULT_DEV_CLIENT_URL = 'http://localhost:5173';
const STATIC_ALLOWED_ORIGINS = new Set([
  'http://localhost:5173',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:3000',
  DEFAULT_PROD_CLIENT_URL,
]);

export function parseHttpOrigin(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    return parsed.origin;
  } catch {
    return null;
  }
}

function getEnvConfiguredOrigins(): string[] {
  const combined = [process.env.CLIENT_URL, process.env.CORS_ORIGIN]
    .filter(Boolean)
    .join(',');
  return combined
    .split(',')
    .map(entry => parseHttpOrigin(entry))
    .filter((origin): origin is string => Boolean(origin));
}

export function isAllowedClientOrigin(origin?: string | null): boolean {
  const parsedOrigin = parseHttpOrigin(origin);
  if (!parsedOrigin) return false;
  if (STATIC_ALLOWED_ORIGINS.has(parsedOrigin)) return true;

  try {
    const url = new URL(parsedOrigin);
    if (url.protocol === 'https:' && url.hostname.endsWith('.vercel.app')) {
      return true;
    }
  } catch {
    return false;
  }

  return getEnvConfiguredOrigins().includes(parsedOrigin);
}

export function getClientBaseUrl(req?: Request): string {
  const queryClient = typeof req?.query?.clientUrl === 'string' ? parseHttpOrigin(req.query.clientUrl) : null;
  if (queryClient && isAllowedClientOrigin(queryClient)) {
    return queryClient;
  }

  const refererOrigin = typeof req?.headers?.referer === 'string' ? parseHttpOrigin(req.headers.referer) : null;
  if (refererOrigin && isAllowedClientOrigin(refererOrigin)) {
    return refererOrigin;
  }

  const configured = getEnvConfiguredOrigins();
  if (configured.length > 0) {
    return configured[0];
  }

  return process.env.NODE_ENV === 'production' ? DEFAULT_PROD_CLIENT_URL : DEFAULT_DEV_CLIENT_URL;
}

export function getServerBaseUrl(req: Request): string {
  if (process.env.SERVER_URL) return process.env.SERVER_URL.replace(/\/$/, '');
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const host = req.get('host') || `localhost:${process.env.PORT || 5000}`;
  return `${proto}://${host}`;
}

export function createOAuthState(payload: Omit<OAuthStatePayload, 'nonce'>): string {
  return jwt.sign(
    { ...payload, nonce: crypto.randomBytes(16).toString('hex') },
    STATE_SECRET,
    { expiresIn: '10m' }
  );
}

export function verifyOAuthState(stateToken: string, expectedProvider: OAuthProvider): OAuthStatePayload {
  try {
    const decoded = jwt.verify(stateToken, STATE_SECRET) as OAuthStatePayload;
    if (decoded.provider !== expectedProvider) {
      throw new UnauthorizedError('OAuth state provider mismatch');
    }
    return decoded;
  } catch {
    throw new UnauthorizedError('Invalid or expired OAuth state parameter');
  }
}

export function issueOneTimeExchangeCode(userId: string, mode: 'login' | 'link' = 'login'): string {
  // Prune expired codes occasionally
  const now = Date.now();
  for (const [k, v] of oneTimeCodes.entries()) {
    if (v.expiresAt <= now) oneTimeCodes.delete(k);
  }
  const code = crypto.randomBytes(32).toString('hex');
  oneTimeCodes.set(code, { userId, mode, expiresAt: now + 60_000 });
  return code;
}

export function consumeOneTimeExchangeCode(code: string): { userId: string; mode: 'login' | 'link' } {
  const entry = oneTimeCodes.get(code);
  oneTimeCodes.delete(code);
  if (!entry || entry.expiresAt <= Date.now()) {
    throw new UnauthorizedError('Invalid or expired OAuth exchange code');
  }
  return { userId: entry.userId, mode: entry.mode };
}

export function buildAuthorizeUrl(provider: OAuthProvider, state: string, callbackUrl: string): string {
  const configured = getConfiguredProviders();
  if (!configured[provider]) {
    throw new ValidationError(
      `${provider.charAt(0).toUpperCase() + provider.slice(1)} OAuth is not configured on the server yet.`
    );
  }

  if (provider === 'google') {
    const params = new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      redirect_uri: callbackUrl,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      prompt: 'select_account',
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  if (provider === 'github') {
    const params = new URLSearchParams({
      client_id: process.env.GITHUB_CLIENT_ID!,
      redirect_uri: callbackUrl,
      scope: 'read:user user:email',
      state,
    });
    return `https://github.com/login/oauth/authorize?${params.toString()}`;
  }

  // Apple Sign In requires response_mode=form_post when requesting name or email scope
  const params = new URLSearchParams({
    client_id: process.env.APPLE_CLIENT_ID!,
    redirect_uri: callbackUrl,
    response_type: 'code',
    response_mode: 'form_post',
    scope: 'name email',
    state,
  });
  return `https://appleid.apple.com/auth/authorize?${params.toString()}`;
}

function createAppleClientSecret(): string {
  const teamId = process.env.APPLE_TEAM_ID!;
  const keyId = process.env.APPLE_KEY_ID!;
  const clientId = process.env.APPLE_CLIENT_ID!;
  const privateKey = (process.env.APPLE_PRIVATE_KEY || '').replace(/\\n/g, '\n');

  return jwt.sign({}, privateKey, {
    algorithm: 'ES256',
    expiresIn: '5m',
    issuer: teamId,
    subject: clientId,
    audience: 'https://appleid.apple.com',
    header: { alg: 'ES256', kid: keyId },
  });
}

async function getApplePublicKey(kid: string) {
  if (!appleJwksCache || appleJwksCache.expiresAt <= Date.now()) {
    const res = await fetch('https://appleid.apple.com/auth/keys');
    if (!res.ok) throw new UnauthorizedError('Failed to fetch Apple signing keys');
    const data = (await res.json()) as { keys: Array<Record<string, unknown> & { kid: string }> };
    appleJwksCache = { keys: data.keys || [], expiresAt: Date.now() + 60 * 60 * 1000 };
  }
  const jwk = appleJwksCache.keys.find(k => k.kid === kid);
  if (!jwk) throw new UnauthorizedError('Apple signing key not found');
  return crypto.createPublicKey({ key: jwk as unknown as crypto.JsonWebKey, format: 'jwk' });
}

export async function exchangeCodeForProfile(
  provider: OAuthProvider,
  code: string,
  callbackUrl: string,
  appleUserRaw?: string
): Promise<OAuthProfile> {
  if (provider === 'google') {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: callbackUrl,
        grant_type: 'authorization_code',
      }),
    });
    if (!tokenRes.ok) throw new UnauthorizedError('Google token exchange failed');
    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) throw new UnauthorizedError('Missing Google access token');

    const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (!userRes.ok) throw new UnauthorizedError('Failed to fetch Google profile');
    const profile = (await userRes.json()) as {
      sub?: string;
      email?: string;
      email_verified?: boolean;
      name?: string;
      picture?: string;
    };
    if (!profile.sub || !profile.email || !profile.email_verified) {
      throw new UnauthorizedError('Google account must have a verified email address');
    }

    return {
      provider: 'google',
      providerUserId: profile.sub,
      email: profile.email.toLowerCase(),
      emailVerified: true,
      name: profile.name || profile.email.split('@')[0],
      avatarUrl: profile.picture,
    };
  }

  if (provider === 'github') {
    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: process.env.GITHUB_CLIENT_ID!,
        client_secret: process.env.GITHUB_CLIENT_SECRET!,
        code,
        redirect_uri: callbackUrl,
      }),
    });
    if (!tokenRes.ok) throw new UnauthorizedError('GitHub token exchange failed');
    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) throw new UnauthorizedError('Missing GitHub access token');

    const headers = {
      Authorization: `Bearer ${tokenData.access_token}`,
      'User-Agent': 'TRIPLY-OAuth/1.0',
      Accept: 'application/vnd.github+json',
    };
    const [userRes, emailsRes] = await Promise.all([
      fetch('https://api.github.com/user', { headers }),
      fetch('https://api.github.com/user/emails', { headers }),
    ]);
    if (!userRes.ok) throw new UnauthorizedError('Failed to fetch GitHub profile');

    const ghUser = (await userRes.json()) as {
      id?: number;
      login?: string;
      name?: string;
      avatar_url?: string;
    };
    const ghEmails = emailsRes.ok
      ? ((await emailsRes.json()) as Array<{ email: string; primary: boolean; verified: boolean }>)
      : [];

    const verifiedPrimary =
      ghEmails.find(e => e.primary && e.verified) || ghEmails.find(e => e.verified);
    if (!ghUser.id || !verifiedPrimary) {
      throw new UnauthorizedError('GitHub account must have a verified primary email address');
    }

    return {
      provider: 'github',
      providerUserId: String(ghUser.id),
      email: verifiedPrimary.email.toLowerCase(),
      emailVerified: true,
      name: ghUser.name || ghUser.login || verifiedPrimary.email.split('@')[0],
      avatarUrl: ghUser.avatar_url,
    };
  }

  // Apple Sign In
  const clientSecret = createAppleClientSecret();
  const tokenRes = await fetch('https://appleid.apple.com/auth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.APPLE_CLIENT_ID!,
      client_secret: clientSecret,
      code,
      grant_type: 'authorization_code',
      redirect_uri: callbackUrl,
    }),
  });
  if (!tokenRes.ok) throw new UnauthorizedError('Apple token exchange failed');
  const tokenData = (await tokenRes.json()) as { id_token?: string };
  if (!tokenData.id_token) throw new UnauthorizedError('Missing Apple id_token');

  const decodedComplete = jwt.decode(tokenData.id_token, { complete: true }) as {
    header?: { kid?: string };
  } | null;
  const kid = decodedComplete?.header?.kid;
  if (!kid) throw new UnauthorizedError('Invalid Apple id_token header');

  const publicKey = await getApplePublicKey(kid);
  const claims = jwt.verify(tokenData.id_token, publicKey, {
    algorithms: ['RS256'],
    issuer: 'https://appleid.apple.com',
    audience: process.env.APPLE_CLIENT_ID!,
  }) as { sub?: string; email?: string; email_verified?: boolean | string };

  const emailVerified = claims.email_verified === true || claims.email_verified === 'true';
  if (!claims.sub || !claims.email || !emailVerified) {
    throw new UnauthorizedError('Apple account must provide a verified email address');
  }

  let parsedName = '';
  if (appleUserRaw) {
    try {
      const parsed = JSON.parse(appleUserRaw) as {
        name?: { firstName?: string; lastName?: string };
      };
      parsedName = [parsed.name?.firstName, parsed.name?.lastName].filter(Boolean).join(' ').trim();
    } catch {
      // Ignore malformed Apple user JSON
    }
  }

  return {
    provider: 'apple',
    providerUserId: claims.sub,
    email: claims.email.toLowerCase(),
    emailVerified: true,
    name: parsedName || claims.email.split('@')[0],
  };
}
