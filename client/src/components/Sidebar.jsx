import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import BrandMark from './BrandMark';
import { LAYOUT_TRANSITION } from '../utils/motion';
import { NAV_ITEMS } from '../utils/nav';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

export default function Sidebar({ open, onNavigate, variant = 'full', onToggleRail }) {
  const reduce = usePrefersReducedMotion();
  const rail = variant === 'rail';
  const expanded = variant === 'expanded';

  return (
    <aside className={`sidebar${open ? ' open' : ''}${rail ? ' rail' : ''}${expanded ? ' rail expanded' : ''}`}>
      <div className="sidebar-brand">
        <BrandMark />
      </div>
      <nav className="nav-list" aria-label="Primary">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
            title={item.label}
            onClick={onNavigate}
          >
            {({ isActive }) => (
              <>
                {isActive ? (
                  <motion.span
                    className="nav-indicator"
                    layoutId="nav-indicator"
                    transition={reduce ? { duration: 0 } : LAYOUT_TRANSITION}
                  />
                ) : null}
                <item.icon size={16} stroke={1.6} />
                <span>{item.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
      {onToggleRail ? (
        <button
          type="button"
          className="rail-toggle"
          onClick={onToggleRail}
          aria-label={rail ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {rail ? <IconChevronRight size={18} /> : <IconChevronLeft size={18} />}
        </button>
      ) : null}
    </aside>
  );
}
