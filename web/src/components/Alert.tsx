/**
 * 用途：页面内的提示条。错误、提示、成功三种语气统一使用同一组件。
 */
import type { ReactNode } from 'react';
import { CheckCircle2, CircleAlert, Info } from 'lucide-react';

export function Alert({
  tone = 'note',
  title,
  issues,
  children,
}: {
  tone?: 'note' | 'success' | 'error';
  title?: string;
  issues?: string[];
  children?: ReactNode;
}) {
  const Icon = tone === 'error' ? CircleAlert : tone === 'success' ? CheckCircle2 : Info;
  return (
    <div className={`alert alert-${tone}`}>
      <Icon size={17} className="alert-icon" />
      <div className="alert-body">
        {title && <strong>{title}</strong>}
        {children}
        {!!issues?.length && (
          <ul className="issue-list">
            {issues.map((issue, index) => (
              <li key={`${issue}-${index}`}>{issue}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
