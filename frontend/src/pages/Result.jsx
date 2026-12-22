import { useLocation, useNavigate } from 'react-router-dom';
import { Award, Home } from 'lucide-react';

const Result = () => {
  const { state } = useLocation();
  const navigate = useNavigate();

  if (!state || !state.result) {
    return (
      <div className="mx-auto mt-12 max-w-md rounded-2xl border border-white/10 bg-[#111629] p-6 text-center text-sm text-slate-300">
        No result data available.
      </div>
    );
  }

  const { result, studentName } = state;
  const percentage =
    result.total_questions > 0
      ? Math.round((result.correct_answers / result.total_questions) * 100)
      : 0;

  return (
    <div className="mx-auto w-full max-w-2xl py-10">
      <div className="rounded-2xl border border-white/10 bg-[#111629] p-6 text-center shadow-2xl sm:p-8">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-400">
          <Award className="h-7 w-7" aria-hidden="true" />
        </div>

        <h1 className="text-2xl font-bold text-slate-50 sm:text-3xl">Quiz Completed</h1>
        <p className="mt-2 text-sm text-slate-400 sm:text-base">
          {studentName}, your submission has been recorded.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-[#090B16] p-5 text-left text-sm tabular-nums">
          <div className="text-slate-400">Score</div>
          <div className="text-right font-bold text-slate-50">
            {result.score} / {result.total_questions}
          </div>

          <div className="text-slate-400">Correct Answers</div>
          <div className="text-right font-bold text-emerald-400">{result.correct_answers}</div>

          <div className="text-slate-400">Wrong Answers</div>
          <div className="text-right font-bold text-red-400">{result.wrong_answers}</div>

          <div className="text-slate-400">Percentage</div>
          <div className="text-right font-bold text-cyan-300">{percentage}%</div>

          <div className="text-slate-400">Time Taken</div>
          <div className="text-right font-bold text-slate-100">{result.timeTaken}</div>
        </div>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => navigate('/leaderboard')}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-violet-500/40 bg-violet-500/10 px-6 py-2.5 text-sm font-semibold text-violet-200 transition hover:bg-violet-500/20"
          >
            <Award className="h-4 w-4" aria-hidden="true" />
            <span>View Leaderboard</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>Back to Home</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Result;
