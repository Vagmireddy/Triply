import { Router, Request, Response } from 'express';
import { success } from '../utils/response';

const router = Router();

const FALLBACK_RATES: Record<string, number> = {
  USD: 1,
  INR: 85.0,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 152.0,
  AUD: 1.54,
  CAD: 1.4,
  SGD: 1.34,
};

let cachedRates: { rates: Record<string, number>; source: 'live' | 'fallback'; expiresAt: number } | null = null;

router.get('/rates', async (_req: Request, res: Response) => {
  if (cachedRates && cachedRates.expiresAt > Date.now()) {
    return res.json(success({ base: 'USD', rates: cachedRates.rates, source: cachedRates.source }));
  }

  try {
    const fxRes = await fetch('https://open.er-api.com/v6/latest/USD');
    if (fxRes.ok) {
      const data = (await fxRes.json()) as { result?: string; rates?: Record<string, number> };
      if (data.result === 'success' && data.rates) {
        const filtered: Record<string, number> = { USD: 1 };
        for (const code of Object.keys(FALLBACK_RATES)) {
          if (typeof data.rates[code] === 'number') {
            filtered[code] = data.rates[code];
          } else {
            filtered[code] = FALLBACK_RATES[code];
          }
        }
        cachedRates = {
          rates: filtered,
          source: 'live',
          expiresAt: Date.now() + 6 * 60 * 60 * 1000,
        };
        return res.json(success({ base: 'USD', rates: filtered, source: 'live' }));
      }
    }
  } catch {
    // Fallback safely to static rates
  }

  cachedRates = {
    rates: FALLBACK_RATES,
    source: 'fallback',
    expiresAt: Date.now() + 30 * 60 * 1000,
  };
  return res.json(success({ base: 'USD', rates: FALLBACK_RATES, source: 'fallback' }));
});

export default router;
