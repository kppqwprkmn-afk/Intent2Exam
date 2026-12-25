/**
 * 用途：把 docs/technical-report.md 渲染为 docs/technical-report.html 与
 * docs/technical-report.pdf。PDF 由真实 Chrome 打印，含封面、目录、截图与页码。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { marked } from 'marked';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = path.join(repo, 'docs', 'technical-report.md');
const cssPath = path.join(repo, 'docs', 'technical-report.css');
const htmlPath = path.join(repo, 'docs', 'technical-report.html');
const pdfPath = path.join(repo, 'docs', 'technical-report.pdf');
const chrome =
  process.env.CHROME_PATH ||
  (process.platform === 'win32'
    ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
    : process.platform === 'darwin'
      ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
      : '/usr/bin/google-chrome');

const markdown = fs.readFileSync(sourcePath, 'utf8');
const css = fs.readFileSync(cssPath, 'utf8');
const content = await marked.parse(markdown, { gfm: true, breaks: false });
const html = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>题契 Intent2Exam · 技术文档</title>
    <style>${css}</style>
  </head>
  <body>${content}</body>
</html>`;

fs.writeFileSync(htmlPath, html, 'utf8');

const browser = await chromium.launch({
  executablePath: fs.existsSync(chrome) ? chrome : undefined,
  headless: true,
});
try {
  const page = await browser.newPage();
  await page.emulateMedia({ media: 'print' });
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'networkidle' });
  await page.pdf({
    path: pdfPath,
    format: 'A4',
    printBackground: true,
    displayHeaderFooter: true,
    headerTemplate: '<div></div>',
    footerTemplate:
      '<div style="width:100%;padding:0 18mm;font-size:8px;color:#667085;font-family:Microsoft YaHei,sans-serif;display:flex;justify-content:space-between;align-items:center;"><span>题契 Intent2Exam · 技术文档</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
    margin: { top: '18mm', bottom: '18mm', left: '18mm', right: '18mm' },
  });
} finally {
  await browser.close();
}

console.log(`HTML: ${htmlPath}\nPDF: ${pdfPath}`);
