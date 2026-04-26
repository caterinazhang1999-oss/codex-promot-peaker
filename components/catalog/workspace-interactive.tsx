"use client";

import {
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient as createSupabaseBrowserClient } from "@/lib/supabase/client";
import { CatalogFigure, ColorDots, getVisualForId } from "@/components/catalog/catalog-primitives";
import { mockGroupRun, mockKeywordRun } from "@/lib/mock-data";
import type { AnalyzeRun, Asset, AssetAnalysis, AssetValidation, Project, ValidationMode, ValidationScoreBreakdown } from "@/lib/types";

interface AnalyzeResponse<T> {
  result: T;
}

interface UploadUrlResponse {
  bucket: string;
  path: string;
  token: string;
  signedUrl: string;
  publicUrl: string;
}

interface CreateAssetResponse {
  asset: Asset;
}

interface UpdateAssetResponse {
  asset: Asset;
  message?: string;
}

interface ValidationListResponse {
  items: AssetValidation[];
}

interface ValidationCreateResponse {
  item: AssetValidation;
  message?: string;
}

function createEmptyScoreBreakdown(): ValidationScoreBreakdown {
  return {
    composition: 70,
    typography: 70,
    color: 70,
    structure: 70,
    mood: 70
  };
}

function averageScore(scoreBreakdown: ValidationScoreBreakdown) {
  const values = Object.values(scoreBreakdown);
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

function createPendingAnalysis(): AssetAnalysis {
  return {
    styleName: "Analyzing Reference",
    mood: "extracting visual cues",
    palette: ["#F4F1EB", "#D8D1C7", "#111111", "#9CA7AE"],
    materials: ["pending"],
    composition: ["analyzing uploaded reference"],
    prompt: "Analyzing reference...",
    negativePrompt: "n/a"
  };
}

function formatAssetTitle(name: string, sourceType: Asset["sourceType"], index: number) {
  const cleaned = name
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .trim();

  if (cleaned) {
    return cleaned.slice(0, 40);
  }

  return sourceType === "PASTE" ? `Pasted Study ${index}` : `Uploaded Study ${index}`;
}

function createLocalAsset({
  file,
  projectId,
  sourceType,
  index
}: {
  file: File;
  projectId: string;
  sourceType: Asset["sourceType"];
  index: number;
}) {
  return {
    id: `local_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 8)}`,
    projectId,
    title: formatAssetTitle(file.name, sourceType, index),
    createdAt: new Date().toISOString(),
    sourceType,
    analysisStatus: "pending" as const,
    imageHint: file.name,
    previewUrl: URL.createObjectURL(file),
    tags: sourceType === "PASTE" ? ["clipboard", "new reference"] : ["upload", "new reference"],
    analysis: createPendingAnalysis()
  } satisfies Asset;
}

async function copyText(value: string) {
  if (typeof navigator === "undefined" || !navigator.clipboard) {
    return false;
  }

  await navigator.clipboard.writeText(value);
  return true;
}

function getClipboardFilesFromPaste(items: DataTransferItemList) {
  return Array.from(items)
    .filter((item) => item.type.startsWith("image/"))
    .map((item) => item.getAsFile())
    .filter((file): file is File => Boolean(file));
}

async function getClipboardFilesFromRead(items: ClipboardItem[]) {
  const files = await Promise.all(
    items.flatMap((item, index) =>
      item.types
        .filter((type) => type.startsWith("image/"))
        .map(async (type) => {
          const blob = await item.getType(type);
          return new File([blob], `clipboard-${Date.now()}-${index}.${type.split("/")[1] ?? "png"}`, { type });
        })
    )
  );

  return files.filter((file) => file.size > 0);
}

async function requestJson<T>(url: string, payload: Record<string, unknown>, options?: { method?: string }) {
  const response = await fetch(url, {
    method: options?.method ?? "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  const body = (await response.json().catch(() => ({}))) as T & { message?: string };

  if (!response.ok) {
    throw new Error(body.message ?? "请求失败。");
  }

  return body;
}

function uniqueIds(values: string[]) {
  return Array.from(new Set(values.filter(Boolean)));
}

function normalizeLines(value: string) {
  return Array.from(
    new Set(
      value
        .split(/\n+/g)
        .map((item) => item.trim())
        .filter(Boolean)
    )
  );
}

export function WorkspaceInteractive({
  project,
  assets,
  usingMock,
  visionEnabled
}: {
  project: Project;
  assets: Asset[];
  usingMock: boolean;
  visionEnabled: boolean;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const dropzoneRef = useRef<HTMLDivElement | null>(null);
  const objectUrlsRef = useRef<string[]>([]);

  const [assetItems, setAssetItems] = useState<Asset[]>(assets);
  const [activeDate, setActiveDate] = useState<string>("ALL");
  const [activeAssetId, setActiveAssetId] = useState<string | null>(assets[0]?.id ?? null);
  const [selectedIds, setSelectedIds] = useState<string[]>(assets.slice(0, 2).map((asset) => asset.id));
  const [keywordText, setKeywordText] = useState(
    "warm editorial archive, soft industrial objects, pale square stages, tiny catalog labels, low-saturation accent dots, Scandinavian product calm"
  );
  const [keywordRun, setKeywordRun] = useState<AnalyzeRun>(mockKeywordRun);
  const [groupRun, setGroupRun] = useState<AnalyzeRun>(mockGroupRun);
  const [flashMessage, setFlashMessage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isGeneratingKeyword, setIsGeneratingKeyword] = useState(false);
  const [isGeneratingGroup, setIsGeneratingGroup] = useState(false);
  const [isReanalyzing, setIsReanalyzing] = useState(false);
  const [isSavingCorrection, setIsSavingCorrection] = useState(false);
  const [isRemovingAsset, setIsRemovingAsset] = useState(false);
  const [isLoadingValidations, setIsLoadingValidations] = useState(false);
  const [isSavingValidation, setIsSavingValidation] = useState(false);
  const [validationItemsByAsset, setValidationItemsByAsset] = useState<Record<string, AssetValidation[]>>({});
  const [correctionStyleName, setCorrectionStyleName] = useState("");
  const [correctionMood, setCorrectionMood] = useState("");
  const [correctionPrompt, setCorrectionPrompt] = useState("");
  const [correctionNegativePrompt, setCorrectionNegativePrompt] = useState("");
  const [correctionObservations, setCorrectionObservations] = useState("");
  const [correctionNotes, setCorrectionNotes] = useState("");
  const [validationTool, setValidationTool] = useState("OpenAI / Midjourney");
  const [validationMode, setValidationMode] = useState<ValidationMode>("text_only");
  const [validationGeneratedImageUrl, setValidationGeneratedImageUrl] = useState("");
  const [validationNotes, setValidationNotes] = useState("");
  const [validationScores, setValidationScores] = useState<ValidationScoreBreakdown>(createEmptyScoreBreakdown());

  useEffect(() => {
    return () => {
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  useEffect(() => {
    if (!flashMessage) {
      return undefined;
    }

    const timeout = window.setTimeout(() => {
      setFlashMessage(null);
    }, 2200);

    return () => window.clearTimeout(timeout);
  }, [flashMessage]);

  const allDates = useMemo(
    () => ["ALL", ...Array.from(new Set(assetItems.map((asset) => asset.createdAt.slice(0, 10))))],
    [assetItems]
  );

  const filteredAssets = useMemo(() => {
    if (activeDate === "ALL") {
      return assetItems;
    }

    return assetItems.filter((asset) => asset.createdAt.startsWith(activeDate));
  }, [activeDate, assetItems]);

  const activeAsset =
    filteredAssets.find((asset) => asset.id === activeAssetId) ??
    assetItems.find((asset) => asset.id === activeAssetId) ??
    filteredAssets[0] ??
    assetItems[0] ??
    null;

  useEffect(() => {
    if (!activeAsset) {
      setCorrectionStyleName("");
      setCorrectionMood("");
      setCorrectionPrompt("");
      setCorrectionNegativePrompt("");
      setCorrectionObservations("");
      setCorrectionNotes("");
      return;
    }

    setCorrectionStyleName(activeAsset.analysis.styleName);
    setCorrectionMood(activeAsset.analysis.mood);
    setCorrectionPrompt(activeAsset.analysis.prompt);
    setCorrectionNegativePrompt(activeAsset.analysis.negativePrompt);
    setCorrectionObservations((activeAsset.analysis.observations ?? []).join("\n"));
    setCorrectionNotes("");
  }, [activeAsset]);

  const selectedAssets = useMemo(
    () => assetItems.filter((asset) => selectedIds.includes(asset.id)),
    [assetItems, selectedIds]
  );

  const activeValidationItems = activeAsset ? validationItemsByAsset[activeAsset.id] ?? [] : [];
  const validationAverage = averageScore(validationScores);

  function replaceAsset(nextAsset: Asset) {
    setAssetItems((current) => current.map((item) => (item.id === nextAsset.id ? nextAsset : item)));
    setSelectedIds((current) => current.map((id) => (id === nextAsset.id ? nextAsset.id : id)));
    setActiveAssetId(nextAsset.id);
  }

  async function loadValidations(assetId: string) {
    if (usingMock) {
      return;
    }

    setIsLoadingValidations(true);

    try {
      const response = await fetch(`/api/assets/${assetId}/validations`, { cache: "no-store" });
      const body = (await response.json().catch(() => ({}))) as ValidationListResponse & { message?: string };

      if (!response.ok) {
        throw new Error(body.message ?? "无法读取验证记录。");
      }

      setValidationItemsByAsset((current) => ({
        ...current,
        [assetId]: body.items ?? []
      }));
    } catch (error) {
      const message = error instanceof Error ? error.message : "无法读取验证记录。";
      setFlashMessage(message);
    } finally {
      setIsLoadingValidations(false);
    }
  }

  useEffect(() => {
    if (usingMock || !activeAsset) {
      return;
    }

    if (validationItemsByAsset[activeAsset.id]) {
      return;
    }

    void loadValidations(activeAsset.id);
  }, [activeAsset, usingMock, validationItemsByAsset]);

  async function analyzeSingleAsset(asset: Asset) {
    const payload = await requestJson<AnalyzeResponse<AssetAnalysis>>("/api/analyze", {
      type: "image",
      projectId: project.id,
      assetId: asset.id,
      title: asset.title,
      imageHint: asset.imageHint,
      imageUrl: asset.imageUrl,
      sourceType: asset.sourceType,
      tags: asset.tags
    });

    setAssetItems((current) =>
      current.map((item) =>
        item.id === asset.id
          ? {
              ...item,
              analysisStatus: "ready",
              analysis: payload.result
            }
          : item
      )
    );
  }

  async function handleAnalyzeAssetCard(asset: Asset) {
    setActiveAssetId(asset.id);

    if (usingMock && !visionEnabled) {
      setFlashMessage("当前是示例模式，系统不会真实读图，只会根据文件名和标签生成近似 Prompt。");
    }

    try {
      await analyzeSingleAsset(asset);
      setFlashMessage(`已完成 ${asset.title} 的单图分析。`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "单图分析失败，请稍后重试。";
      setFlashMessage(message);
    }
  }

  async function uploadAssetToSupabase({
    file,
    sourceType,
    optimisticAsset
  }: {
    file: File;
    sourceType: Asset["sourceType"];
    optimisticAsset: Asset;
  }) {
    const upload = await requestJson<UploadUrlResponse>("/api/assets/upload-url", {
      projectId: project.id,
      fileName: file.name,
      contentType: file.type,
      sourceType
    });

    const supabase = createSupabaseBrowserClient();
    const { error: uploadError } = await supabase.storage.from(upload.bucket).uploadToSignedUrl(upload.path, upload.token, file, {
      cacheControl: "3600",
      contentType: file.type,
      upsert: false
    });

    if (uploadError) {
      throw new Error(uploadError.message);
    }

    const created = await requestJson<CreateAssetResponse>("/api/assets", {
      projectId: project.id,
      title: optimisticAsset.title,
      imageUrl: upload.publicUrl,
      thumbnailUrl: upload.publicUrl,
      storagePath: upload.path,
      sourceType,
      tags: optimisticAsset.tags,
      imageHint: file.name
    });

    setAssetItems((current) =>
      current.map((item) =>
        item.id === optimisticAsset.id
          ? {
              ...created.asset,
              previewUrl: created.asset.previewUrl ?? optimisticAsset.previewUrl
            }
          : item
      )
    );
    setSelectedIds((current) => current.map((id) => (id === optimisticAsset.id ? created.asset.id : id)));
    setActiveAssetId((current) => (current === optimisticAsset.id ? created.asset.id : current));
  }

  async function handleIncomingFiles(files: File[], sourceType: Asset["sourceType"]) {
    if (files.length === 0) {
      return;
    }

    const localAssets = files.map((file, index) =>
      createLocalAsset({
        file,
        projectId: project.id,
        sourceType,
        index: assetItems.length + index + 1
      })
    );

    localAssets.forEach((asset) => {
      if (asset.previewUrl) {
        objectUrlsRef.current.push(asset.previewUrl);
      }
    });

    setIsUploading(true);
    setAssetItems((current) => [...localAssets, ...current]);
    setActiveAssetId(localAssets[0]?.id ?? null);
    setSelectedIds((current) => uniqueIds([...localAssets.map((asset) => asset.id), ...current]).slice(0, 6));
    setFlashMessage(`已接收 ${localAssets.length} 张新图片，正在处理。`);

    try {
      if (usingMock) {
        await Promise.all(localAssets.map((asset) => analyzeSingleAsset(asset)));
      } else {
        for (const [index, file] of files.entries()) {
          await uploadAssetToSupabase({
            file,
            sourceType,
            optimisticAsset: localAssets[index]
          });
        }
      }

      setFlashMessage(`已完成 ${localAssets.length} 张图片的上传与分析。`);
      if (!usingMock) {
        router.refresh();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "上传失败，请稍后重试。";

      setAssetItems((current) =>
        current.map((item) =>
          localAssets.some((asset) => asset.id === item.id)
            ? {
                ...item,
                analysisStatus: "ready",
                analysis: {
                  ...item.analysis,
                  styleName: "Upload Failed",
                  mood: "upload interrupted",
                  composition: ["upload or database write failed"],
                  prompt: "retry upload after checking Supabase Storage bucket and project policies",
                  negativePrompt: ""
                }
              }
            : item
        )
      );
      setFlashMessage(message);
    } finally {
      setIsUploading(false);
    }
  }

  async function handleKeywordGenerate() {
    setIsGeneratingKeyword(true);

    try {
      const payload = await requestJson<AnalyzeResponse<AnalyzeRun>>("/api/analyze", {
        type: "keyword",
        projectId: project.id,
        input: keywordText
      });

      setKeywordRun(payload.result);
      setFlashMessage("已通过真实分析接口生成新的关键词 Prompt。");
    } catch {
      setFlashMessage("关键词分析暂时失败，请稍后重试。");
    } finally {
      setIsGeneratingKeyword(false);
    }
  }

  async function handleGroupAnalyze() {
    setIsGeneratingGroup(true);

    try {
      const payload = await requestJson<AnalyzeResponse<AnalyzeRun>>("/api/analyze", {
        type: "group",
        projectId: project.id,
        assets: selectedAssets.map((asset) => ({
          id: asset.id,
          title: asset.title,
          imageHint: asset.imageHint,
          tags: asset.tags,
          sourceType: asset.sourceType,
          analysis: asset.analysis
        }))
      });

      setGroupRun(payload.result);
      setFlashMessage(`已完成 ${selectedAssets.length} 张图片的聚合分析。`);
    } catch {
      setFlashMessage("聚合分析失败，请稍后重试。");
    } finally {
      setIsGeneratingGroup(false);
    }
  }

  async function handleReanalyzeActiveAsset() {
    if (!activeAsset || usingMock) {
      if (activeAsset) {
        await analyzeSingleAsset(activeAsset);
      }
      return;
    }

    setIsReanalyzing(true);

    try {
      const payload = await requestJson<UpdateAssetResponse>(`/api/assets/${activeAsset.id}/analysis`, {});
      replaceAsset(payload.asset);
      setFlashMessage(payload.message ?? `已重新分析 ${payload.asset.title}。`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "重新分析失败，请稍后重试。";
      setFlashMessage(message);
    } finally {
      setIsReanalyzing(false);
    }
  }

  async function handleSaveCorrection() {
    if (!activeAsset || usingMock) {
      setFlashMessage("示例模式下暂不写入人工修正。");
      return;
    }

    setIsSavingCorrection(true);

    try {
      const payload = await requestJson<UpdateAssetResponse>(`/api/assets/${activeAsset.id}`, {
        notes: correctionNotes,
        analysisPatch: {
          styleName: correctionStyleName,
          mood: correctionMood,
          prompt: correctionPrompt,
          negativePrompt: correctionNegativePrompt,
          observations: normalizeLines(correctionObservations)
        }
      }, { method: "PATCH" });

      replaceAsset(payload.asset);
      setFlashMessage(payload.message ?? `已保存 ${payload.asset.title} 的人工修正。`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "保存人工修正失败，请稍后重试。";
      setFlashMessage(message);
    } finally {
      setIsSavingCorrection(false);
    }
  }

  async function handleRemoveActiveAsset() {
    if (!activeAsset || usingMock) {
      setFlashMessage("示例模式下暂不删除素材。");
      return;
    }

    setIsRemovingAsset(true);

    try {
      const response = await fetch(`/api/assets/${activeAsset.id}`, { method: "DELETE" });
      const body = (await response.json().catch(() => ({}))) as { message?: string };

      if (!response.ok) {
        throw new Error(body.message ?? "删除素材失败。");
      }

      setAssetItems((current) => current.filter((item) => item.id !== activeAsset.id));
      setSelectedIds((current) => current.filter((id) => id !== activeAsset.id));
      setValidationItemsByAsset((current) => {
        const next = { ...current };
        delete next[activeAsset.id];
        return next;
      });
      setFlashMessage(body.message ?? `已删除 ${activeAsset.title}。`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "删除素材失败。";
      setFlashMessage(message);
    } finally {
      setIsRemovingAsset(false);
    }
  }

  async function handleSaveValidation() {
    if (!activeAsset || usingMock) {
      setFlashMessage("示例模式下暂不写入验证记录。");
      return;
    }

    setIsSavingValidation(true);

    try {
      const payload = await requestJson<ValidationCreateResponse>(`/api/assets/${activeAsset.id}/validations`, {
        targetTool: validationTool,
        mode: validationMode,
        generatedImageUrl: validationGeneratedImageUrl,
        notes: validationNotes,
        promptUsed: correctionPrompt || activeAsset.analysis.prompt,
        negativePrompt: correctionNegativePrompt || activeAsset.analysis.negativePrompt,
        scoreBreakdown: validationScores
      });

      setValidationItemsByAsset((current) => ({
        ...current,
        [activeAsset.id]: [payload.item, ...(current[activeAsset.id] ?? [])]
      }));
      setValidationGeneratedImageUrl("");
      setValidationNotes("");
      setValidationScores(createEmptyScoreBreakdown());
      setFlashMessage(payload.message ?? `已记录 ${activeAsset.title} 的复现验证。`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "保存验证记录失败，请稍后重试。";
      setFlashMessage(message);
    } finally {
      setIsSavingValidation(false);
    }
  }

  async function handleClipboardRead() {
    const clipboard = navigator.clipboard as Clipboard & {
      read?: () => Promise<ClipboardItem[]>;
    };

    if (!clipboard.read) {
      dropzoneRef.current?.focus();
      setFlashMessage("此浏览器不支持直接读取剪贴板，请先点中上传区再按 Cmd/Ctrl+V。");
      return;
    }

    try {
      const items = await clipboard.read();
      const files = await getClipboardFilesFromRead(items);

      if (files.length === 0) {
        setFlashMessage("剪贴板里暂时没有可用图片。");
        return;
      }

      await handleIncomingFiles(files, "PASTE");
    } catch {
      dropzoneRef.current?.focus();
      setFlashMessage("无法直接读取剪贴板，请点中上传区后用 Cmd/Ctrl+V 粘贴图片。");
    }
  }

  function toggleSelected(assetId: string) {
    setSelectedIds((current) => (current.includes(assetId) ? current.filter((id) => id !== assetId) : [...current, assetId]));
  }

  async function handleCopy(value: string, message: string) {
    const copied = await copyText(value);
    setFlashMessage(copied ? message : "当前环境不支持剪贴板复制。");
  }

  function handleFileInputChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    void handleIncomingFiles(files, "UPLOAD");
    event.target.value = "";
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    const files = Array.from(event.dataTransfer.files).filter((file) => file.type.startsWith("image/"));
    void handleIncomingFiles(files, "UPLOAD");
  }

  function handlePaste(event: ClipboardEvent<HTMLDivElement>) {
    const files = getClipboardFilesFromPaste(event.clipboardData.items);

    if (files.length > 0) {
      event.preventDefault();
      void handleIncomingFiles(files, "PASTE");
    }
  }

  return (
    <div className="space-y-10">
      {usingMock ? (
        <section className="paper-note p-5 text-[13px] leading-7 text-black/58">
          当前显示的是示例工作台。这里上传的图片不会进入真实云端链路，也不会被视觉模型读取；系统只能根据文件名和标签生成近似 Prompt。要得到和图片内容对应的提示词，需要配置 Supabase 和 `OPENAI_API_KEY`。
        </section>
      ) : (
        <section className="paper-note p-5 text-[13px] leading-7 text-black/58">
          当前工作台已连接 Supabase：图片会上传到 Storage，素材记录会写入 Postgres，聚合分析结果会写入 runs。
          {!visionEnabled ? " 但目前还没有配置 `OPENAI_API_KEY`，单图分析会回退到本地规则，不会真实看图。" : ""}
        </section>
      )}

      <div className={`floating-toast ${flashMessage ? "is-visible" : ""}`}>{flashMessage}</div>

      <section className="grid gap-8 lg:grid-cols-[1.02fr_0.98fr]">
        <div>
          <p className="micro-label">Research: {project.name}</p>
          <h1 className="mt-3 text-[48px] font-medium leading-[0.98] tracking-[-0.06em]">
            A clickable reference workspace with catalog calm and research-grade precision.
          </h1>
        </div>
        <div className="section-rule pt-6">
          <p className="text-[13px] leading-7 text-black/56">
            The reference language is now translated into a usable product prototype: upload live images, trigger grouped analysis, and copy prompts from a shelf-like archive interface.
          </p>
        </div>
      </section>

      <section className="section-rule pt-8">
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="micro-label">Project Description</p>
            <p className="mt-3 max-w-3xl text-[14px] leading-7 text-black/64">{project.description || "No description yet."}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {allDates.map((date) => (
                <button
                  key={date}
                  type="button"
                  onClick={() => setActiveDate(date)}
                  className={`border px-3 py-2 text-[11px] transition ${
                    activeDate === date
                      ? "border-black bg-black text-white"
                      : "border-black/10 bg-transparent text-black/58 hover:border-black/24"
                  }`}
                >
                  {date === "ALL" ? "All Dates" : date}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-3 text-[12px] uppercase tracking-[0.18em] text-black/62">
            <button
              type="button"
              className="border border-black bg-black px-4 py-3 text-white disabled:cursor-not-allowed disabled:opacity-50"
              disabled={isGeneratingGroup || selectedAssets.length === 0}
              onClick={() => void handleGroupAnalyze()}
            >
              {isGeneratingGroup ? "Analyzing..." : "Analyze Group"}
            </button>
            <button
              type="button"
              className="border border-black/12 px-4 py-3 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={isUploading}
              onClick={() => inputRef.current?.click()}
            >
              Choose Files
            </button>
          </div>
        </div>

        <div className="grid gap-8 xl:grid-cols-[1.25fr_0.75fr]">
          <div>
            <div
              ref={dropzoneRef}
              tabIndex={0}
              className={`upload-zone mb-5 ${isDragging ? "is-dragging" : ""} ${isUploading ? "is-busy" : ""}`}
              onClick={() => inputRef.current?.click()}
              onDrop={handleDrop}
              onPaste={handlePaste}
              onDragEnter={(event) => {
                event.preventDefault();
                setIsDragging(true);
              }}
              onDragOver={(event) => {
                event.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={(event) => {
                event.preventDefault();
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setIsDragging(false);
                }
              }}
            >
              <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleFileInputChange} />
              <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <p className="micro-label">Intake</p>
                  <h2 className="mt-3 text-[26px] font-medium tracking-[-0.05em]">Drop, paste, or click to upload references</h2>
                  <p className="mt-3 max-w-xl text-[13px] leading-7 text-black/58">
                    直接拖拽图片到这里，或点中区域后按 Cmd/Ctrl+V 粘贴截图。真实环境下图片会进入 Supabase Storage，并同步写入项目资产库。
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="border border-black bg-black px-4 py-3 text-[11px] uppercase tracking-[0.16em] text-white"
                    onClick={(event) => {
                      event.stopPropagation();
                      inputRef.current?.click();
                    }}
                  >
                    Upload
                  </button>
                  <button
                    type="button"
                    className="border border-black/12 px-4 py-3 text-[11px] uppercase tracking-[0.16em]"
                    onClick={(event) => {
                      event.stopPropagation();
                      void handleClipboardRead();
                    }}
                  >
                    Paste Image
                  </button>
                </div>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredAssets.length === 0 ? (
                <div className="paper-note col-span-full p-8 text-[13px] leading-7 text-black/58">
                  当前日期下没有素材，试试切换其他日期，或者使用上方拖拽区新增参考图。
                </div>
              ) : (
                filteredAssets.map((asset) => {
                  const visual = getVisualForId(asset.id);
                  const isActive = activeAsset?.id === asset.id;
                  const isSelected = selectedIds.includes(asset.id);

                  return (
                    <article key={asset.id} className={`asset-card ${isActive ? "is-active" : ""} ${isSelected ? "is-selected" : ""}`}>
                      <button type="button" onClick={() => setActiveAssetId(asset.id)} className="block w-full text-left">
                        <div className="asset-card-frame catalog-frame aspect-square border p-4">
                          {asset.previewUrl ? (
                            <img src={asset.previewUrl} alt={asset.title} className="h-full w-full object-contain" />
                          ) : (
                            <CatalogFigure variant={visual.variant} className="h-full" />
                          )}
                          {asset.analysisStatus === "pending" ? <span className="asset-status-chip">Analyzing</span> : null}
                        </div>
                      </button>
                      <div className="asset-card-meta border-x border-b px-3 pb-3 pt-2">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="catalog-title">{asset.title}</p>
                            <p className="catalog-price mt-1">{asset.analysis.styleName}</p>
                          </div>
                          <button
                            type="button"
                            className={`text-[10px] uppercase tracking-[0.16em] transition ${isSelected ? "text-black" : "text-black/38 hover:text-black/64"}`}
                            onClick={() => toggleSelected(asset.id)}
                          >
                            {isSelected ? "Selected" : "Select"}
                          </button>
                        </div>
                        <ColorDots colors={asset.analysis.palette.length > 0 ? asset.analysis.palette : visual.colors} />
                        <div className="mt-3 flex items-center justify-between text-[10px] uppercase tracking-[0.16em] text-black/44">
                          <span>{asset.analysisStatus === "ready" ? "Analyzed" : "Pending"}</span>
                          <span>{asset.createdAt.slice(0, 10)}</span>
                        </div>
                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            className="border border-black/12 px-3 py-2 text-[10px] uppercase tracking-[0.16em] transition hover:border-black/24"
                            onClick={() => void handleAnalyzeAssetCard(asset)}
                          >
                            Analyze
                          </button>
                          <button
                            type="button"
                            className="border border-black/12 px-3 py-2 text-[10px] uppercase tracking-[0.16em] transition hover:border-black/24"
                            onClick={() => void handleCopy(asset.analysis.prompt, `已复制 ${asset.title} 的 Prompt。`)}
                          >
                            Copy Prompt
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>

          <aside className="space-y-4">
            <section className="paper-note p-5">
              <p className="micro-label">Keyword Prompt</p>
              <h2 className="mt-3 text-[22px] font-medium tracking-[-0.04em]">Search Terms</h2>
              <p className="mt-3 text-[13px] leading-7 text-black/58">
                编辑下面的关键词，然后通过真实分析接口生成新的长 Prompt，适合直接复制到 AI 图像工具中。
              </p>
              <textarea
                value={keywordText}
                onChange={(event) => setKeywordText(event.target.value)}
                className="minimal-input mt-5 min-h-[120px] resize-none text-[13px] leading-7 text-black/72"
              />
              <div className="mt-4 flex flex-wrap gap-2">
                {keywordRun.keywords.map((keyword) => (
                  <button
                    key={keyword}
                    type="button"
                    className="border border-black/8 px-3 py-2 text-[11px] text-black/62 transition hover:border-black/18"
                    onClick={() => setKeywordText((current) => `${current}, ${keyword}`)}
                  >
                    {keyword}
                  </button>
                ))}
              </div>
              <div className="mt-5 border border-black/8 bg-[#f8f6f1] p-4 text-[12px] leading-7 text-black/74">{keywordRun.prompt}</div>
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  className="border border-black bg-black px-4 py-3 text-[11px] uppercase tracking-[0.16em] text-white disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={isGeneratingKeyword}
                  onClick={() => void handleKeywordGenerate()}
                >
                  {isGeneratingKeyword ? "Generating..." : "Generate Prompt"}
                </button>
                <button
                  type="button"
                  className="border border-black/12 px-4 py-3 text-[11px] uppercase tracking-[0.16em]"
                  onClick={() => void handleCopy(keywordRun.prompt, "已复制关键词生成结果。")}
                >
                  Copy
                </button>
              </div>
            </section>

            <section className="paper-note p-5">
              <p className="micro-label">Single Image Output</p>
              {activeAsset ? (
                <>
                  <h2 className="mt-3 text-[22px] font-medium tracking-[-0.04em]">{activeAsset.analysis.styleName}</h2>
                  <p className="mt-3 text-[13px] leading-7 text-black/58">{activeAsset.analysis.mood}</p>
                  <div className="mt-4 flex flex-wrap gap-2 text-[10px] uppercase tracking-[0.16em] text-black/42">
                    <span className="border border-black/10 px-3 py-2">
                      {activeAsset.analysis.analysisSource === "openai_vision" ? "OpenAI Vision" : "Heuristic"}
                    </span>
                    {activeAsset.analysis.subtype ? <span className="border border-black/10 px-3 py-2">{activeAsset.analysis.subtype}</span> : null}
                    {typeof activeAsset.analysis.reproducibilityScore === "number" ? (
                      <span className="border border-black/10 px-3 py-2">Repro {activeAsset.analysis.reproducibilityScore}</span>
                    ) : null}
                  </div>
                  <ColorDots colors={activeAsset.analysis.palette} className="mt-4" />
                  <div className="mt-5 space-y-2">
                    {activeAsset.analysis.composition.map((item) => (
                      <div key={item} className="border border-black/8 bg-white/54 px-3 py-3 text-[12px] leading-6 text-black/68">
                        {item}
                      </div>
                    ))}
                  </div>
                  {activeAsset.analysis.observations && activeAsset.analysis.observations.length > 0 ? (
                    <div className="mt-5">
                      <p className="micro-label">Observed Cues</p>
                      <div className="mt-3 space-y-2">
                        {activeAsset.analysis.observations.map((item) => (
                          <div key={item} className="border border-black/8 bg-white/54 px-3 py-3 text-[12px] leading-6 text-black/68">
                            {item}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  {activeAsset.analysis.detectedText && activeAsset.analysis.detectedText.length > 0 ? (
                    <div className="mt-5">
                      <p className="micro-label">Detected Text</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {activeAsset.analysis.detectedText.map((item) => (
                          <span key={item} className="border border-black/8 px-3 py-2 text-[11px] text-black/62">
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  <div className="mt-5 border border-black/8 bg-[#f8f6f1] p-4 text-[12px] leading-7 text-black/74">
                    {activeAsset.analysis.prompt}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="border border-black/12 px-4 py-3 text-[11px] uppercase tracking-[0.16em]"
                      onClick={() => void handleCopy(activeAsset.analysis.prompt, `已复制 ${activeAsset.title} 的单图 Prompt。`)}
                    >
                      Copy Single Prompt
                    </button>
                    <button
                      type="button"
                      className="border border-black/12 px-4 py-3 text-[11px] uppercase tracking-[0.16em] disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={isReanalyzing}
                      onClick={() => void handleReanalyzeActiveAsset()}
                    >
                      {isReanalyzing ? "Reanalyzing..." : "Re-analyze"}
                    </button>
                    <button
                      type="button"
                      className="border border-black/12 px-4 py-3 text-[11px] uppercase tracking-[0.16em] text-black/54 disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={isRemovingAsset}
                      onClick={() => void handleRemoveActiveAsset()}
                    >
                      {isRemovingAsset ? "Removing..." : "Remove Asset"}
                    </button>
                  </div>

                  <div className="mt-6 border-t border-black/8 pt-5">
                    <p className="micro-label">Manual Correction</p>
                    <p className="mt-3 text-[13px] leading-7 text-black/58">
                      把自动分析结果手动修正后保存，这会更新当前素材的最终 Prompt，并留下修正历史供后续回看。
                    </p>
                    <div className="mt-4 grid gap-3">
                      <input
                        value={correctionStyleName}
                        onChange={(event) => setCorrectionStyleName(event.target.value)}
                        className="minimal-input text-[13px]"
                        placeholder="Style name"
                      />
                      <input
                        value={correctionMood}
                        onChange={(event) => setCorrectionMood(event.target.value)}
                        className="minimal-input text-[13px]"
                        placeholder="Mood"
                      />
                      <textarea
                        value={correctionPrompt}
                        onChange={(event) => setCorrectionPrompt(event.target.value)}
                        className="minimal-input min-h-[140px] resize-none text-[13px] leading-7 text-black/72"
                        placeholder="Prompt"
                      />
                      <textarea
                        value={correctionNegativePrompt}
                        onChange={(event) => setCorrectionNegativePrompt(event.target.value)}
                        className="minimal-input min-h-[90px] resize-none text-[13px] leading-7 text-black/72"
                        placeholder="Negative prompt"
                      />
                      <textarea
                        value={correctionObservations}
                        onChange={(event) => setCorrectionObservations(event.target.value)}
                        className="minimal-input min-h-[120px] resize-none text-[13px] leading-7 text-black/72"
                        placeholder="Observed cues, one line per item"
                      />
                      <textarea
                        value={correctionNotes}
                        onChange={(event) => setCorrectionNotes(event.target.value)}
                        className="minimal-input min-h-[90px] resize-none text-[13px] leading-7 text-black/72"
                        placeholder="What was inaccurate and why?"
                      />
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="border border-black bg-black px-4 py-3 text-[11px] uppercase tracking-[0.16em] text-white disabled:cursor-not-allowed disabled:opacity-50"
                        disabled={isSavingCorrection}
                        onClick={() => void handleSaveCorrection()}
                      >
                        {isSavingCorrection ? "Saving..." : "Save Correction"}
                      </button>
                      <button
                        type="button"
                        className="border border-black/12 px-4 py-3 text-[11px] uppercase tracking-[0.16em]"
                        onClick={() => void handleCopy(correctionPrompt, `已复制 ${activeAsset.title} 的修正版 Prompt。`)}
                      >
                        Copy Revised Prompt
                      </button>
                    </div>
                  </div>

                  <div className="mt-6 border-t border-black/8 pt-5">
                    <p className="micro-label">Validation Loop</p>
                    <p className="mt-3 text-[13px] leading-7 text-black/58">
                      记录你在其他 AI 工具里测试该 Prompt 的结果。分项评分越具体，后续优化就越有依据。
                    </p>
                    <div className="mt-4 grid gap-3">
                      <input
                        value={validationTool}
                        onChange={(event) => setValidationTool(event.target.value)}
                        className="minimal-input text-[13px]"
                        placeholder="Target tool"
                      />
                      <select
                        value={validationMode}
                        onChange={(event) => setValidationMode(event.target.value as ValidationMode)}
                        className="minimal-input text-[13px]"
                      >
                        <option value="text_only">Text-only Prompt</option>
                        <option value="reference_assisted">Prompt + Reference</option>
                      </select>
                      <input
                        value={validationGeneratedImageUrl}
                        onChange={(event) => setValidationGeneratedImageUrl(event.target.value)}
                        className="minimal-input text-[13px]"
                        placeholder="Generated image URL (optional)"
                      />
                      <div className="grid gap-3 sm:grid-cols-2">
                        {Object.entries(validationScores).map(([key, value]) => (
                          <label key={key} className="border border-black/8 bg-white/54 px-3 py-3 text-[12px] leading-6 text-black/68">
                            <span className="block text-[10px] uppercase tracking-[0.16em] text-black/42">{key}</span>
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={value}
                              onChange={(event) =>
                                setValidationScores((current) => ({
                                  ...current,
                                  [key]: Number(event.target.value)
                                }))
                              }
                              className="minimal-input mt-2 !bg-transparent !px-0 !py-0 text-[15px]"
                            />
                          </label>
                        ))}
                      </div>
                      <textarea
                        value={validationNotes}
                        onChange={(event) => setValidationNotes(event.target.value)}
                        className="minimal-input min-h-[100px] resize-none text-[13px] leading-7 text-black/72"
                        placeholder="What matched? What drifted? What should be corrected next?"
                      />
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-4 text-[12px] text-black/58">
                      <span>Current average score: {validationAverage}</span>
                      <button
                        type="button"
                        className="border border-black bg-black px-4 py-3 text-[11px] uppercase tracking-[0.16em] text-white disabled:cursor-not-allowed disabled:opacity-50"
                        disabled={isSavingValidation}
                        onClick={() => void handleSaveValidation()}
                      >
                        {isSavingValidation ? "Saving..." : "Save Validation"}
                      </button>
                    </div>
                    <div className="mt-5 border-t border-black/8 pt-4">
                      <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.16em] text-black/42">
                        <span>Saved Validation Records</span>
                        {isLoadingValidations ? <span>Loading...</span> : null}
                      </div>
                      {activeValidationItems.length === 0 ? (
                        <p className="mt-3 text-[12px] leading-7 text-black/52">还没有验证记录。建议至少记录一轮 text-only 和一轮 reference-assisted。</p>
                      ) : (
                        <div className="mt-3 space-y-3">
                          {activeValidationItems.map((item) => (
                            <article key={item.id} className="border border-black/8 bg-white/54 p-4 text-[12px] leading-7 text-black/68">
                              <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-black/42">
                                <span>{item.targetTool}</span>
                                <span>{item.mode === "reference_assisted" ? "Reference Assisted" : "Text Only"}</span>
                                <span>Score {item.overallScore}</span>
                                <span>{item.createdAt.slice(0, 10)}</span>
                              </div>
                              <p className="mt-3">{item.notes || "No validation notes."}</p>
                            </article>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <p className="mt-3 text-[13px] leading-7 text-black/58">当前没有可展示的单图分析。</p>
              )}
            </section>

            <section className="paper-note p-5">
              <p className="micro-label">Group Analysis</p>
              <h2 className="mt-3 text-[22px] font-medium tracking-[-0.04em]">{groupRun.title}</h2>
              <p className="mt-3 text-[13px] leading-7 text-black/58">{groupRun.summary}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {groupRun.keywords.map((keyword) => (
                  <span key={keyword} className="border border-black/8 px-3 py-2 text-[11px] text-black/62">
                    {keyword}
                  </span>
                ))}
              </div>
              <div className="mt-5 border border-black/8 bg-white/54 p-4 text-[12px] leading-7 text-black/72">{groupRun.prompt}</div>
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  className="border border-black/12 px-4 py-3 text-[11px] uppercase tracking-[0.16em]"
                  onClick={() => void handleCopy(groupRun.prompt, "已复制聚合分析结果。")}
                >
                  Copy Group Prompt
                </button>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-black/8 pt-4 text-[11px] uppercase tracking-[0.18em] text-black/44">
                <span>{selectedAssets.length} items selected</span>
                <Link href="/projects" className="hover:text-black">
                  Back to Archive
                </Link>
              </div>
            </section>
          </aside>
        </div>
      </section>
    </div>
  );
}
