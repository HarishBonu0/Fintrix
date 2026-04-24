import type { ReactElement } from 'react';
import { SectionHeader } from '../components/UI.js';
import { useAppSelector } from '../app/hooks.js';

const boardLabels = [
  { key: 'byLevel', label: 'Highest Level' },
  { key: 'byNetWorth', label: 'Highest Net Worth' },
  { key: 'bySavingRate', label: 'Best Saving Rate' }
] as const;

export const LeaderboardPage = (): ReactElement => {
  const leaderboard = useAppSelector((state) => state.game.leaderboard);

  return (
    <div className="space-y-6">
      <SectionHeader title="Leaderboard" subtitle="Compete by level, net worth, and saving rate. All three rankings are fetched from the backend." />

      <div className="grid gap-4 xl:grid-cols-3">
        {boardLabels.map((board) => (
          <section key={board.key} className="rounded-3xl border border-white/10 bg-white/5 p-5">
            <h2 className="text-xl font-semibold text-white">{board.label}</h2>
            <div className="mt-4 space-y-3">
              {leaderboard[board.key].map((entry, index) => (
                <div key={entry.id} className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3">
                  <div>
                    <div className="font-medium text-white">#{index + 1} {entry.name}</div>
                    <div className="text-xs text-slate-400">Level {entry.level}</div>
                  </div>
                  <div className="text-right text-sm text-amber-200">
                    <div>{board.key === 'bySavingRate' ? `${entry.saving_rate ?? 0}%` : `$${entry.net_worth ?? 0}`}</div>
                    <div className="text-slate-400">{entry.gold} gold</div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};
