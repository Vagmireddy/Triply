import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from './redux';
import { setDisplayCurrency } from '../store/slices/currencySlice';
import { fetchMe } from '../store/slices/authSlice';
import { userAPI } from '../services/api';
import { convertCurrencyAmount, formatCurrency } from '../utils';

/**
 * Global currency conversion & formatting hook synced with user.preferredCurrency and live FX rates.
 */
export function useCurrency() {
  const dispatch = useAppDispatch();
  const { displayCurrency, rates, source } = useAppSelector(state => state.currency);
  const { isAuthenticated } = useAppSelector(state => state.auth);

  const convert = useCallback(
    (amount: number, fromCurrency = 'USD', toCurrency = displayCurrency) =>
      convertCurrencyAmount(amount, fromCurrency, toCurrency, rates),
    [displayCurrency, rates]
  );

  const format = useCallback(
    (amount: number, fromCurrency = 'USD', toCurrency = displayCurrency) => {
      const converted = convertCurrencyAmount(amount, fromCurrency, toCurrency, rates);
      return formatCurrency(converted, toCurrency);
    },
    [displayCurrency, rates]
  );

  const changeCurrency = useCallback(
    async (newCurrency: string) => {
      dispatch(setDisplayCurrency(newCurrency));
      if (isAuthenticated) {
        try {
          await userAPI.updateMe({ preferredCurrency: newCurrency });
          dispatch(fetchMe());
        } catch {
          // Ignore transient update failure; local currency still applies immediately
        }
      }
    },
    [dispatch, isAuthenticated]
  );

  return {
    currency: displayCurrency,
    rates,
    source,
    convert,
    format,
    changeCurrency,
  };
}
