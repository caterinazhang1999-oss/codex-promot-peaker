export type FeaturePriority = "P0" | "P1" | "P2";
export type AnalyzeType = "keyword" | "image" | "group";
export type AnalysisSource = "heuristic" | "openai_vision" | "manual_review";
export type ValidationMode = "text_only" | "reference_assisted";

export interface Project {
  id: string;
  name: string;
  description: string;
  cover: string;
  tags: string[];
  totalAssets: number;
  lastActivityAt: string;
}

export interface AssetAnalysis {
  styleName: string;
  mood: string;
  palette: string[];
  materials: string[];
  composition: string[];
  domain?: "portrait" | "interior" | "product" | "design" | "art" | "video" | "common";
  subtype?: string;
  subject?: string[];
  typography?: string[];
  layout?: string[];
  uiComponents?: string[];
  effects?: string[];
  cameraOrMockup?: string[];
  observations?: string[];
  detectedText?: string[];
  reconstructionTips?: string[];
  reproducibilityScore?: number;
  analysisSource?: AnalysisSource;
  analysisModel?: string;
  prompt: string;
  negativePrompt: string;
}

export interface Asset {
  id: string;
  projectId: string;
  title: string;
  createdAt: string;
  sourceType: "PASTE" | "UPLOAD" | "URL_IMPORT";
  analysisStatus: "ready" | "pending";
  imageUrl?: string;
  thumbnailUrl?: string;
  storagePath?: string;
  imageHint: string;
  previewUrl?: string;
  tags: string[];
  analysis: AssetAnalysis;
}

export interface AnalyzeRun {
  id: string;
  type: AnalyzeType;
  title: string;
  summary: string;
  keywords: string[];
  prompt: string;
}

export interface ValidationScoreBreakdown {
  composition: number;
  typography: number;
  color: number;
  structure: number;
  mood: number;
}

export interface AssetValidation {
  id: string;
  assetId: string;
  projectId: string;
  targetTool: string;
  mode: ValidationMode;
  promptUsed: string;
  negativePrompt: string;
  generatedImageUrl?: string;
  scoreBreakdown: ValidationScoreBreakdown;
  overallScore: number;
  notes: string;
  createdAt: string;
}
