export default function StatCard({ title, value, subtitle, icon: Icon, accent = 'violet' }) {
  const accentStyles = {
    violet: 'border-violet-500/20 bg-violet-500/10 text-violet-400',
    indigo: 'border-indigo-500/20 bg-indigo-500/10 text-indigo-400',
    cyan: 'border-cyan-500/20 bg-cyan-500/10 text-cyan-400',
    green: 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400',
    red: 'border-red-500/20 bg-red-500/10 text-red-400',
    amber: 'border-amber-500/20 bg-amber-500/10 text-amber-400',
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-[#111629] p-5 transition-colors hover:border-violet-500/30 hover:bg-[#151b32]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium uppercase tracking-wider text-slate-400">
            {title}
          </p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-50 tabular-nums">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 truncate text-xs text-slate-400">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
              accentStyles[accent] || accentStyles.violet
            }`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
        )}
      </div>
    </div>
  );
}
