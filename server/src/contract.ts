/**
 * 用途：意图契约的“编译器”和“校验器”。
 * 核心原则：题型、分值、知识点、难度由服务端根据契约编译成蓝图；
 * AI 只负责填充题干与答案，不能改变结构。这样生成失败也能逐题重试。
 */
import katex from 'katex';
import type {
  BlueprintSlot,
  Course,
  Difficulty,
  Exam,
  ExamContract,
  ExamValidation,
  Question,
  QuestionType,
} from '../../shared/types';
import {
  DIFFICULTY_LABELS,
  DIFFICULTY_ORDER,
  QUESTION_TYPE_LABELS,
} from '../../shared/types';
import { clamp, normalizeAnswer, normalizeStem, similarity } from './utils';

export interface CompilationResult {
  slots: BlueprintSlot[];
  issues: string[];
}

function kpTitle(course: Course, kpId: string): string {
  return course.knowledgePoints.find((kp) => kp.id === kpId)?.title ?? kpId;
}

function allocateDifficultyCounts(
  difficulty: ExamContract['difficulty'],
  total: number,
): Record<Difficulty, number> {
  const counts: Record<Difficulty, number> = { easy: 0, medium: 0, hard: 0 };
  if (total <= 0) return counts;

  const items = DIFFICULTY_ORDER.map((key) => {
    const exact = (Math.max(0, difficulty[key]) / 100) * total;
    const base = Math.floor(exact);
    counts[key] = base;
    return { key, exact, remainder: exact - base };
  });

  let remaining = total - DIFFICULTY_ORDER.reduce((sum, key) => sum + counts[key], 0);
  const order = [...items].sort(
    (a, b) =>
      b.remainder - a.remainder ||
      DIFFICULTY_ORDER.indexOf(a.key) - DIFFICULTY_ORDER.indexOf(b.key),
  );
  let cursor = 0;
  while (remaining > 0 && order.length) {
    counts[order[cursor % order.length].key] += 1;
    cursor += 1;
    remaining -= 1;
  }
  return counts;
}

/**
 * 语义校验：所有能让“契约→蓝图”失败的问题都在这里明确说出来，
 * 而不是让 AI 去猜。
 */
export function validateContract(contract: ExamContract, course: Course): string[] {
  const issues: string[] = [];
  const kpMap = new Map(course.knowledgePoints.map((kp) => [kp.id, kp]));
  const types = contract.questionTypes ?? [];
  const coverage = contract.coverage ?? [];
  const excludedIds = contract.excludedKpIds ?? [];
  const focusIds = contract.focusKpIds ?? [];

  if (!Number.isFinite(contract.totalScore) || contract.totalScore <= 0) {
    issues.push('总分必须大于 0。');
  }
  if (!Number.isFinite(contract.durationMinutes) || contract.durationMinutes <= 0) {
    issues.push('考试时长必须大于 0。');
  }
  if (!types.length) {
    issues.push('至少需要配置一种题型。');
  }

  const seenTypes = new Set<string>();
  let totalQuestions = 0;
  let computedTotal = 0;
  for (const spec of types) {
    if (!Number.isInteger(spec.count) || spec.count <= 0) {
      issues.push(`${QUESTION_TYPE_LABELS[spec.type] ?? spec.type}的数量必须为正整数。`);
    }
    if (!Number.isFinite(spec.scoreEach) || spec.scoreEach <= 0) {
      issues.push('单题分值必须大于 0。');
    }
    if (seenTypes.has(spec.type)) {
      issues.push(`题型「${spec.type}」重复配置。`);
    }
    seenTypes.add(spec.type);
    if (!['single', 'multiple', 'judge', 'short'].includes(spec.type)) {
      issues.push(`不支持的题型：${spec.type}`);
    }
    if (Number.isFinite(spec.count) && Number.isFinite(spec.scoreEach)) {
      totalQuestions += spec.count;
      computedTotal += spec.count * spec.scoreEach;
    }
  }

  if (types.length && Math.abs(computedTotal - contract.totalScore) > 0.01) {
    issues.push(`题型合计 ${computedTotal} 分，与目标总分 ${contract.totalScore} 分不一致。`);
  }
  if (totalQuestions <= 0) {
    issues.push('题目总数必须大于 0。');
  }
  if (totalQuestions > 50) {
    issues.push('题目总数超过 50 道，演示版建议拆分成多份试卷。');
  }

  const diffSum =
    (contract.difficulty?.easy ?? 0) +
    (contract.difficulty?.medium ?? 0) +
    (contract.difficulty?.hard ?? 0);
  if (Math.abs(diffSum - 100) > 0.01) {
    issues.push(`难度比例合计为 ${diffSum}%，必须等于 100%。`);
  }
  for (const key of DIFFICULTY_ORDER) {
    const value = contract.difficulty?.[key];
    if (!Number.isFinite(value) || value < 0) {
      issues.push(`${DIFFICULTY_LABELS[key]}题比例不能为负数。`);
    }
  }

  const excluded = new Set(excludedIds);
  for (const id of excludedIds) {
    if (!kpMap.has(id)) issues.push(`排除的知识点不存在：${id}`);
  }
  for (const id of focusIds) {
    if (!kpMap.has(id)) issues.push(`重点知识点不存在：${id}`);
    if (excluded.has(id)) {
      issues.push(`重点知识点不能同时被排除：${kpTitle(course, id)}`);
    }
  }

  const coverageIds = new Set<string>();
  let minSum = 0;
  for (const item of coverage) {
    if (!kpMap.has(item.kpId)) {
      issues.push(`覆盖知识点不存在：${item.kpId}`);
    }
    if (excluded.has(item.kpId)) {
      issues.push(`覆盖知识点不能同时被排除：${kpTitle(course, item.kpId)}`);
    }
    if (coverageIds.has(item.kpId)) {
      issues.push(`覆盖知识点重复：${kpTitle(course, item.kpId)}`);
    }
    coverageIds.add(item.kpId);
    if (!Number.isInteger(item.minCount) || item.minCount < 1) {
      issues.push(`${kpTitle(course, item.kpId)} 的最少题数必须为正整数。`);
    } else {
      minSum += item.minCount;
    }
  }
  if (minSum > totalQuestions) {
    issues.push(`覆盖要求至少需要 ${minSum} 道题，超过题目总数 ${totalQuestions} 道。`);
  }

  if (!course.knowledgePoints.some((kp) => !excluded.has(kp.id))) {
    issues.push('至少需要保留一个未被排除的知识点。');
  }

  return issues;
}

/**
 * 把“意图契约”编译成题目槽位。槽位顺序是固定的：
 * 先按题型展开，再按覆盖要求分配知识点，最后按难度比例分配难度。
 */
export function compileBlueprint(contract: ExamContract, course: Course): CompilationResult {
  const issues = validateContract(contract, course);
  if (issues.length) return { slots: [], issues };

  const kpMap = new Map(course.knowledgePoints.map((kp) => [kp.id, kp]));
  const excluded = new Set(contract.excludedKpIds ?? []);

  const typeSlots: { type: QuestionType; score: number }[] = [];
  for (const spec of contract.questionTypes) {
    for (let i = 0; i < spec.count; i += 1) {
      typeSlots.push({ type: spec.type, score: spec.scoreEach });
    }
  }

  const assignedKpIds: string[] = [];
  for (const item of contract.coverage ?? []) {
    for (let i = 0; i < item.minCount; i += 1) {
      assignedKpIds.push(item.kpId);
    }
  }

  const activeKpIds = course.knowledgePoints
    .map((kp) => kp.id)
    .filter((id) => !excluded.has(id));
  const focusKpIds = (contract.focusKpIds ?? []).filter((id) => !excluded.has(id));
  const extraSequence = focusKpIds.length ? focusKpIds : activeKpIds;
  const remaining = typeSlots.length - assignedKpIds.length;
  for (let i = 0; i < remaining; i += 1) {
    assignedKpIds.push(extraSequence[i % extraSequence.length]);
  }

  if (assignedKpIds.length !== typeSlots.length) {
    return {
      slots: [],
      issues: ['蓝图编译失败：题目槽位与知识点分配数量不一致。'],
    };
  }

  const difficultyCounts = allocateDifficultyCounts(contract.difficulty, typeSlots.length);
  const difficulties: Difficulty[] = [];
  for (const key of DIFFICULTY_ORDER) {
    for (let i = 0; i < difficultyCounts[key]; i += 1) {
      difficulties.push(key);
    }
  }

  const slots: BlueprintSlot[] = typeSlots.map((typeSlot, index) => {
    const kpId = assignedKpIds[index];
    return {
      index: index + 1,
      type: typeSlot.type,
      score: typeSlot.score,
      kpId,
      kpTitle: kpMap.get(kpId)?.title ?? kpId,
      difficulty: difficulties[index] ?? 'medium',
    };
  });

  return { slots, issues: [] };
}

function collectMathSegments(text: string): string[] {
  const result: string[] = [];
  const regex = /\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    result.push(match[1] ?? match[2] ?? '');
  }
  return result;
}

function unescapedDollarCount(text: string): number {
  let count = 0;
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === '$' && text[i - 1] !== '\\') count += 1;
  }
  return count;
}

/** 逐段交给 KaTeX 试渲染，避免“看起来有公式、实际渲染报错”。 */
export function validateLatexField(field: string, label: string): string[] {
  const issues: string[] = [];
  if (!field.includes('$')) return issues;
  if (unescapedDollarCount(field) % 2 !== 0) {
    issues.push(`${label}中的 $ 符号未成对闭合。`);
    return issues;
  }
  for (const segment of collectMathSegments(field)) {
    try {
      katex.renderToString(segment, { throwOnError: true, strict: 'ignore' });
    } catch (err) {
      issues.push(`${label}中的 LaTeX 无法渲染：${err instanceof Error ? err.message : String(err)}`);
    }
  }
  return issues;
}

export function validateContentFields(question: {
  stem: string;
  options: string[];
  answer: string;
  explanation: string;
  rubric: string;
}): string[] {
  const issues: string[] = [];
  if (!question.stem || question.stem.trim().length < 6) issues.push('题干为空或过短。');
  if (!question.answer || !question.answer.trim()) issues.push('缺少答案。');
  if (!question.explanation || question.explanation.trim().length < 4) {
    issues.push('缺少解析。');
  }
  issues.push(...validateLatexField(question.stem, '题干'));
  issues.push(...validateLatexField(question.options.join('\n'), '选项'));
  issues.push(...validateLatexField(question.answer, '答案'));
  issues.push(...validateLatexField(question.explanation, '解析'));
  issues.push(...validateLatexField(question.rubric, '评分细则'));
  return issues;
}

/**
 * 验证 AI 生成的单题内容。结构字段（题型/分值/知识点/难度）由槽位决定，
 * 这里检查的是内容是否满足题型约束、公式是否能渲染、是否与已有题重复。
 */
export function validateGeneratedQuestion(
  question: {
    stem: string;
    options: string[];
    answer: string;
    explanation: string;
    rubric: string;
  },
  slot: BlueprintSlot,
  existingStems: string[] = [],
): string[] {
  const issues = validateContentFields(question);
  const options = (question.options ?? []).map((item) => item.trim()).filter(Boolean);
  const answer = (question.answer ?? '').trim();

  if (slot.type === 'single') {
    if (options.length !== 4) issues.push('单选题必须正好有 4 个选项。');
    const letters = ['A', 'B', 'C', 'D'];
    if (!letters.includes(normalizeAnswer(answer))) {
      issues.push('单选题答案必须是 A/B/C/D 之一。');
    }
    const uniqueOptions = new Set(options.map((item) => normalizeStem(item)));
    if (uniqueOptions.size !== options.length) issues.push('单选题存在重复选项。');
  } else if (slot.type === 'multiple') {
    if (options.length < 4) issues.push('多选题至少需要 4 个选项。');
    const letters = 'ABCDEF'.slice(0, options.length).split('');
    const selected = normalizeAnswer(answer).replace(/[^A-Z]/g, '').split('');
    if (selected.length < 2) issues.push('多选题至少需要两个正确选项。');
    if (selected.some((letter) => !letters.includes(letter))) {
      issues.push('多选题答案包含超出选项范围的字母。');
    }
    if (new Set(selected).size !== selected.length) issues.push('多选题答案存在重复字母。');
  } else if (slot.type === 'judge') {
    if (options.length !== 2) issues.push('判断题必须有 2 个选项（正确/错误）。');
    if (!['正确', '错误'].includes(answer)) {
      issues.push('判断题答案必须是「正确」或「错误」。');
    }
  } else if (slot.type === 'short') {
    if (options.length > 0) issues.push('简答题不应带选项。');
    if (!question.rubric || question.rubric.trim().length < 6) {
      issues.push('简答题缺少可执行的分步评分细则。');
    }
  }

  for (const existing of existingStems) {
    if (normalizeStem(existing) === normalizeStem(question.stem) || similarity(existing, question.stem) > 0.88) {
      issues.push('题干与已生成的题目高度重复。');
      break;
    }
  }
  return issues;
}

/** 生成结束后的整卷结构校验：缺题、总分、覆盖、难度分布。 */
export function validateExamStructure(exam: Exam, course: Course): ExamValidation {
  const issues: string[] = [];
  const questionByIndex = new Map<number, Question>();
  for (const question of exam.questions) questionByIndex.set(question.index, question);

  for (const slot of exam.blueprint) {
    const question = questionByIndex.get(slot.index);
    if (!question) {
      issues.push(`第 ${slot.index} 题（${slot.kpTitle}·${slot.type}）尚未生成。`);
      continue;
    }
    if (question.type !== slot.type) issues.push(`第 ${slot.index} 题题型与蓝图不一致。`);
    if (question.score !== slot.score) issues.push(`第 ${slot.index} 题分值与蓝图不一致。`);
    if (question.kpId !== slot.kpId) issues.push(`第 ${slot.index} 题知识点与蓝图不一致。`);
    if (question.difficulty !== slot.difficulty) issues.push(`第 ${slot.index} 题难度与蓝图不一致。`);
    if (!question.validation.ok) {
      issues.push(`第 ${slot.index} 题内容校验未通过：${question.validation.issues.join('；')}`);
    }
  }

  const totalScore = exam.questions.reduce((sum, question) => sum + question.score, 0);
  if (Math.abs(totalScore - exam.contract.totalScore) > 0.01) {
    issues.push(`已生成题目合计 ${totalScore} 分，与契约总分 ${exam.contract.totalScore} 分不一致。`);
  }

  const coveredKpIds = [...new Set(exam.questions.map((question) => question.kpId))];
  const missingKpIds: string[] = [];
  for (const item of exam.contract.coverage ?? []) {
    const count = exam.questions.filter((question) => question.kpId === item.kpId).length;
    if (count < item.minCount) {
      const title = kpTitle(course, item.kpId);
      issues.push(`知识点「${title}」至少需要 ${item.minCount} 题，实际 ${count} 题。`);
      if (!missingKpIds.includes(item.kpId)) missingKpIds.push(item.kpId);
    }
  }

  const difficultyCounts: Record<Difficulty, number> = { easy: 0, medium: 0, hard: 0 };
  for (const question of exam.questions) difficultyCounts[question.difficulty] += 1;
  const expectedDifficultyCounts = { easy: 0, medium: 0, hard: 0 } as Record<Difficulty, number>;
  for (const slot of exam.blueprint) expectedDifficultyCounts[slot.difficulty] += 1;
  for (const key of DIFFICULTY_ORDER) {
    if (difficultyCounts[key] !== expectedDifficultyCounts[key]) {
      issues.push(
        `${DIFFICULTY_LABELS[key]}题数量为 ${difficultyCounts[key]}，蓝图要求 ${expectedDifficultyCounts[key]}。`,
      );
    }
  }

  return {
    ok: issues.length === 0,
    issues,
    stats: {
      questionCount: exam.questions.length,
      totalScore,
      coveredKpIds,
      missingKpIds,
      difficultyCounts,
    },
  };
}

/**
 * 根据学情报告里的薄弱知识点，生成一份只覆盖薄弱点的补偿练习契约。
 * 1 个薄弱点：1 单选 + 1 简答；2 个薄弱点：2 单选 + 1 简答。
 */
export function buildRemedialContract(
  base: ExamContract,
  course: Course,
  weakKpIds: string[],
): ExamContract {
  const validKps = course.knowledgePoints.map((kp) => kp.id);
  const strongWeak = [...new Set(weakKpIds)].filter((id) => validKps.includes(id)).slice(0, 2);
  const targets = strongWeak.length
    ? strongWeak
    : course.knowledgePoints.slice(0, 2).map((kp) => kp.id);
  const targetSet = new Set(targets);

  const questionTypes =
    targets.length >= 2
      ? [
          { type: 'single' as const, count: 2, scoreEach: 20 },
          { type: 'short' as const, count: 1, scoreEach: 60 },
        ]
      : [
          { type: 'single' as const, count: 1, scoreEach: 40 },
          { type: 'short' as const, count: 1, scoreEach: 60 },
        ];

  return {
    totalScore: 100,
    durationMinutes: 30,
    questionTypes,
    difficulty: { easy: Math.round(base.difficulty.easy), medium: 100 - Math.round(base.difficulty.easy), hard: 0 },
    coverage: targets.map((kpId) => ({ kpId, minCount: 1 })),
    excludedKpIds: validKps.filter((id) => !targetSet.has(id)),
    focusKpIds: targets,
    styleNotes: '聚焦薄弱知识点，先概念再关键步骤；题干简洁，适合课前或课后 30 分钟补练。',
  };
}

/** 供 UI 展示的简短契约摘要。 */
export function contractSummary(contract: ExamContract): string {
  const typeText = contract.questionTypes
    .map((spec) => `${spec.count} 道 ${spec.type}（每题 ${spec.scoreEach} 分）`)
    .join('，');
  return `${contract.totalScore} 分 · ${contract.durationMinutes} 分钟 · ${typeText}`;
}

export function buildExamTitle(baseTitle: string, kind: Exam['kind']): string {
  return kind === 'remedial' ? `补偿练习 · ${baseTitle}` : baseTitle;
}

export { clamp };
