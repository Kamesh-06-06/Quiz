import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Award,
  BookOpenCheck,
  CheckCircle2,
  FileSpreadsheet,
  KeyRound,
  ShieldAlert,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../services/api';
import StatCard from '../components/common/StatCard.jsx';
import EmptyState from '../components/common/EmptyState.jsx';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalExams: 0,
    activeExams: 0,
    completedExams: 0,
    qualifiedUsers: 0,
    flaggedUsers: 0,
    examBreakdown: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await api.get('/admin/stats');
        if (active) setStats((prev) => ({ ...prev, ...data }));
      } catch (err) {
        if (active) setError(err.response?.data?.message || 'Failed to load dashboard statistics.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-50">Dashboard Overview</h1>
          <p className="text-sm text-slate-400">
            Live examination activity, qualification progress, and integrity monitoring.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/exams"
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-violet-500"
          >
            <BookOpenCheck className="h-4 w-4" aria-hidden="true" />
            <span>Manage Exams</span>
          </Link>
          <Link
            to="/admin/questions"
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#111629] px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-violet-500/40"
          >
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            <span>Upload Questions</span>
          </Link>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
        >
          {error}
        </div>
      )}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          title="Total Users"
          value={loading ? '…' : stats.totalUsers}
          icon={Users}
          accent="violet"
        />
        <StatCard
          title="Total Exams"
          value={loading ? '…' : stats.totalExams}
          icon={BookOpenCheck}
          accent="indigo"
        />
        <StatCard
          title="Active Exams"
          value={loading ? '…' : stats.activeExams}
          icon={Activity}
          accent="cyan"
        />
        <StatCard
          title="Completed Exams"
          value={loading ? '…' : stats.completedExams}
          icon={CheckCircle2}
          accent="green"
        />
        <StatCard
          title="Qualified Users"
          value={loading ? '…' : stats.qualifiedUsers}
          icon={Award}
          accent="green"
        />
        <StatCard
          title="Flagged Review"
          value={loading ? '…' : stats.flaggedUsers}
          icon={ShieldAlert}
          accent="red"
        />
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-[#111629] p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-50">
                Examination Attempts & Average Score (%)
              </h2>
              <p className="text-xs text-slate-400">
                Aggregated from live database submissions
              </p>
            </div>
          </div>

          {stats.examBreakdown && stats.examBreakdown.length > 0 ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.examBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                  <XAxis dataKey="title" stroke="#94A3B8" fontSize={12} />
                  <YAxis stroke="#94A3B8" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#19213A',
                      borderColor: 'rgba(255,255,255,0.1)',
                      borderRadius: '12px',
                      color: '#F8FAFC',
                    }}
                  />
                  <Bar dataKey="attempts" name="Attempts" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="avg_percentage" name="Avg %" fill="#22D3EE" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              title="No examination attempts recorded yet"
              description="Create an examination, assign questions, and issue a room code to start collecting live analytics."
            />
          )}
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#111629] p-5">
          <h2 className="text-base font-semibold text-slate-50">Quick Operations</h2>
          <p className="mt-1 text-xs text-slate-400">
            Jump directly to common administration workflows.
          </p>
          <div className="mt-4 space-y-2.5">
            <Link
              to="/admin/rooms"
              className="flex items-center justify-between rounded-xl border border-white/10 bg-[#090B16] px-4 py-3 text-sm text-slate-200 transition hover:border-violet-500/40"
            >
              <span className="flex items-center gap-2.5">
                <KeyRound className="h-4 w-4 text-cyan-400" aria-hidden="true" />
                Generate Room Codes
              </span>
              <span className="text-xs text-slate-400">→</span>
            </Link>
            <Link
              to="/admin/qualifications"
              className="flex items-center justify-between rounded-xl border border-white/10 bg-[#090B16] px-4 py-3 text-sm text-slate-200 transition hover:border-violet-500/40"
            >
              <span className="flex items-center gap-2.5">
                <Award className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                Review Qualifications
              </span>
              <span className="text-xs text-slate-400">→</span>
            </Link>
            <Link
              to="/admin/anti-cheat"
              className="flex items-center justify-between rounded-xl border border-white/10 bg-[#090B16] px-4 py-3 text-sm text-slate-200 transition hover:border-violet-500/40"
            >
              <span className="flex items-center gap-2.5">
                <ShieldAlert className="h-4 w-4 text-red-400" aria-hidden="true" />
                Inspect Anti-Cheat Logs
              </span>
              <span className="text-xs text-slate-400">→</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
