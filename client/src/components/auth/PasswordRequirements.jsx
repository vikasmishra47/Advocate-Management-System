import { passwordChecklist } from '../../utils/passwordStrength';

export default function PasswordRequirements({ password }) {
  const items = passwordChecklist(password);

  return (
    <ul className="auth-pw-reqs" aria-label="Password requirements">
      {items.map((item) => (
        <li key={item.id} className={item.met ? 'is-met' : ''}>
          <span className="auth-pw-req-mark" aria-hidden="true">
            {item.met ? '✓' : '○'}
          </span>
          {item.label}
        </li>
      ))}
    </ul>
  );
}
