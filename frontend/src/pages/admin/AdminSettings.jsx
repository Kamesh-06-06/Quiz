import { useEffect, useState } from 'react';
import { Lock, Save } from 'lucide-react';
import api from '../../services/api';

export default function AdminSettings() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPass, setSavingPass] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get('/auth/me');
        if (data?.user) {
          setName(data.user.name || '');
          setEmail(data.user.email || '');
        }
      } catch {
        // Ignore transient profile load error
      }
    })();
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setError('');
    setStatusMsg('');
    setSavingProfile(true);
    try {
      const { data } = await api.put('/admin/profile', { name, email });
      setStatusMsg(data.message);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError('');
    setStatusMsg('');
    setSavingPass(true);
    try {
      const { data } = await api.put('/admin/password', { currentPassword, newPassword });
      setStatusMsg(data.message);
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update password.');
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-50">Settings</h1>
        <p className="text-sm text-slate-400">
          Manage your administrator profile and security credentials.
        </p>
      </div>

      {statusMsg && (
        <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          {statusMsg}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form onSubmit={handleSaveProfile} className="space-y-4 rounded-2xl border border-white/10 bg-[#111629] p-6">
          <h2 className="text-base font-semibold text-slate-100">Administrator Profile</h2>
          <div>
            <label htmlFor="adm-name" className="mb-1 block text-xs font-medium text-slate-300">
              Display Name
            </label>
            <input
              id="adm-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Administrator…"
              className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="adm-email" className="mb-1 block text-xs font-medium text-slate-300">
              Email Address (used for email login)
            </label>
            <input
              id="adm-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com…"
              className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-60"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>{savingProfile ? 'Saving…' : 'Save Profile'}</span>
          </button>
        </form>

        <form onSubmit={handleChangePassword} className="space-y-4 rounded-2xl border border-white/10 bg-[#111629] p-6">
          <h2 className="text-base font-semibold text-slate-100">Change Password</h2>
          <div>
            <label htmlFor="cur-pass" className="mb-1 block text-xs font-medium text-slate-300">
              Current Password
            </label>
            <input
              id="cur-pass"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="new-pass" className="mb-1 block text-xs font-medium text-slate-300">
              New Password (min 6 chars)
            </label>
            <input
              id="new-pass"
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
            />
          </div>
          <button
            type="submit"
            disabled={savingPass}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#19213A] px-4 py-2 text-sm font-semibold text-slate-100 hover:border-violet-500/40 disabled:opacity-60"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>{savingPass ? 'Updating…' : 'Update Password'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
