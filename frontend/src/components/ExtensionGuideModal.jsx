import { Chrome, CheckCircle2, Download, FolderOpen, ShieldCheck } from 'lucide-react';
import { Modal } from './Modal';

export function ExtensionGuideModal({ open, onClose }) {
  const steps = [
    {
      title: 'Download & unzip the extension',
      detail: 'Click "Download Extension (.zip)" below and extract it to a permanent folder on your computer.',
    },
    {
      title: 'Open Chrome Extensions page',
      detail: 'Navigate to chrome://extensions in Google Chrome and enable Developer mode in the top-right corner.',
    },
    {
      title: 'Load the extracted folder',
      detail: 'Click "Load unpacked" and select the unzipped folder containing manifest.json.',
    },
    {
      title: 'Sign in & save jobs anywhere',
      detail: 'Pin ApplyTrack in your toolbar, sign in with your ApplyTrack account, and save jobs from LinkedIn, Internshala, Naukri, Wellfound, or career sites.',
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
        <div className="flex flex-col gap-3 rounded-lg border border-blue-100 bg-primary-soft p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Chrome className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div>
              <p className="text-sm font-semibold text-ink">ApplyTrack Extension v1.0</p>
              <p className="mt-0.5 text-xs text-ink-secondary">
                Pre-configured for your live ApplyTrack account — no build step required.
              </p>
            </div>
          </div>
          <a
            href="/downloads/applytrack-extension.zip"
            download="applytrack-extension.zip"
            className="btn-primary shrink-0 px-3.5 py-2 text-xs"
          >
            <Download className="h-4 w-4" />
            Download (.zip)
          </a>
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
          <button type="button" onClick={onClose} className="btn-secondary">
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
}
