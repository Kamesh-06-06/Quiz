import { useEffect, useState } from 'react';
import { BookOpenCheck, Edit2, Plus, Trash2 } from 'lucide-react';
import api from '../../services/api';
import DataTable from '../../components/common/DataTable.jsx';
import Modal from '../../components/common/Modal.jsx';

const EMPTY_FORM = {
  title: '',
  description: '',
  instructions: '',
  exam_date: '',
  start_time: '',
  end_time: '',
  duration_minutes: 30,
  passing_percentage: 40,
  negative_marking_enabled: false,
  status: 'active',
};

const STATUS_BADGES = {
  draft: 'border-slate-500/30 bg-slate-500/10 text-slate-300',
  scheduled: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
  active: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  completed: 'border-violet-500/30 bg-violet-500/10 text-violet-300',
  archived: 'border-red-500/30 bg-red-500/10 text-red-300',
};

export default function ManageExams() {
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadExams = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/exams');
      setExams(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load examinations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExams();
  }, []);

  const openCreate = () => {
    setEditingExam(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (exam) => {
    setEditingExam(exam);
    setForm({
      title: exam.title || '',
      description: exam.description || '',
      instructions: exam.instructions || '',
      exam_date: exam.exam_date ? String(exam.exam_date).slice(0, 10) : '',
      start_time: exam.start_time ? String(exam.start_time).slice(0, 16) : '',
      end_time: exam.end_time ? String(exam.end_time).slice(0, 16) : '',
      duration_minutes: exam.duration_minutes ?? 30,
      passing_percentage: exam.passing_percentage ?? 40,
      negative_marking_enabled: Boolean(exam.negative_marking_enabled),
      status: exam.status || 'draft',
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      if (editingExam) {
        await api.put(`/exams/${editingExam.id}`, form);
      } else {
        await api.post('/exams', form);
      }
      setModalOpen(false);
      await loadExams();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save examination.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this examination and its associated rooms?')) return;
    try {
      await api.delete(`/exams/${id}`);
      await loadExams();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete examination.');
    }
  };

  const columns = [
    {
      key: 'title',
      label: 'Examination',
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-100">{row.title}</p>
          {row.description && (
            <p className="max-w-xs truncate text-xs text-slate-400">{row.description}</p>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <span
          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
            STATUS_BADGES[row.status] || STATUS_BADGES.draft
          }`}
        >
          {row.status}
        </span>
      ),
    },
    {
      key: 'duration_minutes',
      label: 'Duration',
      cellClassName: 'tabular-nums',
      render: (row) => `${row.duration_minutes} mins`,
    },
    {
      key: 'passing_percentage',
      label: 'Pass %',
      cellClassName: 'tabular-nums',
      render: (row) => `${row.passing_percentage}%`,
    },
    {
      key: 'question_count',
      label: 'Questions',
      cellClassName: 'tabular-nums',
      render: (row) => row.question_count ?? 0,
    },
    {
      key: 'room_count',
      label: 'Rooms',
      cellClassName: 'tabular-nums',
      render: (row) => row.room_count ?? 0,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openEdit(row)}
            aria-label={`Edit ${row.title}`}
            className="rounded-lg border border-white/10 bg-[#090B16] p-1.5 text-slate-300 transition hover:border-violet-500/40 hover:text-white"
          >
            <Edit2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => handleDelete(row.id)}
            aria-label={`Delete ${row.title}`}
            className="rounded-lg border border-white/10 bg-[#090B16] p-1.5 text-red-400 transition hover:border-red-500/40 hover:bg-red-500/10"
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
          <h1 className="text-2xl font-bold text-slate-50">Manage Examinations</h1>
          <p className="text-sm text-slate-400">
            Configure schedules, duration, passing criteria, and negative marking.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Create Examination</span>
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <DataTable
        columns={columns}
        data={exams}
        loading={loading}
        searchKeys={['title', 'description', 'status']}
        searchPlaceholder="Search examinations…"
        emptyTitle="No examinations created"
        emptyDescription="Create your first examination to configure rooms and upload questions."
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingExam ? 'Edit Examination' : 'Create Examination'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="exam-title" className="mb-1 block text-xs font-medium text-slate-300">
              Title
            </label>
            <input
              id="exam-title"
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Semester Final Assessment…"
              className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="exam-desc" className="mb-1 block text-xs font-medium text-slate-300">
              Description
            </label>
            <textarea
              id="exam-desc"
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Brief overview for candidates…"
              className="w-full rounded-xl border border-white/10 bg-[#090B16] p-3 text-sm text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="exam-inst" className="mb-1 block text-xs font-medium text-slate-300">
              Candidate Instructions
            </label>
            <textarea
              id="exam-inst"
              rows={3}
              value={form.instructions}
              onChange={(e) => setForm({ ...form, instructions: e.target.value })}
              placeholder="Rules displayed before starting…"
              className="w-full rounded-xl border border-white/10 bg-[#090B16] p-3 text-sm text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="exam-date" className="mb-1 block text-xs font-medium text-slate-300">
                Exam Date
              </label>
              <input
                id="exam-date"
                type="date"
                value={form.exam_date}
                onChange={(e) => setForm({ ...form, exam_date: e.target.value })}
                className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="exam-start" className="mb-1 block text-xs font-medium text-slate-300">
                Start Time
              </label>
              <input
                id="exam-start"
                type="datetime-local"
                value={form.start_time}
                onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="exam-end" className="mb-1 block text-xs font-medium text-slate-300">
                End Time
              </label>
              <input
                id="exam-end"
                type="datetime-local"
                value={form.end_time}
                onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="exam-duration" className="mb-1 block text-xs font-medium text-slate-300">
                Duration (minutes)
              </label>
              <input
                id="exam-duration"
                type="number"
                min={1}
                max={600}
                required
                value={form.duration_minutes}
                onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })}
                className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100 tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="exam-pass" className="mb-1 block text-xs font-medium text-slate-300">
                Passing %
              </label>
              <input
                id="exam-pass"
                type="number"
                min={0}
                max={100}
                step="0.5"
                required
                value={form.passing_percentage}
                onChange={(e) => setForm({ ...form, passing_percentage: Number(e.target.value) })}
                className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100 tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="exam-status" className="mb-1 block text-xs font-medium text-slate-300">
                Status
              </label>
              <select
                id="exam-status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
              >
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-200">
            <input
              type="checkbox"
              checked={form.negative_marking_enabled}
              onChange={(e) => setForm({ ...form, negative_marking_enabled: e.target.checked })}
              className="h-4 w-4 rounded border-white/20 bg-[#090B16] text-violet-600"
            />
            <span>Enable negative marking for incorrect answers</span>
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-white/10 bg-[#111629] px-4 py-2 text-sm font-medium text-slate-300 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-60"
            >
              <BookOpenCheck className="h-4 w-4" aria-hidden="true" />
              <span>{saving ? 'Saving…' : editingExam ? 'Update Exam' : 'Create Exam'}</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
