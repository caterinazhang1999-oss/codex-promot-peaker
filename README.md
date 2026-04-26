# Visual Prompt Studio MVP

一个面向数字产品设计师的轻量网页版工具，用于管理灵感图、提取风格关键词，并在同一个项目工作台里完成时间筛选、单图分析和多图聚合。

## 当前阶段

本仓库当前采用轻量版架构，已完成：

- MVP PRD 文档
- 技术落地方案文档
- Next.js Web 骨架
- Supabase-first 配置占位
- 轻量 API 路由占位
- 核心页面骨架与 Mock 数据

## 目录结构

```text
app/
  api/
  projects/
docs/
  mvp-prd.md
  technical-plan.md
lib/
```

## 本地启动

1. 安装依赖
2. 复制 `.env.example` 为 `.env.local`
3. 在 Supabase SQL Editor 执行 [schema.sql](/Users/atena/Documents/Codex/2026-04-26-files-mentioned-by-the-user-skill/supabase/schema.sql)
4. 在 Supabase 后台配置 Redirect URLs，并把邮件确认模板改成 SSR 方式
5. 运行开发环境

```bash
npm install
npm run dev
```

## 环境建议

- 建议使用 Node 22 LTS
- 当前仓库优先走 `Supabase Auth + Postgres + Storage`
- 当前项目已切换到轻量版结构：不再依赖 Prisma、独立 Studio 页和独立 Calendar 页

## Auth 配置提示

- 推荐使用 `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- 如果你暂时还在用旧 key，也可以填 `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- Magic Link 登录需要把 Supabase 邮件模板改成 SSR 版本：
  `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`

## 近期建议

- 先接通 Supabase 登录
- 再接入图片签名上传和项目真实读写
- 最后打通统一分析接口 `/api/analyze`

## GitHub 与云端使用建议

把这个项目上传到 GitHub 是合理且推荐的，但需要区分两层：

- `GitHub`: 保存代码、文档、版本历史，便于后续持续迭代
- `云端服务`: 承担产品运行和数据存储，避免把用户图片和运行数据压在本机

推荐组合：

- 代码仓库：GitHub
- 线上部署：Vercel
- 数据库与登录：Supabase
- 图片与素材：Supabase Storage 或 Cloudflare R2

这意味着：

- 你的代码可以安全保存在 GitHub
- 产品可以部署到线上，不必长期在本机运行
- 用户上传的图片应直接进云端存储，而不是保存在浏览器本地或你的电脑里

需要特别注意的是：`GitHub 不能替代图片存储和产品部署`。  
如果目标是“后续更新产品和使用产品时尽量不占本机内存”，正确做法是：

1. 用 GitHub 管代码
2. 用 Vercel 跑站点
3. 用 Supabase Storage/R2 存图片
4. 用 Supabase Postgres 存项目、分析结果和提示词

详细落地说明见 [GitHub 与云端方案](/Users/atena/Documents/Codex/2026-04-26-files-mentioned-by-the-user-skill/docs/github-cloud-plan.md)
