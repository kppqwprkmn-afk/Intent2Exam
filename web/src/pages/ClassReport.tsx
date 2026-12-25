/**
 * 用途：班级学情报告。它把班级作答聚合成知识点热力图、薄弱点与 AI 解读，
 * 并提供“一键生成补偿卷”的产品闭环。
 */
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  CircleAlert,
  Loader2,
  Printer,
  RefreshCw,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { Attempt, Exam, ExamReport } from '../../../shared/types';
import { api, ApiError } from '../api';
import { Alert } from '../components/Alert';
import { ErrorState, PageLoading } from '../components/Loading';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import {
  classNames,
  degreeClass,
  formatDateTime,
  heatClass,
  masteryForAttemptAndKp,
} from '../utils';

export default function ClassReport() {
  const { examId = '' } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState<ExamReport | null>(null);
  const [exam, setExam] = useState<Exam | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [generatingDemo, setGeneratingDemo] = useState(false);
  const [remedialLoading, setRemedialLoading] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  const loadReport = async () => {
    const result = await api.getReport(examId);
    setReport(result.report);
    setExam(result.exam);
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    api
      .getReport(examId)
      .then((result) => {
        if (cancelled) return;
        setReport(result.report);
        setExam(result.exam);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof ApiError ? err.message : '无法读取学情报告。');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [examId]);

  const attempts = useMemo(
    () =>
      report
        ? [...report.attempts].sort((a, b) => a.submittedAt.localeCompare(b.submittedAt))
        : [],
    [report],
  );
  const weakRows = useMemo(() => {
    if (!report) return [];
    return [...report.mastery]
      .filter((row) => report.weakKpIds.includes(row.kpId))
      .sort((a, b) => a.mastery - b.mastery);
  }, [report]);
  const demoCount = attempts.filter((attempt) => !attempt.live).length;
  const liveCount = attempts.length - demoCount;
  const topScore = attempts.reduce(
    (best, attempt) => (attempt.totalScore > best.totalScore ? attempt : best),
    attempts[0] ?? { totalScore: 0, maxScore: 0 } as Attempt,
  );

  const handleDemoClass = async () => {
    setActionError('');
    setActionMessage('');
    setGeneratingDemo(true);
    try {
      const result = await api.createDemoAttempts(examId);
      await loadReport();
      setActionMessage(
        result.created
          ? `已生成 ${result.created} 份演示班级作答，学情报告已更新。`
          : '演示班级已存在，报告保持当前数据。',
      );
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : '生成演示班级失败。');
    } finally {
      setGeneratingDemo(false);
    }
  };

  const handleRemedial = async () => {
    setActionError('');
    setActionMessage('');
    setRemedialLoading(true);
    try {
      const result = await api.createRemedial(examId);
      navigate(`/exam/${result.exam.id}`);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : '生成补偿卷失败。');
    } finally {
      setRemedialLoading(false);
    }
  };

  if (loading) return <PageLoading text="正在计算班级学情…" />;
  if (error || !report || !exam) {
    return <ErrorState message={error || '学情报告不存在。'} />;
  }

  const hasAttempts = attempts.length > 0;

  return (
    <div className="report-page">
      <PageHeader
        backTo={`/exam/${exam.id}`}
        backLabel="返回试卷"
        eyebrow="CLASS REPORT"
        title={exam.title}
        subtitle={
          <span className="exam-subtitle">
            <StatusBadge status={exam.status} />
            <span>{attempts.length} 份作答</span>
            <span>班级平均 {report.classAverage.toFixed(1)} 分</span>
            <span>薄弱知识点 {report.weakKpIds.length} 个</span>
          </span>
        }
        actions={
          <>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleRemedial}
              disabled={!hasAttempts || remedialLoading}
              title={hasAttempts ? '根据薄弱知识点生成补偿练习' : '先让学生完成一次作答'}
            >
              {remedialLoading ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />}
              {remedialLoading ? '正在生成补偿卷…' : 'AI 生成补偿卷'}
            </button>
            {!demoCount && hasAttempts && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={handleDemoClass}
                disabled={generatingDemo}
              >
                {generatingDemo ? <Loader2 size={16} className="spin" /> : <Users size={16} />}
                {generatingDemo ? '正在生成演示班级…' : '补充演示班级'}
              </button>
            )}
            <Link to={`/exam/${exam.id}`} className="btn btn-ghost">
              查看试卷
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

      <section className="stats-row report-stats">
        <div className="stat-card">
          <Users size={18} />
          <strong>{attempts.length}</strong>
          <span>作答人数</span>
        </div>
        <div className="stat-card">
          <TrendingUp size={18} />
          <strong>{report.classAverage.toFixed(1)}</strong>
          <span>班级平均分</span>
        </div>
        <div className="stat-card">
          <Target size={18} />
          <strong>{report.weakKpIds.length}</strong>
          <span>薄弱知识点</span>
        </div>
        <div className="stat-card">
          <Sparkles size={18} />
          <strong>
            {topScore.totalScore}
            <small> / {topScore.maxScore}</small>
          </strong>
          <span>当前最高分</span>
        </div>
      </section>

      <section className="ai-insight card">
        <div className="ai-insight-head">
          <div className="ai-insight-icon">
            <Sparkles size={19} />
          </div>
          <div>
            <span className="eyebrow">AI LEARNING INSIGHT</span>
            <h2>学情解读</h2>
          </div>
          <span className="tag tag-demo">AI 生成</span>
        </div>
        <p>{report.aiInsight}</p>
        {!hasAttempts && (
          <div className="ai-insight-actions">
            <button type="button" className="btn btn-primary" onClick={handleDemoClass} disabled={generatingDemo}>
              {generatingDemo ? <Loader2 size={16} className="spin" /> : <Users size={16} />}
              {generatingDemo ? '正在生成…' : '生成演示班级'}
            </button>
            {exam.status === 'published' && (
              <Link to={`/practice/${exam.id}`} className="btn btn-ghost">
                去学生端作答
              </Link>
            )}
          </div>
        )}
      </section>

      {!!weakRows.length && (
        <section className="weak-grid">
          {weakRows.slice(0, 3).map((row) => (
            <article className="weak-card card" key={row.kpId}>
              <div className="weak-card-head">
                <span className="tag tag-bad">薄弱点</span>
                <span className="weak-mastery">{row.mastery}%</span>
              </div>
              <h3>{row.kpTitle}</h3>
              <p>
                {row.questionCount} 道题 · 已得 {row.earned} / {row.possible} 分
              </p>
              <div className="mastery-track">
                <span
                  className={degreeClass(row.mastery)}
                  style={{ width: `${Math.max(0, Math.min(100, row.mastery))}%` }}
                />
              </div>
            </article>
          ))}
        </section>
      )}

      <section className="heatmap-card card">
        <div className="panel-head">
          <div>
            <span className="eyebrow">MASTERY HEATMAP</span>
            <h2>班级掌握热力图</h2>
          </div>
          <span className="section-note">颜色越深，掌握度越高；空白表示本次未考查</span>
        </div>
        {hasAttempts ? (
          <div className="heatmap-wrap">
            <table className="heatmap">
              <thead>
                <tr>
                  <th>知识点</th>
                  {attempts.map((attempt) => (
                    <th key={attempt.id}>
                      <span>{attempt.studentName}</span>
                      <small>{attempt.live ? '学生提交' : '演示班级'}</small>
                    </th>
                  ))}
                  <th>班级</th>
                </tr>
              </thead>
              <tbody>
                {report.mastery.map((row) => (
                  <tr key={row.kpId}>
                    <th className="heatmap-kp">
                      <strong>{row.kpTitle}</strong>
                      <small>{row.questionCount} 题</small>
                    </th>
                    {attempts.map((attempt) => {
                      const mastery = masteryForAttemptAndKp(exam, attempt, row.kpId);
                      return (
                        <td key={`${attempt.id}-${row.kpId}`}>
                          <span className={heatClass(mastery)}>
                            {mastery === null ? '—' : `${mastery}%`}
                          </span>
                        </td>
                      );
                    })}
                    <td>
                      <span className={classNames(heatClass(row.mastery), 'is-aggregate')}>
                        {row.mastery}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-card compact">
            <CircleAlert size={24} />
            <h3>还没有可聚合的作答</h3>
            <p>可以先生成一份演示班级，或让学生完成一次作答。</p>
            <button type="button" className="btn btn-primary" onClick={handleDemoClass} disabled={generatingDemo}>
              {generatingDemo ? <Loader2 size={16} className="spin" /> : <Users size={16} />}
              {generatingDemo ? '正在生成…' : '生成演示班级'}
            </button>
          </div>
        )}
      </section>

      <section className="attempts-card card">
        <div className="panel-head">
          <div>
            <span className="eyebrow">ATTEMPTS</span>
            <h2>作答明细</h2>
          </div>
          <span className="section-note">
            演示班级 {demoCount} 份 · 学生提交 {liveCount} 份
          </span>
        </div>
        {hasAttempts ? (
          <div className="attempt-list">
            {attempts.map((attempt) => (
              <Link
                to={`/attempt/${attempt.id}`}
                className="attempt-row"
                key={attempt.id}
              >
                <div className="attempt-row-who">
                  <strong>{attempt.studentName}</strong>
                  <span>
                    {attempt.live ? '学生提交' : '演示班级'} · {formatDateTime(attempt.submittedAt)}
                  </span>
                </div>
                <div className="attempt-row-score">
                  <strong>{attempt.totalScore}</strong>
                  <small>/ {attempt.maxScore}</small>
                </div>
                <div className="attempt-row-bar">
                  <span
                    className={degreeClass(
                      attempt.maxScore ? (attempt.totalScore / attempt.maxScore) * 100 : 0,
                    )}
                    style={{
                      width: `${attempt.maxScore ? Math.min(100, Math.round((attempt.totalScore / attempt.maxScore) * 100)) : 0}%`,
                    }}
                  />
                </div>
                <ArrowRight size={17} />
              </Link>
            ))}
          </div>
        ) : (
          <p className="empty-text">暂无作答。提交后，每个学生的报告都可以从这里进入。</p>
        )}
      </section>
    </div>
  );
}
