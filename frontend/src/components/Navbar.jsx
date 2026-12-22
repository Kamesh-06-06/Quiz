import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

const Navbar = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const role = localStorage.getItem('role');

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('user');
    localStorage.removeItem('assignedExam');
    navigate('/login');
  };

  return (
    <nav className="sticky top-0 z-30 border-b border-white/10 bg-[#111629]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 text-lg font-bold text-slate-50">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600 text-white">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </div>
          <span translate="no">ExamFlow</span>
        </Link>

        <div className="flex items-center gap-3 text-sm">
          <Link to="/" className="text-slate-300 transition hover:text-white">
            Home
          </Link>
          <Link to="/leaderboard" className="text-slate-300 transition hover:text-white">
            Leaderboard
          </Link>

          {!token ? (
            <>
              <Link
                to="/login"
                className="rounded-xl border border-white/10 bg-[#19213A] px-3.5 py-2 font-medium text-slate-100 transition hover:border-violet-500/40"
              >
                Candidate Login
              </Link>
              <Link
                to="/admin"
                className="rounded-xl bg-violet-600 px-3.5 py-2 font-medium text-white transition hover:bg-violet-500"
              >
                Admin
              </Link>
            </>
          ) : (
            <>
              {role === 'admin' ? (
                <Link
                  to="/admin/dashboard"
                  className="rounded-xl border border-violet-500/30 bg-violet-500/15 px-3.5 py-2 font-medium text-violet-200 transition hover:bg-violet-500/25"
                >
                  Admin Console
                </Link>
              ) : (
                <Link
                  to="/dashboard"
                  className="rounded-xl border border-violet-500/30 bg-violet-500/15 px-3.5 py-2 font-medium text-violet-200 transition hover:bg-violet-500/25"
                >
                  Dashboard
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2 font-medium text-red-300 transition hover:bg-red-500/20"
              >
                Logout
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
