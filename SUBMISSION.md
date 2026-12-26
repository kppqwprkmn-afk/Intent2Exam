# 提交清单 · 题契 Intent2Exam

> 用途：按国赛要求逐项核对，避免漏交。  
> 当前状态：**应用、测试、README、技术文档、7:50 字幕版成片、AI 协同现场录屏与原始素材已就绪**；仍需参赛者本人确认身份/指导教师、报名缴费与最终提交。

## 一、赛规材料对照

| 赛规要求 | 本包对应文件 | 状态 |
|---|---|---|
| 代码仓库（GitHub/Gitee，Public 或评审可访问） | `kppqwprkmn-afk/Intent2Exam`；已 Public；最终 `v1.6` | ✅ |
| 完整细粒度 Git 提交历史 | `git log --oneline --reverse` | ✅ P01—P07 模块提交；后续文档/视频提交继续追加 |
| Prompt 历史（≥3 个核心功能迭代） | `docs/prompts/README.md`、`P01—P03`、`raw/` | ✅ 人类原文 + AI 自主迭代 + 原始会话 + 视频现场三条链 |
| 原始 AI 对话导出/截图/录屏 | `docs/prompts/raw/session-transcript.md`、`session-messages.jsonl`、`raw/assets/` | ✅ 已补入脱敏 DSH 截图与 AI 段录屏 |
| README 10 分钟复现 | `README.md` 第 3 节；`.env.example` | ✅ |
| 环境配置/依赖清单/环境变量模板 | `.env.example`、`pnpm-lock.yaml`、`package.json` | ✅ |
| 演示视频（5—8 分钟，MP4 1080p） | `video/Intent2Exam-demo.mp4`（7:50，旁白+字幕） | ✅ |
| 视频含 ≥2 分钟 AI 协同过程复现 | `video/Intent2Exam-demo.mp4` 5:00—7:30 | ✅ 2:30 |
| 技术文档 PDF（≤30 页） | `docs/technical-report.pdf`（当前 21 页） | ✅ 先填封面身份再重新生成 | 
| 原创性 / 非开源包装 | 从零新建；旧作品未进入仓库；依赖为公开基础库 | ✅ |
| 真实问题 / 完整闭环 | 大纲→契约→生成→发布→学生→学情→补偿卷 | ✅ |
| 组别选择（研究生/A/B/C） | 以报名系统为准 | ⚠️ 按学籍选择，选错无条件取消资格 |

## 二、提交前确认

1. **仓库地址**：公开仓库已创建并填入 README；确认最终 `v1.6` 推送成功、tags 可见、无痕窗口可访问。

   ```bash
   git remote add origin https://github.com/kppqwprkmn-afk/Intent2Exam.git
   git push -u origin master --tags
   ```

   推送后在无痕窗口打开仓库，确认未登录也能看到代码、README、`docs/prompts/raw/` 与 `docs/technical-report.pdf`。

2. **身份信息**：组别 A 组 / 姓名 潘欣微 / 学校 广州理工学院已填入 `docs/technical-report.md`；指导教师确定后补填。再执行：

   ```bash
   pnpm build:report
   ```

   重新生成 `docs/technical-report.pdf`。同时把 README 顶部的身份信息填好。

3. **AI 协同录屏**：已完成 2026-12-26 DSH 现场录屏；脱敏截图/录屏片段已放 `docs/prompts/raw/assets/`，完整原始文件保留在本机；未用后期配音伪造 AI 回复。

4. **演示视频**：已按分镜合成 7:50、1920×1080 的 `video/Intent2Exam-demo.mp4`；已补录旁白并烧录字幕，音轨与画面同步。

5. **原始 Prompt 截图/录屏**：已按 `docs/prompts/raw/assets/README.md` 放入 DSH 界面截图、3 条 Prompt 链截图与 AI 段录屏；完整原始录屏保留在本机。

6. **国赛报名与提交**：确认报名、缴费、组别；以赛事个人中心显示的精确截止时间为准；按官方入口上传作品/材料，保存提交回执。

## 三、视频规格自检

- [x] 5—8 分钟，MP4，1920×1080，H.264 + AAC（本片 7:50）；
- [x] ≥2 分钟 AI 协同过程复现（2:30，真实 DSH 录屏）；
- [x] 演示覆盖：工作台 → 命题工坊 → 生成现场 → 发布 → 学生 54 分 → 班级学情 → 补偿卷；
- [x] 使用 `video/cards/` 字卡与 `video/EDITING.md` 时间线；
- [x] 没有 Key、个人数据、无关窗口、系统通知（AI 段已裁去桌面/侧栏）；
- [x] 旁白与字幕对应（已按“短句直述、对老师用敬语、避免‘你’与‘一句话’”口径录制/烧录）；
- [x] 文件名 `Intent2Exam-demo.mp4`。

## 四、技术文档自检

- [ ] PDF 页数 ≤30（当前 21 页，填身份后重新生成再看一遍）；
- [ ] 封面身份信息完整；
- [ ] 重点章节：意图控制、架构设计、可复现性论证（第 2、3、4 章）；
- [ ] 截图清晰、表格不溢出、页脚页码正常；
- [ ] 真实模型/演示模式边界、未验证项如实写明。

## 五、仓库自检

```bash
git status --short
git log --oneline --reverse
git tag --list
pnpm install
pnpm build
pnpm test
pnpm e2e
pnpm test:provider
```

- [ ] `git status` 干净；`data/`、`data-e2e/`、`data-openai-test/`、`.env`、`node_modules/` 未被提交；
- [ ] `git log` 能看到 P01—P07 模块提交，不是单一 initial commit；
- [ ] `v0.1`、`v1.0`、`v1.1`、`v1.2`、`v1.3`、`v1.4`、`v1.5` 与 `v1.6` tag 存在；
- [ ] `pnpm install` 后 `allowBuilds`/esbuild 不被卡住；
- [ ] `pnpm test` 9/9；`pnpm e2e` `{ok:true,liveScore:"54"}`；`pnpm test:provider` `{ok:true}`；
- [ ] 干净快照验证：`git archive HEAD` 解压到无依赖/无数据目录后 `pnpm install --frozen-lockfile && pnpm build && pnpm test && pnpm e2e`；记录见 `docs/REPRO_CLEAN_INSTALL.md`；
- [ ] 可选：按 `docs/REAL_MODEL_TEST.md` 填 `.env` 后跑 `pnpm test:openai`，确认真实模型可用（会消耗 API 额度）；
- [ ] 浏览器打开 http://127.0.0.1:8790 看到示例数据，无 console error；
- [ ] 仓库为 Public；无密钥、无个人网盘链接、无真实学生/教师数据。

## 六、口径与边界（答辩时可能被问）

- **示例数据是虚构的**：课程、试卷、演示班级均为演示；没有真实学校/教师/学生数据。
- **默认 mock 不是没接 AI**：mock 是确定性演示引擎，保证无 Key 可复现；界面明确标注；真实模式切 OpenAI 兼容接口。
- **Git 提交集中在 21:32**：应用在一个连续 AI 会话跑通后按模块整理成 7 个提交，没有改写时间；更细的真实顺序在 `docs/prompts/raw/`。
- **没有省赛基线**：人类在 P01 明确放弃旧作品、从零新建方案 A；旧作品代码/材料未进入本仓库。
- **AI 判分是参考**：客观题规则判分；短答按 rubric；教师可复核；不用于高利害考试。
- **没有真实用户访谈**：示例课程/演示班级为虚构；真实教师/学生验证是下一步。
- **真实 Key 未端到端实测**：按用户决定本次提交采用 mock 演示；适配层已用本地模拟 OpenAI 服务验证；真实 Key 模式为可选。

## 七、组别提醒

| 你的身份 | 只能报 |
|---|---|
| 研究生 | 研究生组 |
| 985/211 本科生 | A 组或研究生组 |
| 非 985/211 普通本科 | B 组或更高 |
| 高职高专 | C 组或更高 |

报名时以学籍为准；组别选错会被无条件取消资格。这一项 AI 不能替你判断。
