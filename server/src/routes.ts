/**
 * 用途：REST + SSE 路由。把所有业务动作暴露成清晰的资源：
 * 课程 → 契约 → 试卷 → 作答 → 学情报告 → 补偿卷。
 */
import { Router, type NextFunction, type Request, type Response } from 'express';
import type { ZodType } from 'zod';
import type {
  Attempt,
  Course,
  Exam,
  ExamContract,
  JobEvent,
  KnowledgePoint,
} from '../../shared/types';
import { getProvider } from './ai/index';
import { config } from './config';
import {
  buildRemedialContract,
  compileBlueprint,
  validateContract,
} from './contract';
import { store } from './db';
import { buildDemoAttempts } from './demoAttempts';
import {
  SAMPLE_CONTRACT,
  SAMPLE_COURSE_ID,
  SAMPLE_EXAM_ID,
  SAMPLE_INTENT,
} from './fixtures';
import { buildReport, computeMasterySummary, gradeAttempt } from './grading';
import { startExamGeneration } from './generation';
import { jobStore } from './jobs';
import {
  analyzeCourseSchema,
  attemptSchema,
  createCourseSchema,
  createExamSchema,
  parseIntentSchema,
} from './schemas';
import { nowIso, uid } from './utils';

class HttpError extends Error {
  readonly status: number;
  readonly issues?: string[];
  constructor(status: number, message: string, issues?: string[]) {
    super(message);
    this.status = status;
    this.issues = issues;
  }
}

function parseWith<T>(schema: ZodType<T>, input: unknown): T {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    throw new HttpError(
      400,
      '请求参数校验失败',
      parsed.error.issues.map((issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`),
    );
  }
  return parsed.data;
}

type AsyncHandler = (req: Request, res: Response, next: NextFunction) => Promise<void> | void;

function wrap(handler: AsyncHandler) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

function normalizeKnowledgePoints(kps: KnowledgePoint[]): KnowledgePoint[] {
  const seen = new Set<string>();
  return kps.map((kp, index) => {
    let id = kp.id?.trim() || `kp_${index + 1}`;
    if (seen.has(id)) {
      let suffix = 1;
      const base = `kp_${index + 1}`;
      id = base;
      while (seen.has(id)) {
        id = `${base}_${suffix}`;
        suffix += 1;
      }
    }
    seen.add(id);
    return {
      ...kp,
      id,
      title: kp.title.trim(),
      summary: kp.summary.trim(),
      keywords: kp.keywords.map((item) => item.trim()).filter(Boolean),
    };
  });
}

function findCourse(courseId: string): Course {
  const course = store.getCourse(courseId);
  if (!course) throw new HttpError(404, '课程不存在。');
  return course;
}

function findExam(examId: string): Exam {
  const exam = store.getExam(examId);
  if (!exam) throw new HttpError(404, '试卷不存在。');
  return exam;
}

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({
    ok: true,
    mode: config.aiMode,
    requestedMode: config.requestedAiMode,
    model: config.openai.model,
    demo: config.isDemoMode,
  });
});

apiRouter.get('/dashboard', (_req, res) => {
  res.json(store.dashboard());
});

apiRouter.get('/sample', (_req, res) => {
  res.json({
    courseId: SAMPLE_COURSE_ID,
    examId: SAMPLE_EXAM_ID,
    intent: SAMPLE_INTENT,
    contract: SAMPLE_CONTRACT,
  });
});

apiRouter.get('/courses', (_req, res) => {
  res.json(store.listCourses());
});

apiRouter.get(
  '/courses/:id',
  wrap((req, res) => {
    res.json(findCourse(req.params.id));
  }),
);

apiRouter.post(
  '/courses/analyze',
  wrap(async (req, res) => {
    const body = parseWith(analyzeCourseSchema, req.body);
    try {
      const result = await getProvider().analyzeCourse({
        title: body.title ?? '',
        syllabus: body.syllabus,
      });
      res.json({
        knowledgePoints: normalizeKnowledgePoints(result.knowledgePoints),
        note: result.note,
      });
    } catch (err) {
      throw new HttpError(
        502,
        `AI 解析大纲失败：${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }),
);

apiRouter.post(
  '/courses',
  wrap(async (req, res) => {
    const body = parseWith(createCourseSchema, req.body);
    let kps: KnowledgePoint[] | undefined = body.knowledgePoints?.map((kp) => ({
      id: kp.id,
      title: kp.title,
      summary: String(kp.summary ?? ''),
      keywords: Array.isArray(kp.keywords) ? kp.keywords.map((item) => String(item)) : [],
    }));
    if (!kps?.length) {
      try {
        const result = await getProvider().analyzeCourse({
          title: body.title,
          syllabus: body.syllabus,
        });
        kps = result.knowledgePoints;
      } catch (err) {
        throw new HttpError(
          502,
          `AI 解析大纲失败：${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }
    const course: Course = {
      id: uid('course'),
      title: body.title,
      syllabus: body.syllabus,
      knowledgePoints: normalizeKnowledgePoints(kps ?? []),
      createdAt: nowIso(),
    };
    store.saveCourse(course);
    res.status(201).json(course);
  }),
);

apiRouter.post(
  '/courses/:id/intent',
  wrap(async (req, res) => {
    const course = findCourse(req.params.id);
    const body = parseWith(parseIntentSchema, req.body);
    try {
      const result = await getProvider().parseIntent({ course, text: body.text });
      const contract = result.contract;
      const issues = validateContract(contract, course);
      res.json({ contract, issues, note: result.note });
    } catch (err) {
      throw new HttpError(
        502,
        `AI 解析命题意图失败：${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }),
);

apiRouter.get('/exams', (req, res) => {
  const courseId = typeof req.query.courseId === 'string' ? req.query.courseId : undefined;
  const exams = store.listExams().filter((exam) => !courseId || exam.courseId === courseId);
  res.json(exams);
});

apiRouter.get(
  '/exams/:id',
  wrap((req, res) => {
    const exam = findExam(req.params.id);
    const course = findCourse(exam.courseId);
    res.json({ exam, course });
  }),
);

apiRouter.post(
  '/exams',
  wrap((req, res) => {
    const body = parseWith(createExamSchema, req.body);
    const course = findCourse(body.courseId);
    const contract = body.contract as ExamContract;
    const issues = validateContract(contract, course);
    if (issues.length) {
      throw new HttpError(400, '命题契约校验未通过', issues);
    }
    const compilation = compileBlueprint(contract, course);
    if (compilation.issues.length) {
      throw new HttpError(400, '命题契约无法编译为题目蓝图', compilation.issues);
    }
    const now = nowIso();
    const exam: Exam = {
      id: uid('exam'),
      courseId: course.id,
      title: body.title,
      naturalIntent: body.naturalIntent ?? '',
      contract,
      blueprint: compilation.slots,
      questions: [],
      status: 'generating',
      kind: 'exam',
      createdAt: now,
      updatedAt: now,
    };
    store.saveExam(exam);
    const { jobId } = startExamGeneration(exam.id);
    res.status(201).json({ exam: store.getExam(exam.id), jobId });
  }),
);

apiRouter.post(
  '/exams/:id/regenerate',
  wrap((req, res) => {
    const exam = findExam(req.params.id);
    if (exam.status === 'published') {
      throw new HttpError(400, '已发布的试卷不能重新生成；请新建一份试卷。');
    }
    if (store.listAttempts(exam.id).length) {
      throw new HttpError(400, '该试卷已有作答记录，不能重新生成。');
    }
    const { jobId } = startExamGeneration(exam.id);
    res.json({ exam: store.getExam(exam.id), jobId });
  }),
);

apiRouter.post(
  '/exams/:id/publish',
  wrap((req, res) => {
    const exam = findExam(req.params.id);
    if (!exam.validation?.ok) {
      throw new HttpError(
        400,
        '试卷尚未通过整卷校验，不能发布。',
        exam.validation?.issues ?? ['试卷尚未生成完成'],
      );
    }
    if (exam.questions.length !== exam.blueprint.length) {
      throw new HttpError(400, '题目数量与蓝图不一致，不能发布。');
    }
    exam.status = 'published';
    exam.publishedAt = nowIso();
    exam.updatedAt = nowIso();
    store.saveExam(exam);
    res.json(exam);
  }),
);

apiRouter.post(
  '/exams/:id/demo-attempts',
  wrap((req, res) => {
    const exam = findExam(req.params.id);
    if (!exam.validation?.ok || !exam.questions.length) {
      throw new HttpError(400, '请先生成并通过校验的试卷。');
    }
    const existing = store.listAttempts(exam.id);
    const existingDemo = existing.filter((attempt) => !attempt.live);
    if (existingDemo.length) {
      res.json({ attempts: existingDemo, created: 0 });
      return;
    }
    const attempts = buildDemoAttempts(exam, { baseTime: nowIso() });
    for (const attempt of attempts) store.saveAttempt(attempt);
    res.status(201).json({ attempts, created: attempts.length });
  }),
);

apiRouter.post(
  '/exams/:id/remedial',
  wrap((req, res) => {
    const exam = findExam(req.params.id);
    const course = findCourse(exam.courseId);
    const attempts = store.listAttempts(exam.id);
    if (!attempts.length) {
      throw new HttpError(400, '还没有作答数据，先完成一次学生作答或生成演示班级。');
    }
    const summary = computeMasterySummary(exam, course, attempts);
    const contract = buildRemedialContract(exam.contract, course, summary.weakKpIds);
    const contractIssues = validateContract(contract, course);
    if (contractIssues.length) {
      throw new HttpError(400, '无法生成补偿契约', contractIssues);
    }
    const compilation = compileBlueprint(contract, course);
    if (compilation.issues.length) {
      throw new HttpError(400, '补偿契约无法编译', compilation.issues);
    }
    const targetTitles = course.knowledgePoints
      .filter((kp) => summary.weakKpIds.includes(kp.id))
      .slice(0, 2)
      .map((kp) => kp.title);
    const now = nowIso();
    const remedial: Exam = {
      id: uid('exam'),
      courseId: course.id,
      title: `补偿练习 · ${targetTitles.join(' / ') || '薄弱知识点'}`,
      naturalIntent: `根据班级学情，针对 ${targetTitles.map((title) => `「${title}」`).join('、')} 生成补偿练习：${contract.questionTypes
        .map((spec) => `${spec.count} 道 ${spec.type}（每题 ${spec.scoreEach} 分）`)
        .join('，')}。`,
      contract,
      blueprint: compilation.slots,
      questions: [],
      status: 'generating',
      kind: 'remedial',
      parentExamId: exam.id,
      createdAt: now,
      updatedAt: now,
    };
    store.saveExam(remedial);
    const { jobId } = startExamGeneration(remedial.id);
    res.status(201).json({ exam: store.getExam(remedial.id), jobId });
  }),
);

apiRouter.post(
  '/exams/:id/attempts',
  wrap(async (req, res) => {
    const exam = findExam(req.params.id);
    if (exam.status !== 'published') {
      throw new HttpError(400, '试卷尚未发布，不能作答。');
    }
    const body = parseWith(attemptSchema, req.body);
    try {
      const attempt = await gradeAttempt(
        exam,
        body.studentName ?? '演示学生',
        body.answers ?? {},
      );
      store.saveAttempt(attempt);
      res.status(201).json({ attempt, exam });
    } catch (err) {
      throw new HttpError(
        502,
        `AI 判分失败：${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }),
);

apiRouter.get(
  '/attempts/:id',
  wrap((req, res) => {
    const attempt = store.getAttempt(req.params.id);
    if (!attempt) throw new HttpError(404, '作答记录不存在。');
    const exam = findExam(attempt.examId);
    const course = findCourse(exam.courseId);
    res.json({ attempt, exam, course });
  }),
);

apiRouter.get(
  '/exams/:id/report',
  wrap(async (req, res) => {
    const exam = findExam(req.params.id);
    const course = findCourse(exam.courseId);
    const attempts = store.listAttempts(exam.id);
    const report = await buildReport(exam, course, attempts);
    res.json({ report, exam });
  }),
);

apiRouter.get('/jobs/:id/events', (req: Request, res: Response) => {
  const job = jobStore.get(req.params.id);
  if (!job) {
    res.status(404).json({ error: '任务不存在。' });
    return;
  }

  res.status(200);
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const send = (event: JobEvent) => {
    if (!res.writableEnded) res.write(`data: ${JSON.stringify(event)}\n\n`);
  };

  for (const event of job.events) send(event);

  if (job.status !== 'running') {
    res.end();
    return;
  }

  const unsubscribe = jobStore.subscribe(job.id, (event) => {
    send(event);
    if (event.type === 'done' || event.type === 'error') {
      unsubscribe();
      res.end();
    }
  });
  req.on('close', () => {
    unsubscribe();
  });
});

apiRouter.use((_req, _res, next) => {
  next(new HttpError(404, '接口不存在。'));
});

export { HttpError };
