import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lock,
  Maximize2,
  Send,
  ShieldAlert,
  WifiOff,
} from 'lucide-react';
import api from '../services/api';
import Modal from '../components/common/Modal.jsx';
import { useAntiCheat } from '../hooks/useAntiCheat.js';

function formatCountdown(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function ExamAttempt() {
  const { examId } = useParams();
  const navigate = useNavigate();

  const [exam, setExam] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [marked, setMarked] = useState({});
  const [remainingSeconds, setRemainingSeconds] = useState(null);
  const [saveState, setSaveState] = useState('idle'); // 'idle' | 'saving' | 'saved' | 'error'
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedPayload, setSubmittedPayload] = useState(null);
  const [error, setError] = useState('');
  const autoSubmittedRef = useRef(false);

  const {
    violationCount,
    warningMessage,
    flaggedForReview,
    isFullscreen,
    isOffline,
    enterFullscreen,
    dismissWarning,
  } = useAntiCheat({
    examId,
    attemptId: attempt?.id,
    enabled: Boolean(attempt && !submittedPayload && !error),
  });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await api.post(`/exam-sessions/${examId}/start`);
        if (!active) return;

        setExam(data.exam);
        setAttempt(data.attempt);
        setQuestions(data.questions || []);
        setRemainingSeconds(data.attempt.remaining_seconds);

        const initialAns = {};
        const initialMarked = {};
        (data.savedAnswers || []).forEach((item) => {
          if (item.selected_answer) initialAns[item.question_id] = item.selected_answer;
          if (item.is_marked_for_review) initialMarked[item.question_id] = true;
        });
        setAnswers(initialAns);
        setMarked(initialMarked);
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Unable to start examination.');
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [examId]);

  const submitExam = useCallback(
    async (isAuto = false) => {
      if (!attempt || submitting || submittedPayload) return;
      setSubmitting(true);
      setConfirmOpen(false);
      try {
        const { data } = await api.post(`/exam-sessions/attempts/${attempt.id}/submit`, {
          autoSubmitted: isAuto,
        });
        setSubmittedPayload(data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to submit examination.');
      } finally {
        setSubmitting(false);
      }
    },
    [attempt, submitting, submittedPayload]
  );

  // Server-synced countdown timer
  useEffect(() => {
    if (remainingSeconds === null || submittedPayload) return undefined;
    if (remainingSeconds <= 0) {
      if (!autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        submitExam(true);
      }
      return undefined;
    }

    const timer = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [remainingSeconds, submittedPayload, submitExam]);

  const persistAnswer = async (questionId, selectedAnswer, isMarked) => {
    if (!attempt) return;
    setSaveState('saving');
    try {
      const { data } = await api.put(`/exam-sessions/attempts/${attempt.id}/answers`, {
        question_id: questionId,
        selected_answer: selectedAnswer || null,
        is_marked_for_review: Boolean(isMarked),
      });
      if (typeof data.remaining_seconds === 'number') {
        setRemainingSeconds(data.remaining_seconds);
      }
      setSaveState('saved');
    } catch {
      setSaveState('error');
    }
  };

  const handleSelectOption = (option) => {
    const q = questions[currentIndex];
    if (!q) return;
    setAnswers((prev) => ({ ...prev, [q.id]: option }));
    persistAnswer(q.id, option, marked[q.id]);
  };

  const handleToggleMark = () => {
    const q = questions[currentIndex];
    if (!q) return;
    const nextMarked = !marked[q.id];
    setMarked((prev) => ({ ...prev, [q.id]: nextMarked }));
    persistAnswer(q.id, answers[q.id] || null, nextMarked);
  };

  if (submittedPayload) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <div className="rounded-2xl border border-white/10 bg-[#111629] p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-400">
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-slate-50">Examination Submitted</h1>
          <p className="mt-2 text-sm text-slate-300">{submittedPayload.message}</p>

          {submittedPayload.resultsPublished && submittedPayload.result ? (
            <div className="mt-6 rounded-xl border border-white/10 bg-[#090B16] p-4 text-left text-sm">
              <p className="text-slate-300">
                Score:{' '}
                <strong className="text-slate-50 tabular-nums">
                  {submittedPayload.result.obtained_marks} / {submittedPayload.result.max_marks} (
                  {submittedPayload.result.percentage}%)
                </strong>
              </p>
            </div>
          ) : (
            <div className="mt-6 flex items-center justify-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
              <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Results are locked until your administrator publishes them.</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="mt-6 rounded-xl bg-violet-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-violet-500"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-lg py-10">
        <div role="alert" className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center">
          <p className="text-sm text-red-200">{error}</p>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="mt-4 rounded-xl bg-[#19213A] px-4 py-2 text-xs font-medium text-slate-200"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (!exam || questions.length === 0) {
    return (
      <div className="py-16 text-center text-sm text-slate-400">
        Preparing your examination session…
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const answeredCount = questions.filter((q) => Boolean(answers[q.id])).length;
  const markedCount = questions.filter((q) => Boolean(marked[q.id])).length;
  const unansweredCount = questions.length - answeredCount;
  const isLowTime = remainingSeconds !== null && remainingSeconds <= 120;

  return (
    <div className="space-y-6">
      {/* Top Exam Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#111629] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-50">{exam.title}</h1>
          <p className="text-xs text-slate-400 tabular-nums">
            Question {currentIndex + 1} of {questions.length} •{' '}
            {saveState === 'saving'
              ? 'Saving…'
              : saveState === 'saved'
              ? 'All changes saved'
              : saveState === 'error'
              ? 'Save failed — retrying on next change'
              : 'Auto-save enabled'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {!isFullscreen && (
            <button
              type="button"
              onClick={enterFullscreen}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#090B16] px-3 py-2 text-xs font-medium text-slate-300 hover:border-violet-500/40"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Fullscreen</span>
            </button>
          )}
          <div
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold tabular-nums ${
              isLowTime
                ? 'border-red-500/40 bg-red-500/15 text-red-300'
                : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300'
            }`}
          >
            <Clock className="h-4 w-4" aria-hidden="true" />
            <span>{formatCountdown(remainingSeconds ?? 0)}</span>
          </div>

          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>Submit</span>
          </button>
        </div>
      </div>

      {isOffline && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
          <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Internet connection lost. Reconnect before submitting your examination.</span>
        </div>
      )}

      {warningMessage && (
        <div
          role="alert"
          aria-live="polite"
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
            flaggedForReview
              ? 'border-red-500/40 bg-red-500/15 text-red-200'
              : 'border-amber-500/40 bg-amber-500/15 text-amber-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {flaggedForReview ? (
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {warningMessage} (Recorded events: {violationCount})
            </span>
          </div>
          <button
            type="button"
            onClick={dismissWarning}
            className="rounded-lg px-2 py-1 text-xs font-medium hover:bg-white/10"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* Question Card */}
        <div className="rounded-2xl border border-white/10 bg-[#111629] p-6 lg:col-span-3">
          <div className="flex items-start justify-between gap-4">
            <span className="rounded-lg border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 text-xs font-semibold text-violet-300 tabular-nums">
              Q{currentIndex + 1} • {currentQuestion.marks ?? 1} mark
              {(currentQuestion.marks ?? 1) > 1 ? 's' : ''}
            </span>
            <button
              type="button"
              onClick={handleToggleMark}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                marked[currentQuestion.id]
                  ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                  : 'border-white/10 bg-[#090B16] text-slate-300 hover:border-amber-500/40'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{marked[currentQuestion.id] ? 'Marked for Review' : 'Mark for Review'}</span>
            </button>
          </div>

          <p className="mt-4 text-base font-medium leading-relaxed text-slate-100">
            {currentQuestion.question}
          </p>

          <div className="mt-6 space-y-3" role="radiogroup" aria-label="Answer options">
            {['A', 'B', 'C', 'D'].map((opt) => {
              const text = currentQuestion[`option_${opt.toLowerCase()}`];
              const isSelected = answers[currentQuestion.id] === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => handleSelectOption(opt)}
                  className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-sm transition ${
                    isSelected
                      ? 'border-violet-500 bg-violet-600/20 text-white ring-1 ring-violet-500/50'
                      : 'border-white/10 bg-[#090B16] text-slate-200 hover:border-white/25'
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                      isSelected ? 'bg-violet-600 text-white' : 'bg-[#19213A] text-slate-300'
                    }`}
                  >
                    {opt}
                  </span>
                  <span>{text}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-5">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#090B16] px-4 py-2 text-sm font-medium text-slate-200 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Previous</span>
            </button>

            <button
              type="button"
              disabled={currentIndex === questions.length - 1}
              onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
              className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-40"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Question Palette */}
        <aside className="rounded-2xl border border-white/10 bg-[#111629] p-5">
          <h2 className="text-sm font-semibold text-slate-100">Question Palette</h2>
          <div className="mt-3 grid grid-cols-5 gap-2">
            {questions.map((q, idx) => {
              const isCurrent = idx === currentIndex;
              const isAnswered = Boolean(answers[q.id]);
              const isMarked = Boolean(marked[q.id]);
              let style = 'border-white/10 bg-[#090B16] text-slate-400';
              if (isMarked) style = 'border-amber-500/40 bg-amber-500/15 text-amber-300';
              else if (isAnswered) style = 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300';
              if (isCurrent) style += ' ring-2 ring-violet-500';

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Question ${idx + 1}`}
                  className={`h-9 rounded-lg border text-xs font-semibold tabular-nums transition ${style}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="mt-5 space-y-2 border-t border-white/10 pt-4 text-xs text-slate-400 tabular-nums">
            <div className="flex justify-between">
              <span>Answered</span>
              <span className="font-semibold text-emerald-300">{answeredCount}</span>
            </div>
            <div className="flex justify-between">
              <span>Marked for Review</span>
              <span className="font-semibold text-amber-300">{markedCount}</span>
            </div>
            <div className="flex justify-between">
              <span>Unanswered</span>
              <span className="font-semibold text-slate-200">{unansweredCount}</span>
            </div>
          </div>
        </aside>
      </div>

      <Modal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Confirm Examination Submission"
      >
        <div className="space-y-4 text-sm text-slate-300">
          <p>Are you sure you want to submit your examination? You cannot modify answers afterward.</p>
          <div className="grid grid-cols-3 gap-3 rounded-xl border border-white/10 bg-[#090B16] p-3 text-center text-xs tabular-nums">
            <div>
              <p className="text-slate-400">Answered</p>
              <p className="mt-1 text-base font-bold text-emerald-300">{answeredCount}</p>
            </div>
            <div>
              <p className="text-slate-400">Marked</p>
              <p className="mt-1 text-base font-bold text-amber-300">{markedCount}</p>
            </div>
            <div>
              <p className="text-slate-400">Unanswered</p>
              <p className="mt-1 text-base font-bold text-slate-200">{unansweredCount}</p>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              className="rounded-xl border border-white/10 bg-[#111629] px-4 py-2 text-sm text-slate-300"
            >
              Continue Exam
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => submitExam(false)}
              className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
            >
              {submitting ? 'Submitting…' : 'Confirm Submit'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
