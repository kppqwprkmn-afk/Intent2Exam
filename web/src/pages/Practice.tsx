/**
 * 用途：学生作答页。它把“试卷”真正变成可填写的表单：
 * 客观题即时判分，简答题提交后由 AI 按 rubric 判分。
 */
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CircleAlert,
  Loader2,
  Send,
  Sparkles,
} from 'lucide-react';
import type { Course, Exam, Question } from '../../../shared/types';
import { api, ApiError } from '../api';
import { Alert } from '../components/Alert';
import { ErrorState, PageLoading } from '../components/Loading';
import { PageHeader } from '../components/PageHeader';
import { QuestionBody } from '../components/QuestionBody';
import { typeLabel } from '../utils';

function demoAnswer(question: Question): string {
  const stem = question.stem;
  if (question.type === 'short') {
    if (stem.includes('2x+1')) return '原函数求对，代入上下限后算成了 1';
    if (stem.includes('e^x-1-x')) return '用泰勒展开，结果是 1';
    return question.answer;
  }
  if (question.type === 'single') {
    if (stem.includes('sin 2x')) return 'C';
    if (stem.includes('x e^x')) return 'B';
    if (stem.includes('罗尔定理')) return 'A';
    if (stem.includes('1+x^2')) return 'A';
    return question.answer;
  }
  return question.answer;
}

export default function Practice() {
  const { examId = '' } = useParams();
  const navigate = useNavigate();
  const [exam, setExam] = useState<Exam | null>(null);
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [studentName, setStudentName] = useState('演示学生');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .getExam(examId)
      .then((result) => {
        if (cancelled) return;
        setExam(result.exam);
        setCourse(result.course);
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

  const questionCount = exam?.questions.length ?? 0;
  const answeredCount = useMemo(
    () =>
      (exam?.questions ?? []).filter((question) => (answers[question.id] ?? '').trim().length > 0)
        .length,
    [exam, answers],
  );

  const fillDemo = () => {
    if (!exam) return;
    const next: Record<string, string> = {};
    for (const question of exam.questions) next[question.id] = demoAnswer(question);
    setAnswers(next);
  };

  const handleSubmit = async () => {
    if (!exam) return;
    setSubmitError('');
    if (!studentName.trim()) {
      setSubmitError('请先填写姓名（或保留为演示学生）。');
      return;
    }
    if (!answeredCount) {
      setSubmitError('请至少作答一道题。');
      return;
    }
    setSubmitting(true);
    try {
      const result = await api.submitAttempt(exam.id, {
        studentName: studentName.trim(),
        answers,
      });
      navigate(`/attempt/${result.attempt.id}`);
    } catch (err) {
      setSubmitError(err instanceof ApiError ? err.message : '提交失败，请稍后重试。');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <PageLoading text="正在读取试卷…" />;
  if (error || !exam) return <ErrorState message={error || '试卷不存在。'} />;

  if (exam.status !== 'published') {
    return (
      <div className="practice-page">
        <PageHeader
          backTo={`/exam/${exam.id}`}
          backLabel="返回试卷"
          eyebrow="STUDENT PRACTICE"
          title={exam.title}
          subtitle={course?.title}
        />
        <div className="empty-card card">
          <CircleAlert size={26} />
          <h3>这份试卷还没有发布</h3>
          <p>教师发布后，学生才能进入作答。当前状态：{exam.status === 'ready' ? '待发布' : '生成/复核中'}。</p>
          <Link to={`/exam/${exam.id}`} className="btn btn-primary">
            返回试卷
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="practice-page">
      <PageHeader
        backTo={`/exam/${exam.id}`}
        backLabel="返回试卷"
        eyebrow="STUDENT PRACTICE"
        title={exam.title}
        subtitle={`${course?.title ?? ''} · 建议用时 ${exam.contract.durationMinutes} 分钟 · 共 ${questionCount} 题`}
      />

      <Alert tone="note" title="学生视角">
        客观题提交后即时判分；简答题由 AI 按评分细则判分。教师端可以查看班级学情与补偿练习。
      </Alert>

      <div className="practice-grid">
        <main className="practice-main">
          {[...exam.questions]
            .sort((a, b) => a.index - b.index)
            .map((question) => (
              <article
                className="practice-card card"
                key={question.id}
                id={`question-${question.id}`}
              >
                <header className="practice-card-head">
                  <div>
                    <span className="question-index">
                      第 {String(question.index).padStart(2, '0')} 题
                    </span>
                    <span className="tag">{typeLabel(question.type)}</span>
                    <span className="tag tag-kp">{question.kpTitle}</span>
                  </div>
                  <span className="question-score">{question.score} 分</span>
                </header>
                <QuestionBody
                  question={question}
                  mode="practice"
                  value={answers[question.id] ?? ''}
                  onChange={(value) =>
                    setAnswers((previous) => ({ ...previous, [question.id]: value }))
                  }
                />
                {(answers[question.id] ?? '').trim() && (
                  <div className="answered-hint">已作答</div>
                )}
              </article>
            ))}
        </main>

        <aside className="answer-sheet card">
          <span className="eyebrow">ANSWER SHEET</span>
          <h2>答题卡</h2>
          <div className="answer-sheet-grid">
            {[...exam.questions]
              .sort((a, b) => a.index - b.index)
              .map((question) => (
                <button
                  type="button"
                  key={question.id}
                  className={(answers[question.id] ?? '').trim() ? 'is-answered' : ''}
                  onClick={() =>
                    document
                      .getElementById(`question-${question.id}`)
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                >
                  {question.index}
                </button>
              ))}
          </div>
          <div className="answer-sheet-progress">
            <span>已作答</span>
            <strong>
              {answeredCount} / {questionCount}
            </strong>
          </div>
          <div className="field">
            <label htmlFor="student-name">学生姓名</label>
            <input
              id="student-name"
              value={studentName}
              onChange={(event) => setStudentName(event.target.value)}
              maxLength={40}
            />
          </div>
          {submitError && <Alert tone="error" title={submitError} />}
          <div className="answer-sheet-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={fillDemo}>
              <Sparkles size={14} />
              演示：填入示例作答
            </button>
            <button
              type="button"
              className="btn btn-primary btn-block"
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? <Loader2 size={16} className="spin" /> : <Send size={16} />}
              {submitting ? 'AI 正在判分…' : '提交答卷'}
            </button>
          </div>
          <p className="answer-sheet-note">
            提交后会生成个人答题报告；同一份试卷的作答会进入班级学情与薄弱点分析。
          </p>
        </aside>
      </div>
    </div>
  );
}
