# P04 现场会话记录（chain1 / chain2 / chain3）

这三份会话是 2026-12-26 在 DeepSeek Harness 中录制 P04 三条现场 Prompt 链时留下的原始会话。对应工作区为 `ai-collab-recording/chain1`、`chain2`、`chain3`。

| 链 | 会话标题 | 可读记录 | 过滤后机器可读版 | 成片位置 |
|---|---|---|---|---|
| 链 1 | 难度配额分配逻辑与测试覆盖分析 | [chain1-session.md](chain1-session.md) | [chain1-session.jsonl](chain1-session.jsonl) | 5:12—5:58 |
| 链 2 | 简答题完全一致时未判满分根因 | [chain2-session.md](chain2-session.md) | [chain2-session.jsonl](chain2-session.jsonl) | 5:58—6:50 |
| 链 3 | Playwright 链接选择器重复匹配排查 | [chain3-session.md](chain3-session.md) | [chain3-session.jsonl](chain3-session.jsonl) | 6:50—7:30 |

## 导出范围

- 保留：真实人类 Prompt、AI 可见回复、工具调用（含参数）与工具结果。
- 过滤：模型内部推理、系统提示、工作区/技能注入、系统提醒等内部上下文。
- 脱敏：本机用户名路径已替换为 `<本机路径>` 或 `<本机工作区>`；三条临时工作区路径已按仓库相对路径展示。
- 原始 `.jsonl.zstd` 会话文件保留在本机，未放入 Git。
- DSH 工作区列表截图：[dsh-workspaces-chain123.png](../assets/dsh-workspaces-chain123.png)

> 这里的“可见回复”是 DSH 界面中真正显示给参赛者的 AI 文本；内部推理不属于对话内容，因此没有公开。
