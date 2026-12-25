/**
 * 用途：教师命题工作台。左栏读大纲与知识点，右栏把自然语言意图
 * 编译成可编辑的“命题契约”，并在生成前完成总分/难度/覆盖自检。
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Check,
  CircleAlert,
  Clock,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';
import type {
  Course,
  ExamContract,
  KnowledgePoint,
  QuestionType,
  QuestionTypeSpec,
} from '../../../shared/types';
import {
  DIFFICULTY_LABELS,
  DIFFICULTY_ORDER,
  QUESTION_TYPE_LABELS,
} from '../../../shared/types';
import { api, ApiError, type SampleData } from '../api';
import { Alert } from '../components/Alert';
import { ErrorState, PageLoading } from '../components/Loading';
import { PageHeader } from '../components/PageHeader';
import {
  availableQuestionTypes,
  checkContract,
  createTypeSpec,
  defaultContract,
  difficultyTotal,
  typeTotal,
} from '../contractCheck';

export default function Studio() {
  const { courseId = '' } = useParams();
  const navigate = useNavigate();

  const [course, setCourse] = useState<Course | null>(null);
  const [sample, setSample] = useState<SampleData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [intent, setIntent] = useState('');
  const [contract, setContract] = useState<ExamContract | null>(null);
  const [title, setTitle] = useState('');
  const [serverIssues, setServerIssues] = useState<string[]>([]);

  const [parseLoading, setParseLoading] = useState(false);
  const [parseError, setParseError] = useState('');
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState('');
  const [createIssues, setCreateIssues] = useState<string[]>([]);
  const [newType, setNewType] = useState<QuestionType | ''>('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    Promise.all([api.getCourse(courseId), api.getSample()])
      .then(([courseData, sampleData]) => {
        if (cancelled) return;
        setCourse(courseData);
        setSample(sampleData);
        const isSample = courseData.id === sampleData.courseId;
        setContract(
          isSample
            ? structuredClone(sampleData.contract)
            : defaultContract(courseData),
        );
        setIntent(isSample ? sampleData.intent : '');
        setTitle(
          isSample
            ? '高等数学（上）· 期中模拟卷'
            : `${courseData.title} · 新试卷`,
        );
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof ApiError ? err.message : '无法读取课程。');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [courseId]);

  const issues = useMemo(
    () => (contract && course ? checkContract(contract, course.knowledgePoints) : []),
    [contract, course],
  );
  const displayIssues = issues.length ? issues : serverIssues;
  const computedTotal = contract ? typeTotal(contract) : 0;
  const diffSum = contract ? difficultyTotal(contract) : 0;
  const availableTypes = contract ? availableQuestionTypes(contract) : [];

  useEffect(() => {
    if (!contract) return;
    const available = availableQuestionTypes(contract);
    if (!newType || !available.includes(newType)) {
      setNewType(available[0] ?? '');
    }
  }, [contract, newType]);

  const updateContract = (updater: (draft: ExamContract) => ExamContract) => {
    setServerIssues([]);
    setCreateError('');
    setCreateIssues([]);
    setContract((prev) => (prev ? updater(structuredClone(prev)) : prev));
  };

  const updateType = (index: number, patch: Partial<QuestionTypeSpec>) => {
    updateContract((draft) => {
      draft.questionTypes[index] = { ...draft.questionTypes[index], ...patch };
      return draft;
    });
  };

  const addType = () => {
    if (!newType) return;
    updateContract((draft) => {
      draft.questionTypes.push(createTypeSpec(newType));
      return draft;
    });
  };

  const removeType = (index: number) => {
    updateContract((draft) => {
      draft.questionTypes.splice(index, 1);
      return draft;
    });
  };

  const setDifficulty = (key: 'easy' | 'medium' | 'hard', value: number) => {
    updateContract((draft) => {
      draft.difficulty[key] = value;
      return draft;
    });
  };

  const coverageItem = (kpId: string) =>
    contract?.coverage.find((item) => item.kpId === kpId);

  const toggleCoverage = (kpId: string, checked: boolean) => {
    updateContract((draft) => {
      if (checked) {
        if (!draft.coverage.some((item) => item.kpId === kpId)) {
          draft.coverage.push({ kpId, minCount: 1 });
        }
      } else {
        draft.coverage = draft.coverage.filter((item) => item.kpId !== kpId);
      }
      return draft;
    });
  };

  const setMinCount = (kpId: string, value: number) => {
    updateContract((draft) => {
      const item = draft.coverage.find((entry) => entry.kpId === kpId);
      if (item) item.minCount = Math.max(1, Math.min(50, Math.floor(value || 1)));
      return draft;
    });
  };

  const toggleFocus = (kpId: string, checked: boolean) => {
    updateContract((draft) => {
      if (checked) {
        if (!draft.focusKpIds.includes(kpId)) draft.focusKpIds.push(kpId);
      } else {
        draft.focusKpIds = draft.focusKpIds.filter((id) => id !== kpId);
      }
      return draft;
    });
  };

  const toggleExcluded = (kpId: string, checked: boolean) => {
    updateContract((draft) => {
      if (checked) {
        draft.excludedKpIds = [...new Set([...draft.excludedKpIds, kpId])];
        draft.coverage = draft.coverage.filter((item) => item.kpId !== kpId);
        draft.focusKpIds = draft.focusKpIds.filter((id) => id !== kpId);
      } else {
        draft.excludedKpIds = draft.excludedKpIds.filter((id) => id !== kpId);
      }
      return draft;
    });
  };

  const loadSample = () => {
    if (!sample || !course || course.id !== sample.courseId) return;
    setIntent(sample.intent);
    setContract(structuredClone(sample.contract));
    setServerIssues([]);
    setParseError('');
  };

  const handleParse = async () => {
    if (!course || !contract) return;
    setParseError('');
    setServerIssues([]);
    if (intent.trim().length < 5) {
      setParseError('请先写清楚要考什么，至少输入 5 个字符。');
      return;
    }
    setParseLoading(true);
    try {
      const result = await api.parseIntent(course.id, intent);
      setContract(result.contract);
      setServerIssues(result.issues ?? []);
    } catch (err) {
      setParseError(err instanceof ApiError ? err.message : 'AI 解析意图失败，请稍后重试。');
    } finally {
      setParseLoading(false);
    }
  };

  const handleGenerate = async () => {
    if (!course || !contract) return;
    setCreateError('');
    setCreateIssues([]);
    if (displayIssues.length) return;
    if (!title.trim()) {
      setCreateError('请先填写试卷标题。');
      return;
    }
    setCreateLoading(true);
    try {
      const result = await api.createExam({
        courseId: course.id,
        title: title.trim(),
        naturalIntent: intent,
        contract,
      });
      navigate(`/exam/${result.exam.id}`);
    } catch (err) {
      setCreateError(err instanceof ApiError ? err.message : '生成试卷失败，请稍后重试。');
      setCreateIssues(err instanceof ApiError ? err.issues : []);
    } finally {
      setCreateLoading(false);
    }
  };

  if (loading) return <PageLoading text="正在读取课程大纲…" />;
  if (error || !course || !contract) {
    return <ErrorState message={error || '课程不存在。'} />;
  }

  const isSample = course.id === sample?.courseId;

  return (
    <div className="studio-page">
      <PageHeader
        backTo="/"
        title="命题契约工坊"
      />

      <div className="studio-grid">
        <aside className="syllabus-panel card">
          <div className="panel-head">
            <div>
              <h2>课程大纲</h2>
            </div>
            <BookOpen size={19} />
          </div>
          <details className="syllabus-details">
            <summary>查看完整大纲</summary>
            <div className="syllabus">{course.syllabus}</div>
          </details>
          <div className="kp-list">
            {course.knowledgePoints.map((kp, index) => (
              <div key={kp.id} className="kp-row">
                <span className="kp-index">{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <strong>{kp.title}</strong>
                </div>
              </div>
            ))}
          </div>
        </aside>

        <div className="studio-main">
          <section className="panel card">
            <div className="panel-head">
              <div>
                <h2>命题意图</h2>
              </div>
              {isSample && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={loadSample}>
                  <RefreshCw size={14} />
                  载入示例意图
                </button>
              )}
            </div>
            <label className="sr-only" htmlFor="intent-text">
              命题意图
            </label>
            <textarea
              id="intent-text"
              className="intent-textarea"
              rows={4}
              value={intent}
              onChange={(event) => setIntent(event.target.value)}
              placeholder="描述要考什么：题型、分值、覆盖、难度、重点。"
            />
            <div className="intent-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleParse}
                disabled={parseLoading}
              >
                {parseLoading ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />}
                {parseLoading ? '正在对齐意图…' : '解析为契约'}
              </button>
            </div>
            {parseError && <Alert tone="error" title={parseError} />}
          </section>

          <section className="panel card contract-panel">
            <div className="panel-head">
              <div>
                <h2>命题契约</h2>
              </div>
            </div>

            <div className="field">
              <label htmlFor="exam-title">试卷标题</label>
              <input
                id="exam-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="例如：高等数学（上）· 期中模拟卷"
              />
            </div>

            <div className="form-row two">
              <div className="field">
                <label htmlFor="total-score">目标总分</label>
                <input
                  id="total-score"
                  type="number"
                  min={1}
                  value={contract.totalScore}
                  onChange={(event) =>
                    updateContract((draft) => {
                      draft.totalScore = Number(event.target.value) || 0;
                      return draft;
                    })
                  }
                />
                <div className={`sum-indicator ${Math.abs(computedTotal - contract.totalScore) < 0.01 ? 'is-ok' : 'is-bad'}`}>
                  <span>题型合计 {computedTotal} 分</span>
                  {Math.abs(computedTotal - contract.totalScore) >= 0.01 && (
                    <button
                      type="button"
                      className="text-button"
                      onClick={() =>
                        updateContract((draft) => {
                          draft.totalScore = typeTotal(draft);
                          return draft;
                        })
                      }
                    >
                      同步为合计
                    </button>
                  )}
                </div>
              </div>
              <div className="field">
                <label htmlFor="duration">考试时长（分钟）</label>
                <input
                  id="duration"
                  type="number"
                  min={1}
                  value={contract.durationMinutes}
                  onChange={(event) =>
                    updateContract((draft) => {
                      draft.durationMinutes = Number(event.target.value) || 0;
                      return draft;
                    })
                  }
                />
              </div>
            </div>

            <div className="contract-section">
              <div className="section-head compact">
                <div>
                  <h3>题型与分值</h3>
                </div>
                <Clock size={17} />
              </div>
              <div className="type-list">
                {contract.questionTypes.map((spec, index) => (
                  <div className="type-row" key={`${spec.type}-${index}`}>
                    <div className="type-name">
                      <strong>{QUESTION_TYPE_LABELS[spec.type]}</strong>
                    </div>
                    <label className="mini-field">
                      <span>数量</span>
                      <input
                        type="number"
                        min={1}
                        value={spec.count}
                        onChange={(event) =>
                          updateType(index, { count: Number(event.target.value) || 0 })
                        }
                      />
                    </label>
                    <label className="mini-field">
                      <span>每题分值</span>
                      <input
                        type="number"
                        min={0.5}
                        step={0.5}
                        value={spec.scoreEach}
                        onChange={(event) =>
                          updateType(index, { scoreEach: Number(event.target.value) || 0 })
                        }
                      />
                    </label>
                    <span className="type-subtotal">
                      {spec.count * spec.scoreEach} <small>分</small>
                    </span>
                    <button
                      type="button"
                      className="icon-btn danger"
                      onClick={() => removeType(index)}
                      aria-label={`移除${QUESTION_TYPE_LABELS[spec.type]}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
              <div className="type-add">
                <select
                  value={newType}
                  onChange={(event) => setNewType(event.target.value as QuestionType)}
                  disabled={!availableTypes.length}
                  aria-label="选择要添加的题型"
                >
                  {availableTypes.length ? (
                    availableTypes.map((type) => (
                      <option key={type} value={type}>
                        {QUESTION_TYPE_LABELS[type]}
                      </option>
                    ))
                  ) : (
                    <option value="">全部题型已添加</option>
                  )}
                </select>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={addType}
                  disabled={!newType}
                >
                  <Plus size={14} />
                  添加题型
                </button>
              </div>
            </div>

            <div className="contract-section">
              <div className="section-head compact">
                <div>
                  <h3>难度分布</h3>
                </div>
                <span className={`sum-indicator ${Math.abs(diffSum - 100) < 0.01 ? 'is-ok' : 'is-bad'}`}>
                  合计 {diffSum}%
                </span>
              </div>
              <div className="difficulty-bar" aria-hidden="true">
                <span className="diff-easy" style={{ width: `${Math.max(0, contract.difficulty.easy)}%` }} />
                <span className="diff-medium" style={{ width: `${Math.max(0, contract.difficulty.medium)}%` }} />
                <span className="diff-hard" style={{ width: `${Math.max(0, contract.difficulty.hard)}%` }} />
              </div>
              <div className="difficulty-grid">
                {DIFFICULTY_ORDER.map((key) => (
                  <label key={key} className={`difficulty-field diff-${key}`}>
                    <span>{DIFFICULTY_LABELS[key]}</span>
                    <div>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={contract.difficulty[key]}
                        onChange={(event) => setDifficulty(key, Number(event.target.value) || 0)}
                      />
                      <small>%</small>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="contract-section">
              <div className="section-head compact">
                <div>
                  <h3>知识点覆盖</h3>
                </div>
                <Target size={17} />
              </div>
              <div className="kp-config">
                {course.knowledgePoints.map((kp: KnowledgePoint) => {
                  const covered = Boolean(coverageItem(kp.id));
                  const focused = contract.focusKpIds.includes(kp.id);
                  const excluded = contract.excludedKpIds.includes(kp.id);
                  const item = coverageItem(kp.id);
                  return (
                    <div className={`kp-config-row ${excluded ? 'is-excluded' : ''}`} key={kp.id}>
                      <div className="kp-config-name">
                        <strong>{kp.title}</strong>
                      </div>
                      <div className="kp-config-controls">
                        <label className="check-inline">
                          <input
                            type="checkbox"
                            checked={covered}
                            disabled={excluded}
                            onChange={(event) => toggleCoverage(kp.id, event.target.checked)}
                          />
                          覆盖
                        </label>
                        <label className="mini-field min-field">
                          <span className="sr-only">最少题数</span>
                          <input
                            type="number"
                            min={1}
                            max={50}
                            value={item?.minCount ?? 1}
                            disabled={!covered || excluded}
                            onChange={(event) => setMinCount(kp.id, Number(event.target.value))}
                          />
                          <small>题</small>
                        </label>
                        <label className="check-inline">
                          <input
                            type="checkbox"
                            checked={focused}
                            disabled={excluded}
                            onChange={(event) => toggleFocus(kp.id, event.target.checked)}
                          />
                          重点
                        </label>
                        <label className="check-inline danger">
                          <input
                            type="checkbox"
                            checked={excluded}
                            onChange={(event) => toggleExcluded(kp.id, event.target.checked)}
                          />
                          排除
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="field">
              <label htmlFor="style-notes">命题风格与边界</label>
              <textarea
                id="style-notes"
                rows={2}
                value={contract.styleNotes}
                onChange={(event) =>
                  updateContract((draft) => {
                    draft.styleNotes = event.target.value;
                    return draft;
                  })
                }
                placeholder="例如：题干简洁，计算量适中；简答题写出关键步骤；公式统一用 LaTeX。"
              />
            </div>

            <div className={`validation-box ${displayIssues.length ? 'has-issues' : 'is-ok'}`}>
              <div className="validation-head">
                {displayIssues.length ? (
                  <CircleAlert size={17} />
                ) : (
                  <Check size={17} />
                )}
                <strong>{displayIssues.length ? '契约还需修正' : '契约自检通过'}</strong>
              </div>
              {displayIssues.length ? (
                <ul className="issue-list">
                  {displayIssues.map((issue, index) => (
                    <li key={`${issue}-${index}`}>{issue}</li>
                  ))}
                </ul>
              ) : null}
            </div>

            {createError && <Alert tone="error" title={createError} issues={createIssues} />}

            <div className="contract-actions">
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={handleGenerate}
                disabled={createLoading || displayIssues.length > 0 || !title.trim()}
              >
                {createLoading ? <Loader2 size={17} className="spin" /> : <FileText size={17} />}
                {createLoading ? '正在创建试卷…' : '生成试卷'}
                {!createLoading && <ArrowRight size={16} />}
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
