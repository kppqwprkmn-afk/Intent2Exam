/**
 * 用途：端到端验收脚本。自动启动独立的 mock 服务，走完：
 * 样例课程 → 解析意图 → 生成试卷 → 整卷校验 → 发布 → 学生作答 →
 * 个人报告 → 班级学情 → 演示班级 → 补偿卷 → 新建课程。
 */
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const PORT = 8791;
const BASE = `http://127.0.0.1:${PORT}`;
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

fs.rmSync('data-e2e', { recursive: true, force: true });
fs.mkdirSync('screenshots', { recursive: true });

const server = spawn(process.execPath, ['server/dist/index.js'], {
  env: {
    ...process.env,
    PORT: String(PORT),
    AI_MODE: 'mock',
    DATA_DIR: './data-e2e',
  },
  stdio: 'ignore',
  windowsHide: true,
});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let browser;

async function waitHealth() {
  for (let i = 0; i < 50; i += 1) {
    try {
      const response = await fetch(`${BASE}/api/health`);
      if (response.ok) return;
    } catch {
      /* 服务还在启动 */
    }
    await wait(300);
  }
  throw new Error('E2E 服务未能启动，请先执行 pnpm build。');
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

try {
  await waitHealth();
  browser = await chromium.launch({
    executablePath: fs.existsSync(CHROME) ? CHROME : undefined,
    headless: true,
  });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 1,
  });
  const errors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));

  const shot = async (name) => {
    await page.screenshot({ path: `screenshots/e2e-${name}.png`, fullPage: false });
  };

  // 1. 工作台 → 示例课程
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.getByRole('link', { name: /开始命题/ }).click();
  await page.waitForURL(/\/studio\//);
  await page.waitForLoadState('networkidle');
  // 等页面真正渲染出标题，避免在 loading/首帧时读到空 h1（干净安装下偶发）。
  await page.getByRole('heading', { level: 1, name: /命题契约/ }).waitFor({ timeout: 15000 });

  // 2. 解析意图 → 契约自检通过 → 生成
  await page.getByRole('button', { name: '解析为契约' }).click();
  await wait(300);
  await page.getByText('契约自检通过').waitFor({ timeout: 10000 });
  await page.getByRole('button', { name: /生成试卷/ }).click();
  await page.waitForURL(/\/exam\//, { timeout: 15000 });
  await wait(1200);
  await shot('generation');

  // 3. 等待整卷校验通过并发布
  await page.getByRole('button', { name: '发布试卷' }).waitFor({ timeout: 30000 });
  await shot('exam-ready');
  await page.getByRole('button', { name: '发布试卷' }).click();
  await page.getByRole('link', { name: '进入学生端' }).waitFor({ timeout: 10000 });
  await shot('exam-published');

  // 4. 学生作答
  await page.getByRole('link', { name: '进入学生端' }).click();
  await page.waitForURL(/\/practice\//);
  await page.getByRole('button', { name: /演示：填入示例作答/ }).click();
  await page.waitForFunction(() => document.querySelectorAll('.answered-hint').length >= 6, null, {
    timeout: 10000,
  });
  await shot('practice');
  await page.getByRole('button', { name: '提交答卷' }).click();
  await page.waitForURL(/\/attempt\//, { timeout: 15000 });
  await page.locator('.score-ring-inner strong').waitFor({ timeout: 10000 });
  await shot('attempt');
  const liveScore = await page.locator('.score-ring-inner strong').innerText();
  assert(liveScore === '54', `示例作答期望 54 分，实际 ${liveScore}`);

  // 5. 班级学情 → 补充演示班级
  await page.getByRole('link', { name: '班级学情', exact: true }).click();
  await page.waitForURL(/\/report\//);
  await page.getByRole('button', { name: 'AI 生成补偿卷' }).waitFor({ timeout: 10000 });
  await page.getByRole('button', { name: '补充演示班级' }).click();
  await page.getByText(/演示班级 3 份/).waitFor({ timeout: 10000 });
  await shot('report');

  // 6. 补偿卷
  await page.getByRole('button', { name: 'AI 生成补偿卷' }).click();
  await page.waitForURL(/\/exam\//, { timeout: 15000 });
  await page.getByRole('button', { name: '发布试卷' }).waitFor({ timeout: 30000 });
  await shot('remedial');

  // 7. 返回工作台，测试新建课程
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: '新建课程' }).first().click();
  await page.getByRole('dialog', { name: '新建课程' }).waitFor({ timeout: 10000 });
  await page.getByLabel('课程名称').fill('E2E 新建课程');
  await page.getByLabel('课程大纲').fill(
    '第一章 极限与连续：极限计算、连续与间断点。第二章 导数与微分：求导法则、隐函数求导。第三章 积分：不定积分与定积分。',
  );
  await page.getByRole('button', { name: /AI 解析大纲/ }).click();
  await page.locator('.kp-preview-card').first().waitFor({ timeout: 10000 });
  await shot('new-course');
  await page.getByRole('button', { name: '保存并开始命题' }).click();
  await page.waitForURL(/\/studio\//, { timeout: 10000 });
  await page.waitForLoadState('networkidle');
  await page.getByRole('heading', { level: 1, name: /命题契约/ }).waitFor({ timeout: 15000 });

  if (errors.length) throw new Error(`浏览器 console error：${errors.join(' | ')}`);
  console.log(
    JSON.stringify(
      {
        ok: true,
        liveScore,
        screenshots: [
          'screenshots/e2e-generation.png',
          'screenshots/e2e-exam-ready.png',
          'screenshots/e2e-exam-published.png',
          'screenshots/e2e-practice.png',
          'screenshots/e2e-attempt.png',
          'screenshots/e2e-report.png',
          'screenshots/e2e-remedial.png',
          'screenshots/e2e-new-course.png',
        ],
      },
      null,
      2,
    ),
  );
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  server.kill();
  await wait(300);
}
