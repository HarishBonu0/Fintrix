import { useState, type FormEvent, type ReactElement } from 'react';
import { useAppDispatch, useAppSelector } from '../app/hooks.js';
import { request } from '../app/api.js';
import { bootstrapGame } from '../features/game/gameSlice.js';
import { SectionHeader, StatCard } from '../components/UI.js';

export const CharacterPage = (): ReactElement => {
  const dispatch = useAppDispatch();
  const character = useAppSelector((state) => state.game.character);
  const [name, setName] = useState(character?.name ?? '');

  const update = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    await request('/character/update', {
      method: 'POST',
      body: JSON.stringify({ name })
    });
    await dispatch(bootstrapGame());
  };

  return (
    <div className="space-y-6">
      <SectionHeader title="Character" subtitle="Manage your RPG hero and watch financial attributes evolve through quests and level-ups." />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Hero Name" value={character?.name ?? 'Unknown'} />
        <StatCard label="Level Cap" value="50" detail="Progression through financial mastery" />
        <StatCard label="Current XP" value={character?.experience_points ?? 0} />
        <StatCard label="Gold" value={character?.gold ?? 0} />
      </div>

      <form onSubmit={update} className="rounded-3xl border border-white/10 bg-white/5 p-5 md:p-6">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-2 text-sm text-slate-200">
            Character name
            <input value={name} onChange={(event) => setName(event.target.value)} className="rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 outline-none focus:border-amber-300" />
          </label>
          <div className="rounded-2xl border border-white/10 bg-slate-950/70 p-4 text-sm text-slate-300">
            The update endpoint supports safe profile editing. Quest rewards continue to update the rest of the stat model automatically.
          </div>
        </div>
        <button className="mt-4 rounded-2xl bg-amber-400 px-4 py-3 font-semibold text-slate-950">Save character</button>
      </form>
    </div>
  );
};
