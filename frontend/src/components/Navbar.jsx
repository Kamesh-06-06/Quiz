import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, ShieldCheck, X } from 'lucide-react';

const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const role = localStorage.getItem('role');

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('user');
    localStorage.removeItem('assignedExam');
    setMobileOpen(false);
    navigate('/login');
  };

  const navLinks = (
    <>
      <Link
        to="/"
        onClick={() => setMobileOpen(false)}
        className="text-slate-300 transition hover:text-white"
      >
        Home
      </Link>
      <Link
        to="/leaderboard"
        onClick={() => setMobileOpen(false)}
        className="text-slate-300 transition hover:text-white"
      >
        Leaderboard
      </Link>

      {!token ? (
        <>
          <Link
            to="/login"
            onClick={() => setMobileOpen(false)}
            className="rounded-xl border border-white/10 bg-[#19213A] px-3.5 py-2 text-center font-medium text-slate-100 transition hover:border-violet-500/40"
          >
            Candidate Login
          </Link>
          <Link
            to="/admin"
            onClick={() => setMobileOpen(false)}
            className="rounded-xl bg-violet-600 px-3.5 py-2 text-center font-medium text-white transition hover:bg-violet-500"
          >
            Admin
          </Link>
        </>
      ) : (
        <>
          {role === 'admin' ? (
            <Link
              to="/admin/dashboard"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl border border-violet-500/30 bg-violet-500/15 px-3.5 py-2 text-center font-medium text-violet-200 transition hover:bg-violet-500/25"
            >
              Admin Console
            </Link>
          ) : (
            <Link
              to="/dashboard"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl border border-violet-500/30 bg-violet-500/15 px-3.5 py-2 text-center font-medium text-violet-200 transition hover:bg-violet-500/25"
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
    </>
  );

  return (
    <nav className="sticky top-0 z-30 border-b border-white/10 bg-[#111629]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 text-lg font-bold text-slate-50">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600 text-white">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </div>
          <span translate="no">ExamFlow</span>
        </Link>

        <div className="hidden items-center gap-4 text-sm sm:flex">{navLinks}</div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white sm:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="flex flex-col gap-3 border-t border-white/10 bg-[#111629] px-4 py-4 text-sm sm:hidden">
          {navLinks}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
