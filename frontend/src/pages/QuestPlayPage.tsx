import { useEffect, useState, type FormEvent, type ReactElement } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../app/hooks.js';
import { clearQuestResult, completeQuest } from '../features/game/gameSlice.js';
import { BadgePill, SectionHeader } from '../components/UI.js';

export const QuestPlayPage = (): ReactElement => {
  const { questId = '' } = useParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const quest = useAppSelector((state) => state.game.quests.find((item) => item.id === questId));
  const result = useAppSelector((state) => state.game.lastResult);
  const [answers, setAnswers] = useState<number[]>([]);

  useEffect(() => {
    dispatch(clearQuestResult());
    setAnswers(quest ? new Array(quest.questions.length).fill(0) : []);
  }, [dispatch, questId]);

  if (!quest) {
    return <div className="text-white">Quest not found.</div>;
  }

  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    await dispatch(completeQuest({ questId: quest.id, answers }));
  };

  return (
    <div className="space-y-6">
      <SectionHeader title={quest.title} subtitle={quest.description} />
      <div className="flex flex-wrap gap-2">
        <BadgePill text={quest.category} tone="blue" />
        <BadgePill text={`Difficulty ${quest.difficulty}`} tone="amber" />
        <BadgePill text={`Unlocks at level ${quest.required_level}`} tone="emerald" />
      </div>

      <form onSubmit={submit} className="space-y-5 rounded-3xl border border-white/10 bg-white/5 p-5">
        {quest.questions.map((question, questionIndex) => (
          <section key={question.prompt} className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
            <h2 className="text-lg font-semibold text-white">{question.prompt}</h2>
            <div className="mt-3 grid gap-2">
              {question.options.map((option, optionIndex) => (
                <label key={option} className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 transition ${answers[questionIndex] === optionIndex ? 'border-amber-300 bg-amber-400/10' : 'border-white/10 bg-white/5 hover:bg-white/8'}`}>
                  <input type="radio" name={`question-${questionIndex}`} checked={answers[questionIndex] === optionIndex} onChange={() => setAnswers((current) => current.map((value, index) => (index === questionIndex ? optionIndex : value)))} />
                  <span className="text-slate-100">{option}</span>
                </label>
              ))}
            </div>
          </section>
        ))}

        <div className="flex flex-wrap gap-3">
          <button type="submit" className="rounded-2xl bg-amber-400 px-5 py-3 font-semibold text-slate-950">Complete quest</button>
          <button type="button" onClick={() => navigate('/quests')} className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3 font-semibold text-white">
            Back to board
          </button>
        </div>
      </form>

      {result && result.questId === quest.id ? (
        <div className="rounded-3xl border border-emerald-400/20 bg-emerald-500/10 p-5 text-emerald-50">
          <div className="text-xs uppercase tracking-[0.3em] text-emerald-200">Quest feedback</div>
          <div className="mt-2 text-xl font-semibold">Score {result.score}%</div>
          <p className="mt-2 text-sm">{result.feedback}</p>
          <div className="mt-4 flex flex-wrap gap-2 text-sm">
            <BadgePill text={`+${result.xpAwarded} XP`} tone="emerald" />
            <BadgePill text={`+${result.goldAwarded} Gold`} tone="amber" />
            {result.leveledUp ? <BadgePill text={`Leveled +${result.levelsGained}`} tone="blue" /> : null}
          </div>
          <div className="mt-4 rounded-2xl border border-emerald-300/25 bg-emerald-950/30 p-4 text-sm">
            <div className="font-semibold">Learning Coach</div>
            <div className="mt-1">{result.learningInsights.coachMessage}</div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
