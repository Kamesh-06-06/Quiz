import EmptyState from '../../components/common/EmptyState.jsx';

export default function AdminSectionPlaceholder({ title, description }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-50">{title}</h1>
        <p className="text-sm text-slate-400">{description}</p>
      </div>
      <div className="rounded-2xl border border-white/10 bg-[#111629] p-6">
        <EmptyState
          title={`${title} module`}
          description="This workspace is scheduled for implementation in the next phase."
        />
      </div>
    </div>
  );
}
