import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import api from '../../services/api';
import DataTable from '../../components/common/DataTable.jsx';

export default function ManageUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadUsers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/users');
      setUsers(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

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
      <div>
        <h1 className="text-2xl font-bold text-slate-50">Manage Users</h1>
        <p className="text-sm text-slate-400">
          View examination room candidates and registered student accounts.
        </p>
      </div>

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
        emptyDescription="Candidates will appear here once they join via a room code or are assigned by an admin."
      />
    </div>
  );
}
