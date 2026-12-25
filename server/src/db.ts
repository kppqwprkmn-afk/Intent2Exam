/**
 * 用途：单进程 JSON 持久化。选择 JSON 而不是数据库，是为了让评委
 * 在 10 分钟内拿到可运行产物：无原生依赖、无迁移、删掉 data 目录即可重置。
 */
import fs from 'node:fs';
import path from 'node:path';
import type { Attempt, Course, DashboardData, Exam } from '../../shared/types';
import { config } from './config';
import { buildSeed } from './seed';
import { nowIso } from './utils';

interface Database {
  courses: Course[];
  exams: Exam[];
  attempts: Attempt[];
}

const EMPTY: Database = { courses: [], exams: [], attempts: [] };

class JsonStore {
  private db: Database = structuredClone(EMPTY);
  private readonly file = path.join(config.dataDir, 'db.json');

  constructor() {
    fs.mkdirSync(config.dataDir, { recursive: true });
    this.load();
  }

  private load() {
    try {
      if (fs.existsSync(this.file)) {
        const parsed = JSON.parse(fs.readFileSync(this.file, 'utf8')) as Partial<Database>;
        this.db = {
          courses: parsed.courses ?? [],
          exams: parsed.exams ?? [],
          attempts: parsed.attempts ?? [],
        };
        let changed = false;
        for (const exam of this.db.exams) {
          if (exam.status === 'generating') {
            exam.status = exam.questions?.length ? 'needs_review' : 'draft';
            exam.jobId = undefined;
            exam.updatedAt = nowIso();
            changed = true;
          }
        }
        if (changed) this.persist();
      } else {
        this.db = buildSeed();
        this.persist();
        console.log('[store] 首次启动：已写入示例课程、示例试卷和演示班级作答。');
      }
    } catch (err) {
      console.warn('[store] 读取 data/db.json 失败，重新写入示例数据：', err);
      this.db = buildSeed();
      this.persist();
    }
  }

  private persist() {
    fs.mkdirSync(config.dataDir, { recursive: true });
    const tmp = `${this.file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.db, null, 2), 'utf8');
    fs.renameSync(tmp, this.file);
  }

  listCourses(): Course[] {
    return [...this.db.courses].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  getCourse(id: string): Course | undefined {
    return this.db.courses.find((course) => course.id === id);
  }

  saveCourse(course: Course) {
    const index = this.db.courses.findIndex((item) => item.id === course.id);
    if (index >= 0) this.db.courses[index] = course;
    else this.db.courses.push(course);
    this.persist();
  }

  listExams(): Exam[] {
    return [...this.db.exams].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  getExam(id: string): Exam | undefined {
    return this.db.exams.find((exam) => exam.id === id);
  }

  saveExam(exam: Exam) {
    const index = this.db.exams.findIndex((item) => item.id === exam.id);
    if (index >= 0) this.db.exams[index] = exam;
    else this.db.exams.push(exam);
    this.persist();
  }

  deleteExam(id: string) {
    this.db.exams = this.db.exams.filter((exam) => exam.id !== id);
    this.db.attempts = this.db.attempts.filter((attempt) => attempt.examId !== id);
    this.persist();
  }

  listAttempts(examId?: string): Attempt[] {
    const list = examId
      ? this.db.attempts.filter((attempt) => attempt.examId === examId)
      : this.db.attempts;
    return [...list].sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
  }

  getAttempt(id: string): Attempt | undefined {
    return this.db.attempts.find((attempt) => attempt.id === id);
  }

  saveAttempt(attempt: Attempt) {
    const index = this.db.attempts.findIndex((item) => item.id === attempt.id);
    if (index >= 0) this.db.attempts[index] = attempt;
    else this.db.attempts.push(attempt);
    this.persist();
  }

  dashboard(): DashboardData {
    const examsWithValidation = this.db.exams.filter((exam) => exam.validation);
    const passCount = examsWithValidation.filter((exam) => exam.validation?.ok).length;
    return {
      courseCount: this.db.courses.length,
      examCount: this.db.exams.length,
      attemptCount: this.db.attempts.length,
      validationPassRate: examsWithValidation.length
        ? Math.round((passCount / examsWithValidation.length) * 100)
        : 0,
      courses: this.listCourses(),
      recentExams: this.listExams().slice(0, 6),
    };
  }
}

export const store = new JsonStore();
