/**
 * 用途：内页页头。统一面包屑、标题、说明和右侧操作区，
 * 让教师工作台、生成现场、学生端和学情报告保持同一套节奏。
 */
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export function PageHeader({
  backTo,
  backLabel = '返回工作台',
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  backTo?: string;
  backLabel?: string;
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="page-header">
      {backTo && (
        <Link to={backTo} className="back-link">
          <ArrowLeft size={15} />
          {backLabel}
        </Link>
      )}
      <div className="page-header-main">
        <div className="page-header-copy">
          {eyebrow && <span className="eyebrow">{eyebrow}</span>}
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {actions && <div className="page-actions no-print">{actions}</div>}
      </div>
    </div>
  );
}
