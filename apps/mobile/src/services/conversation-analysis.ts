import type { LocalTranscript } from "./local-transcription";

export type MemoryCandidate = {
  id: string;
  content: string;
  category:
    | "preference"
    | "personal_detail"
    | "goal"
    | "commitment"
    | "idea"
    | "relationship"
    | "other";
  confidence: number;
  evidence: {
    quote: string;
    startMs: number;
    endMs: number;
    segmentIndexes: number[];
  };
  status: "pending" | "approved" | "rejected";
};

export type ConversationAnalysis = {
  conversationId: string;
  createdAt: string;
  model: string;
  summary: string;
  keyPoints: string[];
  candidates: MemoryCandidate[];
};

export type AnalysisProgress = {
  stage: "downloading" | "loading" | "analyzing";
  progress: number;
};



function extractJson(raw: string): unknown {
  const cleaned = raw
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/```(?:json)?/gi, "")
    .trim();

  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");

  if (start < 0 || end <= start) {
    throw new Error("The AI returned an invalid analysis response.");
  }

  return JSON.parse(cleaned.slice(start, end + 1));
}

function buildTranscriptInput(transcript: LocalTranscript): string {
  return transcript.segments
    .map(
      (segment, index) =>
        `[${index}] (${segment.startMs}-${segment.endMs}ms) ${segment.text}`,
    )
    .join("\n");
}

function validateAnalysis(
  raw: unknown,
  transcript: LocalTranscript,
  conversationId: string,
): ConversationAnalysis {
  if (!raw || typeof raw !== "object") {
    throw new Error("Invalid analysis structure.");
  }

  const data = raw as Record<string, unknown>;

  const summary =
    typeof data.summary === "string" ? data.summary.trim() : "";

  if (!summary) {
    throw new Error("The AI did not produce a conversation summary.");
  }

  const keyPoints = Array.isArray(data.keyPoints)
    ? data.keyPoints.filter(
        (item): item is string =>
          typeof item === "string" && item.trim().length > 0,
      )
    : [];

  const rawCandidates = Array.isArray(data.candidates)
    ? data.candidates
    : [];

  const candidates: MemoryCandidate[] = rawCandidates.flatMap(
    (item, index) => {
      if (!item || typeof item !== "object") return [];

      const candidate = item as Record<string, unknown>;

      const content =
        typeof candidate.content === "string"
          ? candidate.content.trim()
          : "";

      const indexes = Array.isArray(candidate.segmentIndexes)
        ? candidate.segmentIndexes.filter(
            (value): value is number =>
              Number.isInteger(value) &&
              value >= 0 &&
              value < transcript.segments.length,
          )
        : [];

      const uniqueIndexes = [...new Set(indexes)];

      // No evidence means no saved memory candidate.
      if (!content || uniqueIndexes.length === 0) return [];

      const evidenceSegments = uniqueIndexes.map(
        (segmentIndex) => transcript.segments[segmentIndex],
      );

      const validCategories = [
        "preference",
        "personal_detail",
        "goal",
        "commitment",
        "idea",
        "relationship",
        "other",
      ] as const;

      const category = validCategories.includes(
        candidate.category as (typeof validCategories)[number],
      )
        ? (candidate.category as MemoryCandidate["category"])
        : "other";

      const confidence =
        typeof candidate.confidence === "number"
          ? Math.max(0, Math.min(1, candidate.confidence))
          : 0.5;

      return [
        {
          id: `${conversationId}-${index}-${Date.now()}`,
          content,
          category,
          confidence,
          evidence: {
            quote: evidenceSegments.map((segment) => segment.text).join(" "),
            startMs: Math.min(
              ...evidenceSegments.map((segment) => segment.startMs),
            ),
            endMs: Math.max(
              ...evidenceSegments.map((segment) => segment.endMs),
            ),
            segmentIndexes: uniqueIndexes,
          },
          status: "pending",
        },
      ];
    },
  );

  return {
    conversationId,
    createdAt: new Date().toISOString(),
    model: "Qwen3 0.6B XNNPACK 8da4w",
    summary,
    keyPoints,
    candidates,
  };
}

export async function analyzeConversation(conversationId: string,transcript: LocalTranscript,onProgress?: (progress: AnalysisProgress) => void,): Promise<ConversationAnalysis> {
  if (!transcript.text.trim() || transcript.segments.length === 0) {
    throw new Error("This conversation has no usable transcript.");
  }

  onProgress?.({ stage: "downloading", progress: 0 });

  let executorch;

    try {
    executorch = await import("react-native-executorch");
    } catch {
    throw new Error(
        "On-device AI requires a custom development build with ExecuTorch. Expo Go does not include this native module.",
    );
    }

    const { createLLMChatSession, download, models } = executorch;

    const MODEL = models.llm.QWEN3_0_6B.XNNPACK_8DA4W;

  const downloadedModel = await download(MODEL, {
    onProgress: (progress) => {
      onProgress?.({
        stage: "downloading",
        progress,
      });
    },
  });

  onProgress?.({ stage: "loading", progress: 0 });

  const session = await createLLMChatSession(downloadedModel, {
    generationConfig: {
      temperature: 0.2,
      maxNewTokens: 1200,
    },
  });

  try {
    onProgress?.({ stage: "analyzing", progress: 0 });

    const transcriptInput = buildTranscriptInput(transcript);

    const prompt = `
You are the private memory extraction engine for Recall.

Analyze this conversation transcript.

IMPORTANT RULES:
- Use only information explicitly supported by the transcript.
- Do not invent names, facts, preferences, intentions, or relationships.
- Preserve useful small details, not only major life events.
- Distinguish temporary statements from potentially lasting personal information.
- Do not assume that something said about another person is true about the user.
- Do not turn questions, hypotheticals, jokes, or uncertain statements into facts.
- A memory candidate must have evidence in one or more transcript segments.
- Use the segment indexes supplied in the transcript.
- Do not create a candidate if the evidence is weak or ambiguous.
- The summary should describe the conversation, not make assumptions about the speaker.

Return ONLY valid JSON with this exact structure:

{
  "summary": "A concise summary of the conversation.",
  "keyPoints": [
    "Important point"
  ],
  "candidates": [
    {
      "content": "A concise statement describing a potentially useful memory.",
      "category": "preference | personal_detail | goal | commitment | idea | relationship | other",
      "confidence": 0.0,
      "segmentIndexes": [0]
    }
  ]
}

Confidence must be between 0 and 1.
Use an empty candidates array if no reliable memories are present.
Do not include Markdown or text outside the JSON.

TRANSCRIPT:
${transcriptInput}
`;

    const result = await session.sendMessage(prompt);

    const lastMessage = result.messages[result.messages.length - 1];

    if (!lastMessage) {
      throw new Error("The AI returned an empty response.");
    }

    const rawResponse =
      typeof lastMessage.content === "string"
        ? lastMessage.content
        : JSON.stringify(lastMessage.content);

    const parsed = extractJson(rawResponse);

    onProgress?.({ stage: "analyzing", progress: 1 });

    return validateAnalysis(parsed, transcript, conversationId);
  } finally {
    session.dispose();
  }
}