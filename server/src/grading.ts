/**
 * 用途：客观题确定性判分、主观题 AI 按 rubric 判分、学情聚合与 AI 解读。
 * 客观题不经过模型，保证同一答案永远同一分数；主观题才把“判分权”交给 AI。
 */
import type {
  Attempt,
  Course,
  Exam,
  ExamReport,
  KnowledgePoint,
  MasteryRow,
  Question,
  QuestionResult,
} from '../../shared/types';
import { getProvider } from './ai/index';
import { normalizeAnswer, nowIso, round, uid } from './utils';

function normalizeJudge(value: string): string {
  const compact = value.replace(/\s/g, '');
  if (['正确', '对', 'true', 't', '√', '是'].some((item) => compact.toLowerCase().includes(item))) {
    return '正确';
  }
  if (['错误', '错', 'false', 'f', '×', '否'].some((item) => compact.toLowerCase().includes(item))) {
    return '错误';
  }
  return compact;
}

function normalizeStudentAnswer(question: Question, value: string): string {
  if (question.type === 'judge') return normalizeJudge(value);
  if (question.type === 'multiple') {
    return [...new Set(normalizeAnswer(value).replace(/[^A-Z]/g, '').split(''))]
      .sort()
      .join('');
  }
  return normalizeAnswer(value);
}

function objectiveCorrect(question: Question, value: string): boolean {
  if (!value.trim()) return false;
  if (question.type === 'multiple') {
    const expected = [...new Set(normalizeAnswer(question.answer).replace(/[^A-Z]/g, '').split(''))]
      .sort()
      .join('');
    return normalizeStudentAnswer(question, value) === expected;
  }
  return normalizeStudentAnswer(question, value) === normalizeStudentAnswer(question, question.answer);
}

function errorTagForObjective(question: Question): string[] {
  if (question.difficulty === 'easy') return ['答案错误', '基础概念'];
  if (question.difficulty === 'medium') return ['答案错误', '方法应用'];
  return ['答案错误', '综合推理'];
}

function gradeObjective(question: Question, value: string): QuestionResult {
  const correct = objectiveCorrect(question, value);
  return {
    questionId: question.id,
    studentAnswer: value,
    correct,
    score: correct ? question.score : 0,
    maxScore: question.score,
    feedback: correct
      ? '回答正确。'
      : value.trim()
        ? `正确答案：${question.answer}。${question.explanation}`
        : `未作答。正确答案：${question.answer}。${question.explanation}`,
    errorTags: correct ? [] : value.trim() ? errorTagForObjective(question) : ['未作答'],
  };
}

export async function gradeAttempt(
  exam: Exam,
  studentName: string,
  answers: Record<string, string>,
): Promise<Attempt> {
  const provider = getProvider();
  const ordered = [...exam.questions].sort((a, b) => a.index - b.index);
  const results = await Promise.all(
    ordered.map(async (question): Promise<QuestionResult> => {
      const rawAnswer = (answers[question.id] ?? '').trim();
      if (question.type !== 'short') {
        return gradeObjective(question, rawAnswer);
      }
      if (!rawAnswer) {
        return {
          questionId: question.id,
          studentAnswer: '',
          correct: false,
          score: 0,
          maxScore: question.score,
          feedback: '未作答。',
          errorTags: ['未作答'],
        };
      }
      const graded = await provider.gradeShortAnswer({ question, studentAnswer: rawAnswer });
      const score = Math.max(0, Math.min(question.score, graded.score));
      return {
        questionId: question.id,
        studentAnswer: rawAnswer,
        correct: score >= question.score - 0.001,
        score,
        maxScore: question.score,
        feedback: graded.feedback || '已按评分细则给分。',
        errorTags: graded.errorTags,
      };
    }),
  );

  const totalScore = round(results.reduce((sum, result) => sum + result.score, 0));
  const maxScore = round(results.reduce((sum, result) => sum + result.maxScore, 0));
  const normalizedAnswers = Object.fromEntries(
    ordered.map((question) => [question.id, (answers[question.id] ?? '').trim()]),
  );

  return {
    id: uid('attempt'),
    examId: exam.id,
    studentName: studentName.trim() || '演示学生',
    answers: normalizedAnswers,
    results,
    totalScore,
    maxScore,
    submittedAt: nowIso(),
    live: true,
  };
}

function fallbackInsight(classAverage: number, attempts: number, rows: MasteryRow[]): string {
  if (!rows.length || attempts === 0) {
    return '还没有作答数据，先让学生完成一次练习，再来生成学情解读。';
  }
  const sorted = [...rows].sort((a, b) => a.mastery - b.mastery);
  const weak = sorted.slice(0, 2).map((row) => `「${row.kpTitle}」（${row.mastery}%）`).join('与');
  return `本次共 ${attempts} 份作答，班级平均 ${classAverage} 分。当前最需要关注的是${weak}，建议先生成一份针对这两个知识点的补偿练习，再观察下一轮掌握度变化。`;
}

export interface MasterySummary {
  classAverage: number;
  mastery: MasteryRow[];
  weakKpIds: string[];
}

export function computeMasterySummary(
  exam: Exam,
  course: Course,
  attempts: Attempt[],
): MasterySummary {
  const orderedAttempts = [...attempts].sort((a, b) =>
    a.submittedAt.localeCompare(b.submittedAt),
  );
  const mastery: MasteryRow[] = [];

  const questionKpIds = new Set(exam.questions.map((question) => question.kpId));
  const kps: KnowledgePoint[] = course.knowledgePoints.filter((kp) => questionKpIds.has(kp.id));

  for (const kp of kps) {
    const questions = exam.questions.filter((question) => question.kpId === kp.id);
    let earned = 0;
    let possible = 0;
    for (const attempt of orderedAttempts) {
      for (const question of questions) {
        const result = attempt.results.find((item) => item.questionId === question.id);
        possible += question.score;
        earned += result?.score ?? 0;
      }
    }
    mastery.push({
      kpId: kp.id,
      kpTitle: kp.title,
      earned,
      possible,
      mastery: possible > 0 ? Math.round((earned / possible) * 100) : 0,
      questionCount: questions.length,
    });
  }

  const classAverage = orderedAttempts.length
    ? Math.round(
        (orderedAttempts.reduce(
          (sum, attempt) => sum + (attempt.maxScore > 0 ? (attempt.totalScore / attempt.maxScore) * 100 : 0),
          0,
        ) /
          orderedAttempts.length) *
          10,
      ) / 10
    : 0;

  const weakKpIds = [...mastery]
    .sort((a, b) => a.mastery - b.mastery)
    .filter((row) => row.mastery < 75)
    .slice(0, 3)
    .map((row) => row.kpId);
  if (!weakKpIds.length && mastery.length) {
    weakKpIds.push([...mastery].sort((a, b) => a.mastery - b.mastery)[0].kpId);
  }

  return { classAverage, mastery, weakKpIds };
}

export async function buildReport(
  exam: Exam,
  course: Course,
  attempts: Attempt[],
): Promise<ExamReport> {
  const orderedAttempts = [...attempts].sort((a, b) =>
    a.submittedAt.localeCompare(b.submittedAt),
  );
  const { classAverage, mastery, weakKpIds } = computeMasterySummary(exam, course, attempts);

  const provider = getProvider();
  let aiInsight: string;
  if (!orderedAttempts.length) {
    aiInsight = fallbackInsight(classAverage, 0, mastery);
  } else {
    try {
      aiInsight = await provider.generateInsight({
        courseTitle: course.title,
        attempts: orderedAttempts.length,
        classAverage,
        mastery: mastery.map((row) => ({
          kpId: row.kpId,
          kpTitle: row.kpTitle,
          mastery: row.mastery,
          earned: row.earned,
          possible: row.possible,
        })),
        weakKpIds,
      });
    } catch (err) {
      console.warn('[report] AI 学情解读失败，使用模板：', err);
      aiInsight = fallbackInsight(classAverage, orderedAttempts.length, mastery);
    }
  }

  return {
    examId: exam.id,
    attempts: orderedAttempts,
    classAverage,
    mastery,
    weakKpIds,
    aiInsight,
    generatedAt: nowIso(),
  };
}
