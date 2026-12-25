/**
 * 用途：试卷状态徽标。生成中、待发布、待复核、已发布使用同一套视觉语言。
 */
import type { Exam } from '../../../shared/types';
import { statusText } from '../utils';

export function StatusBadge({ status }: { status: Exam['status'] }) {
  return (
    <span className={`status-badge status-${status}`}>
      <span className="status-dot" />
      {statusText(status)}
    </span>
  );
}
