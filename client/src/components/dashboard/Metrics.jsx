import { ArrowDownRight, ArrowUpRight, Database } from 'lucide-react';
import { money } from '../../utils/format';

export function Metric({ label, value, detail, icon: Icon, trend, neutral }) {
  return (
    <article className="metric">
      <div className="metric-top">
        <span>{label}</span>
        <span className="metric-icon">
          <Icon size={17} />
        </span>
      </div>
      <strong className="metric-value">{value}</strong>
      <div
        className={`metric-detail ${neutral ? 'neutral' : trend < 0 ? 'good' : trend > 0 ? 'bad' : ''}`}
      >
        {trend !== undefined &&
          (trend < 0 ? <ArrowDownRight size={14} /> : <ArrowUpRight size={14} />)}
        {detail}
      </div>
    </article>
  );
}

export function ExpenseLine({ expense, currency }) {
  return (
    <div className="expense-line">
      <span className="service-icon">
        <Database size={16} />
      </span>
      <span className="expense-main">
        <strong>{expense.serviceName}</strong>
        <small>
          {expense.provider} · {expense.category}
        </small>
      </span>
      <span className="expense-env">{expense.environment}</span>
      <strong className="expense-amount">{money(expense.amountMinor, expense.currency || currency)}</strong>
    </div>
  );
}

export function BudgetBar({ budget, currency }) {
  currency = budget.currency || currency;
  const ratio = Math.min(budget.utilization, 100);
  return (
    <div className="budget-mini">
      <div className="budget-label">
        <span>
          {budget.scope} <small>{budget.utilization}%</small>
        </span>
        <strong>
          {money(budget.spentMinor, currency)} <em>of {money(budget.amountMinor, currency)}</em>
        </strong>
      </div>
      <div className="progress-track">
        <span
          className={
            budget.alert === 'over' ? 'critical' : budget.alert === 'warning' ? 'warning' : ''
          }
          style={{ width: `${ratio}%` }}
        />
      </div>
    </div>
  );
}
