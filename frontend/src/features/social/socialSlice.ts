import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { FriendProfile } from '../../types.js';
import { request } from '../../app/api.js';

type SocialState = {
  friends: FriendProfile[];
  activeProfile: FriendProfile | null;
  comparison: Record<string, { self: number; other: number; diff: number }> | null;
  status: 'idle' | 'loading' | 'ready' | 'error';
  error: string | null;
};

const initialState: SocialState = {
  friends: [],
  activeProfile: null,
  comparison: null,
  status: 'idle',
  error: null
};

export const loadFriends = createAsyncThunk('social/loadFriends', async () => {
  return request<{ friends: FriendProfile[] }>('/social/friends');
});

export const addFriend = createAsyncThunk('social/addFriend', async (payload: { friendEmail: string }) => {
  return request<{ message: string }>('/social/friends', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
});

export const loadProfile = createAsyncThunk('social/loadProfile', async (userId: string) => {
  return request<{ profile: FriendProfile }>('/social/profiles/' + userId);
});

export const compareProfile = createAsyncThunk('social/compareProfile', async (userId: string) => {
  return request<{ comparison: Record<string, { self: number; other: number; diff: number }> }>('/social/compare/' + userId);
});

const socialSlice = createSlice({
  name: 'social',
  initialState,
  reducers: {
    clearActiveProfile(state) {
      state.activeProfile = null;
      state.comparison = null;
    }
  },
  extraReducers(builder) {
    builder
      .addCase(loadFriends.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(loadFriends.fulfilled, (state, action) => {
        state.friends = action.payload.friends;
        state.status = 'ready';
      })
      .addCase(loadFriends.rejected, (state, action) => {
        state.status = 'error';
        state.error = action.error.message ?? 'Failed to load friends.';
      })
      .addCase(addFriend.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(addFriend.rejected, (state, action) => {
        state.status = 'error';
        state.error = action.error.message ?? 'Failed to add friend.';
      })
      .addCase(loadProfile.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(loadProfile.fulfilled, (state, action) => {
        state.activeProfile = action.payload.profile;
        state.status = 'ready';
      })
      .addCase(loadProfile.rejected, (state, action) => {
        state.status = 'error';
        state.error = action.error.message ?? 'Failed to load profile.';
      })
      .addCase(compareProfile.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(compareProfile.fulfilled, (state, action) => {
        state.comparison = action.payload.comparison;
        state.status = 'ready';
      })
      .addCase(compareProfile.rejected, (state, action) => {
        state.status = 'error';
        state.error = action.error.message ?? 'Failed to compare profiles.';
      });
  }
});

export const { clearActiveProfile } = socialSlice.actions;
export const socialReducer = socialSlice.reducer;
