/**
 * 用途：把题干/选项/解析中的 $...$ 与 $$...$$ 渲染成 KaTeX。
 * 服务端已经校验过 LaTeX；这里再做一次容错，避免一条坏公式拖垮整页。
 */
import katex from 'katex';
import type { ReactNode } from 'react';

export function MathText({ text, className }: { text: string; className?: string }) {
  const value = String(text ?? '');
  const regex = /\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g;
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let key = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(value)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(<span key={`text-${key++}`}>{value.slice(lastIndex, match.index)}</span>);
    }
    const displayMode = match[1] !== undefined;
    const tex = match[1] ?? match[2] ?? '';
    let html = '';
    try {
      html = katex.renderToString(tex, {
        displayMode,
        throwOnError: false,
        strict: 'ignore',
      });
    } catch {
      html = tex;
    }
    nodes.push(
      <span
        key={`math-${key++}`}
        className={displayMode ? 'math-block' : 'math-inline'}
        dangerouslySetInnerHTML={{ __html: html }}
      />,
    );
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < value.length) {
    nodes.push(<span key={`text-${key++}`}>{value.slice(lastIndex)}</span>);
  }

  return <span className={className}>{nodes}</span>;
}
