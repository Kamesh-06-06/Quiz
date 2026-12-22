import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpenCheck,
  Clock,
  KeyRound,
  Lock,
  PlayCircle,
  User,
} from 'lucide-react';
import api from '../services/api';

export default function UserDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  });
  const [exam, setExam] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('assignedExam') || 'null');
    } catch {
      return null;
    }
  });
  const [attempt, setAttempt] = useState(null);
  const [result, setResult] = useState(null);
  const [resultLocked, setResultLocked] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [meRes, assignedRes] = await Promise.all([
          api.get('/auth/me'),
          api.get('/exam-sessions/assigned'),
        ]);
        if (active && meRes.data?.user) {
          setUser(meRes.data.user);
          localStorage.setItem('user', JSON.stringify(meRes.data.user));
        }
        if (active && assignedRes.data?.exam) {
          setExam(assignedRes.data.exam);
          localStorage.setItem('assignedExam', JSON.stringify(assignedRes.data.exam));
          setAttempt(assignedRes.data.attempt || null);
          setResult(assignedRes.data.result || null);
          setResultLocked(Boolean(assignedRes.data.resultLocked));
        }
      } catch {
        // Keep cached session details if request fails transiently
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (loading && !user) {
    return (
      <div className="py-12 text-center text-sm text-slate-400">
        Loading candidate workspace…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-white/10 bg-[#111629] p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-500/30 bg-violet-500/15 text-violet-300">
              <User className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-50">
                {user?.name || 'Candidate'}
              </h1>
              <p className="text-xs text-slate-400">
                {user?.email || 'Verified Room-Code Session'}
              </p>
            </div>
          </div>
          {user?.roomCode && (
            <div className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 text-sm font-medium text-cyan-300">
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              <span>Room Code: {user.roomCode}</span>
            </div>
          )}
        </div>
      </div>

      {exam ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-[#111629] p-6 lg:col-span-2">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-300">
                  <BookOpenCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Assigned Examination
                </span>
                <h2 className="mt-3 text-2xl font-bold text-slate-50">{exam.title}</h2>
                {exam.description && (
                  <p className="mt-2 text-sm text-slate-300">{exam.description}</p>
                )}
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-white/10 bg-[#090B16] p-4">
                <p className="text-xs text-slate-400">Duration</p>
                <p className="mt-1 flex items-center gap-1.5 text-lg font-semibold text-slate-100 tabular-nums">
                  <Clock className="h-4 w-4 text-cyan-400" aria-hidden="true" />
                  {exam.duration_minutes} mins
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#090B16] p-4">
                <p className="text-xs text-slate-400">Passing Score</p>
                <p className="mt-1 text-lg font-semibold text-slate-100 tabular-nums">
                  {exam.passing_percentage ?? 40}%
                </p>
              </div>
              <div className="col-span-2 rounded-xl border border-white/10 bg-[#090B16] p-4 sm:col-span-1">
                <p className="text-xs text-slate-400">Negative Marking</p>
                <p className="mt-1 text-lg font-semibold text-slate-100">
                  {exam.negative_marking_enabled ? 'Enabled' : 'None'}
                </p>
              </div>
            </div>

            <div className="mt-6 rounded-xl border border-white/10 bg-[#090B16] p-4">
              <h3 className="text-sm font-semibold text-slate-100">Examination Instructions</h3>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-300">
                {exam.instructions ||
                  '• Ensure a stable internet connection before starting.\n• Do not switch tabs, exit fullscreen, or copy content during the examination.\n• Your timer is enforced on the server and will auto-submit when time expires.'}
              </p>
            </div>

            <div className="mt-6 flex justify-end">
              {attempt && attempt.status !== 'in_progress' ? (
                <span className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm font-medium text-emerald-300">
                  Submitted ({attempt.status.replace('_', ' ')})
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate(`/exam/${exam.id}`)}
                  className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet-500"
                >
                  <PlayCircle className="h-4 w-4" aria-hidden="true" />
                  <span>{attempt?.status === 'in_progress' ? 'Resume Examination' : 'Start Examination'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111629] p-6">
            <div className="flex items-center gap-2 text-slate-200">
              <Lock className="h-4 w-4 text-amber-400" aria-hidden="true" />
              <h3 className="text-base font-semibold">Result Status</h3>
            </div>
            {result ? (
              <div className="mt-3 space-y-2 text-sm">
                <p className="text-slate-300">
                  Marks: <strong className="text-slate-50 tabular-nums">{result.obtained_marks} / {result.max_marks}</strong>
                </p>
                <p className="text-slate-300">
                  Percentage: <strong className="text-slate-50 tabular-nums">{result.percentage}%</strong>
                </p>
                <p className="text-slate-300">
                  Status:{' '}
                  <strong className="capitalize text-emerald-300">
                    {result.manual_status !== 'pending' ? result.manual_status : result.auto_status.replace('_', ' ')}
                  </strong>
                </p>
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-400">
                {resultLocked
                  ? 'Your submission is recorded. Results remain locked until your administrator publishes them.'
                  : 'Results remain locked until your administrator reviews and publishes final scores.'}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-[#111629] p-8 text-center">
          <p className="text-sm text-slate-300">
            No examination is currently linked to this session. Sign in with a valid Room Code to begin.
          </p>
        </div>
      )}
    </div>
  );
}
