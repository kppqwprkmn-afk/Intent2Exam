/**
 * 用途：前后端共享的数据契约。所有页面、API 和 AI 输出都围绕这些类型对齐，
 * 避免 AI 生成的 JSON 与界面字段各说各话。
 */

export type QuestionType = 'single' | 'multiple' | 'judge' | 'short';
export type Difficulty = 'easy' | 'medium' | 'hard';

export interface KnowledgePoint {
  id: string;
  title: string;
  summary: string;
  keywords: string[];
}

export interface Course {
  id: string;
  title: string;
  syllabus: string;
  knowledgePoints: KnowledgePoint[];
  createdAt: string;
}

export interface QuestionTypeSpec {
  type: QuestionType;
  count: number;
  scoreEach: number;
}

export interface CoverageSpec {
  kpId: string;
  minCount: number;
}

export interface DifficultyPercent {
  easy: number;
  medium: number;
  hard: number;
}

export interface ExamContract {
  totalScore: number;
  durationMinutes: number;
  questionTypes: QuestionTypeSpec[];
  difficulty: DifficultyPercent;
  coverage: CoverageSpec[];
  excludedKpIds: string[];
  focusKpIds: string[];
  styleNotes: string;
}

export interface BlueprintSlot {
  index: number;
  type: QuestionType;
  score: number;
  kpId: string;
  kpTitle: string;
  difficulty: Difficulty;
}

export interface Question {
  id: string;
  index: number;
  type: QuestionType;
  score: number;
  kpId: string;
  kpTitle: string;
  difficulty: Difficulty;
  stem: string;
  options: string[];
  answer: string;
  explanation: string;
  rubric: string;
  estimatedMinutes?: number;
  validation: {
    ok: boolean;
    issues: string[];
  };
  origin: 'ai' | 'mock' | 'manual';
  attempts?: number;
  createdAt: string;
}

export interface ExamValidation {
  ok: boolean;
  issues: string[];
  stats?: {
    questionCount: number;
    totalScore: number;
    coveredKpIds: string[];
    missingKpIds: string[];
    difficultyCounts: Record<Difficulty, number>;
  };
}

export interface Exam {
  id: string;
  courseId: string;
  title: string;
  naturalIntent: string;
  contract: ExamContract;
  blueprint: BlueprintSlot[];
  questions: Question[];
  status: 'draft' | 'generating' | 'ready' | 'needs_review' | 'published';
  publishedAt?: string;
  jobId?: string;
  validation?: ExamValidation;
  kind: 'exam' | 'remedial';
  parentExamId?: string;
  createdAt: string;
  updatedAt: string;
}

export type AnswerMap = Record<string, string>;

export interface QuestionResult {
  questionId: string;
  studentAnswer: string;
  correct: boolean;
  score: number;
  maxScore: number;
  feedback: string;
  errorTags: string[];
  evidence?: string;
}

export interface Attempt {
  id: string;
  examId: string;
  studentName: string;
  answers: AnswerMap;
  results: QuestionResult[];
  totalScore: number;
  maxScore: number;
  submittedAt: string;
  live: boolean;
}

export interface MasteryRow {
  kpId: string;
  kpTitle: string;
  earned: number;
  possible: number;
  mastery: number;
  questionCount: number;
}

export interface ExamReport {
  examId: string;
  attempts: Attempt[];
  classAverage: number;
  mastery: MasteryRow[];
  weakKpIds: string[];
  aiInsight: string;
  generatedAt: string;
}

export type JobEventType =
  | 'status'
  | 'blueprint'
  | 'question'
  | 'validation'
  | 'question_failed'
  | 'done'
  | 'error';

export type JobEventInput =
  | { type: 'status'; message: string; step?: string; progress?: number }
  | { type: 'blueprint'; slots: BlueprintSlot[] }
  | { type: 'question'; question: Question; slotIndex: number; attempt: number }
  | { type: 'validation'; questionId: string; ok: boolean; issues: string[] }
  | { type: 'question_failed'; slotIndex: number; issues: string[]; attempts: number }
  | { type: 'done'; examId: string; total: number; ok: number; failed: number }
  | { type: 'error'; message: string };

export type JobEvent = JobEventInput & { seq: number; at: string };

export type JobType = 'generate-exam' | 'regenerate-question' | 'report' | 'remedial';

export interface Job {
  id: string;
  type: JobType;
  status: 'running' | 'completed' | 'failed';
  events: JobEvent[];
  result?: unknown;
  error?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardData {
  courseCount: number;
  examCount: number;
  attemptCount: number;
  validationPassRate: number;
  courses: Course[];
  recentExams: Exam[];
}

export interface ApiErrorBody {
  error: string;
  issues?: string[];
}

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  single: '单选题',
  multiple: '多选题',
  judge: '判断题',
  short: '简答题',
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: '基础',
  medium: '中等',
  hard: '拔高',
};

export const DIFFICULTY_ORDER: Difficulty[] = ['easy', 'medium', 'hard'];
