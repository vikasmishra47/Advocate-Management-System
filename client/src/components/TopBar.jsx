import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Link } from 'react-router-dom';
import { IconChevronDown, IconDots, IconLogout, IconPlus, IconSearch, IconSettings } from '@tabler/icons-react';
import { useAuth } from '../hooks/useAuth';
import { useApp } from '../context/AppContext';
import { PAGE_TITLES } from '../utils/constants';
import { modKeyLabel } from '../utils/keyboard';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { useBreakpoint } from '../hooks/useBreakpoint';
import StatusPill from './StatusPill';
import PrimaryButton from './PrimaryButton';
import TimerWidget from './TimerWidget';
import NotificationBell from './NotificationBell';

function initialsFromName(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function UserMenu({ user, logout, open, setOpen, menuRef }) {
  return (
    <div className="user-menu" ref={menuRef}>
      <button type="button" className="btn btn-ghost user-menu-btn" onClick={() => setOpen((v) => !v)}>
        <span className="user-avatar" aria-hidden="true">
          {initialsFromName(user?.name)}
        </span>
        <span className="user-name">{user?.name || 'Account'}</span>
        <IconChevronDown size={14} />
      </button>
      {open ? (
        <div className="user-menu-panel">
          <p>
            {user?.email}
            <br />
            {user?.role}
          </p>
          <Link to="/account" className="btn btn-ghost" onClick={() => setOpen(false)}>
            <IconSettings size={14} /> Account settings
          </Link>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setOpen(false);
              logout();
            }}
          >
            <IconLogout size={14} /> Log out
          </button>
        </div>
      ) : null}
    </div>
  );
}

export default function TopBar({ titleKey }) {
  const { user, logout } = useAuth();
  const { setNewCaseOpen, setCommandOpen } = useApp();
  const [open, setOpen] = useState(false);
  const [overflow, setOverflow] = useState(false);
  const ref = useRef(null);
  const overflowRef = useRef(null);
  const reduce = usePrefersReducedMotion();
  const { isMobile } = useBreakpoint();
  const { scrollY } = useScroll();
  const padTop = useTransform(scrollY, [0, 80], isMobile ? [12, 8] : [20, 10]);
  const padBottom = useTransform(scrollY, [0, 80], isMobile ? [10, 8] : [12, 8]);
  const blur = useTransform(scrollY, [0, 80], isMobile ? [0, 8] : [0, 16]);
  const bgAlpha = useTransform(scrollY, [0, 80], isMobile ? [0, 0.7] : [0, 0.82]);
  const filter = useTransform(blur, (v) => `blur(${v}px)`);
  const background = useTransform(bgAlpha, (v) => `rgba(20, 20, 19, ${v})`);

  useEffect(() => {
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
      if (overflowRef.current && !overflowRef.current.contains(e.target)) setOverflow(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('touchstart', onDoc);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('touchstart', onDoc);
    };
  }, []);

  const menu = (
    <UserMenu user={user} logout={logout} open={open} setOpen={setOpen} menuRef={ref} />
  );

  return (
    <motion.header
      className="topbar"
      style={
        reduce
          ? undefined
          : {
              paddingTop: padTop,
              paddingBottom: padBottom,
              backdropFilter: filter,
              WebkitBackdropFilter: filter,
              backgroundColor: background,
            }
      }
    >
      <div className="topbar-left">
        <h1 className="view-title">{PAGE_TITLES[titleKey] || 'Legal case management'}</h1>
      </div>
      <div className="topbar-actions">
        {isMobile ? (
          <>
            <button
              type="button"
              className="icon-btn"
              aria-label="Search"
              onClick={() => setCommandOpen(true)}
            >
              <IconSearch size={18} />
            </button>
            <div className="topbar-overflow" ref={overflowRef}>
              <button
                type="button"
                className="icon-btn"
                aria-label="More actions"
                aria-expanded={overflow}
                onClick={() => setOverflow((v) => !v)}
              >
                <IconDots size={18} />
              </button>
              {overflow ? (
                <div className="topbar-overflow-panel">
                  <NotificationBell />
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      setOverflow(false);
                      setNewCaseOpen(true);
                    }}
                  >
                    <IconPlus size={16} /> New case
                  </button>
                  <TimerWidget />
                  {menu}
                </div>
              ) : null}
            </div>
          </>
        ) : (
          <>
            <button type="button" className="cmd-trigger" onClick={() => setCommandOpen(true)}>
              <IconSearch size={14} />
              <span>Search</span>
              <kbd className="kbd">{modKeyLabel()}K</kbd>
            </button>
            <TimerWidget />
            <NotificationBell />
            <StatusPill>Secure encryption on</StatusPill>
            <PrimaryButton onClick={() => setNewCaseOpen(true)}>
              <IconPlus size={16} /> New case
            </PrimaryButton>
            {menu}
          </>
        )}
      </div>
    </motion.header>
  );
}
