import { useState } from "react";
import { Bell, Moon, RotateCcw, Save, Sun, User } from "lucide-react";
import type { Availability, StudentProfile } from "../types";

interface SettingsViewProps {
  profile: StudentProfile;
  availability: Availability;
  isDark: boolean;
  browserPermission: NotificationPermission | "unsupported";
  onSaveProfile: (next: StudentProfile) => void;
  onUpdateAvailability: (next: Availability) => void;
  onToggleDark: () => void;
  onRequestBrowserPermission: () => void;
  onResetPreset: (preset: "balanced" | "overloaded") => void;
}

export function SettingsView({
  profile,
  availability,
  isDark,
  browserPermission,
  onSaveProfile,
  onUpdateAvailability,
  onToggleDark,
  onRequestBrowserPermission,
  onResetPreset,
}: SettingsViewProps) {
  const [draft, setDraft] = useState<StudentProfile>(profile);
  const [confirmReset, setConfirmReset] = useState<"balanced" | "overloaded" | null>(
    null
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile({
      ...draft,
      name: draft.name.trim() || "Student",
      email: draft.email.trim(),
      academicTerm: draft.academicTerm.trim() || "Current Term",
      targetScorePercent: Math.max(
        50,
        Math.min(100, Number(draft.targetScorePercent) || 85)
      ),
    });
  };

  return (
    <div className="max-w-4xl mx-auto p-5 sm:p-6 lg:p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">
          Student Profile &amp; Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Configure your profile, daily study capacity, notification alerts, theme, and saved workspace presets.
        </p>
      </div>

      {/* Student Profile Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          <User className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Student Profile
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Full Name
            </span>
            <input
              type="text"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Email Address
            </span>
            <input
              type="email"
              value={draft.email}
              onChange={(e) => setDraft({ ...draft, email: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Academic Term / Exam Cycle
            </span>
            <input
              type="text"
              value={draft.academicTerm}
              onChange={(e) =>
                setDraft({ ...draft, academicTerm: e.target.value })
              }
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Target Quiz Mastery (%)
            </span>
            <input
              type="number"
              min={50}
              max={100}
              value={draft.targetScorePercent}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  targetScorePercent: Number(e.target.value) || 85,
                })
              }
              className="w-full px-3 py-2 text-sm font-mono-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 rounded-lg shadow-xs"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Profile</span>
          </button>
        </div>
      </form>

      {/* Availability & Appearance */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Daily Study Capacity
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Weekdays (hrs/day)
              </span>
              <input
                type="number"
                min={0}
                max={14}
                step={0.5}
                value={availability.weekdayHours}
                onChange={(e) => {
                  const val = Math.max(0, Math.min(14, Number(e.target.value) || 0));
                  onUpdateAvailability({ ...availability, weekdayHours: val });
                }}
                className="w-full px-3 py-2 text-sm font-mono-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Weekends (hrs/day)
              </span>
              <input
                type="number"
                min={0}
                max={14}
                step={0.5}
                value={availability.weekendHours}
                onChange={(e) => {
                  const val = Math.max(0, Math.min(14, Number(e.target.value) || 0));
                  onUpdateAvailability({ ...availability, weekendHours: val });
                }}
                className="w-full px-3 py-2 text-sm font-mono-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </label>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Appearance &amp; Browser Alerts
          </h2>

          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                Color Theme
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Currently using {isDark ? "Dark Navy" : "Light"} mode
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleDark}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{isDark ? "Switch to Light" : "Switch to Dark"}</span>
            </button>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                Browser Notifications
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Status: {browserPermission}
              </p>
            </div>
            <button
              type="button"
              onClick={onRequestBrowserPermission}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/70 rounded-lg"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>
                {browserPermission === "granted"
                  ? "Enabled"
                  : "Enable Alerts"}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Workspace Data Reset */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Workspace Presets &amp; Local Storage
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          All subjects, schedules, reminders, and quiz history are automatically saved in your browser localStorage.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => setConfirmReset("balanced")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Balanced Preset</span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmReset("overloaded")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 hover:bg-amber-100 dark:hover:bg-amber-900/50 rounded-lg"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Load Overloaded Demo</span>
          </button>
        </div>

        {confirmReset && (
          <div className="mt-3 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-amber-900 dark:text-amber-200">
              Replace current workspace data with the {confirmReset} preset?
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(null)}
                className="px-2.5 py-1 text-xs text-slate-600 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetPreset(confirmReset);
                  setConfirmReset(null);
                }}
                className="px-3 py-1 text-xs font-semibold text-white bg-indigo-600 rounded-md"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
