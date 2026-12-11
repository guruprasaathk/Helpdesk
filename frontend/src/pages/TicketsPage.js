import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';
import { ticketApi } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function TicketsPage() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [priority, setPriority] = useState('All');

  const fetchTickets = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await ticketApi.list({ search, status, priority });
      setTickets(data.tickets || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load tickets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, priority]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchTickets();
  };

  const handleDelete = async (ticket) => {
    if (!window.confirm(`Delete ticket ${ticket.ticketId}?`)) return;
    try {
      await ticketApi.remove(ticket._id);
      setTickets((prev) => prev.filter((item) => item._id !== ticket._id));
    } catch (err) {
      alert(err.response?.data?.message || 'Unable to delete ticket');
    }
  };

  return (
    <Layout title="Support Tickets">
      <div className="space-y-5">
        {/* Filters & Search */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
          <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Ticket ID, title, or description..."
              className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-sm font-semibold"
            >
              Search
            </button>
          </form>

          <div className="flex flex-wrap gap-2 items-center">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              {['All', 'Open', 'Assigned', 'In Progress', 'Pending', 'Resolved', 'Closed'].map((s) => (
                <option key={s} value={s}>
                  Status: {s}
                </option>
              ))}
            </select>

            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              {['All', 'Low', 'Medium', 'High', 'Critical'].map((p) => (
                <option key={p} value={p}>
                  Priority: {p}
                </option>
              ))}
            </select>

            <Link
              to="/tickets/new"
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
            >
              + New Ticket
            </Link>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {error}
          </div>
        )}

        {/* Tickets Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-slate-500 text-sm">Loading tickets...</div>
          ) : tickets.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-slate-600 font-medium">No matching support tickets found.</p>
              <Link
                to="/tickets/new"
                className="inline-block mt-3 text-sm font-semibold text-blue-600 hover:underline"
              >
                Create your first support ticket
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Ticket ID</th>
                    <th className="px-4 py-3 text-left font-semibold">Title</th>
                    <th className="px-4 py-3 text-left font-semibold">Category</th>
                    <th className="px-4 py-3 text-left font-semibold">Priority</th>
                    <th className="px-4 py-3 text-left font-semibold">Status</th>
                    <th className="px-4 py-3 text-left font-semibold">Assigned To</th>
                    <th className="px-4 py-3 text-left font-semibold">Updated</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tickets.map((t) => {
                    const canDelete =
                      user?.role === 'admin' ||
                      (t.createdBy?._id === user?._id && t.status === 'Open');
                    return (
                      <tr key={t._id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-blue-700 whitespace-nowrap">
                          <Link to={`/tickets/${t._id}`} className="hover:underline">
                            {t.ticketId}
                          </Link>
                        </td>
                        <td className="px-4 py-3">
                          <Link
                            to={`/tickets/${t._id}`}
                            className="font-semibold text-navy-900 hover:text-blue-600 line-clamp-1"
                          >
                            {t.title}
                          </Link>
                          <div className="text-xs text-slate-400">
                            By {t.createdBy?.name || 'User'}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{t.category}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <PriorityBadge priority={t.priority} />
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <StatusBadge status={t.status} />
                        </td>
                        <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                          {t.assignedTo?.name || (
                            <span className="text-slate-400 italic">Unassigned</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                          {new Date(t.updatedAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                          <Link
                            to={`/tickets/${t._id}`}
                            className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                          >
                            View
                          </Link>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDelete(t)}
                              className="text-xs font-semibold text-rose-600 hover:text-rose-800"
                            >
                              Delete
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
