import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { SectionHeader, StatCard, BadgePill } from '../components/UI.js';
import { useAppSelector } from '../app/hooks.js';

export const DashboardPage = (): ReactElement => {
  const character = useAppSelector((state) => state.game.character);
  const quests = useAppSelector((state) => state.game.quests);
  const achievements = useAppSelector((state) => state.game.achievements);
  const insights = useAppSelector((state) => state.game.learningInsights);
  const completed = quests.filter((quest) => quest.completed).length;
  const firstQuestId = quests.find((quest) => !quest.locked && !quest.completed && quest.recommended)?.id ?? quests.find((quest) => !quest.locked && !quest.completed)?.id;
  const totalXpTarget = character ? character.level * 100 : 100;
  const progress = character ? Math.min(100, (character.experience_points / totalXpTarget) * 100) : 0;

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-white/10 bg-gradient-to-r from-amber-400/15 via-orange-300/10 to-emerald-400/10 p-5">
        <div className="font-serif text-4xl text-white md:text-5xl">Fintrix</div>
        <div className="mt-1 text-sm font-medium tracking-[0.08em] text-amber-100 md:text-base">Smarter Money Starts Here</div>
      </section>

      <SectionHeader title="Dashboard" subtitle="Track your character's financial growth, quest progress, and current stats from one command center." />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Level" value={character?.level ?? 1} detail="Unlock new quests at higher levels" />
        <StatCard label="Gold" value={character?.gold ?? 0} detail="Quest rewards and milestones" />
        <StatCard label="Completed Quests" value={completed} detail="Progress toward achievements" />
        <StatCard label="Badges" value={achievements.filter((item) => item.unlocked).length} detail="Common through legendary" />
        <StatCard label="Learning Streak" value={insights?.streakDays ?? 0} detail={`Best ${insights?.bestStreak ?? 0} days`} />
        <StatCard label="Daily Goal" value={`${insights?.completedToday ?? 0}/${insights?.dailyGoal ?? 2}`} detail="Behavioral consistency" />
        <StatCard label="Adaptive Difficulty" value={insights?.adaptiveDifficulty ?? 3} detail="Scaled to your recent performance" />
        <StatCard label="Focus Category" value={insights?.focusCategory ?? 'Balanced'} detail="Current mastery priority" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
        <section className="rounded-3xl border border-white/10 bg-white/5 p-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs uppercase tracking-[0.3em] text-slate-400">Experience</div>
              <div className="mt-1 text-xl text-white">Level progress</div>
            </div>
            <BadgePill text={character ? `Level ${character.level}` : 'New hero'} tone="amber" />
          </div>
          <div className="mt-5 h-4 overflow-hidden rounded-full bg-slate-800">
            <div className="h-full rounded-full bg-gradient-to-r from-amber-300 via-orange-400 to-emerald-400 transition-all" style={{ width: `${progress}%` }} />
          </div>
          <div className="mt-3 text-sm text-slate-400">{Math.round(progress)}% to the next level</div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard label="Monthly Income" value={`$${character?.monthly_income ?? 0}`} />
            <StatCard label="Net Worth" value={`$${character?.net_worth ?? 0}`} />
            <StatCard label="Debt" value={`$${character?.debt ?? 0}`} />
            <StatCard label="Credit Score" value={character?.credit_score ?? 650} />
            <StatCard label="Emergency Fund" value={`$${character?.emergency_fund ?? 0}`} />
            <StatCard label="Investments" value={`$${character?.investments ?? 0}`} />
          </div>
        </section>

        <section className="rounded-3xl border border-white/10 bg-white/5 p-5">
          <div className="text-xs uppercase tracking-[0.3em] text-slate-400">Behavior stats</div>
          <div className="mt-4 grid gap-3">
            {[
              { label: 'Financial literacy', value: character?.financial_literacy ?? 10 },
              { label: 'Saving rate', value: character?.saving_rate ?? 10 },
              { label: 'Spending discipline', value: character?.spending_discipline ?? 10 },
              { label: 'Investment knowledge', value: character?.investment_knowledge ?? 5 }
            ].map((item) => (
              <div key={item.label}>
                <div className="flex justify-between text-sm text-slate-300">
                  <span>{item.label}</span>
                  <span>{item.value}</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800">
                  <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-amber-300" style={{ width: `${item.value}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-3xl border border-amber-400/15 bg-amber-400/10 p-4 text-sm text-amber-100">
            Quest loop: accept quest, learn concept, make decision, get feedback, earn XP and gold, then level up.
          </div>

          {completed === 0 && firstQuestId ? (
            <div className="mt-4 rounded-3xl border border-cyan-300/20 bg-cyan-500/10 p-4 text-sm text-cyan-50">
              <div className="font-semibold">Guided First Quest Funnel</div>
              <div className="mt-1">Start with a recommended quest to build confidence and unlock your first momentum loop.</div>
              <Link to={`/quests/${firstQuestId}`} className="mt-3 inline-flex rounded-full bg-cyan-300 px-4 py-2 text-xs font-semibold text-slate-900">
                Start First Quest
              </Link>
            </div>
          ) : null}

          <div className="mt-4 rounded-3xl border border-emerald-400/20 bg-emerald-500/10 p-4 text-sm text-emerald-50">
            {insights?.coachMessage ?? 'Build momentum by completing at least two quests today and reviewing the feedback summary after each run.'}
          </div>
        </section>
      </div>
    </div>
  );
};
