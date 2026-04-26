# Prompt 精度优化与测试

## 本轮安装的技能

- `domain-classifier`
- `prompt-extractor`
- `prompt-xray`
- `intelligent-prompt-generator`
- `universal-learner`
- `design-master`
- `art-master`

这些 skill 已安装到 `~/.codex/skills`。

## 本轮真正用于优化产品的能力

### 1. `domain-classifier`

用于补足“先判断图像属于什么类型，再决定抽取策略”的步骤。

本轮已落地到产品：

- 新增领域识别：
  - `portrait`
  - `interior`
  - `product`
  - `design`
  - `art`
  - `video`
  - `common`

### 2. `prompt-extractor`

用于把 prompt 从一段长句拆成模块，而不是只输出一段松散描述。

本轮已落地到产品：

- 对单图分析增加了结构化模块：
  - `subject`
  - `typography`
  - `layout`
  - `uiComponents`
  - `effects`
  - `cameraOrMockup`

### 3. `prompt-xray`

用于把“如何控制颜色、布局、排版、光影”的知识显性化。

本轮已落地到产品：

- 增加 `reconstructionTips`
- 增加 `reproducibilityScore`

### 4. `intelligent-prompt-generator` + `design-master`

用于给设计类图片建立专门的“设计模式”，而不是和产品摄影、艺术风格混在一起。

本轮已落地到产品：

- 新增 `design` 专用分析分支
- 新增 `mobile_ui_mockup` 子类型
- 对移动端 UI 截图会优先提取：
  - mockup 方式
  - 排版层级
  - 模块结构
  - UI 组件
  - 可复现提示词

## 当前代码上的结果

### 已优化的文件

- [lib/analysis.ts](/Users/atena/Documents/Codex/2026-04-26-files-mentioned-by-the-user-skill/lib/analysis.ts)
- [lib/types.ts](/Users/atena/Documents/Codex/2026-04-26-files-mentioned-by-the-user-skill/lib/types.ts)
- [app/api/analyze/route.ts](/Users/atena/Documents/Codex/2026-04-26-files-mentioned-by-the-user-skill/app/api/analyze/route.ts)

### 具体提升

优化前：

- 主要依赖 `title / imageHint / tags`
- 更适合物件图与产品图
- 对 UI 图没有专门结构

优化后：

- 先做领域判断
- 设计图进入 `design` 分支
- 移动端界面进入 `mobile_ui_mockup` 子类型
- 输出更适合复现的结构化字段
- 增加复现建议与可还原性分数

## 测试图片：移动端 Reading App UI

### 优化后的结构化测试结果

```json
{
  "styleName": "Editorial Reading App Mobile Mockup",
  "domain": "design",
  "subtype": "mobile_ui_mockup",
  "mood": "clean, editorial, soft futuristic, aspirational",
  "palette": ["#EEF1F5", "#C8C5FF", "#FFFFFF", "#111111"],
  "materials": [
    "frosted glass overlay",
    "glossy black device bezel",
    "flat pastel UI surfaces",
    "soft studio shadow"
  ],
  "subject": [
    "mobile reading app concept",
    "front-facing smartphone mockup",
    "book cover carousel and reading dashboard"
  ],
  "typography": [
    "oversized black neo-grotesk headline typography"
  ],
  "layout": [
    "lavender upper hero region occupying the top half of the screen",
    "large rounded white lower content card",
    "horizontal category tabs separating content states",
    "book cover grid in the lower section with one oversized stat block",
    "centered front-facing device presentation on a pale studio background"
  ],
  "uiComponents": [
    "horizontal book carousel",
    "translucent frosted overlay bar across the carousel",
    "pill-like category chips and tabs",
    "book cover thumbnails with editorial spacing",
    "reading streak status row and large numeric stat"
  ],
  "effects": [
    "soft lavender monochrome UI field",
    "glassmorphism overlay with mild translucency",
    "soft studio shadow",
    "clean vector UI rendering with minimal chrome"
  ],
  "cameraOrMockup": [
    "front-facing iPhone-style device mockup"
  ],
  "reproducibilityScore": 82
}
```

### 生成出的测试 Prompt

```text
mobile reading app concept, front-facing smartphone mockup, book cover carousel and reading dashboard, lavender upper hero region occupying the top half of the screen, large rounded white lower content card, horizontal category tabs separating content states, book cover grid in the lower section with one oversized stat block, centered front-facing device presentation on a pale studio background, oversized black neo-grotesk headline typography, horizontal book carousel, translucent frosted overlay bar across the carousel, pill-like category chips and tabs, book cover thumbnails with editorial spacing, reading streak status row and large numeric stat, soft lavender monochrome UI field, glassmorphism overlay with mild translucency, soft studio shadow, clean vector UI rendering with minimal chrome, front-facing iPhone-style device mockup, minimal Swiss-editorial reading app UI, portrait 9:16, palette accents #EEF1F5, #C8C5FF, #FFFFFF, #111111
```

### Negative Prompt

```text
dark mode, neon gradients, cluttered dashboard, noisy marketplace UI, distorted text, warped phone perspective, cartoon icons, heavy skeuomorphism
```

## 当前仍然存在的边界

虽然这轮已经显著比原来更精确，但还没有做到“自动看图像素级理解”。

当前仍然依赖：

- 文件名
- 标签
- 观察描述

下一步如果要继续提高准确率，应该把“视觉模型解析结果”直接写入：

- `observations`
- `detected text`
- `ui components`
- `layout cues`
- `style cues`

这样结构化输出会更稳定，也更接近真正可复现的 prompt。
