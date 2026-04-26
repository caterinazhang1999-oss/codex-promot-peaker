# 视觉分析与验证闭环

## 目标

把“上传图片 -> 自动提取 Prompt -> 外部工具复现 -> 人工修正 -> 再次验证”变成可持续迭代的产品闭环。

## 当前链路

1. 图片上传到 `Supabase Storage`
2. `/api/assets` 写入 `assets`
3. 如果配置了 `OPENAI_API_KEY`：
   - 调用 OpenAI Responses API
   - 用 `gpt-4.1-mini` 对图片做真实视觉观察
   - 返回结构化分析结果
4. 如果未配置 key 或分析失败：
   - 回退到本地规则分析
5. 用户在工作台中：
   - 查看 `observations`
   - 手工修正 Prompt
   - 记录在其他工具里的复现评分

## 工作台中新增的两类数据

### 人工修正

- 当前最终结果保存在 `assets.analysis_json`
- 每次修正历史写入 `asset_corrections`

### 复现验证

- 每次测试写入 `asset_validations`
- 至少建议记录两轮：
  - `text_only`
  - `reference_assisted`

## 推荐评分维度

- `composition`
- `typography`
- `color`
- `structure`
- `mood`

每项建议按 `0-100` 打分。  
`overall_score` 由五项平均值自动生成。

## 推荐使用方式

### 1. 第一轮

- 上传原图
- 查看自动生成的 `observations`
- 直接复制自动 Prompt 去外部工具生成
- 保存 `text_only` 测试记录

### 2. 第二轮

- 针对偏差最大的维度修 Prompt
- 保存人工修正
- 再去外部工具测试
- 保存新的验证记录

### 3. 第三轮

- 若工具支持参考图
- 使用 `reference_assisted`
- 比较 text-only 与 reference-assisted 的差异

## 什么时候说明“这张图已经提取得足够准”

建议你内部设一条 MVP 标准：

- `overall_score >= 80`
- 且 `composition`、`structure` 两项都 >= 80

原因：

- 对这类 UI 设计图来说，构图和结构比字面内容更重要
- 文本细节和封面细节通常不可能仅靠 prompt 完全一致
