import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, KeyRound, Mail, ShieldCheck, User } from 'lucide-react';
import api from '../services/api';

const Login = () => {
  const [mode, setMode] = useState('room'); // 'room' | 'student'
  const [name, setName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleRoomLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/room-login', {
        name: name.trim(),
        roomCode: roomCode.trim().toUpperCase(),
      });
      localStorage.setItem('token', data.token);
      localStorage.setItem('role', 'exam_user');
      localStorage.setItem('user', JSON.stringify(data.user));
      localStorage.setItem('assignedExam', JSON.stringify(data.exam));
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to verify room code.');
    } finally {
      setLoading(false);
    }
  };

  const handleStudentLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/students/login', {
        email: email.trim(),
        password,
      });
      localStorage.setItem('token', data.token);
      localStorage.setItem('role', 'student');
      localStorage.setItem('user', JSON.stringify(data.student));
      navigate('/instructions');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-grow items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111629] p-6 shadow-2xl sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-violet-500/30 bg-violet-500/15 text-violet-400">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-slate-50">Candidate Sign In</h1>
          <p className="mt-1 text-sm text-slate-400">
            Enter your name and room code to access your examination.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Sign in method"
          className="mb-6 grid grid-cols-2 rounded-xl border border-white/10 bg-[#090B16] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'room'}
            onClick={() => {
              setMode('room');
              setError('');
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              mode === 'room'
                ? 'bg-violet-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Room Code Entry
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'student'}
            onClick={() => {
              setMode('student');
              setError('');
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              mode === 'student'
                ? 'bg-violet-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Student Account
          </button>
        </div>

        {error && (
          <div
            role="alert"
            aria-live="polite"
            className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
          >
            {error}
          </div>
        )}

        {mode === 'room' ? (
          <form onSubmit={handleRoomLogin} className="space-y-4">
            <div>
              <label htmlFor="candidate-name" className="mb-1.5 block text-xs font-medium text-slate-300">
                Full Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="candidate-name"
                  name="name"
                  type="text"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name…"
                  className="h-11 w-full rounded-xl border border-white/10 bg-[#090B16] pl-10 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="room-code" className="mb-1.5 block text-xs font-medium text-slate-300">
                Room Code
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="room-code"
                  name="roomCode"
                  type="text"
                  required
                  spellCheck={false}
                  autoComplete="off"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  placeholder="e.g. EXM-4821…"
                  className="h-11 w-full rounded-xl border border-white/10 bg-[#090B16] pl-10 pr-3 text-sm uppercase tracking-wider text-slate-100 placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-500 focus:border-violet-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-60"
            >
              <span>{loading ? 'Verifying Room…' : 'Enter Examination Room'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleStudentLogin} className="space-y-4">
            <div>
              <label htmlFor="student-email" className="mb-1.5 block text-xs font-medium text-slate-300">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="student-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  spellCheck={false}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@example.com…"
                  className="h-11 w-full rounded-xl border border-white/10 bg-[#090B16] pl-10 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="student-password" className="mb-1.5 block text-xs font-medium text-slate-300">
                Password
              </label>
              <input
                id="student-password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password…"
                className="h-11 w-full rounded-xl border border-white/10 bg-[#090B16] px-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-60"
            >
              <span>{loading ? 'Signing In…' : 'Sign In'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <p className="pt-2 text-center text-xs text-slate-400">
              Need a student account?{' '}
              <Link to="/register" className="font-medium text-violet-400 hover:text-violet-300">
                Register here
              </Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
};

export default Login;
