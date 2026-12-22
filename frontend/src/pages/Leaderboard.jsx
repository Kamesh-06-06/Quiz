import { useEffect, useState } from 'react';
import { Award } from 'lucide-react';
import api from '../services/api';

const Leaderboard = () => {
  const [board, setBoard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const { data } = await api.get('/leaderboard');
        setBoard(data);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load leaderboard.');
      } finally {
        setLoading(false);
      }
    };
    fetchLeaderboard();
  }, []);

  return (
    <div className="mx-auto w-full max-w-4xl py-8">
      <div className="mb-6 flex items-center justify-center gap-2.5 text-center">
        <Award className="h-7 w-7 text-cyan-400" aria-hidden="true" />
        <h1 className="text-2xl font-bold text-slate-50 sm:text-3xl">Top 10 Leaderboard</h1>
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-center text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111629] shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-[#19213A]/70 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <th className="px-4 py-3.5">Rank</th>
                <th className="px-4 py-3.5">Student Name</th>
                <th className="px-4 py-3.5">Institution</th>
                <th className="px-4 py-3.5">Score</th>
                <th className="px-4 py-3.5">Time Taken</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-4 py-8 text-center text-slate-400">
                    Loading leaderboard…
                  </td>
                </tr>
              ) : board.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-4 py-8 text-center text-slate-400">
                    No records found yet.
                  </td>
                </tr>
              ) : (
                board.map((row, idx) => (
                  <tr key={idx} className="transition hover:bg-white/[0.03]">
                    <td className="px-4 py-3.5 font-bold text-violet-300 tabular-nums">#{idx + 1}</td>
                    <td className="px-4 py-3.5 font-semibold text-slate-100">{row.name}</td>
                    <td className="px-4 py-3.5 text-slate-400">{row.institution || '—'}</td>
                    <td className="px-4 py-3.5 font-bold text-cyan-300 tabular-nums">{row.score}</td>
                    <td className="px-4 py-3.5 font-mono text-slate-400 tabular-nums">{row.time_taken}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Leaderboard;
