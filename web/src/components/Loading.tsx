/**
 * 用途：统一的加载态与错误态，避免每个页面各写一套“转圈 + 报错”。
 */
import { Link } from 'react-router-dom';
import { ArrowLeft, CircleAlert, Loader2 } from 'lucide-react';

export function PageLoading({ text = '正在读取…' }: { text?: string }) {
  return (
    <div className="page-loading">
      <Loader2 size={26} className="spin" />
      <span>{text}</span>
    </div>
  );
}

export function ErrorState({
  title = '页面没有加载成功',
  message,
  issues,
}: {
  title?: string;
  message: string;
  issues?: string[];
}) {
  return (
    <div className="error-state card">
      <div className="error-state-icon">
        <CircleAlert size={22} />
      </div>
      <div>
        <h2>{title}</h2>
        <p>{message}</p>
        {!!issues?.length && (
          <ul className="issue-list">
            {issues.map((issue, index) => (
              <li key={`${issue}-${index}`}>{issue}</li>
            ))}
          </ul>
        )}
        <Link to="/" className="text-link">
          <ArrowLeft size={15} />
          返回工作台
        </Link>
      </div>
    </div>
  );
}
