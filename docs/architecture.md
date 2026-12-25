# 架构设计 · 题契 Intent2Exam

## 1. 设计目标

| 目标 | 约束 |
|---|---|
| 教师意图可控 | 自然语言 → 可编辑契约；AI 不能改题型、分值、知识点、难度 |
| 生成失败可解释 | 逐题校验、失败原因、重试、整卷校验；不允许静默失败 |
| 评委可复现 | 默认 mock 引擎 + 种子数据；无 Key、无网络也能跑通；10 分钟启动 |
| 真实模型可切换 | 任意 OpenAI 兼容接口；mock/真实共享同一 Provider 接口 |
| 证据可追溯 | 提交历史、原始会话、Prompt 链、单测、E2E、截图；不伪造记录 |
| 单进程交付 | 生产模式一个 Node 进程托管 API + 静态资源 |

## 2. 技术栈

| 层 | 选型 | 说明 |
|---|---|---|
| 前端 | React 18 + Vite 6 + TypeScript + React Router | 无 UI 框架；自建蓝/红/白设计系统（绿色只用于成功状态）；KaTeX 渲染公式 |
| 后端 | Node 24 + Express 4 + TypeScript | 单进程；SSE 推送任务事件 |
| 校验 | zod + 自定义契约/LaTeX 校验 | API 入参 + AI 输出 + 业务语义 |
| 存储 | JSON 文件（`data/db.json`、`data/jobs.json`） | 原子写；单用户；无原生依赖 |
| AI | `mock` / OpenAI 兼容接口 | DeepSeek、OpenAI、通义千问、vLLM 等均可 |
| 测试 | Vitest + Playwright（Chrome） | 9 个单测 + 全链路 E2E |
| 构建 | Vite + tsup + tsc --noEmit | 前端静态资源 + 服务端 bundle |

## 3. 目录结构

```text
intent2exam/
├─ shared/
│  └─ types.ts                 # 前后端共享契约/题目/试卷/报告/任务事件
├─ server/src/
│  ├─ config.ts                # env、路径、mock/真实模式
│  ├─ fixtures.ts              # 示例课程、知识点、10 题演示题库
│  ├─ schemas.ts               # zod 入参与 AI 输出校验
│  ├─ contract.ts              # 契约校验、蓝图编译、单题/整卷校验、补偿契约
│  ├─ seed.ts                  # 示例课程/试卷/演示班级
│  ├─ demoAttempts.ts          # 确定性演示作答
│  ├─ db.ts                    # JSON store（db.json）
│  ├─ jobs.ts                  # 后台任务、事件、SSE 订阅与重放
│  ├─ generation.ts            # 契约 → 蓝图 → 逐题生成 → 校验
│  ├─ grading.ts               # 客观题判分、短答判分、掌握度、AI 解读
│  ├─ routes.ts                # REST + SSE
│  ├─ index.ts                 # Express 入口与静态托管
│  ├─ contract.test.ts         # 9 个单测
│  └─ ai/
│     ├─ types.ts              # Provider 接口
│     ├─ mock.ts               # 无 Key 演示引擎
│     ├─ openai.ts             # OpenAI 兼容 Provider
│     └─ index.ts              # 按配置选择 Provider
├─ web/src/
│  ├─ api.ts                   # fetch / SSE 客户端
│  ├─ utils.ts                 # 状态/标签/掌握度工具
│  ├─ contractCheck.ts         # 客户端即时契约体检
│  ├─ styles.css               # 设计系统
│  ├─ components/              # TopBar / MathText / QuestionBody / Modal 等
│  └─ pages/                   # Dashboard / Studio / ExamStudio / Practice / AttemptReport / ClassReport
├─ scripts/
│  ├─ e2e.mjs                  # 全链路 E2E
│  └─ visual-check.mjs         # 页面截图与 console error 检查
├─ docs/                       # README 的证据材料、Prompt、技术报告
├─ samples/                    # 示例大纲
├─ screenshots/                # 真实浏览器截图
└─ video/                      # 演示视频与素材（录制后放入）
```

## 4. 分层与数据流

```text
┌─────────────────────────────────────────────────────────────┐
│ Presentation  React 18 / Vite / KaTeX / 自建 CSS              │
│ Dashboard · Studio · ExamStudio · Practice · Report          │
└───────────────────────┬─────────────────────────────────────┘
                        │ fetch / EventSource
┌───────────────────────▼─────────────────────────────────────┐
│ Interface  Express 4 + zod                                   │
│ /api/courses · /api/exams · /api/attempts · /api/jobs SSE    │
└───────────────────────┬─────────────────────────────────────┘
                        │
┌───────────────────────▼─────────────────────────────────────┐
│ Application                                                  │
│ contract(validate/compile) · generation(job)                 │
│ grading(objective + provider) · report(mastery + insight)    │
│ jobs(events/replay) · ai(mock | openai)                      │
└───────────────────────┬─────────────────────────────────────┘
                        │
┌───────────────────────▼─────────────────────────────────────┐
│ Persistence  data/db.json · data/jobs.json（原子写）          │
└─────────────────────────────────────────────────────────────┘
```

### 4.1 主流程

```text
教师粘贴大纲
  → AI 抽知识点（可人工改）
  → 教师自然语言意图
  → AI 解析为 ExamContract
  → 客户端 + 服务端校验契约
  → 服务端 compileBlueprint
  → 创建 Exam + Job
  → generation 逐题：AI 生成 → 单题校验 → 失败重试 → 落盘
  → validateExamStructure
  → 教师发布
  → 学生作答 → gradeAttempt（客观规则 + 短答 AI）
  → buildReport（掌握度 + 弱项 + AI 解读）
  → buildRemedialContract → 新 Exam → 同一生成链路
```

## 5. 核心数据模型

```ts
export interface ExamContract {
  totalScore: number;
  durationMinutes: number;
  questionTypes: { type: QuestionType; count: number; scoreEach: number }[];
  difficulty: { easy: number; medium: number; hard: number }; // 百分比，合计 100
  coverage: { kpId: string; minCount: number }[];
  excludedKpIds: string[];
  focusKpIds: string[];
  styleNotes: string;
}

export interface BlueprintSlot {
  index: number;
  type: QuestionType;
  score: number;
  kpId: string;
  kpTitle: string;
  difficulty: Difficulty;
}

export interface Question {
  id: string;
  index: number;
  type: QuestionType;
  score: number;
  kpId: string;
  kpTitle: string;
  difficulty: Difficulty;
  stem: string;
  options: string[];
  answer: string;
  explanation: string;
  rubric: string;
  estimatedMinutes?: number;
  validation: { ok: boolean; issues: string[] };
  origin: 'ai' | 'mock' | 'manual';
  attempts?: number;
}

export interface Exam {
  id: string;
  courseId: string;
  title: string;
  naturalIntent: string;
  contract: ExamContract;
  blueprint: BlueprintSlot[];
  questions: Question[];
  status: 'draft' | 'generating' | 'ready' | 'needs_review' | 'published';
  validation?: ExamValidation;
  jobId?: string;
  kind: 'exam' | 'remedial';
  parentExamId?: string;
}
```

完整类型、Attempt、ExamReport、JobEvent 见 `shared/types.ts`。

## 6. 契约编译器

### 6.1 校验优先级

1. 题型/数量/单题分值/总分；
2. 难度百分比；
3. 覆盖知识点存在、不重复、不与排除冲突、最少题数合计不超总题数；
4. 重点知识点存在且不被排除；
5. 至少保留一个未被排除的知识点。

### 6.2 蓝图编译顺序

1. 按 `questionTypes` 顺序展开槽位（题型、分值）；
2. 先按 `coverage` 顺序分配最少题数；
3. 剩余槽位按 `focusKpIds` 优先、否则非排除知识点循环分配；
4. 难度按百分比用最大余数法分配；
5. 生成 `BlueprintSlot[]`，记录 `kpTitle` 便于 UI。

### 6.3 为什么由服务端编译蓝图

| 方案 | 风险 |
|---|---|
| 让 AI 直接输出整张卷子 JSON | 总分、题型、覆盖、难度、知识点都可能漂移；重试整卷成本高；不可局部修复 |
| 服务端编译蓝图 + AI 逐题填充（本作品） | 结构被锁定；单题失败可重试；可逐题定位问题；可生成“蓝图”可视化 |
| 纯模板组卷 | 可控但内容僵硬，无法利用 AI 的题目生成/解释能力 |

## 7. 生成任务与 SSE

### 7.1 任务生命周期

```text
POST /api/exams（或 /regenerate 或 /remedial）
  → 创建 Exam（generating）
  → jobStore.create('generate-exam')
  → 返回 examId + jobId
  → 浏览器 EventSource /api/jobs/:id/events
  → 服务端先 replay 已有事件，再订阅新事件
  → generation 逐题：
       status → blueprint → status → [generate → validate → question]* → done
  → jobStore 落盘；exam 落盘
```

### 7.2 事件类型

```text
status          阶段/进度/人话状态（解析契约、蓝图、第 N 题、校验、完成）
blueprint       6 个槽位的结构
question        一道题校验通过并落盘
validation      单题校验失败（带 issues）；成功也发一个 ok
question_failed 某槽位 2 次尝试都失败
done            整卷完成（total / ok / failed）
error           任务级错误
```

前端按 `turn.id`/`question.index` 做幂等更新；生成中刷新页面会通过 SSE replay 恢复时间线和已落盘题目。`data/jobs.json` 保留任务记录；服务重启时未完成任务标记 failed，避免“假运行”。

### 7.3 失败处理

- 单题最多 2 次尝试；第二次带上一次校验错误；
- 仍失败：不落盘该题，发 `question_failed`；整卷 `needs_review`；
- 缺题/总分/覆盖/难度任一不满足，禁止发布；
- 真实模型请求失败会显示错误；不会把失败伪装成成功；
- mock 模式加 320/220/240ms 节奏只为录屏可见，不改变结果。

## 8. 判分与学情

### 8.1 客观题

- 单选/判断/多选：服务端归一化（去空格、全角转半角、大小写、字母排序）后确定性比较；
- 正确得满分，错误 0；记录错因标签（答案错误/基础概念/方法应用/综合推理/未作答）；
- 不调用模型，同一答案永远同一分数。

### 8.2 短答

- 真实模式：把题干、参考答案、评分细则、满分、学生作答交给 Provider，返回 0—满分、反馈、错因标签；
- mock 模式：归一化后完全一致直接满分；否则按方法关键词 + 数值结果 + 相似度给 0.4/0.6/0.75 等比例分；示例作答稳定 54 分；
- 服务端 clamp 分数到 [0, max]；空答直接 0。

### 8.3 掌握度

- 按知识点聚合：`earned / possible`，按所有作答计算；
- 薄弱点：掌握度 < 75% 的最多 3 个；若均 ≥75%，取最低 1 个用于补偿；
- 班级平均：每份卷子的得分率平均，保留 1 位小数；
- AI 学情解读必须引用具体人数/平均分/掌握率；失败时回退到确定性模板。

### 8.4 补偿契约

- 1 个薄弱点：单选 1×40 + 简答 1×60；
- 2 个薄弱点：单选 2×20 + 简答 1×60；
- 排除其他知识点；总分 100；时长 30 分钟；复用同一生成/校验链路。

## 9. API 一览

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/health` | 健康检查、AI 模式 |
| GET | `/api/dashboard` | 工作台统计、课程、最近试卷 |
| GET | `/api/sample` | 示例课程/意图/契约/试卷 ID |
| GET | `/api/courses` | 课程列表 |
| GET | `/api/courses/:id` | 课程详情 |
| POST | `/api/courses/analyze` | AI 解析大纲（不落盘） |
| POST | `/api/courses` | 保存课程（可带/解析知识点） |
| POST | `/api/courses/:id/intent` | 自然语言 → 契约 + 校验问题 |
| GET | `/api/exams` | 试卷列表（可 `courseId`） |
| GET | `/api/exams/:id` | 试卷 + 课程 |
| POST | `/api/exams` | 校验契约、创建试卷、启动生成任务 |
| POST | `/api/exams/:id/regenerate` | 未发布/无作答时重新生成 |
| POST | `/api/exams/:id/publish` | 整卷校验通过后发布 |
| POST | `/api/exams/:id/demo-attempts` | 生成确定性演示班级 |
| POST | `/api/exams/:id/remedial` | 根据报告生成补偿卷 |
| POST | `/api/exams/:id/attempts` | 学生提交，判分 |
| GET | `/api/attempts/:id` | 个人报告 |
| GET | `/api/exams/:id/report` | 班级学情 |
| GET | `/api/jobs/:id/events` | SSE 任务流/重放 |

## 10. 前端结构

### 10.1 路由

| 路由 | 页面 | 主要职责 |
|---|---|---|
| `/` | Dashboard | 产品定位、课程、最近试卷、新建课程 |
| `/studio/:courseId` | Studio | 大纲/知识点 + 意图 + 契约编辑器 + 生成入口 |
| `/exam/:examId` | ExamStudio | 生成现场（SSE）、蓝图、逐题卡片、发布 |
| `/practice/:examId` | Practice | 学生作答、答题卡、示例作答 |
| `/attempt/:attemptId` | AttemptReport | 个人分数、知识点、逐题回看 |
| `/report/:examId` | ClassReport | 热力图、薄弱点、AI 解读、补偿卷 |

### 10.2 关键组件

- `QuestionBody`：studio / practice / result 三种模式，分别对应“教师看答案 / 学生作答 / 结果回看”；选项/公式/答案面板只有一份渲染逻辑。
- `MathText`：把 `$...$`、`$$...$$` 转成 KaTeX；服务端已校验 LaTeX，这里做容错。
- `TopBar`：品牌、示例入口、AI 模式徽标（演示引擎/真实模型/未配置 Key）。
- `ExamStudio`：SSE 回放 + 幂等更新；无 jobId 的示例试卷不显示 0% 进度；生成失败槽位保留“待重试”。
- `AnswerSheet`（Practice 内）：题号导航、已作答计数、提交。

### 10.3 UI 设计

- 蓝/红/白主色，无衬线标题与正文，白色卡片、亮蓝主色、红色强调；绿色只用于通过、正确、高掌握等成功状态；
- 生成现场用蓝色面板与白色题目卡形成对比，状态“运行中/任务记录/示例”明确；
- AI 状态：SSE 时间线、进度、逐题落盘、校验失败原因、整卷通过；
- 空/错/加载态：页面加载、接口错误、发布失败、生成失败、判分失败；
- 打印：隐藏顶栏/按钮，题目/报告可打印为 PDF。

## 11. 持久化

- `data/db.json`：`{ courses, exams, attempts }`；
- `data/jobs.json`：`{ jobs }`，事件数组用于 SSE 重放；
- 原子写：临时文件 + rename；
- 启动时：`generating` 任务恢复为 failed/needs_review；示例数据仅在 db 不存在时写入；
- `DATA_DIR` 可改；`data/` 已 gitignore；删除即可重置。

## 12. 安全与鲁棒性

- **本地优先**：服务默认绑定 `127.0.0.1`，单用户；不做公网部署默认。
- **密钥**：`.env` 在 `.gitignore`；服务端读取 Key，前端不接触 Key；示例数据无真实信息。
- **输入校验**：API 全部经 zod；AI JSON 输出经 zod + 业务校验；LaTeX 经 KaTeX 校验；题干去重。
- **提示注入**：大纲/意图是用户内容，进入模型上下文；当前单用户本地场景风险有限；模板要求 JSON，输出仍经过业务校验；不把 AI 输出直接当代码/命令执行。
- **失败可见**：模型失败、校验失败、任务失败都有状态；不静默伪装成功。
- **成本/限流**：逐题调用，题目数上限 50；真实模式无自动重试上限外的回退；演示用 mock 保证稳定。
- **数据边界**：示例课程/试卷/演示班级为虚构；当前不支持 PDF/DOCX 上传、不存真实学校数据。

## 13. 可复现性

- mock 模式无随机数：题库固定、难度分配确定性、判分确定性；
- 种子数据：1 门课程、1 份 6 题示例卷、3 份演示班级；
- 测试：`pnpm test` 9/9；`pnpm e2e` 真实 Chrome 全链路；
- Provider 适配层：`pnpm test:provider` 用本地模拟 OpenAI 服务验证真实模式（首次生成非 JSON → 重试 → 6 题 → 判分 → 学情解读）；
- 提交/标签：P01—P07 模块提交；`v0.1`；P08—P11 文档、身份与最终回填；P04 视频录屏由参赛者补充；
- 原始证据：`docs/prompts/raw/` 的会话记录、构建记录、首条赛题输入、导出说明；
- 账号/Key：无 Key 可复现；真实模式可选。

## 14. 设计取舍与限制

| 取舍 | 原因 | 代价 |
|---|---|---|
| 服务端编译蓝图、AI 只填内容 | 结构可控、可局部重试 | AI 不能参与“题型设计”；教师需在契约里决定结构 |
| 默认 mock | 评委无 Key 可复现、确定 | mock 不是通用出题器；任意大纲需真实模型 |
| JSON store | 10 分钟跑通、无原生依赖 | 不适合多用户/并发 |
| 单进程 + 无登录 | 48h 最小闭环 | 不支持多人协作/权限 |
| 不解析 PDF/DOCX | 聚焦出卷/学情闭环 | 教师需粘贴文本 |
| 逐题完成落盘、非 token 流式 | 结构校验前不能展示半成品 JSON | 不是逐字流，但状态/进度可观察 |
| 示例课程/演示班级 | 无真实数据风险、可复现 | 不是真实学校数据；真实用户验证仍需补充 |
