import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Send } from 'lucide-react';
import api from '../services/api';
import Timer from '../components/Timer';
import QuestionCard from '../components/QuestionCard';

const Quiz = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const startTime = useRef(Date.now());

  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        let targetId = location.state?.quizId;
        if (!targetId) {
          const { data: quizzes } = await api.get('/quiz/quizzes');
          if (!Array.isArray(quizzes) || quizzes.length === 0) {
            setError('No quizzes are available right now.');
            return;
          }
          targetId = quizzes[0].id;
        }

        const attemptRes = await api.get(`/quiz/quizzes/${targetId}/attempt`);
        if (attemptRes.data.hasAttempted) {
          setError('You have already submitted this quiz.');
          return;
        }

        const [{ data: qData }, { data: qsData }] = await Promise.all([
          api.get(`/quiz/quizzes/${targetId}`),
          api.get(`/quiz/quizzes/${targetId}/questions`),
        ]);
        setQuiz(qData);
        setQuestions(qsData);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load quiz. Please verify database connectivity.');
      }
    };
    fetchQuiz();
  }, [location.state]);

  const handleSelect = (option) => {
    setAnswers({ ...answers, [questions[currentIndex].id]: option });
  };

  const calculateTimeTaken = () => {
    const diff = Math.floor((Date.now() - startTime.current) / 1000);
    const m = Math.floor(diff / 60);
    const s = diff % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleSubmit = async () => {
    if (isSubmitting || !quiz) return;
    setIsSubmitting(true);
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const timeTaken = calculateTimeTaken();

      const payload = {
        studentId: user.id,
        quizId: quiz.id,
        answers,
        timeTaken,
      };

      const { data } = await api.post('/quiz/submit', payload);
      navigate('/result', { state: { result: data.result, studentName: user.name } });
    } catch (err) {
      setError(err.response?.data?.message || 'Submission failed. Please try again.');
      setIsSubmitting(false);
    }
  };

  if (error) {
    return (
      <div className="mx-auto mt-10 max-w-lg rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center">
        <p className="text-sm text-red-200">{error}</p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mt-4 rounded-xl bg-[#19213A] px-4 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
        >
          Back to Home
        </button>
      </div>
    );
  }

  if (!quiz || questions.length === 0) {
    return <div className="py-16 text-center text-sm text-slate-400">Loading quiz…</div>;
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 py-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#111629] p-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-lg font-bold text-slate-50 sm:text-xl">{quiz.title}</h1>
        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <span className="text-xs font-semibold text-slate-400 tabular-nums sm:text-sm">
            Question {currentIndex + 1} of {questions.length}
          </span>
          <Timer initialMinutes={quiz.duration} onTimeUp={handleSubmit} />
        </div>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-[#19213A]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-300"
          style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
        />
      </div>

      <QuestionCard
        question={questions[currentIndex]}
        index={currentIndex}
        selectedOption={answers[questions[currentIndex].id]}
        onSelect={handleSelect}
      />

      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          disabled={currentIndex === 0}
          onClick={() => setCurrentIndex((c) => c - 1)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#111629] px-5 py-2.5 text-sm font-medium text-slate-200 transition hover:border-violet-500/40 disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span>Previous</span>
        </button>

        {currentIndex === questions.length - 1 ? (
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>{isSubmitting ? 'Submitting…' : 'Submit Quiz'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCurrentIndex((c) => c + 1)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500"
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
};

export default Quiz;
