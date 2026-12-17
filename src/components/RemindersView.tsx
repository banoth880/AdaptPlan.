import { useState } from "react";
import {
  Bell,
  BellRing,
  Calendar,
  Check,
  Clock,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import type { ReminderType, StudyReminder, Subject } from "../types";
import { formatMonthDay } from "../utils/dates";

type ReminderFilter = "active" | ReminderType | "archive";

interface RemindersViewProps {
  reminders: StudyReminder[];
  subjects: Subject[];
  effectiveStartDate: string;
  browserPermission: NotificationPermission | "unsupported";
  browserNotificationsEnabled: boolean;
  onRequestBrowserPermission: () => void;
  onSendTestNotification: () => void;
  onAddCustomReminder: (input: {
    title: string;
    message: string;
    dueDate: string;
    dueTime: string;
    subjectId?: string;
  }) => boolean;
  onCompleteReminder: (id: string) => void;
  onDismissReminder: (id: string) => void;
  onReopenReminder: (id: string) => void;
  onDeleteReminder: (id: string) => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}

export function RemindersView({
  reminders,
  subjects,
  effectiveStartDate,
  browserPermission,
  browserNotificationsEnabled,
  onRequestBrowserPermission,
  onSendTestNotification,
  onAddCustomReminder,
  onCompleteReminder,
  onDismissReminder,
  onReopenReminder,
  onDeleteReminder,
  onMarkRead,
  onMarkAllRead,
}: RemindersViewProps) {
  const [filter, setFilter] = useState<ReminderFilter>("active");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [dueDate, setDueDate] = useState(effectiveStartDate);
  const [dueTime, setDueTime] = useState("18:00");
  const [subjectId, setSubjectId] = useState("");

  const activeReminders = reminders.filter((r) => r.status === "Pending");
  const unreadCount = activeReminders.filter((r) => !r.read).length;
  const completedCount = reminders.filter((r) => r.status === "Completed").length;
  const examCount = activeReminders.filter((r) => r.type === "exam").length;

  const filtered = reminders.filter((r) => {
    if (filter === "active") return r.status === "Pending";
    if (filter === "archive") return r.status !== "Pending";
    return r.status === "Pending" && r.type === filter;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !dueDate || !dueTime) return;
    const ok = onAddCustomReminder({
      title: title.trim(),
      message: message.trim() || "Custom study reminder",
      dueDate,
      dueTime,
      subjectId: subjectId || undefined,
    });
    if (ok) {
      setTitle("");
      setMessage("");
      setSubjectId("");
    }
  };

  const typeBadge = (type: ReminderType) => {
    switch (type) {
      case "session":
        return "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/70";
      case "topic":
        return "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/70";
      case "exam":
        return "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70";
      case "custom":
        return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70";
    }
  };

  const typeLabel = (type: ReminderType) => {
    switch (type) {
      case "session":
        return "Study Session";
      case "topic":
        return "Pending Topic";
      case "exam":
        return "Exam Countdown";
      case "custom":
        return "Custom Reminder";
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-5 sm:p-6 lg:p-8 space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">
            Smart Reminder Center
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Automated alerts for upcoming sessions, pending topics, exam countdowns, and custom study schedules.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {browserPermission === "granted" && browserNotificationsEnabled ? (
            <button
              type="button"
              onClick={onSendTestNotification}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-lg transition-colors"
            >
              <BellRing className="w-3.5 h-3.5" />
              <span>Test Browser Alert</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onRequestBrowserPermission}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/70 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 rounded-lg transition-colors"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>
                {browserPermission === "denied"
                  ? "Browser Alerts Blocked"
                  : browserPermission === "unsupported"
                  ? "Browser Alerts Unavailable"
                  : "Enable Browser Notifications"}
              </span>
            </button>
          )}

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors"
            >
              Mark All Read ({unreadCount})
            </button>
          )}
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Active Reminders</p>
          <p className="text-2xl font-bold font-mono-nums text-slate-900 dark:text-white mt-1">
            {activeReminders.length}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Unread Alerts</p>
          <p className="text-2xl font-bold font-mono-nums text-indigo-600 dark:text-indigo-400 mt-1">
            {unreadCount}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Exam Countdowns</p>
          <p className="text-2xl font-bold font-mono-nums text-rose-600 dark:text-rose-400 mt-1">
            {examCount}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Completed</p>
          <p className="text-2xl font-bold font-mono-nums text-emerald-600 dark:text-emerald-400 mt-1">
            {completedCount}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Custom Reminder Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center gap-2">
            <Plus className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Create Custom Reminder
            </h2>
          </div>

          <label className="block">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Reminder Title
            </span>
            <input
              type="text"
              required
              placeholder="e.g., Review AVL deletion edge cases"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Date
              </span>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Time
              </span>
              <input
                type="time"
                required
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </label>
          </div>

          <label className="block">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Subject (optional)
            </span>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
            >
              <option value="">General Study Reminder</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Notes
            </span>
            <textarea
              rows={2}
              placeholder="Optional study details or chapters to cover..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </label>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 rounded-lg shadow-xs transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Reminder</span>
          </button>
        </form>

        {/* Reminder List */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "active", label: "Active" },
                { id: "session", label: "Sessions" },
                { id: "topic", label: "Pending Topics" },
                { id: "exam", label: "Exams" },
                { id: "custom", label: "Custom" },
                { id: "archive", label: "Completed & Dismissed" },
              ] as Array<{ id: ReminderFilter; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                  filter === tab.id
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  No reminders in this view
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Create a custom reminder or generate a schedule to sync upcoming study session reminders.
                </p>
              </div>
            ) : (
              filtered.map((rem) => (
                <div
                  key={rem.id}
                  onClick={() => {
                    if (!rem.read) onMarkRead(rem.id);
                  }}
                  className={`p-4 transition-colors ${
                    !rem.read && rem.status === "Pending"
                      ? "bg-indigo-50/35 dark:bg-indigo-950/20"
                      : "bg-white dark:bg-slate-900"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 text-[11px] font-medium rounded-full border ${typeBadge(
                            rem.type
                          )}`}
                        >
                          {typeLabel(rem.type)}
                        </span>
                        {!rem.read && rem.status === "Pending" && (
                          <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-indigo-600 text-white">
                            Unread
                          </span>
                        )}
                        {rem.status !== "Pending" && (
                          <span
                            className={`px-2 py-0.5 text-[10px] font-semibold rounded-full ${
                              rem.status === "Completed"
                                ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                            }`}
                          >
                            {rem.status}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 text-xs font-mono-nums text-slate-500 dark:text-slate-400">
                          <Calendar className="w-3 h-3" />
                          {formatMonthDay(rem.dueDate)}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-mono-nums text-slate-500 dark:text-slate-400">
                          <Clock className="w-3 h-3" />
                          {rem.dueTime}
                        </span>
                      </div>

                      <h3
                        className={`text-sm font-semibold ${
                          rem.status === "Completed"
                            ? "text-slate-400 dark:text-slate-500 line-through"
                            : "text-slate-900 dark:text-slate-100"
                        }`}
                      >
                        {rem.title}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {rem.message}
                      </p>
                    </div>

                    <div
                      className="flex items-center gap-1.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {rem.status === "Pending" ? (
                        <>
                          <button
                            type="button"
                            onClick={() => onCompleteReminder(rem.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-lg transition-colors"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Complete</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDismissReminder(rem.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Dismiss</span>
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onReopenReminder(rem.id)}
                            title="Reopen reminder"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Reopen</span>
                          </button>
                          {rem.type === "custom" && (
                            <button
                              type="button"
                              onClick={() => onDeleteReminder(rem.id)}
                              aria-label={`Delete ${rem.title}`}
                              className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
