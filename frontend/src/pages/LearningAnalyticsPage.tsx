import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { SectionHeader, BadgePill } from '../components/UI.js';
import { useAppSelector } from '../app/hooks.js';

export const LearningAnalyticsPage = (): ReactElement => {
  const analytics = useAppSelector((state) => state.game.learningAnalytics);
  const nudges = useAppSelector((state) => state.game.nudges);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Learning Analytics"
        subtitle="Understand retention, category mastery, and drop-off patterns to optimize your quest strategy."
      />

      <section className="rounded-3xl border border-white/10 bg-white/5 p-5">
        <h2 className="text-xl font-semibold text-white">Smart Nudges</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {nudges.map((nudge) => (
            <article key={nudge.type + nudge.title} className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="text-lg font-semibold text-white">{nudge.title}</div>
                <BadgePill text={nudge.priority} tone={nudge.priority === 'high' ? 'rose' : nudge.priority === 'medium' ? 'amber' : 'blue'} />
              </div>
              <p className="mt-2 text-sm text-slate-300">{nudge.message}</p>
              {nudge.actionQuestIds.length > 0 ? (
                <Link to={`/quests/${nudge.actionQuestIds[0]}`} className="mt-3 inline-flex rounded-full bg-amber-400 px-3 py-2 text-xs font-semibold text-slate-950">
                  {nudge.actionLabel}
                </Link>
              ) : null}
            </article>
          ))}
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-2">
        <section className="rounded-3xl border border-white/10 bg-white/5 p-5">
          <h2 className="text-xl font-semibold text-white">Completion by Category</h2>
          <div className="mt-4 space-y-3">
            {(analytics?.completionByCategory ?? []).map((row) => (
              <div key={row.category} className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-white">{row.category}</div>
                  <div className="text-sm text-amber-200">{row.completed} complete</div>
                </div>
                <div className="mt-2 text-sm text-slate-300">Average score: {row.avgScore}%</div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-white/10 bg-white/5 p-5">
          <h2 className="text-xl font-semibold text-white">Difficulty Accuracy</h2>
          <div className="mt-4 space-y-3">
            {(analytics?.accuracyByDifficulty ?? []).map((row) => (
              <div key={row.difficulty} className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-white">Difficulty {row.difficulty}</div>
                  <div className="text-sm text-emerald-200">{row.attempts} attempts</div>
                </div>
                <div className="mt-2 text-sm text-slate-300">Average score: {row.avgScore}%</div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="rounded-3xl border border-white/10 bg-white/5 p-5">
        <h2 className="text-xl font-semibold text-white">Potential Drop-Off Quests</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {(analytics?.recentDropoffQuests ?? []).map((row) => (
            <article key={row.questId} className="rounded-2xl border border-rose-400/20 bg-rose-500/10 p-4 text-rose-50">
              <div className="font-semibold">{row.title}</div>
              <div className="mt-2 text-sm">Avg score: {row.avgScore}% over {row.attempts} attempt(s)</div>
              <Link to={`/quests/${row.questId}`} className="mt-3 inline-flex rounded-full bg-white/90 px-3 py-2 text-xs font-semibold text-rose-700">
                Revisit Quest
              </Link>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
