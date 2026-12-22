import { STATUS_MAP } from '../utils/constants';

export function StatusBadge({ status }) {
  const meta = STATUS_MAP[status] || {
    label: status || 'Unknown',
    color: 'bg-slate-100 text-slate-700 border-slate-200',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${meta.color}`}
    >
      {meta.label}
    </span>
  );
}
