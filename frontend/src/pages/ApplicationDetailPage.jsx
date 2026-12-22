import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ExternalLink,
  Pencil,
  Trash2,
  MapPin,
  Banknote,
  Calendar,
  Clock,
  Globe,
  CheckCircle2,
  Circle,
  Plus,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { APPLICATION_STATUSES, formatDate, formatDateTime, isOverdue } from '../utils/constants';
import { StatusBadge } from '../components/StatusBadge';
import { PageLoader } from '../components/Feedback';
import { ApplicationFormModal } from '../components/ApplicationFormModal';
import { ConfirmDialog, Modal } from '../components/Modal';
import { useToast } from '../context/ToastContext';

export default function ApplicationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { triggerRefresh } = useOutletContext();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [statusNote, setStatusNote] = useState('');
  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [reminderForm, setReminderForm] = useState({ title: '', type: 'follow-up', dueAt: '', notes: '' });
  const [savingReminder, setSavingReminder] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/applications/${id}`);
      setData(res.data.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Application not found'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleStatusChange = async (nextStatus) => {
    try {
      await api.patch(`/applications/${id}/status`, {
        status: nextStatus,
        note: statusNote.trim() || undefined,
      });
      setStatusNote('');
      toast.success(`Status updated to ${nextStatus}`);
      loadDetail();
      triggerRefresh();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update status'));
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/applications/${id}`);
      toast.success('Application deleted');
      triggerRefresh();
      navigate('/applications', { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete application'));
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleReminder = async (rem) => {
    try {
      await api.patch(`/reminders/${rem._id}/complete`, { completed: !rem.completed });
      loadDetail();
      triggerRefresh();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update reminder'));
    }
  };

  const handleCreateReminder = async (e) => {
    e.preventDefault();
    if (!reminderForm.title.trim() || !reminderForm.dueAt) return;
    setSavingReminder(true);
    try {
      await api.post('/reminders', {
        applicationId: id,
        title: reminderForm.title.trim(),
        type: reminderForm.type,
        dueAt: new Date(reminderForm.dueAt).toISOString(),
        notes: reminderForm.notes.trim(),
      });
      toast.success('Reminder added');
      setReminderForm({ title: '', type: 'follow-up', dueAt: '', notes: '' });
      setReminderModalOpen(false);
      loadDetail();
      triggerRefresh();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to add reminder'));
    } finally {
      setSavingReminder(false);
    }
  };

  if (loading) return <PageLoader label="Loading application details..." />;

  if (error || !data?.application) {
    return (
      <div className="space-y-4">
        <Link to="/applications" className="inline-flex items-center gap-1.5 text-sm text-ink-secondary hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> Back to Applications
        </Link>
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-danger">
          {error || 'Application not found.'}
        </div>
      </div>
    );
  }

  const { application: app, activities = [], reminders = [] } = data;

  return (
    <div className="space-y-6">
      {/* Top breadcrumb + actions */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <Link
            to="/applications"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Applications
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-ink">{app.jobTitle}</h1>
            <StatusBadge status={app.status} />
          </div>
          <p className="mt-1 text-base font-medium text-ink-secondary">{app.company}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {app.jobUrl && (
            <a
              href={app.jobUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary"
            >
              Original Posting <ExternalLink className="h-4 w-4" />
            </a>
          )}
          <button type="button" onClick={() => setEditOpen(true)} className="btn-secondary">
            <Pencil className="h-4 w-4" /> Edit
          </button>
          <button type="button" onClick={() => setDeleteOpen(true)} className="btn-danger">
            <Trash2 className="h-4 w-4" /> Delete
          </button>
        </div>
      </div>

      {/* Key metadata strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="card p-4">
          <div className="flex items-center gap-1.5 text-xs text-ink-secondary">
            <MapPin className="h-3.5 w-3.5" /> Location
          </div>
          <p className="mt-1 text-sm font-medium text-ink">{app.location || 'Not specified'}</p>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-1.5 text-xs text-ink-secondary">
            <Banknote className="h-3.5 w-3.5" /> Compensation
          </div>
          <p className="mt-1 text-sm font-medium text-ink">{app.salary || 'Not specified'}</p>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-1.5 text-xs text-ink-secondary">
            <Globe className="h-3.5 w-3.5" /> Source / Type
          </div>
          <p className="mt-1 text-sm font-medium capitalize text-ink">
            {app.sourcePlatform || 'Other'} · {app.jobType || '—'}
          </p>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-1.5 text-xs text-ink-secondary">
            <Calendar className="h-3.5 w-3.5" /> Applied On
          </div>
          <p className="mt-1 text-sm font-medium text-ink">{formatDate(app.appliedAt)}</p>
        </div>
      </div>

      {/* Main grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Status update card */}
          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Update Application Stage</h2>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Every stage update is recorded in the activity timeline below.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {APPLICATION_STATUSES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => handleStatusChange(s.value)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    app.status === s.value
                      ? 'border-primary bg-primary text-white'
                      : 'border-slate-200 bg-white text-ink-secondary hover:bg-slate-50 hover:text-ink'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              placeholder="Optional note to attach with your next status change (e.g. HR phone screen completed)..."
              className="input mt-3 text-xs"
            />
          </section>

          {/* Job description */}
          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Job Description</h2>
            {app.description ? (
              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">{app.description}</p>
            ) : (
              <p className="mt-2 text-sm text-ink-secondary">No job description saved for this opportunity.</p>
            )}
          </section>

          {/* Notes */}
          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Personal Notes</h2>
            {app.notes ? (
              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">{app.notes}</p>
            ) : (
              <p className="mt-2 text-sm text-ink-secondary">
                No notes yet. Click Edit to add referral contacts or preparation notes.
              </p>
            )}
          </section>

          {/* Activity Timeline */}
          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Activity Timeline</h2>
            {activities.length === 0 ? (
              <p className="mt-3 text-sm text-ink-secondary">No activity recorded yet.</p>
            ) : (
              <ol className="mt-4 space-y-4 border-l-2 border-slate-100 pl-4">
                {activities.map((act) => (
                  <li key={act._id} className="relative">
                    <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-primary" />
                    <p className="text-sm text-ink">{act.description}</p>
                    <p className="mt-0.5 text-xs text-ink-secondary">{formatDateTime(act.createdAt)}</p>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        {/* Right rail: Dates & Reminders */}
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Important Dates</h2>
            <dl className="mt-3 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <dt className="flex items-center gap-1.5 text-ink-secondary">
                  <Calendar className="h-4 w-4" /> Deadline
                </dt>
                <dd className="font-medium text-ink">{formatDate(app.deadline)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="flex items-center gap-1.5 text-ink-secondary">
                  <Clock className="h-4 w-4" /> Follow-up
                </dt>
                <dd className="font-medium text-ink">{formatDate(app.followUpDate)}</dd>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                <dt className="text-ink-secondary">Added</dt>
                <dd className="text-ink">{formatDate(app.createdAt)}</dd>
              </div>
              <div className="flex items-center justify-between text-xs">
                <dt className="text-ink-secondary">Last updated</dt>
                <dd className="text-ink">{formatDate(app.updatedAt)}</dd>
              </div>
            </dl>
          </section>

          <section className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-ink">Reminders</h2>
              <button
                type="button"
                onClick={() => {
                  setReminderForm({
                    title: `Follow up with ${app.company}`,
                    type: 'follow-up',
                    dueAt: '',
                    notes: '',
                  });
                  setReminderModalOpen(true);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
            {reminders.length === 0 ? (
              <p className="mt-3 text-xs text-ink-secondary">No reminders linked to this application.</p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {reminders.map((rem) => {
                  const overdue = !rem.completed && isOverdue(rem.dueAt);
                  return (
                    <li
                      key={rem._id}
                      className="flex items-start gap-2.5 rounded-lg border border-slate-100 bg-slate-50/70 p-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleReminder(rem)}
                        className="mt-0.5 text-slate-400 hover:text-success"
                        aria-label="Toggle reminder complete"
                      >
                        {rem.completed ? (
                          <CheckCircle2 className="h-4 w-4 text-success" />
                        ) : (
                          <Circle className="h-4 w-4" />
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className={`text-xs font-medium ${rem.completed ? 'line-through text-slate-400' : 'text-ink'}`}>
                          {rem.title}
                        </p>
                        <p className={`mt-0.5 text-[11px] ${overdue ? 'font-medium text-danger' : 'text-ink-secondary'}`}>
                          {formatDate(rem.dueAt)} · <span className="capitalize">{rem.type}</span>
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>

      <ApplicationFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        initialData={app}
        onSaved={() => {
          loadDetail();
          triggerRefresh();
        }}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete application?"
        description={`Are you sure you want to delete "${app.jobTitle}" at ${app.company}? This cannot be undone.`}
        loading={deleting}
      />

      <Modal
        open={reminderModalOpen}
        onClose={() => setReminderModalOpen(false)}
        title="Schedule Reminder"
        size="sm"
      >
        <form onSubmit={handleCreateReminder} className="space-y-3.5">
          <div>
            <label className="label">Title</label>
            <input
              required
              className="input"
              value={reminderForm.title}
              onChange={(e) => setReminderForm((f) => ({ ...f, title: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">Type</label>
            <select
              className="input"
              value={reminderForm.type}
              onChange={(e) => setReminderForm((f) => ({ ...f, type: e.target.value }))}
            >
              <option value="follow-up">Follow-up</option>
              <option value="deadline">Deadline</option>
              <option value="interview">Interview</option>
              <option value="custom">Custom</option>
            </select>
          </div>
          <div>
            <label className="label">Due date &amp; time</label>
            <input
              required
              type="datetime-local"
              className="input"
              value={reminderForm.dueAt}
              onChange={(e) => setReminderForm((f) => ({ ...f, dueAt: e.target.value }))}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setReminderModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={savingReminder} className="btn-primary">
              {savingReminder ? 'Saving...' : 'Save Reminder'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
