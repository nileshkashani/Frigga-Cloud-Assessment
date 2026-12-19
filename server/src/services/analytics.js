export function percentChange(current, previous) {
  if (!previous) return current ? 100 : 0;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

export function projectMonthEnd(totalMinor, dayOfMonth, daysInMonth) {
  return dayOfMonth > 0 ? Math.round((totalMinor / dayOfMonth) * daysInMonth) : 0;
}

export function findAnomalies(dailyRows, { minBaselineMinor = 1000, increasePercent = 100 } = {}) {
  if (dailyRows.length < 4) return [];
  const rows = [...dailyRows].sort((a, b) => new Date(a.date) - new Date(b.date));
  const latest = rows.at(-1);
  const baselineRows = rows.slice(0, -1).slice(-7);
  const baseline = Math.round(
    baselineRows.reduce((sum, row) => sum + row.amountMinor, 0) / baselineRows.length,
  );
  if (baseline < minBaselineMinor || latest.amountMinor < baseline * (1 + increasePercent / 100))
    return [];
  return [
    {
      date: latest.date,
      currentMinor: latest.amountMinor,
      baselineMinor: baseline,
      increasePercent: Math.round((latest.amountMinor / baseline - 1) * 100),
      reason: `Daily spend is ${Math.round((latest.amountMinor / baseline - 1) * 100)}% above the preceding ${baselineRows.length}-day average.`,
    },
  ];
}
