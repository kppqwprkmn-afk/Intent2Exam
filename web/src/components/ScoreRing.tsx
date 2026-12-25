/**
 * 用途：答题报告里的得分环。使用 conic-gradient 绘制，无图表库依赖。
 */
import type { CSSProperties } from 'react';

export function ScoreRing({
  score,
  max,
  label = '得分',
}: {
  score: number;
  max: number;
  label?: string;
}) {
  const percent = max > 0 ? Math.max(0, Math.min(100, (score / max) * 100)) : 0;
  const style = { '--ring-percent': `${percent}%` } as CSSProperties;
  return (
    <div className="score-ring" style={style}>
      <div className="score-ring-inner">
        <span className="score-ring-label">{label}</span>
        <strong>{score}</strong>
        <small>/ {max}</small>
      </div>
    </div>
  );
}
