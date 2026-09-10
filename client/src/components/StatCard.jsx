import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { IconArrowDownRight, IconArrowUpRight } from '@tabler/icons-react';
import Sparkline from './Sparkline';
import { useSpotlight } from '../hooks/useSpotlight';
import { LAYOUT_TRANSITION } from '../utils/motion';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

const MotionLink = motion(Link);
const MotionButton = motion.button;
const MotionDiv = motion.div;

export default function StatCard({ label, value, onClick, to, as: Comp, trend, sparkline, layoutId }) {
  const reduce = usePrefersReducedMotion();
  const spot = useSpotlight();
  const isLink = Boolean(Comp === Link || to);
  const Tag = isLink ? MotionLink : onClick ? MotionButton : MotionDiv;
  const extra = isLink ? { to } : onClick ? { type: 'button' } : {};
  const delta = trend?.delta;
  const showTrend = Number.isFinite(delta) && delta !== 0;

  return (
    <Tag
      className={`stat-card spot-card${onClick || to || isLink ? ' clickable' : ''}`}
      onClick={onClick}
      layoutId={layoutId}
      transition={reduce ? { duration: 0 } : LAYOUT_TRANSITION}
      onMouseMove={spot.onMouseMove}
      onMouseLeave={spot.onMouseLeave}
      {...extra}
    >
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
      <div className="stat-meta">
        {showTrend ? (
          <span className={`stat-trend ${delta > 0 ? 'up' : 'down'}`}>
            {delta > 0 ? <IconArrowUpRight size={12} /> : <IconArrowDownRight size={12} />}
            {delta > 0 ? '+' : ''}
            {delta} this week
          </span>
        ) : (
          <span className="stat-trend flat" />
        )}
        {sparkline?.length ? <Sparkline values={sparkline} /> : null}
      </div>
    </Tag>
  );
}
