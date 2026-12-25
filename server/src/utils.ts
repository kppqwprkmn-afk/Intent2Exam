/**
 * 用途：通用小工具。AI 返回的 JSON 经常夹带 Markdown 代码块或解释文字，
 * extractJson 负责把这些内容安全还原成结构化对象。
 */
import crypto from 'node:crypto';

export const nowIso = (): string => new Date().toISOString();

export const uid = (prefix: string): string =>
  `${prefix}_${crypto.randomUUID().replaceAll('-', '').slice(0, 10)}`;

export const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, Math.max(0, ms)));

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function round(value: number, digits = 0): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

/** 用于客观题答案比较：去空格、转大写、全角转半角。 */
export function normalizeAnswer(value: string): string {
  return value
    .normalize('NFKC')
    .replace(/\s+/g, '')
    .toUpperCase();
}

/** 用于题干去重：去掉标点与空白，保留中英文与数字。 */
export function normalizeStem(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s,.，。；;：:、！!？?"'“”‘’（）()\[\]【】{}《》<>]/g, '');
}

/** 粗略的 Jaccard 相似度，用于判断两道题是否重复。 */
export function similarity(a: string, b: string): number {
  const left = new Set(normalizeStem(a));
  const right = new Set(normalizeStem(b));
  if (!left.size || !right.size) return 0;
  let overlap = 0;
  for (const ch of left) if (right.has(ch)) overlap += 1;
  return overlap / (left.size + right.size - overlap);
}

function stripFence(text: string): string {
  const fence = text.match(/```(?:json|JSON)?\s*([\s\S]*?)```/);
  if (fence) return fence[1].trim();
  return text.trim();
}

function findBalanced(text: string, open: '[' | '{', close: ']' | '}'): string | null {
  const start = text.indexOf(open);
  if (start < 0) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i += 1) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      continue;
    }
    if (ch === open) depth += 1;
    if (ch === close) {
      depth -= 1;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }
  return null;
}

/**
 * 从模型输出里提取 JSON。支持：
 * - 纯 JSON
 * - ```json ...``` 代码块
 * - 前后夹带解释文字的 JSON
 */
export function extractJson<T>(input: string): T {
  const cleaned = stripFence(String(input || '').replace(/^\uFEFF/, ''));
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    /* 继续尝试截取 */
  }

  const objectCandidate = findBalanced(cleaned, '{', '}');
  if (objectCandidate) {
    try {
      return JSON.parse(objectCandidate) as T;
    } catch {
      /* 继续尝试数组 */
    }
  }

  const arrayCandidate = findBalanced(cleaned, '[', ']');
  if (arrayCandidate) {
    try {
      return JSON.parse(arrayCandidate) as T;
    } catch {
      /* 交给调用方处理 */
    }
  }

  throw new Error('AI 返回内容不是合法 JSON，无法解析。');
}

export function safeText(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

export function safeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string').map((item) => item.trim()).filter(Boolean);
}

export function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}
