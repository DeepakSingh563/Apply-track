import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  Bell,
  Plus,
  CheckCircle2,
  Circle,
  Trash2,
  CalendarClock,
  Pencil,
  BellRing,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { REMINDER_TYPES, formatDateTime, isOverdue, toInputDateTime } from '../utils/constants';
import { EmptyState, PageLoader } from '../components/Feedback';
import { ConfirmDialog, Modal } from '../components/Modal';
import { useToast } from '../context/ToastContext';

export default function RemindersPage() {
  const { refreshTick, triggerRefresh } = useOutletContext();
  const toast = useToast();

  const [items, setItems] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [typeFilter, setTypeFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [browserPerm, setBrowserPerm] = useState(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  const [form, setForm] = useState({
    title: '',
    type: 'follow-up',
    applicationId: '',
    dueAt: '',
    notes: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [remRes, appsRes] = await Promise.all([
        api.get('/reminders', { params: { status: statusFilter, type: typeFilter } }),
        api.get('/applications', { params: { limit: 100, sortBy: 'updatedAt', order: 'desc' } }),
      ]);
      setItems(remRes.data.data.items || []);
      setApplications(appsRes.data.data.items || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load reminders'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, typeFilter, toast]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshTick]);

  const openCreateModal = () => {
    setEditing(null);
    setForm({ title: '', type: 'follow-up', applicationId: '', dueAt: '', notes: '' });
    setModalOpen(true);
  };

  const openEditModal = (rem) => {
    setEditing(rem);
    setForm({
      title: rem.title,
      type: rem.type,
      applicationId: rem.applicationId?._id || '',
      dueAt: toInputDateTime(rem.dueAt),
      notes: rem.notes || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.dueAt) return;
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        type: form.type,
        dueAt: new Date(form.dueAt).toISOString(),
        notes: form.notes.trim(),
        applicationId: form.applicationId || null,
      };
      if (editing) {
        await api.patch(`/reminders/${editing._id}`, payload);
        toast.success('Reminder updated');
      } else {
        await api.post('/reminders', payload);
        toast.success('Reminder scheduled');
      }
      setModalOpen(false);
      loadData();
      triggerRefresh();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save reminder'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (rem) => {
    try {
      await api.patch(`/reminders/${rem._id}/complete`, { completed: !rem.completed });
      toast.success(rem.completed ? 'Reminder reopened' : 'Reminder marked complete');
      loadData();
      triggerRefresh();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update reminder'));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/reminders/${deleteTarget._id}`);
      toast.success('Reminder deleted');
      setDeleteTarget(null);
      loadData();
      triggerRefresh();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete reminder'));
    } finally {
      setDeleting(false);
    }
  };

  const enableBrowserNotifications = async () => {
    if (typeof Notification === 'undefined') {
      toast.info('Browser notifications are not supported in this browser.');
      return;
    }
    const perm = await Notification.requestPermission();
    setBrowserPerm(perm);
    if (perm === 'granted') {
      toast.success('Browser notifications enabled');
    }
  };

  const tabs = [
    { value: 'pending', label: 'Pending' },
    { value: 'overdue', label: 'Overdue' },
    { value: 'upcoming', label: 'Upcoming' },
    { value: 'completed', label: 'Completed' },
    { value: 'all', label: 'All' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Reminders</h1>
          <p className="mt-0.5 text-sm text-ink-secondary">
            Stay ahead of application deadlines, interviews, and recruiter follow-ups.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {browserPerm === 'default' && (
            <button type="button" onClick={enableBrowserNotifications} className="btn-secondary">
              <BellRing className="h-4 w-4 text-primary" /> Enable browser alerts
            </button>
          )}
          <button type="button" onClick={openCreateModal} className="btn-primary">
            <Plus className="h-4 w-4" /> New Reminder
          </button>
        </div>
      </div>

      {/* Tabs + Type filter */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === tab.value
                  ? 'bg-primary text-white'
                  : 'text-ink-secondary hover:bg-slate-50 hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <select
          className="input sm:w-44"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          aria-label="Filter by reminder type"
        >
          <option value="">All types</option>
          {REMINDER_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      {/* Reminder list */}
      {loading ? (
        <PageLoader label="Loading reminders..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No reminders in this view"
          description="Deadlines and follow-up dates added to applications automatically appear here."
          action={
            <button type="button" onClick={openCreateModal} className="btn-primary">
              <Plus className="h-4 w-4" /> Create Reminder
            </button>
          }
        />
      ) : (
        <div className="card divide-y divide-slate-100">
          {items.map((rem) => {
            const overdue = !rem.completed && isOverdue(rem.dueAt);
            return (
              <div
                key={rem._id}
                className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => handleToggle(rem)}
                    className="mt-0.5 text-slate-400 hover:text-success"
                    aria-label={rem.completed ? 'Mark incomplete' : 'Mark complete'}
                  >
                    {rem.completed ? (
                      <CheckCircle2 className="h-5 w-5 text-success" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium ${
                        rem.completed ? 'line-through text-slate-400' : 'text-ink'
                      }`}
                    >
                      {rem.title}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                      <span
                        className={`inline-flex items-center gap-1 ${
                          overdue ? 'font-medium text-danger' : 'text-ink-secondary'
                        }`}
                      >
                        <CalendarClock className="h-3.5 w-3.5" />
                        {formatDateTime(rem.dueAt)}
                        {overdue ? ' · Overdue' : ''}
                      </span>
                      <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium capitalize text-ink-secondary">
                        {rem.type}
                      </span>
                      {rem.applicationId?._id && (
                        <Link
                          to={`/applications/${rem.applicationId._id}`}
                          className="font-medium text-primary hover:underline"
                        >
                          {rem.applicationId.company} — {rem.applicationId.jobTitle}
                        </Link>
                      )}
                    </div>
                    {rem.notes && <p className="mt-1 text-xs text-ink-secondary">{rem.notes}</p>}
                  </div>
                </div>

                <div className="flex items-center gap-1 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => openEditModal(rem)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-ink"
                    title="Edit or reschedule"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(rem)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-danger"
                    title="Delete reminder"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit / Reschedule Reminder' : 'New Reminder'}
        size="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label">Title</label>
            <input
              required
              className="input"
              placeholder="e.g. Follow up with ABC Technologies recruiter"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Type</label>
              <select
                className="input"
                value={form.type}
                onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
              >
                {REMINDER_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Due Date &amp; Time</label>
              <input
                required
                type="datetime-local"
                className="input"
                value={form.dueAt}
                onChange={(e) => setForm((f) => ({ ...f, dueAt: e.target.value }))}
              />
            </div>
          </div>

          {!editing && (
            <div>
              <label className="label">Link to Application (optional)</label>
              <select
                className="input"
                value={form.applicationId}
                onChange={(e) => setForm((f) => ({ ...f, applicationId: e.target.value }))}
              >
                <option value="">No linked application</option>
                {applications.map((app) => (
                  <option key={app._id} value={app._id}>
                    {app.company} — {app.jobTitle}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="label">Notes (optional)</label>
            <textarea
              rows={2}
              className="input"
              placeholder="Draft message, meeting link, or checklist..."
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Reminder'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete reminder?"
        description={`Delete "${deleteTarget?.title}"?`}
        loading={deleting}
      />
    </div>
  );
}
