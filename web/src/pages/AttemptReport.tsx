/**
 * 用途：学生个人答题报告。它把“分数”拆成可解释的三层：
 * 总分 → 知识点掌握 → 每道题的对错原因与 AI 反馈。
 */
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  CircleAlert,
  Printer,
  RefreshCw,
  Target,
  Users,
} from 'lucide-react';
import type { Attempt, Course, Exam } from '../../../shared/types';
import { api, ApiError } from '../api';
import { ErrorState, PageLoading } from '../components/Loading';
import { PageHeader } from '../components/PageHeader';
import { ScoreRing } from '../components/ScoreRing';
import { QuestionBody } from '../components/QuestionBody';
import { MathText } from '../components/MathText';
import {
  classNames,
  degreeClass,
  formatDateTime,
  kpMasteryForAttempt,
  typeLabel,
} from '../utils';

export default function AttemptReport() {
  const { attemptId = '' } = useParams();
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [exam, setExam] = useState<Exam | null>(null);
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .getAttempt(attemptId)
      .then((result) => {
        if (cancelled) return;
        setAttempt(result.attempt);
        setExam(result.exam);
        setCourse(result.course);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof ApiError ? err.message : '无法读作答记录。');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [attemptId]);

  const summary = useMemo(() => {
    if (!attempt) return null;
    const full = attempt.results.filter((result) => result.correct).length;
    const partial = attempt.results.filter(
      (result) => !result.correct && result.score > 0,
    ).length;
    const zero = attempt.results.filter((result) => result.score <= 0).length;
    return { full, partial, zero };
  }, [attempt]);

  if (loading) return <PageLoading text="正在读取答题报告…" />;
  if (error || !attempt || !exam) {
    return <ErrorState message={error || '答题记录不存在。'} />;
  }

  const resultsById = new Map(attempt.results.map((result) => [result.questionId, result]));
  const mastery = kpMasteryForAttempt(exam, attempt);
  const best = [...mastery].sort((a, b) => b.mastery - a.mastery)[0];
  const weakest = [...mastery].sort((a, b) => a.mastery - b.mastery)[0];
  const percent = attempt.maxScore > 0 ? Math.round((attempt.totalScore / attempt.maxScore) * 100) : 0;

  return (
    <div className="attempt-page">
      <PageHeader
        backTo={`/report/${exam.id}`}
        backLabel="返回班级学情"
        eyebrow="ATTEMPT REPORT"
        title={exam.title}
        subtitle={`${course?.title ?? ''} · ${attempt.studentName} · ${formatDateTime(attempt.submittedAt)}${attempt.live ? '' : ' · 演示作答'}`}
        actions={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => window.print()}>
              <Printer size={16} />
              打印 / PDF
            </button>
            <Link to={`/report/${exam.id}`} className="btn btn-ghost">
              <Users size={16} />
              班级学情
            </Link>
            {exam.status === 'published' && (
              <Link to={`/practice/${exam.id}`} className="btn btn-primary">
                <RefreshCw size={16} />
                再练一次
              </Link>
            )}
          </>
        }
      />

      <section className="attempt-hero card">
        <ScoreRing score={attempt.totalScore} max={attempt.maxScore} />
        <div className="attempt-hero-copy">
          <span className="eyebrow">SCORE & DIAGNOSIS</span>
          <h2>
            {percent >= 85 ? '掌握得不错，但还可以更稳。' : percent >= 60 ? '有基础，缺口也很清楚。' : '先把最容易丢的分捡回来。'}
          </h2>
          <div className="attempt-pills">
            <span className="tag tag-good">全对 {summary?.full ?? 0} 题</span>
            <span className="tag tag-warn">部分得分 {summary?.partial ?? 0} 题</span>
            <span className="tag tag-bad">未得分 {summary?.zero ?? 0} 题</span>
            <span className="tag">得分率 {percent}%</span>
          </div>
          <div className="attempt-diagnosis">
            {weakest && (
              <span>
                <CircleAlert size={15} />
                最需要补：{weakest.kpTitle}（{weakest.mastery}%）
              </span>
            )}
            {best && (
              <span>
                <CheckCircle2 size={15} />
                掌握最好：{best.kpTitle}（{best.mastery}%）
              </span>
            )}
          </div>
          <p className="attempt-note">
            简答题由 AI 按评分细则判分，教师可在班级学情页复核；客观题由规则引擎确定性判分。
          </p>
        </div>
      </section>

      <section className="kp-mastery-card card">
        <div className="panel-head">
          <div>
            <span className="eyebrow">KNOWLEDGE MASTERY</span>
            <h2>知识点掌握</h2>
          </div>
          <Target size={19} />
        </div>
        <div className="mastery-bars">
          {mastery.map((row) => (
            <div className="mastery-row" key={row.kpId}>
              <div className="mastery-label">
                <strong>{row.kpTitle}</strong>
                <span>
                  {row.earned} / {row.possible} 分
                </span>
              </div>
              <div className="mastery-track">
                <span
                  className={degreeClass(row.mastery)}
                  style={{ width: `${Math.max(0, Math.min(100, row.mastery))}%` }}
                />
              </div>
              <strong className={`mastery-value ${degreeClass(row.mastery)}`}>
                {row.mastery}%
              </strong>
            </div>
          ))}
        </div>
      </section>

      <section className="result-section">
        <div className="question-list-head">
          <div>
            <span className="eyebrow">QUESTION REVIEW</span>
            <h2>逐题回看</h2>
          </div>
          <span>点击题目展开作答、参考答案与反馈</span>
        </div>
        <div className="result-list">
          {[...exam.questions]
            .sort((a, b) => a.index - b.index)
            .map((question) => {
              const result = resultsById.get(question.id);
              if (!result) return null;
              const status = result.correct
                ? 'is-correct'
                : result.score > 0
                  ? 'is-partial'
                  : 'is-wrong';
              return (
                <details
                  key={question.id}
                  className={classNames('result-card card', status)}
                  open={question.index === 1}
                >
                  <summary>
                    <div className="result-summary-left">
                      <span className="question-index">
                        第 {String(question.index).padStart(2, '0')} 题
                      </span>
                      <span className="tag">{typeLabel(question.type)}</span>
                      <span className="tag tag-kp">{question.kpTitle}</span>
                      {result.errorTags.map((tag) => (
                        <span key={tag} className="tag tag-bad">
                          {tag}
                        </span>
                      ))}
                    </div>
                    <strong className="result-score">
                      {result.score} / {result.maxScore}
                    </strong>
                  </summary>
                  <div className="result-body">
                    <QuestionBody
                      question={question}
                      mode="result"
                      value={result.studentAnswer}
                      showAnswer
                    />
                    <div className="result-feedback">
                      <div>
                        <span className="answer-label">你的作答</span>
                        <div className="student-answer">
                          {result.studentAnswer ? (
                            <MathText text={result.studentAnswer} />
                          ) : (
                            <em>未作答</em>
                          )}
                        </div>
                      </div>
                      <div>
                        <span className="answer-label">判分反馈</span>
                        <p>{result.feedback}</p>
                      </div>
                    </div>
                  </div>
                </details>
              );
            })}
        </div>
      </section>
    </div>
  );
}
