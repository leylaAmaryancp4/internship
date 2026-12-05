import { ArrowUp } from 'lucide-react';

export default function StatCard({ label, value, icon, detail, tone }) {
  return (
    <article className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <span className={`stat-icon ${tone}`}>{icon}</span>
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-detail">
        {tone === 'green' && value > 0 ? (
          <span className="trend-up">
            <ArrowUp size={12} /> Live
          </span>
        ) : null}
        {detail}
      </div>
    </article>
  );
}
