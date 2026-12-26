<div style="position:relative;overflow:hidden;background:linear-gradient(135deg,#0b3b8f 0%,#155eef 100%);color:#ffffff;padding:11mm 12mm;border-radius:3mm;margin-bottom:6mm;">
  <div style="color:#dbe7ff;font-size:8pt;font-weight:700;letter-spacing:0.18em;">INTENT2EXAM · TEACHER REVIEW · v1.2</div>
  <div style="font-family:'Microsoft YaHei','PingFang SC','Noto Sans SC',sans-serif;font-size:28pt;font-weight:800;margin-top:7mm;letter-spacing:-0.02em;">题契 Intent2Exam</div>
  <div style="color:#dbe7ff;font-size:13pt;margin-top:3mm;">给老师先看 · 作品与材料总览</div>
  <div style="color:#dbe7ff;font-size:8.5pt;margin-top:9mm;line-height:1.7;">全国高校 Vibe Coding 开发挑战赛 · 国赛<br/>A 组 · 潘欣微 · 广州理工学院 · 指导教师：待定（如有）</div>
  <div style="position:absolute;right:12mm;top:11mm;width:16mm;height:16mm;border:1.5pt solid #ff8a80;border-radius:2mm;display:flex;align-items:center;justify-content:center;color:#ffffff;background:#e53935;font-size:24pt;font-weight:700;font-family:'Microsoft YaHei','PingFang SC',sans-serif;">契</div>
</div>

# 一句话

**教师用自然语言描述“想考什么”，系统把它编译成可编辑、可校验的命题契约；服务端锁定题型、分值、知识点、难度，AI 只填题目内容；逐题/整卷校验通过后发布，学生作答、AI 判分、班级学情、薄弱点补偿卷形成闭环。**

## 解决什么问题

- 教师手工出卷要 2—4 小时；通用 AI 出题常常不贴大纲、结构不可控、失败后整卷重来。
- 学生只拿到一个总分，不知道错在哪个知识点、下一步补什么。
- 教师只看到平均分，看不到班级在知识点上的掌握结构。

## 核心闭环

```text
大纲/知识点 → 自然语言意图 → ExamContract（可编辑）
→ 服务端编译蓝图（题型/分值/知识点/难度锁定）
→ AI 逐题生成 → 单题校验 → 失败带原因重试 → 整卷校验
→ 发布 → 学生作答（客观题规则判分 + 简答按 rubric）
→ 个人报告 → 班级热力图 → 薄弱点补偿卷
```

## 已验证的结果

| 项目 | 结果 |
|---|---|
| 示例试卷 | 6 题 / 100 分 / 5 个知识点 / 2 基础 + 3 中等 + 1 拔高 |
| 示例学生 | 54 / 100；全对 3 题、部分 2 题、未得 1 题 |
| 班级（视频流程） | 4 份 / 平均 72.8 / 2 个薄弱点 → 3 题补偿卷 |
| 单测 / E2E | 9/9；`{"ok":true,"liveScore":"54"}`；console error 0 |
| 干净快照 | 无 `node_modules/`、`data/`、`dist/` 的 `git archive HEAD` 通过 install/build/test/e2e |
| 真实模型适配层 | 本地模拟 OpenAI 服务验证通过；本次提交按 mock 演示，不依赖真实 Key |

> 54 分是**演示引擎（Mock）**下的整链回归基线，不是真实大模型跑出来的；真实模式下简答判分可能不同。

<div style="page-break-before: always;"></div>

## 当前状态（如实）

- 默认 `AI_MODE=mock`：无 Key、无网络可复现；界面标“演示引擎/演示题库/演示班级”。
- 真实模型模式是同一 Provider 接口，配置 `.env` 后切换；真实 Key 不在本包内。
- 界面已采用蓝/红/白主色 + 绿色成功状态，按评审阅读顺序整理了截图、报告与材料。
- 7:50 成片已补入（`video/Intent2Exam-demo.mp4`，字幕已烧录、无旁白）；AI 协同段 2:30；脱敏截图/录屏在 `docs/prompts/raw/assets/`，完整原始录屏保留在本机。
- 示例课程、试卷、演示班级为虚构演示数据；没有真实教师/学生访谈。
- 不解析 PDF/DOCX；单进程 JSON 存储；未做多租户/鉴权。

## 5 分钟阅读路径

1. 本文件 → 2. 技术报告 PDF（`01-作品说明与技术文档/`）→ 3. 10 张截图（`04-截图与验收/`）→ 4. Prompt 原始证据（`03-AI协同与Prompt原始证据/`）→ 5. 复现/测试（`05-复现、测试与提交材料/`）→ 6. 完整源码/Git（`06-源代码仓库（Intent2Exam）/`）。

## 文件夹用途

| 文件夹 | 用途 |
|---|---|
| `00-先看这里（必读）` | 阅读路径、作品概览、目录说明、参赛者本地配置入口 |
| `01-作品说明与技术文档` | 一页说明 + 21 页技术报告 PDF |
| `02-演示视频与录制素材` | 分镜、AI 协同脚本、字卡、字幕、截图索引、剪辑时间线、7:50 成片 |
| `03-AI协同与Prompt原始证据` | P01—P04 Prompt 链、原始会话、构建记录、原始素材目录 |
| `04-截图与验收` | 10 张真实浏览器截图 |
| `05-复现、测试与提交材料` | 干净快照复现、测试、架构、演进、评审对照、提交清单 |
| `06-源代码仓库（Intent2Exam）` | 完整源码 + `.git` 历史/tags；Public 仓库本体 |

> 每个子文件夹的用途见 `00-先看这里（必读）/01-文件夹用途一览.md`；源代码内部保留 `server/`、`web/` 等技术目录名以保证构建与导入。

## 怎么运行（复现）

```powershell
# 进入 06-源代码仓库（Intent2Exam）
pnpm install
pnpm build
pnpm start
# http://127.0.0.1:8790
```

测试：`pnpm test`（9/9）、`pnpm e2e`（`{"ok":true,"liveScore":"54"}`）、`pnpm test:provider`（本地模拟 OpenAI 服务）。

> 公开仓库：[kppqwprkmn-afk/Intent2Exam](https://github.com/kppqwprkmn-afk/Intent2Exam)
