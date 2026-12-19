export const money = (minor, currency = 'USD') =>
  new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format((minor || 0) / 100);
export const currentPeriod = () => new Date().toISOString().slice(0, 7);
