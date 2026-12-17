import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, HelpCircle, X, XCircle } from "lucide-react";
import type { QuizQuestion, Subject, Topic } from "../types";
import { formatReadableDate } from "../utils/dates";
import { generateRuleBasedQuiz } from "../utils/fallback";

interface ReadinessQuizModalProps {
  subject: Subject;
  topic: Topic;
  onClose: () => void;
  onFallbackNotice: () => void;
  onQuizStarted: (subjectId: string, topicId: string) => void;
  onQuizCompleted: (
    subjectId: string,
    topicId: string,
    score: number,
    totalQuestions: number
  ) => { insertedDate: string | null };
}

export function ReadinessQuizModal({
  subject,
  topic,
  onClose,
  onFallbackNotice,
  onQuizStarted,
  onQuizCompleted,
}: ReadinessQuizModalProps) {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submittedScore, setSubmittedScore] = useState<number | null>(null);
  const [insertedDate, setInsertedDate] = useState<string | null>(null);

  const loadQuiz = async () => {
    setLoading(true);
    setAnswers({});
    setSubmittedScore(null);
    setInsertedDate(null);

    try {
      const response = await fetch("/api/quiz/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          subjectName: subject.name,
          topicName: topic.name,
          difficulty: topic.difficulty,
        }),
      });

      const data = (await response.json()) as {
        questions?: QuizQuestion[];
        error?: string;
      };

      if (!response.ok || !data.questions || data.questions.length < 3) {
        throw new Error(data.error || "API unavailable");
      }

      setQuestions(data.questions);
    } catch {
      const localQuestions = generateRuleBasedQuiz(
        subject.name,
        topic.name,
        topic.difficulty
      );
      setQuestions(localQuestions);
      onFallbackNotice();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuiz();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subject.id, topic.id]);

  const allAnswered =
    questions.length === 3 &&
    Object.keys(answers).length === questions.length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!allAnswered || submittedScore !== null) return;

    let score = 0;
    questions.forEach((q, idx) => {
      if (answers[idx] === q.correctIndex) {
        score += 1;
      }
    });

    setSubmittedScore(score);
    const result = onQuizCompleted(
      subject.id,
      topic.id,
      score,
      questions.length
    );
    setInsertedDate(result.insertedDate);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quiz-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 dark:bg-black/70 p-4 backdrop-blur-xs"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{subject.name}</span>
              <span aria-hidden="true">·</span>
              <span>{topic.difficulty}</span>
              <span aria-hidden="true">·</span>
              <span>3-Question Readiness Quiz</span>
            </div>
            <h2
              id="quiz-modal-title"
              className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-1"
            >
              {topic.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quiz modal"
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {loading ? (
            <div className="py-10 text-center space-y-3">
              <HelpCircle className="w-7 h-7 text-indigo-600 dark:text-indigo-400 mx-auto animate-pulse" />
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Generating 3 diagnostic questions with Gemini...
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tailored to {topic.name} ({topic.difficulty})
              </p>
            </div>
          ) : (
            <form id="readiness-quiz-form" onSubmit={handleSubmit} className="space-y-6">
              {submittedScore !== null && (
                <div
                  className={`p-4 rounded-xl border ${
                    submittedScore < 2
                      ? "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-950 dark:text-rose-100"
                      : "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {submittedScore < 2 ? (
                      <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1">
                      <p className="text-sm font-semibold">
                        Score:{" "}
                        <span className="font-mono-nums">
                          {submittedScore} / {questions.length} (
                          {Math.round((submittedScore / questions.length) * 100)}%)
                        </span>{" "}
                        {submittedScore < 2
                          ? "— Topic Priority Upgraded to High"
                          : submittedScore === questions.length
                          ? "— Topic Mastery Achieved (+100 Focus XP)"
                          : "— Readiness Confirmed (+100 Focus XP)"}
                      </p>
                      <p className="text-xs font-mono-nums">
                        Correct answers: <strong>{submittedScore}</strong> · Incorrect answers:{" "}
                        <strong>{questions.length - submittedScore}</strong> · Quiz Status:{" "}
                        <strong>Completed</strong>
                      </p>
                      {submittedScore < 2 ? (
                        <p className="text-xs mt-1 leading-relaxed">
                          Because your score is below 2/3, AdaptPlan automatically
                          upgraded <strong>{topic.name}</strong> to{" "}
                          <strong>High priority</strong>, flagged it as{" "}
                          <strong>Needs Extra Practice</strong>, and inserted an
                          extra <strong>1-hour revision block</strong>
                          {insertedDate
                            ? ` on ${formatReadableDate(insertedDate)}.`
                            : " into your upcoming plan."}
                        </p>
                      ) : submittedScore === questions.length ? (
                        <p className="text-xs mt-1">
                          Perfect score! Topic mastery for {topic.name} has been updated to Completed.
                        </p>
                      ) : (
                        <p className="text-xs mt-1">
                          Strong conceptual grasp on {topic.name}. Your study allocation remains on track.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {questions.map((q, qIdx) => {
                const selected = answers[qIdx];
                const isSubmitted = submittedScore !== null;

                return (
                  <div
                    key={qIdx}
                    className="pb-5 border-b border-slate-200 dark:border-slate-800 last:border-b-0 last:pb-0"
                  >
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
                      <span className="font-mono-nums text-slate-500 dark:text-slate-400 mr-1.5">
                        0{qIdx + 1}.
                      </span>
                      {q.question}
                    </p>

                    <div className="space-y-2">
                      {q.options.map((opt, optIdx) => {
                        const isSelected = selected === optIdx;
                        const isCorrect = q.correctIndex === optIdx;

                        let borderClass =
                          "border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/40 hover:bg-slate-50 dark:hover:bg-slate-800";
                        if (isSubmitted) {
                          if (isCorrect) {
                            borderClass =
                              "border-emerald-300 dark:border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/40";
                          } else if (isSelected && !isCorrect) {
                            borderClass =
                              "border-rose-300 dark:border-rose-700 bg-rose-50/70 dark:bg-rose-950/40";
                          }
                        } else if (isSelected) {
                          borderClass =
                            "border-indigo-600 dark:border-indigo-400 bg-indigo-50/60 dark:bg-indigo-950/40";
                        }

                        return (
                          <label
                            key={optIdx}
                            className={`flex items-start gap-3 p-3 border rounded-lg cursor-pointer transition-colors ${borderClass}`}
                          >
                            <input
                              type="radio"
                              name={`question-${qIdx}`}
                              value={optIdx}
                              disabled={isSubmitted}
                              checked={isSelected}
                              onChange={() => {
                                if (Object.keys(answers).length === 0) {
                                  onQuizStarted(subject.id, topic.id);
                                }
                                setAnswers((prev) => ({
                                  ...prev,
                                  [qIdx]: optIdx,
                                }));
                              }}
                              className="mt-0.5 accent-indigo-600"
                            />
                            <span className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 flex-1">
                              {opt}
                            </span>
                            {isSubmitted && isCorrect && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                            )}
                            {isSubmitted && isSelected && !isCorrect && (
                              <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                            )}
                          </label>
                        );
                      })}
                    </div>

                    {isSubmitted && q.explanation && (
                      <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2">
                        <strong className="text-slate-800 dark:text-slate-100">
                          Explanation:
                        </strong>{" "}
                        {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </form>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
          >
            {submittedScore !== null ? "Done" : "Cancel"}
          </button>

          {!loading && submittedScore === null ? (
            <button
              type="submit"
              form="readiness-quiz-form"
              disabled={!allAnswered}
              className="px-4 py-2 text-xs font-medium text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 disabled:opacity-50 rounded-lg transition-all"
            >
              Submit Quiz
            </button>
          ) : !loading && submittedScore !== null ? (
            <button
              type="button"
              onClick={loadQuiz}
              className="px-4 py-2 text-xs font-medium text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 rounded-lg transition-all"
            >
              Retake Quiz
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
