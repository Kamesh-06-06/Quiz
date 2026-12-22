import { useEffect, useState } from 'react';
import { Trash2, UserPlus } from 'lucide-react';
import api from '../../services/api';
import DataTable from '../../components/common/DataTable.jsx';
import Modal from '../../components/common/Modal.jsx';

export default function ManageUsers() {
  const [users, setUsers] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', institution: '', room_id: '' });
  const [saving, setSaving] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const [usersRes, roomsRes] = await Promise.all([
        api.get('/admin/users'),
        api.get('/rooms').catch(() => ({ data: [] })),
      ]);
      setUsers(usersRes.data);
      setRooms(roomsRes.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setStatusMsg('');
    try {
      const { data } = await api.post('/admin/users', {
        ...form,
        room_id: form.room_id ? Number(form.room_id) : null,
      });
      setStatusMsg(data.message || 'Candidate created.');
      setModalOpen(false);
      setForm({ name: '', email: '', institution: '', room_id: '' });
      await loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create candidate.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row) => {
    if (row.user_type !== 'exam_user') return;
    if (!window.confirm(`Remove candidate "${row.name}"?`)) return;
    try {
      await api.delete(`/admin/users/${row.id}`);
      await loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete user.');
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Name',
      render: (row) => <span className="font-medium text-slate-100">{row.name}</span>,
    },
    { key: 'email', label: 'Email' },
    {
      key: 'user_type',
      label: 'Account Type',
      render: (row) => (
        <span
          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
            row.user_type === 'exam_user'
              ? 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300'
              : 'border-violet-500/30 bg-violet-500/10 text-violet-300'
          }`}
        >
          {row.user_type === 'exam_user' ? 'Room Candidate' : 'Student'}
        </span>
      ),
    },
    { key: 'rooms', label: 'Assigned Rooms' },
    { key: 'exams', label: 'Examinations' },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) =>
        row.user_type === 'exam_user' ? (
          <button
            type="button"
            onClick={() => handleDelete(row)}
            aria-label={`Delete ${row.name}`}
            className="rounded-lg border border-white/10 bg-[#090B16] p-1.5 text-red-400 hover:border-red-500/40"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        ) : (
          <span className="text-xs text-slate-500">Legacy</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-50">Manage Users</h1>
          <p className="text-sm text-slate-400">
            Create candidate accounts, assign them to rooms, and manage registered students.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500"
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          <span>Create Candidate</span>
        </button>
      </div>

      {statusMsg && (
        <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          {statusMsg}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <DataTable
        columns={columns}
        data={users}
        loading={loading}
        searchKeys={['name', 'email', 'rooms', 'exams']}
        searchPlaceholder="Search users, rooms, or exams…"
        emptyTitle="No users found"
        emptyDescription="Create a candidate or let examinees join via a room code."
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Create Candidate Account">
        <form onSubmit={handleCreateUser} className="space-y-4">
          <div>
            <label htmlFor="u-name" className="mb-1 block text-xs font-medium text-slate-300">
              Full Name
            </label>
            <input
              id="u-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Candidate full name…"
              className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="u-email" className="mb-1 block text-xs font-medium text-slate-300">
              Email (optional)
            </label>
            <input
              id="u-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="candidate@example.com…"
              className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="u-inst" className="mb-1 block text-xs font-medium text-slate-300">
              Institution (optional)
            </label>
            <input
              id="u-inst"
              type="text"
              value={form.institution}
              onChange={(e) => setForm({ ...form, institution: e.target.value })}
              placeholder="University or organization…"
              className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="u-room" className="mb-1 block text-xs font-medium text-slate-300">
              Assign to Room (optional)
            </label>
            <select
              id="u-room"
              value={form.room_id}
              onChange={(e) => setForm({ ...form, room_id: e.target.value })}
              className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
            >
              <option value="">No room assigned yet</option>
              {rooms.map((rm) => (
                <option key={rm.id} value={rm.id}>
                  {rm.name} ({rm.exam_title})
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-white/10 bg-[#111629] px-4 py-2 text-sm text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-60"
            >
              {saving ? 'Creating…' : 'Create Candidate'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
