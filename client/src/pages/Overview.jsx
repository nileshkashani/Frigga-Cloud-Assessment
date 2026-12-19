import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Activity, ChartNoAxesCombined, CircleDollarSign, ShieldCheck, Wallet } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { currentPeriod, money } from '../utils/format';
import { useLoad } from '../hooks/useLoad';
import { Empty, LoadState, PageHeading, PanelTitle } from '../components/ui';
import { BudgetBar, ExpenseLine, Metric } from '../components/dashboard/Metrics';

const colors = ['#5268d8', '#6c7de1', '#8e9bea', '#aeb8f0', '#cbd1f5', '#dce0f7'];

export function Overview() {
  const [period, setPeriod] = useState(currentPeriod());
  const { data, loading, error, reload } = useLoad(`/dashboard/summary?period=${period}`);
  const { data: insights } = useLoad(`/insights?period=${period}`);
  const monthLabel = new Date(`${period}-02T00:00:00`).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });
  return (
    <>
      <PageHeading
        eyebrow="OVERVIEW"
        title="Cloud cost overview"
        description={`Here's how your infrastructure spending looks for ${monthLabel}.`}
      >
        <label className="period-select">
          <span className="sr-only">Select month</span>
          <input type="month" value={period} onChange={(event) => setPeriod(event.target.value)} />
        </label>
      </PageHeading>
      <LoadState loading={loading} error={error} onRetry={reload}>
        {data && (
          <>
            <div className="metric-grid">
              <Metric
                label="Total spend"
                value={money(data.totalMinor, data.currency)}
                detail={`${data.expenseCount} expense records this month`}
                icon={CircleDollarSign}
                neutral
              />
              <Metric
                label="Month over month"
                value={`${data.changePercent > 0 ? '+' : ''}${data.changePercent}%`}
                detail={money(data.previousMinor, data.currency) + ' last month'}
                icon={Activity}
                trend={data.changePercent}
              />
              <Metric
                label="Budget used"
                value={
                  data.budgets.length
                    ? `${Math.max(...data.budgets.map((budget) => budget.utilization))}%`
                    : '—'
                }
                detail={
                  data.budgets.length
                    ? `${data.budgets.length} active ${data.budgets.length === 1 ? 'budget' : 'budgets'}`
                    : 'No budgets set for this month'
                }
                icon={Wallet}
                neutral
              />
              <Metric
                label="Month-end estimate"
                value={money(data.projectedMinor, data.currency)}
                detail="Based on average daily spend"
                icon={ChartNoAxesCombined}
                neutral
              />
            </div>
            <div className="dashboard-grid">
              <section className="panel trend-panel">
                <PanelTitle title="Spending trend" subtitle="Daily cost · current month" />
                <div className="chart-wrap trend-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.daily}>
                      <defs>
                        <linearGradient id="spendFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#5268d8" stopOpacity={0.14} />
                          <stop offset="95%" stopColor="#5268d8" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} stroke="#eff0f3" />
                      <XAxis
                        dataKey="day"
                        tickLine={false}
                        axisLine={false}
                        tick={{ fill: '#9a9eaa', fontSize: 11 }}
                        tickFormatter={(value) => (value % 5 === 1 || value === 1 ? value : '')}
                      />
                      <YAxis
                        tickLine={false}
                        axisLine={false}
                        tick={{ fill: '#9a9eaa', fontSize: 11 }}
                        tickFormatter={(value) => money(value, data.currency)}
                        width={64}
                      />
                      <Tooltip
                        formatter={(value) => money(value, data.currency)}
                        labelFormatter={(label) => `${monthLabel.split(' ')[0]} ${label}`}
                      />
                      <Area
                        type="monotone"
                        dataKey="amountMinor"
                        name="Spend"
                        stroke="#5268d8"
                        strokeWidth={2}
                        fill="url(#spendFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </section>
              <section className="panel breakdown-panel">
                <PanelTitle title="Spend by category" subtitle="Current month" />
                <div className="chart-wrap pie-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.byCategory}
                        dataKey="amountMinor"
                        nameKey="name"
                        innerRadius={61}
                        outerRadius={87}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {data.byCategory.map((entry, index) => (
                          <Cell key={entry.name} fill={colors[index % colors.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => money(value, data.currency)} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="legend-list">
                  {data.byCategory.length ? (
                    data.byCategory.slice(0, 5).map((entry, index) => (
                      <div className="legend-row" key={entry.name}>
                        <span>
                          <i style={{ background: colors[index % colors.length] }} />
                          {entry.name}
                        </span>
                        <strong>{money(entry.amountMinor, data.currency)}</strong>
                      </div>
                    ))
                  ) : (
                    <Empty text="Add expenses to see category breakdown." />
                  )}
                </div>
              </section>
              <section className="panel recent-panel">
                <PanelTitle
                  title="Recent expenses"
                  subtitle="Latest billing records"
                  action={
                    <NavLink to="/expenses" className="subtle-link">
                      View all <span>→</span>
                    </NavLink>
                  }
                />
                <div className="recent-list">
                  {data.recent.length ? (
                    data.recent.map((expense) => (
                      <ExpenseLine key={expense._id} expense={expense} currency={data.currency} />
                    ))
                  ) : (
                    <Empty text="Your recent expenses will show up here." />
                  )}
                </div>
              </section>
              <section className="panel alerts-panel">
                <PanelTitle
                  title="Budget status"
                  subtitle="Spending guardrails"
                  action={
                    <NavLink to="/budgets" className="subtle-link">
                      Manage budgets <span>→</span>
                    </NavLink>
                  }
                />
                {data.budgets.length ? (
                  <div className="budget-mini-list">
                    {data.budgets.map((budget) => (
                      <BudgetBar key={budget._id} budget={budget} currency={data.currency} />
                    ))}
                  </div>
                ) : (
                  <div className="callout empty-callout">
                    <span className="callout-icon">
                      <Wallet size={18} />
                    </span>
                    <div>
                      <strong>No budgets configured</strong>
                      <p>Set a monthly budget to get notified before costs climb.</p>
                      <NavLink to="/budgets">
                        Create a budget <span>→</span>
                      </NavLink>
                    </div>
                  </div>
                )}
                {insights?.anomalies?.length > 0 && (
                  <div className="anomaly-inline">
                    <span className="status-dot warning" />
                    <div>
                      <strong>Unusual spending detected</strong>
                      <p>{insights.anomalies[0].reason}</p>
                    </div>
                  </div>
                )}
              </section>
            </div>
            <div className="data-note">
              <ShieldCheck size={14} /> Data is calculated from your saved billing records. No live
              cloud account is connected.
            </div>
          </>
        )}
      </LoadState>
    </>
  );
}
