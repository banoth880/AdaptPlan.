import { useState } from "react";
import {
  Calendar,
  Check,
  HelpCircle,
  Pencil,
  Plus,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import type {
  Difficulty,
  Subject,
  SubjectWorkloadStatus,
  Topic,
} from "../types";
import {
  getDifficultyBadgeClass,
  resolveSubjectColor,
  SUBJECT_THEMES,
} from "../utils/colors";
import { addDaysISO, formatMonthDay } from "../utils/dates";
import {
  defaultHoursForDifficulty,
  resolveTopicQuizStatus,
} from "../utils/planning";

interface SubjectsViewProps {
  subjects: Subject[];
  subjectStatuses: SubjectWorkloadStatus[];
  effectiveStartDate: string;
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

export function SubjectsView({
  subjects,
  subjectStatuses,
  effectiveStartDate,
  onAddSubject,
  onUpdateSubject,
  onDeleteSubject,
  onAddTopic,
  onUpdateTopic,
  onDeleteTopic,
  onToggleTopicStatus,
  onOpenQuiz,
  onOpenSyllabusImport,
}: SubjectsViewProps) {
  const [showAddSubject, setShowAddSubject] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState("");
  const [newSubjectDate, setNewSubjectDate] = useState(
    addDaysISO(effectiveStartDate, 6)
  );

  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [editSubjectName, setEditSubjectName] = useState("");
  const [editSubjectDate, setEditSubjectDate] = useState("");

  const [addingTopicSubjectId, setAddingTopicSubjectId] = useState<string | null>(
    null
  );
  const [newTopicName, setNewTopicName] = useState("");
  const [newTopicDifficulty, setNewTopicDifficulty] =
    useState<Difficulty>("Medium");
  const [newTopicHours, setNewTopicHours] = useState(3.0);

  const [editingTopicKey, setEditingTopicKey] = useState<string | null>(null);
  const [editTopicDraft, setEditTopicDraft] = useState<Topic | null>(null);

  const statusMap = new Map(subjectStatuses.map((s) => [s.subjectId, s]));
  const sortedSubjects = [...subjects].sort((a, b) =>
    a.examDate.localeCompare(b.examDate)
  );

  const handleCreateSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubjectName.trim() || !newSubjectDate) return;
    onAddSubject(newSubjectName.trim(), newSubjectDate);
    setNewSubjectName("");
    setShowAddSubject(false);
  };

  const handleCreateTopic = (e: React.FormEvent, subjectId: string) => {
    e.preventDefault();
    if (!newTopicName.trim()) return;
    onAddTopic(
      subjectId,
      newTopicName.trim(),
      newTopicDifficulty,
      Math.max(0.5, Number(newTopicHours) || 1)
    );
    setNewTopicName("");
    setAddingTopicSubjectId(null);
  };

  return (
    <div className="max-w-7xl mx-auto p-5 sm:p-6 lg:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">
            My Subjects &amp; Syllabus
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage courses, exam dates, topic difficulty, mastery progress, and topic quizzes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setNewSubjectDate(addDaysISO(effectiveStartDate, 6));
              setShowAddSubject((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 rounded-lg shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Subject</span>
          </button>

          <button
            type="button"
            onClick={onOpenSyllabusImport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/70 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 rounded-lg"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>Paste Syllabus with AI</span>
          </button>
        </div>
      </div>

      {showAddSubject && (
        <form
          onSubmit={handleCreateSubject}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 items-end"
        >
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Subject Name
            </span>
            <input
              type="text"
              required
              placeholder="e.g., Computer Networks"
              value={newSubjectName}
              onChange={(e) => setNewSubjectName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Exam Date
            </span>
            <input
              type="date"
              required
              value={newSubjectDate}
              onChange={(e) => setNewSubjectDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </label>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
            >
              Save Subject
            </button>
            <button
              type="button"
              onClick={() => setShowAddSubject(false)}
              className="px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {sortedSubjects.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-12 text-center">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            No subjects yet
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Add your first course or paste a syllabus outline to get started.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {sortedSubjects.map((subject, idx) => {
            const st = statusMap.get(subject.id);
            const colorKey = resolveSubjectColor(subject.color, idx);
            const theme = SUBJECT_THEMES[colorKey];
            const isEditing = editingSubjectId === subject.id;

            return (
              <div
                key={subject.id}
                className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 space-y-4 shadow-sm"
              >
                {isEditing ? (
                  <div className="space-y-3 bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-lg">
                    <input
                      type="text"
                      value={editSubjectName}
                      onChange={(e) => setEditSubjectName(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                    />
                    <input
                      type="date"
                      value={editSubjectDate}
                      onChange={(e) => setEditSubjectDate(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs font-mono-nums bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingSubjectId(null)}
                        className="px-3 py-1 text-xs text-slate-600 dark:text-slate-400"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!editSubjectName.trim() || !editSubjectDate) return;
                          onUpdateSubject(
                            subject.id,
                            editSubjectName.trim(),
                            editSubjectDate
                          );
                          setEditingSubjectId(null);
                        }}
                        className="px-3 py-1 text-xs font-semibold text-white bg-indigo-600 rounded-lg"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-full border ${theme.pill}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${theme.dot}`} />
                        {subject.name}
                      </span>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-2 font-mono-nums">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          Exam {formatMonthDay(subject.examDate)}
                        </span>
                        <span>·</span>
                        <span>{st?.daysRemaining ?? 0}d left</span>
                        <span>·</span>
                        <span>
                          {st?.readinessPercent ?? 0}% ready
                        </span>
                        {st?.latestQuizScore !== null && st?.latestQuizScore !== undefined && (
                          <>
                            <span>·</span>
                            <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
                              Latest Quiz {st.latestQuizScore}/{st.latestQuizTotal ?? 3}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSubjectId(subject.id);
                          setEditSubjectName(subject.name);
                          setEditSubjectDate(subject.examDate);
                        }}
                        aria-label={`Edit ${subject.name}`}
                        className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSubject(subject.id)}
                        aria-label={`Delete ${subject.name}`}
                        className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Progress bar */}
                <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${theme.gradientBar}`}
                    style={{ width: `${st?.readinessPercent ?? 0}%` }}
                  />
                </div>

                {/* Topics */}
                <div className="space-y-2">
                  {subject.topics.map((topic) => {
                    const key = `${subject.id}:${topic.id}`;
                    const editingThis = editingTopicKey === key && editTopicDraft;
                    const qStatus = resolveTopicQuizStatus(topic);
                    const qBadge =
                      qStatus === "Completed"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70"
                        : qStatus === "In Progress"
                        ? "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70"
                        : "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700";

                    if (editingThis && editTopicDraft) {
                      return (
                        <div
                          key={topic.id}
                          className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2"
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
                            className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <select
                              value={editTopicDraft.difficulty}
                              onChange={(e) =>
                                setEditTopicDraft({
                                  ...editTopicDraft,
                                  difficulty: e.target.value as Difficulty,
                                })
                              }
                              className="px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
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
                              className="px-2 py-1 text-xs font-mono-nums bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                            />
                          </div>
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTopicKey(null);
                                setEditTopicDraft(null);
                              }}
                              className="p-1 text-slate-500"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (!editTopicDraft.name.trim()) return;
                                onUpdateTopic(subject.id, {
                                  ...editTopicDraft,
                                  name: editTopicDraft.name.trim(),
                                  estimatedHours: Math.max(
                                    0.5,
                                    Number(editTopicDraft.estimatedHours) || 1
                                  ),
                                });
                                setEditingTopicKey(null);
                                setEditTopicDraft(null);
                              }}
                              className="p-1 text-indigo-600 dark:text-indigo-400"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={topic.id}
                        className="p-3 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <button
                            type="button"
                            onClick={() => onToggleTopicStatus(subject.id, topic.id)}
                            aria-label={`Toggle completion for ${topic.name}`}
                            className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                              topic.status === "Completed"
                                ? "bg-emerald-600 border-emerald-600 text-white"
                                : "border-slate-300 dark:border-slate-600 text-transparent"
                            }`}
                          >
                            <Check className="w-3 h-3" />
                          </button>

                          <div className="min-w-0">
                            <p
                              className={`text-xs font-semibold ${
                                topic.status === "Completed"
                                  ? "text-slate-400 dark:text-slate-500 line-through"
                                  : "text-slate-900 dark:text-slate-100"
                              }`}
                            >
                              {topic.name}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] mt-1">
                              <span
                                className={`px-1.5 py-0.5 rounded-full border font-medium ${getDifficultyBadgeClass(
                                  topic.difficulty
                                )}`}
                              >
                                {topic.difficulty}
                              </span>
                              <span className="font-mono-nums text-slate-600 dark:text-slate-300">
                                {topic.estimatedHours}h
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded-full border font-medium ${qBadge}`}
                              >
                                Quiz: {qStatus}
                              </span>
                              {typeof topic.lastQuizScore === "number" && (
                                <span className="font-mono-nums text-indigo-600 dark:text-indigo-400 font-semibold">
                                  ({topic.lastQuizScore}/{topic.lastQuizTotal ?? 3})
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onOpenQuiz(subject, topic)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-800/70 rounded-md hover:bg-indigo-100 dark:hover:bg-indigo-900/60"
                          >
                            <HelpCircle className="w-3 h-3" />
                            <span>
                              {qStatus === "Completed" ? "Retake" : "Quiz"}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTopicKey(key);
                              setEditTopicDraft({ ...topic });
                            }}
                            aria-label={`Edit ${topic.name}`}
                            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTopic(subject.id, topic.id)}
                            aria-label={`Delete ${topic.name}`}
                            className="p-1 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {addingTopicSubjectId === subject.id ? (
                    <form
                      onSubmit={(e) => handleCreateTopic(e, subject.id)}
                      className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2"
                    >
                      <input
                        type="text"
                        required
                        placeholder="Topic name..."
                        value={newTopicName}
                        onChange={(e) => setNewTopicName(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={newTopicDifficulty}
                          onChange={(e) => {
                            const d = e.target.value as Difficulty;
                            setNewTopicDifficulty(d);
                            setNewTopicHours(defaultHoursForDifficulty(d));
                          }}
                          className="px-2 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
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
                          className="px-2 py-1.5 text-xs font-mono-nums bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setAddingTopicSubjectId(null)}
                          className="px-2.5 py-1 text-xs text-slate-500"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-3 py-1 text-xs font-semibold text-white bg-indigo-600 rounded"
                        >
                          Add Topic
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setAddingTopicSubjectId(subject.id);
                        setNewTopicName("");
                        setNewTopicDifficulty("Medium");
                        setNewTopicHours(3.0);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline pt-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Topic</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
