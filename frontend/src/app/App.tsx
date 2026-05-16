import { Navigate, Route, Routes } from 'react-router-dom';
import { Suspense, lazy, type ReactElement } from 'react';
import { Layout } from '../components/Layout.js';
import { AuthPage } from '../pages/AuthPage.js';
import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from './hooks.js';
import { bootstrapGame } from '../features/game/gameSlice.js';
import { hydrateAuth } from '../features/auth/authSlice.js';
import { getToken } from './api.js';
import { loadFriends } from '../features/social/socialSlice.js';

const DashboardPage = lazy(async () => import('../pages/DashboardPage.js').then((module) => ({ default: module.DashboardPage })));
const LearningAnalyticsPage = lazy(async () => import('../pages/LearningAnalyticsPage.js').then((module) => ({ default: module.LearningAnalyticsPage })));
const CharacterPage = lazy(async () => import('../pages/CharacterPage.js').then((module) => ({ default: module.CharacterPage })));
const QuestBoardPage = lazy(async () => import('../pages/QuestBoardPage.js').then((module) => ({ default: module.QuestBoardPage })));
const QuestPlayPage = lazy(async () => import('../pages/QuestPlayPage.js').then((module) => ({ default: module.QuestPlayPage })));
const MiniGamesPage = lazy(async () => import('../pages/MiniGamesPage.js').then((module) => ({ default: module.default })));
const AchievementsPage = lazy(async () => import('../pages/AchievementsPage.js').then((module) => ({ default: module.AchievementsPage })));
const LeaderboardPage = lazy(async () => import('../pages/LeaderboardPage.js').then((module) => ({ default: module.LeaderboardPage })));
const SocialPage = lazy(async () => import('../pages/SocialPage.js').then((module) => ({ default: module.SocialPage })));
const AdminPortalPage = lazy(async () => import('../pages/AdminPortalPage.js').then((module) => ({ default: module.AdminPortalPage })));
const USER_STORAGE_KEY = 'fintrix-user';

const AppRouter = (): ReactElement => {
  const dispatch = useAppDispatch();
  const auth = useAppSelector((state) => state.auth);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      dispatch(hydrateAuth(null));
      return;
    }

    const user = JSON.parse(localStorage.getItem(USER_STORAGE_KEY) ?? 'null');
    dispatch(hydrateAuth(user));
  }, [dispatch]);

  useEffect(() => {
    if (!auth.user) {
      return;
    }

    void dispatch(bootstrapGame());
    void dispatch(loadFriends());
  }, [auth.user, dispatch]);

  if (!auth.initialized && auth.status !== 'authenticated') {
    return <AuthPage />;
  }

  if (!auth.user) {
    return <AuthPage />;
  }

  const isAdmin = auth.user.isAdmin;

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Suspense fallback={<div className="text-slate-200">Loading dashboard...</div>}><DashboardPage /></Suspense>} />
        <Route path="analytics" element={<Suspense fallback={<div className="text-slate-200">Loading analytics...</div>}><LearningAnalyticsPage /></Suspense>} />
        <Route path="character" element={<Suspense fallback={<div className="text-slate-200">Loading character...</div>}><CharacterPage /></Suspense>} />
        <Route path="quests" element={<Suspense fallback={<div className="text-slate-200">Loading quests...</div>}><QuestBoardPage /></Suspense>} />
        <Route path="quests/:questId" element={<Suspense fallback={<div className="text-slate-200">Loading quest...</div>}><QuestPlayPage /></Suspense>} />
        <Route path="mini-games" element={<Suspense fallback={<div className="text-slate-200">Loading mini-games...</div>}><MiniGamesPage /></Suspense>} />
        <Route path="achievements" element={<Suspense fallback={<div className="text-slate-200">Loading achievements...</div>}><AchievementsPage /></Suspense>} />
        <Route path="leaderboard" element={<Suspense fallback={<div className="text-slate-200">Loading leaderboard...</div>}><LeaderboardPage /></Suspense>} />
        <Route path="social" element={<Suspense fallback={<div className="text-slate-200">Loading social...</div>}><SocialPage /></Suspense>} />
        <Route
          path="admin"
          element={
            isAdmin ? (
              <Suspense fallback={<div className="text-slate-200">Loading admin portal...</div>}><AdminPortalPage /></Suspense>
            ) : (
              <Navigate to="/" replace />
            )
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
};

export const App = (): ReactElement => <AppRouter />;
