import { Flame, Sparkles, Trophy } from "lucide-react";
import type { GamificationStats } from "../types";

interface MomentumStripProps {
  gamification: GamificationStats;
  readinessPercent: number;
  completedTopicsCount: number;
  pendingTopicsCount: number;
  totalTopicsCount: number;
}

export function MomentumStrip({
  gamification,
  readinessPercent,
  completedTopicsCount,
  pendingTopicsCount,
  totalTopicsCount,
}: MomentumStripProps) {
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (Math.min(100, Math.max(0, readinessPercent)) / 100) * circumference;

  const tierLabel =
    gamification.xp >= 600
      ? "Exam Strategist"
      : gamification.xp >= 350
      ? "Deep Focus"
      : "Momentum Builder";

  return (
    <section
      aria-label="Study Momentum"
      className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 sm:px-6 shadow-sm transition-colors"
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 items-center">
        {/* Daily Study Streak */}
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200/70 dark:border-amber-800/50 flex items-center justify-center shrink-0">
            <Flame className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Daily Study Streak
            </p>
            <p className="text-base font-bold text-slate-900 dark:text-slate-100 font-mono-nums">
              {gamification.streakDays}-Day Streak
            </p>
          </div>
        </div>

        {/* Exam Readiness Score with animated circular gauge */}
        <div className="flex items-center gap-3.5 sm:border-x sm:border-slate-200/70 dark:sm:border-slate-800 sm:px-6">
          <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
            <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
              <defs>
                <linearGradient id="readinessGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#4f46e5" />
                  <stop offset="100%" stopColor="#10b981" />
                </linearGradient>
              </defs>
              <circle
                cx="24"
                cy="24"
                r={radius}
                fill="none"
                strokeWidth="4"
                className="stroke-slate-100 dark:stroke-slate-800"
              />
              <circle
                cx="24"
                cy="24"
                r={radius}
                fill="none"
                stroke="url(#readinessGrad)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-500 ease-out"
              />
            </svg>
            <span className="absolute text-[11px] font-bold font-mono-nums text-slate-900 dark:text-slate-100">
              {readinessPercent}%
            </span>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Exam Readiness Score
            </p>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 font-mono-nums">
              {completedTopicsCount} completed · {pendingTopicsCount} pending
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-nums">
              {completedTopicsCount} of {totalTopicsCount} topics mastered
            </p>
          </div>
        </div>

        {/* Focus XP */}
        <div className="flex items-center justify-between sm:justify-end gap-3.5">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-800/50 flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Focus Points
                </p>
                <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
                  <Sparkles className="w-3 h-3" />
                  {tierLabel}
                </span>
              </div>
              <p className="text-base font-bold text-slate-900 dark:text-slate-100 font-mono-nums">
                {gamification.xp} XP
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
