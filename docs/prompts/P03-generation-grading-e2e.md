# P03 · 生成、判分与端到端：让失败可见、让修复可验证

> 本条是 P01 总目标触发下的 AI 自主执行迭代，**不是**人类逐条输入的 Prompt。真实 Bug、修复与验证见 `raw/build-log.md`；视频 P04 将用人类现场 Prompt 复现同类问题。

## 人类意图（总目标）

来自 P01：48 小时内从零做出可演示的闭环；默认无 Key 可复现；真实模型可选；过程可追溯。

## AI 执行计划（真实）

1. AI Provider 抽象：`mock` 演示引擎 + OpenAI 兼容接口；JSON 输出经 zod 校验，失败带错误反馈重试。
2. 后台任务与 SSE：`jobStore` 持久化任务事件；`generation.ts` 逐题生成、单题校验、最多 2 次重试、整卷校验。
3. 判分与学情：客观题规则判分；短答 AI 按 rubric 判分；掌握度聚合；AI 学情解读。
4. REST + SSE API：课程/契约/试卷/发布/作答/报告/补偿卷/任务流。
5. 前端：工作台、命题工坊、生成现场、学生端、答题报告、班级学情、新建课程。
6. E2E：独立端口 + 真实 Chrome 走完整链路。

## 真实修复（对应 `raw/build-log.md`）

| 编号 | 现象 | 修复 | 验证 |
|---|---|---|---|
| F1 | `chatJson<T>` 返回 `unknown`，Provider 方法无法推断 | `T extends z.ZodTypeAny` + `Promise<z.infer<T>>` | `tsc --noEmit` 通过 |
| F2 | `/api/sample` 漏 `examId`，示例试卷入口不稳定 | 补 `SAMPLE_EXAM_ID` | 接口返回正确；E2E 进入示例 |
| F3 | mock 短答与参考答案完全一致只得 75% | 归一化后完全相等直接满分 | E2E `liveScore: "54"` |
| F4 | 种子示例试卷左侧显示 0% 进度 | 无任务时隐藏进度/时间线，显示示例说明 | 截图与 E2E |
| F5 | E2E “班级学情”链接匹配两个元素 | `exact: true` | E2E 通过 |
| F6 | 演示作答中的 `x^2` 被当作结果 2 | 改写演示作答 | E2E 稳定 54 分 |
| F7 | mock 生成瞬时完成，看不到状态流转 | 仅 mock 增加 320/220/240ms 节奏 | 生成现场截图 37% / 2/6 题 |

## 验证

```text
$ node node_modules/typescript/bin/tsc --noEmit   # 通过
$ pnpm test                                         # 9/9
$ pnpm e2e                                          # {"ok": true, "liveScore": "54"}
浏览器 console error：0
```

## 产物与提交

- `server/src/ai/`、`server/src/jobs.ts`、`server/src/generation.ts`、`server/src/grading.ts`、`server/src/routes.ts`、`server/src/index.ts`；
- `web/src/` 全部页面与组件；
- 提交：`1244923`（P04）、`fba71b8`（P05）、`bb2a237`（P06）、`f188a99`（P07）；本链的 P03 是功能迭代链编号，提交编号见括号；
- 截图：`screenshots/03-generation.png` ~ `09-remedial.png`。

## 与视频 P04 的关系

视频 P04 的第二、三条现场 Prompt 会分别围绕“真实 Bug 修复”和“回归验证”展开（见 `docs/video-ai-collaboration-script.md`）。本文件记录的是实际已经发生并验证的 Bug；录屏时应在临时分支/副本中重现，或请 AI 对当前代码做 review + 回归测试，不伪造历史。
