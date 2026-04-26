export type FeaturePriority = "P0" | "P1" | "P2";
export type AnalyzeType = "keyword" | "image" | "group";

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
  reconstructionTips?: string[];
  reproducibilityScore?: number;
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
