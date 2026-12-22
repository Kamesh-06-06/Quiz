import { useEffect, useState } from 'react';
import { Lock, Save, ShieldPlus, Users } from 'lucide-react';
import api from '../../services/api';

export default function AdminSettings() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [admins, setAdmins] = useState([]);
  const [newAdmin, setNewAdmin] = useState({ name: '', username: '', email: '', password: '' });
  const [creatingAdmin, setCreatingAdmin] = useState(false);

  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPass, setSavingPass] = useState(false);

  const loadSettingsData = async () => {
    try {
      const [meRes, adminsRes] = await Promise.all([
        api.get('/auth/me'),
        api.get('/admin/admins'),
      ]);
      if (meRes.data?.user) {
        setName(meRes.data.user.name || '');
        setEmail(meRes.data.user.email || '');
      }
      setAdmins(adminsRes.data || []);
    } catch {
      // Ignore transient load error
    }
  };

  useEffect(() => {
    loadSettingsData();
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setError('');
    setStatusMsg('');
    setSavingProfile(true);
    try {
      const { data } = await api.put('/admin/profile', { name, email });
      setStatusMsg(data.message);
      await loadSettingsData();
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

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setError('');
    setStatusMsg('');
    setCreatingAdmin(true);
    try {
      const { data } = await api.post('/admin/create', newAdmin);
      setStatusMsg(data.message);
      setNewAdmin({ name: '', username: '', email: '', password: '' });
      await loadSettingsData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create administrator account.');
    } finally {
      setCreatingAdmin(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-50">Settings</h1>
        <p className="text-sm text-slate-400">
          Manage your administrator profile, security credentials, and separate admin accounts.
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

        <form onSubmit={handleCreateAdmin} className="space-y-4 rounded-2xl border border-white/10 bg-[#111629] p-6">
          <div className="flex items-center gap-2">
            <ShieldPlus className="h-4 w-4 text-violet-400" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-100">Create Admin Account</h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="new-adm-name" className="mb-1 block text-xs font-medium text-slate-300">
                Full Name
              </label>
              <input
                id="new-adm-name"
                type="text"
                value={newAdmin.name}
                onChange={(e) => setNewAdmin({ ...newAdmin, name: e.target.value })}
                placeholder="Co-Admin Name…"
                className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="new-adm-user" className="mb-1 block text-xs font-medium text-slate-300">
                Username
              </label>
              <input
                id="new-adm-user"
                type="text"
                required
                value={newAdmin.username}
                onChange={(e) => setNewAdmin({ ...newAdmin, username: e.target.value })}
                placeholder="admin2…"
                className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="new-adm-email" className="mb-1 block text-xs font-medium text-slate-300">
                Email Address
              </label>
              <input
                id="new-adm-email"
                type="email"
                required
                value={newAdmin.email}
                onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
                placeholder="coadmin@example.com…"
                className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="new-adm-pass" className="mb-1 block text-xs font-medium text-slate-300">
                Password (min 6 chars)
              </label>
              <input
                id="new-adm-pass"
                type="password"
                required
                minLength={6}
                value={newAdmin.password}
                onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
                placeholder="Strong password…"
                className="h-10 w-full rounded-xl border border-white/10 bg-[#090B16] px-3 text-sm text-slate-100"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={creatingAdmin}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-60"
          >
            <ShieldPlus className="h-4 w-4" aria-hidden="true" />
            <span>{creatingAdmin ? 'Creating…' : 'Create Admin Account'}</span>
          </button>
        </form>

        <div className="rounded-2xl border border-white/10 bg-[#111629] p-6">
          <div className="mb-4 flex items-center gap-2">
            <Users className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-100">Administrator Accounts</h2>
          </div>
          <div className="space-y-2.5">
            {admins.length === 0 ? (
              <p className="text-xs text-slate-400">No administrator accounts loaded.</p>
            ) : (
              admins.map((adm) => (
                <div
                  key={adm.id}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-[#090B16] px-4 py-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-100">{adm.name || adm.username}</p>
                    <p className="text-slate-400">
                      @{adm.username} {adm.email ? `• ${adm.email}` : ''}
                    </p>
                  </div>
                  <span className="rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-0.5 text-[11px] font-medium text-violet-300">
                    Admin
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
