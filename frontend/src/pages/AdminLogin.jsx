import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, Lock, Mail, Shield, User } from 'lucide-react';
import api from '../services/api';

const AdminLogin = () => {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  const [regForm, setRegForm] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    inviteCode: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/admin/login', {
        identifier: identifier.trim(),
        password,
      });
      localStorage.setItem('token', data.token);
      localStorage.setItem('role', 'admin');
      if (data.admin) {
        localStorage.setItem('user', JSON.stringify(data.admin));
      }
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/admin/register', regForm);
      localStorage.setItem('token', data.token);
      localStorage.setItem('role', 'admin');
      if (data.admin) {
        localStorage.setItem('user', JSON.stringify(data.admin));
      }
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create admin account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-grow items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111629] p-6 shadow-2xl sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-400">
            <Shield className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-slate-50">Admin Portal</h1>
          <p className="mt-1 text-sm text-slate-400">
            {mode === 'login'
              ? 'Sign in with your administrator email or username.'
              : 'Create an administrator account (first-time setup or with invite code).'}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Admin authentication mode"
          className="mb-6 grid grid-cols-2 rounded-xl border border-white/10 bg-[#090B16] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              mode === 'login'
                ? 'bg-violet-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              mode === 'register'
                ? 'bg-violet-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Create Account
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

        {mode === 'login' ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="admin-identifier" className="mb-1.5 block text-xs font-medium text-slate-300">
                Email or Username
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="admin-identifier"
                  name="identifier"
                  type="text"
                  required
                  autoComplete="username"
                  spellCheck={false}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="admin@example.com or admin…"
                  className="h-11 w-full rounded-xl border border-white/10 bg-[#090B16] pl-10 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-password" className="mb-1.5 block text-xs font-medium text-slate-300">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="admin-password"
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password…"
                  className="h-11 w-full rounded-xl border border-white/10 bg-[#090B16] pl-10 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex h-11 w-full items-center justify-center rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-60"
            >
              {loading ? 'Signing In…' : 'Sign In to Admin Console'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label htmlFor="adm-reg-name" className="mb-1 block text-xs font-medium text-slate-300">
                Full Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="adm-reg-name"
                  type="text"
                  required
                  value={regForm.name}
                  onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                  placeholder="Administrator Name…"
                  className="h-11 w-full rounded-xl border border-white/10 bg-[#090B16] pl-10 pr-3 text-sm text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="adm-reg-user" className="mb-1 block text-xs font-medium text-slate-300">
                  Username
                </label>
                <input
                  id="adm-reg-user"
                  type="text"
                  required
                  value={regForm.username}
                  onChange={(e) => setRegForm({ ...regForm, username: e.target.value })}
                  placeholder="admin…"
                  className="h-11 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="adm-reg-email" className="mb-1 block text-xs font-medium text-slate-300">
                  Email
                </label>
                <input
                  id="adm-reg-email"
                  type="email"
                  required
                  value={regForm.email}
                  onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                  placeholder="admin@example.com…"
                  className="h-11 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
                />
              </div>
            </div>

            <div>
              <label htmlFor="adm-reg-pass" className="mb-1 block text-xs font-medium text-slate-300">
                Password (min 6 chars)
              </label>
              <input
                id="adm-reg-pass"
                type="password"
                required
                minLength={6}
                value={regForm.password}
                onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                placeholder="Create a password…"
                className="h-11 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="adm-reg-invite" className="mb-1 block text-xs font-medium text-slate-300">
                Invite Code (not needed if creating first admin)
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="adm-reg-invite"
                  type="text"
                  value={regForm.inviteCode}
                  onChange={(e) => setRegForm({ ...regForm, inviteCode: e.target.value })}
                  placeholder="Optional invite code…"
                  className="h-11 w-full rounded-xl border border-white/10 bg-[#090B16] pl-10 pr-3 text-sm text-slate-100"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex h-11 w-full items-center justify-center rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-60"
            >
              {loading ? 'Creating Account…' : 'Create Admin Account'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default AdminLogin;
