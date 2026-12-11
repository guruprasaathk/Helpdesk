import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import { staffApi } from '../services/api';

export default function StaffManagementPage() {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    department: 'IT Support',
    role: 'staff',
  });
  const [submitting, setSubmitting] = useState(false);

  const loadStaff = async () => {
    setLoading(true);
    try {
      const { data } = await staffApi.list();
      setStaff(data.staff || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load IT support staff');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStaff();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    setSubmitting(true);
    try {
      await staffApi.create(form);
      setForm({ name: '', email: '', password: '', department: 'IT Support', role: 'staff' });
      setFeedback('Support staff member added successfully.');
      loadStaff();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add support staff');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout title="IT Support Staff Management">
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

        <form
          onSubmit={handleCreate}
          className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
        >
          <h2 className="text-base font-bold text-navy-900">Add Support Staff Member</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Full Name"
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="Email Address"
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Temporary Password"
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <input
              type="text"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              placeholder="Department"
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold"
            >
              {submitting ? 'Adding...' : '+ Add Staff'}
            </button>
          </div>
        </form>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h3 className="text-base font-bold text-navy-900">Support Staff Workload</h3>
          </div>
          {loading ? (
            <div className="p-8 text-center text-slate-500 text-sm">Loading staff...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Name</th>
                    <th className="px-4 py-3 text-left font-semibold">Email</th>
                    <th className="px-4 py-3 text-left font-semibold">Role</th>
                    <th className="px-4 py-3 text-left font-semibold">Department</th>
                    <th className="px-4 py-3 text-center font-semibold">Total Assigned</th>
                    <th className="px-4 py-3 text-center font-semibold">Active</th>
                    <th className="px-4 py-3 text-center font-semibold">Resolved</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {staff.map((member) => (
                    <tr key={member._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-navy-900">{member.name}</td>
                      <td className="px-4 py-3 text-slate-600">{member.email}</td>
                      <td className="px-4 py-3 capitalize text-slate-700">{member.role}</td>
                      <td className="px-4 py-3 text-slate-600">{member.department}</td>
                      <td className="px-4 py-3 text-center font-semibold text-navy-900">
                        {member.workload?.totalAssigned ?? 0}
                      </td>
                      <td className="px-4 py-3 text-center font-semibold text-amber-600">
                        {member.workload?.activeCount ?? 0}
                      </td>
                      <td className="px-4 py-3 text-center font-semibold text-emerald-600">
                        {member.workload?.resolvedCount ?? 0}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
