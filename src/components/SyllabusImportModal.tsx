import { useState } from "react";
import { Sparkles, Trash2, Wand2, X } from "lucide-react";
import type { Difficulty } from "../types";
import { addDaysISO } from "../utils/dates";
import { parseRuleBasedSyllabus } from "../utils/fallback";

interface ExtractedTopicDraft {
  name: string;
  difficulty: Difficulty;
  estimatedHours: number;
}

interface SyllabusImportModalProps {
  effectiveStartDate: string;
  onClose: () => void;
  onFallbackNotice: () => void;
  onImportSubject: (
    subjectName: string,
    examDate: string,
    topics: ExtractedTopicDraft[]
  ) => void;
}

export function SyllabusImportModal({
  effectiveStartDate,
  onClose,
  onFallbackNotice,
  onImportSubject,
}: SyllabusImportModalProps) {
  const [rawText, setRawText] = useState("");
  const [subjectHint, setSubjectHint] = useState("");
  const [examDate, setExamDate] = useState(addDaysISO(effectiveStartDate, 7));
  const [loading, setLoading] = useState(false);
  const [extracted, setExtracted] = useState<{
    subjectName: string;
    topics: ExtractedTopicDraft[];
  } | null>(null);

  const handleExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawText.trim()) return;

    setLoading(true);

    try {
      const res = await fetch("/api/syllabus/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          rawText,
          subjectNameHint: subjectHint.trim() || undefined,
        }),
      });

      const data = (await res.json()) as {
        subjectName?: string;
        topics?: ExtractedTopicDraft[];
        error?: string;
      };

      if (!res.ok || !data.topics || data.topics.length === 0) {
        throw new Error(data.error || "API unavailable");
      }

      setExtracted({
        subjectName: data.subjectName || subjectHint.trim() || "Imported Course",
        topics: data.topics,
      });
    } catch {
      const localParsed = parseRuleBasedSyllabus(rawText, subjectHint);
      setExtracted(localParsed);
      onFallbackNotice();
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmImport = () => {
    if (!extracted || extracted.topics.length === 0) return;
    onImportSubject(
      extracted.subjectName.trim() || "Imported Course",
      examDate,
      extracted.topics
    );
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="syllabus-import-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 dark:bg-black/70 p-4 backdrop-blur-xs"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800/60 flex items-center justify-center">
              <Wand2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <h2
                id="syllabus-import-title"
                className="text-base font-semibold text-slate-900 dark:text-slate-100"
              >
                Paste Syllabus with AI
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Paste messy lecture outlines or bullet lists and Gemini will structure topics, difficulty, and hours.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close syllabus import modal"
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {!extracted ? (
            <form id="syllabus-extract-form" onSubmit={handleExtract} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Subject Name (optional)
                  </span>
                  <input
                    type="text"
                    placeholder="e.g., Computer Networks"
                    value={subjectHint}
                    onChange={(e) => setSubjectHint(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Exam Date
                  </span>
                  <input
                    type="date"
                    required
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-nums bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </label>
              </div>

              <label className="block">
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Raw Syllabus Text
                </span>
                <textarea
                  rows={7}
                  required
                  placeholder="Paste syllabus text here... e.g.&#10;Week 1-2: TCP/IP stack, DNS resolution, HTTP/2 multiplexing&#10;Week 3: Congestion control (AIMD, slow start, fast retransmit)&#10;Week 4: Dijkstra link-state vs Bellman-Ford distance-vector routing, BGP"
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600 resize-y"
                />
              </label>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Extracted Subject Name
                  </span>
                  <input
                    type="text"
                    value={extracted.subjectName}
                    onChange={(e) =>
                      setExtracted({ ...extracted, subjectName: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </label>
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Exam Date
                  </span>
                  <input
                    type="date"
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </label>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Extracted Topics ({extracted.topics.length})
                  </p>
                  <button
                    type="button"
                    onClick={() => setExtracted(null)}
                    className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Re-paste raw text
                  </button>
                </div>

                <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                  {extracted.topics.map((topic, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 bg-white dark:bg-slate-900 flex flex-wrap sm:flex-nowrap items-center gap-2"
                    >
                      <input
                        type="text"
                        value={topic.name}
                        onChange={(e) => {
                          const next = [...extracted.topics];
                          next[idx] = { ...topic, name: e.target.value };
                          setExtracted({ ...extracted, topics: next });
                        }}
                        className="flex-1 min-w-[180px] px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                      />
                      <select
                        value={topic.difficulty}
                        onChange={(e) => {
                          const next = [...extracted.topics];
                          next[idx] = {
                            ...topic,
                            difficulty: e.target.value as Difficulty,
                          };
                          setExtracted({ ...extracted, topics: next });
                        }}
                        className="px-2 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-800 dark:text-slate-200"
                      >
                        <option value="Easy">Easy</option>
                        <option value="Medium">Medium</option>
                        <option value="Hard">Hard</option>
                      </select>
                      <input
                        type="number"
                        min={0.5}
                        max={12}
                        step={0.5}
                        value={topic.estimatedHours}
                        onChange={(e) => {
                          const next = [...extracted.topics];
                          next[idx] = {
                            ...topic,
                            estimatedHours: Number(e.target.value) || 0.5,
                          };
                          setExtracted({ ...extracted, topics: next });
                        }}
                        className="w-16 px-2 py-1.5 text-xs font-mono-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = extracted.topics.filter((_, i) => i !== idx);
                          setExtracted({ ...extracted, topics: next });
                        }}
                        aria-label="Remove extracted topic"
                        className="p-1.5 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
          >
            Cancel
          </button>

          {!extracted ? (
            <button
              type="submit"
              form="syllabus-extract-form"
              disabled={loading || rawText.trim().length < 5}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 disabled:opacity-50 rounded-lg shadow-xs transition-all"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{loading ? "Extracting Topics..." : "Extract with Gemini"}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={extracted.topics.length === 0}
              onClick={handleConfirmImport}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 disabled:opacity-50 rounded-lg shadow-xs transition-all"
            >
              <span>Import Subject &amp; Topics</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
