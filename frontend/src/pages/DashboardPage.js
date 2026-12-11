import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { dashboardApi } from '../services/api';
import { useAuth } from '../context/AuthContext';

function StatCard({ label, value, accent }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
      <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</div>
      <div className={`mt-2 text-3xl font-bold ${accent}`}>{value}</div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchStats() {
      try {
        const { data } = await dashboardApi.stats();
        setStats(data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load dashboard statistics');
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, []);

  const counts = stats?.counts || {
    total: 0,
    open: 0,
    assigned: 0,
    inProgress: 0,
    pending: 0,
    resolved: 0,
    closed: 0,
  };

  const chartItems = [
    { label: 'Open', value: counts.open, color: 'bg-blue-600' },
    { label: 'Assigned', value: counts.assigned, color: 'bg-indigo-500' },
    { label: 'In Progress', value: counts.inProgress, color: 'bg-amber-500' },
    { label: 'Pending', value: counts.pending, color: 'bg-orange-500' },
    { label: 'Resolved', value: counts.resolved, color: 'bg-emerald-500' },
    { label: 'Closed', value: counts.closed, color: 'bg-slate-500' },
  ];

  const maxChartValue = Math.max(1, ...chartItems.map((i) => i.value));

  return (
    <Layout title="Dashboard">
      {loading ? (
        <div className="py-12 text-center text-slate-500">Loading dashboard metrics...</div>
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Welcome Banner */}
          <div className="bg-navy-900 text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
            <div>
              <h2 className="text-xl font-bold">Welcome back, {user?.name}</h2>
              <p className="text-sm text-slate-300 mt-1">
                Try the AI Troubleshooter for instant knowledge-base solutions or manage support tickets.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/ai-assistant"
                className="px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white transition-colors"
              >
                Ask AI Assistant
              </Link>
              <Link
                to="/tickets/new"
                className="px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-sm font-semibold text-white transition-colors"
              >
                + Create Ticket
              </Link>
            </div>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <StatCard label="Total Tickets" value={counts.total} accent="text-navy-900" />
            <StatCard label="Open" value={counts.open} accent="text-blue-600" />
            <StatCard label="Pending" value={counts.pending} accent="text-orange-600" />
            <StatCard label="In Progress" value={counts.inProgress} accent="text-amber-600" />
            <StatCard label="Resolved" value={counts.resolved} accent="text-emerald-600" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Ticket Status Chart */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-navy-900">Ticket Status Breakdown</h3>
                <span className="text-xs text-slate-500">
                  KB Guides Indexed: {stats?.knowledgeCount ?? 0}
                </span>
              </div>
              <div className="space-y-3.5">
                {chartItems.map((item) => {
                  const pct = Math.round((item.value / maxChartValue) * 100);
                  return (
                    <div key={item.label}>
                      <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                        <span>{item.label}</span>
                        <span>{item.value}</span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${item.color}`}
                          style={{ width: `${item.value === 0 ? 0 : Math.max(pct, 6)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 grid grid-cols-4 gap-2 text-center">
                {['Low', 'Medium', 'High', 'Critical'].map((p) => (
                  <div key={p} className="bg-slate-50 rounded-lg p-2">
                    <div className="text-[11px] text-slate-500">{p}</div>
                    <div className="text-sm font-bold text-navy-900">
                      {stats?.byPriority?.[p] ?? 0}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Ticket Activities */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-navy-900">Recent Ticket Activities</h3>
                <Link to="/tickets" className="text-xs font-semibold text-blue-600 hover:underline">
                  View all tickets
                </Link>
              </div>
              {stats?.recentActivities?.length ? (
                <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                  {stats.recentActivities.map((act) => (
                    <div key={act._id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-blue-700">
                          {act.ticketId?.ticketId || 'Ticket'} • {act.action}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(act.timestamp).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 mt-0.5">{act.description}</p>
                      <div className="text-xs text-slate-400 mt-0.5">
                        By {act.performedBy?.name || 'User'}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center text-sm text-slate-500">
                  No ticket activity recorded yet.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
