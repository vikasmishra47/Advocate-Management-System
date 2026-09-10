import { useEffect, useMemo, useState } from 'react';
import { IconKey, IconUser } from '@tabler/icons-react';
import Panel from '../components/Panel';
import Spinner from '../components/Spinner';
import PrimaryButton from '../components/PrimaryButton';
import FloatingField from '../components/auth/FloatingField';
import PasswordStrengthBar from '../components/auth/PasswordStrengthBar';
import PasswordRequirements from '../components/auth/PasswordRequirements';
import { useAuth } from '../hooks/useAuth';
import { useApp } from '../context/AppContext';
import * as userService from '../services/userService';
import { setLoginNotice } from '../services/authService';
import { changePasswordRules, profileRules, validateFields } from '../utils/validators';

export default function AccountSettingsPage() {
  const { user, applyUser, logout } = useAuth();
  const { addToast } = useApp();
  const [profile, setProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
    firmName: user?.firmName || '',
    currentPassword: '',
  });
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [profileErrors, setProfileErrors] = useState({});
  const [passwordErrors, setPasswordErrors] = useState({});
  const [profileBanner, setProfileBanner] = useState('');
  const [passwordBanner, setPasswordBanner] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const originalEmail = user?.email || '';
  const emailChanging = useMemo(
    () => profile.email.trim().toLowerCase() !== String(originalEmail).toLowerCase(),
    [profile.email, originalEmail]
  );

  useEffect(() => {
    let cancelled = false;
    userService
      .getMe()
      .then((data) => {
        if (cancelled) return;
        setProfile({
          name: data.name || '',
          email: data.email || '',
          firmName: data.firmName || '',
          currentPassword: '',
        });
      })
      .catch((err) => {
        if (!cancelled) setProfileBanner(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function setProfileField(name, value) {
    setProfile((f) => ({ ...f, [name]: value }));
    setProfileBanner('');
  }

  function setPasswordField(name, value) {
    setPasswords((f) => ({ ...f, [name]: value }));
    setPasswordBanner('');
  }

  async function saveProfile(e) {
    e.preventDefault();
    const rules = { ...profileRules };
    if (emailChanging) {
      rules.currentPassword = (v) => (!v ? 'Current password is required to change email' : '');
    }
    const next = validateFields(profile, rules);
    setProfileErrors(next);
    if (Object.keys(next).length) return;

    setSavingProfile(true);
    try {
      const payload = {
        name: profile.name,
        email: profile.email,
        firmName: profile.firmName,
      };
      if (emailChanging) payload.currentPassword = profile.currentPassword;
      const data = await userService.updateMe(payload);
      applyUser(data);
      setProfile((f) => ({ ...f, currentPassword: '' }));
      addToast('Profile updated', 'success');
    } catch (err) {
      const message = err.status === 401 ? 'Current password is incorrect' : err.message;
      setProfileBanner(message);
      addToast(message, 'error');
    } finally {
      setSavingProfile(false);
    }
  }

  async function savePassword(e) {
    e.preventDefault();
    const next = validateFields(passwords, changePasswordRules);
    setPasswordErrors(next);
    if (Object.keys(next).length) return;

    setSavingPassword(true);
    try {
      await userService.changePassword(passwords);
      addToast('Password updated', 'success');
      setLoginNotice('Your password was updated — please sign in again');
      logout();
    } catch (err) {
      const message = err.status === 401 ? 'Current password is incorrect' : err.message;
      setPasswordBanner(message);
      addToast(message, 'error');
      setSavingPassword(false);
    }
  }

  if (loading) return <Spinner />;

  return (
    <>
      <div className="section-header">
        <h2 className="section-title">Account settings</h2>
      </div>
      <p className="caveat">Update your profile and password here. Demo seed credentials are only a starting point.</p>
      <div className="account-grid">
        <Panel icon={<IconUser size={16} />} title="Profile">
          <form className="account-form" onSubmit={saveProfile} noValidate>
            {profileBanner ? (
              <p className="auth-banner-error" role="alert">
                {profileBanner}
              </p>
            ) : null}
            <FloatingField
              stacked
              label="Name"
              name="name"
              autoComplete="name"
              value={profile.name}
              error={profileErrors.name}
              disabled={savingProfile}
              onChange={(e) => setProfileField('name', e.target.value)}
            />
            <FloatingField
              stacked
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              value={profile.email}
              error={profileErrors.email}
              disabled={savingProfile}
              onChange={(e) => setProfileField('email', e.target.value)}
            />
            <FloatingField
              stacked
              label="Firm name"
              name="firmName"
              autoComplete="organization"
              value={profile.firmName}
              error={profileErrors.firmName}
              disabled={savingProfile}
              onChange={(e) => setProfileField('firmName', e.target.value)}
            />
            {emailChanging ? (
              <FloatingField
                stacked
                label="Current password"
                name="currentPassword"
                passwordToggle
                autoComplete="current-password"
                value={profile.currentPassword}
                error={profileErrors.currentPassword}
                disabled={savingProfile}
                hint="Required because email is part of your login."
                onChange={(e) => setProfileField('currentPassword', e.target.value)}
              />
            ) : null}
            <PrimaryButton type="submit" disabled={savingProfile}>
              {savingProfile ? 'Saving…' : 'Save changes'}
            </PrimaryButton>
          </form>
        </Panel>

        <Panel icon={<IconKey size={16} />} title="Change password">
          <form className="account-form" onSubmit={savePassword} noValidate>
            {passwordBanner ? (
              <p className="auth-banner-error" role="alert">
                {passwordBanner}
              </p>
            ) : null}
            <FloatingField
              stacked
              label="Current password"
              name="currentPassword"
              passwordToggle
              autoComplete="current-password"
              value={passwords.currentPassword}
              error={passwordErrors.currentPassword}
              disabled={savingPassword}
              onChange={(e) => setPasswordField('currentPassword', e.target.value)}
            />
            <FloatingField
              stacked
              label="New password"
              name="newPassword"
              passwordToggle
              autoComplete="new-password"
              value={passwords.newPassword}
              error={passwordErrors.newPassword}
              disabled={savingPassword}
              onChange={(e) => setPasswordField('newPassword', e.target.value)}
            />
            <PasswordStrengthBar password={passwords.newPassword} />
            <PasswordRequirements password={passwords.newPassword} />
            <FloatingField
              stacked
              label="Confirm new password"
              name="confirmNewPassword"
              passwordToggle
              autoComplete="new-password"
              value={passwords.confirmNewPassword}
              error={passwordErrors.confirmNewPassword}
              disabled={savingPassword}
              onChange={(e) => setPasswordField('confirmNewPassword', e.target.value)}
            />
            <PrimaryButton type="submit" disabled={savingPassword}>
              {savingPassword ? 'Updating…' : 'Update password'}
            </PrimaryButton>
          </form>
        </Panel>
      </div>
    </>
  );
}
