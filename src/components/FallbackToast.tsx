import { WifiOff, X } from "lucide-react";

interface FallbackToastProps {
  message: string | null;
  onDismiss: () => void;
}

export function FallbackToast({ message, onDismiss }: FallbackToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-5 z-50 max-w-sm pointer-events-auto"
    >
      <div className="bg-slate-900 dark:bg-slate-800 text-slate-100 border border-slate-700/80 rounded-xl shadow-lg px-4 py-3 flex items-center gap-3">
        <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
        <p className="text-xs font-medium leading-snug flex-1">{message}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notice"
          className="text-slate-400 hover:text-white p-0.5 shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
