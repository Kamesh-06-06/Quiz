import { useEffect, useState } from 'react';
import { Copy, KeyRound, Plus, Power, Trash2, UserPlus } from 'lucide-react';
import api from '../../services/api';
import DataTable from '../../components/common/DataTable.jsx';
import Modal from '../../components/common/Modal.jsx';

export default function RoomManagement() {
  const [rooms, setRooms] = useState([]);
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedCode, setCopiedCode] = useState('');

  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [roomForm, setRoomForm] = useState({
    exam_id: '',
    new_exam_title: '',
    duration_minutes: 30,
    name: '',
    max_capacity: 100,
    expires_at: '',
    custom_code: '',
  });
  const [savingRoom, setSavingRoom] = useState(false);

  const [assignModalRoom, setAssignModalRoom] = useState(null);
  const [assignForm, setAssignForm] = useState({ name: '', email: '', institution: '' });
  const [savingAssign, setSavingAssign] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [roomsRes, examsRes] = await Promise.all([api.get('/rooms'), api.get('/exams')]);
      setRooms(roomsRes.data);
      setExams(examsRes.data);
      if (!roomForm.exam_id && examsRes.data.length > 0) {
        setRoomForm((prev) => ({ ...prev, exam_id: String(examsRes.data[0].id) }));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load rooms.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    setSavingRoom(true);
    setError('');
    try {
      await api.post('/rooms', {
        ...roomForm,
        exam_id: roomForm.exam_id ? Number(roomForm.exam_id) : null,
        max_capacity: Number(roomForm.max_capacity),
        duration_minutes: Number(roomForm.duration_minutes) || 30,
        expires_at: roomForm.expires_at || null,
      });
      setRoomModalOpen(false);
      setRoomForm((prev) => ({
        ...prev,
        new_exam_title: '',
        name: '',
        custom_code: '',
        expires_at: '',
      }));
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create room.');
    } finally {
      setSavingRoom(false);
    }
  };

  const handleGenerateCode = async (roomId) => {
    try {
      await api.post(`/rooms/${roomId}/codes`, {});
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate room code.');
    }
  };

  const handleToggleCode = async (codeId) => {
    try {
      await api.patch(`/rooms/codes/${codeId}/toggle`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update room code.');
    }
  };

  const handleDeleteRoom = async (roomId) => {
    if (!window.confirm('Delete this room and its codes?')) return;
    try {
      await api.delete(`/rooms/${roomId}`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete room.');
    }
  };

  const handleAssignUser = async (e) => {
    e.preventDefault();
    if (!assignModalRoom) return;
    setSavingAssign(true);
    try {
      await api.post(`/rooms/${assignModalRoom.id}/users`, assignForm);
      setAssignModalRoom(null);
      setAssignForm({ name: '', email: '', institution: '' });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to assign user.');
    } finally {
      setSavingAssign(false);
    }
  };

  const copyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(''), 1500);
    } catch {
      // Ignore clipboard failures
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Room',
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-100">{row.name}</p>
          <p className="text-xs text-slate-400">{row.exam_title}</p>
        </div>
      ),
    },
    {
      key: 'capacity',
      label: 'Capacity',
      cellClassName: 'tabular-nums',
      render: (row) => `${row.enrolled_count ?? 0} / ${row.max_capacity}`,
    },
    {
      key: 'codes',
      label: 'Room Codes',
      render: (row) => (
        <div className="flex flex-wrap gap-1.5">
          {(row.codes || []).map((c) => (
            <div
              key={c.id}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-mono ${
                c.is_active
                  ? 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300'
                  : 'border-slate-600/40 bg-slate-800/40 text-slate-400 line-through'
              }`}
            >
              <span>{c.code}</span>
              <button
                type="button"
                onClick={() => copyCode(c.code)}
                title="Copy code"
                aria-label={`Copy ${c.code}`}
                className="hover:text-white"
              >
                <Copy className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => handleToggleCode(c.id)}
                title={c.is_active ? 'Deactivate code' : 'Activate code'}
                aria-label={`Toggle ${c.code}`}
                className="hover:text-white"
              >
                <Power className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleGenerateCode(row.id)}
            title="Generate new room code"
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#090B16] px-2.5 py-1.5 text-xs text-slate-200 hover:border-violet-500/40"
          >
            <KeyRound className="h-3.5 w-3.5 text-violet-400" />
            <span>New Code</span>
          </button>
          <button
            type="button"
            onClick={() => setAssignModalRoom(row)}
            title="Assign user to room"
            aria-label={`Assign user to ${row.name}`}
            className="rounded-lg border border-white/10 bg-[#090B16] p-1.5 text-slate-300 hover:border-cyan-500/40 hover:text-cyan-300"
          >
            <UserPlus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => handleDeleteRoom(row.id)}
            aria-label={`Delete ${row.name}`}
            className="rounded-lg border border-white/10 bg-[#090B16] p-1.5 text-red-400 hover:border-red-500/40"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-50">Room Code Management</h1>
          <p className="text-sm text-slate-400">
            Create examination rooms, issue room codes, manage capacity, and assign candidates.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRoomModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Create Room</span>
        </button>
      </div>

      {copiedCode && (
        <div role="status" aria-live="polite" className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 text-xs text-cyan-300">
          Copied room code <span className="font-mono font-semibold">{copiedCode}</span> to clipboard.
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <DataTable
        columns={columns}
        data={rooms}
        loading={loading}
        searchKeys={['name', 'exam_title']}
        searchPlaceholder="Search rooms or exams…"
        emptyTitle="No examination rooms yet"
        emptyDescription={
          exams.length === 0
            ? 'Create an examination first, then create rooms and room codes.'
            : 'Create a room to generate unique room codes for candidates.'
        }
      />

      <Modal
        isOpen={roomModalOpen}
        onClose={() => setRoomModalOpen(false)}
        title="Create Examination Room"
      >
        <form onSubmit={handleCreateRoom} className="space-y-4">
          <div>
            <label htmlFor="room-exam" className="mb-1 block text-xs font-medium text-slate-300">
              Examination
            </label>
            <select
              id="room-exam"
              value={roomForm.exam_id}
              onChange={(e) => setRoomForm({ ...roomForm, exam_id: e.target.value })}
              className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
            >
              <option value="">+ Create new examination inline</option>
              {exams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.title}
                </option>
              ))}
            </select>
          </div>

          {!roomForm.exam_id && (
            <div className="grid grid-cols-1 gap-4 rounded-xl border border-violet-500/20 bg-[#090B16]/60 p-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label htmlFor="new-ex-title" className="mb-1 block text-xs font-medium text-slate-300">
                  New Examination Title
                </label>
                <input
                  id="new-ex-title"
                  type="text"
                  required
                  value={roomForm.new_exam_title}
                  onChange={(e) => setRoomForm({ ...roomForm, new_exam_title: e.target.value })}
                  placeholder="e.g. Midterm Assessment…"
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="new-ex-dur" className="mb-1 block text-xs font-medium text-slate-300">
                  Duration (mins)
                </label>
                <input
                  id="new-ex-dur"
                  type="number"
                  min={1}
                  required
                  value={roomForm.duration_minutes}
                  onChange={(e) => setRoomForm({ ...roomForm, duration_minutes: e.target.value })}
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100 tabular-nums"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="room-name" className="mb-1 block text-xs font-medium text-slate-300">
              Room Name
            </label>
            <input
              id="room-name"
              type="text"
              required
              value={roomForm.name}
              onChange={(e) => setRoomForm({ ...roomForm, name: e.target.value })}
              placeholder="e.g. Lab A — Morning Batch…"
              className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="room-cap" className="mb-1 block text-xs font-medium text-slate-300">
                Max Capacity
              </label>
              <input
                id="room-cap"
                type="number"
                min={1}
                required
                value={roomForm.max_capacity}
                onChange={(e) => setRoomForm({ ...roomForm, max_capacity: e.target.value })}
                className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100 tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="room-exp" className="mb-1 block text-xs font-medium text-slate-300">
                Expires At (optional)
              </label>
              <input
                id="room-exp"
                type="datetime-local"
                value={roomForm.expires_at}
                onChange={(e) => setRoomForm({ ...roomForm, expires_at: e.target.value })}
                className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="room-code" className="mb-1 block text-xs font-medium text-slate-300">
              Custom Room Code (leave blank to auto-generate)
            </label>
            <input
              id="room-code"
              type="text"
              value={roomForm.custom_code}
              onChange={(e) => setRoomForm({ ...roomForm, custom_code: e.target.value.toUpperCase() })}
              placeholder="e.g. EXM-BATCH1…"
              className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm uppercase text-slate-100"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setRoomModalOpen(false)}
              className="rounded-xl border border-white/10 bg-[#111629] px-4 py-2 text-sm text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingRoom}
              className="rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-60"
            >
              {savingRoom ? 'Creating…' : 'Create Room'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(assignModalRoom)}
        onClose={() => setAssignModalRoom(null)}
        title={`Assign Candidate — ${assignModalRoom?.name || ''}`}
      >
        <form onSubmit={handleAssignUser} className="space-y-4">
          <div>
            <label htmlFor="assign-name" className="mb-1 block text-xs font-medium text-slate-300">
              Full Name
            </label>
            <input
              id="assign-name"
              type="text"
              required
              value={assignForm.name}
              onChange={(e) => setAssignForm({ ...assignForm, name: e.target.value })}
              placeholder="Candidate full name…"
              className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="assign-email" className="mb-1 block text-xs font-medium text-slate-300">
              Email (optional)
            </label>
            <input
              id="assign-email"
              type="email"
              value={assignForm.email}
              onChange={(e) => setAssignForm({ ...assignForm, email: e.target.value })}
              placeholder="candidate@example.com…"
              className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="assign-inst" className="mb-1 block text-xs font-medium text-slate-300">
              Institution (optional)
            </label>
            <input
              id="assign-inst"
              type="text"
              value={assignForm.institution}
              onChange={(e) => setAssignForm({ ...assignForm, institution: e.target.value })}
              placeholder="University or organization…"
              className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setAssignModalRoom(null)}
              className="rounded-xl border border-white/10 bg-[#111629] px-4 py-2 text-sm text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingAssign}
              className="rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-60"
            >
              {savingAssign ? 'Assigning…' : 'Assign User'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
