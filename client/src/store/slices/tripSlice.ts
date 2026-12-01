import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { Trip } from '../../types';
import { tripAPI } from '../../services/api';

interface TripState {
  items: Trip[];
  selected: Trip | null;
  total: number;
  loading: boolean;
  error: string | null;
}

const initialState: TripState = {
  items: [], selected: null, total: 0, loading: false, error: null,
};

export const fetchTrips = createAsyncThunk('trips/fetchAll', async (params?: Record<string, string | number>) => {
  const res = await tripAPI.getAll(params);
  return res.data;
});

export const fetchTrip = createAsyncThunk('trips/fetchOne', async (id: string) => {
  const res = await tripAPI.getById(id);
  return res.data.data;
});

export const createTrip = createAsyncThunk('trips/create', async (data: Record<string, unknown>, { rejectWithValue }) => {
  try {
    const res = await tripAPI.create(data);
    return res.data.data;
  } catch (err: unknown) {
    const e = err as { response?: { data?: { message?: string } } };
    return rejectWithValue(e.response?.data?.message || 'Failed to create trip');
  }
});

export const deleteTrip = createAsyncThunk('trips/delete', async (id: string) => {
  await tripAPI.delete(id);
  return id;
});

const tripSlice = createSlice({
  name: 'trips',
  initialState,
  reducers: {
    clearSelected: state => { state.selected = null; },
  },
  extraReducers: builder => {
    builder.addCase(fetchTrips.pending, state => { state.loading = true; state.error = null; });
    builder.addCase(fetchTrips.fulfilled, (state, action) => {
      state.loading = false;
      state.items = action.payload.data;
      state.total = action.payload.pagination?.total || 0;
    });
    builder.addCase(fetchTrips.rejected, (state, action) => {
      state.loading = false;
      state.error = action.error.message || 'Failed to load trips';
    });
    builder.addCase(fetchTrip.fulfilled, (state, action) => {
      state.selected = action.payload;
    });
    builder.addCase(createTrip.fulfilled, (state, action) => {
      state.items.unshift(action.payload);
    });
    builder.addCase(deleteTrip.fulfilled, (state, action) => {
      state.items = state.items.filter(t => t.id !== action.payload);
    });
  },
});

export const { clearSelected } = tripSlice.actions;
export default tripSlice.reducer;
