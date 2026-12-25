/**
 * 用途：按 docs/video-storyboard.md 的 7:50 节奏生成 video/subtitles.srt。
 * 这是“字幕底稿”，不是强制音轨；实际旁白时长不同时请在剪辑软件里整体平移/对齐。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputPath = path.join(repo, 'video', 'subtitles.srt');

const segments = [
  {
    start: 0,
    end: 25,
    text: '出卷最耗时的，不是打字。知识点覆盖、难度配比、总分对齐，全靠老师脑子里的一张表。题出完，学生只拿到一个分数；错在哪、接下来练什么，又要从头再来。题契 Intent2Exam，把命题的意图，写进一张可校验的契约。',
  },
  {
    start: 25,
    end: 90,
    text: '先不写题。左边是课程大纲，系统已经把它切成 5 个知识点。右边，我用一句话说清要考什么：100 分、60 分钟、4 道单选、2 道简答，覆盖 5 个知识点，难度 30、50、20。点「解析为契约」，这句话就变成可编辑的字段。这里要如实说明：右上角是「演示引擎」，它把示例意图映射成示例契约；设计上，真实模型模式用同一个接口解析任意大纲和意图。这次演示用演示引擎，保证评委无 Key 也能复现。不管哪种模式，契约都落到可编辑字段：总分、题型、分值、难度、覆盖、重点、排除。任何一项不自洽，自检亮红，生成按钮不会亮；校验通过，才轮到 AI 填内容。',
  },
  {
    start: 90,
    end: 165,
    text: '生成不是让模型随便写六道题。服务端先把契约编译成蓝图：6 个槽位，题型、分值、知识点、难度全部锁定；AI 只负责填内容。左边 01 到 06：单选 4 道、简答 2 道，难度 30/50/20 被编译成 2/3/1。运行记录通过 SSE 往前推：编译蓝图、逐题生成、单题校验、整卷校验。每生成一题就落盘；公式先过 KaTeX；失败会带原因重试，最多两次，一道题失败不会让整张卷子消失。整卷再查一遍：6 道题、100 分、覆盖完整、难度一致。通过，「发布试卷」才出现；不通过，发布接口直接拒绝。演示引擎下，题目来自内置示例题库，页面标「演示题库」；它不是真实大模型。真实模型模式换的是同一个 Provider 接口，蓝图和校验链不变。',
  },
  {
    start: 165,
    end: 235,
    text: '卷子发布后，进入学生端。不需要注册：演示学生填入 6 道示例作答，提交。54 分。客观题由规则确定性判分；简答题按 rubric 判分——演示引擎用内置的启发式规则，真实模型模式交给模型。全对 3 题、部分得分 2 题、未得分 1 题；最需要补的是微分中值定理 0%，掌握最好的是导数与微分 100%。报告把总分拆到知识点：定积分 40%、极限与连续 55%、不定积分 100%。点开逐题回看，学生的原话、参考答案、AI 反馈、错因标签都在。不是只给一个分数，而是告诉学生下一步补什么。这组示例作答在 E2E 里稳定得到 54 分，是整链回归基线。',
  },
  {
    start: 235,
    end: 300,
    text: '一位学生的数据不够看班级。点「补充演示班级」，系统补 3 份演示作答，界面明确标注「演示班级」，不伪装成真实学生数据。现在 4 份作答，平均 72.8 分，2 个薄弱知识点。学情解读点名：微分中值定理 50%、极限与连续 69%；掌握最好的是导数与微分 100%。下面这张热力图，按知识点乘学生展开；空白表示本次没考。老师能看到，是全班都弱，还是某几个人掉队。最后，点「AI 生成补偿卷」。系统按薄弱点重新编译契约：3 道题、100 分、30 分钟、2 个知识点；同样逐题生成、整卷校验。发布后，又回到学生端——命题、作答、学情、补偿，闭环完成。',
  },
  {
    start: 300,
    end: 312,
    text: '这两分半，是我和 AI 编程工具的真实协作录屏。已经修复的真实 Bug，我会在临时分支回退，重新走一遍；主线代码保留修复后的版本。',
  },
  {
    start: 312,
    end: 358,
    text: '第一条 Prompt，先锁结构。我让 AI 读 contract.ts，解释 30/50/20 在 6 道题里怎么变成 2/3/1，并找一个现有测试没覆盖的边界。它先讲清 floor 和余数排序；30/50/20 已经被测试覆盖，我就追问 33/33/34，让它先算、先别改代码。关键不是它答得快，而是每个结论都能回到函数和测试。',
  },
  {
    start: 358,
    end: 410,
    text: '第二条，是真正的 Bug。学生简答和参考答案完全一样，旧代码却只给 75%：它先看「有没有关键步骤关键词」，没有先判断完全相等。我在临时分支把入口的相等分支拿掉，AI 定位到 gradeWithHeuristic，给出最小修复。30 分题从 23 分回到 30 分；pnpm test 继续通过。注意，E2E 的 54 分是整链回归，这个 Bug 的直接回归是这条临时用例。',
  },
  {
    start: 410,
    end: 450,
    text: '第三条，回到验证。E2E 在「班级学情」卡住，Playwright 匹配到「返回班级学情」和「班级学情」两个链接。AI 判断这不是产品 Bug，而是测试选择器用了子串匹配，最小修复是 exact: true。再跑一次，ok: true，示例作答 54 分，console error 为 0，截图全部生成。',
  },
  {
    start: 450,
    end: 470,
    text: '题契 Intent2Exam：把意图写成契约，把契约编译成蓝图，把每一道题、每一次判分、每一个薄弱点，都放回证据里。契约先于生成，校验先于发布。',
  },
];

function splitText(text) {
  const sentences = text.split(/(?<=[。！？；])/).filter(Boolean);
  const chunks = [];
  for (const sentence of sentences) {
    const parts = sentence.length <= 40 ? [sentence] : sentence.split(/(?<=[，])/).filter(Boolean);
    for (const part of parts) {
      const last = chunks.length - 1;
      if (last >= 0 && chunks[last].length + part.length <= 40) {
        chunks[last] += part;
      } else {
        chunks.push(part);
      }
    }
  }
  return chunks;
}

function formatTime(seconds) {
  const ms = Math.round(seconds * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const milli = ms % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(milli).padStart(3, '0')}`;
}

const cues = [];
for (const segment of segments) {
  const chunks = splitText(segment.text).filter((chunk) => chunk.trim());
  const weights = chunks.map((chunk) => Math.max(1, chunk.replace(/[\s，。！？；：、,.!?;:]/g, '').length));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let cursor = segment.start;
  for (let i = 0; i < chunks.length; i += 1) {
    const duration = ((segment.end - segment.start) * weights[i]) / total;
    const end = i === chunks.length - 1 ? segment.end : cursor + duration;
    cues.push({ start: cursor, end, text: chunks[i].trim() });
    cursor = end;
  }
}

const srt = cues
  .map((cue, index) => `${index + 1}\n${formatTime(cue.start)} --> ${formatTime(cue.end)}\n${cue.text}\n`)
  .join('\n');
fs.writeFileSync(outputPath, srt, 'utf8');
console.log(`${outputPath} (${cues.length} cues)`);
