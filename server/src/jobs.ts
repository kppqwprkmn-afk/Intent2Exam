/**
 * 用途：后台任务与 SSE 事件总线。AI 生成试卷不是一个 30 秒的同步请求，
 * 而是一个可以被刷新、重连、回放的任务；每个状态都落盘，评委能看到“AI 在做什么”。
 */
import fs from 'node:fs';
import path from 'node:path';
import type { Job, JobEvent, JobEventInput, JobType } from '../../shared/types';
import { config } from './config';
import { nowIso, uid } from './utils';

export interface JobContext {
  id: string;
  emit: (event: JobEventInput) => void;
  setResult: (result: unknown) => void;
}

type JobRunner = (context: JobContext) => Promise<void>;

interface JobFile {
  jobs: Job[];
}

class JobStore {
  private readonly jobs = new Map<string, Job>();
  private readonly listeners = new Map<string, Set<(event: JobEvent) => void>>();
  private readonly file = path.join(config.dataDir, 'jobs.json');

  constructor() {
    fs.mkdirSync(config.dataDir, { recursive: true });
    this.load();
  }

  private load() {
    try {
      if (!fs.existsSync(this.file)) return;
      const parsed = JSON.parse(fs.readFileSync(this.file, 'utf8')) as Partial<JobFile>;
      for (const job of parsed.jobs ?? []) {
        if (job.status === 'running') {
          job.status = 'failed';
          job.error = '服务重启，任务已中断';
          job.updatedAt = nowIso();
          job.events.push({
            seq: job.events.length + 1,
            at: job.updatedAt,
            type: 'error',
            message: job.error,
          });
        }
        this.jobs.set(job.id, job);
      }
    } catch (err) {
      console.warn('[jobs] 读取 data/jobs.json 失败，任务历史将重新开始：', err);
    }
  }

  private persist() {
    fs.mkdirSync(config.dataDir, { recursive: true });
    const tmp = `${this.file}.${process.pid}.tmp`;
    const payload: JobFile = { jobs: [...this.jobs.values()] };
    fs.writeFileSync(tmp, JSON.stringify(payload, null, 2), 'utf8');
    fs.renameSync(tmp, this.file);
  }

  private append(job: Job, input: JobEventInput): JobEvent {
    const event = {
      ...input,
      seq: job.events.length + 1,
      at: nowIso(),
    } as JobEvent;
    job.events.push(event);
    job.updatedAt = event.at;
    this.persist();
    for (const listener of this.listeners.get(job.id) ?? []) {
      try {
        listener(event);
      } catch {
        /* 客户端断开时忽略 */
      }
    }
    return event;
  }

  create(type: JobType, runner: JobRunner): Job {
    const job: Job = {
      id: uid('job'),
      type,
      status: 'running',
      events: [],
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    this.jobs.set(job.id, job);
    this.persist();

    const context: JobContext = {
      id: job.id,
      emit: (event) => {
        this.append(job, event);
      },
      setResult: (result) => {
        job.result = result;
        job.updatedAt = nowIso();
        this.persist();
      },
    };

    // 先返回 jobId，再开始执行；这样路由可以先把 jobId 写进 exam。
    setImmediate(() => {
      void this.run(job, runner, context);
    });
    return job;
  }

  private async run(job: Job, runner: JobRunner, context: JobContext) {
    try {
      await runner(context);
      job.status = 'completed';
      job.updatedAt = nowIso();
      this.persist();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      job.error = message;
      job.status = 'failed';
      job.updatedAt = nowIso();
      this.append(job, { type: 'error', message });
      this.persist();
      console.error(`[jobs] ${job.type} ${job.id} failed:`, err);
    }
  }

  get(id: string): Job | undefined {
    return this.jobs.get(id);
  }

  subscribe(id: string, listener: (event: JobEvent) => void): () => void {
    let set = this.listeners.get(id);
    if (!set) {
      set = new Set();
      this.listeners.set(id, set);
    }
    set.add(listener);
    return () => {
      set?.delete(listener);
      if (set && set.size === 0) this.listeners.delete(id);
    };
  }
}

export const jobStore = new JobStore();
