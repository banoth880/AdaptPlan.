import { AlertTriangle, CheckCircle2, Clock, FastForward, Sparkles } from "lucide-react";
import type { RescheduleNotice, WorkloadAnalysis } from "../types";
import { formatMonthDay } from "../utils/dates";

interface WorkloadBannerProps {
  analysis: WorkloadAnalysis;
  apiError: string | null;
  rescheduledNotice: RescheduleNotice | null;
  onDismissError: () => void;
  onDismissRescheduleNotice: () => void;
  onExpandDailyHours: (delta: number) => void;
  onRecalculate: () => void;
  isBusy: boolean;
}

export function WorkloadBanner({
  analysis,
  apiError,
  rescheduledNotice,
  onDismissError,
  onDismissRescheduleNotice,
  onExpandDailyHours,
  onRecalculate,
  isBusy,
}: WorkloadBannerProps) {
  const overloadedSubjects = analysis.subjectStatuses.filter((s) => s.isOverloaded);

  return (
    <div className="space-y-3">
      {apiError && (
        <div
          role="alert"
          className="bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800/80 rounded-xl px-5 py-3.5 flex items-start justify-between gap-4 text-rose-950 dark:text-rose-100 shadow-sm"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-rose-950 dark:text-rose-100">
                Gemini Request Could Not Complete
              </p>
              <p className="text-sm text-rose-800 dark:text-rose-200 mt-0.5">
                {apiError}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissError}
            className="text-xs font-medium text-rose-800 dark:text-rose-200 hover:text-rose-950 dark:hover:text-white whitespace-nowrap shrink-0 px-2 py-1"
          >
            Dismiss
          </button>
        </div>
      )}

      {analysis.hasDeficit ? (
        <div
          role="alert"
          className="bg-rose-50 dark:bg-rose-950/45 border border-rose-300 dark:border-rose-800/80 rounded-xl px-5 py-4 text-rose-950 dark:text-rose-100 shadow-sm"
        >
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-2">
                <div>
                  <h2 className="text-sm font-semibold text-rose-950 dark:text-rose-100">
                    Workload Constraint Flag — Required Hours Exceed Available Study Time
                  </h2>
                  <ul className="mt-1.5 space-y-1">
                    {overloadedSubjects.map((sub) => {
                      const hrsLabel =
                        sub.deficitHours === 1 ? "hour" : "hours";
                      return (
                        <li
                          key={sub.subjectId}
                          className="text-sm font-medium text-rose-900 dark:text-rose-200"
                        >
                          Short by{" "}
                          <span className="font-mono-nums font-bold">
                            {sub.deficitHours} {hrsLabel}
                          </span>{" "}
                          for {sub.subjectName}{" "}
                          <span className="font-normal text-rose-800 dark:text-rose-300 font-mono-nums">
                            ({sub.cumulativeRequiredHours}h cumulative demand vs.{" "}
                            {sub.availableHoursBeforeExam}h available before{" "}
                            {formatMonthDay(sub.examDate)})
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="pt-1.5 border-t border-rose-200/80 dark:border-rose-800/60">
                  <p className="text-xs font-semibold text-rose-900 dark:text-rose-200 mb-1">
                    Recovery Suggestions
                  </p>
                  <ul className="space-y-0.5 text-xs text-rose-800 dark:text-rose-300">
                    {overloadedSubjects
                      .flatMap((s) => s.suggestions)
                      .slice(0, 3)
                      .map((tip, idx) => (
                        <li key={idx}>• {tip}</li>
                      ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 md:pt-0.5">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onExpandDailyHours(1.0)}
                className="px-3.5 py-2 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-lg shadow-xs transition-colors whitespace-nowrap shrink-0"
              >
                +1h Daily Budget
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-emerald-50/80 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 rounded-xl px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-emerald-950 dark:text-emerald-100 shadow-xs">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <p className="text-sm font-medium text-emerald-950 dark:text-emerald-100">
              Workload Balanced{" "}
              <span className="font-normal text-emerald-800 dark:text-emerald-300 font-mono-nums">
                · {analysis.totalRequiredHours}h remaining across{" "}
                {analysis.totalAvailableHours}h available before final exam
              </span>
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-emerald-800 dark:text-emerald-300 font-mono-nums">
            <Sparkles className="w-3.5 h-3.5" />
            All exam deadlines feasible
          </span>
        </div>
      )}

      {rescheduledNotice && (
        <div
          role="status"
          className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-xl px-5 py-3.5 flex items-start justify-between gap-4 text-amber-950 dark:text-amber-100 shadow-xs"
        >
          <div className="flex items-start gap-3">
            <FastForward className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-amber-950 dark:text-amber-100">
                Missed Day Simulated ({formatMonthDay(rescheduledNotice.missedDate)}) — Topics Rescheduled
              </p>
              <ul className="space-y-0.5 text-xs text-amber-900 dark:text-amber-200">
                {rescheduledNotice.rescheduledTopics.map((item, idx) => (
                  <li key={idx}>
                    • <span className="font-semibold">{item.topicName}</span> ({item.subjectName},{" "}
                    <span className="font-mono-nums">{item.hours}h</span>) →{" "}
                    {item.newDates.length > 0
                      ? item.newDates.map((d) => formatMonthDay(d)).join(", ")
                      : "No remaining capacity before exam"}
                  </li>
                ))}
              </ul>
              {rescheduledNotice.unscheduledTopics.length > 0 && (
                <p className="text-xs font-medium text-rose-700 dark:text-rose-300 pt-0.5">
                  Capacity warning: {rescheduledNotice.unscheduledTopics.join("; ")}.
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissRescheduleNotice}
            className="text-xs font-medium text-amber-800 dark:text-amber-200 hover:text-amber-950 dark:hover:text-white whitespace-nowrap shrink-0 px-2 py-1"
          >
            Dismiss
          </button>
        </div>
      )}

      {!rescheduledNotice && analysis.missedSessionsCount > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-xl px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-amber-950 dark:text-amber-100 shadow-xs">
          <div className="flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
            <p className="text-sm text-amber-900 dark:text-amber-200">
              <span className="font-semibold">
                {analysis.missedSessionsCount} missed session
                {analysis.missedSessionsCount > 1 ? "s" : ""} (
                <span className="font-mono-nums">{analysis.missedHoursTotal}h</span>)
              </span>{" "}
              waiting to be redistributed across remaining days.
            </p>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={onRecalculate}
            className="px-3.5 py-1.5 text-xs font-medium text-amber-950 dark:text-amber-100 bg-amber-200/70 dark:bg-amber-800/60 hover:bg-amber-200 dark:hover:bg-amber-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Recalculate Now
          </button>
        </div>
      )}
    </div>
  );
}
