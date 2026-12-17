import { useEffect, useState } from "react";
import { Check, Coffee, Pause, Play, RotateCcw, Timer, X } from "lucide-react";
import type { StudySession, Subject, Topic } from "../types";
import { resolveSubjectColor, SUBJECT_THEMES } from "../utils/colors";

const FOCUS_SECONDS = 25 * 60;
const BREAK_SECONDS = 5 * 60;

interface FocusTimerWidgetProps {
  session: StudySession;
  subject: Subject;
  topic: Topic;
  subjectIndex: number;
  onCompleteSession: (
    sessionId: string,
    subjectId: string,
    topicId: string
  ) => void;
  onClose: () => void;
}

export function FocusTimerWidget({
  session,
  subject,
  topic,
  subjectIndex,
  onCompleteSession,
  onClose,
}: FocusTimerWidgetProps) {
  const [mode, setMode] = useState<"focus" | "break">("focus");
  const [secondsLeft, setSecondsLeft] = useState(FOCUS_SECONDS);
  const [running, setRunning] = useState(true);

  const totalForMode = mode === "focus" ? FOCUS_SECONDS : BREAK_SECONDS;

  useEffect(() => {
    setMode("focus");
    setSecondsLeft(FOCUS_SECONDS);
    setRunning(true);
  }, [session.id]);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (secondsLeft === 0 && running) {
      setRunning(false);
      if (mode === "focus") {
        onCompleteSession(session.id, subject.id, topic.id);
      }
    }
  }, [secondsLeft, running, mode, onCompleteSession, session.id, subject.id, topic.id]);

  const switchMode = (nextMode: "focus" | "break") => {
    setMode(nextMode);
    setSecondsLeft(nextMode === "focus" ? FOCUS_SECONDS : BREAK_SECONDS);
    setRunning(false);
  };

  const resetTimer = () => {
    setRunning(false);
    setSecondsLeft(totalForMode);
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedTime = `${String(mins).padStart(2, "0")}:${String(secs).padStart(
    2,
    "0"
  )}`;

  const progress = 1 - secondsLeft / totalForMode;
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  const colorKey = resolveSubjectColor(subject.color, subjectIndex);
  const theme = SUBJECT_THEMES[colorKey];

  return (
    <aside
      aria-label="Focus Timer"
      className="fixed bottom-5 right-5 z-40 w-[330px] bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700/80 rounded-2xl shadow-xl overflow-hidden transition-all"
    >
      {/* Top header bar */}
      <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-800/50">
        <div className="flex items-center gap-2 min-w-0">
          {mode === "focus" ? (
            <Timer className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          ) : (
            <Coffee className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          )}
          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
            {mode === "focus" ? "Pomodoro Focus" : "Short Break"}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => switchMode("focus")}
            className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors ${
              mode === "focus"
                ? "bg-indigo-600 text-white"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
            }`}
          >
            25m
          </button>
          <button
            type="button"
            onClick={() => switchMode("break")}
            className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors ${
              mode === "break"
                ? "bg-emerald-600 text-white"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
            }`}
          >
            5m
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close focus timer"
            className="ml-1 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main body */}
      <div className="p-4 flex items-center gap-4">
        <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
          <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
            <circle
              cx="40"
              cy="40"
              r={radius}
              fill="none"
              strokeWidth="5"
              className="stroke-slate-100 dark:stroke-slate-800"
            />
            <circle
              cx="40"
              cy="40"
              r={radius}
              fill="none"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className={`transition-all duration-300 ${
                mode === "focus"
                  ? "stroke-indigo-600 dark:stroke-indigo-400"
                  : "stroke-emerald-500 dark:stroke-emerald-400"
              }`}
            />
          </svg>
          <span className="absolute text-sm font-bold font-mono-nums text-slate-900 dark:text-slate-100">
            {formattedTime}
          </span>
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-full border ${theme.pill}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${theme.dot}`} />
              {subject.name}
            </span>
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate mt-1">
              {topic.name}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
            >
              {running ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Resume</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={resetTimer}
              aria-label="Reset timer"
              className="p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Footer complete button */}
      <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          Auto-completes at 00:00
        </span>
        <button
          type="button"
          onClick={() => onCompleteSession(session.id, subject.id, topic.id)}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-200/80 dark:border-emerald-800/60 rounded-md transition-colors whitespace-nowrap"
        >
          <Check className="w-3.5 h-3.5" />
          <span>Finish &amp; Claim +75 XP</span>
        </button>
      </div>
    </aside>
  );
}
