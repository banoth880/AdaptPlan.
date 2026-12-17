import type {
  Availability,
  Difficulty,
  QuizQuestion,
  SessionType,
  Subject,
} from "../types";

export interface FallbackSessionDraft {
  date: string;
  subjectId: string;
  topicId: string;
  hours: number;
  sessionType: SessionType;
  focusNote: string;
}

export interface DaySlot {
  date: string;
  dayName: string;
  isWeekend: boolean;
  maxHours: number;
}

function difficultyRank(diff: Difficulty): number {
  if (diff === "Hard") return 3;
  if (diff === "Medium") return 2;
  return 1;
}

export function generateRuleBasedSchedule(
  subjects: Subject[],
  _availability: Availability,
  daySlots: DaySlot[],
  completedHoursByTopic: Record<string, number> = {}
): {
  sessions: FallbackSessionDraft[];
  unscheduledTopics: string[];
  strategySummary: string;
} {
  const remainingByDate = new Map<string, number>();
  for (const slot of daySlots) {
    remainingByDate.set(slot.date, slot.maxHours);
  }

  interface TopicTask {
    subjectId: string;
    subjectName: string;
    examDate: string;
    topicId: string;
    topicName: string;
    difficulty: Difficulty;
    priorityHigh: boolean;
    needsExtra: boolean;
    hoursRemaining: number;
  }

  const tasks: TopicTask[] = [];
  for (const s of subjects) {
    for (const t of s.topics) {
      if (t.status === "Completed") continue;
      const done = completedHoursByTopic[t.id] ?? 0;
      const rem = Math.max(0, Math.round((t.estimatedHours - done) * 2) / 2);
      if (rem < 0.5) continue;
      tasks.push({
        subjectId: s.id,
        subjectName: s.name,
        examDate: s.examDate,
        topicId: t.id,
        topicName: t.name,
        difficulty: t.difficulty,
        priorityHigh: t.priority === "High",
        needsExtra: t.status === "Needs Extra Practice",
        hoursRemaining: rem,
      });
    }
  }

  // Earliest deadline first, then High priority, Needs Extra Practice, Hardest difficulty
  tasks.sort((a, b) => {
    if (a.examDate !== b.examDate) return a.examDate.localeCompare(b.examDate);
    if (a.priorityHigh !== b.priorityHigh) return a.priorityHigh ? -1 : 1;
    if (a.needsExtra !== b.needsExtra) return a.needsExtra ? -1 : 1;
    return difficultyRank(b.difficulty) - difficultyRank(a.difficulty);
  });

  const sessions: FallbackSessionDraft[] = [];

  const unscheduledTopics: string[] = [];

  for (const task of tasks) {
    const eligibleSlots = daySlots.filter((d) => d.date < task.examDate);
    if (eligibleSlots.length === 0) {
      unscheduledTopics.push(`${task.topicName} (${task.hoursRemaining}h)`);
      continue;
    }

    // Split larger topics into spaced chunks for spaced repetition
    const chunks: Array<{ hours: number; type: SessionType; note: string }> = [];
    let left = task.hoursRemaining;
    let chunkIdx = 0;

    while (left > 0) {
      const size =
        left >= 3.5 ? 2.0 : left >= 2.5 ? 1.5 : Math.min(2.0, left);
      const roundedSize = Math.round(size * 2) / 2;
      const sessionType: SessionType =
        task.needsExtra && chunkIdx === 0
          ? "Extra Practice"
          : chunkIdx === 0
          ? "Deep Study"
          : "Spaced Review";

      const note =
        sessionType === "Extra Practice"
          ? `Targeted problem drills & weak-spot review on ${task.topicName}`
          : sessionType === "Deep Study"
          ? `Core theory synthesis & worked examples for ${task.topicName}`
          : `Spaced recall & timed past-paper questions on ${task.topicName}`;

      chunks.push({ hours: roundedSize, type: sessionType, note });
      left = Math.round((left - roundedSize) * 2) / 2;
      chunkIdx += 1;
    }

    let scheduledForTask = 0;
    let lastUsedSlotIdx = -2;
    for (const chunk of chunks) {
      let need = chunk.hours;

      // Prefer at least 1 day gap for Spaced Review when possible
      const preferredStartIdx =
        chunk.type === "Spaced Review" && lastUsedSlotIdx + 2 < eligibleSlots.length
          ? lastUsedSlotIdx + 2
          : Math.max(0, lastUsedSlotIdx + 1);

      const orderedIndices: number[] = [];
      for (let i = preferredStartIdx; i < eligibleSlots.length; i++) {
        orderedIndices.push(i);
      }
      for (let i = 0; i < preferredStartIdx; i++) {
        orderedIndices.push(i);
      }

      for (const idx of orderedIndices) {
        if (need <= 0) break;
        const slot = eligibleSlots[idx];
        const capLeft = remainingByDate.get(slot.date) ?? 0;
        if (capLeft < 0.5) continue;

        const alloc = Math.round(Math.min(need, capLeft) * 2) / 2;
        if (alloc < 0.5) continue;

        remainingByDate.set(
          slot.date,
          Math.round((capLeft - alloc) * 2) / 2
        );
        need = Math.round((need - alloc) * 2) / 2;
        scheduledForTask = Math.round((scheduledForTask + alloc) * 2) / 2;
        lastUsedSlotIdx = idx;

        sessions.push({
          date: slot.date,
          subjectId: task.subjectId,
          topicId: task.topicId,
          hours: alloc,
          sessionType: chunk.type,
          focusNote: chunk.note,
        });
      }
    }

    const shortfall = Math.round((task.hoursRemaining - scheduledForTask) * 2) / 2;
    if (shortfall > 0) {
      unscheduledTopics.push(`${task.topicName} (${shortfall}h unscheduled)`);
    }
  }

  sessions.sort((a, b) => a.date.localeCompare(b.date));

  return {
    sessions,
    unscheduledTopics,
    strategySummary:
      unscheduledTopics.length > 0
        ? `Scheduled highest-priority blocks up to daily limits; ${unscheduledTopics.length} topic(s) exceed remaining capacity before exams.`
        : "Prioritized closest exam deadlines, High-priority and Hard topics first, with spaced repetition blocks within daily hour caps.",
  };
}

export function parseRuleBasedSyllabus(
  rawText: string,
  subjectNameHint?: string
): {
  subjectName: string;
  topics: Array<{
    name: string;
    difficulty: Difficulty;
    estimatedHours: number;
  }>;
} {
  const lines = rawText
    .split(/\r?\n|;/)
    .map((l) => l.trim())
    .filter((l) => l.length > 2);

  let inferredSubject = subjectNameHint?.trim() || "";
  const topicLines: string[] = [];

  lines.forEach((line, idx) => {
    const cleaned = line
      .replace(/^[-*•\u2022]+\s*/, "")
      .replace(/^(?:week|module|unit|chapter|lecture|topic)\s*\d+[\s:.\-–—]*/i, "")
      .replace(/^\d+[.)]\s*/, "")
      .trim();

    if (!cleaned) return;

    if (
      idx === 0 &&
      !inferredSubject &&
      lines.length > 2 &&
      !line.match(/^[-*•\d]|^(?:week|module|unit)/i) &&
      cleaned.length <= 55
    ) {
      inferredSubject = cleaned.replace(/[:\-–]+$/, "").trim();
      return;
    }

    topicLines.push(cleaned);
  });

  const hardKeywords =
    /proof|theorem|dynamic|virtual|deadlock|concurrency|semaphore|mutex|polynomial|recurrence|algorithm|compiler|distributed|kernel|graph|tree|optimiz|protocol|crypt|eigen|integral|calculus|automata/i;
  const easyKeywords =
    /intro|overview|basic|fundamental|history|terminology|summary|setup|counting|notation|review/i;

  const uniqueNames = new Set<string>();
  const topics: Array<{
    name: string;
    difficulty: Difficulty;
    estimatedHours: number;
  }> = [];

  for (const rawName of topicLines) {
    const trimmed = rawName.slice(0, 110);
    const key = trimmed.toLowerCase();
    if (uniqueNames.has(key)) continue;
    uniqueNames.add(key);

    let difficulty: Difficulty = "Medium";
    let estimatedHours = 3.0;

    if (hardKeywords.test(trimmed)) {
      difficulty = "Hard";
      estimatedHours = 4.0;
    } else if (easyKeywords.test(trimmed)) {
      difficulty = "Easy";
      estimatedHours = 2.0;
    }

    topics.push({
      name: trimmed,
      difficulty,
      estimatedHours,
    });

    if (topics.length >= 8) break;
  }

  if (topics.length === 0) {
    const fallbackChunks = rawText
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 2)
      .slice(0, 6);
    if (fallbackChunks.length > 0) {
      for (const chunk of fallbackChunks) {
        topics.push({
          name: chunk.slice(0, 100),
          difficulty: "Medium",
          estimatedHours: 2.5,
        });
      }
    } else {
      topics.push({
        name: rawText.trim().slice(0, 90) || "Core Syllabus Foundations",
        difficulty: "Medium",
        estimatedHours: 3.0,
      });
    }
  }

  return {
    subjectName: inferredSubject || "Imported Course",
    topics,
  };
}

interface QuizBankEntry {
  keywords: RegExp;
  questions: QuizQuestion[];
}

const CS_MATH_QUIZ_BANK: QuizBankEntry[] = [
  {
    keywords: /avl|red-black|balanced tree|binary tree|bst/i,
    questions: [
      {
        question:
          "What is the maximum possible height difference between the left and right subtrees of any node in a valid AVL tree?",
        options: ["0", "1", "2", "log2(n)"],
        correctIndex: 1,
        explanation:
          "By the AVL balance invariant, every node's balance factor (height(left) - height(right)) must remain in {-1, 0, +1}.",
      },
      {
        question:
          "Which rotation sequence restores AVL balance when a new node is inserted into the right subtree of a left child (LR imbalance)?",
        options: [
          "Single right rotation at the unbalanced root",
          "Left rotation on the left child, followed by right rotation on the root",
          "Right rotation on the left child, followed by left rotation on the root",
          "Two consecutive left rotations at the root",
        ],
        correctIndex: 1,
        explanation:
          "An LR case first converts into an LL shape via a left rotation on the left child, then fixes the LL imbalance with a right rotation on the root.",
      },
      {
        question:
          "In a Red-Black tree with n internal nodes, what is the worst-case time complexity of search, insert, and delete?",
        options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
        correctIndex: 1,
        explanation:
          "The black-height invariant guarantees the tree height is at most 2*log2(n + 1), ensuring O(log n) worst-case operations.",
      },
    ],
  },
  {
    keywords: /dijkstra|shortest path|bellman|mst|spanning|union-find|graph/i,
    questions: [
      {
        question:
          "Under what edge-weight condition can Dijkstra's greedy algorithm produce an incorrect shortest path?",
        options: [
          "When the graph contains cycles of positive total weight",
          "When the graph has zero-weight edges",
          "When the graph contains negative-weight edges",
          "When the graph is disconnected",
        ],
        correctIndex: 2,
        explanation:
          "Dijkstra assumes once a vertex is extracted with minimum distance, no future path can reduce it—which breaks if negative-weight edges exist.",
      },
      {
        question:
          "Using a binary min-heap for a connected graph with V vertices and E edges, what is the time complexity of Dijkstra's algorithm?",
        options: [
          "O(V^2)",
          "O((V + E) log V)",
          "O(V * E)",
          "O(E log E + V^2)",
        ],
        correctIndex: 1,
        explanation:
          "Each vertex is extracted once (O(V log V)) and each edge triggers at most one decrease-key operation (O(E log V)).",
      },
      {
        question:
          "Why does Kruskal's algorithm pair naturally with Disjoint Set Union (Union-Find) with path compression?",
        options: [
          "To sort edges in linear time",
          "To detect in near-O(1) amortized time whether adding an edge forms a cycle",
          "To compute all-pairs shortest paths simultaneously",
          "To convert directed graphs into DAGs",
        ],
        correctIndex: 1,
        explanation:
          "Union-Find tracks connected components so Kruskal can accept or reject each sorted edge without creating a cycle.",
      },
    ],
  },
  {
    keywords: /dynamic programming|memoization|knapsack|dp/i,
    questions: [
      {
        question:
          "Which two structural properties must a problem exhibit to be solved effectively via Dynamic Programming?",
        options: [
          "Greedy choice property and bipartite structure",
          "Optimal substructure and overlapping subproblems",
          "Monotonicity and strict linearity",
          "Planarity and constant branching factor",
        ],
        correctIndex: 1,
        explanation:
          "DP caches answers to overlapping subproblems and combines optimal sub-solutions via optimal substructure.",
      },
      {
        question:
          "In the 0/1 Knapsack problem with n items and integer capacity W, why is O(nW) considered pseudo-polynomial?",
        options: [
          "Because W can be exponential in the number of bits log2(W) needed to represent it",
          "Because sorting the items takes O(n log n) time",
          "Because it requires floating-point arithmetic",
          "Because recursion depth exceeds n",
        ],
        correctIndex: 0,
        explanation:
          "Input size for capacity W is O(log W) bits, so runtime linear in numeric value W is exponential in input bit-length.",
      },
      {
        question:
          "How does bottom-up tabulation reduce space complexity in 1D/2D DP problems like 0/1 Knapsack?",
        options: [
          "By discarding subproblem base cases",
          "By rolling over only the previous row (or iterating capacity backwards in 1D)",
          "By replacing arrays with hash tables of prime size",
          "By running DFS without visited tracking",
        ],
        correctIndex: 1,
        explanation:
          "Since each row only depends on the previous row, updating a single 1D array in reverse capacity order preserves 0/1 constraints in O(W) space.",
      },
    ],
  },
  {
    keywords: /heap|priority queue/i,
    questions: [
      {
        question:
          "What is the tight worst-case time complexity of building a binary heap from an unsorted array of n elements using bottom-up heapify?",
        options: ["O(n log n)", "O(n)", "O(log n)", "O(n^2)"],
        correctIndex: 1,
        explanation:
          "Bottom-up Floyd's heapify performs few swaps near the leaves, summing to O(n) total work.",
      },
      {
        question:
          "In a 0-indexed array representation of a binary heap, what are the indices of the left and right children of node i?",
        options: [
          "2i and 2i + 1",
          "2i + 1 and 2i + 2",
          "i/2 and i/2 + 1",
          "i + 1 and i + 2",
        ],
        correctIndex: 1,
        explanation:
          "For 0-based indexing, node i has left child at 2i + 1, right child at 2i + 2, and parent at floor((i - 1)/2).",
      },
      {
        question:
          "In a valid max-heap, where can the minimum element be located?",
        options: [
          "Always at index n - 1",
          "Always at the root",
          "At any leaf node",
          "At the left child of the root",
        ],
        correctIndex: 2,
        explanation:
          "A max-heap only guarantees parents >= children, so the smallest value must lie among the leaves, not necessarily the last index.",
      },
    ],
  },
  {
    keywords: /virtual memory|page|tlb|belady|thrashing/i,
    questions: [
      {
        question:
          "Which page replacement algorithm can suffer from Belady's anomaly (more page faults when allocated more physical frames)?",
        options: ["LRU", "Optimal (MIN)", "FIFO", "Clock (Second-Chance with pure LRU)"],
        correctIndex: 2,
        explanation:
          "FIFO does not satisfy the stack inclusion property, so increasing frame count can paradoxically increase page faults.",
      },
      {
        question:
          "Given a TLB hit rate of 90%, TLB lookup time of 10ns, and physical memory access time of 100ns (single-level page table), what is the Effective Access Time?",
        options: ["110ns", "120ns", "190ns", "210ns"],
        correctIndex: 1,
        explanation:
          "EAT = 0.90*(10 + 100) + 0.10*(10 + 100 + 100) = 99 + 21 = 120ns.",
      },
      {
        question:
          "What primarily causes OS thrashing when degree of multiprogramming becomes too high?",
        options: [
          "CPU clock throttling due to thermal limits",
          "The sum of active working sets exceeds available physical frames, causing constant page faults",
          "Disk sectors becoming fragmented inside the swap partition",
          "TLB entries overflowing into L1 instruction cache",
        ],
        correctIndex: 1,
        explanation:
          "When processes lack enough frames for their working sets, they continuously fault and wait on disk paging instead of executing.",
      },
    ],
  },
  {
    keywords: /concurrency|semaphore|deadlock|mutex|lock|sync/i,
    questions: [
      {
        question:
          "Which four Coffman conditions must hold simultaneously for a deadlock to occur?",
        options: [
          "Mutual exclusion, preemption, circular wait, and starvation",
          "Mutual exclusion, hold-and-wait, no preemption, and circular wait",
          "Race condition, priority inversion, hold-and-wait, and livelock",
          "Busy waiting, no preemption, atomic CAS, and circular wait",
        ],
        correctIndex: 1,
        explanation:
          "Breaking any one of the four Coffman conditions (mutual exclusion, hold-and-wait, no preemption, circular wait) prevents deadlock.",
      },
      {
        question:
          "What is the classic deadlock-free lock-ordering fix for the Dining Philosophers problem?",
        options: [
          "Every philosopher picks up their left fork first simultaneously",
          "Impose a global total order on forks so at least one philosopher picks up the lower-numbered fork first",
          "Replace mutexes with non-blocking spinlocks",
          "Use a counting semaphore initialized to N",
        ],
        correctIndex: 1,
        explanation:
          "Total resource ordering eliminates the circular wait condition because cycles in the wait-for graph become impossible.",
      },
      {
        question:
          "Why should condition variable waits (`pthread_cond_wait`) always be placed inside a `while` loop rather than an `if` statement?",
        options: [
          "To prevent compiler optimization of local variables",
          "To re-check the predicate after spurious wakeups or another thread consuming the state before re-acquiring the mutex",
          "Because `if` statements cannot release a mutex atomically",
          "To double the thread scheduling priority",
        ],
        correctIndex: 1,
        explanation:
          "Between signal and mutex re-acquisition (Mesa semantics), or due to spurious wakeups, the awaited condition may no longer hold.",
      },
    ],
  },
  {
    keywords: /scheduling|mlfq|cpu|round robin|sjf/i,
    questions: [
      {
        question:
          "Which non-preemptive CPU scheduling policy minimizes average waiting time for a known batch of jobs?",
        options: [
          "First-Come First-Served (FCFS)",
          "Shortest Job First (SJF)",
          "Round Robin with q = 1ms",
          "Highest Response Ratio Next",
        ],
        correctIndex: 1,
        explanation:
          "By executing shorter jobs before longer ones, SJF provably minimizes average waiting time across all non-preemptive schedules.",
      },
      {
        question:
          "In a Multi-Level Feedback Queue (MLFQ), how is starvation of long-running CPU-bound jobs prevented?",
        options: [
          "By permanently pinning them to the lowest queue",
          "By periodically boosting all jobs back to the highest-priority queue",
          "By disabling time slicing on top queues",
          "By running FCFS on all queues",
        ],
        correctIndex: 1,
        explanation:
          "Periodic priority boosts move starved jobs back up so interactive shifts or long CPU jobs still make guaranteed progress.",
      },
      {
        question:
          "What happens in Round Robin scheduling if the time quantum q is made excessively small compared to context-switch overhead?",
        options: [
          "Throughput increases linearly",
          "CPU utilization drops due to frequent context-switch overhead",
          "It degenerates into FCFS",
          "Short interactive jobs starve",
        ],
        correctIndex: 1,
        explanation:
          "Too small a time quantum causes the OS to spend a large fraction of CPU time saving/restoring registers instead of running user code.",
      },
    ],
  },
  {
    keywords: /file system|inode|journal/i,
    questions: [
      {
        question:
          "In a Unix-style inode, which piece of information is typically NOT stored directly inside the inode itself?",
        options: [
          "File permissions and owner UID",
          "File size and timestamps",
          "The file's human-readable filename",
          "Direct and indirect data block pointers",
        ],
        correctIndex: 2,
        explanation:
          "Filenames are stored inside directory entries mapping names to inode numbers, enabling hard links to share one inode.",
      },
      {
        question:
          "What primary problem does Write-Ahead Logging (journaling) solve in file systems?",
        options: [
          "Eliminating external disk fragmentation",
          "Preserving metadata consistency across sudden crashes without full `fsck` scans",
          "Compressing user data blocks transparently",
          "Increasing sequential read bandwidth",
        ],
        correctIndex: 1,
        explanation:
          "Journaling writes intended metadata updates to a sequential log before applying them in-place, enabling fast crash recovery.",
      },
      {
        question:
          "Why do indexed inodes include single, double, and triple indirect pointers?",
        options: [
          "To keep small files fast via direct pointers while still supporting very large files",
          "To mirror every block three times for RAID-1 redundancy",
          "To store symbolic link targets inline",
          "To bypass the OS page cache",
        ],
        correctIndex: 0,
        explanation:
          "Small files avoid pointer indirection overhead using direct blocks, while multi-level indirect blocks scale capacity exponentially.",
      },
    ],
  },
  {
    keywords: /recurrence|generating|induction|combinatorics|pigeonhole|planar|chromatic|modular|euler|discrete/i,
    questions: [
      {
        question:
          "For a linear homogeneous recurrence a_n = 5a_{n-1} - 6a_{n-2}, what is the general closed-form solution?",
        options: [
          "A * 2^n + B * 3^n",
          "A * (-2)^n + B * (-3)^n",
          "(A + B*n) * 6^n",
          "A * 5^n + B * 6^n",
        ],
        correctIndex: 0,
        explanation:
          "The characteristic equation r^2 - 5r + 6 = 0 factors as (r - 2)(r - 3) = 0, giving roots 2 and 3.",
      },
      {
        question:
          "By the generalized Pigeonhole Principle, if N objects are placed into k boxes, at least one box must contain at least:",
        options: ["floor(N / k)", "ceil(N / k)", "N - k + 1", "k - 1"],
        correctIndex: 1,
        explanation:
          "If every box had at most ceil(N/k) - 1 objects, the total could not reach N; hence at least one box has >= ceil(N/k).",
      },
      {
        question:
          "When proving a property P(n) about binary trees or recursive sequences where P(n) depends on arbitrary smaller sizes < n, which proof technique is required?",
        options: [
          "Weak induction assuming only P(n - 1)",
          "Strong induction assuming P(k) holds for all base <= k < n",
          "Direct algebraic substitution without base cases",
          "Proof by exhaustion",
        ],
        correctIndex: 1,
        explanation:
          "Strong induction supplies the inductive hypothesis for all smaller sub-sizes (such as left and right subtrees of different sizes).",
      },
    ],
  },
];

export function generateRuleBasedQuiz(
  subjectName: string,
  topicName: string,
  difficulty: Difficulty
): QuizQuestion[] {
  const combined = `${subjectName} ${topicName}`;
  for (const entry of CS_MATH_QUIZ_BANK) {
    if (entry.keywords.test(combined)) {
      return entry.questions;
    }
  }

  // Clean subject/topic-parameterized fallback for custom subjects
  return [
    {
      question: `When revising "${topicName}" (${difficulty}) in ${subjectName}, which approach best demonstrates exam-level mastery?`,
      options: [
        "Re-reading highlighted notes passively without solving problems",
        "Deriving core definitions from first principles and testing edge-case inputs",
        "Memorizing only the final formula without checking preconditions",
        "Skipping boundary conditions to save study time",
      ],
      correctIndex: 1,
      explanation: `Active recall and boundary-case verification ensure you can apply ${topicName} under unfamiliar exam variations.`,
    },
    {
      question: `What is the primary risk when applying standard techniques from "${topicName}" without checking underlying assumptions?`,
      options: [
        "Solutions may fail silently on boundary cases or violated invariants",
        "Memory usage always drops to zero",
        "Time complexity automatically becomes O(1)",
        "The problem reduces to a trivial base case",
      ],
      correctIndex: 0,
      explanation: `In ${subjectName}, every theorem or algorithm in ${topicName} depends on explicit preconditions; violating them breaks correctness.`,
    },
    {
      question: `Which study strategy maximizes long-term retention for "${topicName}" ahead of your ${subjectName} exam?`,
      options: [
        "Cramming all practice hours into a single marathon block",
        "Spacing study blocks across multiple days with targeted self-testing",
        "Only reviewing Easy examples and avoiding Hard problems",
        "Delaying practice until the morning of the exam",
      ],
      correctIndex: 1,
      explanation:
        "Spaced repetition combined with active diagnostic testing strengthens retrieval pathways far better than massed cramming.",
    },
  ];
}
