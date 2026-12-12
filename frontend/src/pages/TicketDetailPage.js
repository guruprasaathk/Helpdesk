import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';
import { resolveAssetUrl, staffApi, ticketApi } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function TicketDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [ticket, setTicket] = useState(null);
  const [activities, setActivities] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [selectedStaff, setSelectedStaff] = useState('');
  const [statusForm, setStatusForm] = useState({ status: '', resolution: '', note: '' });
  const [newNote, setNewNote] = useState('');

  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ title: '', description: '', category: '', priority: '' });

  const loadTicket = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await ticketApi.getById(id);
      setTicket(data.ticket);
      setActivities(data.activities || []);
      setSelectedStaff(data.ticket.assignedTo?._id || '');
      setStatusForm({
        status: data.ticket.status,
        resolution: data.ticket.resolution || '',
        note: '',
      });
      setEditForm({
        title: data.ticket.title,
        description: data.ticket.description,
        category: data.ticket.category,
        priority: data.ticket.priority,
      });

      if (user?.role === 'admin' || user?.role === 'staff') {
        const staffRes = await staffApi.list();
        setStaffList(staffRes.data.staff || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load ticket details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTicket();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleAssign = async () => {
    if (!selectedStaff) return;
    setFeedback('');
    try {
      await ticketApi.assign(ticket._id, selectedStaff);
      setFeedback('Ticket assignment updated.');
      loadTicket();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to assign ticket');
    }
  };

  const handleAcceptTicket = async () => {
    setFeedback('');
    try {
      await ticketApi.assign(ticket._id, user._id);
      setFeedback('You have accepted this ticket.');
      loadTicket();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to accept ticket');
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    setFeedback('');
    try {
      await ticketApi.updateStatus(ticket._id, statusForm);
      setFeedback('Ticket status and resolution updated.');
      loadTicket();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status');
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!newNote.trim()) return;
    try {
      await ticketApi.addNote(ticket._id, newNote);
      setNewNote('');
      setFeedback('Troubleshooting note added.');
      loadTicket();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add note');
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    try {
      await ticketApi.update(ticket._id, editForm);
      setEditing(false);
      setFeedback('Ticket updated.');
      loadTicket();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update ticket');
    }
  };

  const canManageStatus =
    user?.role === 'admin' ||
    (user?.role === 'staff' &&
      (!ticket?.assignedTo || ticket.assignedTo._id === user._id));

  const canEditTicket =
    user?.role === 'admin' ||
    ticket?.createdBy?._id === user?._id ||
    ticket?.assignedTo?._id === user?._id;

  return (
    <Layout title={ticket ? `Ticket ${ticket.ticketId}` : 'Ticket Details'}>
      {loading ? (
        <div className="py-12 text-center text-slate-500">Loading ticket...</div>
      ) : error && !ticket ? (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      ) : (
        <div className="space-y-6">
          {feedback && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
              {feedback}
            </div>
          )}
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {error}
            </div>
          )}

          {/* Header Summary */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-navy-900 text-white">
                    {ticket.ticketId}
                  </span>
                  <StatusBadge status={ticket.status} />
                  <PriorityBadge priority={ticket.priority} />
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
                    {ticket.category}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-navy-900">{ticket.title}</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Reported by <strong>{ticket.createdBy?.name}</strong> ({ticket.createdBy?.email}) •
                  Created {new Date(ticket.createdAt).toLocaleString()} • Updated{' '}
                  {new Date(ticket.updatedAt).toLocaleString()}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {user?.role === 'staff' && !ticket.assignedTo && (
                  <button
                    type="button"
                    onClick={handleAcceptTicket}
                    className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                  >
                    Accept Ticket
                  </button>
                )}
                {canEditTicket && (
                  <button
                    type="button"
                    onClick={() => setEditing((prev) => !prev)}
                    className="px-3.5 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700"
                  >
                    {editing ? 'Close Edit' : 'Edit Ticket'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate('/tickets')}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700"
                >
                  Back to List
                </button>
              </div>
            </div>

            {editing ? (
              <form onSubmit={handleSaveEdit} className="mt-5 pt-5 border-t border-slate-100 space-y-4">
                <input
                  type="text"
                  required
                  value={editForm.title}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
                <textarea
                  rows={4}
                  required
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
                <div className="flex gap-3">
                  <select
                    value={editForm.category}
                    onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    {['Network', 'Hardware', 'Software', 'Access & Auth', 'Printer', 'Email', 'Other'].map(
                      (c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      )
                    )}
                  </select>
                  <select
                    value={editForm.priority}
                    onChange={(e) => setEditForm({ ...editForm, priority: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    {['Low', 'Medium', 'High', 'Critical'].map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-5 pt-5 border-t border-slate-100 space-y-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Problem Description
                  </div>
                  <p className="text-sm text-slate-800 whitespace-pre-line">{ticket.description}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-50 rounded-xl p-4 text-xs">
                  <div>
                    <span className="text-slate-400 block">Assigned Staff</span>
                    <strong className="text-slate-800">
                      {ticket.assignedTo ? `${ticket.assignedTo.name} (${ticket.assignedTo.email})` : 'Unassigned'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Department</span>
                    <strong className="text-slate-800">
                      {ticket.employeeDetails?.department || '—'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Location</span>
                    <strong className="text-slate-800">
                      {ticket.employeeDetails?.location || '—'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Attachment</span>
                    {ticket.attachment?.path ? (
                      <a
                        href={resolveAssetUrl(ticket.attachment.path)}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-blue-600 hover:underline"
                      >
                        {ticket.attachment.originalName}
                      </a>
                    ) : (
                      <span className="text-slate-500">None</span>
                    )}
                  </div>
                </div>

                {ticket.resolution && (
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                    <div className="text-xs font-bold uppercase text-emerald-800 mb-1">
                      Resolution Notes
                    </div>
                    <p className="text-sm text-emerald-900 whitespace-pre-line">
                      {ticket.resolution}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Admin / Staff Controls */}
          {(user?.role === 'admin' || canManageStatus) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {user?.role === 'admin' && (
                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
                  <h3 className="text-sm font-bold text-navy-900 mb-3">Assign Support Staff</h3>
                  <div className="flex gap-2">
                    <select
                      value={selectedStaff}
                      onChange={(e) => setSelectedStaff(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      <option value="">Select IT Staff Member...</option>
                      {staffList.map((s) => (
                        <option key={s._id} value={s._id}>
                          {s.name} ({s.role}) — {s.workload?.activeCount ?? 0} active
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleAssign}
                      className="px-4 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-sm font-semibold"
                    >
                      Assign
                    </button>
                  </div>
                </div>
              )}

              {canManageStatus && (
                <form
                  onSubmit={handleStatusUpdate}
                  className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3"
                >
                  <h3 className="text-sm font-bold text-navy-900">Update Status &amp; Resolution</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select
                      value={statusForm.status}
                      onChange={(e) => setStatusForm({ ...statusForm, status: e.target.value })}
                      className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      {['Open', 'Assigned', 'In Progress', 'Pending', 'Resolved', 'Closed'].map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
                    >
                      Save Status Update
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={statusForm.resolution}
                    onChange={(e) => setStatusForm({ ...statusForm, resolution: e.target.value })}
                    placeholder="Resolution summary (optional, recommended when resolving)..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </form>
              )}
            </div>
          )}

          {/* Notes & Activity History */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-navy-900">Troubleshooting Notes</h3>
              <form onSubmit={handleAddNote} className="flex gap-2">
                <input
                  type="text"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Add a troubleshooting note or update..."
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
                >
                  Add
                </button>
              </form>

              <div className="space-y-3 max-h-72 overflow-y-auto">
                {ticket.notes?.length ? (
                  ticket.notes.map((n) => (
                    <div key={n._id} className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                      <div className="flex justify-between text-xs text-slate-500 mb-1">
                        <strong>{n.addedBy?.name || 'User'}</strong>
                        <span>{new Date(n.createdAt).toLocaleString()}</span>
                      </div>
                      <p className="text-sm text-slate-800">{n.note}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-500">No troubleshooting notes yet.</p>
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <h3 className="text-sm font-bold text-navy-900 mb-4">Activity History</h3>
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {activities.length ? (
                  activities.map((a) => (
                    <div key={a._id} className="pl-3 border-l-2 border-blue-500">
                      <div className="text-xs font-semibold text-navy-900">{a.action}</div>
                      <div className="text-sm text-slate-700">{a.description}</div>
                      <div className="text-[11px] text-slate-400">
                        {a.performedBy?.name || 'System'} • {new Date(a.timestamp).toLocaleString()}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-500">No activity recorded.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
