import { IconFileText, IconLock, IconScale, IconShieldHeart } from '@tabler/icons-react';

const BADGES = [
  { label: 'Secure Access', Icon: IconLock },
  { label: 'Role-Based Permissions', Icon: IconShieldHeart },
  { label: 'Indian Court Workflows', Icon: IconScale },
  { label: 'Organized Case Records', Icon: IconFileText },
];

export default function AuthTrustBadges() {
  return (
    <div className="auth-trust-block">
      <p className="auth-trust-kicker">Built for modern Indian legal practice</p>
      <ul className="auth-trust">
        {BADGES.map(({ label, Icon }) => (
          <li key={label} className="status-pill auth-trust-badge">
            <Icon size={12} stroke={1.7} aria-hidden="true" />
            <span>{label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
