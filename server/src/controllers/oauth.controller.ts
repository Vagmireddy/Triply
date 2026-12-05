import { Request, Response, NextFunction } from 'express';
import prisma from '../config/database';
import { generateTokens, verifyAccessToken } from '../utils/jwt';
import { success } from '../utils/response';
import { ConflictError, UnauthorizedError, ValidationError } from '../utils/errors';
import { AuthRequest } from '../middleware/auth';
import {
  buildAuthorizeUrl,
  consumeOneTimeExchangeCode,
  createOAuthState,
  exchangeCodeForProfile,
  getClientBaseUrl,
  getConfiguredProviders,
  getServerBaseUrl,
  isValidProvider,
  issueOneTimeExchangeCode,
  verifyOAuthState,
} from '../services/oauth.service';

export const getOAuthProviders = (_req: Request, res: Response) => {
  res.json(success({ providers: getConfiguredProviders() }));
};

export const startOAuthRedirect = (req: Request, res: Response, next: NextFunction) => {
  try {
    const provider = req.params.provider?.toLowerCase();
    if (!provider || !isValidProvider(provider)) {
      throw new ValidationError('Unsupported OAuth provider');
    }

    const redirectTo = typeof req.query.redirect === 'string' ? req.query.redirect : '/dashboard';
    let mode: 'login' | 'link' = 'login';
    let linkUserId: string | undefined;

    // Allow authenticated user to link another provider via short-lived query token
    if (typeof req.query.linkToken === 'string' && req.query.linkToken) {
      try {
        const payload = verifyAccessToken(req.query.linkToken);
        mode = 'link';
        linkUserId = payload.userId;
      } catch {
        throw new UnauthorizedError('Invalid link session');
      }
    }

    const callbackUrl = `${getServerBaseUrl(req)}/api/auth/oauth/${provider}/callback`;
    const clientUrl = getClientBaseUrl(req);
    const state = createOAuthState({ provider, mode, linkUserId, redirectTo, clientUrl });
    const url = buildAuthorizeUrl(provider, state, callbackUrl);

    res.redirect(url);
  } catch (err) {
    // Redirect cleanly to frontend with readable error message if not yet configured
    const clientUrl = getClientBaseUrl(req);
    const message = err instanceof Error ? err.message : 'Unable to start sign in';
    if (req.headers.accept?.includes('application/json')) {
      return next(err);
    }
    res.redirect(`${clientUrl}/login?oauth_error=${encodeURIComponent(message)}`);
  }
};

export const handleOAuthCallback = async (req: Request, res: Response) => {
  let clientUrl = getClientBaseUrl(req);
  const providerParam = req.params.provider?.toLowerCase();

  try {
    if (!providerParam || !isValidProvider(providerParam)) {
      throw new ValidationError('Unsupported OAuth provider');
    }

    // Apple sends parameters in POST body (form_post); Google & GitHub send in query
    const params = req.method === 'POST' ? req.body : req.query;
    const providerError = params.error as string | undefined;
    if (providerError) {
      const desc = (params.error_description as string) || `Cancelled ${providerParam} sign in`;
      return res.redirect(`${clientUrl}/login?oauth_error=${encodeURIComponent(desc)}`);
    }

    const code = params.code as string | undefined;
    const stateToken = params.state as string | undefined;
    const appleUserRaw = params.user as string | undefined;

    if (!code || !stateToken) {
      throw new UnauthorizedError('Missing authorization code or state');
    }

    const state = verifyOAuthState(stateToken, providerParam);
    if (state.clientUrl) {
      clientUrl = state.clientUrl;
    }
    const callbackUrl = `${getServerBaseUrl(req)}/api/auth/oauth/${providerParam}/callback`;
    const profile = await exchangeCodeForProfile(providerParam, code, callbackUrl, appleUserRaw);

    let targetUserId: string;

    if (state.mode === 'link' && state.linkUserId) {
      // Linking another OAuth provider to currently signed-in account
      const existingLink = await prisma.oAuthAccount.findUnique({
        where: {
          provider_providerUserId: {
            provider: profile.provider,
            providerUserId: profile.providerUserId,
          },
        },
      });
      if (existingLink && existingLink.userId !== state.linkUserId) {
        throw new ConflictError(`This ${providerParam} account is already linked to another user.`);
      }
      if (!existingLink) {
        await prisma.oAuthAccount.create({
          data: {
            userId: state.linkUserId,
            provider: profile.provider,
            providerUserId: profile.providerUserId,
            email: profile.email,
          },
        });
      }
      targetUserId = state.linkUserId;
    } else {
      // Standard sign-in or auto-register
      const existingAccount = await prisma.oAuthAccount.findUnique({
        where: {
          provider_providerUserId: {
            provider: profile.provider,
            providerUserId: profile.providerUserId,
          },
        },
      });

      if (existingAccount) {
        targetUserId = existingAccount.userId;
      } else {
        // Check if an account already exists with this verified email -> link safely
        const existingUser = await prisma.user.findUnique({
          where: { email: profile.email },
        });

        if (existingUser) {
          await prisma.oAuthAccount.create({
            data: {
              userId: existingUser.id,
              provider: profile.provider,
              providerUserId: profile.providerUserId,
              email: profile.email,
            },
          });
          if (!existingUser.profileImage && profile.avatarUrl) {
            await prisma.user.update({
              where: { id: existingUser.id },
              data: { profileImage: profile.avatarUrl },
            });
          }
          targetUserId = existingUser.id;
        } else {
          const created = await prisma.user.create({
            data: {
              name: profile.name,
              email: profile.email,
              profileImage: profile.avatarUrl,
              oauthAccounts: {
                create: {
                  provider: profile.provider,
                  providerUserId: profile.providerUserId,
                  email: profile.email,
                },
              },
            },
          });
          targetUserId = created.id;
        }
      }
    }

    const oneTimeCode = issueOneTimeExchangeCode(targetUserId, state.mode);
    const redirectPath = state.mode === 'link' ? '/profile?linked=' + providerParam : (state.redirectTo || '/dashboard');
    return res.redirect(
      `${clientUrl}/oauth/callback?code=${encodeURIComponent(oneTimeCode)}&redirect=${encodeURIComponent(redirectPath)}`
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Social authentication failed';
    return res.redirect(`${clientUrl}/login?oauth_error=${encodeURIComponent(message)}`);
  }
};

export const exchangeOAuthCode = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { code } = req.body as { code?: string };
    if (!code) throw new ValidationError('OAuth exchange code is required');

    const { userId, mode } = consumeOneTimeExchangeCode(code);
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        profileImage: true,
        preferredCurrency: true,
        createdAt: true,
        oauthAccounts: { select: { provider: true, email: true, createdAt: true } },
      },
    });
    if (!user) throw new UnauthorizedError('User not found');

    const tokens = generateTokens(user.id);
    const { oauthAccounts, ...safeUser } = user;
    res.json(
      success(
        {
          user: { ...safeUser, authProviders: oauthAccounts.map(a => a.provider) },
          mode,
          ...tokens,
        },
        'OAuth sign-in successful'
      )
    );
  } catch (err) {
    next(err);
  }
};

export const unlinkOAuthProvider = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const provider = req.params.provider?.toLowerCase();
    if (!provider || !isValidProvider(provider)) {
      throw new ValidationError('Invalid provider');
    }

    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: { oauthAccounts: true },
    });
    if (!user) throw new UnauthorizedError('User not found');

    const otherMethodsCount =
      (user.passwordHash ? 1 : 0) +
      user.oauthAccounts.filter(a => a.provider !== provider).length;

    if (otherMethodsCount === 0) {
      throw new ValidationError('Set a password before unlinking your only sign-in method.');
    }

    await prisma.oAuthAccount.deleteMany({
      where: { userId: req.userId!, provider },
    });

    res.json(success(null, `${provider} unlinked successfully`));
  } catch (err) {
    next(err);
  }
};
