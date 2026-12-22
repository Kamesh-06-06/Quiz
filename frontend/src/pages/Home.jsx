import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';

const Home = () => {
  return (
    <div className="flex flex-grow items-center justify-center py-8 sm:py-14">
      <div className="w-full max-w-4xl space-y-8">
        <section className="rounded-3xl border border-white/10 bg-[#111629] p-6 text-center shadow-2xl sm:p-10">
          <div className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3.5 py-1 text-xs font-medium text-violet-300">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Secure Online Examination Platform</span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-50 sm:text-5xl">
            Assessments built for{' '}
            <span className="bg-gradient-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent">
              clarity & integrity
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
            Enter your examination room with a verified room code, complete timed assessments with
            automatic answer saving, and track live results.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/login"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 sm:w-auto"
            >
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              <span>Enter Room Code</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/instructions"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#19213A] px-6 py-3 text-sm font-semibold text-slate-100 transition hover:border-violet-500/40 sm:w-auto"
            >
              <span>Practice Quiz</span>
            </Link>
            <Link
              to="/leaderboard"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#090B16] px-5 py-3 text-sm font-medium text-slate-300 transition hover:border-cyan-500/40 hover:text-cyan-300 sm:w-auto"
            >
              <Award className="h-4 w-4 text-cyan-400" aria-hidden="true" />
              <span>Leaderboard</span>
            </Link>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-[#111629] p-5 transition hover:border-violet-500/30">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-100">Server-Synced Timer</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Accurate countdowns enforced on the server with automatic submission on expiry.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111629] p-5 transition hover:border-violet-500/30">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-500/30 bg-violet-500/10 text-violet-400">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-100">Auto-Save & Review</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Every answer is saved immediately, with mark-for-review and a live question palette.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111629] p-5 transition hover:border-violet-500/30">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-100">Proctored Integrity</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Transparent focus, tab-switch, and fullscreen monitoring for fair administration.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Home;
