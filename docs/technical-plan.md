# Visual Prompt Studio 技术落地方案

## 1. 轻量版技术选型

### 前端

- Next.js App Router
- TypeScript
- Tailwind CSS

### 后端与数据

- Supabase Auth
- Supabase Postgres
- Supabase Storage

### 分析层

- 一个统一分析入口 `/api/analyze`
- 图像模型负责识别图片特征
- 文本模型负责整理成 Prompt

### 部署

- Vercel

## 2. 为什么这样更轻

- 不引入 Prisma
- 不引入 Redis / BullMQ
- 不拆独立 Studio 和 Calendar
- 不提前上向量数据库
- 不拆很多分析表

## 3. 系统架构

```text
Browser
  -> Next.js Web
  -> Route Handlers
      -> Supabase Auth
      -> Supabase Postgres
      -> Supabase Storage
      -> AI Provider
```

## 4. 数据结构

轻量版第一阶段只保留 3 张核心表。

### 4.1 projects

- id
- user_id
- name
- description
- created_at

### 4.2 assets

- id
- project_id
- image_url
- thumbnail_url
- source_type
- created_at
- analyzed_at
- analysis_json

说明：

- `analysis_json` 里先放单图分析结果
- 第一版不急着拆成独立分析表

### 4.3 runs

- id
- project_id
- type
- asset_ids_json
- input_text
- output_json
- created_at

说明：

- `type` 取值：`keyword`、`image`、`group`
- 关键词生成和多图聚合都可以放在这里

## 5. API 设计

### `GET /api/projects`

返回项目列表。

### `POST /api/projects`

创建项目。

### `GET /api/assets?projectId=xxx`

按项目获取图片列表。

### `POST /api/assets`

写入图片元数据。

### `POST /api/assets/upload-url`

生成上传到 Supabase Storage 的签名地址。

### `POST /api/analyze`

统一分析入口。

请求体示例：

```json
{
  "type": "keyword",
  "text": "warm editorial ecommerce, ivory furniture"
}
```

```json
{
  "type": "image",
  "assetId": "asset_1"
}
```

```json
{
  "type": "group",
  "projectId": "proj_editorial",
  "assetIds": ["asset_1", "asset_3"]
}
```

## 6. 图片不占本地的实现方式

- 浏览器只保留临时预览
- 图片直接上传到 Supabase Storage
- 数据库存 URL 和分析结果
- 展示时通过远端 URL 读取

## 7. 页面落地方式

### 总览页

- 介绍产品价值
- 展示项目入口
- 说明轻量架构

### 项目列表页

- 查看项目
- 新建项目

### 项目详情页

一个页面承担：

- 上传
- 时间筛选
- 单图分析
- 多图聚合
- 关键词生成
- Prompt 复制

## 8. 开发顺序

### 第 1 步

- 清理重型骨架
- 切换到 Supabase-first
- 收敛页面结构

### 第 2 步

- 接入 Supabase Auth
- 接入项目真实读写

### 第 3 步

- 接入 Supabase Storage 直传
- 保存图片元数据

### 第 4 步

- 接入 `/api/analyze`
- 先完成单图分析

### 第 5 步

- 补多图聚合
- 优化项目页内的筛选与复制体验

## 9. 当前仓库状态

当前仓库已完成：

- 轻量版页面骨架
- Supabase 环境变量模板
- 统一分析接口占位
- 轻量版 PRD 与技术文档

下一步最适合直接开发的是：

1. Supabase 登录
2. 项目真实读写
3. 图片签名上传
