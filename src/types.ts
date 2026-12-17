export type Difficulty = "Easy" | "Medium" | "Hard";
export type TopicStatus = "Pending" | "Completed" | "Needs Extra Practice";
export type TopicPriority = "Normal" | "High";
export type SessionType = "Deep Study" | "Spaced Review" | "Extra Practice";
export type SessionStatus = TopicStatus | "Missed";
export type PresetKey = "balanced" | "overloaded" | "custom";
export type QuizStatus = "Not Started" | "In Progress" | "Completed";
export type NavSection =
  | "dashboard"
  | "subjects"
  | "schedule"
  | "quizzes"
  | "reminders"
  | "analytics"
  | "settings";

export type SubjectColor =
  | "indigo"
  | "emerald"
  | "amber"
  | "rose"
  | "violet"
  | "cyan";

export interface Topic {
  id: string;
  name: string;
  difficulty: Difficulty;
  estimatedHours: number;
  priority: TopicPriority;
  status: TopicStatus;
  quizStatus?: QuizStatus;
  lastQuizScore?: number;
  lastQuizTotal?: number;
}

export interface Subject {
  id: string;
  name: string;
  examDate: string; // YYYY-MM-DD
  color?: SubjectColor;
  topics: Topic[];
}

export interface Availability {
  weekdayHours: number;
  weekendHours: number;
}

export interface StudySession {
  id: string;
  date: string; // YYYY-MM-DD
  subjectId: string;
  topicId: string;
  hours: number;
  sessionType: SessionType;
  focusNote: string;
  status: SessionStatus;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizAttempt {
  id: string;
  subjectId: string;
  subjectName: string;
  topicId: string;
  topicName: string;
  score: number;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  percentage: number;
  attemptedAt: string; // ISO string
}

export type ReminderType = "session" | "topic" | "exam" | "custom";
export type ReminderStatus = "Pending" | "Completed" | "Dismissed";

export interface StudyReminder {
  id: string;
  dedupeKey?: string;
  title: string;
  message: string;
  type: ReminderType;
  dueDate: string; // YYYY-MM-DD
  dueTime: string; // HH:MM
  subjectId?: string;
  topicId?: string;
  sessionId?: string;
  status: ReminderStatus;
  read: boolean;
  createdAt: string;
}

export interface StudentProfile {
  name: string;
  email: string;
  academicTerm: string;
  targetScorePercent: number;
  browserNotificationsEnabled: boolean;
  reminderLeadMinutes: number;
}

export interface GamificationStats {
  xp: number;
  streakDays: number;
  lastActiveDate: string | null;
}

export interface RescheduleNotice {
  missedDate: string;
  rescheduledTopics: Array<{
    topicName: string;
    subjectName: string;
    hours: number;
    newDates: string[];
  }>;
  unscheduledTopics: string[];
}

export interface AdaptPlanState {
  activePreset: PresetKey;
  startDate: string;
  simulatedDayOffset: number;
  availability: Availability;
  subjects: Subject[];
  sessions: StudySession[];
  strategySummary: string;
  gamification: GamificationStats;
  rescheduledNotice?: RescheduleNotice | null;
  reminders: StudyReminder[];
  quizHistory: QuizAttempt[];
  studentProfile: StudentProfile;
}

export interface SubjectWorkloadStatus {
  subjectId: string;
  subjectName: string;
  examDate: string;
  color: SubjectColor;
  daysRemaining: number;
  requiredHours: number;
  availableHoursBeforeExam: number;
  cumulativeRequiredHours: number;
  deficitHours: number;
  isOverloaded: boolean;
  readinessPercent: number;
  completedTopics: number;
  totalTopics: number;
  latestQuizScore: number | null;
  latestQuizTotal: number | null;
  latestQuizTopicName: string | null;
  suggestions: string[];
}

export interface WorkloadAnalysis {
  effectiveStartDate: string;
  totalRequiredHours: number;
  totalAvailableHours: number;
  totalDeficitHours: number;
  hasDeficit: boolean;
  missedSessionsCount: number;
  missedHoursTotal: number;
  overallReadinessPercent: number;
  subjectStatuses: SubjectWorkloadStatus[];
}

export interface QuizDashboardMetrics {
  totalTopics: number;
  completedQuizzesCount: number;
  inProgressQuizzesCount: number;
  notStartedQuizzesCount: number;
  totalAttempts: number;
  averageScorePercent: number;
  bestScorePercent: number;
  completionPercent: number;
}

export interface StatusToastMessage {
  id: number;
  variant: "success" | "error" | "info";
  title: string;
  description?: string;
}
