import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { SectionHeader, BadgePill } from '../components/UI.js';
import { useAppSelector } from '../app/hooks.js';

export const QuestBoardPage = (): ReactElement => {
  const quests = useAppSelector((state) => state.game.quests);

  return (
    <div className="space-y-6">
      <SectionHeader title="Quest Board" subtitle="Available missions are filtered by your level. Unlock more as you grow from 1 to 50." />

      <div className="grid gap-4 lg:grid-cols-2">
        {quests.map((quest) => (
          <article key={quest.id} className="rounded-3xl border border-white/10 bg-white/5 p-5 transition hover:-translate-y-0.5 hover:bg-white/7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap gap-2">
                  <BadgePill text={quest.category} tone="blue" />
                  <BadgePill text={`Difficulty ${quest.difficulty}`} tone="amber" />
                  {quest.completed ? <BadgePill text="Completed" tone="emerald" /> : null}
                  {quest.recommended ? <BadgePill text="Recommended" tone="emerald" /> : null}
                  {quest.locked ? <BadgePill text={`Level ${quest.required_level}`} tone="rose" /> : null}
                </div>
                <h2 className="mt-4 text-2xl font-semibold text-white">{quest.title}</h2>
                <p className="mt-2 text-sm text-slate-300">{quest.description}</p>
              </div>
              <div className="rounded-2xl border border-amber-400/20 bg-amber-400/10 px-3 py-2 text-right text-xs text-amber-200">
                <div>{quest.rewards.xp} XP</div>
                <div>{quest.rewards.gold} Gold</div>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between text-sm text-slate-400">
              <span>{quest.questions.length} question{quest.questions.length === 1 ? '' : 's'}</span>
              <Link to={`/quests/${quest.id}`} className={`rounded-full px-4 py-2 font-semibold ${quest.locked ? 'bg-slate-800 text-slate-400' : 'bg-amber-400 text-slate-950'}`}>
                {quest.locked ? 'Locked' : 'Play quest'}
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
