import { Chrome, CheckCircle2, FolderOpen, ShieldCheck } from 'lucide-react';
import { Modal } from './Modal';

export function ExtensionGuideModal({ open, onClose }) {
  const steps = [
    {
      title: 'Open Chrome Extensions page',
      detail: 'Navigate to chrome://extensions in Google Chrome and enable Developer mode in the top-right corner.',
    },
    {
      title: 'Load the ApplyTrack extension',
      detail: 'Click "Load unpacked" and select the extension/ folder from your ApplyTrack project directory.',
    },
    {
      title: 'Sign in with your account',
      detail: 'Click the ApplyTrack toolbar icon and sign in with the same email and password you use on the web app.',
    },
    {
      title: 'Save jobs while browsing',
      detail: 'Open any job on LinkedIn, Internshala, Naukri, Wellfound, or a company career site, review the extracted fields, and click Save.',
    },
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Chrome Extension Setup Guide"
      description="Save opportunities in one click directly from job portals (Manifest V3)."
      size="md"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-lg border border-blue-100 bg-primary-soft p-3.5 text-sm text-slate-700">
          <Chrome className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <div>
            <p className="font-medium text-ink">Extension location</p>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Built with Manifest V3 inside <code className="rounded bg-white px-1.5 py-0.5 text-primary">extension/</code> with
              no build step required.
            </p>
          </div>
        </div>

        <ol className="space-y-3">
          {steps.map((step, idx) => (
            <li key={step.title} className="flex gap-3 rounded-lg border border-slate-100 bg-slate-50/70 p-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white">
                {idx + 1}
              </span>
              <div>
                <p className="text-sm font-medium text-ink">{step.title}</p>
                <p className="mt-0.5 text-xs leading-5 text-ink-secondary">{step.detail}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="grid gap-2.5 pt-1 sm:grid-cols-2">
          <div className="flex items-center gap-2 text-xs text-ink-secondary">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
            <span>Automatic duplicate URL detection</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-ink-secondary">
            <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
            <span>Minimal permissions, user-initiated only</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-ink-secondary sm:col-span-2">
            <FolderOpen className="h-4 w-4 shrink-0 text-slate-500" />
            <span>Supported adapters: LinkedIn, Internshala, Naukri, Wellfound + JSON-LD/generic fallback</span>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button type="button" onClick={onClose} className="btn-primary">
            Got it
          </button>
        </div>
      </div>
    </Modal>
  );
}
