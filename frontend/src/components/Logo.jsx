import { Briefcase } from 'lucide-react';

export function Logo({ className = '', showText = true }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
        <Briefcase className="h-4 w-4" strokeWidth={2.2} />
      </div>
      {showText && (
        <span className="text-lg font-bold tracking-tight text-ink">
          Apply<span className="text-primary">Track</span>
        </span>
      )}
    </div>
  );
}
