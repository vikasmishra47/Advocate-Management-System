export default function FormField({ label, htmlFor, hint, error, badge, children }) {
  return (
    <label className="field" htmlFor={htmlFor}>
      {label || badge ? (
        <span className="field-label-row">
          {label ? <span className="field-label">{label}</span> : null}
          {badge}
        </span>
      ) : null}
      {children}
      {error ? <span className="field-error">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  );
}
