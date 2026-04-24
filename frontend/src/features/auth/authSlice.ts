import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { AuthPayload, SessionUser } from '../../types.js';
import { clearToken, request, setToken } from '../../app/api.js';

const CURRENT_USER_STORAGE_KEY = 'fintrix-user';

type AuthState = {
  user: SessionUser | null;
  status: 'idle' | 'loading' | 'authenticated' | 'error';
  error: string | null;
  initialized: boolean;
};

const initialState: AuthState = {
  user: null,
  status: 'idle',
  error: null,
  initialized: false
};

export const register = createAsyncThunk<AuthPayload, { email: string; password: string; displayName: string; characterName: string }>(
  'auth/register',
  async (payload) => {
    const response = await request<AuthPayload>('/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    setToken(response.token);
    localStorage.setItem(CURRENT_USER_STORAGE_KEY, JSON.stringify(response.user));
    return response;
  }
);

export const login = createAsyncThunk<AuthPayload, { email: string; password: string }>('auth/login', async (payload) => {
  const response = await request<AuthPayload>('/login', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  setToken(response.token);
  localStorage.setItem(CURRENT_USER_STORAGE_KEY, JSON.stringify(response.user));
  return response;
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    hydrateAuth(state, action) {
      state.user = action.payload ?? null;
      state.status = action.payload ? 'authenticated' : 'idle';
      state.initialized = true;
      state.error = null;
    },
    logout(state) {
      clearToken();
      localStorage.removeItem(CURRENT_USER_STORAGE_KEY);
      state.user = null;
      state.status = 'idle';
      state.error = null;
      state.initialized = true;
    }
  },
  extraReducers(builder) {
    builder
      .addCase(register.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(register.fulfilled, (state, action) => {
        state.status = 'authenticated';
        state.user = action.payload.user;
        state.error = null;
        state.initialized = true;
      })
      .addCase(register.rejected, (state, action) => {
        state.status = 'error';
        state.error = action.error.message ?? 'Registration failed.';
      })
      .addCase(login.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.status = 'authenticated';
        state.user = action.payload.user;
        state.error = null;
        state.initialized = true;
      })
      .addCase(login.rejected, (state, action) => {
        state.status = 'error';
        state.error = action.error.message ?? 'Login failed.';
      });
  }
});

export const { logout, hydrateAuth } = authSlice.actions;
export const authReducer = authSlice.reducer;
