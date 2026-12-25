/**
 * 用途：Express 入口。生产模式下单进程同时托管 /api 与 web/dist 静态资源，
 * 评委只需要 pnpm start + 打开一个地址。
 */
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config';
import './db';
import { apiRouter } from './routes';
import './jobs';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '2mb' }));

app.use('/api', apiRouter);

if (fs.existsSync(config.webDist)) {
  app.use(express.static(config.webDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      next();
      return;
    }
    res.sendFile(path.join(config.webDist, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res
      .status(200)
      .type('text/plain; charset=utf-8')
      .send('Intent2Exam API 已启动。请先执行 pnpm build，或使用 pnpm dev 启动前端。');
  });
}

app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  const status =
    typeof (err as { status?: unknown })?.status === 'number'
      ? ((err as { status: number }).status)
      : 500;
  const message = err instanceof Error ? err.message : '服务器内部错误';
  const issues = (err as { issues?: string[] })?.issues;
  if (status >= 500) console.error('[api]', err);
  res.status(status).json({ error: message, ...(issues?.length ? { issues } : {}) });
});

app.listen(config.port, '127.0.0.1', () => {
  console.log(
    `\n题契 Intent2Exam 已启动：http://127.0.0.1:${config.port}\n` +
      `AI 模式：${config.aiMode}${config.isDemoMode ? '（演示引擎）' : `（${config.openai.model}）`}\n` +
      `数据目录：${config.dataDir}\n`,
  );
});
