/**
 * 用途：前端展示层的小工具。把状态、题型、难度、KPI 掌握度统一成
 * 页面可以复用的文字与数字，避免每个页面各写一套。
 */
import type {
  Attempt,
  Difficulty,
  Exam,
  ExamContract,
  KnowledgePoint,
  MasteryRow,
  QuestionType,
} from '../../shared/types';
import {
  DIFFICULTY_LABELS,
  QUESTION_TYPE_LABELS,
} from '../../shared/types';

export function formatDateTime(iso: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function formatTime(iso: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export function formatPercent(value: number, digits = 0): string {
  return `${value.toFixed(digits)}%`;
}

export function typeLabel(type: QuestionType): string {
  return QUESTION_TYPE_LABELS[type] ?? type;
}

export function difficultyLabel(difficulty: Difficulty): string {
  return DIFFICULTY_LABELS[difficulty] ?? difficulty;
}

export function statusText(status: Exam['status']): string {
  switch (status) {
    case 'draft':
      return '草稿';
    case 'generating':
      return '生成中';
    case 'ready':
      return '待发布';
    case 'needs_review':
      return '待复核';
    case 'published':
      return '已发布';
    default:
      return status;
  }
}

export function contractTypeText(contract: ExamContract): string {
  return contract.questionTypes
    .map((spec) => `${typeLabel(spec.type)} × ${spec.count}`)
    .join(' · ');
}

export function contractDifficultyText(contract: ExamContract): string {
  return `基础 ${contract.difficulty.easy}% · 中等 ${contract.difficulty.medium}% · 拔高 ${contract.difficulty.hard}%`;
}

export function totalQuestions(contract: ExamContract): number {
  return contract.questionTypes.reduce((sum, spec) => sum + spec.count, 0);
}

export function classNames(...values: (string | false | null | undefined)[]): string {
  return values.filter(Boolean).join(' ');
}

export function shortSyllabus(syllabus: string, max = 130): string {
  const clean = syllabus.replace(/^#+\s*/gm, '').replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max)}…` : clean;
}

export interface AttemptKpMastery {
  kpId: string;
  kpTitle: string;
  earned: number;
  possible: number;
  mastery: number;
  questionCount: number;
}

export function kpMasteryForAttempt(exam: Exam, attempt: Attempt): AttemptKpMastery[] {
  const rows: AttemptKpMastery[] = [];
  const seen = new Set<string>();
  for (const question of exam.questions) {
    if (seen.has(question.kpId)) continue;
    seen.add(question.kpId);
    const questions = exam.questions.filter((item) => item.kpId === question.kpId);
    let earned = 0;
    let possible = 0;
    for (const item of questions) {
      const result = attempt.results.find((entry) => entry.questionId === item.id);
      possible += item.score;
      earned += result?.score ?? 0;
    }
    rows.push({
      kpId: question.kpId,
      kpTitle: question.kpTitle,
      earned,
      possible,
      mastery: possible > 0 ? Math.round((earned / possible) * 100) : 0,
      questionCount: questions.length,
    });
  }
  return rows.sort((a, b) => a.mastery - b.mastery);
}

export function masteryForAttemptAndKp(
  exam: Exam,
  attempt: Attempt,
  kpId: string,
): number | null {
  const questions = exam.questions.filter((question) => question.kpId === kpId);
  if (!questions.length) return null;
  let earned = 0;
  let possible = 0;
  for (const question of questions) {
    const result = attempt.results.find((item) => item.questionId === question.id);
    possible += question.score;
    earned += result?.score ?? 0;
  }
  return possible > 0 ? Math.round((earned / possible) * 100) : null;
}

export function heatClass(mastery: number | null): string {
  if (mastery === null) return 'heat-none';
  if (mastery < 50) return 'heat-low';
  if (mastery < 70) return 'heat-mid';
  if (mastery < 85) return 'heat-good';
  return 'heat-high';
}

export function degreeClass(mastery: number): string {
  if (mastery < 50) return 'degree-low';
  if (mastery < 75) return 'degree-mid';
  return 'degree-high';
}

export function kpTitle(kps: KnowledgePoint[], id: string): string {
  return kps.find((kp) => kp.id === id)?.title ?? id;
}

export function reportMasteryForAttempt(
  mastery: MasteryRow[],
  kpId: string,
): MasteryRow | undefined {
  return mastery.find((row) => row.kpId === kpId);
}
