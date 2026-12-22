import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookmarkCheck,
  BellRing,
  BarChart3,
  Chrome,
  CheckCircle2,
  ShieldCheck,
  Layers,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { isAuthenticated } = useAuth();

  const features = [
    {
      icon: Chrome,
      title: 'One-click Chrome extension',
      description:
        'Save job listings directly from LinkedIn, Internshala, Naukri, Wellfound, or any career site without copying and pasting.',
    },
    {
      icon: Layers,
      title: 'Every stage in one dashboard',
      description:
        'Track Saved, Applied, Assessment, Interview, Offer, and Rejected applications with a complete status history.',
    },
    {
      icon: BellRing,
      title: 'Deadlines & follow-up reminders',
      description:
        'Schedule recruiter follow-ups and never miss an application deadline with in-app and browser alerts.',
    },
    {
      icon: BarChart3,
      title: 'Real progress analytics',
      description:
        'Understand your response rate, application trends, and best-performing job platforms from live database metrics.',
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/">
            <Logo />
          </Link>
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn-primary">
                Open Dashboard <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="text-sm font-medium text-ink-secondary hover:text-ink">
                  Log in
                </Link>
                <Link to="/register" className="btn-primary">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-16 sm:px-6 lg:pt-24">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-primary-soft px-3 py-1 text-xs font-medium text-primary">
            <BookmarkCheck className="h-3.5 w-3.5" />
            Built for students, fresh graduates &amp; job seekers
          </span>
          <h1 className="mt-6 text-4xl font-bold tracking-tight text-ink sm:text-5xl">
            Never lose track of an opportunity.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-ink-secondary sm:text-lg">
            ApplyTrack brings every job and internship application into one calm, organized workspace —
            complete with a Chrome extension, duplicate detection, deadline reminders, and honest analytics.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to={isAuthenticated ? '/dashboard' : '/register'} className="btn-primary px-6 py-2.5">
              {isAuthenticated ? 'Go to Dashboard' : 'Start tracking for free'}
              <ArrowRight className="h-4 w-4" />
            </Link>
            {!isAuthenticated && (
              <Link to="/login" className="btn-secondary px-6 py-2.5">
                Sign in to your account
              </Link>
            )}
          </div>
        </div>

        {/* Clean product preview card */}
        <div className="mx-auto mt-14 max-w-5xl rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            {[
              { label: 'Saved Jobs', value: 'Stage 1', accent: 'text-slate-700 bg-slate-50 border-slate-200' },
              { label: 'Submitted', value: 'Stage 2', accent: 'text-blue-700 bg-blue-50 border-blue-200' },
              { label: 'Interviews', value: 'Stage 3', accent: 'text-indigo-700 bg-indigo-50 border-indigo-200' },
              { label: 'Offers', value: 'Stage 4', accent: 'text-green-700 bg-green-50 border-green-200' },
            ].map((stage) => (
              <div key={stage.label} className={`rounded-xl border px-4 py-3 ${stage.accent}`}>
                <p className="text-xs font-medium opacity-80">{stage.value}</p>
                <p className="mt-1 text-base font-semibold">{stage.label}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs text-ink-secondary">
              <p className="font-semibold text-ink">1. Discover anywhere</p>
              <p className="mt-1">LinkedIn, Internshala, Naukri, Wellfound, or direct career portals.</p>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs text-ink-secondary">
              <p className="font-semibold text-ink">2. Review &amp; save</p>
              <p className="mt-1">Extension extracts fields best-effort. Edit every detail before saving.</p>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs text-ink-secondary">
              <p className="font-semibold text-ink">3. Follow through</p>
              <p className="mt-1">Get reminded before deadlines and keep an audit log of status changes.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-ink">Everything your job search actually needs</h2>
            <p className="mt-2 text-sm text-ink-secondary">
              No clutter, no spam, and no automated mass-applying. Just clear tracking built for real outcomes.
            </p>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {features.map(({ icon: Icon, title, description }) => (
              <div key={title} className="rounded-xl border border-slate-200 bg-background p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-soft text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-ink">{title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-ink-secondary">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Privacy / Trust band */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-green-50 text-success">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-ink">Private by design</h3>
              <p className="mt-1 max-w-xl text-sm text-ink-secondary">
                Your applications are strictly isolated to your account. The Chrome extension only reads page
                details when you open it, and never sends data until you click Save.
              </p>
              <div className="mt-3 flex flex-wrap gap-4 text-xs text-ink-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-success" /> JWT + refresh token rotation
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-success" /> Duplicate URL prevention
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-success" /> Full account deletion control
                </span>
              </div>
            </div>
          </div>
          <Link to="/register" className="btn-primary shrink-0">
            Create Account
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-ink-secondary sm:flex-row sm:px-6">
          <Logo showText={true} className="scale-90" />
          <p>ApplyTrack v1.0 · Never lose track of an opportunity.</p>
        </div>
      </footer>
    </div>
  );
}
