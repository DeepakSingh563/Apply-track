import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Bookmark, Chrome, ExternalLink, Plus, Send, Trash2 } from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { formatDate } from '../utils/constants';
import { EmptyState, PageLoader } from '../components/Feedback';
import { ConfirmDialog } from '../components/Modal';
import { ApplicationFormModal } from '../components/ApplicationFormModal';
import { useToast } from '../context/ToastContext';

export default function SavedJobsPage() {
  const { openExtensionGuide, refreshTick, triggerRefresh } = useOutletContext();
  const toast = useToast();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addSavedOpen, setAddSavedOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadSaved = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/applications', {
        params: { status: 'saved', limit: 50, sortBy: 'createdAt', order: 'desc' },
      });
      setItems(res.data.data.items || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load saved jobs'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadSaved();
  }, [loadSaved, refreshTick]);

  const markApplied = async (app) => {
    try {
      await api.patch(`/applications/${app._id}/status`, { status: 'applied' });
      toast.success(`Marked ${app.company} as Applied`);
      loadSaved();
      triggerRefresh();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update status'));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/applications/${deleteTarget._id}`);
      toast.success('Removed from saved jobs');
      setDeleteTarget(null);
      loadSaved();
      triggerRefresh();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to remove saved job'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Saved Jobs</h1>
          <p className="mt-0.5 text-sm text-ink-secondary">
            Opportunities bookmarked for later review before applying.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={openExtensionGuide} className="btn-secondary">
            <Chrome className="h-4 w-4 text-primary" /> Chrome Extension
          </button>
          <button type="button" onClick={() => setAddSavedOpen(true)} className="btn-primary">
            <Plus className="h-4 w-4" /> Save Opportunity
          </button>
        </div>
      </div>

      {loading ? (
        <PageLoader label="Loading saved jobs..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved opportunities yet"
          description="Save interesting roles from LinkedIn, Internshala, Naukri, or Wellfound using the Chrome extension."
          action={
            <button type="button" onClick={openExtensionGuide} className="btn-primary">
              <Chrome className="h-4 w-4" /> Set up Chrome extension
            </button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((job) => (
            <article key={job._id} className="card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <Link to={`/applications/${job._id}`} className="min-w-0 flex-1">
                    <h2 className="truncate text-base font-semibold text-ink hover:text-primary">
                      {job.jobTitle}
                    </h2>
                    <p className="mt-0.5 truncate text-sm text-ink-secondary">{job.company}</p>
                  </Link>
                  <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
                    {job.sourcePlatform || 'Other'}
                  </span>
                </div>

                <div className="mt-3 space-y-1 text-xs text-ink-secondary">
                  {job.location && <p>Location: {job.location}</p>}
                  {job.salary && <p>Compensation: {job.salary}</p>}
                  {job.deadline && (
                    <p className="font-medium text-warning">Deadline: {formatDate(job.deadline)}</p>
                  )}
                  <p>Saved: {formatDate(job.createdAt)}</p>
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => markApplied(job)}
                  className="btn-primary flex-1 py-1.5 text-xs"
                >
                  <Send className="h-3.5 w-3.5" /> Mark Applied
                </button>
                {job.jobUrl && (
                  <a
                    href={job.jobUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary p-1.5"
                    title="Open job posting"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setDeleteTarget(job)}
                  className="btn-secondary p-1.5 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-danger"
                  title="Delete saved job"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <ApplicationFormModal
        open={addSavedOpen}
        onClose={() => setAddSavedOpen(false)}
        defaultStatus="saved"
        onSaved={() => {
          loadSaved();
          triggerRefresh();
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Remove saved job?"
        description={`Remove "${deleteTarget?.jobTitle}" at ${deleteTarget?.company} from your saved jobs?`}
        loading={deleting}
      />
    </div>
  );
}
