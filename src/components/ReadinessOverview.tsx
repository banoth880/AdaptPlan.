import { AlertCircle, CheckCircle2 } from "lucide-react";
import type { SubjectWorkloadStatus } from "../types";
import { SUBJECT_THEMES } from "../utils/colors";
import { formatMonthDay } from "../utils/dates";

interface ReadinessOverviewProps {
  subjectStatuses: SubjectWorkloadStatus[];
}

export function ReadinessOverview({ subjectStatuses }: ReadinessOverviewProps) {
  if (subjectStatuses.length === 0) return null;

  return (
    <section aria-label="Subject Readiness Progress">
      <div className="flex items-baseline justify-between mb-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Subject Readiness
        </h2>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Color-coded mastery &amp; exam proximity
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {subjectStatuses.map((item) => {
          const theme = SUBJECT_THEMES[item.color];
          const progressBarClass = item.isOverloaded
            ? "bg-gradient-to-r from-rose-600 to-red-500"
            : theme.gradientBar;

          return (
            <div
              key={item.subjectId}
              className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-full border ${theme.pill} max-w-[78%]`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${theme.dot}`} />
                    <span className="truncate">{item.subjectName}</span>
                  </span>
                  <span className="text-sm font-bold font-mono-nums text-slate-900 dark:text-slate-100 shrink-0">
                    {item.readinessPercent}%
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-2.5 font-mono-nums">
                  <span>Exam {formatMonthDay(item.examDate)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.daysRemaining}d left</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {item.completedTopics}/{item.totalTopics} topics
                  </span>
                </div>
              </div>

              <div className="mt-4">
                <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${progressBarClass}`}
                    style={{ width: `${item.readinessPercent}%` }}
                  />
                </div>

                <div className="mt-2.5 flex items-center justify-between text-xs">
                  {item.isOverloaded ? (
                    <span className="inline-flex items-center gap-1 font-medium text-rose-700 dark:text-rose-400">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      Short by {item.deficitHours}h
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      Feasible
                    </span>
                  )}
                  <span className="text-slate-500 dark:text-slate-400 font-mono-nums">
                    {item.requiredHours}h left
                  </span>
                </div>

                <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400">
                    Latest quiz
                  </span>
                  {item.latestQuizScore !== null ? (
                    <span
                      className="font-mono-nums font-semibold text-indigo-600 dark:text-indigo-400 truncate max-w-[65%]"
                      title={item.latestQuizTopicName ?? undefined}
                    >
                      {item.latestQuizScore}/{item.latestQuizTotal ?? 3} (
                      {Math.round(
                        (item.latestQuizScore / (item.latestQuizTotal ?? 3)) * 100
                      )}
                      %)
                    </span>
                  ) : (
                    <span className="text-slate-400 dark:text-slate-500">
                      Not started
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
