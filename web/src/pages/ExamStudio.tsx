/**
 * 用途：试卷生成现场。左侧是深色的 AI 任务时间线与契约蓝图，
 * 右侧是按蓝图槽位逐题出现的题目卡；生成完成后自动做整卷校验。
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Check,
  CircleAlert,
  Clock,
  FileText,
  Loader2,
  Lock,
  Printer,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import type { BlueprintSlot, Exam, JobEvent, Question } from '../../../shared/types';
import { api, ApiError, openJobStream } from '../api';
import { Alert } from '../components/Alert';
import { ErrorState, PageLoading } from '../components/Loading';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { QuestionBody } from '../components/QuestionBody';
import {
  classNames,
  contractTypeText,
  difficultyLabel,
  formatTime,
  typeLabel,
} from '../utils';

function originLabel(origin: Question['origin']): string {
  if (origin === 'ai') return 'AI 生成';
  if (origin === 'mock') return '演示题库';
  return '人工修订';
}

function TimelineRow({ event }: { event: JobEvent }) {
  const time = formatTime(event.at);
  if (event.type === 'status') {
    return (
      <div className="timeline-row">
        <span className="timeline-dot" />
        <div className="timeline-body">
          <p>{event.message}</p>
        </div>
        <time>{time}</time>
      </div>
    );
  }
  if (event.type === 'done') {
    return (
      <div className="timeline-row is-success">
        <span className="timeline-dot">
          <Check size={11} />
        </span>
        <div className="timeline-body">
          <p>
            生成完成：{event.ok} / {event.total} 通过
            {event.failed ? `，${event.failed} 道需要复核` : ''}
          </p>
        </div>
        <time>{time}</time>
      </div>
    );
  }
  if (event.type === 'validation') {
    return (
      <div className="timeline-row is-error">
        <span className="timeline-dot">
          <CircleAlert size={11} />
        </span>
        <div className="timeline-body">
          <p>单题校验未通过</p>
          <ul>
            {event.issues.map((issue, index) => (
              <li key={`${issue}-${index}`}>{issue}</li>
            ))}
          </ul>
        </div>
        <time>{time}</time>
      </div>
    );
  }
  if (event.type === 'question_failed') {
    return (
      <div className="timeline-row is-error">
        <span className="timeline-dot">
          <CircleAlert size={11} />
        </span>
        <div className="timeline-body">
          <p>
            第 {event.slotIndex} 题生成失败（{event.attempts} 次尝试）
          </p>
          <ul>
            {event.issues.map((issue, index) => (
              <li key={`${issue}-${index}`}>{issue}</li>
            ))}
          </ul>
        </div>
        <time>{time}</time>
      </div>
    );
  }
  if (event.type === 'error') {
    return (
      <div className="timeline-row is-error">
        <span className="timeline-dot">
          <CircleAlert size={11} />
        </span>
        <div className="timeline-body">
          <p>{event.message}</p>
        </div>
        <time>{time}</time>
      </div>
    );
  }
  return null;
}

function PendingCard({
  slot,
  failedIssues,
  generating,
  examStatus,
}: {
  slot: BlueprintSlot;
  failedIssues?: string[];
  generating: boolean;
  examStatus: Exam['status'];
}) {
  return (
    <article className="question-card card is-pending">
      <header className="question-card-head">
        <div className="question-head-left">
          <span className="question-index">第 {String(slot.index).padStart(2, '0')} 题</span>
          <span className="tag">{typeLabel(slot.type)}</span>
          <span className="tag">{difficultyLabel(slot.difficulty)}</span>
          <span className="tag tag-kp">{slot.kpTitle}</span>
        </div>
        <div className="question-head-right">
          <span className="question-score">{slot.score} 分</span>
          <span className="validation-badge is-idle">待生成</span>
        </div>
      </header>
      <div className="pending-body">
        {failedIssues?.length ? (
          <>
            <div className="pending-title is-error">
              <CircleAlert size={18} />
              这道题没有通过生成校验
            </div>
            <ul className="issue-list">
              {failedIssues.map((issue, index) => (
                <li key={`${issue}-${index}`}>{issue}</li>
              ))}
            </ul>
            <p className="pending-note">可以点击右上角「重新生成」重试整卷；结构约束不会丢失。</p>
          </>
        ) : generating ? (
          <>
            <div className="pending-title">
              <Loader2 size={18} className="spin" />
              AI 正在按契约生成这道题
            </div>
            <div className="pending-lock">
              <Lock size={13} />
              {typeLabel(slot.type)} · {slot.score} 分 · {slot.kpTitle} · {difficultyLabel(slot.difficulty)}
            </div>
            <p className="pending-note">结构已锁定；AI 只填写题干、选项、答案与解析。</p>
          </>
        ) : (
          <>
            <div className="pending-title">
              <FileText size={18} />
              {examStatus === 'needs_review' ? '这道题未生成或未通过校验' : '等待生成'}
            </div>
            <p className="pending-note">可以点击右上角「重新生成」重新调用 AI。</p>
          </>
        )}
      </div>
    </article>
  );
}

function QuestionCard({ question }: { question: Question }) {
  return (
    <article className="question-card card">
      <header className="question-card-head">
        <div className="question-head-left">
          <span className="question-index">第 {String(question.index).padStart(2, '0')} 题</span>
          <span className="tag">{typeLabel(question.type)}</span>
          <span className="tag">{difficultyLabel(question.difficulty)}</span>
          <span className="tag tag-kp">{question.kpTitle}</span>
          {question.attempts && question.attempts > 1 && (
            <span className="tag tag-demo">经 {question.attempts - 1} 次修复</span>
          )}
        </div>
        <div className="question-head-right">
          <span className="origin-label">{originLabel(question.origin)}</span>
          <span className="question-score">{question.score} 分</span>
          <span
            className={classNames(
              'validation-badge',
              question.validation.ok ? 'is-ok' : 'is-bad',
            )}
          >
            {question.validation.ok ? (
              <>
                <Check size={12} />
                校验通过
              </>
            ) : (
              <>
                <CircleAlert size={12} />
                校验未通过
              </>
            )}
          </span>
        </div>
      </header>
      <QuestionBody question={question} mode="studio" showAnswer />
      {question.estimatedMinutes && (
        <footer className="question-card-foot">
          <Clock size={13} />
          预计用时 {question.estimatedMinutes} 分钟
        </footer>
      )}
    </article>
  );
}

export default function ExamStudio() {
  const { examId = '' } = useParams();
  const [exam, setExam] = useState<Exam | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [jobId, setJobId] = useState<string | null>(null);
  const [events, setEvents] = useState<JobEvent[]>([]);
  const [failedSlots, setFailedSlots] = useState<Record<number, string[]>>({});
  const [generating, setGenerating] = useState(false);
  const [streamError, setStreamError] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const timelineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    setExam(null);
    setJobId(null);
    setEvents([]);
    setFailedSlots({});
    api
      .getExam(examId)
      .then((result) => {
        if (cancelled) return;
        setExam(result.exam);
        setJobId(result.exam.jobId ?? null);
        setGenerating(result.exam.status === 'generating');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof ApiError ? err.message : '无法读取试卷。');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [examId]);

  useEffect(() => {
    if (!jobId) return;
    setEvents([]);
    setFailedSlots({});
    setStreamError(false);
    const source = openJobStream(jobId, {
      onEvent: (event) => {
        setStreamError(false);
        setEvents((previous) => [...previous, event]);
        if (event.type === 'question') {
          setExam((previous) => {
            if (!previous) return previous;
            const exists = previous.questions.some((item) => item.index === event.question.index);
            const questions = exists
              ? previous.questions.map((item) =>
                  item.index === event.question.index ? event.question : item,
                )
              : [...previous.questions, event.question].sort((a, b) => a.index - b.index);
            return { ...previous, questions };
          });
          setFailedSlots((previous) => {
            if (!(event.slotIndex in previous)) return previous;
            const next = { ...previous };
            delete next[event.slotIndex];
            return next;
          });
        } else if (event.type === 'question_failed') {
          setFailedSlots((previous) => ({
            ...previous,
            [event.slotIndex]: event.issues,
          }));
        } else if (event.type === 'done') {
          setGenerating(false);
          api.getExam(examId).then((result) => {
            setExam(result.exam);
          }).catch(() => {
            /* 保留现有内容，等待用户重试 */
          });
        } else if (event.type === 'error') {
          setGenerating(false);
        }
      },
      onError: () => setStreamError(true),
    });
    return () => source.close();
  }, [jobId, examId]);

  useEffect(() => {
    if (timelineRef.current) {
      timelineRef.current.scrollTop = timelineRef.current.scrollHeight;
    }
  }, [events.length]);

  const timeline = useMemo(
    () =>
      events.filter(
        (event) =>
          event.type === 'status' ||
          event.type === 'done' ||
          event.type === 'error' ||
          event.type === 'question_failed' ||
          (event.type === 'validation' && !event.ok),
      ),
    [events],
  );

  const progress = useMemo(() => {
    if (timeline.some((event) => event.type === 'done')) return 100;
    const statuses = timeline.filter((event) => event.type === 'status');
    const last = statuses[statuses.length - 1];
    if (last && last.type === 'status') return Math.max(0, Math.min(100, last.progress ?? 0));
    return generating ? 4 : 0;
  }, [timeline, generating]);

  const handlePublish = async () => {
    setActionError('');
    setActionMessage('');
    setPublishing(true);
    try {
      const updated = await api.publishExam(examId);
      setExam(updated);
      setActionMessage('试卷已发布，可以进入学生端作答，或查看班级学情。');
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : '发布失败，请稍后重试。');
    } finally {
      setPublishing(false);
    }
  };

  const handleRegenerate = async () => {
    if (!window.confirm('重新生成会清空当前题目并再次调用 AI，确定继续吗？')) return;
    setActionError('');
    setActionMessage('');
    setRegenerating(true);
    try {
      const result = await api.regenerateExam(examId);
      setExam(result.exam);
      setJobId(result.jobId);
      setGenerating(true);
      setEvents([]);
      setFailedSlots({});
      setActionMessage('已重新开始生成。');
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : '重新生成失败，请稍后重试。');
    } finally {
      setRegenerating(false);
    }
  };

  if (loading) return <PageLoading text="正在读取试卷…" />;
  if (error || !exam) return <ErrorState message={error || '试卷不存在。'} />;

  const questionByIndex = new Map(exam.questions.map((question) => [question.index, question]));
  const difficultyCount = exam.blueprint.reduce<Record<string, number>>((acc, slot) => {
    acc[slot.difficulty] = (acc[slot.difficulty] ?? 0) + 1;
    return acc;
  }, {});
  const generatedCount = exam.questions.length;
  const totalCount = exam.blueprint.length;

  return (
    <div className="exam-page">
      <PageHeader
        backTo={`/studio/${exam.courseId}`}
        backLabel="返回命题工坊"
        eyebrow="EXAM STUDIO"
        title={exam.title}
        subtitle={
          <span className="exam-subtitle">
            <StatusBadge status={exam.status} />
            <span>{contractTypeText(exam.contract)}</span>
            <span>
              {exam.contract.totalScore} 分 · {exam.contract.durationMinutes} 分钟
            </span>
          </span>
        }
        actions={
          <>
            {exam.status === 'published' && (
              <Link to={`/practice/${exam.id}`} className="btn btn-primary">
                <Send size={16} />
                进入学生端
              </Link>
            )}
            {exam.status === 'ready' && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={handlePublish}
                disabled={publishing}
              >
                {publishing ? <Loader2 size={16} className="spin" /> : <ShieldCheck size={16} />}
                {publishing ? '正在发布…' : '发布试卷'}
              </button>
            )}
            {exam.status !== 'published' && (
              <button
                type="button"
                className={classNames(
                  'btn',
                  exam.status === 'needs_review' ? 'btn-primary' : 'btn-ghost',
                )}
                onClick={handleRegenerate}
                disabled={generating || regenerating}
              >
                {generating || regenerating ? (
                  <Loader2 size={16} className="spin" />
                ) : (
                  <RefreshCw size={16} />
                )}
                {generating ? '生成中…' : '重新生成'}
              </button>
            )}
            <Link to={`/report/${exam.id}`} className="btn btn-ghost">
              <Users size={16} />
              班级学情
            </Link>
            <button type="button" className="btn btn-ghost" onClick={() => window.print()}>
              <Printer size={16} />
              打印
            </button>
          </>
        }
      />

      {actionError && <Alert tone="error" title={actionError} />}
      {actionMessage && <Alert tone="success" title={actionMessage} />}

      <div className="exam-contract-strip">
        <span className="strip-label">契约约束</span>
        <span className="tag">总分 {exam.contract.totalScore}</span>
        <span className="tag">时长 {exam.contract.durationMinutes} 分钟</span>
        <span className="tag">共 {totalCount} 题</span>
        <span className="tag">
          基础 {difficultyCount.easy ?? 0} · 中等 {difficultyCount.medium ?? 0} · 拔高{' '}
          {difficultyCount.hard ?? 0}
        </span>
        <span className="tag">覆盖 {exam.contract.coverage.length} 个知识点</span>
      </div>

      <div className="exam-layout">
        <aside className="ai-panel">
          <div className="ai-panel-head">
            <div>
              <span className="eyebrow">AI GENERATION LOG</span>
              <h2>生成现场</h2>
            </div>
            <span
              className={classNames(
                'live-pill',
                generating && 'is-live',
                !generating && timeline.length > 0 && 'is-done',
              )}
            >
              <i />
              {generating ? '运行中' : jobId ? '任务记录' : '示例'}
            </span>
          </div>

          {jobId || generating ? (
            <div className="ai-progress">
              <div className="progress-meta">
                <span>{generating ? '正在按契约生成…' : '生成任务进度'}</span>
                <strong>{progress}%</strong>
              </div>
              <div className="progress-track">
                <span style={{ width: `${progress}%` }} />
              </div>
            </div>
          ) : (
            <div className="ai-example-note">
              <Sparkles size={14} />
              这份示例试卷来自内置种子数据；新建一份试卷即可看到完整的 AI 运行记录。
            </div>
          )}

          <div className="blueprint-section">
            <div className="blueprint-head">
              <span>命题蓝图</span>
              <small>{totalCount} 个槽位 · 结构锁定</small>
            </div>
            <div className="blueprint-grid">
              {exam.blueprint.map((slot) => (
                <div className="blueprint-slot" key={slot.index}>
                  <span>{String(slot.index).padStart(2, '0')}</span>
                  <strong>{typeLabel(slot.type)}</strong>
                  <small>{slot.kpTitle}</small>
                  <em>
                    {slot.score} 分 · {difficultyLabel(slot.difficulty)}
                  </em>
                </div>
              ))}
            </div>
          </div>

          {(jobId || timeline.length > 0) && (
            <>
              <div className="timeline-head">
                <span>运行记录</span>
                {streamError && <small className="stream-error">连接中断，正在重连…</small>}
              </div>
              <div className="timeline" ref={timelineRef}>
                {timeline.length ? (
                  timeline.map((event, index) => (
                    <TimelineRow key={`${event.seq}-${index}`} event={event} />
                  ))
                ) : (
                  <div className="timeline-empty">正在读取任务记录…</div>
                )}
              </div>
            </>
          )}
        </aside>

        <div className="exam-main">
          {exam.validation?.ok && (
            <Alert tone="success" title="整卷校验通过">
              {exam.validation.stats?.questionCount ?? exam.questions.length} 道题 ·{' '}
              {exam.validation.stats?.totalScore ?? exam.contract.totalScore} 分 · 知识点覆盖完整。
              {generating ? ' 生成仍在进行中。' : ' 可以发布或继续查看题目。'}
            </Alert>
          )}
          {exam.validation && !exam.validation.ok && (
            <Alert
              tone="error"
              title="整卷校验未通过"
              issues={exam.validation.issues}
            />
          )}
          {!exam.validation && (
            <Alert tone="note" title={generating ? '生成完成后自动校验整卷' : '尚未进行整卷校验'}>
              {generating
                ? '每道题先通过单题校验；全部完成后统一检查总分、知识点覆盖与难度分布。'
                : '可以点击「重新生成」重新执行生成与校验。'}
            </Alert>
          )}

          <div className="question-list-head">
            <div>
              <span className="eyebrow">QUESTIONS</span>
              <h2>题目与校验</h2>
            </div>
            <span>
              已生成 {generatedCount} / {totalCount} 题
            </span>
          </div>

          <div className="question-list">
            {[...exam.blueprint]
              .sort((a, b) => a.index - b.index)
              .map((slot) => {
                const question = questionByIndex.get(slot.index);
                if (question) {
                  return <QuestionCard key={slot.index} question={question} />;
                }
                return (
                  <PendingCard
                    key={slot.index}
                    slot={slot}
                    failedIssues={failedSlots[slot.index]}
                    generating={generating}
                    examStatus={exam.status}
                  />
                );
              })}
            {!exam.blueprint.length && (
              <div className="empty-card card">
                <Sparkles size={24} />
                <h3>还没有生成蓝图</h3>
                <p>点击「重新生成」让服务端编译契约并开始生成。</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
