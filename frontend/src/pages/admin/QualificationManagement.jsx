import { useEffect, useState } from 'react';
import { Check, Globe, Lock, MessageSquare, X } from 'lucide-react';
import api from '../../services/api';
import DataTable from '../../components/common/DataTable.jsx';
import Modal from '../../components/common/Modal.jsx';

export default function QualificationManagement() {
  const [records, setRecords] = useState([]);
  const [exams, setExams] = useState([]);
  const [examFilter, setExamFilter] = useState('');
  const [autoFilter, setAutoFilter] = useState('');
  const [manualFilter, setManualFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const [reviewRow, setReviewRow] = useState(null);
  const [manualStatus, setManualStatus] = useState('approved');
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = async (
    nextExam = examFilter,
    nextAuto = autoFilter,
    nextManual = manualFilter
  ) => {
    setLoading(true);
    try {
      const params = {};
      if (nextExam) params.exam_id = nextExam;
      if (nextAuto) params.auto_status = nextAuto;
      if (nextManual) params.manual_status = nextManual;

      const [qRes, eRes] = await Promise.all([
        api.get('/qualifications', { params }),
        api.get('/exams'),
      ]);
      setRecords(qRes.data);
      setExams(eRes.data);
      setSelectedIds([]);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load qualification records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData('', '', '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === records.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(records.map((r) => r.id));
    }
  };

  const handleBulk = async (payload) => {
    if (selectedIds.length === 0) return;
    setError('');
    setStatusMsg('');
    try {
      const { data } = await api.post('/qualifications/bulk', {
        ids: selectedIds,
        ...payload,
      });
      setStatusMsg(data.message);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Bulk action failed.');
    }
  };

  const handlePublishExam = async (publish) => {
    if (!examFilter) {
      setError('Select an examination filter first to publish or lock its results.');
      return;
    }
    setError('');
    setStatusMsg('');
    try {
      const { data } = await api.post('/qualifications/publish', {
        exam_id: Number(examFilter),
        publish,
      });
      setStatusMsg(data.message);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update publication status.');
    }
  };

  const openReview = (row) => {
    setReviewRow(row);
    setManualStatus(row.manual_status === 'pending' ? 'approved' : row.manual_status);
    setRemarks(row.admin_remarks || '');
  };

  const handleSaveReview = async (e) => {
    e.preventDefault();
    if (!reviewRow) return;
    setSaving(true);
    setError('');
    try {
      await api.patch(`/qualifications/${reviewRow.id}`, {
        manual_status: manualStatus,
        admin_remarks: remarks,
      });
      setReviewRow(null);
      setStatusMsg('Qualification decision saved.');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save qualification decision.');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'select',
      label: (
        <input
          type="checkbox"
          aria-label="Select all records"
          checked={records.length > 0 && selectedIds.length === records.length}
          onChange={toggleSelectAll}
          className="h-4 w-4 rounded border-white/20 bg-[#090B16]"
        />
      ),
      render: (row) => (
        <input
          type="checkbox"
          aria-label={`Select ${row.user_name}`}
          checked={selectedIds.includes(row.id)}
          onChange={() => toggleSelect(row.id)}
          className="h-4 w-4 rounded border-white/20 bg-[#090B16]"
        />
      ),
    },
    {
      key: 'user_name',
      label: 'Candidate',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-100">{row.user_name}</p>
          <p className="text-xs text-slate-400">{row.room_code || '—'}</p>
        </div>
      ),
    },
    { key: 'exam_title', label: 'Examination' },
    {
      key: 'marks',
      label: 'Marks (%)',
      cellClassName: 'tabular-nums',
      render: (row) => `${row.obtained_marks}/${row.max_marks} (${row.percentage}%)`,
    },
    {
      key: 'auto_status',
      label: 'Auto Status',
      render: (row) => (
        <span
          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
            row.auto_status === 'qualified'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-red-500/30 bg-red-500/10 text-red-300'
          }`}
        >
          {row.auto_status.replace('_', ' ')}
        </span>
      ),
    },
    {
      key: 'manual_status',
      label: 'Manual Status',
      render: (row) => (
        <span
          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
            row.manual_status === 'approved'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : row.manual_status === 'rejected'
              ? 'border-red-500/30 bg-red-500/10 text-red-300'
              : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
          }`}
        >
          {row.manual_status}
        </span>
      ),
    },
    {
      key: 'admin_remarks',
      label: 'Remarks',
      render: (row) => (
        <span className="block max-w-[160px] truncate text-xs text-slate-400">
          {row.admin_remarks || '—'}
        </span>
      ),
    },
    {
      key: 'is_published',
      label: 'Visibility',
      render: (row) => (
        <span className="text-xs text-slate-300">
          {row.is_published ? 'Published' : 'Locked'}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Review',
      render: (row) => (
        <button
          type="button"
          onClick={() => openReview(row)}
          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#090B16] px-2.5 py-1.5 text-xs text-slate-200 hover:border-violet-500/40"
        >
          <MessageSquare className="h-3.5 w-3.5 text-violet-400" />
          <span>Decide</span>
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-50">Qualification Management</h1>
          <p className="text-sm text-slate-400">
            Review automatic qualifications, override manually with remarks, and publish final results.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handlePublishExam(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500"
          >
            <Globe className="h-4 w-4" aria-hidden="true" />
            <span>Publish Exam Results</span>
          </button>
          <button
            type="button"
            onClick={() => handlePublishExam(false)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#111629] px-4 py-2 text-xs font-medium text-slate-200 hover:border-amber-500/40"
          >
            <Lock className="h-4 w-4 text-amber-400" aria-hidden="true" />
            <span>Lock Results</span>
          </button>
        </div>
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

      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-500/30 bg-violet-500/10 px-4 py-3">
          <span className="text-xs font-medium text-violet-200 tabular-nums">
            {selectedIds.length} candidate(s) selected
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleBulk({ manual_status: 'approved' })}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Approve</span>
            </button>
            <button
              type="button"
              onClick={() => handleBulk({ manual_status: 'rejected' })}
              className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-500"
            >
              <X className="h-3.5 w-3.5" />
              <span>Reject</span>
            </button>
            <button
              type="button"
              onClick={() => handleBulk({ is_published: true })}
              className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-500"
            >
              Publish Selected
            </button>
          </div>
        </div>
      )}

      <DataTable
        columns={columns}
        data={records}
        loading={loading}
        searchKeys={['user_name', 'room_code', 'exam_title']}
        searchPlaceholder="Search candidate, room code, or exam…"
        emptyTitle="No qualification records"
        emptyDescription="Submitted examinations automatically create qualification records for review."
        toolbarExtra={
          <>
            <select
              aria-label="Filter by examination"
              value={examFilter}
              onChange={(e) => {
                setExamFilter(e.target.value);
                loadData(e.target.value, autoFilter, manualFilter);
              }}
              className="h-10 rounded-xl border border-white/10 bg-[#090B16] px-3 text-xs text-slate-100"
            >
              <option value="">All Examinations</option>
              {exams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.title}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by auto status"
              value={autoFilter}
              onChange={(e) => {
                setAutoFilter(e.target.value);
                loadData(examFilter, e.target.value, manualFilter);
              }}
              className="h-10 rounded-xl border border-white/10 bg-[#090B16] px-3 text-xs text-slate-100"
            >
              <option value="">All Auto Status</option>
              <option value="qualified">Qualified</option>
              <option value="not_qualified">Not Qualified</option>
            </select>
            <select
              aria-label="Filter by manual status"
              value={manualFilter}
              onChange={(e) => {
                setManualFilter(e.target.value);
                loadData(examFilter, autoFilter, e.target.value);
              }}
              className="h-10 rounded-xl border border-white/10 bg-[#090B16] px-3 text-xs text-slate-100"
            >
              <option value="">All Manual Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </>
        }
      />

      <Modal
        isOpen={Boolean(reviewRow)}
        onClose={() => setReviewRow(null)}
        title={`Qualification Decision — ${reviewRow?.user_name || ''}`}
      >
        <form onSubmit={handleSaveReview} className="space-y-4">
          <div className="rounded-xl border border-white/10 bg-[#090B16] p-3 text-xs text-slate-300">
            Automatic status:{' '}
            <strong className="capitalize text-slate-100">
              {reviewRow?.auto_status?.replace('_', ' ')}
            </strong>{' '}
            ({reviewRow?.percentage}%)
          </div>

          <div>
            <label htmlFor="manual-status" className="mb-1 block text-xs font-medium text-slate-300">
              Manual Decision
            </label>
            <select
              id="manual-status"
              value={manualStatus}
              onChange={(e) => setManualStatus(e.target.value)}
              className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
            >
              <option value="pending">Pending (Use Auto Status)</option>
              <option value="approved">Approved (Qualified)</option>
              <option value="rejected">Rejected (Disqualified)</option>
            </select>
          </div>

          <div>
            <label htmlFor="admin-remarks" className="mb-1 block text-xs font-medium text-slate-300">
              Admin Remarks
            </label>
            <textarea
              id="admin-remarks"
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Optional justification or review notes…"
              className="w-full rounded-xl border border-white/10 bg-[#090B16] p-3 text-sm text-slate-100"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setReviewRow(null)}
              className="rounded-xl border border-white/10 bg-[#111629] px-4 py-2 text-sm text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-60"
            >
              {saving ? 'Saving…' : 'Save Decision'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
