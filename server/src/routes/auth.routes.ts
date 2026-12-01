import { Router } from 'express';
import { register, login, refresh, forgotPassword, resetPassword, logout } from '../controllers/auth.controller';
import {
  getOAuthProviders,
  startOAuthRedirect,
  handleOAuthCallback,
  exchangeOAuthCode,
  unlinkOAuthProvider,
} from '../controllers/oauth.controller';
import { validate } from '../middleware/validate';
import { registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema } from '../validators';
import { authenticate } from '../middleware/auth';

const router = Router();
router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/refresh', refresh);
router.post('/forgot-password', validate(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', validate(resetPasswordSchema), resetPassword);
router.post('/logout', authenticate, logout);

// Multi-provider OAuth redirect flow (Google, GitHub, Apple)
router.get('/providers', getOAuthProviders);
router.post('/oauth/exchange', exchangeOAuthCode);
router.get('/oauth/:provider', startOAuthRedirect);
router.get('/oauth/:provider/callback', handleOAuthCallback);
router.post('/oauth/:provider/callback', handleOAuthCallback);
router.delete('/oauth/:provider', authenticate, unlinkOAuthProvider);

export default router;
