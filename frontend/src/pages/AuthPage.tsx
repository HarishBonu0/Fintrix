import { useState, type FormEvent, type ReactElement } from 'react';
import { useAppDispatch, useAppSelector } from '../app/hooks.js';
import { login, register } from '../features/auth/authSlice.js';

export const AuthPage = (): ReactElement => {
  const dispatch = useAppDispatch();
  const auth = useAppSelector((state) => state.auth);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [characterName, setCharacterName] = useState('');

  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (mode === 'login') {
      await dispatch(login({ email, password }));
    } else {
      await dispatch(register({ email, password, displayName, characterName }));
    }
  };

  return (
    <div className="grid min-h-screen place-items-center bg-[radial-gradient(circle_at_top,_rgba(245,158,11,0.18),_transparent_36%),linear-gradient(180deg,_#08111f_0%,_#060b14_100%)] p-4">
      <div className="w-full max-w-5xl overflow-hidden rounded-[2rem] border border-white/10 bg-slate-950/80 shadow-2xl shadow-black/50 backdrop-blur-xl">
        <div className="grid lg:grid-cols-[1.05fr_0.95fr]">
          <section className="p-8 md:p-12">
            <div className="text-xs uppercase tracking-[0.4em] text-amber-300">Fintech Learning Platform</div>
            <h1 className="mt-4 font-serif text-5xl leading-none text-white md:text-7xl">Fintrix</h1>
            <p className="mt-2 text-base font-medium tracking-[0.08em] text-amber-100 md:text-lg">Smarter Money Starts Here</p>
            <h2 className="mt-5 font-serif text-3xl leading-tight text-white md:text-5xl">Build wealth by clearing quests, not by grinding trivia.</h2>
            <p className="mt-5 max-w-xl text-slate-300">
              Train your character through budgeting, debt control, investing, taxes, and insurance decisions. Earn XP, gold, badges, and leaderboard rank while learning practical finance.
            </p>

            <div className="mt-8 grid gap-3 text-sm text-slate-300 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">20 quests with scoring and feedback</div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">5 Phaser mini-games with live interactions</div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">Friends, profiles, achievements, and rankings</div>
            </div>
          </section>

          <section className="border-t border-white/10 bg-white/5 p-8 md:p-12 lg:border-l lg:border-t-0">
            <div className="flex gap-2 rounded-2xl border border-white/10 bg-slate-900/70 p-1">
              <button type="button" onClick={() => setMode('login')} className={`flex-1 rounded-xl px-4 py-3 text-sm font-semibold ${mode === 'login' ? 'bg-amber-400 text-slate-950' : 'text-slate-300'}`}>
                Login
              </button>
              <button type="button" onClick={() => setMode('register')} className={`flex-1 rounded-xl px-4 py-3 text-sm font-semibold ${mode === 'register' ? 'bg-amber-400 text-slate-950' : 'text-slate-300'}`}>
                Register
              </button>
            </div>

            <form onSubmit={submit} className="mt-6 grid gap-4">
              <label className="grid gap-2 text-sm text-slate-200">
                Email
                <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required autoComplete="email" className="rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 outline-none ring-0 placeholder:text-slate-500 focus:border-amber-300" placeholder="hero@quest.com" />
              </label>
              <label className="grid gap-2 text-sm text-slate-200">
                Password
                <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" required minLength={8} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} className="rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 outline-none ring-0 placeholder:text-slate-500 focus:border-amber-300" placeholder="minimum 8 characters" />
              </label>
              {mode === 'register' ? (
                <>
                  <label className="grid gap-2 text-sm text-slate-200">
                    Display name
                    <input value={displayName} onChange={(event) => setDisplayName(event.target.value)} type="text" autoComplete="nickname" className="rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 outline-none ring-0 placeholder:text-slate-500 focus:border-amber-300" placeholder="Avery" />
                  </label>
                  <label className="grid gap-2 text-sm text-slate-200">
                    Character name
                    <input value={characterName} onChange={(event) => setCharacterName(event.target.value)} type="text" autoComplete="off" className="rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 outline-none ring-0 placeholder:text-slate-500 focus:border-amber-300" placeholder="Goldleaf" />
                  </label>
                </>
              ) : null}

              {auth.error ? <div className="rounded-2xl border border-rose-400/20 bg-rose-500/10 p-3 text-sm text-rose-100">{auth.error}</div> : null}
              <button type="submit" className="rounded-2xl bg-gradient-to-r from-amber-300 via-orange-400 to-emerald-400 px-4 py-3 font-semibold text-slate-950 transition hover:scale-[1.01]">
                {mode === 'login' ? 'Enter the quest' : 'Forge character'}
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
};
