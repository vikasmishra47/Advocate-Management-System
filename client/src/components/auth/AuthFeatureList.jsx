import {
  IconBell,
  IconBriefcase,
  IconCalendar,
  IconFileText,
  IconSearch,
  IconUsers,
} from '@tabler/icons-react';

const FEATURES = [
  { title: 'Case Management', Icon: IconBriefcase },
  { title: 'Hearing & Court Tracking', Icon: IconCalendar },
  { title: 'Client Management', Icon: IconUsers },
  { title: 'Document & Draft Management', Icon: IconFileText },
  { title: 'Legal Research', Icon: IconSearch },
  { title: 'Reminders & Important Dates', Icon: IconBell },
];

export default function AuthFeatureList() {
  return (
    <ul className="auth-features">
      {FEATURES.map(({ title, Icon }) => (
        <li key={title} className="auth-feature-item">
          <div className="auth-feature">
            <span className="auth-feature-icon" aria-hidden="true">
              <Icon size={16} stroke={1.6} />
            </span>
            <p className="auth-feature-title">{title}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
