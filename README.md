# 工作记忆（dsh-work-memory）

DSH 左侧栏极简工作记忆：每个完成的任务自动提炼精华，自动同步 B 站历史视频。

## 功能

- 左侧栏入口「工作记忆」。
- 自动提炼：每个完成的任务（DSH turn/end）自动生成一条精炼纪要；寒暄/无实质任务自动跳过。
- 记忆：任务纪要 / 会话纪要 / 工作收获；可搜索、删除；手动补记只用于修正。
- B站成果：同步账号全部历史视频（BVID、标题、简介、标签、状态、时长、播放/点赞）。
- 数据只存本机；不保存 Cookie、密钥和完整聊天记录。
- 无 npm 依赖，不需要额外 LLM key（复用 DSH 默认模型）。

## 安装

```powershell
& 'C:\Users\Administrator\AppData\Local\Programs\DeepSeek Harness\resources\runtime\cli\bin\dsh.cmd' plugin --profile desktop add link:D:\Sam\dsh-work-memory
```

安装后刷新/重载 DSH 客户端。左侧栏出现「工作记忆」即成功。

## 自动提炼

- 监听 DSH `session/event` 的 `turn/end`；只处理 `reason.kind = completed` 的任务。
- 读取本轮的用户请求、助手答复和工具调用名，不读完整历史，不存原始聊天。
- 用 DSH 默认模型提炼出 JSON：标题 ≤24 字、正文 2–3 句 ≤120 字，包含目标、结果、关键验证。
- 每个 `sessionId + turn` 只写一次；重复或输出格式不正确会记录错误，不重复写入。
- 不再需要手动保存；页面每 5 秒自动刷新一次。

## 数据

- 状态文件：`~/.dsh/storages/work-memory/state.json`
- 同步凭据：只读本机 `~/.codex/skills/v2rayn-node-test/web/data/bili_cookies.json`；可用 `WORK_MEMORY_BILI_COOKIES` 指定，Cookie 不落盘。
- B 站接口只读，不自动上传/修改/删除视频。

## 当前边界

- 每次“完成的 DSH turn”算一个任务；被中止/失败的任务不自动记录。
- 自动提炼依赖 DSH 默认模型；模型不可用或输出异常时页面显示失败原因。
- 成果同步覆盖当前 B 站账号全部历史视频（84 条）。
