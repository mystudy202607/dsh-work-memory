# 工作记忆（dsh-work-memory）最终版设计文档

- 日期：2026-12-26
- 状态：待用户确认（确认后方可进入实现）
- 适用版本：DSH 0.2.2-rc.1，当前 Web GUI（web profile）
- 插件包名：`dsh-work-memory`
- 项目目录：`D:\Sam\dsh-work-memory`
- 定位：DSH 的本地工作记忆层，不是 B 站上传器
- 本设计描述**一个完整最终版本**；下列功能全部纳入同一版本验收。

## 1. 目标

让未来的会话、定时任务和自动化流程，在不翻完整聊天记录的情况下，快速恢复四件事：

1. 这个项目是怎么工作的；
2. 做过什么决定、踩过什么坑；
3. 产出过什么成果，尤其是上传过哪些 B 站视频；
4. 现在还有哪些未完成项、下一步是什么。

同时提供一个左侧栏入口，让人和模型都能查看、搜索、纠正这些记录。

### 1.1 成功标准

- 左侧栏出现「工作记忆」入口，点击后主区域打开完整工作记忆页面。
- 任意会话在空闲或请求时生成会话纪要草稿；新会话能加载当前项目的简报，不再从零解释。
- 工作收获沉淀为可复用条目，且能追溯到证据、会话或文件。
- 所有 B 站历史视频和新上传视频都能在成果账本中查到；BVID、状态、数据、收入、配音、标签、版本可查。
- 搜索 BVID、标题、关键字、错误码或经验描述能找到对应记录。
- 数据只在本机；不存 Cookie、密钥和完整聊天记录；可导出、可删除。
- 自动摘要不阻塞对话；每个稳定的会话快照只做一次结构化提取，不逐轮烧 token；会话有新内容时按 revision 再提取。

## 2. 范围

最终版全部包含：

- 左侧栏入口 + 五个页签：概览、会话、收获、成果、搜索。
- 会话纪要、工作收获、项目工作手册、成果账本四类记录。
- 自动沉淀 + 手动「记住这次」+ 定时/空闲扫描。
- 新会话自动加载项目简报，并提供按需读取记忆的模型工具。
- B 站全部历史视频导入、新上传自动发现、定期数据和收入同步。
- B 站视频版本历史（更换视频、改标题/简介/标签/封面）。
- 工作区隔离、全文搜索、结构化筛选、数据导出/导入、备份。
- 隐私过滤、凭据不落库、错误重试、断点续跑。
- 在当前 Web GUI 中安装、重启和验收。

不包含（明确边界，不是分期范围）：

- 不自动上传、修改、删除 B 站视频；B 站接口只读。
- 不做云同步、多用户共享、远程服务器。
- 不做向量数据库和 embedding 检索；使用 SQLite FTS5、结构化过滤，必要时让当前模型扩展查询词。
- 不替代现有的方案、日志、待办和计划文件；工作记忆是独立的一层，可链接这些文件。
- 不保存完整聊天记录、Cookie、API key、密码、银行卡等敏感信息。
- 不做付费流量、刷量、虚假数据或绕过平台风控。

## 3. 用户界面

### 3.1 左侧栏入口

- 在 DSH 左侧栏新增入口，标签为「工作记忆」，使用脑/书签类图标。
- 展开时显示文字，折叠时显示图标和悬停提示；选中时使用 DSH 激活态。
- 使用 DSH 官方 `sidebar.panellist` 插槽注册，主页面使用同一 key 的 `main` 插槽。
- 不直接操作 DSH 的 DOM，不复制侧栏样式；折叠、提示、主题适配交给 DSH。
- 主页面 key：`work-memory`；左侧栏入口 id：`work-memory`。
- 点击入口只切换主区域，不切换当前会话；不会丢失当前对话。

已核对：`@deepseek-ai/dsh-client-ui-sidebar` 的 `sidebar.panellist` 支持自定义面板入口；现有 `dsh-note-wall` 插件使用同一插槽模式。

### 3.2 主页面

| 页签 | 内容 |
|---|---|
| 概览 | 当前项目工作手册、未完成项、下一步、最近会话、最近收获、最近上传视频、同步状态、本次会话记忆是否已加载 |
| 会话 | 按时间排列的会话纪要；可按工作区、日期、状态筛选；点击查看详情、证据、关联成果、重新生成、验证或删除 |
| 收获 | 工作收获卡片；按类型、标签、可复用、是否验证筛选；可查看证据和关联会话 |
| 成果 | B 站视频与其他交付物列表；BVID、标题、状态、发布时间、时长、配音、标签、计划标签、播放/收藏/粉丝/收入；支持版本历史和 B 站链接 |
| 搜索 | 全文搜索；支持 BVID、标题、摘要、经验、标签、错误码；结果分组为会话/收获/成果，可跳转详情 |

页面顶部固定操作：

- 「记住这次」：立即对当前会话生成一次草稿。
- 「编辑工作手册」：编辑当前项目的手册，保留版本。
- 「同步 B 站」：手动刷新 B 站视频与统计。
- 「导出」：导出当前项目或全部数据。

### 3.3 交互规则

- 自动生成的内容默认是**草稿**，显示「未验证」；用户验证后成为「已验证」。
- 页面顶部显示当前项目的简报是否已加载；可手动刷新。
- 删除会话、收获、成果前必须二次确认；提供撤销或回收站，默认不自动删除。
- 支持浅色/深色主题、键盘操作、焦点可见、可读的输入标签。
- 窄屏（约 390 px）改为单列；成果表格改为卡片，不横向溢出。
- 加载中、空状态、失败状态都有明确文案；失败不导致整个 DSH 页面崩溃。
- 语言跟随 DSH locale，默认中文。
- 页面上的 B 站链接使用新标签页打开，不改变当前会话。

## 4. 数据模型

使用 SQLite（Node 24 内置 `node:sqlite`）+ FTS5；单文件本地数据库。会话、收获和工作手册按工作区隔离；B 站账号视频是账号级成果，默认全局可见并可关联项目。

### 4.1 核心对象

| 对象 | 关键字段 | 说明 |
|---|---|---|
| Project | id、workspace、name、created_at、updated_at | 工作区项目；workspace 为唯一键 |
| ProjectBrief | id、project_id、revision、content、source_session_ids、status、updated_at | 项目工作手册；保留历史版本；只有已验证内容自动汇总 |
| SessionMemory | id、session_id、project_id、title、started_at、ended_at、last_activity_at、summary、decisions_json、done_json、pitfalls_json、open_loops_json、next_steps_json、evidence_json、status、revision、content_hash、model、created_at、verified_at | 每个 DSH 会话一条当前版本，保留旧 revision |
| WorkGain | id、session_id、project_id、kind、title、body、evidence_json、reusable、confidence、status、dedupe_key、created_at、verified_at | 工作收获；kind：流程、决策、坑、反例、可复用做法 |
| Artifact | id、project_id（可空，B 站账号视频为账号级）、type、title、bvid、url、local_path、file_hash、origin、status、published_at、metadata_json、stats_json、revenue_json、program_tags_json、created_at、updated_at | 成果账本；B 站视频为第一类；type 也可为视频、文档、代码、链接、其他 |
| ArtifactVersion | id、artifact_id、version_no、title、desc、tags_json、cover_url、local_path、file_hash、voice、tts_version、cid、replaced_at | B 站更换视频、改标题/简介/标签/封面时生成新版本；旧版本保留 |
| Evidence | id、ref_type、ref_id、session_id、message_id、file_path、url、command、excerpt、created_at | 证据引用；不存完整聊天正文 |
| SearchIndex | entity_type、entity_id、project_id、title、body、tags、bvid、updated_at | FTS5 虚拟表，支持 trigram 中文子串检索 |
| Settings | key、value_json、updated_at | 自动摘要、注入上限、B 站 cookie 文件路径、同步频率等设置 |

### 4.2 关联与版本

- Project 1 → N SessionMemory；SessionMemory 1 → N WorkGain。
- Artifact 可关联多个 SessionMemory（通过关联表或 evidence），BVID 在 Artifact 上唯一。
- Artifact 1 → N ArtifactVersion；B 站视频更换或改资料时写新版本，不覆盖旧记录。
- ProjectBrief 可引用已验证的 WorkGain 和 SessionMemory；每次更新生成新 revision。
- 同一会话被重新总结时：`SessionMemory` 更新 revision，旧 revision 保留；已关联成果不重复创建。
- `dedupe_key` 由 kind + 规范化正文 + 证据指纹生成，避免同一经验反复写入。

### 4.3 存储位置

- 主数据库：`~/.dsh/storages/work-memory/work-memory.sqlite`
- 导出：`~/.dsh/storages/work-memory/exports/<日期>/`
- 备份：写入前使用 SQLite 事务；定时备份保留最近 N 份。
- 不使用浏览器 localStorage 存主数据；客户端不直接接触 SQLite。

## 5. 自动沉淀

### 5.1 触发

- **空闲扫描**：宿主每 60 秒检查一次 DSH 会话；某个会话无新活动超过 2 分钟，且自上次提取后有新内容，就进入提取队列。
- **手动**：页面「记住这次」或模型工具 `work_memory_capture`。
- **压缩事件加速**：如果当前 DSH 提供压缩事件，在压缩前/后把会话加入队列；空闲扫描是必需兜底。
- **历史回填**：首次启用后，用户点击「回填本工作区历史会话」，后台读取当前工作区的既有会话；可暂停/续跑；跳过空会话、纯寒暄和没有工具活动的会话。
- 不逐轮提取；不在每轮模型请求上调用摘要模型。

### 5.2 输入

- 优先读取 DSH 的会话轮次大纲（turn outline）或最近一次压缩摘要。
- 如果没有，读取最近 N 条会话消息和文件/命令引用；不把完整聊天记录写入数据库。
- 输入前做长度裁剪；敏感字段在进入模型前做脱敏处理。

### 5.3 一次结构化提取

每次对稳定的会话 revision 做一次提取，模型返回严格 JSON；校验失败重试一次，仍失败则保留错误状态并允许手动重试。会话之后有新内容时生成新 revision，不逐轮重复提取。

```json
{
  "summary": "不超过 500 字的中文摘要",
  "decisions": [
    {"text": "决定内容", "evidence": ["文件/命令/会话消息引用"]}
  ],
  "done": ["本次完成的工作"],
  "pitfalls": [
    {"text": "踩过的坑", "evidence": ["证据"]}
  ],
  "gains": [
    {
      "kind": "流程|决策|坑|反例|可复用",
      "title": "短标题",
      "body": "可复用的做法或教训",
      "evidence": ["证据"],
      "reusable": true,
      "confidence": 0.0
    }
  ],
  "open_loops": ["未完成事项"],
  "next_steps": ["下一步"],
  "artifacts": [
    {"type": "video|文档|代码|链接|其他", "title": "名称", "bvid": "BV...", "url": "..."}
  ],
  "confidence": 0.0
}
```

### 5.4 写入规则

- 摘要、收获、成果关联先写 `draft`；用户验证后改为 `verified`。
- 只有 `verified` 的 WorkGain 自动进入 ProjectBrief；草稿不会覆盖已确认的工作手册。
- 自动提取不删除旧 revision；不自动删除成果；不自动修改 B 站内容。
- 重新总结同一会话时，按 dedupe_key 合并相同收获，保留不同 revision 的摘要。
- 提取失败不阻塞用户对话；队列可重试，错误信息在概览和会话详情显示。

### 5.5 历史会话回填

- 由用户手动启动，针对当前工作区；后台顺序执行，可暂停和继续。
- 回填同样写入草稿；不自动消耗大量 token 反复运行。
- 回填进度、成功/失败数量在页面上可见。
- 不会把历史会话的完整聊天正文写入数据库。

## 6. 读取与注入

### 6.1 新会话简报

宿主通过 DSH 的 `systemPrompt.context()` 注册动态上下文，向模型提供当前工作区的简报；DSH 会把它作为会话内持久的上下文快照。

简报按以下顺序组成：

1. 当前项目工作手册（已验证的工作方式、约束、关键决定）；
2. 最近会话的重要决定、未完成项和下一步；
3. 最近验证过的工作收获；
4. 关键成果（最近上传视频、重要文件链接）；
5. 若有最近未验证的草稿，以「未确认」标记附在末尾；
6. 明确提示：如需更多细节，调用 `work_memory_search`，不要假设不存在的内容。

限制：

- 简报总长目标不超过约 2,000 tokens；超出时优先保留工作手册、未完成项和关键成果。
- 不加载完整聊天记录。
- 没有记忆时不注入空壳，不阻塞正常会话。
- 用户可在设置中关闭自动注入，或只注入工作手册。

### 6.2 搜索与按需读取

- 默认使用 SQLite FTS5 搜索：标题、摘要、收获正文、标签、BVID、错误码；使用 trigram tokenizer 支持中文子串。
- 支持结构化过滤：工作区、时间范围、类型、状态（草稿/已验证）、来源（原创/翻译/转载）、计划标签。
- 查询过于模糊时，可用当前 DSH 模型生成关键词再检索；不把数据库内容整体发送给模型。
- 返回结果附 session_id、artifactId、BVID 和证据链接；需要时由模型或用户打开原文/文件。
- 搜索结果不直接拼入上下文，除非模型或用户主动查看；避免无意义 token 消耗。

### 6.3 模型工具

注册以下模型可见工具；工具必须返回结构化结果，并对空结果给出可读说明：

- `work_memory_brief`：读取当前工作区工作手册和简报。
- `work_memory_search`：按关键词、类型、时间、工作区搜索。
- `work_memory_capture`：立即为当前会话生成草稿。
- `work_memory_save`：手动保存一条会议/收获，需要用户明确要求。
- `work_memory_forget`：删除指定记录；需要明确 id 和原因，不得自动批量删除。
- `work_memory_artifact_register`：登记一个成果（BVID、文件、链接等）。
- `work_memory_artifact_sync`：触发 B 站只读同步。

## 7. B 站成果账本

### 7.1 全量历史导入

- 当前账号的所有历史视频一次性导入；导入是幂等的，重复执行不产生重复记录。
- 使用现有 B 站登录态进行**只读**请求；默认自动发现本机已有工具箱/登录文件中的 cookie 路径，设置中可覆盖；Cookie 不写入数据库、不导出、不写日志。
- 列表来自创作中心归档接口；详情和统计来自 B 站只读接口；缺失字段留空，不编造。

### 7.2 每一条视频的记录

- 基础：BVID、aid、标题、简介、标签、封面、时长、分区、发布时间、审核/公开状态。
- 质量：配音声线、TTS 版本、脚本路径、本地文件、文件 hash、封面文件。
- 来源：原创/翻译/转载/未知；已知 `copyright=3` 或旧“搬运”描述不能标成原创。
- 计划：是否带「AI开源先锋计划」标签及其他计划标签。
- 版本：BVID 链接、cid、视频文件、标题/简介/标签/封面变化、更换时间。
- 数据：播放、点赞、收藏、分享、评论、粉丝增量的时间快照。
- 收入：可获得的贝壳/创作激励收入快照；不记录银行卡、提现、税务等账号信息。

### 7.3 同步

- 首次启用自动导入全部历史视频；之后每周自动同步一次，也可手动「同步 B 站」。
- 同步失败时保留最后可用快照并显示「数据可能过期」，不覆盖已有记录。
- B 站视频被删除时标记 `missing`，不物理删除记录；保留历史。
- 发现新视频时自动登记；发现视频文件被更换时写新的 ArtifactVersion。
- 所有 B 站请求只读；不自动上传、编辑、删除或修改稿件。

## 8. 技术架构

### 8.1 架构图

```text
DSH Web GUI (client plugin)
  └─ 左侧栏入口 sidebar.panellist
       └─ 主页面 main / work-memory
            ├─ 概览 / 会话 / 收获 / 成果 / 搜索
            └─ 通过 DSH 插件 RPC 调用宿主
DSH host plugin
  ├─ WorkMemoryService：SQLite + FTS5 + 队列
  ├─ SessionScanner：空闲扫描 / 历史回填
  ├─ Extractor：会话输入 → 结构化 JSON
  ├─ BriefBuilder：工作手册 + 最近决定 + 成果
  ├─ BilibiliAdapter：只读导入与同步
  ├─ SystemPrompt / Tools 注册
  └─ DSH session / LLM / storage 服务
```

### 8.2 插件包

```text
dsh-work-memory/
  package.json
  cordis.patch.yml
  lib/index.js                 # host 入口
  lib/client.js                # web client 入口
  lib/schema.js                # 数据结构与校验
  lib/store.js                 # SQLite / FTS5
  lib/extractor.js             # 会话摘要与工作收获
  lib/brief.js                 # 项目简报合成
  lib/bilibili.js              # 只读适配器
  lib/search.js                # 搜索与过滤器
  lib/typert.host.js           # host RPC
  lib/typert.remote-client.js  # client RPC
  README.md
  docs/superpowers/specs/2026-12-26-work-memory-design.md
```

### 8.3 DSH 集成

- 宿主作为自定义 bundle 通过 profile 安装；`cordis.patch.yml` 插入插件行。
- `package.json` 使用 `dsh.bundle.patch` 和 `dsh.client.inject`；客户端注入 `@deepseek-ai/dsh-client-locale`、`@deepseek-ai/dsh-client-ui-layout`、`@deepseek-ai/dsh-client-ui-sidebar`。
- 客户端注册 `sidebar.panellist`（id：`work-memory`，label：`工作记忆`）和 `main`（key：`work-memory`）。
- 宿主通过 `ctx.systemPrompt.context()` 注册工作记忆简报；通过 DSH 工具注册机制注册 7 个工作记忆工具。
- 宿主调用 DSH 现有 LLM 服务做摘要，不新增模型密钥。
- 客户端和宿主之间使用 DSH 的 typed remote/RPC 模式；参考 `dsh-goal` 的 host/remote-client 结构。
- 不直接修改 DSH 源码，不操作 DSH DOM。
- 以 DSH 0.2.2-rc.1 为基线；升级 DSH 后必须重新跑完整验收。

### 8.4 存储与搜索

- 使用 Node 24 内置 SQLite 与 FTS5；开启 WAL；事务写入。
- `sessions`、`work_gains`、`artifacts`、`artifact_versions`、`project_briefs`、`evidence` 等表；搜索走 FTS5 虚拟表和触发器同步。
- 中文搜索使用 FTS5 trigram tokenizer；若当前 SQLite 不支持 trigram，退回 unicode61 + `LIKE` 子串检索，并在 README 标注。
- 每次写库前做敏感信息扫描：Cookie、`SESSDATA`、`bili_jct`、Bearer token、API key、密码字段不写入；命中则脱敏或拒绝写入。

### 8.5 服务接口

| 接口 | 方向 | 作用 |
|---|---|---|
| `project.getBrief` | client → host | 返回当前工作区工作手册与简报 |
| `project.updateBrief` | client → host | 保存工作手册新 revision |
| `sessions.list` / `sessions.get` | client → host | 列表与详情 |
| `sessions.capture` | client → host | 手动生成当前会话摘要 |
| `sessions.verify` / `sessions.delete` | client → host | 验证、删除 |
| `gains.list` / `gains.verify` / `gains.delete` | client → host | 工作收获操作 |
| `artifacts.list` / `artifacts.get` | client → host | 成果列表与详情 |
| `artifacts.syncBilibili` | client → host | 触发只读同步 |
| `artifacts.importHistory` | client → host | 全量历史导入 |
| `search.query` | client → host | 全文与结构化搜索 |
| `system.export` / `system.import` | client → host | 导出/导入备份 |
| `settings.get` / `settings.update` | client → host | 配置 |

### 8.6 自动扫描与对话上下文

- 宿主启动时注册扫描器；每 60 秒读取会话索引，找出空闲超过 2 分钟且未处理新内容的会话。
- 通过 DSH 会话存储/查询服务读取会话轮次大纲；不自己解析客户端 DOM。
- 扫描器使用单并发队列，避免同时调用多次摘要模型；失败重试一次，之后标记失败并等待手动重试。
- 摘要完成后刷新当前项目简报；不影响正在进行的对话。
- `systemPrompt.context()` 的 provider 每次组装只读本地简报，不调用网络；缓存最近结果，数据库变动时失效。
- 用户可在设置里修改空闲阈值、自动注入开关、简报 token 上限、B 站同步频率。

## 9. 隐私、安全与边界

- 所有数据保存在本机 SQLite；不上传云服务。
- 不记录 B 站 Cookie、API key、密码、加密货币/支付凭证；不复制浏览器凭据。
- 不存完整聊天记录；只存摘要、结构化决定、收获、证据引用和成果元数据。
- 摘要输入使用会话轮次大纲或最近消息；不把整段会话历史发给摘要模型。
- 删除、清空、导出前有明确确认；导出文件也做敏感字段过滤。
- B 站接口只读；不自动点赞、投币、评论、私信、上传、修改、删除。
- 不把旧翻译/搬运视频标成原创；`origin` 必须与来源一致。
- 不使用付费流量、刷量、虚假账号或绕过平台验证。
- 插件卸载/禁用不会删除用户数据库；用户可手动导出或清空。

## 10. 验证与验收

### 10.1 自动化测试

- 数据层：建表、事务、FTS5、trigram 回退、迁移、重复导入幂等。
- 提取层：JSON schema 校验、失败重试、脱敏、去重、空会话跳过。
- 摘要：一次会话只调用一次；超长输入有裁剪；输出不超过限制。
- 简报：token 上限、优先级、已验证/草稿标记、无记忆时不注入。
- B 站：只读适配器、字段映射、版本历史、统计快照、错误重试。
- 安全：数据库、导出和日志中不出现 Cookie/密钥；删除与回收站。
- RPC：客户端方法调用、错误返回、超时。

### 10.2 真实浏览器验收

- 在当前 DSH Web GUI 安装并重启；左侧栏出现「工作记忆」入口，点击能在主区域打开。
- 五个页签都能加载；空状态、加载中、错误状态正常。
- 点「记住这次」，当前会话生成草稿；页面显示，刷新后仍在。
- 空闲扫描能生成会话纪要；新会话能读到当前项目简报。
- 搜索 BVID、标题和错误码能找到记录。
- B 站历史视频导入成功；BVID、标题、状态、数据、版本历史可见；重复同步不重复。
- 导出/导入、删除/恢复、手动同步都可用。
- 390 px 窄屏不横向溢出；浅色/深色主题正常；控制台无未处理异常。
- B 站请求为只读；数据库和导出中无 Cookie/密钥。
- 历史会话回填可暂停、续跑；回填失败不破坏现有数据。

### 10.3 验收标准

- 新会话不需要用户重讲，能够从简报和工作手册恢复到当前进度。
- 所有历史上传视频在成果账本中可查，且与 B 站当前版本一致。
- 每个会话有一次可读的纪要和最多 3 条可复用收获。
- 用户能纠正、验证、删除记忆；系统不会把草稿当已验证结论。
- 自动注入不超过约 2,000 tokens；没有逐轮摘要。
- 所有敏感信息不落库、不出现在导出中。

## 11. 安装与运行

- 插件以本地 bundle 方式安装到当前 `web` profile；参考现有自定义插件 `dsh-note-wall` 的安装方式。
- 使用 DSH CLI 或 plugin manager 添加本地包后，确认 profile 的 bundles/dependencies 包含 `dsh-work-memory`。
- 重启 DSH（或重载插件）后生效；左侧栏出现入口即安装成功。
- 数据路径：`~/.dsh/storages/work-memory/work-memory.sqlite`。
- B 站 cookie 文件路径由用户在插件设置中指定，只读使用，不复制。
- 首次运行：自动导入 B 站全部历史视频；历史会话回填需用户手动启动。
- 插件设置：空闲阈值、自动注入、简报上限、B 站同步频率、数据保留与备份。

## 12. 风险与约束

- **摘要可能出错**：默认草稿 + 证据 + 用户验证；已验证内容才自动进入工作手册。
- **DSH 接口升级**：以 0.2.2-rc.1 为基线；不使用 DOM 注入；升级后重新验证侧栏、RPC、工具和上下文接口。
- **SQLite/tokenizer 差异**：若 trigram 不可用，使用 unicode61 + LIKE 回退；不能让搜索功能整体失效。
- **B 站接口/风控**：只读、缓存、重试和退避；B 站登录失效时暂停并提示，不绕过验证。
- **Token 成本**：每个稳定快照一次提取，不逐轮；输入/输出/注入都有上限；用户可暂停或关闭自动提取。
- **隐私**：Cookie 只读使用且不落库；导出/日志做敏感信息扫描。
- **历史数据量**：历史回填按工作区排队、单并发、可暂停；不阻塞当前会话。
- **记忆冲突**：新旧决定冲突时不静默覆盖；工作手册用 revision 记录，由用户确认。

## 13. 交付定义

用户确认本设计后，按此实现**完整最终版本**，不做范围裁剪。实现完成后必须完成第 10 节的全部验收，并给出：

- 插件安装路径与 profile 配置证据；
- 左侧栏入口、主页面和五个页签的真实浏览器截图/操作结果；
- 一次真实会话自动生成纪要和新会话加载简报的证据；
- B 站历史视频导入、搜索、版本历史的证据；
- 自动测试结果；
- 未验证项和剩余风险（如有）。
