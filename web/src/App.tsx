/**
 * 用途：路由与全局外壳。顶部栏常驻，页面内容按路由切换；
 * 打印前自动展开答案/解析，方便一键导出 PDF。
 */
import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { TopBar } from './components/TopBar';
import { ErrorState } from './components/Loading';
import Dashboard from './pages/Dashboard';
import Studio from './pages/Studio';
import ExamStudio from './pages/ExamStudio';
import Practice from './pages/Practice';
import AttemptReport from './pages/AttemptReport';
import ClassReport from './pages/ClassReport';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function NotFound() {
  return (
    <ErrorState
      title="页面不存在"
      message="这个地址没有对应的页面。可以回到工作台，从课程或试卷重新进入。"
    />
  );
}

export default function App() {
  useEffect(() => {
    const openAllDetails = () => {
      document.querySelectorAll('details').forEach((detail) => {
        detail.setAttribute('open', '');
      });
    };
    window.addEventListener('beforeprint', openAllDetails);
    return () => window.removeEventListener('beforeprint', openAllDetails);
  }, []);

  return (
    <div className="app-shell">
      <ScrollToTop />
      <TopBar />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/studio/:courseId" element={<Studio />} />
          <Route path="/exam/:examId" element={<ExamStudio />} />
          <Route path="/practice/:examId" element={<Practice />} />
          <Route path="/attempt/:attemptId" element={<AttemptReport />} />
          <Route path="/report/:examId" element={<ClassReport />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="app-footer no-print">
        <span>题契 Intent2Exam · 意图驱动的命题与测评闭环</span>
        <span>契约先于生成 · 校验先于发布</span>
      </footer>
    </div>
  );
}
