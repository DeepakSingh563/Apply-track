import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import {
  Search,
  Plus,
  ExternalLink,
  Trash2,
  Eye,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Briefcase,
  X,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { APPLICATION_STATUSES, JOB_TYPES, SOURCE_PLATFORMS, formatDate } from '../utils/constants';
import { StatusBadge } from '../components/StatusBadge';
import { ConfirmDialog } from '../components/Modal';
import { EmptyState, PageLoader } from '../components/Feedback';
import { useToast } from '../context/ToastContext';

export default function ApplicationsPage() {
  const { openAddModal, refreshTick, triggerRefresh } = useOutletContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const status = searchParams.get('status') || '';
  const jobType = searchParams.get('jobType') || '';
  const sourcePlatform = searchParams.get('sourcePlatform') || '';
  const locationFilter = searchParams.get('location') || '';
  const upcomingDeadline = searchParams.get('upcomingDeadline') || '';
  const sortBy = searchParams.get('sortBy') || 'createdAt';
  const order = searchParams.get('order') || 'desc';
  const page = Number(searchParams.get('page')) || 1;

  const updateParam = useCallback(
    (updates) => {
      const next = new URLSearchParams(searchParams);
      Object.entries(updates).forEach(([k, v]) => {
        if (v === '' || v === null || v === undefined) next.delete(k);
        else next.set(k, String(v));
      });
      if (!('page' in updates)) next.set('page', '1');
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  // Sync topbar search parameter
  useEffect(() => {
    setSearchInput(searchParams.get('search') || '');
  }, [searchParams]);

  // Debounced live search when typing
  useEffect(() => {
    const current = searchParams.get('search') || '';
    const trimmed = searchInput.trim();
    if (trimmed === current) return undefined;
    const timer = setTimeout(() => {
      updateParam({ search: trimmed });
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput, searchParams, updateParam]);

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/applications', {
        params: {
          page,
          limit: 10,
          search: searchParams.get('search') || '',
          status,
          jobType,
          sourcePlatform,
          location: locationFilter,
          upcomingDeadline,
          sortBy,
          order,
        },
      });
      setItems(res.data.data.items || []);
      setPagination(res.data.data.pagination || { page: 1, totalPages: 1, total: 0, limit: 10 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load applications'));
    } finally {
      setLoading(false);
    }
  }, [page, searchParams, status, jobType, sourcePlatform, locationFilter, upcomingDeadline, sortBy, order]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications, refreshTick]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateParam({ search: searchInput.trim() });
  };

  const handleQuickStatusChange = async (appId, nextStatus) => {
    try {
      await api.patch(`/applications/${appId}/status`, { status: nextStatus });
      toast.success('Status updated');
      fetchApplications();
      triggerRefresh();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update status'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/applications/${deleteTarget._id}`);
      toast.success('Application deleted');
      setDeleteTarget(null);
      fetchApplications();
      triggerRefresh();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete application'));
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters = Boolean(
    searchParams.get('search') || status || jobType || sourcePlatform || locationFilter || upcomingDeadline
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Applications</h1>
          <p className="mt-0.5 text-sm text-ink-secondary">
            {pagination.total} {pagination.total === 1 ? 'opportunity' : 'opportunities'} tracked in total
          </p>
        </div>
        <button type="button" onClick={openAddModal} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Application
        </button>
      </div>

      {/* Quick status pills */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => updateParam({ status: '' })}
          className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
            status === ''
              ? 'border-primary bg-primary text-white'
              : 'border-slate-200 bg-white text-ink-secondary hover:bg-slate-50 hover:text-ink'
          }`}
        >
          All
        </button>
        {APPLICATION_STATUSES.map((s) => (
          <button
            key={s.value}
            type="button"
            onClick={() => updateParam({ status: s.value })}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              status === s.value
                ? 'border-primary bg-primary text-white'
                : 'border-slate-200 bg-white text-ink-secondary hover:bg-slate-50 hover:text-ink'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Filters Bar */}
      <div className="card space-y-3 p-4">
        <div className="flex flex-col gap-3 md:flex-row">
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              className="input pl-9"
              placeholder="Search by company or job title..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </form>

          <select
            className="input md:w-44"
            value={status}
            onChange={(e) => updateParam({ status: e.target.value })}
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {APPLICATION_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>

          <select
            className="input md:w-40"
            value={jobType}
            onChange={(e) => updateParam({ jobType: e.target.value })}
            aria-label="Filter by job type"
          >
            <option value="">All job types</option>
            {JOB_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>

          <select
            className="input md:w-44"
            value={sourcePlatform}
            onChange={(e) => updateParam({ sourcePlatform: e.target.value })}
            aria-label="Filter by platform"
          >
            <option value="">All platforms</option>
            {SOURCE_PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="inline-flex items-center gap-1 font-medium text-ink-secondary">
              <SlidersHorizontal className="h-3.5 w-3.5" /> Options:
            </span>
            <input
              type="text"
              placeholder="Location..."
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs focus:border-primary focus:outline-none"
              value={locationFilter}
              onChange={(e) => updateParam({ location: e.target.value })}
            />
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-ink-secondary">
              <input
                type="checkbox"
                checked={upcomingDeadline === 'true'}
                onChange={(e) => updateParam({ upcomingDeadline: e.target.checked ? 'true' : '' })}
                className="rounded border-slate-300 text-primary focus:ring-primary"
              />
              Upcoming deadlines
            </label>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setSearchParams({}, { replace: true });
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium text-danger hover:bg-red-50"
              >
                <X className="h-3.5 w-3.5" /> Clear filters
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-ink-secondary">Sort:</span>
            <select
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-ink focus:border-primary focus:outline-none"
              value={`${sortBy}:${order}`}
              onChange={(e) => {
                const [nextSort, nextOrder] = e.target.value.split(':');
                updateParam({ sortBy: nextSort, order: nextOrder });
              }}
            >
              <option value="createdAt:desc">Recently added</option>
              <option value="updatedAt:desc">Recently updated</option>
              <option value="createdAt:asc">Oldest first</option>
              <option value="deadline:asc">Deadline ascending</option>
              <option value="company:asc">Company name (A–Z)</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      {/* Results Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <PageLoader label="Fetching applications..." />
        ) : items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Briefcase}
              title={hasFilters ? 'No matching applications' : 'No applications tracked yet'}
              description={
                hasFilters
                  ? 'Try adjusting your search query or clearing active filters.'
                  : 'Add an opportunity manually or save one using the Chrome extension.'
              }
              action={
                hasFilters ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput('');
                      setSearchParams({}, { replace: true });
                    }}
                    className="btn-secondary"
                  >
                    Clear filters
                  </button>
                ) : (
                  <button type="button" onClick={openAddModal} className="btn-primary">
                    <Plus className="h-4 w-4" /> Add Application
                  </button>
                )
              }
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-ink-secondary">
                  <tr>
                    <th className="px-5 py-3">Company / Role</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Platform</th>
                    <th className="px-4 py-3">Applied</th>
                    <th className="px-4 py-3">Deadline</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((app) => (
                    <tr key={app._id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <Link to={`/applications/${app._id}`} className="group block">
                          <p className="font-medium text-ink group-hover:text-primary">{app.jobTitle}</p>
                          <p className="mt-0.5 text-xs text-ink-secondary">
                            {app.company}
                            {app.location ? ` · ${app.location}` : ''}
                          </p>
                        </Link>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <StatusBadge status={app.status} />
                          <select
                            value={app.status}
                            onChange={(e) => handleQuickStatusChange(app._id, e.target.value)}
                            className="rounded border border-transparent bg-transparent py-0.5 text-xs text-slate-400 hover:border-slate-200 hover:text-ink focus:border-primary focus:outline-none"
                            aria-label={`Change status for ${app.company}`}
                          >
                            {APPLICATION_STATUSES.map((s) => (
                              <option key={s.value} value={s.value}>
                                {s.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-secondary">
                        {app.sourcePlatform || 'Other'}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-secondary">
                        {formatDate(app.appliedAt)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-secondary">
                        {formatDate(app.deadline)}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          {app.jobUrl && (
                            <a
                              href={app.jobUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-ink"
                              title="Open original posting"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          )}
                          <Link
                            to={`/applications/${app._id}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-primary"
                            title="View details"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(app)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-danger"
                            title="Delete application"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-ink-secondary">
              <span>
                Page <strong className="text-ink">{pagination.page}</strong> of{' '}
                <strong className="text-ink">{pagination.totalPages}</strong> ({pagination.total} total)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => updateParam({ page: page - 1 })}
                  className="btn-secondary px-2.5 py-1.5 text-xs"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={!pagination.hasNextPage}
                  onClick={() => updateParam({ page: page + 1 })}
                  className="btn-secondary px-2.5 py-1.5 text-xs"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete application?"
        description={`Are you sure you want to permanently delete "${deleteTarget?.jobTitle}" at ${deleteTarget?.company}? Associated reminders and history will also be removed.`}
        loading={deleting}
      />
    </div>
  );
}
