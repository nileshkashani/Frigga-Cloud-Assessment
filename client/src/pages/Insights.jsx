import { useState } from 'react';
import { Activity, Boxes, Cloud, Wallet } from 'lucide-react';
import { currentPeriod, money } from '../utils/format';
import { useLoad } from '../hooks/useLoad';
import { Empty, LoadState, PageHeading, PanelTitle } from '../components/ui';
import { InsightCard } from '../components/insights/InsightCard';

export function Insights({ user }) {
  const [period, setPeriod] = useState(currentPeriod());
  const { data, loading, error, reload } = useLoad(`/insights?period=${period}`);
  const { data: dashboard } = useLoad(`/dashboard/summary?period=${period}`);
  return (
    <>
      <PageHeading
        eyebrow="SPEND ANALYSIS"
        title="Cost insights"
        description="Useful patterns from the billing records you have saved."
      >
        <label className="period-select">
          <span className="sr-only">Select month</span>
          <input type="month" value={period} onChange={(event) => setPeriod(event.target.value)} />
        </label>
      </PageHeading>
      <LoadState loading={loading} error={error} onRetry={reload}>
        {data && dashboard && (
          <>
            <div className="insight-cards">
              <InsightCard
                icon={Boxes}
                label="Top spending category"
                value={dashboard.byCategory[0]?.name || 'Not enough data'}
                detail={
                  dashboard.byCategory[0]
                    ? money(dashboard.byCategory[0].amountMinor, user.defaultCurrency) +
                      ' this month'
                    : 'Add expense records to compare categories.'
                }
              />
              <InsightCard
                icon={Cloud}
                label="Top cloud provider"
                value={dashboard.byProvider[0]?.name || 'Not enough data'}
                detail={
                  dashboard.byProvider[0]
                    ? money(dashboard.byProvider[0].amountMinor, user.defaultCurrency) +
                      ' this month'
                    : 'Provider mix appears when you add expenses.'
                }
              />
              <InsightCard
                icon={Activity}
                label="Development & staging"
                value={money(data.developmentStagingMinor, user.defaultCurrency)}
                detail="Combined recorded spend in non-production environments."
              />
            </div>
            <section className="panel insights-panel">
              <PanelTitle
                title="Spending observations"
                subtitle={`Data-backed signals for ${period}`}
              />
              {data.anomalies.length ? (
                data.anomalies.map((finding, index) => (
                  <div className="finding" key={`${finding.date}-${index}`}>
                    <span className="finding-icon warning-icon">
                      <Activity size={17} />
                    </span>
                    <div>
                      <strong>Daily spending spike · {finding.date}</strong>
                      <p>
                        {finding.reason} Current spend{' '}
                        {money(finding.currentMinor, user.defaultCurrency)}; baseline{' '}
                        {money(finding.baselineMinor, user.defaultCurrency)}.
                      </p>
                    </div>
                    <span className="finding-badge">Review</span>
                  </div>
                ))
              ) : (
                <Empty text="No significant spending spikes detected. The detector needs at least four days of data and a 100% increase above a minimum baseline." />
              )}
              {data.budgets
                .filter(
                  (budget) =>
                    dashboard.budgets.find((item) => item._id === budget._id)?.alert !== 'good',
                )
                .map((budget) => (
                  <div className="finding" key={budget._id}>
                    <span className="finding-icon warning-icon">
                      <Wallet size={17} />
                    </span>
                    <div>
                      <strong>{budget.scope} budget is approaching its limit</strong>
                      <p>
                        Recorded usage is{' '}
                        {dashboard.budgets.find((item) => item._id === budget._id)?.utilization}% of
                        the monthly limit.
                      </p>
                    </div>
                    <span className="finding-badge">Budget</span>
                  </div>
                ))}
              <div className="method-note">
                <strong>How anomalies work</strong>
                <p>
                  CloudCost compares the latest daily total against the average of up to seven
                  preceding days. It flags increases of at least 100% when the baseline is at least{' '}
                  {money(1000, user.defaultCurrency)}. This deterministic rule is a review signal,
                  not a prediction or machine learning model.
                </p>
              </div>
            </section>
          </>
        )}
      </LoadState>
    </>
  );
}
