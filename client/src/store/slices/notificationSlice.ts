import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { Notification } from '../../types';
import { notificationAPI } from '../../services/api';

interface NotificationState {
  items: Notification[];
  unreadCount: number;
  loading: boolean;
}

const initialState: NotificationState = { items: [], unreadCount: 0, loading: false };

export const fetchNotifications = createAsyncThunk('notifications/fetchAll', async () => {
  const res = await notificationAPI.getAll();
  return res.data.data as Notification[];
});

export const markRead = createAsyncThunk('notifications/markRead', async (id: string) => {
  await notificationAPI.markAsRead(id);
  return id;
});

export const markAllRead = createAsyncThunk('notifications/markAllRead', async () => {
  await notificationAPI.markAllAsRead();
});

const notificationSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder.addCase(fetchNotifications.fulfilled, (state, action) => {
      state.items = action.payload;
      state.unreadCount = action.payload.filter(n => !n.isRead).length;
    });
    builder.addCase(markRead.fulfilled, (state, action) => {
      const n = state.items.find(n => n.id === action.payload);
      if (n) { n.isRead = true; state.unreadCount = Math.max(0, state.unreadCount - 1); }
    });
    builder.addCase(markAllRead.fulfilled, state => {
      state.items.forEach(n => { n.isRead = true; });
      state.unreadCount = 0;
    });
  },
});

export default notificationSlice.reducer;
