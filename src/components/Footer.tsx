import { HelpCircle, Sparkles } from "lucide-react";
import type { NavSection } from "../types";

interface FooterProps {
  onSelectSection: (section: NavSection) => void;
  onOpenHelp: () => void;
  onOpenSyllabusImport: () => void;
}

export function Footer({
  onSelectSection,
  onOpenHelp,
  onOpenSyllabusImport,
}: FooterProps) {
  const goTo = (section: NavSection) => {
    onSelectSection(section);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="bg-white dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand & Tagline */}
          <div className="md:col-span-1 space-y-2.5">
            <button
              type="button"
              onClick={() => goTo("dashboard")}
              className="inline-flex items-center gap-2 text-left"
            >
              <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center shrink-0">
                <Sparkles className="w-3.5 h-3.5 text-white" />
              </span>
              <span className="text-base font-bold font-display text-slate-900 dark:text-white">
                AdaptPlan
              </span>
            </button>
            <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              Smart Planning. Better Preparation.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Adaptive exam planning workspace built to balance revision workloads, diagnose weak topics, and keep study streaks consistent.
            </p>
          </div>

          {/* Quick Navigation Links */}
          <div>
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-3">
              Quick Navigation
            </h3>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => goTo("dashboard")}
                  className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                >
                  Dashboard
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goTo("subjects")}
                  className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                >
                  My Subjects
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goTo("schedule")}
                  className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                >
                  Study Schedule
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goTo("quizzes")}
                  className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                >
                  Quiz &amp; Practice
                </button>
              </li>
            </ul>
          </div>

          {/* Workspace Tools */}
          <div>
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-3">
              Tracking &amp; Tools
            </h3>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => goTo("reminders")}
                  className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                >
                  Smart Reminders
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goTo("analytics")}
                  className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                >
                  Progress Analytics
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenSyllabusImport}
                  className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                >
                  Paste Syllabus with AI
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goTo("settings")}
                  className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                >
                  Profile &amp; Settings
                </button>
              </li>
            </ul>
          </div>

          {/* Help, Support & About */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Help &amp; About
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              AdaptPlan combines deadline-aware scheduling, spaced repetition, diagnostic quizzes, and smart reminders stored locally in your browser.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenHelp}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 rounded-lg transition-colors"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Help &amp; Study Guide</span>
              </button>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-5 border-t border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <p>© {new Date().getFullYear()} AdaptPlan. All rights reserved.</p>
          <p>Intelligent Academic Planning &amp; Examination Preparation</p>
        </div>
      </div>
    </footer>
  );
}
