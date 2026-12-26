# 工作记忆（dsh-work-memory）

DSH 左侧栏极简工作记忆：手动记会话/收获，自动同步 B 站历史视频。

## 功能

- 左侧栏入口「工作记忆」。
- 记忆：会话纪要 / 工作收获，手动保存、搜索、删除。
- B站成果：同步账号全部历史视频（BVID、标题、简介、标签、状态、时长、播放/点赞）。
- 数据只存本机；不保存 Cookie、密钥和完整聊天记录。
- 无 npm 依赖，不需要 LLM key。

## 安装

```powershell
& 'C:\Users\Administrator\AppData\Local\Programs\DeepSeek Harness\resources\runtime\cli\bin\dsh.cmd' plugin --profile desktop add link:D:\Sam\dsh-work-memory
```

安装后刷新/重载 DSH 客户端。左侧栏出现「工作记忆」即成功。

## 数据

- 状态文件：`~/.dsh/storages/work-memory/state.json`
- 同步凭据：只读本机 `~/.codex/skills/v2rayn-node-test/web/data/bili_cookies.json`；可用 `WORK_MEMORY_BILI_COOKIES` 指定，Cookie 不落盘。
- B 站接口只读，不自动上传/修改/删除视频。

## 当前边界

- 会话/收获由用户或 AI 手动保存；本版本不做自动 LLM 摘要。
- 成果同步目前覆盖当前 B 站账号全部历史视频（84 条）。
