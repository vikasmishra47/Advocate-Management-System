import { IconShieldCheck } from '@tabler/icons-react';

export default function BrandMark({ size = 18, className = '' }) {
  return (
    <div className={`brand-lockup ${className}`.trim()}>
      <IconShieldCheck size={size} stroke={1.8} aria-hidden="true" />
      <span className="brand-mark">
        Legal<span className="brand-mark-accent">Help</span>
      </span>
    </div>
  );
}
