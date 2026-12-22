import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Edit2,
  FileSpreadsheet,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import api from '../../services/api';
import DataTable from '../../components/common/DataTable.jsx';
import Modal from '../../components/common/Modal.jsx';

const EMPTY_Q = {
  exam_id: '',
  question: '',
  option_a: '',
  option_b: '',
  option_c: '',
  option_d: '',
  correct_answer: 'A',
  marks: 1,
  negative_marks: 0,
};

export default function UploadQuestions() {
  const [exams, setExams] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  // Excel import state
  const [file, setFile] = useState(null);
  const [previewData, setPreviewData] = useState(null);
  const [previewing, setPreviewing] = useState(false);
  const [confirming, setConfirming] = useState(false);

  // Manual create/edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingQ, setEditingQ] = useState(null);
  const [form, setForm] = useState(EMPTY_Q);
  const [saving, setSaving] = useState(false);

  const loadData = async (examFilter = selectedExamId) => {
    setLoading(true);
    try {
      const [examsRes, qRes] = await Promise.all([
        api.get('/exams'),
        api.get('/questions', {
          params: examFilter ? { exam_id: examFilter } : {},
        }),
      ]);
      setExams(examsRes.data);
      setQuestions(qRes.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load questions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleExamFilterChange = (val) => {
    setSelectedExamId(val);
    loadData(val);
  };

  const handleDownloadTemplate = async () => {
    try {
      const response = await api.get('/questions/template', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'question_template.xlsx';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      setError('Failed to download template.');
    }
  };

  const handlePreviewUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select an .xlsx, .xls, or .csv file first.');
      return;
    }
    setError('');
    setStatusMsg('');
    setPreviewing(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      if (selectedExamId) fd.append('exam_id', selectedExamId);

      const { data } = await api.post('/questions/import/preview', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setPreviewData(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to parse spreadsheet.');
      setPreviewData(null);
    } finally {
      setPreviewing(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!previewData) return;
    const validQuestions = previewData.preview.filter((r) => r.status === 'valid');
    if (validQuestions.length === 0) {
      setError('No valid non-duplicate rows to import.');
      return;
    }
    setConfirming(true);
    setError('');
    try {
      const { data } = await api.post('/questions/import/confirm', {
        exam_id: selectedExamId || null,
        questions: validQuestions,
      });
      setStatusMsg(data.message || `Imported ${validQuestions.length} questions.`);
      setPreviewData(null);
      setFile(null);
      await loadData(selectedExamId);
    } catch (err) {
      setError(err.response?.data?.message || 'Import confirmation failed.');
    } finally {
      setConfirming(false);
    }
  };

  const openCreate = () => {
    setEditingQ(null);
    setForm({ ...EMPTY_Q, exam_id: selectedExamId || (exams[0]?.id ? String(exams[0].id) : '') });
    setModalOpen(true);
  };

  const openEdit = (q) => {
    setEditingQ(q);
    setForm({
      exam_id: q.exam_id ? String(q.exam_id) : '',
      question: q.question || '',
      option_a: q.option_a || '',
      option_b: q.option_b || '',
      option_c: q.option_c || '',
      option_d: q.option_d || '',
      correct_answer: q.correct_answer || 'A',
      marks: q.marks ?? 1,
      negative_marks: q.negative_marks ?? 0,
    });
    setModalOpen(true);
  };

  const handleSaveManual = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        exam_id: form.exam_id ? Number(form.exam_id) : null,
        marks: Number(form.marks) || 1,
        negative_marks: Number(form.negative_marks) || 0,
      };
      if (editingQ) {
        await api.put(`/questions/${editingQ.id}`, payload);
      } else {
        await api.post('/questions', payload);
      }
      setModalOpen(false);
      await loadData(selectedExamId);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save question.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this question?')) return;
    try {
      await api.delete(`/questions/${id}`);
      await loadData(selectedExamId);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete question.');
    }
  };

  const columns = [
    {
      key: 'question',
      label: 'Question',
      render: (row) => (
        <div className="max-w-md">
          <p className="line-clamp-2 font-medium text-slate-100">{row.question}</p>
          <p className="mt-0.5 text-xs text-slate-400">{row.exam_title || 'Unassigned'}</p>
        </div>
      ),
    },
    {
      key: 'correct_answer',
      label: 'Answer',
      render: (row) => (
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-xs font-bold text-emerald-300">
          {row.correct_answer}
        </span>
      ),
    },
    {
      key: 'marks',
      label: 'Marks',
      cellClassName: 'tabular-nums',
      render: (row) => `+${row.marks ?? 1} / -${row.negative_marks ?? 0}`,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openEdit(row)}
            aria-label="Edit question"
            className="rounded-lg border border-white/10 bg-[#090B16] p-1.5 text-slate-300 hover:border-violet-500/40"
          >
            <Edit2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => handleDelete(row.id)}
            aria-label="Delete question"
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
          <h1 className="text-2xl font-bold text-slate-50">Upload Questions</h1>
          <p className="text-sm text-slate-400">
            Import XLSX, XLS, or CSV spreadsheets with validation, preview, and duplicate detection.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#111629] px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-violet-500/40"
          >
            <Download className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <span>Download Template</span>
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-500"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Question</span>
          </button>
        </div>
      </div>

      {statusMsg && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Excel Upload Card */}
      <form
        onSubmit={handlePreviewUpload}
        className="rounded-2xl border border-white/10 bg-[#111629] p-5"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <FileSpreadsheet className="h-4 w-4 text-violet-400" aria-hidden="true" />
          <span>Bulk Spreadsheet Import</span>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Required columns: Question, Option A, Option B, Option C, Option D, Correct Answer, Marks (optional: Negative Marks).
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="target-exam" className="mb-1 block text-xs font-medium text-slate-300">
              Target Examination
            </label>
            <select
              id="target-exam"
              value={selectedExamId}
              onChange={(e) => handleExamFilterChange(e.target.value)}
              className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
            >
              <option value="">All / Unassigned</option>
              {exams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="excel-file" className="mb-1 block text-xs font-medium text-slate-300">
              Spreadsheet (.xlsx, .xls, .csv)
            </label>
            <input
              id="excel-file"
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="block w-full rounded-xl border border-white/10 bg-[#090B16] px-3 py-2 text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-violet-600/20 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-violet-300"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={previewing || !file}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>{previewing ? 'Validating…' : 'Validate & Preview'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Import Preview */}
      {previewData && (
        <div className="rounded-2xl border border-violet-500/30 bg-[#111629] p-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-3 text-xs font-medium tabular-nums">
              <span className="rounded-lg bg-white/5 px-3 py-1.5 text-slate-200">
                Total: {previewData.totalRows}
              </span>
              <span className="rounded-lg bg-emerald-500/15 px-3 py-1.5 text-emerald-300">
                Valid: {previewData.validRows}
              </span>
              <span className="rounded-lg bg-amber-500/15 px-3 py-1.5 text-amber-300">
                Duplicates: {previewData.duplicateRows}
              </span>
              <span className="rounded-lg bg-red-500/15 px-3 py-1.5 text-red-300">
                Errors: {previewData.errorRows}
              </span>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPreviewData(null)}
                className="rounded-xl border border-white/10 bg-[#090B16] px-4 py-2 text-xs font-medium text-slate-300"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={handleConfirmImport}
                disabled={confirming || previewData.validRows === 0}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                {confirming ? 'Importing…' : `Confirm Import (${previewData.validRows})`}
              </button>
            </div>
          </div>

          <div className="max-h-80 overflow-auto rounded-xl border border-white/10">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 bg-[#19213A] text-slate-300">
                <tr>
                  <th className="px-3 py-2">Row</th>
                  <th className="px-3 py-2">Question</th>
                  <th className="px-3 py-2">Ans</th>
                  <th className="px-3 py-2">Marks</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {previewData.preview.map((row) => (
                  <tr key={row.rowNumber}>
                    <td className="px-3 py-2 tabular-nums text-slate-400">{row.rowNumber}</td>
                    <td className="max-w-xs truncate px-3 py-2 text-slate-200">{row.question}</td>
                    <td className="px-3 py-2 font-semibold text-slate-200">{row.correct_answer}</td>
                    <td className="px-3 py-2 tabular-nums text-slate-300">
                      +{row.marks} / -{row.negative_marks}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${
                          row.status === 'valid'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : row.status === 'duplicate'
                            ? 'bg-amber-500/15 text-amber-300'
                            : 'bg-red-500/15 text-red-300'
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-red-300">
                      {row.errors.length > 0
                        ? row.errors.join('; ')
                        : row.isDuplicate
                        ? 'Duplicate detected (will be skipped)'
                        : 'Ready'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Existing Question Bank */}
      <DataTable
        columns={columns}
        data={questions}
        loading={loading}
        searchKeys={['question', 'exam_title']}
        searchPlaceholder="Search questions…"
        emptyTitle="No questions found"
        emptyDescription="Upload a spreadsheet or add questions manually."
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingQ ? 'Edit Question' : 'Add Question'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveManual} className="space-y-4">
          <div>
            <label htmlFor="q-exam" className="mb-1 block text-xs font-medium text-slate-300">
              Examination
            </label>
            <select
              id="q-exam"
              value={form.exam_id}
              onChange={(e) => setForm({ ...form, exam_id: e.target.value })}
              className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
            >
              <option value="">Unassigned</option>
              {exams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="q-text" className="mb-1 block text-xs font-medium text-slate-300">
              Question Text
            </label>
            <textarea
              id="q-text"
              rows={2}
              required
              value={form.question}
              onChange={(e) => setForm({ ...form, question: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-[#090B16] p-3 text-sm text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {['a', 'b', 'c', 'd'].map((opt) => (
              <div key={opt}>
                <label htmlFor={`opt-${opt}`} className="mb-1 block text-xs font-medium text-slate-300">
                  Option {opt.toUpperCase()}
                </label>
                <input
                  id={`opt-${opt}`}
                  type="text"
                  required
                  value={form[`option_${opt}`]}
                  onChange={(e) => setForm({ ...form, [`option_${opt}`]: e.target.value })}
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="q-ans" className="mb-1 block text-xs font-medium text-slate-300">
                Correct Answer
              </label>
              <select
                id="q-ans"
                value={form.correct_answer}
                onChange={(e) => setForm({ ...form, correct_answer: e.target.value })}
                className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
              >
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="C">C</option>
                <option value="D">D</option>
              </select>
            </div>
            <div>
              <label htmlFor="q-marks" className="mb-1 block text-xs font-medium text-slate-300">
                Marks
              </label>
              <input
                id="q-marks"
                type="number"
                step="0.5"
                min="0.5"
                required
                value={form.marks}
                onChange={(e) => setForm({ ...form, marks: e.target.value })}
                className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100 tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="q-neg" className="mb-1 block text-xs font-medium text-slate-300">
                Negative Marks
              </label>
              <input
                id="q-neg"
                type="number"
                step="0.25"
                min="0"
                value={form.negative_marks}
                onChange={(e) => setForm({ ...form, negative_marks: e.target.value })}
                className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100 tabular-nums"
              />
            </div>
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
              {saving ? 'Saving…' : 'Save Question'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
