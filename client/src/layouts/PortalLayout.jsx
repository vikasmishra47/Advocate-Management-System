import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import ToastStack from '../components/ToastStack';

export default function PortalLayout() {
  const { user, logout } = useAuth();
  return (
    <div className="portal-shell">
      <header className="portal-bar">
        <div className="portal-brand">Sharma and Associates</div>
        <nav>
          <NavLink to="/portal" end>
            Home
          </NavLink>
        </nav>
        <div className="portal-user">
          <span>{user?.name}</span>
          <button type="button" className="btn btn-ghost" onClick={logout}>
            Log out
          </button>
        </div>
      </header>
      <main className="portal-main">
        <Outlet />
      </main>
      <ToastStack />
    </div>
  );
}
