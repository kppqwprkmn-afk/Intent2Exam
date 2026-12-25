/**
 * 用途：本地验收脚本。用真实 Chrome 打开工作台、命题工坊、生成现场、
 * 学情报告和学生端，保存截图并收集 console error。
 */
import { chromium } from 'playwright-core';
import fs from 'node:fs';

const BASE = process.env.BASE || 'http://127.0.0.1:8790';
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
fs.mkdirSync('screenshots', { recursive: true });

const browser = await chromium.launch({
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

async function shot(name) {
  await page.screenshot({ path: `screenshots/${name}.png`, fullPage: false });
}

await page.goto(BASE, { waitUntil: 'networkidle' });
await shot('check-dashboard');
console.log('dashboard h1:', (await page.locator('h1').first().innerText()).replace(/\n/g, ' '));
console.log(
  'course cards:',
  await page.locator('.course-card').count(),
  'exam cards:',
  await page.locator('.exam-card').count(),
);

await page.getByRole('link', { name: /开始命题/ }).click();
await page.waitForURL(/\/studio\//);
await page.waitForLoadState('networkidle');
await shot('check-studio');
console.log('studio h1:', (await page.locator('h1').first().innerText()).replace(/\n/g, ' '));

await page.goto(`${BASE}/exam/exam_calculus_midterm`, { waitUntil: 'networkidle' });
await shot('check-exam');
console.log('exam h1:', (await page.locator('h1').first().innerText()).replace(/\n/g, ' '));

await page.goto(`${BASE}/report/exam_calculus_midterm`, { waitUntil: 'networkidle' });
await shot('check-report');
console.log('report h1:', (await page.locator('h1').first().innerText()).replace(/\n/g, ' '));

await page.goto(`${BASE}/practice/exam_calculus_midterm`, { waitUntil: 'networkidle' });
await shot('check-practice');
console.log('practice h1:', (await page.locator('h1').first().innerText()).replace(/\n/g, ' '));

console.log('errors:', errors);
await browser.close();
