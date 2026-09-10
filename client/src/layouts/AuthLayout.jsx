import { Outlet } from 'react-router-dom';
import AuthBrandPanel from '../components/auth/AuthBrandPanel';
import ToastStack from '../components/ToastStack';
import { PasswordResetProvider } from '../context/PasswordResetContext';
import { useBreakpoint } from '../hooks/useBreakpoint';

export default function AuthLayout() {
  const { isDesktop } = useBreakpoint();

  return (
    <PasswordResetProvider>
      <div className="auth-split">
        <AuthBrandPanel compact={!isDesktop} />
        <section className="auth-form-panel">
          <div className="auth-form-card">
            <Outlet />
          </div>
        </section>
        <ToastStack />
      </div>
    </PasswordResetProvider>
  );
}
