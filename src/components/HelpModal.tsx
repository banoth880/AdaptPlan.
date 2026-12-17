import { Bell, BookOpen, Calendar, HelpCircle, X } from "lucide-react";

interface HelpModalProps {
  onClose: () => void;
}

export function HelpModal({ onClose }: HelpModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 dark:bg-black/70 p-4 backdrop-blur-xs"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h2
              id="help-modal-title"
              className="text-base font-semibold text-slate-900 dark:text-slate-100"
            >
              AdaptPlan Help &amp; Quick Guide
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close help dialog"
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <div className="flex items-start gap-3">
            <BookOpen className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                1. Build Your Syllabus &amp; Budget
              </p>
              <p className="mt-0.5">
                Add subjects with exam dates, paste messy lecture outlines with AI, and set your daily weekday/weekend study hours.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Calendar className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                2. Generate &amp; Adapt When Days Slip
              </p>
              <p className="mt-0.5">
                Click Generate Schedule for a deadline-aware timetable. If you miss a day, use Simulate Missed Day or Recalculate Schedule to redistribute unfinished work without exceeding daily caps.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <HelpCircle className="w-4 h-4 text-violet-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                3. Diagnostic Quizzes &amp; Mastery Tracking
              </p>
              <p className="mt-0.5">
                Take 3-question readiness quizzes on any topic. Scoring below 2/3 upgrades priority to High and adds a 1h remediation block; scoring 3/3 marks strong mastery.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Bell className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                4. Smart Reminders &amp; Local Persistence
              </p>
              <p className="mt-0.5">
                Upcoming sessions, pending topics, exam countdowns, and custom alerts stay synced automatically and persist in your browser storage across refreshes.
              </p>
            </div>
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
