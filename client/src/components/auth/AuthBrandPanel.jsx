import { IconShieldCheck } from '@tabler/icons-react';
import AuthFeatureList from './AuthFeatureList';
import AuthTrustBadges from './AuthTrustBadges';
import loginBg from '../../assets/login-bg.jpg';

export default function AuthBrandPanel({ compact }) {
  return (
    <aside className={`auth-brand-panel${compact ? ' is-compact' : ''}`}>
      <div
        className="auth-brand-photo"
        style={{ backgroundImage: `url(${loginBg})` }}
        aria-hidden="true"
      />
      <div className="auth-brand-scrim" aria-hidden="true" />

      <div className="auth-brand-mark">
        <span className="auth-brand-icon" aria-hidden="true">
          <IconShieldCheck size={compact ? 16 : 18} stroke={1.6} />
        </span>
        <span className="auth-brand-wordmark">LegalHelp</span>
      </div>

      <div className="auth-brand-copy">
        <p className="auth-headline">
          <span className="auth-headline-line">Built for the desk.</span>
          <span className="auth-headline-line">Ready for the courtroom.</span>
        </p>
        <p className="auth-support">
          Everything advocates need to manage cases, clients, hearings, documents, and day-to-day
          legal work — all in one secure workspace.
        </p>
        <p className="auth-support auth-support-compact">Your legal workspace. One secure place.</p>
        <div className="auth-brand-desktop">
          <div className="auth-gold-rule" aria-hidden="true" />
          <p className="auth-section-label">YOUR PRACTICE, ORGANIZED.</p>
          <AuthFeatureList />
          <AuthTrustBadges />
        </div>
      </div>
    </aside>
  );
}
