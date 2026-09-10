export const EASE = [0.22, 1, 0.36, 1];

export const DURATION = {
  fast: 0.15,
  morph: 0.3,
  toast: 0.38,
};

export const SPRING = { type: 'spring', stiffness: 420, damping: 34, mass: 0.8 };

export const LAYOUT_TRANSITION = { duration: DURATION.morph, ease: EASE };

export const MAGNET_SPRING = { stiffness: 280, damping: 22, mass: 0.4 };

export const RECHARTS_EASING = 'ease-out';
export const RECHARTS_DURATION = 700;

export const AUTH_EASE = EASE;
export const AUTH_PARALLAX_SPRING = { stiffness: 40, damping: 22, mass: 0.8 };
export const AUTH_BLOB = { duration: 18, ease: 'easeInOut', repeat: Infinity };
export const AUTH_PROOF_MS = 4000;
