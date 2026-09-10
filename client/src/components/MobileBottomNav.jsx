import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { IconDots } from '@tabler/icons-react';
import { LAYOUT_TRANSITION } from '../utils/motion';
import { isNavItemActive, isPrimaryPath, PRIMARY_TABS } from '../utils/nav';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

export default function MobileBottomNav({ moreOpen, onMore }) {
  const reduce = usePrefersReducedMotion();
  const { pathname } = useLocation();
  const moreActive = moreOpen || !isPrimaryPath(pathname);

  return (
    <nav className="mobile-tabbar" aria-label="Primary">
      {PRIMARY_TABS.map((item) => {
        const active = !moreOpen && isNavItemActive(pathname, item);
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={`mobile-tab${active ? ' active' : ''}`}
            onClick={() => moreOpen && onMore(false)}
          >
            {active ? (
              <motion.span
                className="mobile-tab-indicator"
                layoutId="mobile-nav-indicator"
                transition={reduce ? { duration: 0 } : LAYOUT_TRANSITION}
              />
            ) : null}
            <item.icon size={20} stroke={1.6} />
            <span>{item.label.replace('My ', '')}</span>
          </NavLink>
        );
      })}
      <button
        type="button"
        className={`mobile-tab${moreActive ? ' active' : ''}`}
        aria-expanded={moreOpen}
        aria-controls="more-nav-sheet"
        onClick={() => onMore(!moreOpen)}
      >
        {moreActive ? (
          <motion.span
            className="mobile-tab-indicator"
            layoutId="mobile-nav-indicator"
            transition={reduce ? { duration: 0 } : LAYOUT_TRANSITION}
          />
        ) : null}
        <IconDots size={20} stroke={1.6} />
        <span>More</span>
      </button>
    </nav>
  );
}
