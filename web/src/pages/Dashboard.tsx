/**
 * 用途：工作台 / 产品首屏。它既讲清楚“意图 → 契约 → 试卷”的产品逻辑，
 * 也提供进入示例课程、示例试卷和新建课程的实际入口。
 */
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  FileText,
  Plus,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import type { DashboardData, Exam, ExamContract } from '../../../shared/types';
import { api, ApiError, type SampleData } from '../api';
import { PageLoading, ErrorState } from '../components/Loading';
import { StatusBadge } from '../components/StatusBadge';
import { NewCourseModal } from '../components/NewCourseModal';
import {
  contractDifficultyText,
  contractTypeText,
  formatDateTime,
  shortSyllabus,
} from '../utils';

const FALLBACK_CONTRACT: ExamContract = {
  totalScore: 100,
  durationMinutes: 60,
  questionTypes: [
    { type: 'single', count: 4, scoreEach: 10 },
    { type: 'short', count: 2, scoreEach: 30 },
  ],
  difficulty: { easy: 30, medium: 50, hard: 20 },
  coverage: [
    { kpId: 'kp_1', minCount: 1 },
    { kpId: 'kp_2', minCount: 1 },
    { kpId: 'kp_3', minCount: 1 },
    { kpId: 'kp_4', minCount: 1 },
    { kpId: 'kp_5', minCount: 1 },
  ],
  excludedKpIds: [],
  focusKpIds: [],
  styleNotes: '',
};

export default function Dashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardData | null>(null);
  const [sample, setSample] = useState<SampleData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showNewCourse, setShowNewCourse] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.getDashboard(), api.getSample()])
      .then(([dashboard, sampleData]) => {
        if (cancelled) return;
        setData(dashboard);
        setSample(sampleData);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof ApiError ? err.message : '无法连接后端，请确认服务已启动。');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) return <PageLoading text="正在读取工作台…" />;
  if (error || !data) return <ErrorState message={error || '工作台数据为空'} />;

  const contract = sample?.contract ?? FALLBACK_CONTRACT;
  const sampleCourse = data.courses.find((course) => course.id === sample?.courseId) ?? data.courses[0];
  const sampleExamId = sample?.examId;

  return (
    <div className="dashboard">
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">INTENT → CONTRACT → EXAM</span>
          <h1>
            把命题的<span className="hero-mark">意图</span>，
            <br />
            写进一张卷子。
          </h1>
          <p className="hero-lead">
            教师用自然语言描述“想考什么”，系统把它编译成可编辑、可校验的命题契约；
            AI 只负责填充内容，不改变题型、分值与知识点。
          </p>
          <div className="hero-actions">
            {sampleCourse ? (
              <Link to={`/studio/${sampleCourse.id}`} className="btn btn-primary btn-lg">
                <Sparkles size={17} />
                开始命题
                <ArrowRight size={16} />
              </Link>
            ) : (
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => setShowNewCourse(true)}
              >
                <Plus size={17} />
                新建课程
              </button>
            )}
            {sampleExamId && (
              <Link to={`/exam/${sampleExamId}`} className="btn btn-ghost btn-lg">
                查看示例试卷
              </Link>
            )}
          </div>
          <div className="hero-meta">
            <span>
              <CheckCircle2 size={14} />
              无需 API Key 可演示
            </span>
            <span>
              <ShieldCheck size={14} />
              契约先校验再生成
            </span>
            <span>
              <FileText size={14} />
              Prompt 与提交可追溯
            </span>
          </div>
          <div className="hero-steps">
            <div>
              <span>01</span>
              <strong>解析大纲</strong>
              <p>抽取可命题知识点</p>
            </div>
            <div>
              <span>02</span>
              <strong>对齐契约</strong>
              <p>总分、题型、难度、覆盖</p>
            </div>
            <div>
              <span>03</span>
              <strong>生成与校验</strong>
              <p>逐题生成，整卷校验</p>
            </div>
          </div>
        </div>

        <aside className="contract-preview card">
          <div className="contract-preview-head">
            <span className="eyebrow">EXAM CONTRACT</span>
            <span className="seal" aria-label="契约">
              契
            </span>
          </div>
          <h2>一份可执行的命题契约</h2>
          <dl className="contract-preview-grid">
            <div>
              <dt>目标总分</dt>
              <dd>
                {contract.totalScore}
                <small>分</small>
              </dd>
            </div>
            <div>
              <dt>考试时长</dt>
              <dd>
                {contract.durationMinutes}
                <small>分钟</small>
              </dd>
            </div>
            <div className="wide">
              <dt>题型配置</dt>
              <dd>{contractTypeText(contract)}</dd>
            </div>
            <div className="wide">
              <dt>难度分布</dt>
              <dd>{contractDifficultyText(contract)}</dd>
            </div>
            <div className="wide">
              <dt>知识点</dt>
              <dd>{contract.coverage.length} 个必须覆盖</dd>
            </div>
          </dl>
          <p className="contract-preview-foot">
            AI 只负责填充内容；题型、分值与知识点由契约锁定，校验不通过就不允许发布。
          </p>
          <div className="contract-preview-stamp">校验通过后才可生成</div>
        </aside>
      </section>

      <section className="stats-row" aria-label="工作台统计">
        <div className="stat-card">
          <BookOpen size={18} />
          <strong>{data.courseCount}</strong>
          <span>课程</span>
        </div>
        <div className="stat-card">
          <FileText size={18} />
          <strong>{data.examCount}</strong>
          <span>试卷</span>
        </div>
        <div className="stat-card">
          <Users size={18} />
          <strong>{data.attemptCount}</strong>
          <span>作答</span>
        </div>
        <div className="stat-card">
          <ShieldCheck size={18} />
          <strong>{data.validationPassRate}%</strong>
          <span>整卷校验通过率</span>
        </div>
      </section>

      <section className="section-block" id="courses">
        <div className="section-head">
          <div>
            <span className="eyebrow">COURSES</span>
            <h2>我的课程</h2>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowNewCourse(true)}>
            <Plus size={15} />
            新建课程
          </button>
        </div>
        {data.courses.length ? (
          <div className="course-grid">
            {data.courses.map((course, index) => (
              <Link
                to={`/studio/${course.id}`}
                className="course-card card"
                key={course.id}
              >
                <div className="course-card-top">
                  <span className="mono-label">COURSE {String(index + 1).padStart(2, '0')}</span>
                  {course.id === sample?.courseId && <span className="tag tag-demo">示例</span>}
                  <ArrowUpRight size={18} className="course-arrow" />
                </div>
                <h3>{course.title}</h3>
                <p className="course-syllabus">{shortSyllabus(course.syllabus)}</p>
                <div className="kp-chip-row">
                  {course.knowledgePoints.slice(0, 4).map((kp) => (
                    <span key={kp.id} className="tag">
                      {kp.title}
                    </span>
                  ))}
                  {course.knowledgePoints.length > 4 && (
                    <span className="tag tag-more">+{course.knowledgePoints.length - 4}</span>
                  )}
                </div>
                <div className="course-card-foot">
                  <span>{course.knowledgePoints.length} 个知识点</span>
                  <span className="text-link">
                    进入命题 <ArrowRight size={14} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty-card card">
            <BookOpen size={26} />
            <h3>还没有课程</h3>
            <p>粘贴一份教学大纲，让 AI 帮你抽出可命题的知识点。</p>
            <button type="button" className="btn btn-primary" onClick={() => setShowNewCourse(true)}>
              <Plus size={16} />
              新建课程
            </button>
          </div>
        )}
      </section>

      <section className="section-block" id="exams">
        <div className="section-head">
          <div>
            <span className="eyebrow">RECENT EXAMS</span>
            <h2>最近试卷</h2>
          </div>
          <span className="section-note">
            生成现场、整卷校验和学情报告都在同一份试卷里
          </span>
        </div>
        {data.recentExams.length ? (
          <div className="exam-grid">
            {data.recentExams.map((exam: Exam) => (
              <Link to={`/exam/${exam.id}`} className="exam-card card" key={exam.id}>
                <div className="exam-card-top">
                  <StatusBadge status={exam.status} />
                  <span className="exam-date">{formatDateTime(exam.createdAt)}</span>
                </div>
                <div className="exam-card-title-row">
                  <h3>{exam.title}</h3>
                  <ArrowUpRight size={18} className="course-arrow" />
                </div>
                <p className="exam-meta">
                  {exam.questions.length} 道题 · {exam.contract.totalScore} 分 ·{' '}
                  {exam.contract.durationMinutes} 分钟
                </p>
                <div className="exam-card-tags">
                  <span className="tag">{contractTypeText(exam.contract)}</span>
                  {exam.kind === 'remedial' && <span className="tag tag-demo">补偿练习</span>}
                  {exam.id === sample?.examId && <span className="tag tag-demo">示例</span>}
                </div>
                <div className="exam-card-foot">
                  <span>{contractDifficultyText(exam.contract)}</span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty-card card">
            <FileText size={26} />
            <h3>还没有试卷</h3>
            <p>进入课程，描述命题意图，生成第一份可校验的试卷。</p>
          </div>
        )}
      </section>

      <section className="manifesto">
        <span className="eyebrow">A NOTE ON INTENT</span>
        <p>
          不是让 AI “随便出一套题”，而是让 AI 按一份写清楚的契约出题。
          <br />
          契约负责结构，AI 负责内容，校验负责底线。
        </p>
      </section>

      {showNewCourse && (
        <NewCourseModal
          onClose={() => setShowNewCourse(false)}
          onCreated={(course) => {
            setShowNewCourse(false);
            navigate(`/studio/${course.id}`);
          }}
        />
      )}
    </div>
  );
}
