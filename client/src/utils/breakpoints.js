/** Shared viewport scale — keep CSS media queries in sync with these values. */
export const BP = {
  tablet: 640,
  desktop: 1024,
  wide: 1440,
};

export const MQ = {
  /** Phones: bottom tab bar, stacked cards, sheets */
  ltTablet: `(max-width: ${BP.tablet - 1}px)`,
  gteTablet: `(min-width: ${BP.tablet}px)`,
  /** Tablets including iPad landscape (1024): icon rail */
  tablet: `(min-width: ${BP.tablet}px) and (max-width: ${BP.desktop}px)`,
  ltDesktop: `(max-width: ${BP.desktop}px)`,
  gteDesktop: `(min-width: ${BP.desktop + 1}px)`,
  desktop: `(min-width: ${BP.desktop + 1}px) and (max-width: ${BP.wide - 1}px)`,
  /** Full bento multi-column */
  wide: `(min-width: ${BP.wide}px)`,
};
