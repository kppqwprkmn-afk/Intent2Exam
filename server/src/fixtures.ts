/**
 * 用途：演示课程与内置题库。mock 模式用它保证“无 Key 也能完整复现”，
 * 真实模型模式则把这些内容作为风格与难度参考，不会直接替换 AI 生成。
 */
import type {
  BlueprintSlot,
  Difficulty,
  ExamContract,
  KnowledgePoint,
  QuestionType,
} from '../../shared/types';

export interface SampleQuestion {
  kpId: string;
  type: QuestionType;
  difficulty: Difficulty;
  stem: string;
  options: string[];
  answer: string;
  explanation: string;
  rubric: string;
  estimatedMinutes?: number;
}

export const SAMPLE_COURSE_ID = 'course_calculus';
export const SAMPLE_EXAM_ID = 'exam_calculus_midterm';
export const SAMPLE_COURSE_TITLE = '高等数学（上）· 期中冲刺';
export const SAMPLE_EXAM_TITLE = '高等数学（上）· 期中模拟卷';

export const SAMPLE_SYLLABUS = `# 高等数学（上）教学大纲（节选）

## 课程目标
掌握一元函数微积分的基本概念、基本计算与简单应用，能够用极限、导数、积分描述变化与累积，并说清每一步推理的依据。

## 第一章 极限与连续
- 数列极限与函数极限的直观定义，左右极限。
- 两个重要极限：sin x / x 与 (1 + x)^(1/x)。
- 等价无穷小替换与常用极限计算。
- 连续、间断点及其分类，闭区间上连续函数的性质。

## 第二章 导数与微分
- 导数定义与几何意义，切线方程。
- 求导法则：和差积商、复合函数、反函数、隐函数、参数方程。
- 高阶导数与微分。

## 第三章 微分中值定理与导数应用
- 罗尔定理、拉格朗日中值定理、柯西中值定理。
- 单调性、极值、最值、凹凸性与拐点。
- 简单的不等式证明与方程根的存在性。

## 第四章 不定积分
- 原函数与不定积分的概念。
- 第一类、第二类换元积分法。
- 分部积分法。
- 简单有理函数与三角函数的积分。

## 第五章 定积分
- 定积分的定义、几何意义与基本性质。
- 微积分基本定理与牛顿-莱布尼茨公式。
- 定积分的换元法与分部积分法。
- 平面图形面积与简单物理应用。

## 考核说明
期中考试重点考查极限计算、导数应用与积分计算；要求写出关键步骤，公式使用 LaTeX。
`;

export const SAMPLE_KPS: KnowledgePoint[] = [
  {
    id: 'kp_limits',
    title: '极限与连续',
    summary: '极限计算、两个重要极限、等价无穷小、连续性与间断点。',
    keywords: ['极限', '连续', '等价无穷小', '两个重要极限'],
  },
  {
    id: 'kp_derivatives',
    title: '导数与微分',
    summary: '导数定义、求导法则、复合函数与隐函数求导、高阶导数与微分。',
    keywords: ['导数', '求导', '复合函数', '微分'],
  },
  {
    id: 'kp_mvt',
    title: '微分中值定理',
    summary: '罗尔定理、拉格朗日中值定理、柯西中值定理及单调性、极值应用。',
    keywords: ['罗尔定理', '拉格朗日中值定理', '柯西中值定理', '单调性'],
  },
  {
    id: 'kp_indef',
    title: '不定积分',
    summary: '原函数、换元积分法、分部积分法与简单有理函数积分。',
    keywords: ['原函数', '换元积分', '分部积分'],
  },
  {
    id: 'kp_def',
    title: '定积分',
    summary: '定积分定义、牛顿-莱布尼茨公式、定积分换元与分部、面积应用。',
    keywords: ['定积分', '牛顿-莱布尼茨', '面积'],
  },
];

export const SAMPLE_CONTRACT: ExamContract = {
  totalScore: 100,
  durationMinutes: 60,
  questionTypes: [
    { type: 'single', count: 4, scoreEach: 10 },
    { type: 'short', count: 2, scoreEach: 30 },
  ],
  difficulty: { easy: 30, medium: 50, hard: 20 },
  coverage: [
    { kpId: 'kp_limits', minCount: 1 },
    { kpId: 'kp_derivatives', minCount: 1 },
    { kpId: 'kp_mvt', minCount: 1 },
    { kpId: 'kp_indef', minCount: 1 },
    { kpId: 'kp_def', minCount: 1 },
  ],
  excludedKpIds: [],
  focusKpIds: ['kp_limits', 'kp_derivatives'],
  styleNotes: '题干简洁、计算量适中；选择题四个选项；简答题写出关键步骤；公式统一用 LaTeX。',
};

export const SAMPLE_INTENT =
  '出一份 100 分的期中模拟卷：单选题 4 道，每题 10 分；简答题 2 道，每题 30 分。覆盖全部 5 个知识点，难度按基础 30%、中等 50%、拔高 20% 分布；重点考查「极限与连续」和「导数与微分」，不要出现超纲的级数内容。';

export const SAMPLE_QUESTIONS: SampleQuestion[] = [
  {
    kpId: 'kp_limits',
    type: 'single',
    difficulty: 'easy',
    stem: String.raw`求极限 $\lim_{x \to 0}\frac{\sin 2x}{x}$ 的值。`,
    options: ['$0$', '$1$', '$2$', '$4$'],
    answer: 'C',
    explanation: String.raw`利用重要极限 $\lim_{u\to 0}\frac{\sin u}{u}=1$：$\lim_{x\to 0}\frac{\sin 2x}{x}=\lim_{x\to 0}2\cdot\frac{\sin 2x}{2x}=2$。`,
    rubric: '',
    estimatedMinutes: 1,
  },
  {
    kpId: 'kp_derivatives',
    type: 'single',
    difficulty: 'easy',
    stem: String.raw`设 $y=x e^x$，则 $y'(0)$ 等于（ ）。`,
    options: ['$0$', '$1$', '$2$', '$e$'],
    answer: 'B',
    explanation: String.raw`$y'=(x+1)e^x$，代入 $x=0$ 得 $1$。`,
    rubric: '',
    estimatedMinutes: 1,
  },
  {
    kpId: 'kp_mvt',
    type: 'single',
    difficulty: 'medium',
    stem: '下列条件中，不是罗尔定理必须具备的是（ ）。',
    options: [
      '在闭区间上连续',
      '在开区间内可导',
      '区间端点函数值相等',
      '在区间内导数处处不为零',
    ],
    answer: 'D',
    explanation:
      '罗尔定理要求闭区间连续、开区间可导、端点函数值相等；结论是存在一点导数为零，并不要求区间内导数处处不为零。',
    rubric: '',
    estimatedMinutes: 1,
  },
  {
    kpId: 'kp_indef',
    type: 'single',
    difficulty: 'medium',
    stem: String.raw`计算不定积分 $\int \frac{1}{1+x^2}\,dx$，结果为（ ）。`,
    options: [
      String.raw`$\arctan x+C$`,
      String.raw`$\ln(1+x^2)+C$`,
      String.raw`$\frac{1}{1+x^2}+C$`,
      String.raw`$-\arctan x+C$`,
    ],
    answer: 'A',
    explanation: String.raw`由基本积分公式 $\int \frac{1}{1+x^2}dx=\arctan x+C$。`,
    rubric: '',
    estimatedMinutes: 1,
  },
  {
    kpId: 'kp_def',
    type: 'short',
    difficulty: 'medium',
    stem: String.raw`计算定积分 $\int_0^1 (2x+1)\,dx$，并写出主要步骤。`,
    options: [],
    answer: String.raw`$2$`,
    explanation: String.raw`原函数为 $x^2+x$，由牛顿-莱布尼茨公式，$(1^2+1)-(0^2+0)=2$。`,
    rubric: String.raw`原函数求对（约 1/3）；上下限代入正确（约 1/3）；结果正确（约 1/3）。`,
    estimatedMinutes: 2,
  },
  {
    kpId: 'kp_limits',
    type: 'short',
    difficulty: 'hard',
    stem: String.raw`求极限 $\lim_{x\to 0}\frac{e^x-1-x}{x^2}$，并说明使用的关键方法。`,
    options: [],
    answer: String.raw`$\frac12$`,
    explanation: String.raw`用泰勒展开 $e^x=1+x+\frac{x^2}{2}+o(x^2)$，代入后极限为 $\frac12$。`,
    rubric: String.raw`关键方法正确（约 1/3）；展开到二阶或使用两次洛必达（约 1/3）；结果 $\frac12$（约 1/3）。`,
    estimatedMinutes: 3,
  },
  {
    kpId: 'kp_def',
    type: 'single',
    difficulty: 'medium',
    stem: String.raw`定积分 $\int_0^1 x^2\,dx$ 的值为（ ）。`,
    options: [String.raw`$\frac13$`, String.raw`$\frac12$`, String.raw`$\frac14$`, '$1$'],
    answer: 'A',
    explanation: String.raw`$\int_0^1 x^2\,dx=\left[\frac{x^3}{3}\right]_0^1=\frac13$。`,
    rubric: '',
    estimatedMinutes: 1,
  },
  {
    kpId: 'kp_derivatives',
    type: 'short',
    difficulty: 'medium',
    stem: String.raw`求函数 $f(x)=x^3-3x$ 的单调区间与极值。`,
    options: [],
    answer: String.raw`$f'(x)=3x^2-3=3(x-1)(x+1)$。当 $x<-1$ 或 $x>1$ 时 $f'(x)>0$，函数单调递增；当 $-1<x<1$ 时 $f'(x)<0$，函数单调递减。极大值 $f(-1)=2$，极小值 $f(1)=-2$。`,
    explanation: '由一阶导数符号判断单调性，再比较极值点两侧导数符号。',
    rubric: String.raw`求导正确（约 1/3）；单调区间正确（约 1/3）；极值正确（约 1/3）。`,
    estimatedMinutes: 3,
  },
  {
    kpId: 'kp_mvt',
    type: 'short',
    difficulty: 'medium',
    stem: String.raw`验证函数 $f(x)=x^2-x$ 在区间 $[0,1]$ 上满足罗尔定理，并求出定理中的 $\xi$。`,
    options: [],
    answer: String.raw`$f$ 在 $[0,1]$ 连续、在 $(0,1)$ 可导，且 $f(0)=f(1)=0$，满足罗尔定理。由 $f'(x)=2x-1=0$ 得 $\xi=\frac12$。`,
    explanation: String.raw`逐条验证罗尔定理的三条条件；求导后解出 $\xi$。`,
    rubric: String.raw`验证闭区间连续、开区间可导（约 1/3）；验证端点函数值相等（约 1/3）；求出 $\xi=\frac12$（约 1/3）。`,
    estimatedMinutes: 2,
  },
  {
    kpId: 'kp_indef',
    type: 'short',
    difficulty: 'medium',
    stem: String.raw`计算不定积分 $\int x e^x\,dx$。`,
    options: [],
    answer: String.raw`$(x-1)e^x+C$`,
    explanation: String.raw`分部积分：$\int x e^x\,dx=x e^x-\int e^x\,dx=(x-1)e^x+C$。`,
    rubric: String.raw`分部积分选择正确（约 1/3）；代入正确（约 1/3）；结果 $(x-1)e^x+C$（约 1/3）。`,
    estimatedMinutes: 2,
  },
];

/**
 * 演示题库按知识点/题型/难度做精确匹配；如果用户修改了契约导致没有完全匹配，
 * 就退化为同知识点、同题型的题目，保证 mock 模式仍能跑通。
 */
export function findSampleQuestion(
  slot: Pick<BlueprintSlot, 'kpId' | 'type' | 'difficulty'>,
  existingStems: string[] = [],
): SampleQuestion | undefined {
  const notUsed = SAMPLE_QUESTIONS.filter((q) => !existingStems.includes(q.stem));
  const pool = notUsed.length ? notUsed : SAMPLE_QUESTIONS;
  return (
    pool.find(
      (q) => q.kpId === slot.kpId && q.type === slot.type && q.difficulty === slot.difficulty,
    ) ??
    pool.find((q) => q.kpId === slot.kpId && q.type === slot.type)
  );
}
