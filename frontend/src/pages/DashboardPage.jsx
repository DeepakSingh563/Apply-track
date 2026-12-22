import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  Bookmark,
  Send,
  Clock,
  Calendar,
  Trophy,
  XCircle,
  AlertCircle,
  Bell,
  Plus,
  Chrome,
  ArrowRight,
  Briefcase,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState, PageLoader } from '../components/Feedback';
import { formatDate, isOverdue } from '../utils/constants';

export default function DashboardPage() {
  const { user } = useAuth();
  const { openAddModal, openExtensionGuide, refreshTick } = useOutletContext();
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [upcoming, setUpcoming] = useState({ reminders: [], interviewApplications: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      setLoading(true);
      setError('');
      try {
        const [statsRes, recentRes, upcomingRes] = await Promise.all([
          api.get('/dashboard/stats'),
          api.get('/dashboard/recent', { params: { limit: 6 } }),
          api.get('/dashboard/upcoming', { params: { limit: 6 } }),
        ]);
        if (!active) return;
        setStats(statsRes.data.data);
        setRecent(recentRes.data.data.items || []);
        setUpcoming(upcomingRes.data.data || { reminders: [], interviewApplications: [] });
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Failed to load dashboard data'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, [refreshTick]);

  if (loading) return <PageLoader label="Loading dashboard..." />;

  const statCards = [
    { label: 'Saved Opportunities', value: stats?.savedOpportunities ?? 0, icon: Bookmark, tint: 'text-slate-600 bg-slate-100' },
    { label: 'Submitted', value: stats?.totalSubmitted ?? 0, icon: Send, tint: 'text-primary bg-primary-soft' },
    { label: 'In Progress', value: stats?.inProgress ?? 0, icon: Clock, tint: 'text-amber-600 bg-amber-50' },
    { label: 'Interviews', value: stats?.interviewsScheduled ?? 0, icon: Calendar, tint: 'text-indigo-600 bg-indigo-50' },
    { label: 'Offers Received', value: stats?.offersReceived ?? 0, icon: Trophy, tint: 'text-success bg-green-50' },
    { label: 'Rejected', value: stats?.rejectedApplications ?? 0, icon: XCircle, tint: 'text-danger bg-red-50' },
    { label: 'Upcoming Deadlines', value: stats?.upcomingDeadlines ?? 0, icon: AlertCircle, tint: 'text-warning bg-amber-50' },
    { label: 'Pending Follow-ups', value: stats?.pendingFollowUps ?? 0, icon: Bell, tint: 'text-primary bg-blue-50' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            Hello, {user?.name?.split(' ')[0] || 'there'}
          </h1>
          <p className="mt-0.5 text-sm text-ink-secondary">
            Here&apos;s a live overview of your job and internship applications.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={openExtensionGuide} className="btn-secondary">
            <Chrome className="h-4 w-4 text-primary" />
            Extension Guide
          </button>
          <button type="button" onClick={openAddModal} className="btn-primary">
            <Plus className="h-4 w-4" />
            Add Application
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      {/* Stat Grid */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {statCards.map(({ label, value, icon: Icon, tint }) => (
          <div key={label} className="card p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-ink-secondary">{label}</span>
              <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${tint}`}>
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl font-bold tracking-tight text-ink">{value}</p>
          </div>
        ))}
      </section>

      {/* Main Content Split */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent Applications */}
        <section className="card lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-semibold text-ink">Recent Applications</h2>
            <Link
              to="/applications"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recent.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={Briefcase}
                title="No applications yet"
                description="Add your first opportunity manually or save one with the ApplyTrack Chrome extension."
                action={
                  <button type="button" onClick={openAddModal} className="btn-primary">
                    <Plus className="h-4 w-4" /> Add your first application
                  </button>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-ink-secondary">
                  <tr>
                    <th className="px-5 py-3">Company &amp; Role</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Applied</th>
                    <th className="px-5 py-3">Follow-up</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recent.map((app) => (
                    <tr key={app._id} className="transition-colors hover:bg-slate-50/80">
                      <td className="px-5 py-3">
                        <Link to={`/applications/${app._id}`} className="block">
                          <p className="font-medium text-ink hover:text-primary">{app.jobTitle}</p>
                          <p className="text-xs text-ink-secondary">{app.company}</p>
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={app.status} />
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-secondary">
                        {formatDate(app.appliedAt)}
                      </td>
                      <td className="px-5 py-3 text-xs text-ink-secondary">
                        {formatDate(app.followUpDate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Upcoming Activities + Quick Actions */}
        <div className="space-y-6">
          <section className="card">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="text-base font-semibold text-ink">Upcoming Activities</h2>
              <Link
                to="/reminders"
                className="text-xs font-medium text-primary hover:underline"
              >
                Manage
              </Link>
            </div>
            <div className="p-4">
              {upcoming.reminders.length === 0 ? (
                <p className="py-6 text-center text-xs text-ink-secondary">
                  No upcoming deadlines or follow-ups scheduled yet.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {upcoming.reminders.map((rem) => {
                    const overdue = isOverdue(rem.dueAt);
                    return (
                      <li
                        key={rem._id}
                        className="rounded-lg border border-slate-100 bg-slate-50/70 p-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={rem.applicationId?._id ? `/applications/${rem.applicationId._id}` : '/reminders'}
                            className="text-xs font-medium text-ink hover:text-primary"
                          >
                            {rem.title}
                          </Link>
                          <span className="shrink-0 rounded bg-white px-1.5 py-0.5 text-[10px] font-medium capitalize text-ink-secondary ring-1 ring-slate-200">
                            {rem.type}
                          </span>
                        </div>
                        <p
                          className={`mt-1 text-[11px] ${
                            overdue ? 'font-medium text-danger' : 'text-ink-secondary'
                          }`}
                        >
                          {overdue ? 'Overdue · ' : 'Due '}
                          {formatDate(rem.dueAt)}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>

          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Quick Actions</h2>
            <div className="mt-3 grid gap-2">
              <Link
                to="/saved"
                className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-ink transition-colors hover:bg-slate-50"
              >
                <span className="inline-flex items-center gap-2">
                  <Bookmark className="h-4 w-4 text-slate-500" />
                  Open saved opportunities
                </span>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </Link>
              <Link
                to="/reminders"
                className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-ink transition-colors hover:bg-slate-50"
              >
                <span className="inline-flex items-center gap-2">
                  <Bell className="h-4 w-4 text-slate-500" />
                  View upcoming tasks
                </span>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </Link>
              <button
                type="button"
                onClick={openExtensionGuide}
                className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 text-left text-sm text-ink transition-colors hover:bg-slate-50"
              >
                <span className="inline-flex items-center gap-2">
                  <Chrome className="h-4 w-4 text-primary" />
                  Chrome extension setup
                </span>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
