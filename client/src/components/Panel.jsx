import { motion } from 'framer-motion';
import { useSpotlight } from '../hooks/useSpotlight';
import { LAYOUT_TRANSITION } from '../utils/motion';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

export default function Panel({
  icon,
  title,
  children,
  className = '',
  bodyClassName = '',
  actions,
  size,
  accent,
  layoutId,
  spotlight = true,
}) {
  const spot = useSpotlight();
  const reduce = usePrefersReducedMotion();
  const classes = ['panel', size && `panel-${size}`, accent && `panel-accent-${accent}`, spotlight && 'spot-card', className]
    .filter(Boolean)
    .join(' ');
  const Tag = layoutId ? motion.section : 'section';

  return (
    <Tag
      className={classes}
      layoutId={layoutId}
      transition={reduce ? { duration: 0 } : LAYOUT_TRANSITION}
      onMouseMove={spotlight ? spot.onMouseMove : undefined}
      onMouseLeave={spotlight ? spot.onMouseLeave : undefined}
    >
      <header className="panel-header">
        <div className="panel-header-main">
          {icon ? <span className="panel-icon">{icon}</span> : null}
          <h2 className="panel-title">{title}</h2>
        </div>
        {actions ? <div className="panel-actions">{actions}</div> : null}
      </header>
      <div className={`panel-body ${bodyClassName}`.trim()}>{children}</div>
    </Tag>
  );
}
