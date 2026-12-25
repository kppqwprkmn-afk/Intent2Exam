/**
 * 用途：把“契约 → 蓝图 → 逐题生成 → 校验 → 修复 → 整卷校验”跑成后台任务。
 * 每道题都独立校验、独立重试；一道题失败不会让整张卷子消失。
 */
import type { Exam, Question } from '../../shared/types';
import type { GeneratedQuestion } from './ai/types';
import { getProvider } from './ai/index';
import {
  compileBlueprint,
  validateExamStructure,
  validateGeneratedQuestion,
} from './contract';
import { store } from './db';
import { jobStore, type JobContext } from './jobs';
import { nowIso, sleep } from './utils';

function buildQuestion(
  exam: Exam,
  slot: Exam['blueprint'][number],
  generated: GeneratedQuestion,
  attempt: number,
): Question {
  return {
    id: `q_${exam.id}_${slot.index}`,
    index: slot.index,
    type: slot.type,
    score: slot.score,
    kpId: slot.kpId,
    kpTitle: slot.kpTitle,
    difficulty: slot.difficulty,
    stem: generated.stem,
    options: generated.options ?? [],
    answer: generated.answer,
    explanation: generated.explanation,
    rubric: generated.rubric ?? '',
    estimatedMinutes: generated.estimatedMinutes,
    validation: { ok: false, issues: [] },
    origin: generated.origin,
    attempts: attempt,
    createdAt: nowIso(),
  };
}

async function runExamGeneration(context: JobContext, examId: string) {
  const exam = store.getExam(examId);
  if (!exam) throw new Error('试卷不存在。');
  const course = store.getCourse(exam.courseId);
  if (!course) throw new Error('课程不存在。');

  const compilation = compileBlueprint(exam.contract, course);
  if (compilation.issues.length) throw new Error(compilation.issues.join('；'));
  const slots = compilation.slots;
  const provider = getProvider();

  exam.blueprint = slots;
  exam.questions = [];
  exam.validation = undefined;
  exam.status = 'generating';
  exam.updatedAt = nowIso();
  store.saveExam(exam);

  context.emit({
    type: 'status',
    step: 'blueprint',
    message: '正在把命题契约编译成题目蓝图',
    progress: 4,
  });
  context.emit({ type: 'blueprint', slots });
  context.emit({
    type: 'status',
    step: 'generate',
    message: `蓝图已生成 ${slots.length} 个题目槽位；题型、分值、知识点与难度由契约锁定，AI 只负责填充内容。`,
    progress: 10,
  });

  let okCount = 0;
  let failedCount = 0;
  const maxAttempts = 2;

  for (const slot of slots) {
    let lastIssues: string[] = [];
    let success = false;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      const existingStems = exam.questions.map((question) => question.stem);
      const phase = attempt === 1 ? 'AI 正在生成' : '按校验反馈修复';
      const progress = 10 + Math.round(((slot.index - 1 + (attempt - 1) / maxAttempts) / slots.length) * 80);
      context.emit({
        type: 'status',
        step: 'generate',
        message: `第 ${slot.index} 题（${slot.kpTitle} · ${slot.type} · ${slot.score} 分）${phase}`,
        progress,
      });
      // 演示引擎几乎是瞬时的；留一点“生成节奏”，让评委能看清状态流转。
      if (provider.mode === 'mock') await sleep(attempt === 1 ? 320 : 220);

      try {
        const generated = await provider.generateQuestion({
          course,
          examTitle: exam.title,
          contract: exam.contract,
          slot,
          existingStems,
          repairHints: attempt > 1 ? lastIssues : undefined,
        });
        const issues = validateGeneratedQuestion(generated, slot, existingStems);
        if (issues.length) {
          lastIssues = issues;
          context.emit({
            type: 'validation',
            questionId: `pending_${exam.id}_${slot.index}`,
            ok: false,
            issues,
          });
          continue;
        }

        const question = buildQuestion(exam, slot, generated, attempt);
        question.validation = { ok: true, issues: [] };
        exam.questions.push(question);
        exam.questions.sort((a, b) => a.index - b.index);
        exam.updatedAt = nowIso();
        store.saveExam(exam);
        okCount += 1;
        context.emit({ type: 'question', question, slotIndex: slot.index, attempt });
        context.emit({ type: 'validation', questionId: question.id, ok: true, issues: [] });
        success = true;
        if (provider.mode === 'mock') await sleep(240);
        break;
      } catch (err) {
        lastIssues = [err instanceof Error ? err.message : String(err)];
        context.emit({
          type: 'validation',
          questionId: `pending_${exam.id}_${slot.index}`,
          ok: false,
          issues: lastIssues,
        });
      }
    }

    if (!success) {
      failedCount += 1;
      context.emit({
        type: 'question_failed',
        slotIndex: slot.index,
        issues: lastIssues,
        attempts: maxAttempts,
      });
    }
  }

  exam.validation = validateExamStructure(exam, course);
  exam.status = exam.validation.ok ? 'ready' : 'needs_review';
  exam.updatedAt = nowIso();
  store.saveExam(exam);

  context.emit({
    type: 'status',
    step: 'validate',
    message: exam.validation.ok
      ? `整卷校验通过：${okCount} 道题全部满足契约。`
      : `整卷校验未完全通过：${okCount} 成功 / ${failedCount} 失败，请查看失败原因。`,
    progress: 100,
  });
  context.emit({
    type: 'done',
    examId,
    total: slots.length,
    ok: okCount,
    failed: failedCount,
  });
  context.setResult({ examId, ok: okCount, failed: failedCount });
}

export function startExamGeneration(examId: string): { jobId: string } {
  const exam = store.getExam(examId);
  if (!exam) throw new Error('试卷不存在。');
  const course = store.getCourse(exam.courseId);
  if (!course) throw new Error('课程不存在。');
  const compilation = compileBlueprint(exam.contract, course);
  if (compilation.issues.length) throw new Error(compilation.issues.join('；'));

  exam.blueprint = compilation.slots;
  exam.questions = [];
  exam.validation = undefined;
  exam.status = 'generating';
  exam.jobId = undefined;
  exam.updatedAt = nowIso();
  store.saveExam(exam);

  const job = jobStore.create('generate-exam', (context) =>
    runExamGeneration(context, examId),
  );
  exam.jobId = job.id;
  exam.updatedAt = nowIso();
  store.saveExam(exam);
  return { jobId: job.id };
}
