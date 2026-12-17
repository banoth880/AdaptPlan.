import { useCallback, useEffect, useMemo, useState } from "react";
import { AnalyticsView } from "./components/AnalyticsView";
import {
  CelebrationToast,
  type CelebrationEvent,
} from "./components/CelebrationToast";
import { FallbackToast } from "./components/FallbackToast";
import { FocusTimerWidget } from "./components/FocusTimerWidget";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { HelpModal } from "./components/HelpModal";
import { MomentumStrip } from "./components/MomentumStrip";
import { QuizDashboardView } from "./components/QuizDashboardView";
import { ReadinessOverview } from "./components/ReadinessOverview";
import { ReadinessQuizModal } from "./components/ReadinessQuizModal";
import { RemindersView } from "./components/RemindersView";
import {
  ScheduleTimeline,
  type ScheduleFilter,
} from "./components/ScheduleTimeline";
import { SettingsView } from "./components/SettingsView";
import { Sidebar } from "./components/Sidebar";
import { StatusToast } from "./components/StatusToast";
import { SubjectsView } from "./components/SubjectsView";
import { SyllabusImportModal } from "./components/SyllabusImportModal";
import { WorkloadBanner } from "./components/WorkloadBanner";
import {
  createPresetByKey,
  DEFAULT_STUDENT_PROFILE,
} from "./data/presets";
import type {
  AdaptPlanState,
  Availability,
  Difficulty,
  GamificationStats,
  NavSection,
  PresetKey,
  QuizAttempt,
  StatusToastMessage,
  StudentProfile,
  StudyReminder,
  StudySession,
  Subject,
  Topic,
  TopicStatus,
} from "./types";
import { SUBJECT_COLOR_CYCLE } from "./utils/colors";
import { addDaysISO, diffDaysISO, getTodayISO } from "./utils/dates";
import { generateRuleBasedSchedule } from "./utils/fallback";
import {
  analyzeWorkload,
  buildDaySlots,
  getCompletedHoursByTopic,
  getTopicRemainingHours,
  insertExtraPracticeBlock,
  syncSmartReminders,
} from "./utils/planning";

const STORAGE_KEY = "adaptplan_workspace_v1";
const THEME_KEY = "adaptplan_theme_v1";

function getBrowserPermissionSafe(): NotificationPermission | "unsupported" {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

function loadInitialState(): AdaptPlanState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AdaptPlanState>;
      if (
        parsed &&
        Array.isArray(parsed.subjects) &&
        Array.isArray(parsed.sessions) &&
        parsed.availability &&
        typeof parsed.availability.weekdayHours === "number"
      ) {
        const fallback = createPresetByKey("balanced");
        const startDate = parsed.startDate ?? fallback.startDate;
        const offset = parsed.simulatedDayOffset ?? 0;
        const effectiveStart = addDaysISO(startDate, offset);
        const existingReminders = Array.isArray(parsed.reminders)
          ? parsed.reminders
          : [];

        return {
          ...fallback,
          ...parsed,
          rescheduledNotice: parsed.rescheduledNotice ?? null,
          quizHistory: Array.isArray(parsed.quizHistory)
            ? parsed.quizHistory
            : fallback.quizHistory,
          studentProfile: {
            ...DEFAULT_STUDENT_PROFILE,
            ...(parsed.studentProfile ?? {}),
          },
          reminders: syncSmartReminders(
            parsed.subjects,
            parsed.sessions,
            existingReminders,
            effectiveStart
          ),
          gamification: parsed.gamification ?? {
            xp: 200,
            streakDays: 1,
            lastActiveDate: null,
          },
        };
      }
    }
  } catch {
    // Fall back to default Balanced preset
  }
  return createPresetByKey("balanced");
}

function loadInitialDark(): boolean {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark") return true;
    if (saved === "light") return false;
  } catch {
    // Ignore
  }
  return true;
}

function applyStudyProgress(
  current: GamificationStats,
  xpGain: number,
  todayISO: string
): GamificationStats {
  let nextStreak = current.streakDays;
  if (current.lastActiveDate !== todayISO) {
    if (
      current.lastActiveDate &&
      diffDaysISO(current.lastActiveDate, todayISO) === 1
    ) {
      nextStreak += 1;
    } else if (!current.lastActiveDate) {
      nextStreak = Math.max(1, nextStreak);
    } else {
      nextStreak = 1;
    }
  }
  return {
    xp: current.xp + xpGain,
    streakDays: nextStreak,
    lastActiveDate: todayISO,
  };
}

export default function App() {
  const [state, setState] = useState<AdaptPlanState>(() => loadInitialState());
  const [isDark, setIsDark] = useState<boolean>(() => loadInitialDark());
  const [activeSection, setActiveSection] = useState<NavSection>("dashboard");
  const [filter, setFilter] = useState<ScheduleFilter>("All");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRecalculating, setIsRecalculating] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [quizTarget, setQuizTarget] = useState<{
    subject: Subject;
    topic: Topic;
  } | null>(null);
  const [showSyllabusModal, setShowSyllabusModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [activeTimer, setActiveTimer] = useState<{
    session: StudySession;
    subject: Subject;
    topic: Topic;
    subjectIndex: number;
  } | null>(null);
  const [celebration, setCelebration] = useState<CelebrationEvent | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [statusToast, setStatusToast] = useState<StatusToastMessage | null>(null);
  const [browserPermission, setBrowserPermission] = useState<
    NotificationPermission | "unsupported"
  >(() => getBrowserPermissionSafe());

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    try {
      localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
    } catch {
      // Ignore
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state]);

  // Keep smart reminders synchronized whenever subjects, sessions, or simulated day change
  useEffect(() => {
    const effectiveStart = addDaysISO(state.startDate, state.simulatedDayOffset);
    const nextSynced = syncSmartReminders(
      state.subjects,
      state.sessions,
      state.reminders,
      effectiveStart
    );
    if (JSON.stringify(nextSynced) !== JSON.stringify(state.reminders)) {
      setState((prev) => ({
        ...prev,
        reminders: syncSmartReminders(
          prev.subjects,
          prev.sessions,
          prev.reminders,
          addDaysISO(prev.startDate, prev.simulatedDayOffset)
        ),
      }));
    }
  }, [
    state.subjects,
    state.sessions,
    state.simulatedDayOffset,
    state.startDate,
    state.reminders,
  ]);

  const showToast = useCallback(
    (
      variant: StatusToastMessage["variant"],
      title: string,
      description?: string
    ) => {
      const id = Date.now();
      setStatusToast({ id, variant, title, description });
      window.setTimeout(() => {
        setStatusToast((curr) => (curr && curr.id === id ? null : curr));
      }, 4000);
    },
    []
  );

  const triggerFallbackNotice = useCallback(() => {
    setFallbackNotice("Using offline smart fallback (API rate limit)");
    window.setTimeout(() => {
      setFallbackNotice((curr) =>
        curr === "Using offline smart fallback (API rate limit)" ? null : curr
      );
    }, 4500);
  }, []);

  const triggerCelebration = useCallback(
    (xpEarned: number, title: string, subtitle: string) => {
      const id = Date.now();
      setCelebration({ id, xpEarned, title, subtitle });
      window.setTimeout(() => {
        setCelebration((curr) => (curr && curr.id === id ? null : curr));
      }, 3400);
    },
    []
  );

  const fireBrowserNotification = useCallback(
    (title: string, body: string) => {
      if (
        typeof window !== "undefined" &&
        "Notification" in window &&
        Notification.permission === "granted" &&
        state.studentProfile.browserNotificationsEnabled
      ) {
        try {
          new Notification(title, { body });
        } catch {
          // Ignore browser environments that disallow Notification constructor
        }
      }
    },
    [state.studentProfile.browserNotificationsEnabled]
  );

  const handleRequestBrowserPermission = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setBrowserPermission("unsupported");
      showToast(
        "info",
        "Browser alerts unavailable",
        "In-app notifications remain active in the bell menu."
      );
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      setBrowserPermission(permission);
      const granted = permission === "granted";
      setState((prev) => ({
        ...prev,
        studentProfile: {
          ...prev.studentProfile,
          browserNotificationsEnabled: granted,
        },
      }));
      if (granted) {
        showToast(
          "success",
          "Browser notifications enabled",
          "You will receive desktop alerts for upcoming reminders."
        );
        try {
          new Notification("AdaptPlan Alerts Enabled", {
            body: "Smart study session and exam countdown notifications are active.",
          });
        } catch {
          // Ignore
        }
      } else {
        showToast(
          "info",
          "Browser notifications not granted",
          "You can still manage all alerts in the in-app notification panel."
        );
      }
    } catch {
      showToast(
        "error",
        "Could not request permission",
        "Please check browser notification settings."
      );
    }
  };

  const handleSendTestNotification = () => {
    fireBrowserNotification(
      "AdaptPlan Study Reminder",
      "Time to review your highest-priority exam topic!"
    );
    showToast("success", "Test alert sent", "Notification dispatched.");
  };

  const analysis = useMemo(() => analyzeWorkload(state), [state]);

  const totalTopicsCount = useMemo(
    () => state.subjects.reduce((acc, s) => acc + s.topics.length, 0),
    [state.subjects]
  );
  const completedTopicsCount = useMemo(
    () =>
      state.subjects.reduce(
        (acc, s) =>
          acc + s.topics.filter((t) => t.status === "Completed").length,
        0
      ),
    [state.subjects]
  );
  const pendingTopicsCount = totalTopicsCount - completedTopicsCount;

  const unreadRemindersCount = useMemo(
    () =>
      state.reminders.filter((r) => r.status === "Pending" && !r.read).length,
    [state.reminders]
  );

  const handleSwitchPreset = (preset: "balanced" | "overloaded") => {
    setApiError(null);
    setFilter("All");
    setActiveTimer(null);
    setState((prev) => ({
      ...createPresetByKey(preset),
      studentProfile: prev.studentProfile,
      rescheduledNotice: null,
    }));
    showToast(
      "info",
      preset === "balanced"
        ? "Loaded Balanced Schedule"
        : "Loaded Overloaded Schedule"
    );
  };

  const handleUpdateAvailability = (next: Availability) => {
    setState((prev) => ({
      ...prev,
      activePreset: "custom",
      availability: next,
    }));
  };

  const handleExpandDailyHours = (delta: number) => {
    setState((prev) => ({
      ...prev,
      activePreset: "custom",
      availability: {
        weekdayHours: Math.min(14, prev.availability.weekdayHours + delta),
        weekendHours: Math.min(14, prev.availability.weekendHours + delta),
      },
    }));
    showToast("success", `Daily study budget increased by +${delta}h`);
  };

  const handleAddSubject = (name: string, examDate: string) => {
    const nextColor =
      SUBJECT_COLOR_CYCLE[state.subjects.length % SUBJECT_COLOR_CYCLE.length];
    const newSubject: Subject = {
      id: `sub-${Date.now()}`,
      name,
      examDate,
      color: nextColor,
      topics: [],
    };
    setState((prev) => ({
      ...prev,
      activePreset: "custom",
      subjects: [...prev.subjects, newSubject],
    }));
    showToast("success", "Subject added", name);
  };

  const handleImportSyllabusSubject = (
    subjectName: string,
    examDate: string,
    extractedTopics: Array<{
      name: string;
      difficulty: Difficulty;
      estimatedHours: number;
    }>
  ) => {
    const nextColor =
      SUBJECT_COLOR_CYCLE[state.subjects.length % SUBJECT_COLOR_CYCLE.length];
    const ts = Date.now();
    const newSubject: Subject = {
      id: `sub-${ts}`,
      name: subjectName,
      examDate,
      color: nextColor,
      topics: extractedTopics.map((t, idx) => ({
        id: `top-${ts}-${idx}`,
        name: t.name,
        difficulty: t.difficulty,
        estimatedHours: t.estimatedHours,
        priority: t.difficulty === "Hard" ? "High" : "Normal",
        status: "Pending",
        quizStatus: "Not Started",
      })),
    };

    setState((prev) => ({
      ...prev,
      activePreset: "custom",
      subjects: [...prev.subjects, newSubject],
    }));
    showToast(
      "success",
      `Imported ${subjectName}`,
      `${extractedTopics.length} topics added.`
    );
  };

  const handleUpdateSubject = (
    subjectId: string,
    name: string,
    examDate: string
  ) => {
    setState((prev) => ({
      ...prev,
      activePreset: "custom",
      subjects: prev.subjects.map((s) =>
        s.id === subjectId ? { ...s, name, examDate } : s
      ),
    }));
    showToast("success", "Subject updated", name);
  };

  const handleDeleteSubject = (subjectId: string) => {
    setActiveTimer((curr) =>
      curr && curr.session.subjectId === subjectId ? null : curr
    );
    setState((prev) => ({
      ...prev,
      activePreset: "custom",
      subjects: prev.subjects.filter((s) => s.id !== subjectId),
      sessions: prev.sessions.filter((sess) => sess.subjectId !== subjectId),
    }));
    showToast("info", "Subject removed");
  };

  const handleAddTopic = (
    subjectId: string,
    name: string,
    difficulty: Difficulty,
    estimatedHours: number
  ) => {
    const newTopic: Topic = {
      id: `top-${Date.now()}`,
      name,
      difficulty,
      estimatedHours,
      priority: difficulty === "Hard" ? "High" : "Normal",
      status: "Pending",
      quizStatus: "Not Started",
    };
    setState((prev) => ({
      ...prev,
      activePreset: "custom",
      subjects: prev.subjects.map((s) =>
        s.id === subjectId ? { ...s, topics: [...s.topics, newTopic] } : s
      ),
    }));
    showToast("success", "Topic added", name);
  };

  const handleUpdateTopic = (subjectId: string, updatedTopic: Topic) => {
    setState((prev) => ({
      ...prev,
      activePreset: "custom",
      subjects: prev.subjects.map((s) =>
        s.id === subjectId
          ? {
              ...s,
              topics: s.topics.map((t) =>
                t.id === updatedTopic.id ? updatedTopic : t
              ),
            }
          : s
      ),
    }));
    showToast("success", "Topic updated", updatedTopic.name);
  };

  const handleDeleteTopic = (subjectId: string, topicId: string) => {
    setActiveTimer((curr) =>
      curr && curr.session.topicId === topicId ? null : curr
    );
    setState((prev) => ({
      ...prev,
      activePreset: "custom",
      subjects: prev.subjects.map((s) =>
        s.id === subjectId
          ? { ...s, topics: s.topics.filter((t) => t.id !== topicId) }
          : s
      ),
      sessions: prev.sessions.filter((sess) => sess.topicId !== topicId),
    }));
    showToast("info", "Topic removed");
  };

  const handleUpdateSessionStatus = useCallback(
    (
      sessionId: string,
      subjectId: string,
      topicId: string,
      nextStatus: TopicStatus,
      bonusXp = 0,
      celebrationTitle?: string
    ) => {
      const targetSess = state.sessions.find((s) => s.id === sessionId);
      if (targetSess && targetSess.status === nextStatus && bonusXp === 0) {
        return;
      }

      const wasCompleted = targetSess?.status === "Completed";
      const topicObj = state.subjects
        .find((s) => s.id === subjectId)
        ?.topics.find((t) => t.id === topicId);

      const awardedXp =
        bonusXp > 0
          ? bonusXp
          : !wasCompleted && nextStatus === "Completed"
          ? 50
          : 0;

      setState((prev) => {
        const updatedSessions = prev.sessions.map((s) =>
          s.id === sessionId ? { ...s, status: nextStatus } : s
        );

        const topicSessions = updatedSessions.filter(
          (s) => s.topicId === topicId && s.subjectId === subjectId
        );
        let derivedTopicStatus: TopicStatus = nextStatus;
        if (topicSessions.length > 0) {
          if (topicSessions.every((s) => s.status === "Completed")) {
            derivedTopicStatus = "Completed";
          } else if (
            topicSessions.some((s) => s.status === "Needs Extra Practice")
          ) {
            derivedTopicStatus = "Needs Extra Practice";
          } else {
            derivedTopicStatus = "Pending";
          }
        }

        const nextGamification =
          awardedXp > 0
            ? applyStudyProgress(prev.gamification, awardedXp, getTodayISO())
            : prev.gamification;

        return {
          ...prev,
          gamification: nextGamification,
          subjects: prev.subjects.map((sub) =>
            sub.id === subjectId
              ? {
                  ...sub,
                  topics: sub.topics.map((t) =>
                    t.id === topicId ? { ...t, status: derivedTopicStatus } : t
                  ),
                }
              : sub
          ),
          sessions: updatedSessions,
        };
      });

      if (awardedXp > 0) {
        triggerCelebration(
          awardedXp,
          celebrationTitle || "Study Block Completed!",
          topicObj?.name ?? "Great study momentum."
        );
      }
    },
    [state.sessions, state.subjects, triggerCelebration]
  );

  const handleToggleTopicStatus = useCallback(
    (subjectId: string, topicId: string) => {
      const subjectObj = state.subjects.find((s) => s.id === subjectId);
      const topicObj = subjectObj?.topics.find((t) => t.id === topicId);
      if (!topicObj) return;

      const isCurrentlyCompleted = topicObj.status === "Completed";
      const nextStatus: TopicStatus = isCurrentlyCompleted
        ? "Pending"
        : "Completed";
      const awardedXp = isCurrentlyCompleted ? 0 : 50;

      setState((prev) => {
        const nextGamification =
          awardedXp > 0
            ? applyStudyProgress(prev.gamification, awardedXp, getTodayISO())
            : prev.gamification;

        return {
          ...prev,
          gamification: nextGamification,
          subjects: prev.subjects.map((sub) =>
            sub.id === subjectId
              ? {
                  ...sub,
                  topics: sub.topics.map((t) =>
                    t.id === topicId ? { ...t, status: nextStatus } : t
                  ),
                }
              : sub
          ),
          sessions: prev.sessions.map((s) => {
            if (s.subjectId !== subjectId || s.topicId !== topicId) return s;
            if (nextStatus === "Completed") {
              return s.status === "Missed"
                ? s
                : { ...s, status: "Completed" as const };
            }
            return s.status === "Completed"
              ? { ...s, status: "Pending" as const }
              : s;
          }),
        };
      });

      if (awardedXp > 0) {
        triggerCelebration(awardedXp, "Topic Completed!", topicObj.name);
      }
    },
    [state.subjects, triggerCelebration]
  );

  const handleCompleteFocusTimer = useCallback(
    (sessionId: string, subjectId: string, topicId: string) => {
      handleUpdateSessionStatus(
        sessionId,
        subjectId,
        topicId,
        "Completed",
        75,
        "Pomodoro Focus Session Finished!"
      );
      setActiveTimer(null);
    },
    [handleUpdateSessionStatus]
  );

  const handleGenerateSchedule = async () => {
    setIsGenerating(true);
    setApiError(null);

    const startISO = analysis.effectiveStartDate || getTodayISO();
    const daySlots = buildDaySlots(
      startISO,
      state.subjects,
      state.availability
    );
    const completedHoursByTopic = getCompletedHoursByTopic(state.sessions);
    const completedToKeep = state.sessions.filter(
      (s) => s.status === "Completed"
    );

    try {
      const subjectsPayload = state.subjects.map((s) => ({
        ...s,
        topics: s.topics.map((t) => ({
          ...t,
          remainingHours: getTopicRemainingHours(t, completedHoursByTopic),
        })),
      }));

      const response = await fetch("/api/schedule/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          subjects: subjectsPayload,
          availability: state.availability,
          startDate: startISO,
          daySlots,
        }),
      });

      const data = (await response.json()) as {
        sessions?: Array<{
          date: string;
          subjectId: string;
          topicId: string;
          hours: number;
          sessionType: "Deep Study" | "Spaced Review" | "Extra Practice";
          focusNote: string;
        }>;
        strategySummary?: string;
        error?: string;
      };

      const hasSchedulableWork =
        subjectsPayload.some((s) =>
          s.topics.some(
            (t) => t.status !== "Completed" && t.remainingHours >= 0.5
          )
        ) && daySlots.some((d) => d.maxHours >= 0.5);

      if (
        !response.ok ||
        !data.sessions ||
        (data.sessions.length === 0 && hasSchedulableWork)
      ) {
        throw new Error(data.error || "API unavailable");
      }

      const generated: StudySession[] = data.sessions.map((item, idx) => ({
        id: `gen-${Date.now()}-${idx}`,
        date: item.date,
        subjectId: item.subjectId,
        topicId: item.topicId,
        hours: item.hours,
        sessionType: item.sessionType,
        focusNote: item.focusNote,
        status: "Pending",
      }));

      setState((prev) => ({
        ...prev,
        rescheduledNotice: null,
        sessions: [...completedToKeep, ...generated],
        strategySummary:
          data.strategySummary ||
          "Generated adaptive schedule prioritized by exam dates and topic difficulty.",
      }));
      showToast(
        "success",
        "Schedule generated",
        `${generated.length} study sessions planned.`
      );
    } catch {
      const fallback = generateRuleBasedSchedule(
        state.subjects,
        state.availability,
        daySlots,
        completedHoursByTopic
      );
      const generated: StudySession[] = fallback.sessions.map((item, idx) => ({
        id: `fb-gen-${Date.now()}-${idx}`,
        date: item.date,
        subjectId: item.subjectId,
        topicId: item.topicId,
        hours: item.hours,
        sessionType: item.sessionType,
        focusNote: item.focusNote,
        status: "Pending",
      }));

      setState((prev) => ({
        ...prev,
        rescheduledNotice: null,
        sessions: [...completedToKeep, ...generated],
        strategySummary: fallback.strategySummary,
      }));
      triggerFallbackNotice();
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSimulateMissedDay = (requestedDate?: string) => {
    setApiError(null);
    setState((prev) => {
      const effectiveStart = addDaysISO(prev.startDate, prev.simulatedDayOffset);
      const activeSessions = prev.sessions
        .filter((s) => s.status !== "Completed" && s.status !== "Missed")
        .sort((a, b) => a.date.localeCompare(b.date));

      if (activeSessions.length === 0) return prev;

      const targetDate =
        requestedDate && activeSessions.some((s) => s.date === requestedDate)
          ? requestedDate
          : activeSessions[0].date;

      const missedOnTarget = prev.sessions.filter(
        (s) =>
          s.date === targetDate &&
          s.status !== "Completed" &&
          s.status !== "Missed"
      );
      if (missedOnTarget.length === 0) return prev;

      const preservedCompleted = prev.sessions.filter(
        (s) => s.status === "Completed"
      );
      const preservedMissed = prev.sessions.filter(
        (s) => s.status === "Missed" && s.date !== targetDate
      );
      const newlyMissed = missedOnTarget.map((s) => ({
        ...s,
        status: "Missed" as const,
      }));
      const preservedEarlierActive = prev.sessions.filter(
        (s) =>
          s.date < targetDate &&
          s.status !== "Completed" &&
          s.status !== "Missed"
      );

      const accountedHoursByTopic = getCompletedHoursByTopic(preservedCompleted);
      for (const s of preservedEarlierActive) {
        accountedHoursByTopic[s.topicId] =
          (accountedHoursByTopic[s.topicId] ?? 0) + s.hours;
      }

      const nextWindowStart = addDaysISO(targetDate, 1);
      const remainingDaySlots = buildDaySlots(
        nextWindowStart,
        prev.subjects,
        prev.availability
      );

      const fallback = generateRuleBasedSchedule(
        prev.subjects,
        prev.availability,
        remainingDaySlots,
        accountedHoursByTopic
      );

      const ts = Date.now();
      const redistributed: StudySession[] = fallback.sessions.map((item, idx) => ({
        id: `missed-re-${ts}-${idx}`,
        date: item.date,
        subjectId: item.subjectId,
        topicId: item.topicId,
        hours: item.hours,
        sessionType: item.sessionType,
        focusNote: item.focusNote,
        status: "Pending",
      }));

      const subjectMap = new Map(prev.subjects.map((s) => [s.id, s]));
      const topicMap = new Map<string, Topic>();
      prev.subjects.forEach((s) =>
        s.topics.forEach((t) => topicMap.set(t.id, t))
      );

      const missedByTopic = new Map<
        string,
        { topicName: string; subjectName: string; hours: number }
      >();
      for (const s of missedOnTarget) {
        const existing = missedByTopic.get(s.topicId);
        const subj = subjectMap.get(s.subjectId);
        const top = topicMap.get(s.topicId);
        if (existing) {
          existing.hours = Math.round((existing.hours + s.hours) * 2) / 2;
        } else {
          missedByTopic.set(s.topicId, {
            topicName: top?.name ?? "Topic",
            subjectName: subj?.name ?? "Subject",
            hours: s.hours,
          });
        }
      }

      const rescheduledTopics = Array.from(missedByTopic.entries()).map(
        ([topicId, info]) => {
          const newDates = Array.from(
            new Set(
              redistributed
                .filter((s) => s.topicId === topicId)
                .map((s) => s.date)
            )
          ).sort();
          return {
            topicName: info.topicName,
            subjectName: info.subjectName,
            hours: info.hours,
            newDates,
          };
        }
      );

      const hasEarlierUnfinished = preservedEarlierActive.length > 0;
      const candidateOffset = Math.max(
        prev.simulatedDayOffset + 1,
        diffDaysISO(prev.startDate, targetDate) + 1
      );

      return {
        ...prev,
        simulatedDayOffset:
          !hasEarlierUnfinished && effectiveStart <= targetDate
            ? candidateOffset
            : prev.simulatedDayOffset,
        sessions: [
          ...preservedCompleted,
          ...preservedMissed,
          ...newlyMissed,
          ...preservedEarlierActive,
          ...redistributed,
        ],
        strategySummary:
          fallback.unscheduledTopics.length > 0
            ? `Simulated missing ${targetDate}; redistributed available topics across remaining days, though ${fallback.unscheduledTopics.length} topic(s) exceed remaining capacity.`
            : `Simulated missing ${targetDate}; redistributed unfinished topics across remaining days within daily capacity limits.`,
        rescheduledNotice: {
          missedDate: targetDate,
          rescheduledTopics,
          unscheduledTopics: fallback.unscheduledTopics,
        },
      };
    });
    showToast("info", "Missed day simulated", "Unfinished topics rescheduled.");
  };

  const handleRecalculateSchedule = async () => {
    setIsRecalculating(true);
    setApiError(null);

    const startISO = analysis.effectiveStartDate;
    const remainingDaySlots = buildDaySlots(
      startISO,
      state.subjects,
      state.availability
    );
    const completedSessions = state.sessions.filter(
      (s) => s.status === "Completed"
    );
    const completedHoursByTopic = getCompletedHoursByTopic(completedSessions);

    try {
      const subjectNameMap = new Map(state.subjects.map((s) => [s.id, s.name]));
      const topicNameMap = new Map<string, string>();
      state.subjects.forEach((s) =>
        s.topics.forEach((t) => topicNameMap.set(t.id, t.name))
      );

      const missedHoursSummary = state.sessions
        .filter((s) => s.status === "Missed")
        .map((s) => ({
          subjectName: subjectNameMap.get(s.subjectId) ?? "Subject",
          topicName: topicNameMap.get(s.topicId) ?? "Topic",
          missedHours: s.hours,
        }));

      const response = await fetch("/api/schedule/recalculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          subjects: state.subjects,
          remainingDaySlots,
          missedHoursSummary,
          existingCompletedHoursByTopic: completedHoursByTopic,
        }),
      });

      const data = (await response.json()) as {
        sessions?: Array<{
          date: string;
          subjectId: string;
          topicId: string;
          hours: number;
          sessionType: "Deep Study" | "Spaced Review" | "Extra Practice";
          focusNote: string;
        }>;
        strategySummary?: string;
        error?: string;
      };

      const hasPendingWork =
        state.subjects.some((s) =>
          s.topics.some(
            (t) =>
              t.status !== "Completed" &&
              getTopicRemainingHours(t, completedHoursByTopic) >= 0.5
          )
        ) && remainingDaySlots.some((d) => d.maxHours >= 0.5);

      if (
        !response.ok ||
        !data.sessions ||
        (data.sessions.length === 0 && hasPendingWork)
      ) {
        throw new Error(data.error || "API unavailable");
      }

      const redistributed: StudySession[] = data.sessions.map((item, idx) => ({
        id: `recalc-${Date.now()}-${idx}`,
        date: item.date,
        subjectId: item.subjectId,
        topicId: item.topicId,
        hours: item.hours,
        sessionType: item.sessionType,
        focusNote: item.focusNote,
        status: "Pending",
      }));

      setState((prev) => ({
        ...prev,
        rescheduledNotice: null,
        sessions: [...completedSessions, ...redistributed],
        strategySummary:
          data.strategySummary ||
          "Redistributed incomplete and missed sessions across remaining days.",
      }));
      showToast("success", "Schedule recalculated");
    } catch {
      const fallback = generateRuleBasedSchedule(
        state.subjects,
        state.availability,
        remainingDaySlots,
        completedHoursByTopic
      );
      const redistributed: StudySession[] = fallback.sessions.map(
        (item, idx) => ({
          id: `fb-recalc-${Date.now()}-${idx}`,
          date: item.date,
          subjectId: item.subjectId,
          topicId: item.topicId,
          hours: item.hours,
          sessionType: item.sessionType,
          focusNote: item.focusNote,
          status: "Pending",
        })
      );

      setState((prev) => ({
        ...prev,
        rescheduledNotice: null,
        sessions: [...completedSessions, ...redistributed],
        strategySummary: fallback.strategySummary,
      }));
      triggerFallbackNotice();
    } finally {
      setIsRecalculating(false);
    }
  };

  const handleQuizStarted = useCallback(
    (subjectId: string, topicId: string) => {
      setState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((sub) =>
          sub.id !== subjectId
            ? sub
            : {
                ...sub,
                topics: sub.topics.map((top) =>
                  top.id === topicId && top.quizStatus !== "Completed"
                    ? { ...top, quizStatus: "In Progress" as const }
                    : top
                ),
              }
        ),
      }));
    },
    []
  );

  const handleQuizCompleted = (
    subjectId: string,
    topicId: string,
    score: number,
    totalQuestions: number
  ): { insertedDate: string | null } => {
    const needsRemediation = score < 2;
    const perfectScore = score === totalQuestions;
    const targetSub = state.subjects.find((s) => s.id === subjectId);
    const targetTop = targetSub?.topics.find((t) => t.id === topicId);

    let insertedDateResult: string | null = null;
    let extraBlock: StudySession | null = null;

    if (needsRemediation && targetTop) {
      const insertion = insertExtraPracticeBlock(
        state,
        subjectId,
        topicId,
        targetTop.name
      );
      insertedDateResult = insertion.insertedDate;
      if (insertion.sessions.length > state.sessions.length) {
        extraBlock = insertion.sessions[insertion.sessions.length - 1];
      }
    }

    const xpGain = needsRemediation ? 30 : 100;
    const percentage = Math.round((score / Math.max(1, totalQuestions)) * 100);

    const attemptRecord: QuizAttempt = {
      id: `quiz-${topicId}-${Date.now()}`,
      subjectId,
      subjectName: targetSub?.name ?? "Subject",
      topicId,
      topicName: targetTop?.name ?? "Topic",
      score,
      totalQuestions,
      correctCount: score,
      incorrectCount: Math.max(0, totalQuestions - score),
      percentage,
      attemptedAt: new Date().toISOString(),
    };

    setState((prev) => {
      let nextSessions = extraBlock
        ? [...prev.sessions, extraBlock]
        : prev.sessions;

      if (perfectScore) {
        nextSessions = nextSessions.map((s) =>
          s.subjectId === subjectId &&
          s.topicId === topicId &&
          s.status !== "Missed"
            ? { ...s, status: "Completed" as const }
            : s
        );
      }

      const nextSubjects = prev.subjects.map((sub) => {
        if (sub.id !== subjectId) return sub;
        return {
          ...sub,
          topics: sub.topics.map((top) => {
            if (top.id !== topicId) return top;
            if (needsRemediation) {
              return {
                ...top,
                priority: "High" as const,
                status: "Needs Extra Practice" as const,
                estimatedHours: Math.round((top.estimatedHours + 1.0) * 2) / 2,
                quizStatus: "Completed" as const,
                lastQuizScore: score,
                lastQuizTotal: totalQuestions,
              };
            }
            return {
              ...top,
              status: perfectScore
                ? ("Completed" as const)
                : top.status === "Needs Extra Practice"
                ? ("Pending" as const)
                : top.status,
              quizStatus: "Completed" as const,
              lastQuizScore: score,
              lastQuizTotal: totalQuestions,
            };
          }),
        };
      });

      return {
        ...prev,
        gamification: applyStudyProgress(
          prev.gamification,
          xpGain,
          getTodayISO()
        ),
        subjects: nextSubjects,
        sessions: nextSessions,
        quizHistory: [attemptRecord, ...(prev.quizHistory ?? [])],
      };
    });

    if (!needsRemediation && targetTop) {
      triggerCelebration(
        xpGain,
        `Quiz Passed (${score}/${totalQuestions})!`,
        perfectScore
          ? `Full mastery achieved on ${targetTop.name}`
          : `Mastery verified on ${targetTop.name}`
      );
    }

    return { insertedDate: insertedDateResult };
  };

  // Reminder Handlers
  const handleAddCustomReminder = (input: {
    title: string;
    message: string;
    dueDate: string;
    dueTime: string;
    subjectId?: string;
  }): boolean => {
    const dedupeKey = `custom:${input.title.toLowerCase()}|${input.dueDate}|${input.dueTime}`;
    const alreadyExists = state.reminders.some(
      (r) => r.dedupeKey === dedupeKey && r.status === "Pending"
    );
    if (alreadyExists) {
      showToast(
        "error",
        "Duplicate reminder prevented",
        "An active reminder with the same title, date, and time already exists."
      );
      return false;
    }

    const newReminder: StudyReminder = {
      id: `rem-custom-${Date.now()}`,
      dedupeKey,
      title: input.title,
      message: input.message,
      type: "custom",
      dueDate: input.dueDate,
      dueTime: input.dueTime,
      subjectId: input.subjectId,
      status: "Pending",
      read: false,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      reminders: [newReminder, ...prev.reminders],
    }));

    showToast("success", "Reminder created", `${input.title} on ${input.dueDate}`);
    if (input.dueDate === getTodayISO()) {
      fireBrowserNotification(`AdaptPlan Reminder: ${input.title}`, input.message);
    }
    return true;
  };

  const handleCompleteReminder = (id: string) => {
    setState((prev) => ({
      ...prev,
      gamification: applyStudyProgress(prev.gamification, 15, getTodayISO()),
      reminders: prev.reminders.map((r) =>
        r.id === id ? { ...r, status: "Completed" as const, read: true } : r
      ),
    }));
    showToast("success", "Reminder completed (+15 XP)");
  };

  const handleDismissReminder = (id: string) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) =>
        r.id === id ? { ...r, status: "Dismissed" as const, read: true } : r
      ),
    }));
    showToast("info", "Reminder dismissed");
  };

  const handleReopenReminder = (id: string) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) =>
        r.id === id ? { ...r, status: "Pending" as const, read: false } : r
      ),
    }));
  };

  const handleDeleteReminder = (id: string) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.filter((r) => r.id !== id),
    }));
    showToast("info", "Reminder deleted");
  };

  const handleMarkReminderRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) =>
        r.id === id ? { ...r, read: true } : r
      ),
    }));
  };

  const handleMarkAllRemindersRead = () => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) =>
        r.status === "Pending" ? { ...r, read: true } : r
      ),
    }));
    showToast("info", "All notifications marked as read");
  };

  const handleSaveProfile = (nextProfile: StudentProfile) => {
    setState((prev) => ({
      ...prev,
      studentProfile: nextProfile,
    }));
    showToast("success", "Profile settings saved");
  };

  const presetButtonClass = (key: PresetKey) =>
    `px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
      state.activePreset === key
        ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs"
        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
    }`;

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-200">
      <Header
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        isDark={isDark}
        onToggleDark={() => setIsDark((d) => !d)}
        isGenerating={isGenerating}
        isRecalculating={isRecalculating}
        hasSubjects={state.subjects.length > 0}
        onGenerateSchedule={handleGenerateSchedule}
        reminders={state.reminders}
        unreadCount={unreadRemindersCount}
        onCompleteReminder={handleCompleteReminder}
        onDismissReminder={handleDismissReminder}
        onMarkAllRemindersRead={handleMarkAllRemindersRead}
        studentProfile={state.studentProfile}
      />

      {/* Main Content Area padded for fixed header */}
      <div className="flex-1 pt-16 flex flex-col min-h-0">
        {activeSection === "dashboard" && (
          <div className="flex-1 flex flex-col lg:flex-row min-h-0">
            <Sidebar
              availability={state.availability}
              subjects={state.subjects}
              effectiveStartDate={analysis.effectiveStartDate}
              onUpdateAvailability={handleUpdateAvailability}
              onAddSubject={handleAddSubject}
              onUpdateSubject={handleUpdateSubject}
              onDeleteSubject={handleDeleteSubject}
              onAddTopic={handleAddTopic}
              onUpdateTopic={handleUpdateTopic}
              onDeleteTopic={handleDeleteTopic}
              onToggleTopicStatus={handleToggleTopicStatus}
              onOpenQuiz={(subject, topic) => setQuizTarget({ subject, topic })}
              onOpenSyllabusImport={() => setShowSyllabusModal(true)}
            />

            <main className="flex-1 min-w-0 p-5 sm:p-6 lg:p-8 space-y-6 overflow-y-auto">
              {/* Demo Preset Switcher Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                  aria-label="Demo schedule presets"
                  className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-800 rounded-lg"
                >
                  <button
                    type="button"
                    onClick={() => handleSwitchPreset("balanced")}
                    className={presetButtonClass("balanced")}
                  >
                    Balanced Schedule
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchPreset("overloaded")}
                    className={presetButtonClass("overloaded")}
                  >
                    Overloaded Schedule
                  </button>
                </div>

                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Welcome back, <strong className="text-slate-700 dark:text-slate-200">{state.studentProfile.name}</strong>
                </span>
              </div>

              <WorkloadBanner
                analysis={analysis}
                apiError={apiError}
                rescheduledNotice={state.rescheduledNotice ?? null}
                onDismissError={() => setApiError(null)}
                onDismissRescheduleNotice={() =>
                  setState((prev) => ({ ...prev, rescheduledNotice: null }))
                }
                onExpandDailyHours={handleExpandDailyHours}
                onRecalculate={handleRecalculateSchedule}
                isBusy={isGenerating || isRecalculating}
              />

              <MomentumStrip
                gamification={state.gamification}
                readinessPercent={analysis.overallReadinessPercent}
                completedTopicsCount={completedTopicsCount}
                pendingTopicsCount={pendingTopicsCount}
                totalTopicsCount={totalTopicsCount}
              />

              <ReadinessOverview subjectStatuses={analysis.subjectStatuses} />

              <ScheduleTimeline
                sessions={state.sessions}
                subjects={state.subjects}
                availability={state.availability}
                effectiveStartDate={analysis.effectiveStartDate}
                strategySummary={state.strategySummary}
                filter={filter}
                activeTimerSessionId={activeTimer?.session.id ?? null}
                onChangeFilter={setFilter}
                onUpdateSessionStatus={(sid, subId, topId, st) =>
                  handleUpdateSessionStatus(sid, subId, topId, st)
                }
                onOpenQuiz={(subject, topic) => setQuizTarget({ subject, topic })}
                onStartFocusTimer={(session, subject, topic, subjectIndex) =>
                  setActiveTimer({ session, subject, topic, subjectIndex })
                }
                onRecalculateSchedule={handleRecalculateSchedule}
                onSimulateMissedDay={handleSimulateMissedDay}
                isGenerating={isGenerating}
                isRecalculating={isRecalculating}
              />
            </main>
          </div>
        )}

        {activeSection === "subjects" && (
          <SubjectsView
            subjects={state.subjects}
            subjectStatuses={analysis.subjectStatuses}
            effectiveStartDate={analysis.effectiveStartDate}
            onAddSubject={handleAddSubject}
            onUpdateSubject={handleUpdateSubject}
            onDeleteSubject={handleDeleteSubject}
            onAddTopic={handleAddTopic}
            onUpdateTopic={handleUpdateTopic}
            onDeleteTopic={handleDeleteTopic}
            onToggleTopicStatus={handleToggleTopicStatus}
            onOpenQuiz={(subject, topic) => setQuizTarget({ subject, topic })}
            onOpenSyllabusImport={() => setShowSyllabusModal(true)}
          />
        )}

        {activeSection === "schedule" && (
          <div className="max-w-7xl w-full mx-auto p-5 sm:p-6 lg:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">
                  Study Schedule
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Day-by-day revision timeline with Pomodoro focus blocks, missed-day simulation, and adaptive recalculation.
                </p>
              </div>
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-800 rounded-lg self-start">
                <button
                  type="button"
                  onClick={() => handleSwitchPreset("balanced")}
                  className={presetButtonClass("balanced")}
                >
                  Balanced Schedule
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchPreset("overloaded")}
                  className={presetButtonClass("overloaded")}
                >
                  Overloaded Schedule
                </button>
              </div>
            </div>

            <WorkloadBanner
              analysis={analysis}
              apiError={apiError}
              rescheduledNotice={state.rescheduledNotice ?? null}
              onDismissError={() => setApiError(null)}
              onDismissRescheduleNotice={() =>
                setState((prev) => ({ ...prev, rescheduledNotice: null }))
              }
              onExpandDailyHours={handleExpandDailyHours}
              onRecalculate={handleRecalculateSchedule}
              isBusy={isGenerating || isRecalculating}
            />

            <ScheduleTimeline
              sessions={state.sessions}
              subjects={state.subjects}
              availability={state.availability}
              effectiveStartDate={analysis.effectiveStartDate}
              strategySummary={state.strategySummary}
              filter={filter}
              activeTimerSessionId={activeTimer?.session.id ?? null}
              onChangeFilter={setFilter}
              onUpdateSessionStatus={(sid, subId, topId, st) =>
                handleUpdateSessionStatus(sid, subId, topId, st)
              }
              onOpenQuiz={(subject, topic) => setQuizTarget({ subject, topic })}
              onStartFocusTimer={(session, subject, topic, subjectIndex) =>
                setActiveTimer({ session, subject, topic, subjectIndex })
              }
              onRecalculateSchedule={handleRecalculateSchedule}
              onSimulateMissedDay={handleSimulateMissedDay}
              isGenerating={isGenerating}
              isRecalculating={isRecalculating}
            />
          </div>
        )}

        {activeSection === "quizzes" && (
          <QuizDashboardView
            subjects={state.subjects}
            quizHistory={state.quizHistory ?? []}
            onOpenQuiz={(subject, topic) => setQuizTarget({ subject, topic })}
          />
        )}

        {activeSection === "reminders" && (
          <RemindersView
            reminders={state.reminders}
            subjects={state.subjects}
            effectiveStartDate={analysis.effectiveStartDate}
            browserPermission={browserPermission}
            browserNotificationsEnabled={
              state.studentProfile.browserNotificationsEnabled
            }
            onRequestBrowserPermission={handleRequestBrowserPermission}
            onSendTestNotification={handleSendTestNotification}
            onAddCustomReminder={handleAddCustomReminder}
            onCompleteReminder={handleCompleteReminder}
            onDismissReminder={handleDismissReminder}
            onReopenReminder={handleReopenReminder}
            onDeleteReminder={handleDeleteReminder}
            onMarkRead={handleMarkReminderRead}
            onMarkAllRead={handleMarkAllRemindersRead}
          />
        )}

        {activeSection === "analytics" && (
          <AnalyticsView state={state} analysis={analysis} />
        )}

        {activeSection === "settings" && (
          <SettingsView
            profile={state.studentProfile}
            availability={state.availability}
            isDark={isDark}
            browserPermission={browserPermission}
            onSaveProfile={handleSaveProfile}
            onUpdateAvailability={handleUpdateAvailability}
            onToggleDark={() => setIsDark((d) => !d)}
            onRequestBrowserPermission={handleRequestBrowserPermission}
            onResetPreset={handleSwitchPreset}
          />
        )}

        <div className="mt-auto">
          <Footer
            onSelectSection={setActiveSection}
            onOpenHelp={() => setShowHelpModal(true)}
            onOpenSyllabusImport={() => setShowSyllabusModal(true)}
          />
        </div>
      </div>

      {quizTarget && (
        <ReadinessQuizModal
          subject={quizTarget.subject}
          topic={quizTarget.topic}
          onClose={() => setQuizTarget(null)}
          onFallbackNotice={triggerFallbackNotice}
          onQuizStarted={handleQuizStarted}
          onQuizCompleted={handleQuizCompleted}
        />
      )}

      {showSyllabusModal && (
        <SyllabusImportModal
          effectiveStartDate={analysis.effectiveStartDate}
          onClose={() => setShowSyllabusModal(false)}
          onFallbackNotice={triggerFallbackNotice}
          onImportSubject={handleImportSyllabusSubject}
        />
      )}

      {showHelpModal && (
        <HelpModal onClose={() => setShowHelpModal(false)} />
      )}

      {activeTimer && (
        <FocusTimerWidget
          session={activeTimer.session}
          subject={activeTimer.subject}
          topic={activeTimer.topic}
          subjectIndex={activeTimer.subjectIndex}
          onCompleteSession={handleCompleteFocusTimer}
          onClose={() => setActiveTimer(null)}
        />
      )}

      <CelebrationToast
        event={celebration}
        onDismiss={() => setCelebration(null)}
      />

      <FallbackToast
        message={fallbackNotice}
        onDismiss={() => setFallbackNotice(null)}
      />

      <StatusToast
        toast={statusToast}
        onDismiss={() => setStatusToast(null)}
      />
    </div>
  );
}
