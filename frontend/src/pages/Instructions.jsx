import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Award, CheckCircle2, PlayCircle } from 'lucide-react';
import api from '../services/api';

const Instructions = () => {
  const navigate = useNavigate();
  const [hasAttempted, setHasAttempted] = useState(false);
  const [quizId, setQuizId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const checkAttempt = async () => {
      try {
        const { data: quizzes } = await api.get('/quiz/quizzes');
        if (!Array.isArray(quizzes) || quizzes.length === 0) {
          setError('No quizzes are currently available.');
          return;
        }
        const firstId = quizzes[0].id;
        setQuizId(firstId);
        const { data } = await api.get(`/quiz/quizzes/${firstId}/attempt`);
        if (data.hasAttempted) {
          setHasAttempted(true);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to check quiz status.');
      } finally {
        setLoading(false);
      }
    };
    checkAttempt();
  }, []);

  return (
    <div className="mx-auto w-full max-w-3xl py-8">
      <div className="rounded-2xl border border-white/10 bg-[#111629] p-6 shadow-2xl sm:p-8">
        <h1 className="border-b border-white/10 pb-4 text-2xl font-bold text-slate-50 sm:text-3xl">
          Quiz Instructions
        </h1>

        <ul className="mt-6 space-y-3 text-sm leading-relaxed text-slate-300 sm:text-base">
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" aria-hidden="true" />
            <span>The quiz consists of multiple-choice questions.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" aria-hidden="true" />
            <span>You will have a fixed time limit; when the timer reaches zero, it auto-submits.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" aria-hidden="true" />
            <span>Do not refresh the page during the quiz to avoid losing unsaved selections.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
            <span className="font-medium text-amber-200">You can only submit this quiz once.</span>
          </li>
        </ul>

        <div className="mt-8 flex flex-col items-center justify-center gap-3">
          {loading ? (
            <p className="text-sm text-slate-400">Checking your quiz status…</p>
          ) : error ? (
            <p className="text-sm text-red-300">{error}</p>
          ) : hasAttempted ? (
            <div className="text-center">
              <p className="mb-4 text-base font-semibold text-amber-300">
                You have already completed this quiz.
              </p>
              <button
                type="button"
                onClick={() => navigate('/leaderboard')}
                className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet-500"
              >
                <Award className="h-4 w-4" aria-hidden="true" />
                <span>View Leaderboard</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/quiz', { state: { quizId } })}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500"
            >
              <PlayCircle className="h-4 w-4" aria-hidden="true" />
              <span>I Understand, Start Quiz</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default Instructions;
