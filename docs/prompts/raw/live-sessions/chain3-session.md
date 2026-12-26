# chain3 · Playwright 链接选择器重复匹配排查

> 对应 P04 链：链 3：E2E 的 Playwright 选择器同时匹配两个链接；最小修复 exact: true，整链 54 分。
> 来源：DeepSeek Harness 会话 `session-583ee702-c967-4972-b3a9-31dfac77090a`；工作区 `ai-collab-recording/chain3`；会话创建 2026-12-26 16:01:46；录屏时间 2026-12-26 16:10。
> 模型：DeepSeek Harness / `deepseek-flash`（界面显示 `DeepSeek-V4.1-Flash Max`）。
> 成片位置：`video/Intent2Exam-demo.mp4` 的 6:50—7:30。

> 导出说明：保留真实人类 Prompt、AI 可见回复、工具调用与结果；过滤内部推理、系统提示、技能/工作区注入与系统提醒。完整原始 `.jsonl.zstd` 保留在本机，未公开。

## 1. 人类 Prompt

```text
运行 pnpm e2e 时，流程在“班级学情”这一步失败：
page.getByRole('link', { name: '班级学情' }).click() 报 strict mode violation，匹配到两个链接：“返回班级学情”和“班级学情”。
我在临时分支把 scripts/e2e.mjs 里的 exact: true 去掉了，用来重现。请阅读 scripts/e2e.mjs、web/src/pages/AttemptReport.tsx，判断这是产品 Bug 还是测试选择器问题；解释 Playwright 的 accessible name 匹配为什么同时命中两个链接；给出最小修复，只改测试选择器，不改产品文案和业务断言。
验收：pnpm e2e 通过，liveScore 仍为 54，console error 仍为 0，输出 ok: true 和截图列表。
```

## 2. AI 可见回复

### 结论：这是测试选择器的问题，并非产品 Bug

**还原现场**：临时分支只把 [e2e.mjs](scripts\e2e.mjs#L108) 里的 `exact: true` 删掉了，其他内容没有改动。当前工作区已经恢复为 `exact: true`，`git diff` 为空，说明它与 HEAD 的原版一致。

#### 为什么一个选择器同时匹配到两个链接

在 [AttemptReport.tsx](web\src\pages\AttemptReport.tsx#L81-L103) 中，页面确实有两个指向同一路由 `/report/${exam.id}` 的链接：

- `PageHeader` 返回链接：`backLabel="返回班级学情"`，可访问名称是**“返回班级学情”**（图标不参与命名，名称来自文本）。
- 操作区按钮：`<Link to={/report/${exam.id}>班级学情</Link>`，可访问名称是**“班级学情”**。

Playwright 的 `getByRole(role, { name })` 默认并非全字匹配：

1. 它先按 ARIA 规则计算元素的 **accessible name**，也就是把元素内文本规范化（去掉首尾空白、合并连续空白）后作为名称。
2. 默认 `name` 匹配是**大小写不敏感的子串匹配**（substring），而 `exact: true` 才要求名称去空白后与整个字符串完全相等。

因此 `{ name: '班级学情' }` 会同时命中 `"返回班级学情"` 和 `"班级学情"` 两个元素；等到严格模式（strict mode）检查 locator 解析到的元素是否唯一时，检查失败，于是抛出 strict mode violation。这并不是页面上出现了错误链接：两个入口都跳转到同一个班级学情页，只是同一页面的返回入口和操作入口重复，产品行为也没有坏。

#### 最小修复

只改这一行测试选择器：

```js
await page.getByRole('link', { name: '班级学情', exact: true }).click();
```

`exact: true` 要求全文精确等于“班级学情”，因此“返回班级学情”不再命中；链接的跳转目标 `/report/...` 与业务断言都未改动，产品文案也保持原样。

#### 验收结果

已运行 `pnpm e2e` 并通过，输出为：

```json
{
  "ok": true,
  "liveScore": "54",
  "screenshots": [
    "screenshots/e2e-generation.png",
    "screenshots/e2e-exam-ready.png",
    "screenshots/e2e-exam-published.png",
    "screenshots/e2e-practice.png",
    "screenshots/e2e-attempt.png",
    "screenshots/e2e-report.png",
    "screenshots/e2e-remedial.png",
    "screenshots/e2e-new-course.png"
  ]
}
```

脚本中的 `if (errors.length) throw ...` 没有触发，所以 console error 为 0；`liveScore === '54'` 的断言也通过；8 张截图均已生成在 `screenshots/` 下。补充说明：本次运行需要放宽沙箱权限，因为 Playwright 启动 Chrome 依赖命名管道，在受限模式下会报 `spawn EPERM`；这是执行环境限制，与用例本身无关。

## 3. AI 执行轨迹（工具调用摘要）

| # | 工具与关键调用 | 结果摘要 |
|---|---|---|
| 1 | `read` `scripts/e2e.mjs` | 读取成功（6417 字符） |
| 2 | `read` `web/src/pages/AttemptReport.tsx` | 读取成功（9080 字符） |
| 3 | `pwsh` Inspect workspace git status and branches — `git status --porcelain; git branch --show-current; git diff --stat` | M scripts/e2e.mjs / demo/ai-collab / scripts/e2e.mjs \| 2 +- / 1 file changed, 1 insertion(+), 1 deletion(-) |
| 4 | `pwsh` Show reproduction diff and package scripts — `git diff -- scripts/e2e.mjs; Get-Content package.json -Raw` | diff --git a/scripts/e2e.mjs b/scripts/e2e.mjs / index 5c9400b..e9149cc 100644 / --- a/scripts/e2e.mjs / +++ b/scripts/e2e.mjs / @@ -105,7 +105,7 @@ try { / assert(liveScore === '54', `示例作答期望 54 分，实际 ${liveScore}`); / // 5. 班级学情 → 补充演示班级 / -  await page.getByR… |
| 5 | `read` `web/src/components/PageHeader.tsx` | 读取成功（1132 字符） |
| 6 | `apply_patch` 修改文件 | Success. Updated the following files: M scripts\e2e.mjs |
| 7 | `pwsh` Run e2e suite after restoring exact match — `pnpm e2e` | [stderr] / pnpm : 无法将“pnpm”项识别为 cmdlet、函数、脚本文件或可运行程序的名称。请检查名称的拼写，如果包括路径，请确保路径正确，然后再试一次。 / 所在位置 行:1 字符: 129 / + ... ; $OutputEncoding = [System.Text.UTF8Encoding]::new($false); pnpm e2e / +                                                                  ~~~~ /… |
| 8 | `load_workspace_dependencies` 读取本机 Node/pnpm/Python 路径 | 返回 Node/pnpm/Python 路径 |
| 9 | `pwsh` Run e2e suite with bundled pnpm — `& '<本机路径>\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe' '<本机路径>\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\pnpm\bin\pnpm.mjs' e2e` | [ELIFECYCLE] Command failed with exit code 1. / [stderr] / $ node scripts/e2e.mjs / browserType.launch: spawn EPERM / Call log: / [2m  - <launching> C:\Program Files\Google\Chrome\Application\chrome.exe --disable-field-trial-config --disable-background-networ… |
| 10 | `pwsh` Run e2e suite with Chrome access — `& '<本机路径>\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe' '<本机路径>\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\pnpm\bin\pnpm.mjs' e2e` | { / "ok": true, / "liveScore": "54", / "screenshots": [ / "screenshots/e2e-generation.png", / "screenshots/e2e-exam-ready.png", / "screenshots/e2e-exam-published.png", / "screenshots/e2e-practice.png", / "screenshots/e2e-attempt.png", / "screenshots/e2e-report… |
| 11 | `pwsh` Confirm final selector and screenshot files — `git diff -- scripts/e2e.mjs; Get-ChildItem screenshots/e2e-*.png \| Select-Object Name, Length` | Name                   Length / ----                   ------ / e2e-attempt.png         90407 / e2e-exam-published.png 264896 / e2e-exam-ready.png     281829 / e2e-generation.png     273004 / e2e-new-course.png     153509 / e2e-practice.png        84883 / e2e-… |

工具调用共 11 次。
