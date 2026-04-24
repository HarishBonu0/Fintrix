import { useMemo, useState, type ReactElement } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppSelector } from '../app/hooks.js';

const steps = [
  {
    title: 'Welcome to Your Financial RPG Journey',
    body: 'You gain XP and gold by making strong money decisions through quests and mini-games.'
  },
  {
    title: 'How to Learn Faster',
    body: 'Use quest feedback after every run, then replay weak categories to increase mastery and streaks.'
  },
  {
    title: 'Your First Quest Funnel',
    body: 'Start with the recommended quest below to maximize your first level-up and confidence boost.'
  }
];

export const OnboardingWalkthrough = (): ReactElement | null => {
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const quests = useAppSelector((state) => state.game.quests);
  const completedCount = quests.filter((quest) => quest.completed).length;

  const firstQuestId = useMemo(() => {
    const recommended = quests.find((quest) => !quest.locked && !quest.completed && quest.recommended);
    if (recommended) {
      return recommended.id;
    }

    return quests.find((quest) => !quest.locked && !quest.completed)?.id ?? null;
  }, [quests]);

  const storageKey = user ? `fintrix-onboarding-${user.id}` : null;
  const wasDismissed = storageKey ? localStorage.getItem(storageKey) === 'done' : true;

  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(!wasDismissed && completedCount === 0 && !!firstQuestId);

  if (!visible || !storageKey || !firstQuestId) {
    return null;
  }

  const isLastStep = index === steps.length - 1;

  const complete = (): void => {
    localStorage.setItem(storageKey, 'done');
    setVisible(false);
    navigate(`/quests/${firstQuestId}`);
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/80 px-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-3xl border border-white/10 bg-[linear-gradient(140deg,_rgba(251,191,36,0.18),_rgba(15,23,42,0.9)_30%,_rgba(6,78,59,0.25))] p-6 shadow-2xl">
        <div className="text-xs uppercase tracking-[0.35em] text-amber-300">Guided Onboarding</div>
        <h2 className="mt-3 font-serif text-3xl text-white">{steps[index].title}</h2>
        <p className="mt-3 text-slate-200">{steps[index].body}</p>

        <div className="mt-6 h-2 overflow-hidden rounded-full bg-slate-800">
          <div className="h-full rounded-full bg-gradient-to-r from-amber-300 via-orange-400 to-emerald-400 transition-all duration-500" style={{ width: `${((index + 1) / steps.length) * 100}%` }} />
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setVisible(false)}
            className="rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200"
          >
            Skip for now
          </button>
          <div className="flex items-center gap-2">
            {index > 0 ? (
              <button
                type="button"
                onClick={() => setIndex((current) => Math.max(0, current - 1))}
                className="rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200"
              >
                Back
              </button>
            ) : null}
            {!isLastStep ? (
              <button
                type="button"
                onClick={() => setIndex((current) => Math.min(steps.length - 1, current + 1))}
                className="rounded-2xl bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-950"
              >
                Next
              </button>
            ) : (
              <button
                type="button"
                onClick={complete}
                className="rounded-2xl bg-emerald-400 px-4 py-2 text-sm font-semibold text-slate-950"
              >
                Start My First Quest
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
