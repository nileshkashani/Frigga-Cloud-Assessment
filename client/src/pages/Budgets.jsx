import { useState } from 'react';
import { Plus, ShieldCheck, Wallet } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { messageFor } from '../services/api';
import { money, currentPeriod } from '../utils/format';
import { useLoad } from '../hooks/useLoad';
import { LoadState, PageHeading } from '../components/ui';
import { BudgetDialog } from '../components/budgets/BudgetDialog';

export function Budgets({ user }) {
  const [period, setPeriod] = useState(currentPeriod());
  const [dialog, setDialog] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const { data, loading, error, reload } = useLoad(`/budgets?period=${period}&refresh=${refresh}`);
  const remove = async (budget) => {
    if (!window.confirm(`Delete the ${budget.scope} budget for ${period}?`)) return;
    try {
      await api.delete(`/budgets/${budget._id}`);
      toast.success('Budget deleted');
      setRefresh((v) => v + 1);
    } catch (failure) {
      toast.error(messageFor(failure));
    }
  };
  return (
    <>
      <PageHeading
        eyebrow="SPENDING GUARDRAILS"
        title="Budgets"
        description="Set monthly limits and see how actual spending compares."
      >
        <label className="period-select">
          <span className="sr-only">Select month</span>
          <input type="month" value={period} onChange={(event) => setPeriod(event.target.value)} />
        </label>
        <button className="button primary" onClick={() => setDialog(true)}>
          <Plus size={16} /> New budget
        </button>
      </PageHeading>
      <LoadState loading={loading} error={error} onRetry={reload}>
        <div className="budget-grid">
          {data?.budgets.map((budget) => (
            <article className="panel budget-card" key={budget._id}>
              <div className="budget-card-top">
                <span className="budget-scope-icon">
                  <Wallet size={17} />
                </span>
                <button className="text-button danger-text" onClick={() => remove(budget)}>
                  Delete
                </button>
              </div>
              <span className="eyebrow">
                {budget.scope === 'Overall' ? 'TOTAL CLOUD SPEND' : 'CATEGORY LIMIT'}
              </span>
              <h2>{budget.scope} budget</h2>
              <div className="budget-numbers">
                <strong>{money(budget.spentMinor, budget.currency)}</strong>
                <span>of {money(budget.amountMinor, budget.currency)}</span>
              </div>
              <div className="progress-track large">
                <span
                  className={
                    budget.alert === 'over'
                      ? 'critical'
                      : budget.alert === 'warning'
                        ? 'warning'
                        : ''
                  }
                  style={{ width: `${Math.min(budget.utilization, 100)}%` }}
                />
              </div>
              <div className="budget-card-foot">
                <Status status={budget.alert} />
                {budget.alert === 'over' ? (
                  <span>Over by {money(Math.abs(budget.remainingMinor), budget.currency)}</span>
                ) : (
                  <span>{money(budget.remainingMinor, budget.currency)} remaining</span>
                )}
              </div>
            </article>
          ))}
          {data?.budgets.length === 0 && (
            <div className="panel empty-panel">
              <span className="empty-mark">
                <Wallet size={20} />
              </span>
              <h2>No budgets for {period}</h2>
              <p>Start with an overall monthly cap or a limit for a specific category.</p>
              <button className="button primary" onClick={() => setDialog(true)}>
                <Plus size={16} /> Create first budget
              </button>
            </div>
          )}
        </div>
        {/* <div className="info-strip">
          <ShieldCheck size={16} />
          <span>
            Category budgets track a subset of spend and are shown separately. They do not add to or
            change the overall total.
          </span>
        </div> */}
      </LoadState>
      {dialog && (
        <BudgetDialog
          period={period}
          currency={user.defaultCurrency}
          onClose={() => setDialog(false)}
          onSaved={() => {
            setDialog(false);
            setRefresh((v) => v + 1);
          }}
        />
      )}
    </>
  );
}

export function Status({ status }) {
  return (
    <span className={`status-label ${status}`}>
      <i />
      {status === 'good' ? 'On track' : status === 'warning' ? 'Near limit' : 'Over budget'}
    </span>
  );
}
