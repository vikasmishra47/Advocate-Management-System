import { motion } from 'framer-motion';
import { BADGE_VARIANTS } from '../utils/constants';
import { LAYOUT_TRANSITION } from '../utils/motion';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

export default function StatusBadge({ status, pulse, layoutId, variant: variantProp }) {
  const reduce = usePrefersReducedMotion();
  if (!status) return null;
  const variant = variantProp || BADGE_VARIANTS[status] || 'dim';
  const className = `badge badge-${variant}${pulse ? ' badge-pulse' : ''}`;
  if (layoutId) {
    return (
      <motion.span className={className} layoutId={layoutId} transition={reduce ? { duration: 0 } : LAYOUT_TRANSITION}>
        {status}
      </motion.span>
    );
  }
  return <span className={className}>{status}</span>;
}
