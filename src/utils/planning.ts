import type {
  AdaptPlanState,
  Availability,
  QuizAttempt,
  QuizDashboardMetrics,
  QuizStatus,
  StudyReminder,
  StudySession,
  Subject,
  SubjectWorkloadStatus,
  Topic,
  WorkloadAnalysis,
} from "../types";
import { resolveSubjectColor } from "./colors";
import {
  addDaysISO,
  diffDaysISO,
  formatMonthDay,
  getDayNameShort,
  isWeekendISO,
  listDateRange,
} from "./dates";

export function defaultHoursForDifficulty(difficulty: Topic["difficulty"]): number {
  switch (difficulty) {
    case "Easy":
      return 2.0;
    case "Medium":
      return 3.0;
    case "Hard":
      return 4.5;
  }
}

export function getDailyCapacity(dateISO: string, availability: Availability): number {
  return isWeekendISO(dateISO)
    ? Math.max(0, availability.weekendHours)
    : Math.max(0, availability.weekdayHours);
}

export function buildDaySlots(
  startDateISO: string,
  subjects: Subject[],
  availability: Availability
) {
  if (subjects.length === 0) return [];
  const latestExam = subjects.reduce(
    (max, s) => (s.examDate > max ? s.examDate : max),
    subjects[0].examDate
  );
  const dates = listDateRange(startDateISO, latestExam);
  return dates.map((date) => ({
    date,
    dayName: getDayNameShort(date),
    isWeekend: isWeekendISO(date),
    maxHours: getDailyCapacity(date, availability),
  }));
}

export function getCompletedHoursByTopic(sessions: StudySession[]): Record<string, number> {
  const map: Record<string, number> = {};
  for (const s of sessions) {
    if (s.status === "Completed") {
      map[s.topicId] = (map[s.topicId] ?? 0) + s.hours;
    }
  }
  return map;
}

export function getTopicRemainingHours(
  topic: Topic,
  completedHoursByTopic: Record<string, number>
): number {
  if (topic.status === "Completed") return 0;
  const done = completedHoursByTopic[topic.id] ?? 0;
  return Math.max(0, Math.round((topic.estimatedHours - done) * 2) / 2);
}

export function resolveTopicQuizStatus(topic: Topic): QuizStatus {
  if (topic.quizStatus) return topic.quizStatus;
  if (typeof topic.lastQuizScore === "number") return "Completed";
  return "Not Started";
}

export function analyzeWorkload(state: AdaptPlanState): WorkloadAnalysis {
  const effectiveStartDate = addDaysISO(state.startDate, state.simulatedDayOffset);
  const completedHoursByTopic = getCompletedHoursByTopic(state.sessions);
  const quizHistory = state.quizHistory ?? [];

  const sortedSubjects = [...state.subjects].sort((a, b) =>
    a.examDate.localeCompare(b.examDate)
  );

  let cumulativeRequired = 0;
  let maxCumulativeDeficitSeen = 0;
  let grandTotalHours = 0;
  let grandCompletedHours = 0;
  const subjectStatuses: SubjectWorkloadStatus[] = [];

  sortedSubjects.forEach((subject, idx) => {
    const daysRemaining = Math.max(0, diffDaysISO(effectiveStartDate, subject.examDate));
    const studyDates = listDateRange(effectiveStartDate, subject.examDate);
    const availableHoursBeforeExam = studyDates.reduce(
      (sum, d) => sum + getDailyCapacity(d, state.availability),
      0
    );

    let subjectRequired = 0;
    let totalTopicHours = 0;
    let completedTopicHours = 0;
    let completedTopics = 0;

    for (const topic of subject.topics) {
      totalTopicHours += topic.estimatedHours;
      if (topic.status === "Completed") {
        completedTopics += 1;
        completedTopicHours += topic.estimatedHours;
      } else {
        const done = Math.min(topic.estimatedHours, completedHoursByTopic[topic.id] ?? 0);
        completedTopicHours += done;
        subjectRequired += getTopicRemainingHours(topic, completedHoursByTopic);
      }
    }

    grandTotalHours += totalTopicHours;
    grandCompletedHours += completedTopicHours;

    cumulativeRequired += subjectRequired;
    const isolatedDeficit = Math.max(0, subjectRequired - availableHoursBeforeExam);
    const cumulativeDeficit = Math.max(0, cumulativeRequired - availableHoursBeforeExam);

    let deficitHours = 0;
    if (subjectRequired > 0) {
      if (cumulativeDeficit > maxCumulativeDeficitSeen) {
        deficitHours = Math.max(
          isolatedDeficit,
          cumulativeDeficit - maxCumulativeDeficitSeen
        );
        maxCumulativeDeficitSeen = cumulativeDeficit;
      } else if (isolatedDeficit > 0) {
        deficitHours = isolatedDeficit;
      }
    }
    deficitHours = Math.round(deficitHours * 10) / 10;

    const readinessPercent =
      totalTopicHours > 0
        ? Math.min(100, Math.round((completedTopicHours / totalTopicHours) * 100))
        : 100;

    // Latest quiz attempt for this subject
    const subjectAttempts = quizHistory
      .filter((q) => q.subjectId === subject.id)
      .sort((a, b) => b.attemptedAt.localeCompare(a.attemptedAt));

    let latestQuizScore: number | null = null;
    let latestQuizTotal: number | null = null;
    let latestQuizTopicName: string | null = null;

    if (subjectAttempts.length > 0) {
      latestQuizScore = subjectAttempts[0].score;
      latestQuizTotal = subjectAttempts[0].totalQuestions;
      latestQuizTopicName = subjectAttempts[0].topicName;
    } else {
      const topicWithScore = subject.topics.find(
        (t) => typeof t.lastQuizScore === "number"
      );
      if (topicWithScore && typeof topicWithScore.lastQuizScore === "number") {
        latestQuizScore = topicWithScore.lastQuizScore;
        latestQuizTotal = topicWithScore.lastQuizTotal ?? 3;
        latestQuizTopicName = topicWithScore.name;
      }
    }

    const suggestions: string[] = [];
    if (deficitHours > 0) {
      if (daysRemaining > 0) {
        const extraPerDay = Math.ceil((deficitHours / daysRemaining) * 2) / 2;
        suggestions.push(
          `Increase daily study budget by +${extraPerDay}h/day over the ${daysRemaining} remaining days before ${subject.name}.`
        );
      } else {
        suggestions.push(
          `Exam for ${subject.name} has zero remaining study days; shift focus strictly to high-yield summary sheets.`
        );
      }

      const weekendDaysBefore = studyDates.filter((d) => isWeekendISO(d)).length;
      if (weekendDaysBefore > 0) {
        const weekendBoost =
          Math.ceil((deficitHours / weekendDaysBefore) * 2) / 2;
        suggestions.push(
          `Add +${weekendBoost}h on your ${weekendDaysBefore} weekend day${weekendDaysBefore > 1 ? "s" : ""} before the exam.`
        );
      }

      const trimmable = subject.topics
        .filter((t) => t.status !== "Completed" && t.priority !== "High" && t.difficulty === "Easy")
        .map((t) => t.name);
      if (trimmable.length > 0) {
        suggestions.push(
          `Trim or condense lower-risk Easy topic "${trimmable[0]}" to recover time for Hard topics.`
        );
      } else {
        suggestions.push(
          `Focus strictly on Hard and Needs Extra Practice topics first and cap Easy reviews at 0.5h.`
        );
      }
    }

    subjectStatuses.push({
      subjectId: subject.id,
      subjectName: subject.name,
      examDate: subject.examDate,
      color: resolveSubjectColor(subject.color, idx),
      daysRemaining,
      requiredHours: Math.round(subjectRequired * 10) / 10,
      availableHoursBeforeExam: Math.round(availableHoursBeforeExam * 10) / 10,
      cumulativeRequiredHours: Math.round(cumulativeRequired * 10) / 10,
      deficitHours,
      isOverloaded: deficitHours > 0,
      readinessPercent,
      completedTopics,
      totalTopics: subject.topics.length,
      latestQuizScore,
      latestQuizTotal,
      latestQuizTopicName,
      suggestions,
    });
  });

  const latestExam =
    sortedSubjects.length > 0
      ? sortedSubjects[sortedSubjects.length - 1].examDate
      : effectiveStartDate;
  const fullWindowDates = listDateRange(effectiveStartDate, latestExam);
  const totalAvailableHours = fullWindowDates.reduce(
    (sum, d) => sum + getDailyCapacity(d, state.availability),
    0
  );

  const missedSessions = state.sessions.filter((s) => s.status === "Missed");
  const missedHoursTotal = missedSessions.reduce((sum, s) => sum + s.hours, 0);

  const overallReadinessPercent =
    grandTotalHours > 0
      ? Math.min(100, Math.round((grandCompletedHours / grandTotalHours) * 100))
      : 0;

  return {
    effectiveStartDate,
    totalRequiredHours: Math.round(cumulativeRequired * 10) / 10,
    totalAvailableHours: Math.round(totalAvailableHours * 10) / 10,
    totalDeficitHours: Math.round(maxCumulativeDeficitSeen * 10) / 10,
    hasDeficit: maxCumulativeDeficitSeen > 0,
    missedSessionsCount: missedSessions.length,
    missedHoursTotal: Math.round(missedHoursTotal * 10) / 10,
    overallReadinessPercent,
    subjectStatuses,
  };
}

export function computeQuizMetrics(
  subjects: Subject[],
  quizHistory: QuizAttempt[]
): QuizDashboardMetrics {
  const allTopics = subjects.flatMap((s) => s.topics);
  const totalTopics = allTopics.length;

  let completedQuizzesCount = 0;
  let inProgressQuizzesCount = 0;
  let notStartedQuizzesCount = 0;

  for (const t of allTopics) {
    const status = resolveTopicQuizStatus(t);
    if (status === "Completed") completedQuizzesCount += 1;
    else if (status === "In Progress") inProgressQuizzesCount += 1;
    else notStartedQuizzesCount += 1;
  }

  const totalAttempts = quizHistory.length;
  const averageScorePercent =
    totalAttempts > 0
      ? Math.round(
          quizHistory.reduce((acc, q) => acc + q.percentage, 0) / totalAttempts
        )
      : 0;
  const bestScorePercent =
    totalAttempts > 0
      ? Math.max(...quizHistory.map((q) => q.percentage))
      : 0;

  const completionPercent =
    totalTopics > 0
      ? Math.round((completedQuizzesCount / totalTopics) * 100)
      : 0;

  return {
    totalTopics,
    completedQuizzesCount,
    inProgressQuizzesCount,
    notStartedQuizzesCount,
    totalAttempts,
    averageScorePercent,
    bestScorePercent,
    completionPercent,
  };
}

export interface DailyHoursBreakdown {
  date: string;
  label: string;
  scheduledHours: number;
  completedHours: number;
  capacityHours: number;
}

export function computeWeeklyStudyBreakdown(
  sessions: StudySession[],
  availability: Availability,
  effectiveStartDate: string
): DailyHoursBreakdown[] {
  const days: DailyHoursBreakdown[] = [];
  for (let i = 0; i < 7; i++) {
    const date = addDaysISO(effectiveStartDate, i);
    const daySessions = sessions.filter(
      (s) => s.date === date && s.status !== "Missed"
    );
    const scheduledHours =
      Math.round(daySessions.reduce((sum, s) => sum + s.hours, 0) * 10) / 10;
    const completedHours =
      Math.round(
        daySessions
          .filter((s) => s.status === "Completed")
          .reduce((sum, s) => sum + s.hours, 0) * 10
      ) / 10;

    days.push({
      date,
      label: `${getDayNameShort(date)} ${formatMonthDay(date)}`,
      scheduledHours,
      completedHours,
      capacityHours: getDailyCapacity(date, availability),
    });
  }
  return days;
}

export function syncSmartReminders(
  subjects: Subject[],
  sessions: StudySession[],
  existingReminders: StudyReminder[],
  effectiveStartDate: string
): StudyReminder[] {
  const existingByDedupe = new Map<string, StudyReminder>();
  const customReminders: StudyReminder[] = [];

  for (const r of existingReminders) {
    if (r.type === "custom" || !r.dedupeKey) {
      customReminders.push(r);
    } else {
      existingByDedupe.set(r.dedupeKey, r);
    }
  }

  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const topicLookup = new Map<string, { subject: Subject; topic: Topic }>();
  for (const s of subjects) {
    for (const t of s.topics) {
      topicLookup.set(t.id, { subject: s, topic: t });
    }
  }

  const syncedAuto: StudyReminder[] = [];
  const seenKeys = new Set<string>();
  const nowISO = new Date().toISOString();

  // 1. Exam countdown reminders
  for (const sub of subjects) {
    const dedupeKey = `exam:${sub.id}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    const daysLeft = Math.max(0, diffDaysISO(effectiveStartDate, sub.examDate));
    const pendingCount = sub.topics.filter((t) => t.status !== "Completed").length;
    const prev = existingByDedupe.get(dedupeKey);

    const countdownMsg =
      daysLeft === 0
        ? `Exam day for ${sub.name}! ${pendingCount} topic(s) left to review.`
        : daysLeft === 1
        ? `${sub.name} exam is tomorrow (${formatMonthDay(sub.examDate)}) · ${pendingCount} topic(s) remaining.`
        : `${daysLeft} days until ${sub.name} exam (${formatMonthDay(sub.examDate)}) · ${pendingCount} topic(s) pending.`;

    const autoCompleted = pendingCount === 0 && sub.topics.length > 0;

    syncedAuto.push({
      id: prev?.id ?? `rem-exam-${sub.id}`,
      dedupeKey,
      title: `Exam Countdown: ${sub.name}`,
      message: countdownMsg,
      type: "exam",
      dueDate: sub.examDate,
      dueTime: "09:00",
      subjectId: sub.id,
      status: prev
        ? prev.status === "Pending" && autoCompleted
          ? "Completed"
          : prev.status
        : autoCompleted
        ? "Completed"
        : "Pending",
      read: prev?.read ?? false,
      createdAt: prev?.createdAt ?? nowISO,
    });
  }

  // 2. Upcoming study session reminders (next 3 days of active sessions, max 5)
  const upcomingCutoff = addDaysISO(effectiveStartDate, 3);
  const upcomingSessions = sessions
    .filter(
      (s) =>
        s.status !== "Completed" &&
        s.status !== "Missed" &&
        s.date >= effectiveStartDate &&
        s.date <= upcomingCutoff
    )
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);

  for (const sess of upcomingSessions) {
    const dedupeKey = `session:${sess.id}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    const pair = topicLookup.get(sess.topicId);
    const subj = pair?.subject ?? subjectMap.get(sess.subjectId);
    const prev = existingByDedupe.get(dedupeKey);
    const defaultTime = isWeekendISO(sess.date) ? "10:00" : "18:00";

    syncedAuto.push({
      id: prev?.id ?? `rem-sess-${sess.id}`,
      dedupeKey,
      title: `Upcoming Session: ${pair?.topic.name ?? "Study Block"}`,
      message: `${subj?.name ?? "Course"} · ${sess.hours}h ${sess.sessionType} scheduled for ${formatMonthDay(sess.date)}.`,
      type: "session",
      dueDate: sess.date,
      dueTime: prev?.dueTime ?? defaultTime,
      subjectId: sess.subjectId,
      topicId: sess.topicId,
      sessionId: sess.id,
      status: prev?.status ?? "Pending",
      read: prev?.read ?? false,
      createdAt: prev?.createdAt ?? nowISO,
    });
  }

  // Also keep completed/dismissed session reminders if their session still exists & was Completed
  for (const [key, prev] of existingByDedupe.entries()) {
    if (key.startsWith("session:") && !seenKeys.has(key)) {
      const sess = sessions.find((s) => s.id === prev.sessionId);
      if (sess && sess.status === "Completed") {
        seenKeys.add(key);
        syncedAuto.push({
          ...prev,
          status: "Completed",
          read: true,
        });
      }
    }
  }

  // 3. Pending topic reminders (top high-priority / pending topics, max 4 active)
  const pendingTopics: Array<{ subject: Subject; topic: Topic }> = [];
  for (const s of subjects) {
    for (const t of s.topics) {
      if (t.status !== "Completed") {
        pendingTopics.push({ subject: s, topic: t });
      }
    }
  }
  pendingTopics.sort((a, b) => {
    if (a.topic.priority !== b.topic.priority) {
      return a.topic.priority === "High" ? -1 : 1;
    }
    return a.subject.examDate.localeCompare(b.subject.examDate);
  });

  for (const { subject, topic } of pendingTopics.slice(0, 4)) {
    const dedupeKey = `topic:${topic.id}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    const prev = existingByDedupe.get(dedupeKey);
    syncedAuto.push({
      id: prev?.id ?? `rem-topic-${topic.id}`,
      dedupeKey,
      title: `Pending Topic: ${topic.name}`,
      message: `${subject.name} · ${topic.difficulty} (${topic.estimatedHours}h) — ${topic.status}.`,
      type: "topic",
      dueDate: subject.examDate,
      dueTime: prev?.dueTime ?? "17:00",
      subjectId: subject.id,
      topicId: topic.id,
      status: prev?.status ?? "Pending",
      read: prev?.read ?? false,
      createdAt: prev?.createdAt ?? nowISO,
    });
  }

  // Keep completed topic reminders if topic was marked Completed
  for (const [key, prev] of existingByDedupe.entries()) {
    if (key.startsWith("topic:") && !seenKeys.has(key)) {
      const found = prev.topicId ? topicLookup.get(prev.topicId) : undefined;
      if (found && found.topic.status === "Completed") {
        seenKeys.add(key);
        syncedAuto.push({
          ...prev,
          status: "Completed",
          read: true,
        });
      }
    }
  }

  return [...customReminders, ...syncedAuto].sort((a, b) => {
    if (a.status === "Pending" && b.status !== "Pending") return -1;
    if (a.status !== "Pending" && b.status === "Pending") return 1;
    const da = `${a.dueDate}T${a.dueTime}`;
    const db = `${b.dueDate}T${b.dueTime}`;
    return da.localeCompare(db);
  });
}

export function insertExtraPracticeBlock(
  state: AdaptPlanState,
  subjectId: string,
  topicId: string,
  topicName: string
): { sessions: StudySession[]; insertedDate: string | null } {
  const subject = state.subjects.find((s) => s.id === subjectId);
  if (!subject) return { sessions: state.sessions, insertedDate: null };

  const effectiveStart = addDaysISO(state.startDate, state.simulatedDayOffset);
  const candidateDates = listDateRange(effectiveStart, subject.examDate);
  if (candidateDates.length === 0) {
    return { sessions: state.sessions, insertedDate: null };
  }

  const usedByDate = new Map<string, number>();
  for (const s of state.sessions) {
    if (s.status !== "Missed") {
      usedByDate.set(s.date, (usedByDate.get(s.date) ?? 0) + s.hours);
    }
  }

  let chosenDate: string | null = null;
  for (const d of candidateDates) {
    const cap = getDailyCapacity(d, state.availability);
    const used = usedByDate.get(d) ?? 0;
    if (used + 1.0 <= cap) {
      chosenDate = d;
      break;
    }
  }

  if (!chosenDate) {
    chosenDate = candidateDates[0];
  }

  const extraSession: StudySession = {
    id: `extra-${topicId}-${Date.now()}`,
    date: chosenDate,
    subjectId,
    topicId,
    hours: 1.0,
    sessionType: "Extra Practice",
    focusNote: `Targeted 1h remediation block after Readiness Quiz on ${topicName}`,
    status: "Needs Extra Practice",
  };

  return {
    sessions: [...state.sessions, extraSession],
    insertedDate: chosenDate,
  };
}

export function formatTimeSlotRange(
  startHourDecimal: number,
  durationHours: number
): string {
  const formatSingle = (dec: number) => {
    const totalMinutes = Math.round(dec * 60);
    const hrs24 = Math.floor(totalMinutes / 60) % 24;
    const mins = totalMinutes % 60;
    const period = hrs24 >= 12 ? "PM" : "AM";
    const hrs12 = hrs24 % 12 === 0 ? 12 : hrs24 % 12;
    return `${hrs12}:${String(mins).padStart(2, "0")} ${period}`;
  };
  return `${formatSingle(startHourDecimal)} – ${formatSingle(
    startHourDecimal + durationHours
  )}`;
}
