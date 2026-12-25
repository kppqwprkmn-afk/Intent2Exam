/**
 * 用途：按配置选择 AI Provider。mock 与 openai 共享同一个接口，
 * 路由和生成器不需要知道当前是哪一种。
 */
import { config } from '../config';
import { MockProvider } from './mock';
import { OpenAiProvider } from './openai';
import type { AiProvider } from './types';

let cached: AiProvider | undefined;

export function getProvider(): AiProvider {
  if (!cached) {
    cached = config.aiMode === 'openai' ? new OpenAiProvider() : new MockProvider();
  }
  return cached;
}

export function resetProvider() {
  cached = undefined;
}
