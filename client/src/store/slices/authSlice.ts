import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { User } from '../../types';
import { authAPI, userAPI } from '../../services/api';

interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean;
  error: string | null;
  isAuthenticated: boolean;
}

const initialState: AuthState = {
  user: null,
  token: localStorage.getItem('triply_token'),
  loading: false,
  error: null,
  isAuthenticated: !!localStorage.getItem('triply_token'),
};

export const registerUser = createAsyncThunk('auth/register', async (data: {
  name: string; email: string; password: string; confirmPassword: string;
}, { rejectWithValue }) => {
  try {
    const res = await authAPI.register(data);
    return res.data.data;
  } catch (err: unknown) {
    const e = err as { response?: { data?: { message?: string } } };
    return rejectWithValue(e.response?.data?.message || 'Registration failed');
  }
});

export const loginUser = createAsyncThunk('auth/login', async (data: {
  email: string; password: string;
}, { rejectWithValue }) => {
  try {
    const res = await authAPI.login(data);
    return res.data.data;
  } catch (err: unknown) {
    const e = err as { response?: { data?: { message?: string } } };
    return rejectWithValue(e.response?.data?.message || 'Login failed');
  }
});

export const completeOAuthLogin = createAsyncThunk(
  'auth/oauthExchange',
  async (code: string, { rejectWithValue }) => {
    try {
      const res = await authAPI.exchangeOAuthCode(code);
      return res.data.data;
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      return rejectWithValue(e.response?.data?.message || 'Social sign-in failed');
    }
  }
);

export const fetchMe = createAsyncThunk('auth/fetchMe', async (_, { rejectWithValue }) => {
  try {
    const res = await userAPI.getMe();
    return res.data.data;
  } catch {
    return rejectWithValue('Session expired');
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout(state) {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      localStorage.removeItem('triply_token');
    },
    clearError(state) {
      state.error = null;
    },
  },
  extraReducers: builder => {
    // Register
    builder.addCase(registerUser.pending, state => { state.loading = true; state.error = null; });
    builder.addCase(registerUser.fulfilled, (state, action) => {
      state.loading = false;
      state.user = action.payload.user;
      state.token = action.payload.accessToken;
      state.isAuthenticated = true;
      localStorage.setItem('triply_token', action.payload.accessToken);
    });
    builder.addCase(registerUser.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload as string;
    });
    // Login
    builder.addCase(loginUser.pending, state => { state.loading = true; state.error = null; });
    builder.addCase(loginUser.fulfilled, (state, action) => {
      state.loading = false;
      state.user = action.payload.user;
      state.token = action.payload.accessToken;
      state.isAuthenticated = true;
      localStorage.setItem('triply_token', action.payload.accessToken);
    });
    builder.addCase(loginUser.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload as string;
    });
    // OAuth code exchange
    builder.addCase(completeOAuthLogin.pending, state => { state.loading = true; state.error = null; });
    builder.addCase(completeOAuthLogin.fulfilled, (state, action) => {
      state.loading = false;
      state.user = action.payload.user;
      state.token = action.payload.accessToken;
      state.isAuthenticated = true;
      localStorage.setItem('triply_token', action.payload.accessToken);
    });
    builder.addCase(completeOAuthLogin.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload as string;
    });
    // Fetch me
    builder.addCase(fetchMe.fulfilled, (state, action) => {
      state.user = action.payload;
      state.isAuthenticated = true;
    });
    builder.addCase(fetchMe.rejected, state => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      localStorage.removeItem('triply_token');
    });
  },
});

export const { logout, clearError } = authSlice.actions;
export default authSlice.reducer;
