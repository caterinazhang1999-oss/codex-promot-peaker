# Vercel 部署与 Supabase 线上配置清单

## 当前结论

当前仓库已经完成了适配 Vercel + Supabase 的第一版代码准备：

- `Supabase Auth` 已接入
- `Supabase Postgres` 已接入项目与素材读写
- `Supabase Storage` 已接入真实上传链路
- `OpenAI Responses API` 可作为真实视觉分析层接入
- `/api/analyze` 已支持把关键词分析和聚合分析写入 `runs`
- 当前工作台已支持人工修正与复现验证记录

当前建议直接以 `Supabase Storage` 作为首发方案。  
`Cloudflare R2` 适合作为第二阶段优化，不建议现在就把存储层拆复杂。

## 为什么先用 Supabase Storage

原因很简单：

- 你当前已经在用 Supabase Auth 和 Postgres
- Storage 能与 Auth 和 RLS 直接协同
- 代码链路更短，部署更轻
- 更适合先把 MVP 跑起来

等你后续素材量更大、流量更高、或要做更复杂的 CDN/成本优化，再切换到 `R2` 更合适。

## 1. Supabase 后台配置

### 1.1 创建项目

在 Supabase 后台创建一个新项目，并记下：

- `Project URL`
- `Publishable Key`
- 如果你仍在旧 key 体系下，也可以先拿 `Anon Key`

Supabase 官方 Next.js SSR 指南说明，`@supabase/ssr` 方案使用项目 URL 和公开 key 配置客户端与服务端会话：
- [Supabase SSR for Next.js](https://supabase.com/docs/guides/auth/server-side/nextjs)
- [Supabase Auth with Next.js](https://supabase.com/docs/guides/auth/quickstarts/nextjs)

### 1.2 执行数据库 SQL

在 Supabase 的 SQL Editor 执行：

- [schema.sql](/Users/atena/Documents/Codex/2026-04-26-files-mentioned-by-the-user-skill/supabase/schema.sql)

这份 SQL 会创建：

- `projects`
- `assets`
- `runs`
- `reference-images` 存储桶
- 相关 RLS 策略

其中上传策略基于 `storage.foldername(name)` 限制用户只能写入自己名下的首层目录；Supabase 官方提供了这个 helper function 用于 Storage RLS：
- [Storage Helper Functions](https://supabase.com/docs/guides/storage/schema/helper-functions)

### 1.3 Auth URL 配置

在 Supabase Auth URL Configuration 中设置：

- `Site URL`：
  - 本地开发：`http://localhost:3000`
  - 线上生产：你的 Vercel 正式域名

- `Redirect URLs`：
  - `http://localhost:3000/auth/confirm`
  - `https://你的正式域名/auth/confirm`
  - 如果你要保留预览环境，也把预览地址加进去

### 1.4 邮件模板

把 Magic Link 邮件中的确认地址改成：

```text
{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email
```

## 2. Vercel 项目配置

### 2.1 导入仓库

在 Vercel Dashboard 中：

1. 点击 `Add New...`
2. 选择 `Project`
3. 导入 GitHub 仓库：
   - `caterinazhang1999-oss/codex-promot-peaker`
4. Framework 选择或确认 `Next.js`

### 2.2 环境变量

在 Vercel 项目里配置这些环境变量：

- `NEXT_PUBLIC_APP_NAME`
- `NEXT_PUBLIC_SITE_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_STORAGE_BUCKET`
- `AI_API_KEY`
- `OPENAI_API_KEY`
- `OPENAI_VISION_MODEL`

推荐值：

```text
NEXT_PUBLIC_APP_NAME=Visual Prompt Studio
NEXT_PUBLIC_SITE_URL=https://你的正式域名
NEXT_PUBLIC_SUPABASE_URL=https://你的项目.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=你的 publishable key
NEXT_PUBLIC_SUPABASE_ANON_KEY=如果你还没迁到 publishable key，可暂时保留
SUPABASE_STORAGE_BUCKET=reference-images
AI_API_KEY=可选
OPENAI_API_KEY=你的 OpenAI API key
OPENAI_VISION_MODEL=gpt-4.1-mini
```

Vercel 官方文档说明，环境变量是按 `Production / Preview / Development` 区分的，而且任何变更只会作用于新的部署，不会自动回写旧部署：
- [Vercel Environment Variables](https://vercel.com/docs/environment-variables)

### 2.3 Node 版本

当前项目已经在 [package.json](/Users/atena/Documents/Codex/2026-04-26-files-mentioned-by-the-user-skill/package.json) 里固定为：

- `Node 22.x`

这可以减少本地与 Vercel 之间的行为差异。

## 3. 首次部署后的回查

部署完成后，依次验证：

1. 打开 `/projects`
2. Magic Link 登录是否成功
3. 能否创建项目
4. 打开某个项目后能否拖拽上传图片
5. 上传后图片是否出现在左侧网格
6. `assets` 表中是否写入新记录
7. `reference-images` 存储桶中是否出现对应文件
8. 点击 `Generate Prompt` 后 `runs` 表中是否有记录
9. 点击 `Analyze Group` 后 `runs` 表中是否有 `group` 类型记录
10. 上传一张图片后，`assets.analysis_json.analysisSource` 是否变成 `openai_vision`
11. 在单图面板保存人工修正后，`asset_corrections` 表中是否有记录
12. 在验证面板保存评分后，`asset_validations` 表中是否有记录

## 4. 当前实现范围

这一版已经实现：

- 真实项目读写：`projects`
- 真实素材读写：`assets`
- 真实上传到 `Supabase Storage`
- 实时前端回显
- 关键词分析与聚合分析写入 `runs`
- 单图重新分析
- 人工修正写入 `asset_corrections`
- 外部工具复现评分写入 `asset_validations`

尚未实现：

- 图片压缩与缩略图生成
- 失败重传队列
- R2 双写或迁移

## 5. 建议的下一步

最适合继续做的是：

1. 在 Vercel 完成正式部署
2. 用真实账号走一遍上传链路
3. 补“删除素材时同步删除 Storage 对象”
4. 补图片压缩/缩略图
5. 再考虑是否切到 Cloudflare R2

## 说明

当前这个工作区里没有可直接使用的 `vercel` CLI，也没有现成的 Vercel 登录态，因此我已经把“代码与配置准备”做完了，但真正的 Vercel 项目创建和 Dashboard 绑定需要你在 Vercel 后台完成最后一步。
