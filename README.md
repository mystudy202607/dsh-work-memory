# 工作记忆（dsh-work-memory）

DSH 左侧栏极简工作记忆：每个完成的任务自动提炼精华，自动同步 B 站历史视频。

演示视频：[2 分钟实测](https://www.bilibili.com/video/BV1KhSEzBESu)

## 功能

- 左侧栏入口「工作记忆」。
- 自动提炼：每个完成的任务（DSH turn/end）自动生成一条精炼纪要；寒暄/无实质任务自动跳过。
- 记忆：任务纪要 / 会话纪要 / 工作收获；可搜索、删除；手动补记只用于修正。
- B站成果：同步账号全部历史视频（BVID、标题、简介、标签、状态、时长、播放/点赞）。
- 数据只存本机；不保存 Cookie、密钥和完整聊天记录。
- 无 npm 依赖，不需要额外 LLM key（复用 DSH 默认模型）。

## 安装

```powershell
git clone https://github.com/mystudy202607/dsh-work-memory.git
dsh plugin --profile desktop add link:<克隆目录>\dsh-work-memory
```

安装后刷新/重载 DSH 客户端。左侧栏出现「工作记忆」即成功。需要在 DSH 中已配置可用的默认模型，自动提炼才会工作。

## 自动提炼

- 监听 DSH `session/event` 的 `turn/end`；只处理 `reason.kind = completed` 的任务。
- 读取本轮的用户请求、助手答复和工具调用名，不读完整历史，不存原始聊天。
- 用 DSH 默认模型提炼出 JSON：标题 ≤24 字、正文 2–3 句 ≤120 字，包含目标、结果、关键验证。
- 每个 `sessionId + turn` 只写一次；重复或输出格式不正确会记录错误，不重复写入。
- 自动摘要强制关闭推理（reasoning off），避免默认 max reasoning 吃掉输出；空返回、截断或非法 JSON 会自动重试一次。
- 登录、验证码、2FA、密钥、Cookie 等敏感内容自动跳过，不写入记忆。
- 不再需要手动保存；页面每 5 秒自动刷新一次。

## 数据

- 状态文件：`~/.dsh/storages/work-memory/state.json`
- 同步凭据：默认读取作者本机 `~/.codex/skills/v2rayn-node-test/web/data/bili_cookies.json`；其他环境请用 `WORK_MEMORY_BILI_COOKIES` 指定自己的 B 站 Cookie JSON。Cookie 不写入插件状态。
- B 站接口只读，不自动上传/修改/删除视频。

## 当前边界

- 每次“完成的 DSH turn”算一个任务；被中止/失败的任务不自动记录。
- 自动提炼依赖 DSH 默认模型；模型不可用或输出异常时页面显示失败原因。
- 自动提炼只记录结论与证据摘要，不替代对原始材料的核对；自动记忆也不是自动把全文塞回模型上下文。
- 成果同步覆盖当前 B 站账号全部历史视频（作者本机实测 84 条；数量随账号变化）。
- 自动提炼和自动同步都只在你本机运行；需要自行配置 DSH 与 B 站登录态，不要提交 Cookie、凭证或真实聊天记录。

## 许可

MIT。见 [LICENSE](LICENSE)。
