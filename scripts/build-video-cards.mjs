/**
 * 用途：将 video/cards/cards.html 渲染为 1920×1080 的视频字卡 PNG。
 * 依赖：playwright-core + 本机 Chrome；不需要启动产品服务。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cardsDir = path.join(repo, 'video', 'cards');
const htmlPath = path.join(cardsDir, 'cards.html');
const chrome =
  process.env.CHROME_PATH ||
  (process.platform === 'win32'
    ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
    : process.platform === 'darwin'
      ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
      : '/usr/bin/google-chrome');

const browser = await chromium.launch({
  executablePath: fs.existsSync(chrome) ? chrome : undefined,
  headless: true,
});
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'networkidle' });
  const cards = [
    ['card-opening', '01-opening.png'],
    ['card-ai-review', '02-ai-review.png'],
    ['card-closing', '03-closing.png'],
  ];
  for (const [id, fileName] of cards) {
    const target = path.join(cardsDir, fileName);
    await page.locator(`#${id}`).screenshot({ path: target });
    console.log(target);
  }
} finally {
  await browser.close();
}
