import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = "gemini-4-hydrogen";

function createAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 12000,
      headers: { "User-Agent": "aistudio-build" },
    },
  });
}

async function callWithRetry<T>(fn: () => Promise<T>, maxRetries = 1): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status =
        typeof err === "object" && err !== null && "status" in err
          ? Number((err as { status?: number }).status)
          : 0;
      const retryable = status === 429 || status >= 500 || status === 0;
      if (!retryable || attempt === maxRetries) {
        throw err;
      }
      const delayMs = 400 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

function formatApiError(err: unknown): { status: number; message: string } {
  const status =
    typeof err === "object" && err !== null && "status" in err
      ? Number((err as { status?: number }).status)
      : 500;
  const rawMessage =
    err instanceof Error ? err.message : "Unexpected Gemini API error";

  if (status === 400 || rawMessage.includes("API_KEY_INVALID")) {
    return {
      status: 400,
      message:
        "Invalid Gemini API key or request format. Please check your GEMINI_API_KEY in Settings > Secrets.",
    };
  }
  if (status === 403 || rawMessage.includes("PERMISSION_DENIED")) {
    return {
      status: 403,
      message:
        "Permission denied by Gemini API. Please verify your GEMINI_API_KEY in Settings > Secrets.",
    };
  }
  if (status === 429 || rawMessage.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      message:
        "Gemini API rate limit reached. Please wait a moment and try again.",
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMessage,
  };
}

interface TopicInput {
  id: string;
  name: string;
  difficulty: "Easy" | "Medium" | "Hard";
  estimatedHours: number;
  remainingHours?: number;
  priority: "Normal" | "High";
  status: "Pending" | "Completed" | "Needs Extra Practice";
}

interface SubjectInput {
  id: string;
  name: string;
  examDate: string;
  topics: TopicInput[];
}

interface DaySlotInput {
  date: string;
  dayName: string;
  isWeekend: boolean;
  maxHours: number;
}

interface GeneratedSessionRaw {
  date: string;
  subjectId: string;
  topicId: string;
  hours: number;
  sessionType: string;
  focusNote: string;
}

const SCHEDULE_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    sessions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          date: {
            type: "string",
            description: "YYYY-MM-DD date chosen from the available day slots.",
          },
          subjectId: {
            type: "string",
            description: "Exact id of the subject from the input.",
          },
          topicId: {
            type: "string",
            description: "Exact id of the topic from the input.",
          },
          hours: {
            type: "number",
            description: "Duration in hours (in 0.5 increments, e.g., 1, 1.5, 2).",
          },
          sessionType: {
            type: "string",
            description: "One of: Deep Study, Spaced Review, Extra Practice.",
          },
          focusNote: {
            type: "string",
            description:
              "Short, specific study objective for this session (max 90 chars).",
          },
        },
        required: [
          "date",
          "subjectId",
          "topicId",
          "hours",
          "sessionType",
          "focusNote",
        ],
      },
    },
    strategySummary: {
      type: "string",
      description:
        "1-2 sentence summary explaining how exams, difficulties, and spaced repetition were prioritized.",
    },
  },
  required: ["sessions", "strategySummary"],
};

function sanitizeScheduleSessions(
  rawSessions: GeneratedSessionRaw[],
  subjects: SubjectInput[],
  daySlots: DaySlotInput[]
) {
  const validDates = new Map(daySlots.map((d) => [d.date, d.maxHours]));
  const topicLookup = new Map<
    string,
    { subjectId: string; examDate: string; topic: TopicInput }
  >();
  for (const s of subjects) {
    for (const t of s.topics) {
      topicLookup.set(`${s.id}::${t.id}`, {
        subjectId: s.id,
        examDate: s.examDate,
        topic: t,
      });
    }
  }

  const dailyUsed = new Map<string, number>();
  const topicUsed = new Map<string, number>();
  const cleaned: Array<{
    date: string;
    subjectId: string;
    topicId: string;
    hours: number;
    sessionType: "Deep Study" | "Spaced Review" | "Extra Practice";
    focusNote: string;
  }> = [];

  for (const item of rawSessions) {
    const meta = topicLookup.get(`${item.subjectId}::${item.topicId}`);
    if (!meta) continue;
    if (meta.topic.status === "Completed") continue;
    if (!validDates.has(item.date)) continue;
    if (item.date >= meta.examDate) continue;

    const topicLimit = meta.topic.remainingHours ?? meta.topic.estimatedHours;
    const topicAlreadyScheduled = topicUsed.get(item.topicId) ?? 0;
    const topicRemainingCap = Math.max(0, topicLimit - topicAlreadyScheduled);
    if (topicRemainingCap < 0.5) continue;

    const maxForDay = validDates.get(item.date) ?? 0;
    const used = dailyUsed.get(item.date) ?? 0;
    const remainingCap = Math.max(0, maxForDay - used);
    if (remainingCap < 0.5) continue;

    let roundedHours = Math.round(Number(item.hours) * 2) / 2;
    if (!Number.isFinite(roundedHours) || roundedHours < 0.5) {
      roundedHours = 1;
    }
    roundedHours = Math.min(roundedHours, remainingCap, topicRemainingCap);
    if (roundedHours < 0.5) continue;

    dailyUsed.set(item.date, used + roundedHours);
    topicUsed.set(item.topicId, topicAlreadyScheduled + roundedHours);

    const normalizedType =
      item.sessionType === "Spaced Review" ||
      item.sessionType === "Extra Practice"
        ? item.sessionType
        : "Deep Study";

    cleaned.push({
      date: item.date,
      subjectId: item.subjectId,
      topicId: item.topicId,
      hours: roundedHours,
      sessionType: normalizedType,
      focusNote: String(item.focusNote || "Focused topic revision").slice(
        0,
        120
      ),
    });
  }

  return cleaned;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.post("/api/schedule/generate", async (req, res) => {
    try {
      const ai = createAiClient();
      if (!ai) {
        res.status(500).json({
          error:
            "GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.",
        });
        return;
      }

      const { subjects, availability, startDate, daySlots } = req.body as {
        subjects: SubjectInput[];
        availability: { weekdayHours: number; weekendHours: number };
        startDate: string;
        daySlots: DaySlotInput[];
      };

      if (!Array.isArray(subjects) || !Array.isArray(daySlots)) {
        res.status(400).json({ error: "Invalid schedule payload." });
        return;
      }

      const activeTopicsPayload = subjects.map((s) => ({
        id: s.id,
        name: s.name,
        examDate: s.examDate,
        topics: s.topics
          .filter((t) => t.status !== "Completed")
          .map((t) => ({
            id: t.id,
            name: t.name,
            difficulty: t.difficulty,
            priority: t.priority,
            status: t.status,
            requiredHours: t.remainingHours ?? t.estimatedHours,
          })),
      }));

      const prompt = `Generate a realistic, day-by-day academic revision schedule starting on ${startDate}.

DAILY CAPACITY CONSTRAINTS (MUST NEVER EXCEED maxHours ON ANY DATE):
${JSON.stringify(daySlots, null, 2)}

Weekly policy: ${availability.weekdayHours}h/weekday, ${availability.weekendHours}h/weekend.

SUBJECTS & INCOMPLETE TOPICS TO SCHEDULE:
${JSON.stringify(activeTopicsPayload, null, 2)}

SCHEDULING RULES:
1. Only schedule on dates strictly BEFORE each subject's examDate (date < examDate).
2. Never exceed a day's maxHours across all sessions scheduled on that date.
3. Prioritize: (a) closest examDate first, (b) High priority and "Needs Extra Practice" topics, (c) Hard difficulty topics.
4. Use spaced repetition: for topics requiring >= 3 hours, split across 2 or more separate days (e.g., an initial Deep Study block and a later Spaced Review block closer to the exam).
5. Use exact subjectId, topicId, and date strings from the provided JSON. Allocate hours in 0.5-hour increments (e.g., 1, 1.5, 2, 2.5).
6. If total required hours before an exam exceed available hours before that exam, fill the available capacity up to maxHours prioritizing High priority and closest exam topics without exceeding maxHours.`;

      const interaction = await callWithRetry(() =>
        ai.interactions.create({
          model: MODEL_NAME,
          input: prompt,
          system_instruction:
            "You are an expert academic study planner. Output strictly valid JSON matching the requested schema.",
          generation_config: { thinking_level: "low" },
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: SCHEDULE_RESPONSE_SCHEMA,
          },
        })
      );

      const rawText = interaction.output_text?.trim() || "{}";
      const parsed = JSON.parse(rawText) as {
        sessions?: GeneratedSessionRaw[];
        strategySummary?: string;
      };

      const sessions = sanitizeScheduleSessions(
        parsed.sessions ?? [],
        subjects,
        daySlots
      );

      res.json({
        sessions,
        strategySummary:
          parsed.strategySummary ||
          "Prioritized earliest exam dates, high-difficulty topics, and spaced repetition within your daily hour limits.",
      });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/schedule/recalculate", async (req, res) => {
    try {
      const ai = createAiClient();
      if (!ai) {
        res.status(500).json({
          error:
            "GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.",
        });
        return;
      }

      const {
        subjects,
        remainingDaySlots,
        missedHoursSummary,
        existingCompletedHoursByTopic,
      } = req.body as {
        subjects: SubjectInput[];
        remainingDaySlots: DaySlotInput[];
        missedHoursSummary: Array<{
          topicName: string;
          subjectName: string;
          missedHours: number;
        }>;
        existingCompletedHoursByTopic: Record<string, number>;
      };

      if (!Array.isArray(subjects) || !Array.isArray(remainingDaySlots)) {
        res.status(400).json({ error: "Invalid recalculation payload." });
        return;
      }

      const tasksToReschedule = subjects.map((s) => ({
        id: s.id,
        name: s.name,
        examDate: s.examDate,
        topics: s.topics
          .filter((t) => t.status !== "Completed")
          .map((t) => {
            const done = existingCompletedHoursByTopic[t.id] ?? 0;
            const remaining = Math.max(
              0,
              Math.round((t.estimatedHours - done) * 2) / 2
            );
            return {
              id: t.id,
              name: t.name,
              difficulty: t.difficulty,
              priority: t.priority,
              status: t.status,
              remainingHours: remaining,
            };
          })
          .filter((t) => t.remainingHours >= 0.5),
      }));

      const prompt = `Recalculate and redistribute all incomplete and missed revision tasks across the remaining available days.

REMAINING AVAILABLE DAY SLOTS (STRICT maxHours CAP PER DAY):
${JSON.stringify(remainingDaySlots, null, 2)}

MISSED / UNCOMPLETED SESSIONS TO RECOVER:
${JSON.stringify(missedHoursSummary, null, 2)}

REMAINING TOPIC WORKLOAD:
${JSON.stringify(tasksToReschedule, null, 2)}

RULES:
1. Redistribute all incomplete/missed topic hours across remainingDaySlots strictly BEFORE each subject's examDate (date < examDate).
2. NEVER exceed maxHours on any single day.
3. Prioritize High priority topics, "Needs Extra Practice" topics, and subjects with the nearest examDate.
4. Break large topics into 1h–2.5h spaced blocks across multiple days where possible.
5. Use exact subjectId, topicId, and date strings.`;

      const interaction = await callWithRetry(() =>
        ai.interactions.create({
          model: MODEL_NAME,
          input: prompt,
          system_instruction:
            "You are an adaptive academic rescheduling engine. Rebalance missed and pending study blocks without exceeding daily limits.",
          generation_config: { thinking_level: "low" },
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: SCHEDULE_RESPONSE_SCHEMA,
          },
        })
      );

      const rawText = interaction.output_text?.trim() || "{}";
      const parsed = JSON.parse(rawText) as {
        sessions?: GeneratedSessionRaw[];
        strategySummary?: string;
      };

      const sessions = sanitizeScheduleSessions(
        parsed.sessions ?? [],
        subjects,
        remainingDaySlots
      );

      res.json({
        sessions,
        strategySummary:
          parsed.strategySummary ||
          "Redistributed incomplete and missed tasks across remaining days within daily capacity limits.",
      });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/quiz/generate", async (req, res) => {
    try {
      const ai = createAiClient();
      if (!ai) {
        res.status(500).json({
          error:
            "GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.",
        });
        return;
      }

      const { subjectName, topicName, difficulty } = req.body as {
        subjectName: string;
        topicName: string;
        difficulty: string;
      };

      if (!subjectName || !topicName) {
        res
          .status(400)
          .json({ error: "subjectName and topicName are required." });
        return;
      }

      const quizSchema = {
        type: "object",
        properties: {
          questions: {
            type: "array",
            items: {
              type: "object",
              properties: {
                question: {
                  type: "string",
                  description: "Clear exam-level multiple-choice question.",
                },
                options: {
                  type: "array",
                  items: { type: "string" },
                  description: "Exactly 4 distinct answer choices.",
                },
                correctIndex: {
                  type: "integer",
                  description: "0-based index (0 to 3) of the correct choice.",
                },
                explanation: {
                  type: "string",
                  description:
                    "Concise 1-2 sentence explanation of the correct answer.",
                },
              },
              required: ["question", "options", "correctIndex", "explanation"],
            },
          },
        },
        required: ["questions"],
      };

      const prompt = `Create a 3-question Readiness Quiz for an undergraduate exam on:
Subject: ${subjectName}
Topic: ${topicName}
Difficulty Level: ${difficulty}

Requirements:
- Generate EXACTLY 3 challenging, realistic university exam-style multiple-choice questions testing core conceptual mastery and edge cases.
- Each question must have EXACTLY 4 options.
- Include accurate correctIndex (0, 1, 2, or 3) and a concise explanation.`;

      const interaction = await callWithRetry(() =>
        ai.interactions.create({
          model: MODEL_NAME,
          input: prompt,
          system_instruction:
            "You are a university computer science and mathematics examiner creating crisp 3-question diagnostic quizzes.",
          generation_config: { thinking_level: "low" },
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: quizSchema,
          },
        })
      );

      const rawText = interaction.output_text?.trim() || "{}";
      const parsed = JSON.parse(rawText) as {
        questions?: Array<{
          question: string;
          options: string[];
          correctIndex: number;
          explanation: string;
        }>;
      };

      const questions = (parsed.questions ?? []).slice(0, 3).map((q) => ({
        question: String(q.question),
        options: Array.isArray(q.options) ? q.options.slice(0, 4) : [],
        correctIndex: Math.max(0, Math.min(3, Number(q.correctIndex) || 0)),
        explanation: String(q.explanation || ""),
      }));

      if (questions.length < 3) {
        res.status(502).json({
          error: "Gemini returned an incomplete quiz. Please try again.",
        });
        return;
      }

      res.json({ questions });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/syllabus/parse", async (req, res) => {
    try {
      const ai = createAiClient();
      if (!ai) {
        res.status(500).json({
          error:
            "GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.",
        });
        return;
      }

      const { rawText, subjectNameHint } = req.body as {
        rawText: string;
        subjectNameHint?: string;
      };

      if (!rawText || typeof rawText !== "string" || rawText.trim().length < 5) {
        res.status(400).json({
          error: "Please paste at least a short syllabus outline to extract.",
        });
        return;
      }

      const syllabusSchema = {
        type: "object",
        properties: {
          subjectName: {
            type: "string",
            description:
              "Clean, concise academic subject title inferred from the syllabus.",
          },
          topics: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: {
                  type: "string",
                  description: "Concise, well-formatted syllabus topic name.",
                },
                difficulty: {
                  type: "string",
                  description: "One of: Easy, Medium, Hard.",
                },
                estimatedHours: {
                  type: "number",
                  description:
                    "Estimated exam revision hours (in 0.5 increments, between 1.0 and 8.0).",
                },
              },
              required: ["name", "difficulty", "estimatedHours"],
            },
          },
        },
        required: ["subjectName", "topics"],
      };

      const prompt = `Extract a clean, structured list of study topics from the raw syllabus text below.
${subjectNameHint ? `Preferred subject name hint: "${subjectNameHint}".` : ""}

RAW SYLLABUS TEXT:
${rawText.slice(0, 6000)}

INSTRUCTIONS:
- Group fragmented bullets or sub-points into 3 to 8 coherent exam revision topics.
- Assign each topic a realistic difficulty ("Easy", "Medium", or "Hard") and estimatedHours (0.5 increments between 1.0 and 6.0).
- Return strictly valid JSON matching the schema.`;

      const interaction = await callWithRetry(() =>
        ai.interactions.create({
          model: MODEL_NAME,
          input: prompt,
          system_instruction:
            "You are an academic curriculum parser. Convert messy course syllabi into clean, structured revision topics with realistic study hour estimates.",
          generation_config: { thinking_level: "low" },
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: syllabusSchema,
          },
        })
      );

      const rawOutput = interaction.output_text?.trim() || "{}";
      const parsed = JSON.parse(rawOutput) as {
        subjectName?: string;
        topics?: Array<{
          name: string;
          difficulty: string;
          estimatedHours: number;
        }>;
      };

      const cleanedTopics = (parsed.topics ?? [])
        .filter((t) => t && typeof t.name === "string" && t.name.trim())
        .slice(0, 12)
        .map((t) => {
          const diff =
            t.difficulty === "Easy" || t.difficulty === "Hard"
              ? t.difficulty
              : "Medium";
          const hrs = Math.max(
            0.5,
            Math.min(8, Math.round((Number(t.estimatedHours) || 2.5) * 2) / 2)
          );
          return {
            name: t.name.trim().slice(0, 120),
            difficulty: diff as "Easy" | "Medium" | "Hard",
            estimatedHours: hrs,
          };
        });

      if (cleanedTopics.length === 0) {
        res.status(422).json({
          error:
            "Could not extract clear study topics from the pasted text. Try including bullet points or topic names.",
        });
        return;
      }

      res.json({
        subjectName:
          (subjectNameHint && subjectNameHint.trim()) ||
          parsed.subjectName?.trim() ||
          "Imported Course",
        topics: cleanedTopics,
      });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      const indexFile = path.join(distPath, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build not found. Run npm run build first.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AdaptPlan server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
