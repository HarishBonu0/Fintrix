import { Link, NavLink, Outlet } from 'react-router-dom';
import type { ReactElement } from 'react';
import { useAppDispatch, useAppSelector } from '../app/hooks.js';
import { logout } from '../features/auth/authSlice.js';
import { OnboardingWalkthrough } from './OnboardingWalkthrough.js';

const navItems = [
  { to: '/', label: 'Dashboard' },
  { to: '/analytics', label: 'Analytics' },
  { to: '/character', label: 'Character' },
  { to: '/quests', label: 'Quest Board' },
  { to: '/mini-games', label: 'Mini-Games' },
  { to: '/achievements', label: 'Achievements' },
  { to: '/leaderboard', label: 'Leaderboard' },
  { to: '/social', label: 'Social' }
];

export const Layout = (): ReactElement => {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const character = useAppSelector((state) => state.game.character);
  const items = user?.isAdmin ? [...navItems, { to: '/admin', label: 'Admin Portal' }] : navItems;

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(251,191,36,0.18),_transparent_36%),linear-gradient(180deg,_#08111f_0%,_#0b1320_50%,_#04070c_100%)] text-slate-100">
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col gap-6 p-4 lg:flex-row lg:p-6">
        <aside className="rounded-3xl border border-white/10 bg-slate-900/70 p-5 shadow-glow backdrop-blur-xl lg:w-72">
          <Link to="/" className="block rounded-2xl border border-amber-400/20 bg-amber-400/10 px-4 py-4">
            <div className="text-xs uppercase tracking-[0.35em] text-amber-300">Quest Ledger</div>
            <div className="mt-2 font-serif text-2xl text-white">Fintrix</div>
            <div className="mt-1 text-xs font-medium tracking-[0.08em] text-amber-100/90">Smarter Money Starts Here</div>
          </Link>

          <div className="mt-5 rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="text-sm text-slate-400">Adventurer</div>
            <div className="text-lg font-semibold text-white">{user?.displayName ?? 'Guest'}</div>
            {user?.isAdmin ? <div className="mt-1 text-xs uppercase tracking-[0.2em] text-amber-300">Admin access</div> : null}
            <div className="mt-3 text-sm text-slate-300">{character?.name ?? 'Create your hero'}</div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-800">
              <div className="h-full rounded-full bg-gradient-to-r from-amber-300 via-orange-400 to-emerald-400" style={{ width: `${Math.min(100, (character?.experience_points ?? 0) / ((character?.level ?? 1) * 100) * 100)}%` }} />
            </div>
            <div className="mt-2 text-xs text-slate-400">Level {character?.level ?? 1}</div>
          </div>

          <nav className="mt-6 grid gap-2">
            {items.map((item) => (
              <NavLink key={item.to} to={item.to} className={({ isActive }) => `rounded-2xl px-4 py-3 text-sm transition ${isActive ? 'bg-amber-400 text-slate-950' : 'bg-white/5 text-slate-200 hover:bg-white/10'}`}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <button onClick={() => dispatch(logout())} className="mt-6 w-full rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200 transition hover:bg-red-500/20">
            Sign out
          </button>
        </aside>

        <main className="flex-1 rounded-3xl border border-white/10 bg-slate-950/60 p-4 shadow-glow backdrop-blur-xl md:p-6">
          <Outlet />
        </main>
      </div>

      <OnboardingWalkthrough />
    </div>
  );
};
