import type { AdaptPlanState, PresetKey, StudentProfile } from "../types";
import { addDaysISO, getTodayISO, isWeekendISO } from "../utils/dates";
import { syncSmartReminders } from "../utils/planning";

export const DEFAULT_STUDENT_PROFILE: StudentProfile = {
  name: "Alex Rivera",
  email: "alex.rivera@university.edu",
  academicTerm: "Spring Finals 2026",
  targetScorePercent: 85,
  browserNotificationsEnabled: false,
  reminderLeadMinutes: 30,
};

export function createBalancedPreset(baseDate = getTodayISO()): AdaptPlanState {
  const dsExam = addDaysISO(baseDate, 4);
  const osExam = addDaysISO(baseDate, 8);
  const dmExam = addDaysISO(baseDate, 11);

  const base: AdaptPlanState = {
    activePreset: "balanced",
    startDate: baseDate,
    simulatedDayOffset: 0,
    availability: {
      weekdayHours: 3.5,
      weekendHours: 5.5,
    },
    gamification: {
      xp: 340,
      streakDays: 4,
      lastActiveDate: addDaysISO(baseDate, -1),
    },
    subjects: [
      {
        id: "sub-dsa",
        name: "Data Structures",
        examDate: dsExam,
        color: "indigo",
        topics: [
          {
            id: "top-dsa-trees",
            name: "AVL & Red-Black Balanced Trees",
            difficulty: "Hard",
            estimatedHours: 3.5,
            priority: "High",
            status: "Pending",
          },
          {
            id: "top-dsa-graphs",
            name: "Shortest Paths & Dijkstra",
            difficulty: "Medium",
            estimatedHours: 2.5,
            priority: "Normal",
            status: "Pending",
          },
          {
            id: "top-dsa-heaps",
            name: "Priority Queues & Binary Heaps",
            difficulty: "Easy",
            estimatedHours: 1.5,
            priority: "Normal",
            status: "Completed",
            quizStatus: "Completed",
            lastQuizScore: 3,
            lastQuizTotal: 3,
          },
        ],
      },
      {
        id: "sub-os",
        name: "Operating Systems",
        examDate: osExam,
        color: "emerald",
        topics: [
          {
            id: "top-os-vm",
            name: "Virtual Memory & Page Replacement",
            difficulty: "Hard",
            estimatedHours: 4.0,
            priority: "High",
            status: "Pending",
          },
          {
            id: "top-os-deadlocks",
            name: "Concurrency, Semaphores & Deadlocks",
            difficulty: "Hard",
            estimatedHours: 3.5,
            priority: "Normal",
            status: "Pending",
          },
          {
            id: "top-os-sched",
            name: "CPU Scheduling Algorithms",
            difficulty: "Medium",
            estimatedHours: 2.0,
            priority: "Normal",
            status: "Pending",
          },
        ],
      },
      {
        id: "sub-dm",
        name: "Discrete Mathematics",
        examDate: dmExam,
        color: "amber",
        topics: [
          {
            id: "top-dm-recurrence",
            name: "Recurrence Relations & Generating Functions",
            difficulty: "Hard",
            estimatedHours: 3.5,
            priority: "Normal",
            status: "Pending",
          },
          {
            id: "top-dm-induction",
            name: "Structural Induction & Proofs",
            difficulty: "Medium",
            estimatedHours: 2.5,
            priority: "Normal",
            status: "Pending",
          },
          {
            id: "top-dm-combinatorics",
            name: "Pigeonhole Principle & Counting",
            difficulty: "Easy",
            estimatedHours: 2.0,
            priority: "Normal",
            status: "Pending",
          },
        ],
      },
    ],
    sessions: [
      {
        id: "bal-1",
        date: baseDate,
        subjectId: "sub-dsa",
        topicId: "top-dsa-trees",
        hours: 2.0,
        sessionType: "Deep Study",
        focusNote: "Trace LL/LR/RL rotations and deletion rebalancing invariants",
        status: "Pending",
      },
      {
        id: "bal-2",
        date: baseDate,
        subjectId: "sub-dsa",
        topicId: "top-dsa-graphs",
        hours: 1.5,
        sessionType: "Deep Study",
        focusNote: "Implement Dijkstra with min-heap and trace edge relaxation",
        status: "Pending",
      },
      {
        id: "bal-3",
        date: addDaysISO(baseDate, 1),
        subjectId: "sub-dsa",
        topicId: "top-dsa-trees",
        hours: 1.5,
        sessionType: "Spaced Review",
        focusNote: "Timed past-paper proofs on Red-Black tree height bounds",
        status: "Pending",
      },
      {
        id: "bal-4",
        date: addDaysISO(baseDate, 1),
        subjectId: "sub-os",
        topicId: "top-os-vm",
        hours: 2.0,
        sessionType: "Deep Study",
        focusNote: "Multi-level page tables, TLB hit ratios, and LRU vs Clock",
        status: "Pending",
      },
      {
        id: "bal-5",
        date: addDaysISO(baseDate, 2),
        subjectId: "sub-dsa",
        topicId: "top-dsa-graphs",
        hours: 1.0,
        sessionType: "Spaced Review",
        focusNote: "Negative-edge cases & Bellman-Ford vs Dijkstra comparison",
        status: "Pending",
      },
      {
        id: "bal-6",
        date: addDaysISO(baseDate, 2),
        subjectId: "sub-os",
        topicId: "top-os-deadlocks",
        hours: 2.0,
        sessionType: "Deep Study",
        focusNote: "Banker's algorithm safety checks & dining philosophers",
        status: "Pending",
      },
      {
        id: "bal-7",
        date: addDaysISO(baseDate, 3),
        subjectId: "sub-os",
        topicId: "top-os-vm",
        hours: 2.0,
        sessionType: "Spaced Review",
        focusNote: "Working set model, thrashing prevention & Belady's anomaly",
        status: "Pending",
      },
      {
        id: "bal-8",
        date: addDaysISO(baseDate, 3),
        subjectId: "sub-os",
        topicId: "top-os-sched",
        hours: 1.5,
        sessionType: "Deep Study",
        focusNote: "MLFQ starvation mitigation and turnaround time calculations",
        status: "Pending",
      },
      {
        id: "bal-9",
        date: addDaysISO(baseDate, 4),
        subjectId: "sub-os",
        topicId: "top-os-deadlocks",
        hours: 1.5,
        sessionType: "Spaced Review",
        focusNote: "Semaphore producer-consumer race condition drills",
        status: "Pending",
      },
      {
        id: "bal-10",
        date: addDaysISO(baseDate, 4),
        subjectId: "sub-dm",
        topicId: "top-dm-recurrence",
        hours: 2.0,
        sessionType: "Deep Study",
        focusNote: "Characteristic roots for inhomogeneous linear recurrences",
        status: "Pending",
      },
      {
        id: "bal-11",
        date: addDaysISO(baseDate, 5),
        subjectId: "sub-dm",
        topicId: "top-dm-induction",
        hours: 2.5,
        sessionType: "Deep Study",
        focusNote: "Strong induction on trees and modular arithmetic invariants",
        status: "Pending",
      },
      {
        id: "bal-12",
        date: addDaysISO(baseDate, 6),
        subjectId: "sub-dm",
        topicId: "top-dm-recurrence",
        hours: 1.5,
        sessionType: "Spaced Review",
        focusNote: "Closed-form generating functions practice set",
        status: "Pending",
      },
      {
        id: "bal-13",
        date: addDaysISO(baseDate, 6),
        subjectId: "sub-dm",
        topicId: "top-dm-combinatorics",
        hours: 2.0,
        sessionType: "Deep Study",
        focusNote: "Inclusion-exclusion and generalized pigeonhole problems",
        status: "Pending",
      },
    ],
    strategySummary:
      "Prioritizes Data Structures ahead of its earliest exam while interleaving Operating Systems and Discrete Mathematics with spaced review blocks.",
    rescheduledNotice: null,
    studentProfile: { ...DEFAULT_STUDENT_PROFILE },
    quizHistory: [
      {
        id: "quiz-bal-seed-1",
        subjectId: "sub-dsa",
        subjectName: "Data Structures",
        topicId: "top-dsa-heaps",
        topicName: "Priority Queues & Binary Heaps",
        score: 3,
        totalQuestions: 3,
        correctCount: 3,
        incorrectCount: 0,
        percentage: 100,
        attemptedAt: new Date(Date.now() - 86400000).toISOString(),
      },
    ],
    reminders: [],
  };
  return withSyncedReminders(base);
}

function withSyncedReminders(state: AdaptPlanState): AdaptPlanState {
  return {
    ...state,
    reminders: syncSmartReminders(
      state.subjects,
      state.sessions,
      state.reminders,
      state.startDate
    ),
  };
}

export function createOverloadedPreset(baseDate = getTodayISO()): AdaptPlanState {
  const dsExam = addDaysISO(baseDate, 3);
  const osExam = addDaysISO(baseDate, 5);
  const dmExam = addDaysISO(baseDate, 7);

  const weekdayHours = 2.0;
  const weekendHours = 2.5;
  let availBeforeDs = 0;
  for (let i = 0; i < 3; i++) {
    availBeforeDs += isWeekendISO(addDaysISO(baseDate, i))
      ? weekendHours
      : weekdayHours;
  }
  let availBeforeOs = availBeforeDs;
  for (let i = 3; i < 5; i++) {
    availBeforeOs += isWeekendISO(addDaysISO(baseDate, i))
      ? weekendHours
      : weekdayHours;
  }

  const dsHours = Math.max(4.0, availBeforeDs);
  const osHours = Math.max(6.0, availBeforeOs - dsHours + 6.0);

  const osPart1 = Math.round(osHours * 0.4 * 2) / 2;
  const osPart2 = Math.round(osHours * 0.35 * 2) / 2;
  const osPart3 = Math.max(
    1.5,
    Math.round((osHours - osPart1 - osPart2) * 2) / 2
  );

  const base: AdaptPlanState = {
    activePreset: "overloaded",
    startDate: baseDate,
    simulatedDayOffset: 0,
    availability: {
      weekdayHours,
      weekendHours,
    },
    gamification: {
      xp: 180,
      streakDays: 2,
      lastActiveDate: addDaysISO(baseDate, -1),
    },
    subjects: [
      {
        id: "sub-dsa-ov",
        name: "Data Structures",
        examDate: dsExam,
        color: "indigo",
        topics: [
          {
            id: "top-dsa-ov-trees",
            name: "Dynamic Programming & Memoization",
            difficulty: "Hard",
            estimatedHours: Math.round(dsHours * 0.55 * 2) / 2,
            priority: "High",
            status: "Pending",
          },
          {
            id: "top-dsa-ov-graphs",
            name: "Minimum Spanning Trees & Union-Find",
            difficulty: "Medium",
            estimatedHours: Math.max(
              1.5,
              Math.round(
                (dsHours - Math.round(dsHours * 0.55 * 2) / 2) * 2
              ) / 2
            ),
            priority: "Normal",
            status: "Pending",
          },
        ],
      },
      {
        id: "sub-os-ov",
        name: "Operating Systems",
        examDate: osExam,
        color: "emerald",
        topics: [
          {
            id: "top-os-ov-vm",
            name: "Virtual Memory & Page Fault Handling",
            difficulty: "Hard",
            estimatedHours: osPart1,
            priority: "High",
            status: "Needs Extra Practice",
            quizStatus: "Completed",
            lastQuizScore: 1,
            lastQuizTotal: 3,
          },
          {
            id: "top-os-ov-sync",
            name: "Mutexes, Condition Variables & Deadlocks",
            difficulty: "Hard",
            estimatedHours: osPart2,
            priority: "High",
            status: "Pending",
          },
          {
            id: "top-os-ov-fs",
            name: "File Systems, Inodes & Journaling",
            difficulty: "Medium",
            estimatedHours: osPart3,
            priority: "Normal",
            status: "Pending",
          },
        ],
      },
      {
        id: "sub-dm-ov",
        name: "Discrete Mathematics",
        examDate: dmExam,
        color: "rose",
        topics: [
          {
            id: "top-dm-ov-graphs",
            name: "Planar Graphs & Chromatic Polynomials",
            difficulty: "Hard",
            estimatedHours: 4.0,
            priority: "Normal",
            status: "Pending",
          },
          {
            id: "top-dm-ov-number",
            name: "Modular Exponentiation & Euler Totient",
            difficulty: "Medium",
            estimatedHours: 3.0,
            priority: "Normal",
            status: "Pending",
          },
        ],
      },
    ],
    sessions: [
      {
        id: "ov-1",
        date: baseDate,
        subjectId: "sub-dsa-ov",
        topicId: "top-dsa-ov-trees",
        hours: 2.0,
        sessionType: "Deep Study",
        focusNote: "State transition equations for knapsack & DAG shortest paths",
        status: "Pending",
      },
      {
        id: "ov-2",
        date: addDaysISO(baseDate, 1),
        subjectId: "sub-dsa-ov",
        topicId: "top-dsa-ov-graphs",
        hours: 2.0,
        sessionType: "Deep Study",
        focusNote: "Path compression complexity & Kruskal edge-sorting proof",
        status: "Pending",
      },
      {
        id: "ov-3",
        date: addDaysISO(baseDate, 2),
        subjectId: "sub-dsa-ov",
        topicId: "top-dsa-ov-trees",
        hours: Math.max(1.0, Math.min(2.0, dsHours - 4.0)),
        sessionType: "Spaced Review",
        focusNote: "Timed DP table reconstruction drills",
        status: "Pending",
      },
      {
        id: "ov-4",
        date: addDaysISO(baseDate, 3),
        subjectId: "sub-os-ov",
        topicId: "top-os-ov-vm",
        hours: 2.0,
        sessionType: "Extra Practice",
        focusNote: "Page table walk latency & copy-on-write fork tracing",
        status: "Needs Extra Practice",
      },
      {
        id: "ov-5",
        date: addDaysISO(baseDate, 4),
        subjectId: "sub-os-ov",
        topicId: "top-os-ov-sync",
        hours: 2.0,
        sessionType: "Deep Study",
        focusNote: "Reader-writer starvation solutions & deadlock detection graph",
        status: "Pending",
      },
    ],
    strategySummary:
      "Warning: Daily hour cap is saturated before Operating Systems; only highest-priority blocks fit without expanding daily hours.",
    rescheduledNotice: null,
    studentProfile: { ...DEFAULT_STUDENT_PROFILE },
    quizHistory: [
      {
        id: "quiz-ov-seed-1",
        subjectId: "sub-os-ov",
        subjectName: "Operating Systems",
        topicId: "top-os-ov-vm",
        topicName: "Virtual Memory & Page Fault Handling",
        score: 1,
        totalQuestions: 3,
        correctCount: 1,
        incorrectCount: 2,
        percentage: 33,
        attemptedAt: new Date(Date.now() - 43200000).toISOString(),
      },
    ],
    reminders: [],
  };
  return withSyncedReminders(base);
}

export function createPresetByKey(key: PresetKey): AdaptPlanState {
  if (key === "overloaded") {
    return createOverloadedPreset();
  }
  return createBalancedPreset();
}
