import { useEffect, useState } from 'react';
import { Calculator, RefreshCw } from 'lucide-react';
import api from '../../services/api';
import DataTable from '../../components/common/DataTable.jsx';

export default function MarkCalculation() {
  const [exams, setExams] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [recalculating, setRecalculating] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  const loadData = async (examId = selectedExamId) => {
    setLoading(true);
    try {
      const [examsRes, resRes] = await Promise.all([
        api.get('/exams'),
        api.get('/results', { params: examId ? { exam_id: examId } : {} }),
      ]);
      setExams(examsRes.data);
      setResults(resRes.data);
      if (!examId && examsRes.data.length > 0) {
        setSelectedExamId(String(examsRes.data[0].id));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load mark calculation data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRecalculateExam = async () => {
    if (!selectedExamId) return;
    setRecalculating(true);
    setError('');
    setStatusMsg('');
    try {
      const { data } = await api.post(`/results/exam/${selectedExamId}/recalculate`);
      setStatusMsg(data.message);
      await loadData(selectedExamId);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to recalculate exam marks.');
    } finally {
      setRecalculating(false);
    }
  };

  const handleRecalculateAttempt = async (attemptId) => {
    setError('');
    setStatusMsg('');
    try {
      await api.post(`/results/${attemptId}/recalculate`);
      setStatusMsg(`Attempt #${attemptId} recalculated.`);
      await loadData(selectedExamId);
    } catch (err) {
      setError(err.response?.data?.message || 'Recalculation failed.');
    }
  };

  const selectedExam = exams.find((e) => String(e.id) === String(selectedExamId));

  const columns = [
    { key: 'user_name', label: 'Candidate' },
    { key: 'exam_title', label: 'Examination' },
    {
      key: 'correct_answers',
      label: 'Correct',
      cellClassName: 'tabular-nums text-emerald-300',
    },
    {
      key: 'incorrect_answers',
      label: 'Incorrect',
      cellClassName: 'tabular-nums text-red-300',
    },
    {
      key: 'unanswered_questions',
      label: 'Unanswered',
      cellClassName: 'tabular-nums text-slate-400',
    },
    {
      key: 'obtained_marks',
      label: 'Obtained / Max',
      cellClassName: 'tabular-nums font-semibold',
      render: (row) => `${row.obtained_marks} / ${row.max_marks}`,
    },
    {
      key: 'percentage',
      label: 'Score %',
      cellClassName: 'tabular-nums',
      render: (row) => `${row.percentage}%`,
    },
    {
      key: 'actions',
      label: 'Action',
      render: (row) => (
        <button
          type="button"
          onClick={() => handleRecalculateAttempt(row.attempt_id)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#090B16] px-2.5 py-1.5 text-xs text-slate-200 hover:border-violet-500/40"
        >
          <RefreshCw className="h-3.5 w-3.5 text-cyan-400" />
          <span>Recalculate</span>
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-50">Mark Calculation</h1>
          <p className="text-sm text-slate-400">
            Audit server-side scoring, negative marking, and recalculate marks after rubric updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select examination"
            value={selectedExamId}
            onChange={(e) => {
              setSelectedExamId(e.target.value);
              loadData(e.target.value);
            }}
            className="h-10 rounded-xl border border-white/10 bg-[#111629] px-3 text-sm text-slate-100"
          >
            {exams.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={!selectedExamId || recalculating}
            onClick={handleRecalculateExam}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-50"
          >
            <Calculator className="h-4 w-4" aria-hidden="true" />
            <span>{recalculating ? 'Recalculating…' : 'Recalculate All'}</span>
          </button>
        </div>
      </div>

      {selectedExam && (
        <div className="grid grid-cols-1 gap-4 rounded-2xl border border-white/10 bg-[#111629] p-4 sm:grid-cols-3">
          <div>
            <p className="text-xs text-slate-400">Selected Examination</p>
            <p className="mt-1 text-sm font-semibold text-slate-100">{selectedExam.title}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Passing Threshold</p>
            <p className="mt-1 text-sm font-semibold text-slate-100 tabular-nums">
              {selectedExam.passing_percentage}%
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Negative Marking</p>
            <p className="mt-1 text-sm font-semibold text-slate-100">
              {selectedExam.negative_marking_enabled ? 'Enabled (per-question penalty)' : 'Disabled'}
            </p>
          </div>
        </div>
      )}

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
        data={results}
        loading={loading}
        searchKeys={['user_name', 'exam_title']}
        searchPlaceholder="Search candidate…"
        emptyTitle="No submissions to calculate"
        emptyDescription="Submitted attempts will appear here with full mark breakdowns."
      />
    </div>
  );
}
