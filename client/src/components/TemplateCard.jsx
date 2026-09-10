export default function TemplateCard({ icon, title, subtitle, onClick }) {
  return (
    <button type="button" className="template-card" onClick={onClick}>
      <span className="card-icon">{icon}</span>
      <span className="card-copy">
        <span className="card-title">{title}</span>
        <span className="card-sub">{subtitle}</span>
      </span>
    </button>
  );
}
