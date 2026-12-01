import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { currencyAPI } from '../../services/api';
import { DEFAULT_FX_RATES } from '../../utils';
import { fetchMe, loginUser, registerUser, logout } from './authSlice';

interface CurrencyState {
  displayCurrency: string;
  rates: Record<string, number>;
  source: 'live' | 'fallback';
  loading: boolean;
}

const savedCurrency =
  typeof window !== 'undefined' ? localStorage.getItem('triply_currency') || 'USD' : 'USD';

const initialState: CurrencyState = {
  displayCurrency: savedCurrency,
  rates: DEFAULT_FX_RATES,
  source: 'fallback',
  loading: false,
};

export const fetchExchangeRates = createAsyncThunk('currency/fetchRates', async () => {
  const res = await currencyAPI.getRates();
  return res.data.data as { base: string; rates: Record<string, number>; source: 'live' | 'fallback' };
});

const currencySlice = createSlice({
  name: 'currency',
  initialState,
  reducers: {
    setDisplayCurrency(state, action: PayloadAction<string>) {
      state.displayCurrency = action.payload || 'USD';
      if (typeof window !== 'undefined') {
        localStorage.setItem('triply_currency', state.displayCurrency);
      }
    },
  },
  extraReducers: builder => {
    builder.addCase(fetchExchangeRates.pending, state => {
      state.loading = true;
    });
    builder.addCase(fetchExchangeRates.fulfilled, (state, action) => {
      state.loading = false;
      if (action.payload?.rates) state.rates = action.payload.rates;
      if (action.payload?.source) state.source = action.payload.source;
    });
    builder.addCase(fetchExchangeRates.rejected, state => {
      state.loading = false;
    });

    builder.addCase(fetchMe.fulfilled, (state, action) => {
      const pref = action.payload?.preferredCurrency;
      if (pref) {
        state.displayCurrency = pref;
        localStorage.setItem('triply_currency', pref);
      }
    });
    builder.addCase(loginUser.fulfilled, (state, action) => {
      const pref = action.payload?.user?.preferredCurrency;
      if (pref) {
        state.displayCurrency = pref;
        localStorage.setItem('triply_currency', pref);
      }
    });
    builder.addCase(registerUser.fulfilled, (state, action) => {
      const pref = action.payload?.user?.preferredCurrency;
      if (pref) {
        state.displayCurrency = pref;
        localStorage.setItem('triply_currency', pref);
      }
    });
    builder.addCase(logout, () => {
      // Keep local display currency or default smoothly
    });
  },
});

export const { setDisplayCurrency } = currencySlice.actions;
export default currencySlice.reducer;
