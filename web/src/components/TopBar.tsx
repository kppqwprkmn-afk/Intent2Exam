/**
 * 用途：顶部品牌栏与 AI 模式徽标。它把“演示引擎 / 真实模型”状态放在
 * 每一页都能看到的位置，避免评委误以为没有接 AI。
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, BookOpen, LayoutGrid, Sparkles } from 'lucide-react';
import { api, type Health, type SampleData } from '../api';

export function TopBar() {
  const [health, setHealth] = useState<Health | null>(null);
  const [sample, setSample] = useState<SampleData | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.getHealth(), api.getSample()])
      .then(([healthData, sampleData]) => {
        if (cancelled) return;
        setHealth(healthData);
        setSample(sampleData);
      })
      .catch(() => {
        /* 页面本身会处理连接错误，这里不打断首屏 */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const demoLabel =
    health?.demo && health.requestedMode === 'openai'
      ? '演示引擎 · 未配置 Key'
      : health?.demo
        ? '演示引擎'
        : health
          ? `真实模型 · ${health.model}`
          : '连接中';

  return (
    <header className="topbar no-print">
      <div className="topbar-inner">
        <Link to="/" className="brand" aria-label="题契 Intent2Exam 首页">
          <span className="brand-mark">契</span>
          <span className="brand-text">
            <strong>题契</strong>
            <small>INTENT2EXAM</small>
          </span>
        </Link>

        <nav className="topnav" aria-label="主导航">
          <Link to="/" className="topnav-link">
            <LayoutGrid size={15} />
            工作台
          </Link>
          {sample && (
            <Link to={`/studio/${sample.courseId}`} className="topnav-link">
              <BookOpen size={15} />
              示例课程
            </Link>
          )}
          {sample && (
            <Link to={`/exam/${sample.examId}`} className="topnav-link">
              <Sparkles size={15} />
              示例试卷
            </Link>
          )}
          {sample && (
            <Link to={`/report/${sample.examId}`} className="topnav-link">
              <BarChart3 size={15} />
              示例学情
            </Link>
          )}
        </nav>

        <span
          className={`mode-badge ${health?.demo ? 'is-demo' : 'is-live'}`}
          title={
            health?.demo
              ? '无需 API Key，使用内置示例题库与确定性演示引擎'
              : '已连接真实 OpenAI 兼容模型'
          }
        >
          <span className="mode-dot" />
          {demoLabel}
        </span>
      </div>
    </header>
  );
}
