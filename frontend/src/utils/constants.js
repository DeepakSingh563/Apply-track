export const APPLICATION_STATUSES = [
  { value: 'saved', label: 'Saved', color: 'bg-slate-100 text-slate-700 border-slate-200', chartColor: '#64748B' },
  { value: 'applied', label: 'Applied', color: 'bg-blue-50 text-blue-700 border-blue-200', chartColor: '#2563EB' },
  { value: 'assessment', label: 'Assessment', color: 'bg-amber-50 text-amber-700 border-amber-200', chartColor: '#F59E0B' },
  { value: 'interview', label: 'Interview', color: 'bg-indigo-50 text-indigo-700 border-indigo-200', chartColor: '#4F46E5' },
  { value: 'offer', label: 'Offer', color: 'bg-green-50 text-green-700 border-green-200', chartColor: '#16A34A' },
  { value: 'rejected', label: 'Rejected', color: 'bg-red-50 text-red-700 border-red-200', chartColor: '#DC2626' },
  { value: 'withdrawn', label: 'Withdrawn', color: 'bg-zinc-100 text-zinc-600 border-zinc-200', chartColor: '#94A3B8' },
];

export const STATUS_MAP = Object.fromEntries(APPLICATION_STATUSES.map((s) => [s.value, s]));

export const JOB_TYPES = [
  { value: 'internship', label: 'Internship' },
  { value: 'full-time', label: 'Full-time' },
  { value: 'part-time', label: 'Part-time' },
  { value: 'contract', label: 'Contract' },
  { value: 'freelance', label: 'Freelance' },
];

export const SOURCE_PLATFORMS = [
  'LinkedIn',
  'Internshala',
  'Naukri',
  'Wellfound',
  'Company Website',
  'Other',
];

export const EXPERIENCE_LEVELS = [
  { value: 'student', label: 'College Student' },
  { value: 'fresher', label: 'Fresh Graduate' },
  { value: '0-1 years', label: '0–1 Years' },
  { value: '1-3 years', label: '1–3 Years' },
  { value: '3+ years', label: '3+ Years' },
];

export const REMINDER_TYPES = [
  { value: 'deadline', label: 'Deadline' },
  { value: 'follow-up', label: 'Follow-up' },
  { value: 'interview', label: 'Interview' },
  { value: 'custom', label: 'Custom' },
];

export function formatDate(value, options = {}) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...options,
  });
}

export function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function toInputDate(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function toInputDateTime(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export function isOverdue(value) {
  if (!value) return false;
  return new Date(value).getTime() < Date.now();
}
