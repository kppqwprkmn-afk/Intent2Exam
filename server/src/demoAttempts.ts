/**
 * 用途：为演示模式生成 3 份“班级作答”。它只用于把学情报告/薄弱点/补偿卷
 * 这条产品闭环跑通，界面会明确标注为“演示班级”，不会伪装成真实学生数据。
 */
import type { Attempt, Exam, Question, QuestionResult } from '../../shared/types';
import { normalizeAnswer, nowIso, round, uid } from './utils';

interface DemoProfile {
  name: string;
  ratios: number[];
}

const DEMO_PROFILES: DemoProfile[] = [
  { name: '林晓', ratios: [1, 1, 0, 1, 0.6, 1] },
  { name: '周予', ratios: [0, 1, 1, 0, 1, 0.5] },
  { name: '陈默', ratios: [1, 1, 1, 1, 1, 0.8] },
];

function wrongAnswer(question: Question): string {
  if (question.type === 'judge') {
    return normalizeAnswer(question.answer) === '正确' ? '错误' : '正确';
  }
  if (question.type === 'multiple') {
    const letters = normalizeAnswer(question.answer).replace(/[^A-Z]/g, '').split('');
    if (letters.length > 1) return letters.slice(0, -1).join('');
    const optionCount = Math.max(2, question.options.length);
    for (let i = 0; i < optionCount; i += 1) {
      const letter = String.fromCharCode(65 + i);
      if (!letters.includes(letter)) return letter;
    }
    return 'A';
  }
  const correct = normalizeAnswer(question.answer).slice(0, 1);
  const optionCount = Math.max(2, question.options.length);
  for (let i = 0; i < optionCount; i += 1) {
    const letter = String.fromCharCode(65 + i);
    if (letter !== correct) return letter;
  }
  return 'A';
}

function buildResult(question: Question, ratio: number): QuestionResult {
  if (question.type === 'short') {
    const safeRatio = Math.max(0, Math.min(1, ratio));
    const score = round(question.score * safeRatio);
    const correct = score >= question.score - 0.001;
    const studentAnswer = correct
      ? question.answer
      : score > 0
        ? '已写出部分关键步骤，但结论不完整。'
        : '这道题还没有掌握。';
    return {
      questionId: question.id,
      studentAnswer,
      correct,
      score,
      maxScore: question.score,
      feedback: correct
        ? '关键步骤与结果均正确。'
        : score > 0
          ? '思路基本正确，但步骤或结果不完整，按比例给分。'
          : '未写出有效步骤，建议先复习该知识点的基础例题。',
      errorTags: correct ? [] : score > 0 ? ['步骤缺失'] : ['未掌握'],
    };
  }

  const correct = ratio >= 0.999;
  return {
    questionId: question.id,
    studentAnswer: correct ? question.answer : wrongAnswer(question),
    correct,
    score: correct ? question.score : 0,
    maxScore: question.score,
    feedback: correct ? '回答正确。' : `正确答案：${question.answer}。${question.explanation}`,
    errorTags: correct ? [] : ['答案错误'],
  };
}

export function buildDemoAttempts(
  exam: Exam,
  options: { idPrefix?: string; baseTime?: string } = {},
): Attempt[] {
  if (!exam.questions.length) return [];
  const baseTime = new Date(options.baseTime ?? nowIso()).getTime();
  const ordered = [...exam.questions].sort((a, b) => a.index - b.index);
  const maxScore = ordered.reduce((sum, question) => sum + question.score, 0);

  return DEMO_PROFILES.map((profile, profileIndex) => {
    const results = ordered.map((question, questionIndex) => {
      const ratio = profile.ratios[questionIndex % profile.ratios.length] ?? 1;
      return buildResult(question, ratio);
    });
    const answers = Object.fromEntries(
      ordered.map((question, index) => [question.id, results[index].studentAnswer]),
    );
    const totalScore = round(results.reduce((sum, result) => sum + result.score, 0));
    const id = options.idPrefix
      ? `${options.idPrefix}_${profileIndex + 1}`
      : uid('attempt');
    return {
      id,
      examId: exam.id,
      studentName: profile.name,
      answers,
      results,
      totalScore,
      maxScore,
      submittedAt: new Date(baseTime + profileIndex * 8 * 60 * 1000).toISOString(),
      live: false,
    };
  });
}
