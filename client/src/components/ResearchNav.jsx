import { NavLink } from 'react-router-dom';

const LINKS = [
  { to: '/research', label: 'Search', end: true },
  { to: '/research/saved', label: 'Saved' },
  { to: '/research/statutes', label: 'Statutes' },
];

export default function ResearchNav() {
  return (
    <nav className="research-subnav" aria-label="Research">
      {LINKS.map((link) => (
        <NavLink
          key={link.to}
          to={link.to}
          end={link.end}
          className={({ isActive }) => `research-subnav-link${isActive ? ' active' : ''}`}
        >
          {link.label}
        </NavLink>
      ))}
    </nav>
  );
}
