export function InsightCard({ icon: Icon, label, value, detail }) {
  return (
    <article className="panel insight-card">
      <span className="insight-icon">
        <Icon size={17} />
      </span>
      <span className="eyebrow">{label}</span>
      <strong>{value}</strong>
      <p>{detail}</p>
    </article>
  );
}
