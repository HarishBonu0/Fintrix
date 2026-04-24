import { configureStore } from '@reduxjs/toolkit';
import { authReducer } from '../features/auth/authSlice.js';
import { gameReducer } from '../features/game/gameSlice.js';
import { socialReducer } from '../features/social/socialSlice.js';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    game: gameReducer,
    social: socialReducer
  }
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
