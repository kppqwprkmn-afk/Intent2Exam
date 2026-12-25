/**
 * 用途：无 Key 的演示引擎。它不假装理解任意课程，而是诚实使用内置的
 * 高等数学示例大纲/题库/示例契约，保证 10 分钟内可完整复现核心流程。
 * 界面会显示“演示引擎”，真实模型模式才是可解析任意输入的版本。
 */
import type { Course, ExamContract } from '../../../shared/types';
import { SAMPLE_CONTRACT, SAMPLE_KPS, findSampleQuestion } from '../fixtures';
import { similarity } from '../utils';
import type {
  AiProvider,
  CourseAnalysisResult,
  GeneratedQuestion,
  GradeResult,
  InsightInput,
  IntentParseResult,
} from './types';

const METHOD_KEYWORDS = [
  '原函数',
  '代入',
  '泰勒',
  '洛必达',
  '等价无穷小',
  '求导',
  '积分',
  '分部',
  '罗尔',
  '连续',
  '可导',
  '单调',
  '极限',
  '公式',
];

function normalizeMath(input: string): string {
  return String(input || '')
    .toLowerCase()
    .replace(/\$\$?/g, ' ')
    .replace(/\\frac\s*\{\s*([^{}]+?)\s*\}\s*\{\s*([^{}]+?)\s*\}/g, '$1/$2')
    .replace(/\\frac\s*([0-9a-zA-Z])\s*([0-9a-zA-Z])/g, '$1/$2')
    .replace(/\\[a-z]+/g, ' ')
    .replace(/[{}$\\]/g, ' ')
    .replace(/[，。；;：:（）()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** 答案是否是一个可比较的数字/分数/小数。 */
function simpleKey(reference: string): string | null {
  const normalized = normalizeMath(reference).replace(/[()]/g, '').trim();
  if (/^-?\d+(?:\.\d+)?$/.test(normalized)) return normalized;
  if (/^-?\d+\/\d+$/.test(normalized)) return normalized;
  return null;
}

function fractionToDecimal(key: string): string | null {
  if (!key.includes('/')) return null;
  const [a, b] = key.split('/').map(Number);
  if (!Number.isFinite(a) || !Number.isFinite(b) || b === 0) return null;
  return String(Math.round((a / b) * 1000) / 1000);
}

function containsNumber(text: string, key: string): boolean {
  if (!key) return false;
  const pattern = new RegExp(`(^|[^0-9])${escapeRegExp(key)}($|[^0-9])`);
  if (pattern.test(text)) return true;
  const decimal = fractionToDecimal(key);
  if (decimal) {
    const decimalPattern = new RegExp(`(^|[^0-9])${escapeRegExp(decimal)}($|[^0-9])`);
    if (decimalPattern.test(text)) return true;
  }
  return false;
}

function hasMethod(text: string): boolean {
  return METHOD_KEYWORDS.some((keyword) => text.includes(keyword));
}

function gradeWithHeuristic(question: { answer: string; score: number }, studentAnswer: string): GradeResult {
  const max = question.score;
  const answer = normalizeMath(studentAnswer);
  if (!answer || studentAnswer.trim().length === 0) {
    return { score: 0, feedback: '未作答。', errorTags: ['未作答'] };
  }

  const reference = normalizeMath(question.answer);
  if (answer === reference) {
    return {
      score: max,
      feedback: '与参考答案一致，关键步骤与结果都正确。',
      errorTags: [],
    };
  }
  const method = hasMethod(answer);
  const key = simpleKey(question.answer);
  let ratio = 0;
  let numberHit = false;

  if (key) {
    numberHit = containsNumber(answer, key);
    if (numberHit && method) ratio = 1;
    else if (numberHit) ratio = 0.75;
    else if (method) ratio = 0.4;
  } else {
    const numbers = [...reference.matchAll(/-?\d+(?:\.\d+)?(?:\/\d+)?/g)].map((match) => match[0]);
    numberHit = numbers.some((number) => containsNumber(answer, number));
    const sim = similarity(reference, answer);
    if (sim > 0.55) ratio = 1;
    else if (sim > 0.3) ratio = 0.75;
    else if (numberHit && method) ratio = 0.6;
    else if (numberHit) ratio = 0.45;
    else if (method) ratio = 0.35;
  }

  const score = Math.max(0, Math.min(max, Math.round(max * ratio)));
  const full = score >= max;
  if (full) return { score, feedback: '关键步骤与结果都正确。', errorTags: [] };
  if (ratio >= 0.5) {
    return {
      score,
      feedback: '思路基本正确，但步骤或结果不完整，按比例给分。',
      errorTags: numberHit ? ['步骤缺失'] : ['结果错误'],
    };
  }
  if (ratio > 0) {
    return {
      score,
      feedback: '只写出了部分关键步骤，建议对照评分细则补全。',
      errorTags: numberHit ? ['步骤缺失'] : ['结果错误'],
    };
  }
  return {
    score: 0,
    feedback: '未看到关键步骤或正确结果，建议先复习该知识点的例题。',
    errorTags: ['未掌握'],
  };
}

export class MockProvider implements AiProvider {
  readonly mode = 'mock' as const;

  async analyzeCourse(input: { title: string; syllabus: string }): Promise<CourseAnalysisResult> {
    const looksLikeSample = /高等数学|极限|定积分|导数/.test(`${input.title}\n${input.syllabus}`);
    return {
      knowledgePoints: structuredClone(SAMPLE_KPS),
      ...(looksLikeSample
        ? {}
        : {
            note: '演示模式使用内置「高等数学（上）」示例知识点；配置真实模型后可解析任意课程大纲。',
          }),
    };
  }

  async parseIntent(input: { course: Course; text: string }): Promise<IntentParseResult> {
    const looksLikeSample =
      /100/.test(input.text) && /(单选|选择题)/.test(input.text) && /(简答|主观题)/.test(input.text);
    return {
      contract: structuredClone(SAMPLE_CONTRACT),
      ...(looksLikeSample
        ? {}
        : {
            note: '演示模式使用内置示例契约；配置真实模型后可把任意自然语言意图解析成契约。',
          }),
    };
  }

  async generateQuestion(input: {
    course: Course;
    examTitle: string;
    contract: ExamContract;
    slot: Parameters<AiProvider['generateQuestion']>[0]['slot'];
    existingStems: string[];
    repairHints?: string[];
  }): Promise<GeneratedQuestion> {
    const sample = findSampleQuestion(input.slot, input.existingStems);
    if (!sample) {
      throw new Error(
        `演示题库中没有「${input.slot.kpTitle} · ${input.slot.type} · ${input.slot.difficulty}」的题目；请接入真实模型生成自定义试卷。`,
      );
    }
    return {
      stem: sample.stem,
      options: sample.options,
      answer: sample.answer,
      explanation: sample.explanation,
      rubric: sample.rubric,
      estimatedMinutes: sample.estimatedMinutes,
      origin: 'mock',
    };
  }

  async gradeShortAnswer(input: {
    question: { answer: string; score: number };
    studentAnswer: string;
  }): Promise<GradeResult> {
    return gradeWithHeuristic(input.question, input.studentAnswer);
  }

  async generateInsight(input: InsightInput): Promise<string> {
    if (!input.mastery.length) {
      return '还没有作答数据，先让学生完成一次练习，再来生成学情解读。';
    }
    const sorted = [...input.mastery].sort((a, b) => a.mastery - b.mastery);
    const weakRows = sorted.filter((row) => input.weakKpIds.includes(row.kpId)).slice(0, 2);
    const targets = weakRows.length ? weakRows : sorted.slice(0, 2);
    const weakText = targets.map((row) => `「${row.kpTitle}」（${row.mastery}%）`).join('与');
    const best = sorted[sorted.length - 1];
    return `本次共 ${input.attempts} 份作答，班级平均 ${input.classAverage} 分。掌握最弱的是${weakText}，建议先针对薄弱点生成一份补偿练习；掌握最好的「${best.kpTitle}」为 ${best.mastery}%，可以保持现有节奏。`;
  }
}
