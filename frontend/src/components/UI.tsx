import type { ReactElement } from 'react';

export const StatCard = ({ label, value, detail }: { label: string; value: string | number; detail?: string }): ReactElement => (
  <div className="rounded-3xl border border-white/10 bg-white/5 p-4">
    <div className="text-xs uppercase tracking-[0.3em] text-slate-400">{label}</div>
    <div className="mt-2 text-3xl font-semibold text-white">{value}</div>
    {detail ? <div className="mt-1 text-sm text-slate-400">{detail}</div> : null}
  </div>
);

export const SectionHeader = ({ title, subtitle }: { title: string; subtitle: string }): ReactElement => (
  <div>
    <div className="text-xs uppercase tracking-[0.4em] text-amber-300/80">Fintrix</div>
    <h1 className="mt-2 font-serif text-3xl text-white md:text-4xl">{title}</h1>
    <p className="mt-2 max-w-3xl text-sm text-slate-300 md:text-base">{subtitle}</p>
  </div>
);

export const BadgePill = ({ text, tone }: { text: string; tone: 'amber' | 'emerald' | 'rose' | 'blue' }): ReactElement => {
  const toneClasses = {
    amber: 'bg-amber-400/15 text-amber-200 border-amber-400/25',
    emerald: 'bg-emerald-400/15 text-emerald-200 border-emerald-400/25',
    rose: 'bg-rose-400/15 text-rose-200 border-rose-400/25',
    blue: 'bg-sky-400/15 text-sky-200 border-sky-400/25'
  };

  return <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] ${toneClasses[tone]}`}>{text}</span>;
};
