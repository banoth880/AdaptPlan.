import { useState } from "react";
import { Award, CheckCircle2, Clock, HelpCircle, PlayCircle, RotateCw } from "lucide-react";
import type { QuizAttempt, QuizStatus, Subject, Topic } from "../types";
import { resolveSubjectColor, SUBJECT_THEMES } from "../utils/colors";
import { computeQuizMetrics, resolveTopicQuizStatus } from "../utils/planning";

interface QuizDashboardViewProps {
  subjects: Subject[];
  quizHistory: QuizAttempt[];
  onOpenQuiz: (subject: Subject, topic: Topic) => void;
}

export function QuizDashboardView({
  subjects,
  quizHistory,
  onOpenQuiz,
}: QuizDashboardViewProps) {
  const [statusFilter, setStatusFilter] = useState<"All" | QuizStatus>("All");
  const [subjectFilter, setSubjectFilter] = useState<string>("All");

  const metrics = computeQuizMetrics(subjects, quizHistory);

  const topicRows: Array<{
    subject: Subject;
    subjectIndex: number;
    topic: Topic;
    quizStatus: QuizStatus;
    latestAttempt?: QuizAttempt;
  }> = [];

  subjects.forEach((subject, idx) => {
    for (const topic of subject.topics) {
      const quizStatus = resolveTopicQuizStatus(topic);
      const latestAttempt = quizHistory
        .filter((a) => a.topicId === topic.id && a.subjectId === subject.id)
        .sort((a, b) => b.attemptedAt.localeCompare(a.attemptedAt))[0];

      if (statusFilter !== "All" && quizStatus !== statusFilter) continue;
      if (subjectFilter !== "All" && subject.id !== subjectFilter) continue;

      topicRows.push({
        subject,
        subjectIndex: idx,
        topic,
        quizStatus,
        latestAttempt,
      });
    }
  });

  const sortedHistory = [...quizHistory].sort((a, b) =>
    b.attemptedAt.localeCompare(a.attemptedAt)
  );

  // Green for Completed, Yellow for In Progress, Grey for Not Started
  const quizStatusBadge = (status: QuizStatus) => {
    switch (status) {
      case "Completed":
        return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70";
      case "In Progress":
        return "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70";
      case "Not Started":
        return "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-5 sm:p-6 lg:p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">
          Quiz &amp; Practice Performance
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Track quiz completion across every topic, inspect correct/incorrect counts, and retake diagnostics to strengthen mastery.
        </p>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Quizzes Attempted</p>
          <p className="text-2xl font-bold font-mono-nums text-slate-900 dark:text-white mt-1">
            {metrics.totalAttempts}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Total submitted runs
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Topics Quiz-Completed</p>
          <p className="text-2xl font-bold font-mono-nums text-emerald-600 dark:text-emerald-400 mt-1">
            {metrics.completedQuizzesCount}{" "}
            <span className="text-sm font-normal text-slate-500 dark:text-slate-400">
              / {metrics.totalTopics}
            </span>
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono-nums">
            {metrics.inProgressQuizzesCount} in progress · {metrics.notStartedQuizzesCount} not started
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Average Quiz Score</p>
          <p className="text-2xl font-bold font-mono-nums text-indigo-600 dark:text-indigo-400 mt-1">
            {metrics.averageScorePercent}%
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Across all attempts
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Best Quiz Score</p>
          <p className="text-2xl font-bold font-mono-nums text-violet-600 dark:text-violet-400 mt-1 flex items-center gap-1.5">
            <Award className="w-5 h-5" />
            {metrics.bestScorePercent}%
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Highest recorded mastery
          </p>
        </div>
      </div>

      {/* Visual Quiz Completion Progress Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Overall Quiz Completion
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Percentage of syllabus topics with completed readiness diagnostics
            </p>
          </div>
          <span className="text-lg font-bold font-mono-nums text-emerald-600 dark:text-emerald-400">
            {metrics.completionPercent}%
          </span>
        </div>

        <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500"
            style={{ width: `${metrics.completionPercent}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Completed: {metrics.completedQuizzesCount}
          </span>
          <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-300 font-medium">
            <Clock className="w-3.5 h-3.5" />
            In Progress: {metrics.inProgressQuizzesCount}
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-medium">
            <HelpCircle className="w-3.5 h-3.5" />
            Not Started: {metrics.notStartedQuizzesCount}
          </span>
        </div>
      </div>

      {/* Topic-Wise Quiz Performance */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Topic-Wise Quiz Performance
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            {(["All", "Completed", "In Progress", "Not Started"] as const).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                    statusFilter === st
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {st}
                </button>
              )
            )}

            <select
              aria-label="Filter by subject"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
            >
              <option value="All">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {topicRows.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No topics match the selected filters.
            </div>
          ) : (
            topicRows.map(
              ({ subject, subjectIndex, topic, quizStatus, latestAttempt }) => {
                const colorKey = resolveSubjectColor(subject.color, subjectIndex);
                const theme = SUBJECT_THEMES[colorKey];
                const scoreVal = latestAttempt?.score ?? topic.lastQuizScore;
                const totalVal = latestAttempt?.totalQuestions ?? topic.lastQuizTotal ?? 3;
                const correctCount = latestAttempt?.correctCount ?? scoreVal;
                const incorrectCount =
                  latestAttempt?.incorrectCount ??
                  (typeof scoreVal === "number" ? totalVal - scoreVal : undefined);

                return (
                  <div
                    key={`${subject.id}:${topic.id}`}
                    className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-semibold rounded-full border ${theme.pill}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${theme.dot}`} />
                          {subject.name}
                        </span>
                        <span
                          className={`px-2 py-0.5 text-[11px] font-semibold rounded-full border ${quizStatusBadge(
                            quizStatus
                          )}`}
                        >
                          {quizStatus}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          Mastery: {topic.status}
                        </span>
                      </div>

                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {topic.name}
                      </p>

                      {typeof scoreVal === "number" ? (
                        <p className="text-xs font-mono-nums text-slate-600 dark:text-slate-400">
                          Latest Score: <strong className="text-slate-900 dark:text-slate-200">{scoreVal}/{totalVal}</strong> ({Math.round((scoreVal / totalVal) * 100)}%) · Correct: {correctCount} · Incorrect: {incorrectCount}
                        </p>
                      ) : (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {quizStatus === "In Progress"
                            ? "Quiz started — finish & submit to record your score."
                            : "No diagnostic quiz submitted yet."}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenQuiz(subject, topic)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 rounded-lg shadow-xs transition-all whitespace-nowrap shrink-0"
                    >
                      {quizStatus === "Completed" ? (
                        <>
                          <RotateCw className="w-3.5 h-3.5" />
                          <span>Retake Quiz</span>
                        </>
                      ) : (
                        <>
                          <PlayCircle className="w-3.5 h-3.5" />
                          <span>
                            {quizStatus === "In Progress" ? "Resume Quiz" : "Start Quiz"}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                );
              }
            )
          )}
        </div>
      </div>

      {/* Quiz History Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Quiz Attempt History
          </h2>
          <span className="text-xs font-mono-nums text-slate-500 dark:text-slate-400">
            {sortedHistory.length} recorded attempt{sortedHistory.length === 1 ? "" : "s"}
          </span>
        </div>

        {sortedHistory.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            No quizzes have been submitted yet. Start any topic quiz above to build your history.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-800/40">
                  <th className="py-3 px-4 font-semibold">Date &amp; Time</th>
                  <th className="py-3 px-4 font-semibold">Subject</th>
                  <th className="py-3 px-4 font-semibold">Topic</th>
                  <th className="py-3 px-4 font-semibold text-right">Score</th>
                  <th className="py-3 px-4 font-semibold text-right">Correct / Incorrect</th>
                  <th className="py-3 px-4 font-semibold text-right">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {sortedHistory.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30"
                  >
                    <td className="py-3 px-4 font-mono-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {new Date(item.attemptedAt).toLocaleString("en-US", {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800 dark:text-slate-200">
                      {item.subjectName}
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                      {item.topicName}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-nums font-semibold text-slate-900 dark:text-white">
                      {item.score}/{item.totalQuestions}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-nums text-slate-600 dark:text-slate-300">
                      <span className="text-emerald-600 dark:text-emerald-400">
                        {item.correctCount}✓
                      </span>{" "}
                      /{" "}
                      <span className="text-rose-600 dark:text-rose-400">
                        {item.incorrectCount}✗
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono-nums font-bold">
                      <span
                        className={
                          item.percentage >= 67
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-amber-600 dark:text-amber-400"
                        }
                      >
                        {item.percentage}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
