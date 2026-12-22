import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import * as XLSX from 'xlsx';
import api from '../../services/api';
import DataTable from '../../components/common/DataTable.jsx';

export default function ExamResults() {
  const [results, setResults] = useState([]);
  const [exams, setExams] = useState([]);
  const [examFilter, setExamFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async (examId = examFilter) => {
    setLoading(true);
    try {
      const [resData, examsData] = await Promise.all([
        api.get('/results', { params: examId ? { exam_id: examId } : {} }),
        api.get('/exams'),
      ]);
      setResults(resData.data);
      setExams(examsData.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load exam results.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleExport = () => {
    const exportRows = results.map((r) => ({
      Candidate: r.user_name,
      RoomCode: r.room_code || '-',
      Examination: r.exam_title,
      Correct: r.correct_answers,
      Incorrect: r.incorrect_answers,
      Unanswered: r.unanswered_questions,
      ObtainedMarks: r.obtained_marks,
      MaxMarks: r.max_marks,
      Percentage: `${r.percentage}%`,
      AutoStatus: r.auto_status || '-',
      ManualStatus: r.manual_status || 'pending',
      Published: r.is_published ? 'Yes' : 'No',
    }));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(exportRows);
    XLSX.utils.book_append_sheet(wb, ws, 'Results');
    XLSX.writeFile(wb, 'exam_results.xlsx');
  };

  const columns = [
    {
      key: 'user_name',
      label: 'Candidate',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-100">{row.user_name}</p>
          <p className="text-xs text-slate-400">{row.room_code || row.room_name || '—'}</p>
        </div>
      ),
    },
    { key: 'exam_title', label: 'Examination' },
    {
      key: 'accuracy',
      label: 'C / W / U',
      cellClassName: 'tabular-nums text-xs',
      render: (row) => (
        <span>
          <span className="text-emerald-300">{row.correct_answers}</span> /{' '}
          <span className="text-red-300">{row.incorrect_answers}</span> /{' '}
          <span className="text-slate-400">{row.unanswered_questions}</span>
        </span>
      ),
    },
    {
      key: 'marks',
      label: 'Marks',
      cellClassName: 'tabular-nums font-medium',
      render: (row) => `${row.obtained_marks} / ${row.max_marks}`,
    },
    {
      key: 'percentage',
      label: 'Percentage',
      cellClassName: 'tabular-nums',
      render: (row) => `${row.percentage}%`,
    },
    {
      key: 'status',
      label: 'Qualification',
      render: (row) => {
        const finalStatus =
          row.manual_status && row.manual_status !== 'pending'
            ? row.manual_status
            : row.auto_status;
        const isPass = finalStatus === 'qualified' || finalStatus === 'approved';
        return (
          <span
            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
              isPass
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-red-500/30 bg-red-500/10 text-red-300'
            }`}
          >
            {String(finalStatus || 'pending').replace('_', ' ')}
          </span>
        );
      },
    },
    {
      key: 'is_published',
      label: 'Published',
      render: (row) => (
        <span
          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
            row.is_published
              ? 'bg-violet-500/15 text-violet-300'
              : 'bg-slate-700/40 text-slate-400'
          }`}
        >
          {row.is_published ? 'Published' : 'Locked'}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-50">Exam Results</h1>
          <p className="text-sm text-slate-400">
            Server-calculated scores, accuracy breakdowns, and publication status.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          disabled={results.length === 0}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#111629] px-4 py-2 text-sm font-medium text-slate-200 hover:border-violet-500/40 disabled:opacity-50"
        >
          <Download className="h-4 w-4 text-cyan-400" aria-hidden="true" />
          <span>Export XLSX</span>
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <DataTable
        columns={columns}
        data={results}
        loading={loading}
        searchKeys={['user_name', 'room_code', 'exam_title']}
        searchPlaceholder="Search candidate, room code, or exam…"
        emptyTitle="No examination results yet"
        emptyDescription="Results appear automatically once candidates submit their examinations."
        toolbarExtra={
          <select
            aria-label="Filter by examination"
            value={examFilter}
            onChange={(e) => {
              setExamFilter(e.target.value);
              loadData(e.target.value);
            }}
            className="h-10 rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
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
    </div>
  );
}
