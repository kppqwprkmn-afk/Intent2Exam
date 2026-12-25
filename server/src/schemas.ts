/**
 * 用途：API 入参与 AI 输出的运行时校验。
 * 类型系统只在编译期有效；模型返回的 JSON 必须再过一遍 zod，
 * 否则一个缺字段就会把整个生成任务打崩。
 */
import { z } from 'zod';

const questionTypeSchema = z.preprocess((value) => {
  if (typeof value !== 'string') return value;
  const map: Record<string, string> = {
    单选: 'single',
    单选题: 'single',
    多选: 'multiple',
    多选题: 'multiple',
    判断: 'judge',
    判断题: 'judge',
    简答: 'short',
    简答题: 'short',
  };
  return map[value.trim()] ?? value.trim();
}, z.enum(['single', 'multiple', 'judge', 'short']));

export const knowledgePointSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  summary: z.string().catch(''),
  keywords: z.array(z.string()).catch([]),
});

export const questionTypeSpecSchema = z.object({
  type: questionTypeSchema,
  count: z.coerce.number().int().min(1).max(50),
  scoreEach: z.coerce.number().positive(),
});

export const coverageSpecSchema = z.object({
  kpId: z.string().min(1),
  minCount: z.coerce.number().int().min(1).max(50),
});

export const examContractSchema = z.object({
  totalScore: z.coerce.number().positive(),
  durationMinutes: z.coerce.number().positive().default(60),
  questionTypes: z.array(questionTypeSpecSchema).min(1),
  difficulty: z
    .object({
      easy: z.coerce.number().min(0),
      medium: z.coerce.number().min(0),
      hard: z.coerce.number().min(0),
    })
    .default({ easy: 30, medium: 50, hard: 20 }),
  coverage: z.array(coverageSpecSchema).default([]),
  excludedKpIds: z.array(z.string()).default([]),
  focusKpIds: z.array(z.string()).default([]),
  styleNotes: z.string().catch(''),
});

export const knowledgePointListSchema = z.object({
  knowledgePoints: z.array(knowledgePointSchema).min(1),
});

export const generatedQuestionSchema = z.object({
  stem: z.string().min(1),
  options: z.array(z.string()).catch([]),
  answer: z.coerce.string().min(1),
  explanation: z.string().catch(''),
  rubric: z.string().catch(''),
  estimatedMinutes: z.coerce.number().positive().optional(),
});

export const gradeResultSchema = z.object({
  score: z.coerce.number(),
  feedback: z.string().catch(''),
  errorTags: z.array(z.string()).catch([]),
});

export const analyzeCourseSchema = z.object({
  title: z.string().trim().max(120).optional().default(''),
  syllabus: z.string().trim().min(10, '大纲内容太短，至少粘贴 10 个字符').max(20000),
});

export const createCourseSchema = z.object({
  title: z.string().trim().min(1).max(120),
  syllabus: z.string().trim().min(10).max(20000),
  knowledgePoints: z.array(knowledgePointSchema).min(1).optional(),
});

export const parseIntentSchema = z.object({
  text: z.string().trim().min(5, '命题意图太短，至少输入 5 个字符').max(4000),
});

export const createExamSchema = z.object({
  courseId: z.string().min(1),
  title: z.string().trim().min(1).max(160),
  naturalIntent: z.string().trim().max(4000).default(''),
  contract: examContractSchema,
});

export const attemptSchema = z.object({
  studentName: z.string().trim().min(1).max(40).default('演示学生'),
  answers: z.record(z.string(), z.string()).default({}),
});

export const regenerateQuestionSchema = z.object({
  questionIndex: z.coerce.number().int().min(1).optional(),
});

export type CreateExamInput = z.infer<typeof createExamSchema>;
