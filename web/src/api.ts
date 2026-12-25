/**
 * 用途：前端唯一的数据访问层。页面不直接拼 fetch，
 * 所有 API 错误、JSON 解析、SSE 连接都在这里统一处理。
 */
import type {
  Attempt,
  Course,
  DashboardData,
  Exam,
  ExamContract,
  ExamReport,
  JobEvent,
  KnowledgePoint,
} from '../../shared/types';

export interface Health {
  ok: boolean;
  mode: 'mock' | 'openai';
  requestedMode: 'mock' | 'openai';
  model: string;
  demo: boolean;
}

export interface SampleData {
  courseId: string;
  examId: string;
  intent: string;
  contract: ExamContract;
}

export interface ExamResponse {
  exam: Exam;
  course: Course;
}

export interface ExamJobResponse {
  exam: Exam;
  jobId: string;
}

export interface ReportResponse {
  report: ExamReport;
  exam: Exam;
}

export interface AttemptResponse {
  attempt: Attempt;
  exam: Exam;
  course: Course;
}

export class ApiError extends Error {
  readonly status: number;
  readonly issues: string[];

  constructor(status: number, message: string, issues: string[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.issues = issues;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const init: RequestInit = {
    ...options,
    headers: {
      ...(options.body ? { 'content-type': 'application/json' } : {}),
      ...(options.headers ?? {}),
    },
  };
  const response = await fetch(`/api${path}`, init);
  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }
  if (!response.ok) {
    const body = payload as { error?: string; issues?: string[] } | null;
    throw new ApiError(
      response.status,
      body?.error || `请求失败（HTTP ${response.status}）`,
      body?.issues ?? [],
    );
  }
  return payload as T;
}

export const api = {
  getHealth: () => request<Health>('/health'),
  getDashboard: () => request<DashboardData>('/dashboard'),
  getSample: () => request<SampleData>('/sample'),
  getCourse: (id: string) => request<Course>(`/courses/${id}`),
  analyzeCourse: (payload: { title: string; syllabus: string }) =>
    request<{ knowledgePoints: KnowledgePoint[]; note?: string }>('/courses/analyze', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  createCourse: (payload: {
    title: string;
    syllabus: string;
    knowledgePoints?: KnowledgePoint[];
  }) =>
    request<Course>('/courses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  parseIntent: (courseId: string, text: string) =>
    request<{ contract: ExamContract; issues: string[]; note?: string }>(
      `/courses/${courseId}/intent`,
      {
        method: 'POST',
        body: JSON.stringify({ text }),
      },
    ),
  createExam: (payload: {
    courseId: string;
    title: string;
    naturalIntent: string;
    contract: ExamContract;
  }) =>
    request<ExamJobResponse>('/exams', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getExam: (id: string) => request<ExamResponse>(`/exams/${id}`),
  regenerateExam: (id: string) =>
    request<ExamJobResponse>(`/exams/${id}/regenerate`, { method: 'POST' }),
  publishExam: (id: string) =>
    request<Exam>(`/exams/${id}/publish`, { method: 'POST' }),
  createDemoAttempts: (id: string) =>
    request<{ attempts: Attempt[]; created: number }>(`/exams/${id}/demo-attempts`, {
      method: 'POST',
    }),
  createRemedial: (id: string) =>
    request<ExamJobResponse>(`/exams/${id}/remedial`, { method: 'POST' }),
  submitAttempt: (examId: string, payload: { studentName: string; answers: Record<string, string> }) =>
    request<{ attempt: Attempt; exam: Exam }>(`/exams/${examId}/attempts`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getAttempt: (id: string) => request<AttemptResponse>(`/attempts/${id}`),
  getReport: (id: string) => request<ReportResponse>(`/exams/${id}/report`),
};

/**
 * 连接后台任务。事件源由浏览器自动重连；我们在收到 done/error 后主动关闭，
 * 避免“任务已结束但页面还在转圈”。
 */
export function openJobStream(
  jobId: string,
  handlers: {
    onEvent: (event: JobEvent) => void;
    onError?: () => void;
  },
): EventSource {
  const source = new EventSource(`/api/jobs/${jobId}/events`);
  source.onmessage = (message) => {
    try {
      const event = JSON.parse(message.data) as JobEvent;
      handlers.onEvent(event);
      if (event.type === 'done' || event.type === 'error') source.close();
    } catch {
      /* 忽略异常事件，让浏览器继续重连 */
    }
  };
  source.onerror = () => {
    handlers.onError?.();
  };
  return source;
}
