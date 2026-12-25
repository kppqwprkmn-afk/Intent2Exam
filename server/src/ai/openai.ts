/**
 * 用途：OpenAI 兼容接口（OpenAI / DeepSeek / 通义千问 / 本地 vLLM）。
 * 所有模型输出都必须经过 JSON 解析 + zod 校验 + 业务校验，失败时带错误反馈重试。
 */
import { z } from 'zod';
import { config } from '../config';
import {
  examContractSchema,
  generatedQuestionSchema,
  gradeResultSchema,
  knowledgePointListSchema,
} from '../schemas';
import type {
  BlueprintSlot,
  Course,
  ExamContract,
  KnowledgePoint,
  Question,
} from '../../../shared/types';
import { DIFFICULTY_LABELS, QUESTION_TYPE_LABELS } from '../../../shared/types';
import { extractJson, normalizeAnswer, normalizeStem } from '../utils';
import type {
  AiProvider,
  CourseAnalysisResult,
  GeneratedQuestion,
  GradeResult,
  InsightInput,
  IntentParseResult,
} from './types';

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

const knowledgePointPayloadSchema = z.preprocess((value) => {
  if (Array.isArray(value)) return { knowledgePoints: value };
  return value;
}, knowledgePointListSchema);

const intentPayloadSchema = z.preprocess((value) => {
  if (value && typeof value === 'object' && 'contract' in value && !('questionTypes' in value)) {
    return (value as { contract: unknown }).contract;
  }
  return value;
}, examContractSchema);

const questionPayloadSchema = z.preprocess((value) => {
  if (value && typeof value === 'object' && 'question' in value && !('stem' in value)) {
    return (value as { question: unknown }).question;
  }
  return value;
}, generatedQuestionSchema);

const gradePayloadSchema = z.preprocess((value) => {
  if (value && typeof value === 'object' && 'result' in value && !('score' in value)) {
    return (value as { result: unknown }).result;
  }
  return value;
}, gradeResultSchema);

function stripOptionPrefix(value: string): string {
  return value.replace(/^\s*[A-Fa-f]\s*[.、):：]\s*/, '').trim();
}

function normalizeSingleAnswer(answer: string, options: string[]): string {
  const trimmed = answer.trim();
  const leading = trimmed.match(/^([A-Da-d])(?:[.、):：\s]|$)/);
  if (leading) return leading[1].toUpperCase();
  const index = options.findIndex(
    (option) => normalizeStem(option) === normalizeStem(trimmed),
  );
  if (index >= 0) return 'ABCD'[index];
  const compact = trimmed.replace(/[^A-Za-z]/g, '').toUpperCase();
  return /^[A-D]$/.test(compact) ? compact : trimmed;
}

function normalizeJudgeAnswer(answer: string, options: string[]): string {
  const trimmed = answer.trim();
  if (/^[AB]$/i.test(trimmed)) {
    const option = options[trimmed.toUpperCase().charCodeAt(0) - 65];
    if (option) return option.includes('错') || option.includes('否') ? '错误' : '正确';
  }
  const lowered = trimmed.replace(/\s/g, '').toLowerCase();
  if (['正确', '对', 'true', 't', '√', '是'].some((item) => lowered.includes(item))) {
    return '正确';
  }
  if (['错误', '错', 'false', 'f', '×', '否'].some((item) => lowered.includes(item))) {
    return '错误';
  }
  return trimmed;
}

export class OpenAiProvider implements AiProvider {
  readonly mode = 'openai' as const;

  private async chat(
    messages: ChatMessage[],
    options: { temperature: number; maxTokens: number },
  ): Promise<string> {
    const res = await fetch(`${config.openai.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${config.openai.apiKey}`,
      },
      body: JSON.stringify({
        model: config.openai.model,
        messages,
        temperature: options.temperature,
        max_tokens: options.maxTokens,
        stream: false,
      }),
      signal: AbortSignal.timeout(config.openai.timeout),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`模型请求失败（HTTP ${res.status}）：${body.slice(0, 240) || '无响应内容'}`);
    }
    const data = (await res.json()) as {
      choices?: { message?: { content?: string | { text?: string }[] } }[];
    };
    const content = data.choices?.[0]?.message?.content;
    const text = typeof content === 'string'
      ? content
      : Array.isArray(content)
        ? content.map((part) => part.text ?? '').join('')
        : '';
    if (!text.trim()) throw new Error('模型返回了空内容。');
    return text;
  }

  private async chatJson<T extends z.ZodTypeAny>(
    messages: ChatMessage[],
    schema: T,
    maxTokens: number,
  ): Promise<z.infer<T>> {
    const conversation = [...messages];
    let lastError = '';
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const content = await this.chat(conversation, { temperature: 0.2, maxTokens });
      try {
        const raw = extractJson<unknown>(content);
        const parsed = schema.safeParse(raw);
        if (parsed.success) return parsed.data as z.infer<T>;
        lastError = parsed.error.issues
          .map((issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`)
          .join('；');
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err);
      }
      conversation.push({ role: 'assistant', content });
      conversation.push({
        role: 'user',
        content: `上一次输出无法通过校验：${lastError}。请修正后只输出一个合法 JSON，不要 Markdown，不要额外解释。`,
      });
    }
    throw new Error(`AI JSON 输出校验失败：${lastError}`);
  }

  async analyzeCourse(input: { title: string; syllabus: string }): Promise<CourseAnalysisResult> {
    const content = await this.chatJson(
      [
        {
          role: 'system',
          content: `你是高校教研助理。请从课程大纲中抽取 5-8 个可命题的核心知识点。
只输出 JSON，不要 Markdown 代码块，不要解释。JSON 结构：
{"knowledgePoints":[{"id":"kp_1","title":"知识点名称","summary":"一句话说明","keywords":["关键词1","关键词2"]}]}
要求：
1. id 使用 kp_1、kp_2……；title 简短；summary 不超过 60 字；keywords 3-6 个。
2. 知识点覆盖大纲的主要章节，避免重复，不要编造大纲中没有的章节。
3. 用中文输出。`,
        },
        {
          role: 'user',
          content: `课程名称：${input.title || '未命名课程'}\n\n课程大纲：\n${input.syllabus}`,
        },
      ],
      knowledgePointPayloadSchema,
      1200,
    );

    const knowledgePoints: KnowledgePoint[] = content.knowledgePoints.map((kp, index) => ({
      ...kp,
      id: `kp_${index + 1}`,
      summary: kp.summary.trim(),
      keywords: kp.keywords.map((item) => item.trim()).filter(Boolean).slice(0, 8),
    }));
    return { knowledgePoints };
  }

  async parseIntent(input: { course: Course; text: string }): Promise<IntentParseResult> {
    const contract = await this.chatJson(
      [
        {
          role: 'system',
          content: `你是高校命题助手。请把教师的自然语言命题意图转换成严格的 ExamContract JSON。
只输出 JSON，不要 Markdown，不要解释。JSON 结构：
{
  "totalScore": 100,
  "durationMinutes": 60,
  "questionTypes": [{"type":"single","count":4,"scoreEach":10}],
  "difficulty": {"easy":30,"medium":50,"hard":20},
  "coverage": [{"kpId":"kp_1","minCount":1}],
  "excludedKpIds": [],
  "focusKpIds": [],
  "styleNotes": ""
}
规则：
1. type 只能是 single / multiple / judge / short；count、scoreEach 为正数；题型分值合计必须等于 totalScore。
2. difficulty 三个百分比之和必须为 100；未提及则使用 easy 30 / medium 50 / hard 20。
3. coverage 的 kpId 只能来自给定知识点；教师说“覆盖全部”时，为每个未被排除的知识点设置 minCount=1。
4. 教师说“不要考/排除”的知识点放入 excludedKpIds，并从 coverage/focus 中移除；说“重点考/侧重”的放入 focusKpIds。
5. 未提及考试时长时默认 60 分钟；styleNotes 用一两句话记录风格要求。
6. 不要新增、修改或猜测知识点 ID。`,
        },
        {
          role: 'user',
          content: `课程：${input.course.title}
知识点：
${input.course.knowledgePoints
  .map((kp) => `- ${kp.id} | ${kp.title} | ${kp.summary}`)
  .join('\n')}

教师意图：
${input.text}`,
        },
      ],
      intentPayloadSchema,
      1200,
    );
    return { contract: contract as ExamContract };
  }

  async generateQuestion(input: {
    course: Course;
    examTitle: string;
    contract: { styleNotes: string };
    slot: BlueprintSlot;
    existingStems: string[];
    repairHints?: string[];
  }): Promise<GeneratedQuestion> {
    const { slot } = input;
    const kp = input.course.knowledgePoints.find((item) => item.id === slot.kpId);
    const raw = await this.chatJson(
      [
        {
          role: 'system',
          content: `你是高校命题老师。请严格按照给定的题目槽位生成一道题，只输出 JSON。
题型与格式要求：
- single：必须有 4 个选项；answer 必须是 A/B/C/D 中的一个字母。
- multiple：至少 4 个选项；answer 用大写字母连写（如 ABD），至少两个正确选项。
- judge：options 固定为 ["正确","错误"]；answer 为 "正确" 或 "错误"。
- short：options 为空数组；answer 为参考答案；rubric 为 3 条按比例给分的评分细则（如“……（约 1/3）”）。
所有题目都要有 stem、answer、explanation；公式统一使用 $...$，确保 $ 成对闭合。
只输出 JSON：
{"stem":"题干","options":["选项1"],"answer":"答案","explanation":"解析","rubric":"评分细则","estimatedMinutes":2}`,
        },
        {
          role: 'user',
          content: `课程：${input.course.title}
试卷：${input.examTitle}
知识点：${slot.kpTitle}${kp ? `（${kp.summary}）` : ''}
题型：${slot.type}（${QUESTION_TYPE_LABELS[slot.type]}）
分值：${slot.score}
难度：${DIFFICULTY_LABELS[slot.difficulty]}
命题风格：${input.contract.styleNotes || '无'}
已生成题干（不要重复）：
${input.existingStems.slice(-8).map((stem) => `- ${stem}`).join('\n') || '（无）'}
${input.repairHints?.length ? `上一次生成未通过校验：${input.repairHints.join('；')}。请逐条修正。` : ''}
请生成这道题。`,
        },
      ],
      questionPayloadSchema,
      900,
    );

    let options = (raw.options ?? []).map(stripOptionPrefix).filter(Boolean);
    if (slot.type === 'judge') {
      options = options.length === 2 ? options : ['正确', '错误'];
    }
    if (slot.type === 'short') options = [];

    let answer = raw.answer.trim();
    if (slot.type === 'single') answer = normalizeSingleAnswer(answer, options);
    else if (slot.type === 'multiple') {
      answer = [...new Set(normalizeAnswer(answer).replace(/[^A-Z]/g, '').split(''))]
        .sort()
        .join('');
    } else if (slot.type === 'judge') answer = normalizeJudgeAnswer(answer, options);

    return {
      stem: raw.stem.trim(),
      options,
      answer,
      explanation: raw.explanation.trim(),
      rubric: slot.type === 'short' ? raw.rubric.trim() : '',
      estimatedMinutes: raw.estimatedMinutes,
      origin: 'ai',
    };
  }

  async gradeShortAnswer(input: {
    question: Pick<Question, 'stem' | 'answer' | 'rubric' | 'score'>;
    studentAnswer: string;
  }): Promise<GradeResult> {
    if (!input.studentAnswer.trim()) {
      return { score: 0, feedback: '未作答。', errorTags: ['未作答'] };
    }
    const result = await this.chatJson(
      [
        {
          role: 'system',
          content: `你是高校阅卷老师。请严格按参考答案和评分细则给分，只输出 JSON：
{"score":0,"feedback":"1-2 句中文反馈","errorTags":["步骤缺失"]}
要求：
1. score 在 0 到题目满分之间，可以为 0。
2. errorTags 只能从「概念混淆、步骤缺失、结果错误、方法不当、计算错误、未作答」中选。
3. 反馈要指出具体缺失的步骤或错误，不写空话。`,
        },
        {
          role: 'user',
          content: `题目：${input.question.stem}
参考答案：${input.question.answer}
评分细则：${input.question.rubric || '按关键步骤给分'}
满分：${input.question.score}
学生作答：${input.studentAnswer}`,
        },
      ],
      gradePayloadSchema,
      400,
    );
    return {
      score: Math.max(0, Math.min(input.question.score, Math.round(result.score))),
      feedback: result.feedback.trim() || '已按评分细则给分。',
      errorTags: result.errorTags.map((tag) => tag.trim()).filter(Boolean),
    };
  }

  async generateInsight(input: InsightInput): Promise<string> {
    const content = await this.chat(
      [
        {
          role: 'system',
          content: `你是教研数据分析师。根据学情数据写 2-3 句中文解读。
要求：必须引用具体数字；指出最薄弱的 1-2 个知识点；给出下一步可执行的建议；不要空话。`,
        },
        {
          role: 'user',
          content: JSON.stringify(input, null, 2),
        },
      ],
      { temperature: 0.4, maxTokens: 400 },
    );
    return content.trim();
  }
}
