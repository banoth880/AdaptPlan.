import { BarChart3, Flame, HelpCircle, Layers, Trophy } from "lucide-react";
import type { AdaptPlanState, WorkloadAnalysis } from "../types";
import { SUBJECT_THEMES } from "../utils/colors";
import {
  computeQuizMetrics,
  computeWeeklyStudyBreakdown,
} from "../utils/planning";

interface AnalyticsViewProps {
  state: AdaptPlanState;
  analysis: WorkloadAnalysis;
}

export function AnalyticsView({ state, analysis }: AnalyticsViewProps) {
  const allTopics = state.subjects.flatMap((s) => s.topics);
  const totalTopics = allTopics.length;
  const completedTopics = allTopics.filter((t) => t.status === "Completed").length;
  const extraPracticeTopics = allTopics.filter(
    (t) => t.status === "Needs Extra Practice"
  ).length;
  const pendingTopics = totalTopics - completedTopics;

  const syllabusCompletionPercent =
    totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  const quizMetrics = computeQuizMetrics(state.subjects, state.quizHistory);
  const weeklyDays = computeWeeklyStudyBreakdown(
    state.sessions,
    state.availability,
    analysis.effectiveStartDate
  );

  const weeklyScheduledTotal =
    Math.round(weeklyDays.reduce((sum, d) => sum + d.scheduledHours, 0) * 10) / 10;
  const weeklyCompletedTotal =
    Math.round(weeklyDays.reduce((sum, d) => sum + d.completedHours, 0) * 10) / 10;
  const weeklyCapacityTotal =
    Math.round(weeklyDays.reduce((sum, d) => sum + d.capacityHours, 0) * 10) / 10;

  const maxChartHours = Math.max(
    1,
    ...weeklyDays.map((d) => Math.max(d.scheduledHours, d.capacityHours))
  );

  const difficultyCounts = {
    Easy: allTopics.filter((t) => t.difficulty === "Easy").length,
    Medium: allTopics.filter((t) => t.difficulty === "Medium").length,
    Hard: allTopics.filter((t) => t.difficulty === "Hard").length,
  };

  return (
    <div className="max-w-7xl mx-auto p-5 sm:p-6 lg:p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">
          Progress Analytics
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Real-time metrics calculated directly from your subjects, completed study blocks, weekly capacity, and quiz attempts.
        </p>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500 dark:text-slate-400">Syllabus Completion</p>
            <Layers className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-bold font-mono-nums text-slate-900 dark:text-white mt-1.5">
            {syllabusCompletionPercent}%
          </p>
          <p className="text-[11px] font-mono-nums text-slate-500 dark:text-slate-400 mt-1">
            {completedTopics} completed · {pendingTopics} pending ({totalTopics} total)
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500 dark:text-slate-400">Weekly Study Hours</p>
            <BarChart3 className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold font-mono-nums text-slate-900 dark:text-white mt-1.5">
            {weeklyScheduledTotal}h
          </p>
          <p className="text-[11px] font-mono-nums text-slate-500 dark:text-slate-400 mt-1">
            {weeklyCompletedTotal}h done · {weeklyCapacityTotal}h budget
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500 dark:text-slate-400">Quiz Performance</p>
            <HelpCircle className="w-4 h-4 text-violet-500" />
          </div>
          <p className="text-2xl font-bold font-mono-nums text-indigo-600 dark:text-indigo-400 mt-1.5">
            {quizMetrics.averageScorePercent}%
          </p>
          <p className="text-[11px] font-mono-nums text-slate-500 dark:text-slate-400 mt-1">
            {quizMetrics.completedQuizzesCount}/{quizMetrics.totalTopics} topics quizzed · Best {quizMetrics.bestScorePercent}%
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500 dark:text-slate-400">Daily Study Streak</p>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold font-mono-nums text-amber-600 dark:text-amber-400 mt-1.5">
            {state.gamification.streakDays} Days
          </p>
          <p className="text-[11px] font-mono-nums text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
            <Trophy className="w-3 h-3 text-indigo-500" />
            {state.gamification.xp} Focus XP
          </p>
        </div>
      </div>

      {/* Main Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Subject-Wise Progress Bars */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Subject-Wise Progress
            </h2>
            <span className="text-xs font-mono-nums text-slate-500 dark:text-slate-400">
              Overall readiness {analysis.overallReadinessPercent}%
            </span>
          </div>

          {analysis.subjectStatuses.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
              Add subjects to track subject-wise progress.
            </p>
          ) : (
            <div className="space-y-4">
              {analysis.subjectStatuses.map((sub) => {
                const theme = SUBJECT_THEMES[sub.color];
                return (
                  <div key={sub.subjectId} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        {sub.subjectName}
                      </span>
                      <span className="font-mono-nums text-slate-600 dark:text-slate-300">
                        {sub.readinessPercent}% · {sub.completedTopics}/{sub.totalTopics} topics
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${theme.gradientBar}`}
                        style={{ width: `${sub.readinessPercent}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono-nums">
                      <span>{sub.daysRemaining}d until exam</span>
                      <span>
                        {sub.latestQuizScore !== null
                          ? `Latest quiz: ${sub.latestQuizScore}/${sub.latestQuizTotal ?? 3}`
                          : "No quiz yet"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 7-Day Study Hours Bar Chart */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                7-Day Study Hours Distribution
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Scheduled vs completed hours against daily study cap
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-indigo-500" />
                Scheduled
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" />
                Completed
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 items-end h-44 pt-4">
            {weeklyDays.map((day) => {
              const capHeightPct = Math.round((day.capacityHours / maxChartHours) * 100);
              const schedHeightPct = Math.round((day.scheduledHours / maxChartHours) * 100);
              const doneHeightPct = Math.round((day.completedHours / maxChartHours) * 100);
              return (
                <div
                  key={day.date}
                  className="flex flex-col items-center h-full justify-end gap-1.5"
                >
                  <span className="text-[10px] font-mono-nums text-slate-500 dark:text-slate-400">
                    {day.scheduledHours}h
                  </span>
                  <div className="relative w-full max-w-[36px] h-28 bg-slate-100 dark:bg-slate-800/80 rounded-lg overflow-hidden flex items-end justify-center">
                    {/* Capacity marker line */}
                    <div
                      title={`Daily cap: ${day.capacityHours}h`}
                      className="absolute inset-x-0 border-t border-dashed border-slate-400/70 dark:border-slate-500/70 pointer-events-none"
                      style={{ bottom: `${capHeightPct}%` }}
                    />
                    {/* Scheduled bar */}
                    <div
                      className="w-full bg-indigo-500/85 dark:bg-indigo-500/80 transition-all duration-500 relative flex items-end"
                      style={{ height: `${schedHeightPct}%` }}
                    >
                      {/* Completed overlay */}
                      {day.completedHours > 0 && (
                        <div
                          className="w-full bg-emerald-500 transition-all duration-500"
                          style={{
                            height:
                              day.scheduledHours > 0
                                ? `${Math.min(100, Math.round((day.completedHours / day.scheduledHours) * 100))}%`
                                : `${doneHeightPct}%`,
                          }}
                        />
                      )}
                    </div>
                  </div>
                  <span className="text-[10px] font-mono-nums text-slate-600 dark:text-slate-400 text-center leading-tight">
                    {day.label.split(" ")[0]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Topic Status & Difficulty Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Topic Status Breakdown
          </h2>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200/70 dark:border-emerald-800/50">
              <p className="text-xl font-bold font-mono-nums text-emerald-700 dark:text-emerald-300">
                {completedTopics}
              </p>
              <p className="text-[11px] text-emerald-800 dark:text-emerald-400 mt-0.5">
                Completed
              </p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <p className="text-xl font-bold font-mono-nums text-slate-900 dark:text-white">
                {pendingTopics - extraPracticeTopics}
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                Pending
              </p>
            </div>
            <div className="p-3 rounded-lg bg-amber-50/70 dark:bg-amber-950/35 border border-amber-200/70 dark:border-amber-800/50">
              <p className="text-xl font-bold font-mono-nums text-amber-700 dark:text-amber-300">
                {extraPracticeTopics}
              </p>
              <p className="text-[11px] text-amber-800 dark:text-amber-400 mt-0.5">
                Extra Practice
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Syllabus Difficulty Distribution
          </h2>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/25 border border-emerald-200/60 dark:border-emerald-800/40">
              <p className="text-xl font-bold font-mono-nums text-emerald-700 dark:text-emerald-300">
                {difficultyCounts.Easy}
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                Easy Topics
              </p>
            </div>
            <div className="p-3 rounded-lg bg-amber-50/60 dark:bg-amber-950/25 border border-amber-200/60 dark:border-amber-800/40">
              <p className="text-xl font-bold font-mono-nums text-amber-700 dark:text-amber-300">
                {difficultyCounts.Medium}
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                Medium Topics
              </p>
            </div>
            <div className="p-3 rounded-lg bg-rose-50/60 dark:bg-rose-950/25 border border-rose-200/60 dark:border-rose-800/40">
              <p className="text-xl font-bold font-mono-nums text-rose-700 dark:text-rose-300">
                {difficultyCounts.Hard}
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                Hard Topics
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
