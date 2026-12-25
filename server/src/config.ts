/**
 * 用途：集中读取环境变量与项目路径。所有模块只从这里拿配置，
 * 避免端口、数据目录、AI 模式散落在各处。
 */
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
dotenv.config({ path: path.join(projectRoot, '.env') });

const requestedAiMode: 'mock' | 'openai' =
  (process.env.AI_MODE || 'mock').toLowerCase() === 'openai' ? 'openai' : 'mock';

const hasOpenAiKey = Boolean(process.env.OPENAI_API_KEY?.trim());
const aiMode: 'mock' | 'openai' = requestedAiMode === 'openai' && hasOpenAiKey ? 'openai' : 'mock';

export const config = {
  projectRoot,
  port: Number(process.env.PORT || 8790),
  dataDir: path.resolve(projectRoot, process.env.DATA_DIR || 'data'),
  webDist: path.resolve(projectRoot, 'web', 'dist'),
  requestedAiMode,
  aiMode,
  openai: {
    baseUrl: (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, ''),
    apiKey: process.env.OPENAI_API_KEY?.trim() || '',
    model: process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini',
    timeout: Number(process.env.OPENAI_TIMEOUT || 60000),
  },
  isDemoMode: aiMode === 'mock',
};

if (requestedAiMode === 'openai' && !hasOpenAiKey) {
  console.warn('[config] AI_MODE=openai 但未配置 OPENAI_API_KEY，已回退到 mock 演示引擎。');
}
