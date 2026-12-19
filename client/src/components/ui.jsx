import { Children, cloneElement, isValidElement } from 'react';
import { Boxes } from 'lucide-react';

export function Field({ label, error, children, className = '' }) {
  let labelledControl = false;
  const labelledChildren = Children.map(children, (child) => {
    if (!labelledControl && isValidElement(child) && ['input', 'select', 'textarea'].includes(child.type)) {
      labelledControl = true;
      return cloneElement(child, { 'aria-label': label });
    }
    return child;
  });

  return (
    <label className={`field ${className}`}>
      <span>{label}</span>
      {labelledChildren}
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}

export function PageHeading({ eyebrow, title, description, action, children }) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <div className="heading-actions">
        {children}
        {action}
      </div>
    </div>
  );
}

export function LoadState({ loading, error, onRetry, children }) {
  if (loading)
    return (
      <div className="loading-state">
        <div className="spinner" />
        <span>Loading your cloud costs…</span>
      </div>
    );
  if (error)
    return (
      <div className="error-state">
        <strong>Couldn’t load this data</strong>
        <span>{error}</span>
        <button className="button secondary" onClick={onRetry}>
          Try again
        </button>
      </div>
    );
  return children;
}

export function PanelTitle({ title, subtitle, action }) {
  return (
    <div className="panel-title">
      <div>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

export function Empty({ text }) {
  return (
    <div className="empty-state">
      <span className="empty-mark">
        <Boxes size={18} />
      </span>
      <span>{text}</span>
    </div>
  );
}
