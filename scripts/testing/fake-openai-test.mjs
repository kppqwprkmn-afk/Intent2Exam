/**
 * 本地适配层验收：用假的 OpenAI 兼容服务验证真实模式的
 * /courses/analyze → /courses/:id/intent → /exams → 生成 → 发布 → 作答 → 学情。
 * 这是测试替身，不是产品运行时；仅用于在没有真实 Key 时验证 OpenAI 适配层。
 */
import http from 'node:http';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const APP_PORT = 8792;
const FAKE_PORT = 8794;
const DATA_DIR = './data-openai-test';
const BASE = `http://127.0.0.1:${APP_PORT}`;

let generateQuestionCalls = 0;

function parseKpsFromIntentPrompt(text) {
  const kps = [];
  for (const line of text.split('\n')) {
    const match = line.match(/^-\s+([A-Za-z0-9_]+)\s+\|\s+([^|]+)\s+\|/);
    if (match) kps.push({ id: match[1].trim(), title: match[2].trim() });
  }
  return kps;
}

function parseTypeAndKp(text) {
  const type = text.match(/题型：(\w+)/)?.[1] ?? 'single';
  const kp = text.match(/知识点：([^（\n]+)/)?.[1]?.trim() ?? '示例知识点';
  const difficulty = text.match(/难度：(\S+)/)?.[1]?.trim() ?? '中等';
  return { type, kp, difficulty };
}

function questionPayload(text) {
  const { type, kp, difficulty } = parseTypeAndKp(text);
  if (type === 'short') {
    return {
      stem: `请写出「${kp}」的核心步骤与结果。`,
      options: [],
      answer: '模拟参考答案：先写关键步骤，再给出结果。',
      explanation: `模拟解析：本题考查「${kp}」的${difficulty}要求。`,
      rubric: '关键步骤（约 1/2）；结果（约 1/2）。',
      estimatedMinutes: 2,
    };
  }
  if (type === 'judge') {
    return {
      stem: `判断：关于「${kp}」的表述是否正确。`,
      options: ['正确', '错误'],
      answer: '正确',
      explanation: '模拟解析：这是判断题。',
      rubric: '',
      estimatedMinutes: 1,
    };
  }
  if (type === 'multiple') {
    return {
      stem: `关于「${kp}」的模拟多选题：下列选项正确的有（ ）。`,
      options: ['$1$', '$2$', '$3$', '$4$'],
      answer: 'AB',
      explanation: '模拟解析：本题考查多选题。',
      rubric: '',
      estimatedMinutes: 2,
    };
  }
  return {
    stem: `关于「${kp}」的模拟选择题：下列说法正确的是（ ）。`,
    options: ['$1$', '$2$', '$3$', '$4$'],
    answer: 'B',
    explanation: `模拟解析：本题考查「${kp}」的${difficulty}概念。`,
    rubric: '',
    estimatedMinutes: 1,
  };
}

function intentContract(userText) {
  const kps = parseKpsFromIntentPrompt(userText);
  const ids = kps.length ? kps.map((kp) => kp.id) : ['kp_1', 'kp_2', 'kp_3', 'kp_4', 'kp_5'];
  return {
    totalScore: 100,
    durationMinutes: 60,
    questionTypes: [
      { type: 'single', count: 4, scoreEach: 10 },
      { type: 'short', count: 2, scoreEach: 30 },
    ],
    difficulty: { easy: 30, medium: 50, hard: 20 },
    coverage: ids.map((kpId) => ({ kpId, minCount: 1 })),
    excludedKpIds: [],
    focusKpIds: ids.slice(0, 2),
    styleNotes: '模拟风格：题干简洁；公式使用 LaTeX。',
  };
}

function respondJson(res, content) {
  res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
  res.end(
    JSON.stringify({
      id: 'fake-completion',
      object: 'chat.completion',
      choices: [{ index: 0, message: { role: 'assistant', content }, finish_reason: 'stop' }],
    }),
  );
}

const fakeServer = http.createServer((req, res) => {
  if (req.method !== 'POST' || !req.url?.endsWith('/chat/completions')) {
    res.writeHead(404);
    res.end('not found');
    return;
  }
  let body = '';
  req.on('data', (chunk) => {
    body += chunk;
  });
  req.on('end', () => {
    let payload;
    try {
      payload = JSON.parse(body);
    } catch {
      res.writeHead(400);
      res.end('bad json');
      return;
    }
    const messages = payload.messages ?? [];
    const system = messages.find((message) => message.role === 'system')?.content ?? '';
    const user = messages.find((message) => message.role === 'user')?.content ?? '';

    if (system.includes('你是高校教研助理')) {
      respondJson(
        res,
        JSON.stringify({
          knowledgePoints: [
            { id: 'kp_1', title: '极限与连续', summary: '模拟知识点', keywords: ['极限'] },
            { id: 'kp_2', title: '导数与微分', summary: '模拟知识点', keywords: ['导数'] },
            { id: 'kp_3', title: '微分中值定理', summary: '模拟知识点', keywords: ['中值'] },
            { id: 'kp_4', title: '不定积分', summary: '模拟知识点', keywords: ['积分'] },
            { id: 'kp_5', title: '定积分', summary: '模拟知识点', keywords: ['定积分'] },
          ],
        }),
      );
      return;
    }
    if (system.includes('你是高校命题助手')) {
      respondJson(res, JSON.stringify(intentContract(user)));
      return;
    }
    if (system.includes('你是高校命题老师')) {
      generateQuestionCalls += 1;
      // 故意让第一次生成返回非 JSON，验证 Provider 的 JSON 重试。
      if (generateQuestionCalls === 1) {
        respondJson(res, 'not-json');
        return;
      }
      respondJson(res, JSON.stringify(questionPayload(user)));
      return;
    }
    if (system.includes('你是高校阅卷老师')) {
      respondJson(
        res,
        JSON.stringify({
          score: 20,
          feedback: '模拟判分：关键步骤基本正确。',
          errorTags: ['步骤缺失'],
        }),
      );
      return;
    }
    if (system.includes('你是教研数据分析师')) {
      respondJson(
        res,
        '模拟学情解读：本次共 3 份作答，班级平均 79 分；建议优先补「微分中值定理」。',
      );
      return;
    }
    respondJson(res, '模拟回复');
  });
});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitHealth() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch(`${BASE}/api/health`);
      if (res.ok) return res.json();
    } catch {
      /* 等待启动 */
    }
    await wait(250);
  }
  throw new Error('应用未启动');
}

async function json(path, init) {
  const res = await fetch(`${BASE}${path}`, init);
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    /* ignore */
  }
  if (!res.ok) throw new Error(`${path} ${res.status}: ${text.slice(0, 300)}`);
  return data;
}

let server;
try {
  await new Promise((resolve) => fakeServer.listen(FAKE_PORT, '127.0.0.1', resolve));
  fs.rmSync(path.join(REPO, 'data-openai-test'), { recursive: true, force: true });
  server = spawn(process.execPath, ['server/dist/index.js'], {
    cwd: REPO,
    env: {
      ...process.env,
      PORT: String(APP_PORT),
      AI_MODE: 'openai',
      OPENAI_BASE_URL: `http://127.0.0.1:${FAKE_PORT}/v1`,
      OPENAI_API_KEY: 'fake-key',
      OPENAI_MODEL: 'fake-model',
      DATA_DIR,
    },
    stdio: 'ignore',
    windowsHide: true,
  });
  const health = await waitHealth();
  if (health.mode !== 'openai') throw new Error(`expected openai mode, got ${health.mode}`);

  const course = await json('/api/courses/course_calculus');
  const analysis = await json('/api/courses/analyze', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ title: course.title, syllabus: course.syllabus }),
  });
  if (!analysis.knowledgePoints?.length) throw new Error('analyze returned no knowledge points');

  const intent = await json('/api/courses/course_calculus/intent', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      text: '出一份 100 分的期中模拟卷：单选题 4 道每题 10 分；简答题 2 道每题 30 分。覆盖全部知识点，难度 30/50/20，重点考极限与导数。',
    }),
  });
  if (intent.issues?.length) throw new Error(`contract issues: ${intent.issues.join('; ')}`);

  const created = await json('/api/exams', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      courseId: course.id,
      title: '真实模式适配层验收卷',
      naturalIntent: '模拟真实模型',
      contract: intent.contract,
    }),
  });
  let exam;
  for (let i = 0; i < 30; i += 1) {
    exam = await json(`/api/exams/${created.exam.id}`);
    if (exam.exam.status !== 'generating') break;
    await wait(300);
  }
  if (exam.exam.status !== 'ready') {
    throw new Error(`exam not ready: ${exam.exam.status} / ${JSON.stringify(exam.exam.validation?.issues)}`);
  }
  if (exam.exam.questions.length !== 6) throw new Error('expected 6 questions');
  if (!exam.exam.questions.every((question) => question.origin === 'ai')) {
    throw new Error('expected ai origin for all questions');
  }

  await json(`/api/exams/${exam.exam.id}/publish`, { method: 'POST' });
  const answers = Object.fromEntries(
    exam.exam.questions.map((question) => [
      question.id,
      question.type === 'short' ? '模拟学生作答：先写关键步骤。' : question.answer,
    ]),
  );
  const attemptRes = await json(`/api/exams/${exam.exam.id}/attempts`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ studentName: '真实模式验收', answers }),
  });
  const report = await json(`/api/exams/${exam.exam.id}/report`);
  if (!report.report.aiInsight.includes('模拟学情解读')) {
    throw new Error('insight did not come from fake provider');
  }

  console.log(
    JSON.stringify(
      {
        ok: true,
        mode: health.mode,
        model: health.model,
        analysisKps: analysis.knowledgePoints.length,
        questions: exam.exam.questions.length,
        origins: [...new Set(exam.exam.questions.map((question) => question.origin))],
        generateQuestionCalls,
        attemptScore: attemptRes.attempt.totalScore,
        aiInsight: report.report.aiInsight,
      },
      null,
      2,
    ),
  );
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  if (server) server.kill();
  fakeServer.close();
  await wait(300);
  fs.rmSync(path.join(REPO, 'data-openai-test'), { recursive: true, force: true });
}
