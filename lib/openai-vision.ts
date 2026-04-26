import type { AnalysisSource, Asset, AssetAnalysis } from "@/lib/types";

interface VisionAnalyzeInput {
  imageUrl: string;
  title?: string;
  imageHint?: string;
  tags?: string[];
  sourceType?: Asset["sourceType"];
}

interface OpenAiResponsePayload {
  error?: {
    message?: string;
  };
  output?: Array<{
    type?: string;
    content?: Array<{
      type?: string;
      text?: string;
      refusal?: string;
    }>;
  }>;
}

interface VisionSchemaOutput {
  styleName: string;
  mood: string;
  domain: NonNullable<AssetAnalysis["domain"]>;
  subtype: string;
  subject: string[];
  palette: string[];
  materials: string[];
  composition: string[];
  typography: string[];
  layout: string[];
  uiComponents: string[];
  effects: string[];
  cameraOrMockup: string[];
  observations: string[];
  detectedText: string[];
  reconstructionTips: string[];
  reproducibilityScore: number;
  prompt: string;
  negativePrompt: string;
}

const ANALYSIS_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "styleName",
    "mood",
    "domain",
    "subtype",
    "subject",
    "palette",
    "materials",
    "composition",
    "typography",
    "layout",
    "uiComponents",
    "effects",
    "cameraOrMockup",
    "observations",
    "detectedText",
    "reconstructionTips",
    "reproducibilityScore",
    "prompt",
    "negativePrompt"
  ],
  properties: {
    styleName: { type: "string" },
    mood: { type: "string" },
    domain: {
      type: "string",
      enum: ["portrait", "interior", "product", "design", "art", "video", "common"]
    },
    subtype: { type: "string" },
    subject: { type: "array", items: { type: "string" } },
    palette: { type: "array", items: { type: "string" } },
    materials: { type: "array", items: { type: "string" } },
    composition: { type: "array", items: { type: "string" } },
    typography: { type: "array", items: { type: "string" } },
    layout: { type: "array", items: { type: "string" } },
    uiComponents: { type: "array", items: { type: "string" } },
    effects: { type: "array", items: { type: "string" } },
    cameraOrMockup: { type: "array", items: { type: "string" } },
    observations: { type: "array", items: { type: "string" } },
    detectedText: { type: "array", items: { type: "string" } },
    reconstructionTips: { type: "array", items: { type: "string" } },
    reproducibilityScore: { type: "number" },
    prompt: { type: "string" },
    negativePrompt: { type: "string" }
  }
} as const;

function getOpenAiApiKey() {
  return process.env.OPENAI_API_KEY ?? process.env.AI_API_KEY ?? "";
}

export function isOpenAiVisionConfigured() {
  return Boolean(getOpenAiApiKey());
}

export function getOpenAiVisionModel() {
  return process.env.OPENAI_VISION_MODEL ?? "gpt-4.1-mini";
}

function unique(values: string[]) {
  return Array.from(new Set(values.filter(Boolean)));
}

function clampScore(value: number) {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.min(100, Math.round(value)));
}

function readArray(values: unknown, limit = 8) {
  if (!Array.isArray(values)) {
    return [];
  }

  return unique(values.filter((item): item is string => typeof item === "string").map((item) => item.trim())).slice(0, limit);
}

function extractOutputText(payload: OpenAiResponsePayload) {
  for (const item of payload.output ?? []) {
    for (const contentItem of item.content ?? []) {
      if (contentItem.type === "output_text" && typeof contentItem.text === "string") {
        return contentItem.text;
      }

      if (contentItem.type === "refusal" && typeof contentItem.refusal === "string") {
        throw new Error(contentItem.refusal);
      }
    }
  }

  throw new Error(payload.error?.message ?? "OpenAI 未返回可解析的分析结果。");
}

function buildContextText(input: VisionAnalyzeInput) {
  const context = [
    input.title ? `Title: ${input.title}` : "",
    input.imageHint ? `Hint: ${input.imageHint}` : "",
    Array.isArray(input.tags) && input.tags.length > 0 ? `Tags: ${input.tags.join(", ")}` : "",
    input.sourceType ? `Source type: ${input.sourceType}` : ""
  ]
    .filter(Boolean)
    .join("\n");

  return context;
}

function normalizeVisionAnalysis(output: VisionSchemaOutput): AssetAnalysis {
  return {
    styleName: output.styleName.trim() || "Vision Analysis",
    mood: output.mood.trim() || "calm, focused",
    domain: output.domain,
    subtype: output.subtype.trim(),
    subject: readArray(output.subject),
    palette: readArray(output.palette, 6),
    materials: readArray(output.materials, 6),
    composition: readArray(output.composition, 8),
    typography: readArray(output.typography, 6),
    layout: readArray(output.layout, 8),
    uiComponents: readArray(output.uiComponents, 8),
    effects: readArray(output.effects, 8),
    cameraOrMockup: readArray(output.cameraOrMockup, 6),
    observations: readArray(output.observations, 12),
    detectedText: readArray(output.detectedText, 12),
    reconstructionTips: readArray(output.reconstructionTips, 8),
    reproducibilityScore: clampScore(output.reproducibilityScore),
    analysisSource: "openai_vision" satisfies AnalysisSource,
    analysisModel: getOpenAiVisionModel(),
    prompt: output.prompt.trim(),
    negativePrompt: output.negativePrompt.trim()
  };
}

export async function analyzeImageWithOpenAi(input: VisionAnalyzeInput) {
  const apiKey = getOpenAiApiKey();

  if (!apiKey) {
    throw new Error("缺少 OpenAI API Key。");
  }

  const contextText = buildContextText(input);
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: getOpenAiVisionModel(),
      instructions:
        "You analyze a single uploaded reference image for a visual prompt product. Return JSON only. Prioritize visual truth over guesswork. Extract reusable design cues that help recreate the reference in other AI image tools. When the image includes text, capture only the most legible text strings. Focus on style, layout, UI patterns, color, materials, framing, and reconstruction tips.",
      input: [
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text: [
                "Analyze this uploaded reference image for cross-tool prompt reconstruction.",
                "Return a concise but specific structured analysis.",
                "Prefer concrete observable cues over generic adjectives.",
                contextText
              ]
                .filter(Boolean)
                .join("\n\n")
            },
            {
              type: "input_image",
              image_url: input.imageUrl,
              detail: "high"
            }
          ]
        }
      ],
      text: {
        format: {
          type: "json_schema",
          name: "visual_prompt_analysis",
          strict: true,
          schema: ANALYSIS_SCHEMA
        }
      }
    })
  });

  const payload = (await response.json()) as OpenAiResponsePayload;

  if (!response.ok) {
    throw new Error(payload.error?.message ?? "OpenAI 视觉分析失败。");
  }

  const text = extractOutputText(payload);
  return normalizeVisionAnalysis(JSON.parse(text) as VisionSchemaOutput);
}
