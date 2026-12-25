/**
 * 用途：页面上的即时契约体检。它复制服务端最关键的语义规则，
 * 让教师在点击“生成”之前就能看到总分、难度、覆盖是否自洽；
 * 服务端仍然会做最终校验，前端校验不是替代品。
 */
import type {
  Course,
  ExamContract,
  KnowledgePoint,
  QuestionType,
  QuestionTypeSpec,
} from '../../shared/types';
import {
  DIFFICULTY_LABELS,
  DIFFICULTY_ORDER,
  QUESTION_TYPE_LABELS,
} from '../../shared/types';

export const ALL_QUESTION_TYPES: QuestionType[] = ['single', 'multiple', 'judge', 'short'];

export function typeTotal(contract: ExamContract): number {
  return contract.questionTypes.reduce(
    (sum, spec) => sum + (Number.isFinite(spec.count) ? spec.count : 0) * (Number.isFinite(spec.scoreEach) ? spec.scoreEach : 0),
    0,
  );
}

export function totalQuestionCount(contract: ExamContract): number {
  return contract.questionTypes.reduce(
    (sum, spec) => sum + (Number.isFinite(spec.count) ? spec.count : 0),
    0,
  );
}

export function difficultyTotal(contract: ExamContract): number {
  return contract.difficulty.easy + contract.difficulty.medium + contract.difficulty.hard;
}

export function availableQuestionTypes(contract: ExamContract): QuestionType[] {
  const used = new Set(contract.questionTypes.map((spec) => spec.type));
  return ALL_QUESTION_TYPES.filter((type) => !used.has(type));
}

export function checkContract(contract: ExamContract, kps: KnowledgePoint[]): string[] {
  const issues: string[] = [];
  const kpIds = new Set(kps.map((kp) => kp.id));
  const excluded = new Set(contract.excludedKpIds);
  const coverage = contract.coverage ?? [];
  const focus = contract.focusKpIds ?? [];
  const typeSpecs = contract.questionTypes ?? [];

  if (!Number.isFinite(contract.totalScore) || contract.totalScore <= 0) {
    issues.push('目标总分必须大于 0。');
  }
  if (!Number.isFinite(contract.durationMinutes) || contract.durationMinutes <= 0) {
    issues.push('考试时长必须大于 0。');
  }
  if (!typeSpecs.length) issues.push('至少需要配置一种题型。');

  const seenTypes = new Set<string>();
  let totalQuestions = 0;
  for (const spec of typeSpecs) {
    if (!Number.isInteger(spec.count) || spec.count <= 0) {
      issues.push(`${QUESTION_TYPE_LABELS[spec.type] ?? spec.type}的数量必须为正整数。`);
    }
    if (!Number.isFinite(spec.scoreEach) || spec.scoreEach <= 0) {
      issues.push(`${QUESTION_TYPE_LABELS[spec.type] ?? spec.type}的单题分值必须大于 0。`);
    }
    if (seenTypes.has(spec.type)) {
      issues.push(`题型「${QUESTION_TYPE_LABELS[spec.type] ?? spec.type}」重复配置。`);
    }
    seenTypes.add(spec.type);
    if (Number.isFinite(spec.count)) totalQuestions += spec.count;
  }
  if (typeSpecs.length && Math.abs(typeTotal(contract) - contract.totalScore) > 0.01) {
    issues.push(`题型合计 ${typeTotal(contract)} 分，与目标总分 ${contract.totalScore} 分不一致。`);
  }
  if (totalQuestions <= 0) issues.push('题目总数必须大于 0。');
  if (totalQuestions > 50) issues.push('题目总数超过 50 道，演示版建议拆分试卷。');

  const diffSum = difficultyTotal(contract);
  if (Math.abs(diffSum - 100) > 0.01) issues.push(`难度比例合计为 ${diffSum}%，必须等于 100%。`);
  for (const key of DIFFICULTY_ORDER) {
    if (!Number.isFinite(contract.difficulty[key]) || contract.difficulty[key] < 0) {
      issues.push(`${DIFFICULTY_LABELS[key]}题比例不能为负数。`);
    }
  }

  for (const id of contract.excludedKpIds) {
    if (!kpIds.has(id)) issues.push(`排除的知识点不存在：${id}`);
  }
  for (const id of focus) {
    if (!kpIds.has(id)) issues.push(`重点知识点不存在：${id}`);
    if (excluded.has(id)) issues.push('重点知识点不能同时被排除。');
  }

  const coverageIds = new Set<string>();
  let minSum = 0;
  for (const item of coverage) {
    if (!kpIds.has(item.kpId)) issues.push(`覆盖知识点不存在：${item.kpId}`);
    if (excluded.has(item.kpId)) issues.push('覆盖知识点不能同时被排除。');
    if (coverageIds.has(item.kpId)) issues.push('覆盖知识点重复。');
    coverageIds.add(item.kpId);
    if (!Number.isInteger(item.minCount) || item.minCount < 1) {
      issues.push('每个覆盖知识点的最少题数必须为正整数。');
    } else {
      minSum += item.minCount;
    }
  }
  if (minSum > totalQuestions) {
    issues.push(`覆盖要求至少需要 ${minSum} 道题，超过题目总数 ${totalQuestions} 道。`);
  }
  if (!kps.some((kp) => !excluded.has(kp.id))) {
    issues.push('至少需要保留一个未被排除的知识点。');
  }
  return issues;
}

export function defaultContract(course: Course): ExamContract {
  const count = Math.max(1, course.knowledgePoints.length);
  const singleCount = count;
  const shortCount = 2;
  const totalScore = singleCount * 10 + shortCount * 30;
  return {
    totalScore,
    durationMinutes: 60,
    questionTypes: [
      { type: 'single', count: singleCount, scoreEach: 10 },
      { type: 'short', count: shortCount, scoreEach: 30 },
    ],
    difficulty: { easy: 30, medium: 50, hard: 20 },
    coverage: course.knowledgePoints.map((kp) => ({ kpId: kp.id, minCount: 1 })),
    excludedKpIds: [],
    focusKpIds: course.knowledgePoints.slice(0, 2).map((kp) => kp.id),
    styleNotes: '题干简洁、计算量适中；简答题写出关键步骤；公式统一用 LaTeX。',
  };
}

export function createTypeSpec(type: QuestionType): QuestionTypeSpec {
  if (type === 'short') return { type, count: 2, scoreEach: 30 };
  if (type === 'multiple') return { type, count: 2, scoreEach: 10 };
  return { type, count: 2, scoreEach: 10 };
}
