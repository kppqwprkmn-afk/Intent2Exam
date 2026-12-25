/**
 * 用途：契约编译器、示例种子和模拟作答的回归测试。
 * 这些测试保证“100 分 / 6 题 / 5 个知识点 / 2 难 3 中 1 易”的演示故事不会在改动中悄悄坏掉。
 */
import { describe, expect, it } from 'vitest';
import type { Course } from '../../shared/types';
import {
  buildRemedialContract,
  compileBlueprint,
  validateContract,
  validateGeneratedQuestion,
  validateLatexField,
} from './contract';
import { SAMPLE_CONTRACT, SAMPLE_KPS, findSampleQuestion } from './fixtures';
import { buildSeed } from './seed';

const course: Course = {
  id: 'course_test',
  title: '高等数学（上）· 测试课程',
  syllabus: '',
  knowledgePoints: SAMPLE_KPS,
  createdAt: '2026-12-25T00:00:00.000Z',
};

describe('命题契约与蓝图', () => {
  it('示例契约通过语义校验', () => {
    expect(validateContract(SAMPLE_CONTRACT, course)).toEqual([]);
  });

  it('示例契约编译为 6 个可解释的槽位', () => {
    const result = compileBlueprint(SAMPLE_CONTRACT, course);
    expect(result.issues).toEqual([]);
    expect(result.slots.map((slot) => slot.type)).toEqual([
      'single',
      'single',
      'single',
      'single',
      'short',
      'short',
    ]);
    expect(result.slots.map((slot) => slot.kpId)).toEqual([
      'kp_limits',
      'kp_derivatives',
      'kp_mvt',
      'kp_indef',
      'kp_def',
      'kp_limits',
    ]);
    expect(result.slots.map((slot) => slot.difficulty)).toEqual([
      'easy',
      'easy',
      'medium',
      'medium',
      'medium',
      'hard',
    ]);
    expect(result.slots.map((slot) => slot.score)).toEqual([10, 10, 10, 10, 30, 30]);
  });

  it('总分不一致会被明确拒绝', () => {
    const broken = structuredClone(SAMPLE_CONTRACT);
    broken.totalScore = 99;
    expect(validateContract(broken, course).join('')).toContain('不一致');
  });

  it('演示题库覆盖示例蓝图的每个槽位', () => {
    const { slots } = compileBlueprint(SAMPLE_CONTRACT, course);
    for (const slot of slots) {
      expect(findSampleQuestion(slot)).toBeTruthy();
    }
  });

  it('示例简答题能通过内容校验', () => {
    const { slots } = compileBlueprint(SAMPLE_CONTRACT, course);
    const slot = slots[5];
    const sample = findSampleQuestion(slot);
    expect(sample).toBeTruthy();
    if (!sample) return;
    const issues = validateGeneratedQuestion(
      {
        stem: sample.stem,
        options: sample.options,
        answer: sample.answer,
        explanation: sample.explanation,
        rubric: sample.rubric,
      },
      slot,
      [],
    );
    expect(issues).toEqual([]);
  });

  it('非法 LaTeX 会被校验器发现', () => {
    expect(validateLatexField('$\\frac{1}{$', '题干').length).toBeGreaterThan(0);
  });
});

describe('示例种子与演示班级', () => {
  it('示例试卷通过整卷校验', () => {
    const seed = buildSeed();
    const exam = seed.exams[0];
    expect(exam.questions).toHaveLength(6);
    expect(exam.validation?.ok).toBe(true);
    expect(exam.validation?.stats?.totalScore).toBe(100);
  });

  it('示例班级的 3 份作答总分稳定', () => {
    const seed = buildSeed();
    expect(seed.attempts).toHaveLength(3);
    expect(seed.attempts.map((attempt) => attempt.totalScore)).toEqual([78, 65, 94]);
  });

  it('薄弱知识点可以编译出补偿契约', () => {
    const contract = buildRemedialContract(SAMPLE_CONTRACT, course, ['kp_mvt', 'kp_indef']);
    expect(validateContract(contract, course)).toEqual([]);
    const { slots, issues } = compileBlueprint(contract, course);
    expect(issues).toEqual([]);
    expect(slots).toHaveLength(3);
    for (const slot of slots) {
      expect(findSampleQuestion(slot)).toBeTruthy();
    }
  });
});
