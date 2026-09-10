export default function ReferenceCard({ icon, title, subtitle, onClick }) {
  return (
    <button type="button" className="template-card reference-card" onClick={onClick}>
      <span className="card-icon">{icon}</span>
      <span className="card-copy">
        <span className="card-title">{title}</span>
        <span className="card-sub">{subtitle}</span>
        <span className="card-hint">View reference</span>
      </span>
    </button>
  );
}
