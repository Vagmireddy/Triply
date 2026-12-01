import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { Destination } from '../../types';
import { destinationAPI } from '../../services/api';

interface DestinationState {
  items: Destination[];
  selected: Destination | null;
  total: number;
  loading: boolean;
  error: string | null;
  searchResults: Destination[];
}

const initialState: DestinationState = {
  items: [], selected: null, total: 0, loading: false, error: null, searchResults: [],
};

export const fetchDestinations = createAsyncThunk(
  'destinations/fetchAll',
  async (params?: Record<string, string | number>) => {
    const res = await destinationAPI.getAll(params);
    return res.data;
  }
);

export const fetchDestination = createAsyncThunk(
  'destinations/fetchOne',
  async (id: string) => {
    const res = await destinationAPI.getById(id);
    return res.data.data;
  }
);

export const searchDestinations = createAsyncThunk(
  'destinations/search',
  async (q: string) => {
    const res = await destinationAPI.search(q);
    return res.data.data;
  }
);

const destinationSlice = createSlice({
  name: 'destinations',
  initialState,
  reducers: {
    clearSearch: state => { state.searchResults = []; },
  },
  extraReducers: builder => {
    builder.addCase(fetchDestinations.pending, state => { state.loading = true; state.error = null; });
    builder.addCase(fetchDestinations.fulfilled, (state, action) => {
      state.loading = false;
      state.items = action.payload.data;
      state.total = action.payload.pagination?.total || 0;
    });
    builder.addCase(fetchDestinations.rejected, (state, action) => {
      state.loading = false;
      state.error = action.error.message || 'Failed to load destinations';
    });
    builder.addCase(fetchDestination.pending, state => { state.loading = true; });
    builder.addCase(fetchDestination.fulfilled, (state, action) => {
      state.loading = false;
      state.selected = action.payload;
    });
    builder.addCase(searchDestinations.fulfilled, (state, action) => {
      state.searchResults = action.payload;
    });
  },
});

export const { clearSearch } = destinationSlice.actions;
export default destinationSlice.reducer;
