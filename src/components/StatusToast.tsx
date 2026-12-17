import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import type { StatusToastMessage } from "../types";

interface StatusToastProps {
  toast: StatusToastMessage | null;
  onDismiss: () => void;
}

export function StatusToast({ toast, onDismiss }: StatusToastProps) {
  if (!toast) return null;

  const styles =
    toast.variant === "success"
      ? "bg-emerald-950/95 border-emerald-700 text-emerald-50"
      : toast.variant === "error"
      ? "bg-rose-950/95 border-rose-700 text-rose-50"
      : "bg-slate-900/95 border-slate-700 text-slate-50";

  const Icon =
    toast.variant === "success"
      ? CheckCircle2
      : toast.variant === "error"
      ? AlertTriangle
      : Info;

  const iconColor =
    toast.variant === "success"
      ? "text-emerald-400"
      : toast.variant === "error"
      ? "text-rose-400"
      : "text-indigo-400";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 left-5 z-50 max-w-sm border rounded-xl px-4 py-3 shadow-xl flex items-start gap-3 ${styles}`}
    >
      <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold">{toast.title}</p>
        {toast.description && (
          <p className="text-[11px] opacity-85 mt-0.5">{toast.description}</p>
        )}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="p-0.5 opacity-70 hover:opacity-100 shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
