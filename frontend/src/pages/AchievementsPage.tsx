import type { ReactElement } from 'react';
import { BadgePill, SectionHeader } from '../components/UI.js';
import { useAppSelector } from '../app/hooks.js';

export const AchievementsPage = (): ReactElement => {
  const achievements = useAppSelector((state) => state.game.achievements);

  return (
    <div className="space-y-6">
      <SectionHeader title="Achievements" subtitle="Badges unlock as your financial literacy, behaviors, and quest completion counts rise." />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {achievements.map((achievement) => (
          <article key={achievement.id} className={`rounded-3xl border p-5 ${achievement.unlocked ? 'border-emerald-400/25 bg-emerald-500/10' : 'border-white/10 bg-white/5'}`}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <BadgePill text={achievement.category} tone="blue" />
                <h2 className="mt-4 text-xl font-semibold text-white">{achievement.title}</h2>
                <p className="mt-2 text-sm text-slate-300">{achievement.description}</p>
              </div>
              <BadgePill text={achievement.rarity} tone={achievement.rarity === 'legendary' ? 'rose' : achievement.rarity === 'epic' ? 'amber' : 'emerald'} />
            </div>
            <div className="mt-4 text-sm text-slate-400">{achievement.unlocked ? `Unlocked ${achievement.unlockedAt ?? ''}` : 'Locked'}</div>
          </article>
        ))}
      </div>
    </div>
  );
};
