/**
 * 真实 OpenAI 兼容接口的端到端冒烟测试。
 * 运行前在仓库根目录创建 .env（不要提交），设置 AI_MODE=openai 与 Key；
 * 本脚本不会打印 Key。测试走 2 题小卷（1 单选 50 + 1 简答 50）。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import dotenv from 'dotenv';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const APP_PORT = 8793;
const BASE = `http://127.0.0.1:${APP_PORT}`;
const DATA_DIR = './data-real-smoke';
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function json(pathname, init) {
  const response = await fetch(`${BASE}${pathname}`, init);
  const text = await response.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    /* 非 JSON 响应 */
  }
  if (!response.ok) {
    throw new Error(`${pathname} ${response.status}: ${text.slice(0, 500)}`);
  }
  return data;
}

async function waitHealth() {
  for (let i = 0; i < 120; i += 1) {
    try {
      const response = await fetch(`${BASE}/api/health`);
      if (response.ok) return response.json();
    } catch {
      /* 等待启动 */
    }
    await wait(300);
  }
  throw new Error('应用未启动');
}

const envPath = path.join(REPO, '.env');
if (!fs.existsSync(envPath)) {
  console.error('未找到 .env。请先执行：Copy-Item .env.example .env，并填写 AI_MODE=openai / OPENAI_API_KEY / OPENAI_BASE_URL / OPENAI_MODEL。不要把 Key 发到聊天或提交到 Git。');
  process.exit(1);
}
const config = dotenv.parse(fs.readFileSync(envPath, 'utf8'));
if (config.AI_MODE !== 'openai') {
  console.error('.env 的 AI_MODE 不是 openai，请先改为 AI_MODE=openai。');
  process.exit(1);
}
if (!config.OPENAI_API_KEY || !config.OPENAI_API_KEY.trim()) {
  console.error('.env 的 OPENAI_API_KEY 为空；请填入 Key（不要发到聊天）。');
  process.exit(1);
}
if (!config.OPENAI_BASE_URL || !config.OPENAI_MODEL) {
  console.error('.env 需要 OPENAI_BASE_URL 与 OPENAI_MODEL。');
  process.exit(1);
}

const childEnv = { ...process.env };
delete childEnv.AI_MODE;
delete childEnv.OPENAI_API_KEY;
delete childEnv.OPENAI_BASE_URL;
delete childEnv.OPENAI_MODEL;
delete childEnv.OPENAI_TIMEOUT;
childEnv.PORT = String(APP_PORT);
childEnv.DATA_DIR = DATA_DIR;

let server;
try {
  console.log(`真实模型验收：base=${config.OPENAI_BASE_URL} model=${config.OPENAI_MODEL}`);
  console.log('将调用：大纲解析 → 意图解析 → 2 道题生成 → 短答判分 → 学情解读；不打印 Key。');
  fs.rmSync(path.join(REPO, 'data-real-smoke'), { recursive: true, force: true });
  server = spawn(process.execPath, ['server/dist/index.js'], {
    cwd: REPO,
    env: childEnv,
    stdio: 'ignore',
    windowsHide: true,
  });
  const health = await waitHealth();
  if (health.mode !== 'openai') {
    throw new Error(`应用没有进入 openai 模式（当前 ${health.mode}）；检查 .env、Key 与重启。`);
  }

  const course = await json('/api/courses/course_calculus');
  const analysis = await json('/api/courses/analyze', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ title: course.title, syllabus: course.syllabus }),
  });
  if (!analysis.knowledgePoints?.length) throw new Error('大纲解析返回空知识点');

  const intent = await json('/api/courses/course_calculus/intent', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      text: '出一份 100 分的小测：单选题 1 道 50 分，简答题 1 道 50 分。覆盖「极限与连续」「导数与微分」两个知识点，每个至少 1 题；难度基础 50%、中等 50%、拔高 0%；重点考这两个知识点。',
    }),
  });
  if (intent.issues?.length) throw new Error(`意图解析的契约未通过校验：${intent.issues.join('; ')}`);

  const created = await json('/api/exams', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      courseId: course.id,
      title: '真实模型验收（2题）',
      naturalIntent: intent.contract?.styleNotes ?? '真实模型验收',
      contract: intent.contract,
    }),
  });
  let exam;
  for (let i = 0; i < 240; i += 1) {
    exam = await json(`/api/exams/${created.exam.id}`);
    if (exam.exam.status !== 'generating') break;
    await wait(1000);
  }
  if (exam.exam.status !== 'ready') {
    throw new Error(
      `整卷未通过：${exam.exam.status}；${JSON.stringify(exam.exam.validation?.issues ?? [])}`,
    );
  }
  if (!exam.exam.questions?.length) throw new Error('没有生成题目');

  await json(`/api/exams/${exam.exam.id}/publish`, { method: 'POST' });
  const answers = Object.fromEntries(
    exam.exam.questions.map((question) => [
      question.id,
      question.type === 'short' ? '请先写出关键步骤，再给出结果。' : question.answer,
    ]),
  );
  const attempt = await json(`/api/exams/${exam.exam.id}/attempts`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ studentName: '真实模型验收', answers }),
  });
  const report = await json(`/api/exams/${exam.exam.id}/report`);
  if (!report.report?.aiInsight) throw new Error('学情解读为空');

  console.log(
    JSON.stringify(
      {
        ok: true,
        mode: health.mode,
        model: config.OPENAI_MODEL,
        analysisKps: analysis.knowledgePoints.length,
        questions: exam.exam.questions.length,
        questionTypes: exam.exam.questions.map((question) => question.type),
        origins: [...new Set(exam.exam.questions.map((question) => question.origin))],
        attemptScore: attempt.attempt.totalScore,
        insight: report.report.aiInsight.slice(0, 120),
      },
      null,
      2,
    ),
  );
} catch (error) {
  console.error(String(error?.stack ?? error));
  process.exitCode = 1;
} finally {
  if (server) server.kill();
  await wait(400);
  fs.rmSync(path.join(REPO, 'data-real-smoke'), { recursive: true, force: true });
}
