import type { Difficulty, SubjectColor } from "../types";

export const SUBJECT_COLOR_CYCLE: SubjectColor[] = [
  "indigo",
  "emerald",
  "amber",
  "rose",
  "violet",
  "cyan",
];

export function resolveSubjectColor(
  color: SubjectColor | undefined,
  indexFallback = 0
): SubjectColor {
  if (color && SUBJECT_COLOR_CYCLE.includes(color)) return color;
  return SUBJECT_COLOR_CYCLE[indexFallback % SUBJECT_COLOR_CYCLE.length];
}

export interface SubjectTheme {
  pill: string;
  dot: string;
  gradientBar: string;
  softBg: string;
  borderAccent: string;
  textAccent: string;
}

export const SUBJECT_THEMES: Record<SubjectColor, SubjectTheme> = {
  indigo: {
    pill: "bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/70",
    dot: "bg-indigo-600 dark:bg-indigo-400",
    gradientBar: "bg-gradient-to-r from-indigo-600 to-violet-500",
    softBg: "bg-indigo-50/60 dark:bg-indigo-950/30",
    borderAccent: "border-indigo-200 dark:border-indigo-800/60",
    textAccent: "text-indigo-700 dark:text-indigo-300",
  },
  emerald: {
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70",
    dot: "bg-emerald-600 dark:bg-emerald-400",
    gradientBar: "bg-gradient-to-r from-emerald-500 to-teal-500",
    softBg: "bg-emerald-50/60 dark:bg-emerald-950/30",
    borderAccent: "border-emerald-200 dark:border-emerald-800/60",
    textAccent: "text-emerald-700 dark:text-emerald-300",
  },
  amber: {
    pill: "bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70",
    dot: "bg-amber-500 dark:bg-amber-400",
    gradientBar: "bg-gradient-to-r from-amber-500 to-orange-500",
    softBg: "bg-amber-50/60 dark:bg-amber-950/30",
    borderAccent: "border-amber-200 dark:border-amber-800/60",
    textAccent: "text-amber-800 dark:text-amber-300",
  },
  rose: {
    pill: "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70",
    dot: "bg-rose-600 dark:bg-rose-400",
    gradientBar: "bg-gradient-to-r from-rose-500 to-pink-500",
    softBg: "bg-rose-50/60 dark:bg-rose-950/30",
    borderAccent: "border-rose-200 dark:border-rose-800/60",
    textAccent: "text-rose-700 dark:text-rose-300",
  },
  violet: {
    pill: "bg-violet-50 text-violet-700 border-violet-200/80 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/70",
    dot: "bg-violet-600 dark:bg-violet-400",
    gradientBar: "bg-gradient-to-r from-violet-600 to-purple-500",
    softBg: "bg-violet-50/60 dark:bg-violet-950/30",
    borderAccent: "border-violet-200 dark:border-violet-800/60",
    textAccent: "text-violet-700 dark:text-violet-300",
  },
  cyan: {
    pill: "bg-cyan-50 text-cyan-800 border-cyan-200/80 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800/70",
    dot: "bg-cyan-600 dark:bg-cyan-400",
    gradientBar: "bg-gradient-to-r from-cyan-500 to-sky-500",
    softBg: "bg-cyan-50/60 dark:bg-cyan-950/30",
    borderAccent: "border-cyan-200 dark:border-cyan-800/60",
    textAccent: "text-cyan-800 dark:text-cyan-300",
  },
};

export function getDifficultyBadgeClass(difficulty: Difficulty): string {
  switch (difficulty) {
    case "Easy":
      return "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60";
    case "Medium":
      return "bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60";
    case "Hard":
      return "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60";
  }
}
