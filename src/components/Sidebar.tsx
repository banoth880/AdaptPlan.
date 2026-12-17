import { useState } from "react";
import {
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  HelpCircle,
  Pencil,
  Plus,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import type { Availability, Difficulty, Subject, Topic } from "../types";
import {
  getDifficultyBadgeClass,
  resolveSubjectColor,
  SUBJECT_THEMES,
} from "../utils/colors";
import { addDaysISO, diffDaysISO, formatMonthDay } from "../utils/dates";
import {
  defaultHoursForDifficulty,
  resolveTopicQuizStatus,
} from "../utils/planning";

interface SidebarProps {
  availability: Availability;
  subjects: Subject[];
  effectiveStartDate: string;
  onUpdateAvailability: (next: Availability) => void;
  onAddSubject: (name: string, examDate: string) => void;
  onUpdateSubject: (subjectId: string, name: string, examDate: string) => void;
  onDeleteSubject: (subjectId: string) => void;
  onAddTopic: (
    subjectId: string,
    name: string,
    difficulty: Difficulty,
    estimatedHours: number
  ) => void;
  onUpdateTopic: (subjectId: string, topic: Topic) => void;
  onDeleteTopic: (subjectId: string, topicId: string) => void;
  onToggleTopicStatus: (subjectId: string, topicId: string) => void;
  onOpenQuiz: (subject: Subject, topic: Topic) => void;
  onOpenSyllabusImport: () => void;
}

export function Sidebar({
  availability,
  subjects,
  effectiveStartDate,
  onUpdateAvailability,
  onAddSubject,
  onUpdateSubject,
  onDeleteSubject,
  onAddTopic,
  onUpdateTopic,
  onDeleteTopic,
  onToggleTopicStatus,
  onOpenQuiz,
  onOpenSyllabusImport,
}: SidebarProps) {
  const [expandedSubjects, setExpandedSubjects] = useState<Record<string, boolean>>({});
  const [showAddSubject, setShowAddSubject] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState("");
  const [newSubjectDate, setNewSubjectDate] = useState(
    addDaysISO(effectiveStartDate, 6)
  );

  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [editSubjectName, setEditSubjectName] = useState("");
  const [editSubjectDate, setEditSubjectDate] = useState("");

  const [addingTopicSubjectId, setAddingTopicSubjectId] = useState<string | null>(null);
  const [newTopicName, setNewTopicName] = useState("");
  const [newTopicDifficulty, setNewTopicDifficulty] = useState<Difficulty>("Medium");
  const [newTopicHours, setNewTopicHours] = useState<number>(3.0);

  const [editingTopicKey, setEditingTopicKey] = useState<string | null>(null);
  const [editTopicDraft, setEditTopicDraft] = useState<Topic | null>(null);

  const sortedSubjects = [...subjects].sort((a, b) =>
    a.examDate.localeCompare(b.examDate)
  );

  const isExpanded = (id: string) => expandedSubjects[id] !== false;

  const toggleExpand = (id: string) => {
    setExpandedSubjects((prev) => ({
      ...prev,
      [id]: !isExpanded(id),
    }));
  };

  const handleCreateSubject = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSubjectName.trim();
    if (!trimmed || !newSubjectDate) return;
    onAddSubject(trimmed, newSubjectDate);
    setNewSubjectName("");
    setNewSubjectDate(addDaysISO(effectiveStartDate, 7));
    setShowAddSubject(false);
  };

  const startEditSubject = (subject: Subject) => {
    setEditingSubjectId(subject.id);
    setEditSubjectName(subject.name);
    setEditSubjectDate(subject.examDate);
  };

  const saveEditSubject = (subjectId: string) => {
    if (!editSubjectName.trim() || !editSubjectDate) return;
    onUpdateSubject(subjectId, editSubjectName.trim(), editSubjectDate);
    setEditingSubjectId(null);
  };

  const startAddTopic = (subjectId: string) => {
    setAddingTopicSubjectId(subjectId);
    setNewTopicName("");
    setNewTopicDifficulty("Medium");
    setNewTopicHours(3.0);
    setExpandedSubjects((prev) => ({ ...prev, [subjectId]: true }));
  };

  const handleCreateTopic = (e: React.FormEvent, subjectId: string) => {
    e.preventDefault();
    const trimmed = newTopicName.trim();
    if (!trimmed) return;
    onAddTopic(
      subjectId,
      trimmed,
      newTopicDifficulty,
      Math.max(0.5, Number(newTopicHours) || 1)
    );
    setAddingTopicSubjectId(null);
    setNewTopicName("");
  };

  const startEditTopic = (subjectId: string, topic: Topic) => {
    setEditingTopicKey(`${subjectId}:${topic.id}`);
    setEditTopicDraft({ ...topic });
  };

  const saveEditTopic = (subjectId: string) => {
    if (!editTopicDraft || !editTopicDraft.name.trim()) return;
    onUpdateTopic(subjectId, {
      ...editTopicDraft,
      name: editTopicDraft.name.trim(),
      estimatedHours: Math.max(0.5, Number(editTopicDraft.estimatedHours) || 1),
    });
    setEditingTopicKey(null);
    setEditTopicDraft(null);
  };

  const weeklyHours =
    Math.round((availability.weekdayHours * 5 + availability.weekendHours * 2) * 10) /
    10;

  return (
    <aside className="w-full lg:w-[370px] shrink-0 bg-white dark:bg-slate-900 border-b lg:border-b-0 lg:border-r border-slate-200/80 dark:border-slate-800 flex flex-col transition-colors">
      {/* Study Availability Section */}
      <div className="p-5 border-b border-slate-200/80 dark:border-slate-800">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Study Availability
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-nums">
            {weeklyHours}h / week
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Weekdays (hrs/day)
            </span>
            <input
              type="number"
              min={0}
              max={14}
              step={0.5}
              value={availability.weekdayHours}
              onChange={(e) => {
                const raw = e.target.value;
                if (raw === "") {
                  onUpdateAvailability({ ...availability, weekdayHours: 0 });
                  return;
                }
                const parsed = Number(raw);
                if (Number.isNaN(parsed)) return;
                const val = Math.max(0, Math.min(14, parsed));
                onUpdateAvailability({ ...availability, weekdayHours: val });
              }}
              className="w-full px-3 py-2 text-sm font-mono-nums bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:bg-white dark:focus:bg-slate-800"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Weekends (hrs/day)
            </span>
            <input
              type="number"
              min={0}
              max={14}
              step={0.5}
              value={availability.weekendHours}
              onChange={(e) => {
                const raw = e.target.value;
                if (raw === "") {
                  onUpdateAvailability({ ...availability, weekendHours: 0 });
                  return;
                }
                const parsed = Number(raw);
                if (Number.isNaN(parsed)) return;
                const val = Math.max(0, Math.min(14, parsed));
                onUpdateAvailability({ ...availability, weekendHours: val });
              }}
              className="w-full px-3 py-2 text-sm font-mono-nums bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:bg-white dark:focus:bg-slate-800"
            />
          </label>
        </div>
      </div>

      {/* Syllabus & Subjects Section */}
      <div className="p-5 flex-1 overflow-y-auto">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Syllabus &amp; Exams
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2 mb-4">
          <button
            type="button"
            onClick={() => {
              setNewSubjectDate(addDaysISO(effectiveStartDate, 6));
              setShowAddSubject((v) => !v);
            }}
            className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Subject</span>
          </button>

          <button
            type="button"
            onClick={onOpenSyllabusImport}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800/70 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 rounded-lg transition-colors whitespace-nowrap"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>Paste Syllabus with AI</span>
          </button>
        </div>

        {showAddSubject && (
          <form
            onSubmit={handleCreateSubject}
            className="mb-4 p-3.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl space-y-3"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Subject Name
              </label>
              <input
                type="text"
                required
                placeholder="e.g., Computer Networks"
                value={newSubjectName}
                onChange={(e) => setNewSubjectName(e.target.value)}
                className="w-full px-2.5 py-1.5 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Exam Date
              </label>
              <input
                type="date"
                required
                value={newSubjectDate}
                onChange={(e) => setNewSubjectDate(e.target.value)}
                className="w-full px-2.5 py-1.5 text-sm font-mono-nums bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddSubject(false)}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
              >
                Save Subject
              </button>
            </div>
          </form>
        )}

        {sortedSubjects.length === 0 ? (
          <div className="py-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl px-4">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No subjects added
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Add a subject manually or paste a syllabus with AI to get started.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {sortedSubjects.map((subject, subjIdx) => {
              const daysLeft = Math.max(
                0,
                diffDaysISO(effectiveStartDate, subject.examDate)
              );
              const totalHours = subject.topics.reduce(
                (acc, t) => acc + t.estimatedHours,
                0
              );
              const expanded = isExpanded(subject.id);
              const isEditingThisSubject = editingSubjectId === subject.id;
              const colorKey = resolveSubjectColor(subject.color, subjIdx);
              const theme = SUBJECT_THEMES[colorKey];

              return (
                <div
                  key={subject.id}
                  className="border border-slate-200/90 dark:border-slate-800 rounded-xl p-3.5 bg-slate-50/40 dark:bg-slate-900/60 shadow-xs"
                >
                  {isEditingThisSubject ? (
                    <div className="space-y-2.5 bg-white dark:bg-slate-800 p-3 rounded-lg border border-slate-200 dark:border-slate-700 mb-2">
                      <input
                        type="text"
                        value={editSubjectName}
                        onChange={(e) => setEditSubjectName(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-sm font-medium bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                      />
                      <input
                        type="date"
                        value={editSubjectDate}
                        onChange={(e) => setEditSubjectDate(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono-nums bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingSubjectId(null)}
                          className="px-2.5 py-1 text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => saveEditSubject(subject.id)}
                          className="px-2.5 py-1 text-xs font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleExpand(subject.id)}
                        className="flex items-start gap-2 text-left min-w-0 flex-1 group"
                      >
                        {expanded ? (
                          <ChevronDown className="w-4 h-4 text-slate-400 mt-1 shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-slate-400 mt-1 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-full border ${theme.pill} max-w-full`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${theme.dot}`} />
                            <span className="truncate">{subject.name}</span>
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-1.5 font-mono-nums">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-slate-400" />
                              {formatMonthDay(subject.examDate)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{daysLeft}d left</span>
                            <span aria-hidden="true">·</span>
                            <span>{totalHours}h total</span>
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditSubject(subject)}
                          title="Edit subject"
                          aria-label={`Edit ${subject.name}`}
                          className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSubject(subject.id)}
                          title="Delete subject"
                          aria-label={`Delete ${subject.name}`}
                          className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {expanded && (
                    <div className="mt-3 pt-2.5 border-t border-slate-200/70 dark:border-slate-800 space-y-2">
                      {subject.topics.map((topic) => {
                        const topicKey = `${subject.id}:${topic.id}`;
                        const isEditingTopic =
                          editingTopicKey === topicKey && editTopicDraft;

                        if (isEditingTopic && editTopicDraft) {
                          return (
                            <div
                              key={topic.id}
                              className="p-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg space-y-2"
                            >
                              <input
                                type="text"
                                value={editTopicDraft.name}
                                onChange={(e) =>
                                  setEditTopicDraft({
                                    ...editTopicDraft,
                                    name: e.target.value,
                                  })
                                }
                                className="w-full px-2 py-1 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                              />
                              <div className="grid grid-cols-2 gap-2">
                                <select
                                  value={editTopicDraft.difficulty}
                                  onChange={(e) => {
                                    const diff = e.target.value as Difficulty;
                                    setEditTopicDraft({
                                      ...editTopicDraft,
                                      difficulty: diff,
                                    });
                                  }}
                                  className="px-2 py-1 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                                >
                                  <option value="Easy">Easy</option>
                                  <option value="Medium">Medium</option>
                                  <option value="Hard">Hard</option>
                                </select>
                                <input
                                  type="number"
                                  min={0.5}
                                  max={16}
                                  step={0.5}
                                  value={editTopicDraft.estimatedHours}
                                  onChange={(e) =>
                                    setEditTopicDraft({
                                      ...editTopicDraft,
                                      estimatedHours: Number(e.target.value) || 0.5,
                                    })
                                  }
                                  className="px-2 py-1 text-xs font-mono-nums bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                                />
                              </div>
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingTopicKey(null);
                                    setEditTopicDraft(null);
                                  }}
                                  className="p-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                                  aria-label="Cancel topic edit"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => saveEditTopic(subject.id)}
                                  className="p-1 text-indigo-600 dark:text-indigo-400 hover:text-indigo-800"
                                  aria-label="Save topic edit"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        }

                        const statusColor =
                          topic.status === "Completed"
                            ? "text-emerald-700 dark:text-emerald-400"
                            : topic.status === "Needs Extra Practice"
                            ? "text-amber-700 dark:text-amber-400"
                            : "text-slate-500 dark:text-slate-400";

                        return (
                          <div
                            key={topic.id}
                            className="p-2.5 bg-white dark:bg-slate-900/90 border border-slate-200/70 dark:border-slate-800 rounded-lg transition-colors"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2 min-w-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onToggleTopicStatus(subject.id, topic.id)
                                  }
                                  title={
                                    topic.status === "Completed"
                                      ? "Mark topic as Pending"
                                      : "Mark topic as Completed"
                                  }
                                  aria-label={
                                    topic.status === "Completed"
                                      ? `Revert ${topic.name} to Pending`
                                      : `Mark ${topic.name} Completed`
                                  }
                                  className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                                    topic.status === "Completed"
                                      ? "bg-emerald-600 border-emerald-600 text-white"
                                      : "border-slate-300 dark:border-slate-600 hover:border-indigo-500 text-transparent"
                                  }`}
                                >
                                  <Check className="w-3 h-3" />
                                </button>
                                <div className="min-w-0">
                                  <p
                                    className={`text-[13px] font-medium leading-snug ${
                                      topic.status === "Completed"
                                        ? "text-slate-400 dark:text-slate-500 line-through"
                                        : "text-slate-800 dark:text-slate-100"
                                    }`}
                                  >
                                    {topic.name}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] mt-1.5">
                                    <span
                                      className={`px-1.5 py-0.5 font-medium rounded-full border ${getDifficultyBadgeClass(
                                        topic.difficulty
                                      )}`}
                                    >
                                      {topic.difficulty}
                                    </span>
                                    <span className="font-mono-nums text-slate-600 dark:text-slate-300">
                                      {topic.estimatedHours}h
                                    </span>
                                    {topic.priority === "High" && (
                                      <span className="font-semibold text-rose-700 dark:text-rose-400">
                                        · High priority
                                      </span>
                                    )}
                                    <span className={`font-medium ${statusColor}`}>
                                      · {topic.status}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => startEditTopic(subject.id, topic)}
                                  title="Edit topic"
                                  aria-label={`Edit ${topic.name}`}
                                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
                                >
                                  <Pencil className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteTopic(subject.id, topic.id)}
                                  title="Delete topic"
                                  aria-label={`Delete ${topic.name}`}
                                  className="p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>

                            <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                              {(() => {
                                const qStatus = resolveTopicQuizStatus(topic);
                                const qBadgeClass =
                                  qStatus === "Completed"
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70"
                                    : qStatus === "In Progress"
                                    ? "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70"
                                    : "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700";

                                return (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => onOpenQuiz(subject, topic)}
                                      className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition-colors whitespace-nowrap shrink-0"
                                    >
                                      <HelpCircle className="w-3.5 h-3.5" />
                                      <span>
                                        {qStatus === "Completed"
                                          ? "Retake Quiz"
                                          : qStatus === "In Progress"
                                          ? "Resume Quiz"
                                          : "3-Question Quiz"}
                                      </span>
                                    </button>
                                    <div className="flex items-center gap-1.5">
                                      <span
                                        className={`px-1.5 py-0.5 text-[10px] font-medium rounded-full border ${qBadgeClass}`}
                                      >
                                        {qStatus}
                                      </span>
                                      {topic.lastQuizScore !== undefined && (
                                        <span className="text-[11px] font-mono-nums text-slate-500 dark:text-slate-400">
                                          {topic.lastQuizScore}/{topic.lastQuizTotal ?? 3}
                                        </span>
                                      )}
                                    </div>
                                  </>
                                );
                              })()}
                            </div>
                          </div>
                        );
                      })}

                      {addingTopicSubjectId === subject.id ? (
                        <form
                          onSubmit={(e) => handleCreateTopic(e, subject.id)}
                          className="p-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg space-y-2 mt-2"
                        >
                          <input
                            type="text"
                            required
                            placeholder="Topic name..."
                            value={newTopicName}
                            onChange={(e) => setNewTopicName(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <select
                              value={newTopicDifficulty}
                              onChange={(e) => {
                                const diff = e.target.value as Difficulty;
                                setNewTopicDifficulty(diff);
                                setNewTopicHours(defaultHoursForDifficulty(diff));
                              }}
                              className="px-2 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                            >
                              <option value="Easy">Easy</option>
                              <option value="Medium">Medium</option>
                              <option value="Hard">Hard</option>
                            </select>
                            <input
                              type="number"
                              min={0.5}
                              max={16}
                              step={0.5}
                              value={newTopicHours}
                              onChange={(e) =>
                                setNewTopicHours(Number(e.target.value) || 0.5)
                              }
                              className="px-2 py-1.5 text-xs font-mono-nums bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                            />
                          </div>
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setAddingTopicSubjectId(null)}
                              className="px-2 py-1 text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="px-2.5 py-1 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded"
                            >
                              Add Topic
                            </button>
                          </div>
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startAddTopic(subject.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 pt-1 whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Topic</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
