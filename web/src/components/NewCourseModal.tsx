/**
 * 用途：从粘贴大纲到建立课程的入口。它是“任意大纲”能力的可视化证明：
 * AI 先抽取知识点，教师确认后再保存，不把模型输出直接当成正式数据。
 */
import { useState } from 'react';
import { Loader2, Plus, Sparkles } from 'lucide-react';
import type { Course, KnowledgePoint } from '../../../shared/types';
import { api, ApiError } from '../api';
import { Modal } from './Modal';
import { Alert } from './Alert';

export function NewCourseModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (course: Course) => void;
}) {
  const [title, setTitle] = useState('');
  const [syllabus, setSyllabus] = useState('');
  const [knowledgePoints, setKnowledgePoints] = useState<KnowledgePoint[]>([]);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [issues, setIssues] = useState<string[]>([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleAnalyze = async () => {
    setError('');
    setIssues([]);
    if (syllabus.trim().length < 10) {
      setError('请先粘贴至少 10 个字符的课程大纲。');
      return;
    }
    setAnalyzing(true);
    try {
      const result = await api.analyzeCourse({ title, syllabus });
      setKnowledgePoints(result.knowledgePoints);
      setNote(result.note ?? '');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'AI 解析大纲失败，请稍后重试。');
      setIssues(err instanceof ApiError ? err.issues : []);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSave = async () => {
    setError('');
    setIssues([]);
    if (!title.trim()) {
      setError('请填写课程名称。');
      return;
    }
    if (!knowledgePoints.length) {
      setError('请先点击「AI 解析大纲」，确认知识点后再保存。');
      return;
    }
    setSaving(true);
    try {
      const course = await api.createCourse({
        title,
        syllabus,
        knowledgePoints,
      });
      onCreated(course);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : '保存课程失败，请稍后重试。');
      setIssues(err instanceof ApiError ? err.issues : []);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="新建课程" onClose={onClose} width={760}>
      <p className="modal-lead">
        粘贴课程大纲，AI 先抽取 5—8 个可命题知识点；确认后保存为课程，再进入命题契约。
      </p>
      <div className="field">
        <label htmlFor="new-course-title">课程名称</label>
        <input
          id="new-course-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="例如：高等数学（上）· 期中复习"
        />
      </div>
      <div className="field">
        <label htmlFor="new-course-syllabus">课程大纲</label>
        <textarea
          id="new-course-syllabus"
          rows={7}
          value={syllabus}
          onChange={(event) => setSyllabus(event.target.value)}
          placeholder="粘贴教学大纲、章节要点或课程讲义节选…"
        />
      </div>
      <div className="modal-actions">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={handleAnalyze}
          disabled={analyzing}
        >
          {analyzing ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />}
          {analyzing ? '正在抽取知识点…' : 'AI 解析大纲'}
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleSave}
          disabled={saving || !knowledgePoints.length}
        >
          {saving ? <Loader2 size={16} className="spin" /> : <Plus size={16} />}
          {saving ? '正在保存…' : '保存并开始命题'}
        </button>
      </div>
      {error && <Alert tone="error" title={error} issues={issues} />}
      {note && <Alert tone="note" title="演示提示" >{note}</Alert>}
      {!!knowledgePoints.length && (
        <div className="kp-preview">
          <div className="kp-preview-head">
            <span className="eyebrow">EXTRACTED KNOWLEDGE POINTS</span>
            <span>{knowledgePoints.length} 个知识点</span>
          </div>
          <div className="kp-preview-grid">
            {knowledgePoints.map((kp, index) => (
              <article key={kp.id} className="kp-preview-card">
                <span className="kp-index">{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <h3>{kp.title}</h3>
                  <p>{kp.summary}</p>
                  <div className="kp-keywords">
                    {kp.keywords.slice(0, 4).map((keyword) => (
                      <span key={keyword} className="tag">
                        {keyword}
                      </span>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}
