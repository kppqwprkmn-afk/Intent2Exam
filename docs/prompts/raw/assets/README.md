# 原始截图 / 录屏

## 已补入（2026-12-26）

- `ai-collab-2m30.mp4`：AI 协同段 2:30，来自 2026-12-26 DSH 现场录屏；已裁去桌面/侧栏/账号和结尾 OBS 画面。
- `chain1-prompt.png`、`chain1-contract.png`：链 1 的 Prompt 与结论截图。
- `chain2-prompt.png`、`chain2-mock-75.png`：链 2 的 Prompt 与 23/30→30/30 修复截图。
- `chain3-prompt.png`、`chain3-e2e-exact.png`：链 3 的 Prompt 与 E2E 结果截图。
- `dsh-workspaces-chain123.png`：DSH 工作区列表中 chain1/chain2/chain3 三个现场会话的截图。
- 上述 6 张截图均从原始录屏裁剪，只保留 DSH 对话区；完整原始录屏（含桌面与侧栏）保留在参赛者本机 `Videos`，不随包提交。
- 三条现场会话的脱敏可读记录、过滤后 JSONL 与工具执行轨迹见 [../live-sessions/](../live-sessions/)。

以下为收集要求与注意事项：

- DSH 界面截图：至少 3 张，能看清用户输入、AI 回复与关键代码/修复；
- AI 协同过程录屏：原始文件（mp4/mov），保留至少 2 分钟可用片段；
- 3 条 Prompt 链的现场输入/输出截图（与 `docs/video-ai-collaboration-script.md` 对应）；
- 若工具支持导出聊天记录，也放一份原始导出 JSON/HTML。

注意：

- 不要放 `.env`、API Key、Cookie、个人网盘链接、真实学生/教师个人信息；
- 截图中如出现个人路径或姓名，请先打码；
- 最终提交时，本目录的文件应与 `docs/prompts/` 的索引、视频时间点一一对应。
