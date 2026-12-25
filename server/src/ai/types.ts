/**
 * 用途：AI 能力的统一接口。生成、判分、学情解读都走同一组方法，
 * 这样 mock 演示引擎和真实 OpenAI 兼容模型可以随时切换，而业务代码不变。
 */
import type {
  BlueprintSlot,
  Course,
  ExamContract,
  KnowledgePoint,
  Question,
} from '../../../shared/types';

export interface GeneratedQuestion {
  stem: string;
  options: string[];
  answer: string;
  explanation: string;
  rubric: string;
  estimatedMinutes?: number;
  origin: 'ai' | 'mock';
}

export interface CourseAnalysisResult {
  knowledgePoints: KnowledgePoint[];
  note?: string;
}

export interface IntentParseResult {
  contract: ExamContract;
  note?: string;
}

export interface GradeResult {
  score: number;
  feedback: string;
  errorTags: string[];
}

export interface InsightInput {
  courseTitle: string;
  attempts: number;
  classAverage: number;
  mastery: { kpId: string; kpTitle: string; mastery: number; earned: number; possible: number }[];
  weakKpIds: string[];
}

export interface AiProvider {
  readonly mode: 'mock' | 'openai';
  analyzeCourse(input: { title: string; syllabus: string }): Promise<CourseAnalysisResult>;
  parseIntent(input: { course: Course; text: string }): Promise<IntentParseResult>;
  generateQuestion(input: {
    course: Course;
    examTitle: string;
    contract: ExamContract;
    slot: BlueprintSlot;
    existingStems: string[];
    repairHints?: string[];
  }): Promise<GeneratedQuestion>;
  gradeShortAnswer(input: { question: Question; studentAnswer: string }): Promise<GradeResult>;
  generateInsight(input: InsightInput): Promise<string>;
}
