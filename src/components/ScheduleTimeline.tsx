import { useEffect, useState } from "react";
import {
  CalendarClock,
  Clock,
  FastForward,
  HelpCircle,
  Play,
  RefreshCw,
} from "lucide-react";
import type {
  Availability,
  SessionStatus,
  StudySession,
  Subject,
  Topic,
  TopicStatus,
} from "../types";
import {
  getDifficultyBadgeClass,
  resolveSubjectColor,
  SUBJECT_THEMES,
} from "../utils/colors";
import { formatMonthDay, formatReadableDate, isWeekendISO } from "../utils/dates";
import { formatTimeSlotRange, getDailyCapacity } from "../utils/planning";

export type ScheduleFilter = "All" | "Pending" | "Needs Extra Practice" | "Completed";

interface ScheduleTimelineProps {
  sessions: StudySession[];
  subjects: Subject[];
  availability: Availability;
  effectiveStartDate: string;
  strategySummary: string;
  filter: ScheduleFilter;
  activeTimerSessionId: string | null;
  onChangeFilter: (f: ScheduleFilter) => void;
  onUpdateSessionStatus: (
    sessionId: string,
    subjectId: string,
    topicId: string,
    status: TopicStatus
  ) => void;
  onOpenQuiz: (subject: Subject, topic: Topic) => void;
  onStartFocusTimer: (
    session: StudySession,
    subject: Subject,
    topic: Topic,
    subjectIndex: number
  ) => void;
  onRecalculateSchedule: () => void;
  onSimulateMissedDay: (targetDate?: string) => void;
  isGenerating: boolean;
  isRecalculating: boolean;
}

export function ScheduleTimeline({
  sessions,
  subjects,
  availability,
  effectiveStartDate,
  strategySummary,
  filter,
  activeTimerSessionId,
  onChangeFilter,
  onUpdateSessionStatus,
  onOpenQuiz,
  onStartFocusTimer,
  onRecalculateSchedule,
  onSimulateMissedDay,
  isGenerating,
  isRecalculating,
}: ScheduleTimelineProps) {
  const subjectIndexMap = new Map<string, number>();
  const sortedSubjects = [...subjects].sort((a, b) =>
    a.examDate.localeCompare(b.examDate)
  );
  sortedSubjects.forEach((s, idx) => subjectIndexMap.set(s.id, idx));

  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const topicMap = new Map<string, { subject: Subject; topic: Topic }>();
  for (const s of subjects) {
    for (const t of s.topics) {
      topicMap.set(`${s.id}:${t.id}`, { subject: s, topic: t });
    }
  }

  const filteredSessions = sessions.filter((session) => {
    if (filter === "All") return true;
    return session.status === filter;
  });

  const groupedByDate = new Map<string, StudySession[]>();
  const sorted = [...filteredSessions].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.id.localeCompare(b.id);
  });

  for (const session of sorted) {
    const list = groupedByDate.get(session.date) ?? [];
    list.push(session);
    groupedByDate.set(session.date, list);
  }

  const activeDates = Array.from(
    new Set(
      sessions
        .filter((s) => s.status !== "Completed" && s.status !== "Missed")
        .map((s) => s.date)
    )
  ).sort();

  const activeDatesKey = activeDates.join(",");

  const [selectedMissedDate, setSelectedMissedDate] = useState<string>(
    activeDates[0] ?? ""
  );

  useEffect(() => {
    const dates = activeDatesKey ? activeDatesKey.split(",") : [];
    if (dates.length === 0) {
      if (selectedMissedDate !== "") setSelectedMissedDate("");
    } else if (!selectedMissedDate || !dates.includes(selectedMissedDate)) {
      setSelectedMissedDate(dates[0]);
    }
  }, [activeDatesKey, selectedMissedDate]);

  const hasActiveFutureSessions = activeDates.length > 0;

  const isBusy = isGenerating || isRecalculating;

  const filterOptions: Array<{ value: ScheduleFilter; label: string }> = [
    { value: "All", label: "All Sessions" },
    { value: "Pending", label: "Pending" },
    { value: "Needs Extra Practice", label: "Extra Practice" },
    { value: "Completed", label: "Completed" },
  ];

  const statusButtons: Array<{ value: TopicStatus; label: string }> = [
    { value: "Pending", label: "Pending" },
    { value: "Needs Extra Practice", label: "Extra Practice" },
    { value: "Completed", label: "Completed" },
  ];

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl shadow-sm transition-colors">
      {/* Toolbar (No duplicate Generate Schedule button here) */}
      <div className="p-4 sm:p-5 border-b border-slate-200/80 dark:border-slate-800 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="tablist"
            aria-label="Filter study sessions"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg"
          >
            {filterOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                role="tab"
                aria-selected={filter === opt.value}
                onClick={() => onChangeFilter(opt.value)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  filter === opt.value
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {hasActiveFutureSessions && (
            <select
              aria-label="Select day to simulate missing"
              value={selectedMissedDate}
              disabled={isBusy}
              onChange={(e) => setSelectedMissedDate(e.target.value)}
              className="px-2.5 py-2 text-xs font-mono-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              {activeDates.map((d) => (
                <option key={d} value={d}>
                  {formatMonthDay(d)}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            disabled={isBusy || !hasActiveFutureSessions}
            onClick={() => onSimulateMissedDay(selectedMissedDate || undefined)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 hover:bg-amber-100 dark:hover:bg-amber-900/50 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <FastForward className="w-3.5 h-3.5" />
            <span>Simulate Missed Day</span>
          </button>

          <button
            type="button"
            disabled={isBusy || subjects.length === 0}
            onClick={onRecalculateSchedule}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/80 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isRecalculating ? "animate-spin" : ""}`}
            />
            <span>
              {isRecalculating ? "Recalculating..." : "Recalculate Schedule"}
            </span>
          </button>
        </div>
      </div>

      {/* Strategy Summary */}
      {strategySummary && !isBusy && (
        <div className="px-5 py-3 bg-indigo-50/50 dark:bg-indigo-950/25 border-b border-slate-200/80 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 flex items-center gap-2">
          <CalendarClock className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <p>{strategySummary}</p>
        </div>
      )}

      {/* Timeline Content */}
      {isBusy ? (
        <div className="p-5 space-y-4">
          {[1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="h-20 bg-slate-100 dark:bg-slate-800/70 rounded-xl animate-pulse"
            />
          ))}
        </div>
      ) : groupedByDate.size === 0 ? (
        <div className="py-14 px-6 text-center">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            {sessions.length === 0
              ? "No study schedule generated yet"
              : "No sessions match the selected filter"}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            {sessions.length === 0
              ? "Use the Generate Schedule button in the top header to build an adaptive day-by-day revision timeline."
              : "Switch back to All Sessions or update topic statuses to view your schedule."}
          </p>
        </div>
      ) : (
        <div className="p-4 sm:p-6 space-y-8">
          {Array.from(groupedByDate.entries()).map(([dateISO, daySessions]) => {
            const dailyCap = getDailyCapacity(dateISO, availability);
            const activeHours = daySessions
              .filter((s) => s.status !== "Missed")
              .reduce((sum, s) => sum + s.hours, 0);
            const hasMissedOnDay = daySessions.some((s) => s.status === "Missed");
            const isToday = dateISO === effectiveStartDate;
            const isPastSimulated = dateISO < effectiveStartDate;
            const weekend = isWeekendISO(dateISO);

            // Compute sequential time slots (10:00 AM weekends, 6:00 PM weekdays, 15m break between blocks)
            let cursorHour = weekend ? 10.0 : 18.0;

            return (
              <div key={dateISO}>
                {/* Day Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2 text-sm">
                    <h3 className="font-semibold text-slate-900 dark:text-slate-100 font-display">
                      {formatReadableDate(dateISO)}
                    </h3>
                    <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {weekend ? "Weekend" : "Weekday"}
                    </span>
                    {isToday && (
                      <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60">
                        Current Day
                      </span>
                    )}
                    {(isPastSimulated || hasMissedOnDay) && (
                      <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60">
                        Missed Day
                      </span>
                    )}
                  </div>

                  <div className="text-xs font-mono-nums">
                    <span
                      className={
                        activeHours > dailyCap
                          ? "text-rose-700 dark:text-rose-400 font-semibold"
                          : "text-slate-500 dark:text-slate-400"
                      }
                    >
                      {activeHours}h / {dailyCap}h cap
                    </span>
                  </div>
                </div>

                {/* Vertical Timeline Rail */}
                <div className="relative pl-6 sm:pl-7 space-y-3.5 before:content-[''] before:absolute before:left-[9px] before:top-3 before:bottom-3 before:w-px before:bg-slate-200 dark:before:bg-slate-800">
                  {daySessions.map((session) => {
                    const pair = topicMap.get(
                      `${session.subjectId}:${session.topicId}`
                    );
                    const subject =
                      pair?.subject ?? subjectMap.get(session.subjectId);
                    const topic = pair?.topic;
                    const subjIdx = subjectIndexMap.get(session.subjectId) ?? 0;
                    const colorKey = resolveSubjectColor(subject?.color, subjIdx);
                    const theme = SUBJECT_THEMES[colorKey];

                    const timeRange = formatTimeSlotRange(
                      cursorHour,
                      session.hours
                    );
                    cursorHour += session.hours + 0.25;

                    const isMissed = session.status === "Missed";
                    const isTimerActive = activeTimerSessionId === session.id;

                    return (
                      <div key={session.id} className="relative">
                        {/* Timeline node dot */}
                        <span
                          aria-hidden="true"
                          className={`absolute -left-6 sm:-left-7 top-5 w-[19px] h-[19px] rounded-full bg-white dark:bg-slate-900 border-2 flex items-center justify-center ${
                            isMissed
                              ? "border-amber-500"
                              : session.status === "Completed"
                              ? "border-emerald-500"
                              : "border-slate-300 dark:border-slate-700"
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${
                              isMissed
                                ? "bg-amber-500"
                                : session.status === "Completed"
                                ? "bg-emerald-500"
                                : theme.dot
                            }`}
                          />
                        </span>

                        {/* Elevated Session Card */}
                        <div
                          className={`rounded-xl border p-4 transition-all duration-200 ${
                            isTimerActive
                              ? "border-indigo-400 dark:border-indigo-500 bg-indigo-50/30 dark:bg-indigo-950/20 shadow-md"
                              : isMissed
                              ? "border-amber-200 dark:border-amber-800/70 bg-amber-50/50 dark:bg-amber-950/25 shadow-xs"
                              : session.status === "Completed"
                              ? "border-slate-200/70 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/50"
                              : "border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs hover:shadow-md"
                          }`}
                        >
                          <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3.5">
                            <div className="min-w-0 flex-1 space-y-2">
                              {/* Top badges row: Time Slot + Subject Pill + Difficulty Badge */}
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1 text-xs font-mono-nums font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                                  <Clock className="w-3 h-3 text-slate-400" />
                                  {timeRange} ({session.hours}h)
                                </span>

                                <span
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-full border ${theme.pill}`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full ${theme.dot}`}
                                  />
                                  {subject?.name ?? "Subject"}
                                </span>

                                {topic && (
                                  <span
                                    className={`inline-flex items-center px-2 py-0.5 text-[11px] font-medium rounded-full border ${getDifficultyBadgeClass(
                                      topic.difficulty
                                    )}`}
                                  >
                                    {topic.difficulty}
                                  </span>
                                )}

                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                  {session.sessionType}
                                </span>

                                {topic?.priority === "High" && (
                                  <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/70">
                                    High Priority
                                  </span>
                                )}

                                {isMissed && (
                                  <span className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                                    Missed
                                  </span>
                                )}
                              </div>

                              {/* Topic Title + Focus Note */}
                              <div>
                                <h4
                                  className={`text-sm font-semibold ${
                                    session.status === "Completed"
                                      ? "text-slate-500 dark:text-slate-500 line-through"
                                      : "text-slate-900 dark:text-slate-100"
                                  }`}
                                >
                                  {topic?.name ?? "Study Topic"}
                                </h4>
                                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                                  {session.focusNote}
                                </p>
                              </div>
                            </div>

                            {/* Action Controls */}
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              {subject && topic && session.status !== "Completed" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onStartFocusTimer(
                                      session,
                                      subject,
                                      topic,
                                      subjIdx
                                    )
                                  }
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                                    isTimerActive
                                      ? "bg-indigo-600 text-white border-indigo-600"
                                      : "bg-indigo-50/80 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-800/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60"
                                  }`}
                                >
                                  <Play className="w-3 h-3 fill-current" />
                                  <span>
                                    {isTimerActive
                                      ? "Timer Active"
                                      : "Start Focus Session"}
                                  </span>
                                </button>
                              )}

                              {subject && topic && (
                                <button
                                  type="button"
                                  onClick={() => onOpenQuiz(subject, topic)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
                                >
                                  <HelpCircle className="w-3.5 h-3.5" />
                                  <span>3-Question Quiz</span>
                                </button>
                              )}

                              <div
                                role="group"
                                aria-label="Session status"
                                className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg"
                              >
                                {statusButtons.map((btn) => {
                                  const active =
                                    (session.status as SessionStatus) ===
                                    btn.value;
                                  let activeClass =
                                    "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs";
                                  if (active && btn.value === "Completed") {
                                    activeClass =
                                      "bg-emerald-600 text-white shadow-xs";
                                  } else if (
                                    active &&
                                    btn.value === "Needs Extra Practice"
                                  ) {
                                    activeClass =
                                      "bg-amber-500 text-white shadow-xs";
                                  }

                                  return (
                                    <button
                                      key={btn.value}
                                      type="button"
                                      onClick={() =>
                                        onUpdateSessionStatus(
                                          session.id,
                                          session.subjectId,
                                          session.topicId,
                                          btn.value
                                        )
                                      }
                                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                                        active
                                          ? activeClass
                                          : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                                      }`}
                                    >
                                      {btn.label}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
