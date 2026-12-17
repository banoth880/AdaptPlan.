import { Award, X } from "lucide-react";

export interface CelebrationEvent {
  id: number;
  xpEarned: number;
  title: string;
  subtitle: string;
}

interface CelebrationToastProps {
  event: CelebrationEvent | null;
  onDismiss: () => void;
}

const CONFETTI_PIECES = [
  { left: "12%", color: "bg-indigo-500", delay: "0ms" },
  { left: "26%", color: "bg-emerald-500", delay: "60ms" },
  { left: "42%", color: "bg-amber-400", delay: "30ms" },
  { left: "58%", color: "bg-rose-500", delay: "90ms" },
  { left: "74%", color: "bg-violet-500", delay: "40ms" },
  { left: "88%", color: "bg-cyan-400", delay: "75ms" },
];

export function CelebrationToast({ event, onDismiss }: CelebrationToastProps) {
  if (!event) return null;

  return (
    <div
      key={event.id}
      role="status"
      aria-live="polite"
      className="fixed top-18 right-5 z-50 w-80 pointer-events-auto"
    >
      <div className="relative overflow-hidden bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 rounded-xl shadow-lg p-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-16 overflow-hidden"
        >
          {CONFETTI_PIECES.map((piece, idx) => (
            <span
              key={idx}
              style={{ left: piece.left, animationDelay: piece.delay }}
              className={`absolute top-1 w-2 h-2 rounded-xs animate-confetti ${piece.color}`}
            />
          ))}
        </div>

        <div className="relative flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Award className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold font-mono-nums text-indigo-700 dark:text-indigo-300">
                +{event.xpEarned} Focus XP
              </span>
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Dismiss celebration"
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
              {event.title}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              {event.subtitle}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
