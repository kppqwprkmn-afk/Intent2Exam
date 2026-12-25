/**
 * 用途：首次启动时写入一份完整的示例课程、示例试卷和三份班级作答。
 * 这样评委不配置任何 Key、不联网也能直接看到“命题—作答—学情”的完整闭环。
 */
import type { Attempt, Course, Exam, Question } from '../../shared/types';
import { compileBlueprint, validateExamStructure } from './contract';
import { buildDemoAttempts } from './demoAttempts';
import {
  SAMPLE_CONTRACT,
  SAMPLE_COURSE_ID,
  SAMPLE_COURSE_TITLE,
  SAMPLE_EXAM_ID,
  SAMPLE_EXAM_TITLE,
  SAMPLE_INTENT,
  SAMPLE_KPS,
  SAMPLE_SYLLABUS,
  findSampleQuestion,
} from './fixtures';

const SEED_TIME = '2026-12-25T10:00:00.000Z';

export interface SeedDatabase {
  courses: Course[];
  exams: Exam[];
  attempts: Attempt[];
}

export function buildSeed(): SeedDatabase {
  const course: Course = {
    id: SAMPLE_COURSE_ID,
    title: SAMPLE_COURSE_TITLE,
    syllabus: SAMPLE_SYLLABUS,
    knowledgePoints: SAMPLE_KPS,
    createdAt: SEED_TIME,
  };

  const blueprint = compileBlueprint(SAMPLE_CONTRACT, course).slots;
  const questions: Question[] = blueprint.map((slot) => {
    const sample = findSampleQuestion(slot);
    if (!sample) {
      throw new Error(`内置题库缺少知识点 ${slot.kpId} 的 ${slot.type} 题，无法生成示例试卷。`);
    }
    return {
      id: `q_sample_${slot.index}`,
      index: slot.index,
      type: slot.type,
      score: slot.score,
      kpId: slot.kpId,
      kpTitle: slot.kpTitle,
      difficulty: slot.difficulty,
      stem: sample.stem,
      options: sample.options,
      answer: sample.answer,
      explanation: sample.explanation,
      rubric: sample.rubric,
      estimatedMinutes: sample.estimatedMinutes,
      validation: { ok: true, issues: [] },
      origin: 'mock',
      attempts: 1,
      createdAt: SEED_TIME,
    };
  });

  const exam: Exam = {
    id: SAMPLE_EXAM_ID,
    courseId: course.id,
    title: `${SAMPLE_EXAM_TITLE}（示例）`,
    naturalIntent: SAMPLE_INTENT,
    contract: SAMPLE_CONTRACT,
    blueprint,
    questions,
    status: 'published',
    publishedAt: SEED_TIME,
    validation: undefined,
    kind: 'exam',
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
  };
  exam.validation = validateExamStructure(exam, course);

  const attempts = buildDemoAttempts(exam, {
    idPrefix: 'attempt_seed',
    baseTime: '2026-12-25T14:00:00.000Z',
  });

  return { courses: [course], exams: [exam], attempts };
}
