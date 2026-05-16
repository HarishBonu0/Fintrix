import { useEffect, useState, type ReactElement } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { request } from '../app/api.js';
import { BadgePill, SectionHeader, StatCard } from '../components/UI.js';
import type { AdminOverview } from '../types.js';

type AdminOverviewResponse = {
  overview: AdminOverview;
};

const formatDate = (value: string): string => new Date(value).toLocaleString();

export const AdminPortalPage = (): ReactElement => {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    void request<AdminOverviewResponse>('/admin/overview')
      .then((response) => {
        if (active) {
          setOverview(response.overview);
        }
      })
      .catch((requestError: unknown) => {
        if (!active) {
          return;
        }

        setError(requestError instanceof Error ? requestError.message : 'Failed to load admin overview.');
      });

    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <div className="space-y-6">
        <SectionHeader
          title="Admin Portal"
          subtitle="Operational insight, platform health, and engagement data from the live database."
        />
        <div className="rounded-3xl border border-rose-400/20 bg-rose-500/10 p-5 text-rose-100">{error}</div>
      </div>
    );
  }

  if (!overview) {
    return (
      <div className="space-y-6">
        <SectionHeader
          title="Admin Portal"
          subtitle="Operational insight, platform health, and engagement data from the live database."
        />
        <div className="rounded-3xl border border-white/10 bg-white/5 p-5 text-slate-300">Loading admin data...</div>
      </div>
    );
  }

  const statCards = [
    { label: 'Users', value: overview.totals.users },
    { label: 'Characters', value: overview.totals.characters },
    { label: 'Quest completions', value: overview.totals.completions },
    { label: 'Avg score', value: `${overview.totals.averageScore}%` },
    { label: 'Events logged', value: overview.totals.eventCount },
    { label: 'Active learners 7d', value: overview.totals.activeLearnersLast7Days }
  ];

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Admin Portal"
        subtitle="Operational insight, platform health, and engagement data from the live database."
      />

      <div className="flex flex-wrap items-center gap-3">
        <BadgePill text="Admin only" tone="amber" />
        <BadgePill text="Live PostgreSQL" tone="emerald" />
        <BadgePill text="Event warehouse" tone="blue" />
      </div>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {statCards.map((card) => (
          <StatCard key={card.label} label={card.label} value={card.value} />
        ))}
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
          <h2 className="text-xl font-semibold text-white">14-Day Completion Trend</h2>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={overview.activityTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                <XAxis dataKey="day" stroke="#94a3b8" tick={{ fill: '#cbd5e1', fontSize: 12 }} />
                <YAxis stroke="#94a3b8" tick={{ fill: '#cbd5e1', fontSize: 12 }} />
                <Tooltip contentStyle={{ background: '#050816', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '16px' }} />
                <Line type="monotone" dataKey="completions" stroke="#f59e0b" strokeWidth={3} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="avgScore" stroke="#10b981" strokeWidth={3} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
          <h2 className="text-xl font-semibold text-white">Completions by Category</h2>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={overview.completionByCategory} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                <XAxis type="number" stroke="#94a3b8" tick={{ fill: '#cbd5e1', fontSize: 12 }} />
                <YAxis type="category" dataKey="category" stroke="#94a3b8" tick={{ fill: '#cbd5e1', fontSize: 12 }} width={90} />
                <Tooltip contentStyle={{ background: '#050816', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '16px' }} />
                <Bar dataKey="completions" fill="#f97316" radius={[0, 12, 12, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
          <h2 className="text-xl font-semibold text-white">Recent Signups</h2>
          <div className="mt-4 overflow-hidden rounded-2xl border border-white/10">
            <table className="min-w-full divide-y divide-white/10 text-left text-sm">
              <thead className="bg-white/5 text-slate-300">
                <tr>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Level</th>
                  <th className="px-4 py-3 font-medium">Quests</th>
                  <th className="px-4 py-3 font-medium">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-slate-200">
                {overview.recentSignups.map((user) => (
                  <tr key={user.userId}>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-white">{user.displayName}</div>
                      <div className="text-xs text-slate-400">{user.email}</div>
                    </td>
                    <td className="px-4 py-3">{user.level}</td>
                    <td className="px-4 py-3">{user.completedQuests}</td>
                    <td className="px-4 py-3 text-slate-400">{formatDate(user.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
          <h2 className="text-xl font-semibold text-white">Top Players</h2>
          <div className="mt-4 overflow-hidden rounded-2xl border border-white/10">
            <table className="min-w-full divide-y divide-white/10 text-left text-sm">
              <thead className="bg-white/5 text-slate-300">
                <tr>
                  <th className="px-4 py-3 font-medium">Player</th>
                  <th className="px-4 py-3 font-medium">Level</th>
                  <th className="px-4 py-3 font-medium">Net worth</th>
                  <th className="px-4 py-3 font-medium">Quests</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-slate-200">
                {overview.topPlayers.map((player) => (
                  <tr key={player.userId}>
                    <td className="px-4 py-3 font-semibold text-white">{player.displayName}</td>
                    <td className="px-4 py-3">{player.level}</td>
                    <td className="px-4 py-3">Rs {player.netWorth.toLocaleString()}</td>
                    <td className="px-4 py-3">{player.completedQuests}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-white/10 bg-white/5 p-5">
        <h2 className="text-xl font-semibold text-white">Recent Platform Events</h2>
        <div className="mt-4 grid gap-3">
          {overview.recentEvents.map((event) => (
            <article key={`${event.eventType}-${event.createdAt}`} className="rounded-2xl border border-white/10 bg-slate-950/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-white">{event.eventType}</div>
                  <div className="text-sm text-slate-400">{event.actor ?? 'System'} {event.requestPath ? `• ${event.requestPath}` : ''}</div>
                </div>
                <div className="text-xs uppercase tracking-[0.2em] text-amber-200">{formatDate(event.createdAt)}</div>
              </div>
              <pre className="mt-3 overflow-auto rounded-xl bg-black/30 p-3 text-xs text-slate-300">{JSON.stringify(event.payload, null, 2)}</pre>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};