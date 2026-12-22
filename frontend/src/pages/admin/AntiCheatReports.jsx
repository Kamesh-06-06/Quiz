import { useEffect, useState } from 'react';
import { Eye, ShieldAlert } from 'lucide-react';
import api from '../../services/api';
import DataTable from '../../components/common/DataTable.jsx';
import Modal from '../../components/common/Modal.jsx';

const REVIEW_BADGES = {
  pending: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  reviewed: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
  flagged: 'border-red-500/30 bg-red-500/10 text-red-300',
  approved: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  disqualified: 'border-red-600/40 bg-red-600/20 text-red-200',
};

export default function AntiCheatReports() {
  const [reports, setReports] = useState([]);
  const [exams, setExams] = useState([]);
  const [examFilter, setExamFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const [selectedReport, setSelectedReport] = useState(null);
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [reviewStatus, setReviewStatus] = useState('reviewed');
  const [adminRemarks, setAdminRemarks] = useState('');
  const [saving, setSaving] = useState(false);

  const loadReports = async (examId = examFilter) => {
    setLoading(true);
    try {
      const [repRes, exRes] = await Promise.all([
        api.get('/anti-cheat/reports', { params: examId ? { exam_id: examId } : {} }),
        api.get('/exams'),
      ]);
      setReports(repRes.data);
      setExams(exRes.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load anti-cheat reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openInspector = async (row) => {
    setSelectedReport(row);
    setReviewStatus(row.review_status || 'reviewed');
    setAdminRemarks(row.admin_remarks || '');
    setLoadingHistory(true);
    try {
      const { data } = await api.get(`/anti-cheat/reports/${row.user_id}/${row.exam_id}/history`);
      setHistory(data);
    } catch {
      setHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleSaveReview = async (e) => {
    e.preventDefault();
    if (!selectedReport) return;
    setSaving(true);
    setError('');
    try {
      await api.patch(`/anti-cheat/reports/${selectedReport.user_id}/${selectedReport.exam_id}`, {
        review_status: reviewStatus,
        admin_remarks: adminRemarks,
      });
      setSelectedReport(null);
      setStatusMsg('Anti-cheat review decision saved.');
      await loadReports();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update review status.');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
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
    { key: 'tab_switch_count', label: 'Tab Switch', cellClassName: 'tabular-nums' },
    { key: 'focus_loss_count', label: 'Focus Loss', cellClassName: 'tabular-nums' },
    { key: 'copy_paste_count', label: 'Copy/Paste', cellClassName: 'tabular-nums' },
    { key: 'fullscreen_exit_count', label: 'Fullscreen', cellClassName: 'tabular-nums' },
    {
      key: 'total_violations',
      label: 'Total',
      cellClassName: 'tabular-nums font-semibold text-slate-100',
    },
    {
      key: 'review_status',
      label: 'Review Status',
      render: (row) => (
        <span
          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
            REVIEW_BADGES[row.review_status] || REVIEW_BADGES.pending
          }`}
        >
          {row.review_status}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Inspect',
      render: (row) => (
        <button
          type="button"
          onClick={() => openInspector(row)}
          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#090B16] px-2.5 py-1.5 text-xs text-slate-200 hover:border-violet-500/40"
        >
          <Eye className="h-3.5 w-3.5 text-cyan-400" />
          <span>Inspect</span>
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-50">Anti-Cheat Reports</h1>
        <p className="text-sm text-slate-400">
          Browser monitoring indicators for human investigation. Candidates are never auto-disqualified solely on browser events.
        </p>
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
        data={reports}
        loading={loading}
        searchKeys={['user_name', 'room_code', 'exam_title', 'review_status']}
        searchPlaceholder="Search candidate, room code, or status…"
        emptyTitle="No monitoring events recorded"
        emptyDescription="Browser focus, tab switch, fullscreen, and clipboard events will appear here."
        toolbarExtra={
          <select
            aria-label="Filter by examination"
            value={examFilter}
            onChange={(e) => {
              setExamFilter(e.target.value);
              loadReports(e.target.value);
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
        }
      />

      <Modal
        isOpen={Boolean(selectedReport)}
        onClose={() => setSelectedReport(null)}
        title={`Integrity Review — ${selectedReport?.user_name || ''}`}
        maxWidth="max-w-2xl"
      >
        <div className="space-y-5">
          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#090B16] px-4 py-3 text-xs text-slate-300">
            <ShieldAlert className="h-4 w-4 text-amber-400" />
            <span>
              {selectedReport?.exam_title} • Total recorded events:{' '}
              <strong className="text-slate-100 tabular-nums">
                {selectedReport?.total_violations}
              </strong>
            </span>
          </div>

          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Event Timeline
            </h3>
            {loadingHistory ? (
              <p className="text-xs text-slate-400">Loading event history…</p>
            ) : history.length === 0 ? (
              <p className="text-xs text-slate-400">No events found.</p>
            ) : (
              <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                {history.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-[#090B16] px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-slate-100">
                        #{ev.violation_count} {ev.event_type.replace('_', ' ')}
                      </span>
                      {ev.details && <p className="text-slate-400">{ev.details}</p>}
                    </div>
                    <span className="shrink-0 text-slate-400 tabular-nums">
                      {new Date(ev.created_at).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={handleSaveReview} className="space-y-4 border-t border-white/10 pt-4">
            <div>
              <label htmlFor="ac-status" className="mb-1 block text-xs font-medium text-slate-300">
                Review Decision
              </label>
              <select
                id="ac-status"
                value={reviewStatus}
                onChange={(e) => setReviewStatus(e.target.value)}
                className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
              >
                <option value="reviewed">Reviewed (No Action Needed)</option>
                <option value="flagged">Flagged for Investigation</option>
                <option value="approved">Approved (Cleared)</option>
                <option value="disqualified">Disqualified (Manual Decision)</option>
              </select>
            </div>

            <div>
              <label htmlFor="ac-remarks" className="mb-1 block text-xs font-medium text-slate-300">
                Investigation Remarks
              </label>
              <textarea
                id="ac-remarks"
                rows={2}
                value={adminRemarks}
                onChange={(e) => setAdminRemarks(e.target.value)}
                placeholder="Document your manual review findings…"
                className="w-full rounded-xl border border-white/10 bg-[#090B16] p-3 text-sm text-slate-100"
              />
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="rounded-xl border border-white/10 bg-[#111629] px-4 py-2 text-sm text-slate-300"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-60"
              >
                {saving ? 'Saving…' : 'Save Review'}
              </button>
            </div>
          </form>
        </div>
      </Modal>
    </div>
  );
}
