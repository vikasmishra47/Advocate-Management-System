import { MQ } from '../utils/breakpoints';
import { useMediaQuery } from './useMediaQuery';

export function useBreakpoint() {
  const isMobile = useMediaQuery(MQ.ltTablet);
  const isTablet = useMediaQuery(MQ.tablet);
  const isDesktop = useMediaQuery(MQ.gteDesktop);
  const isWide = useMediaQuery(MQ.wide);
  return { isMobile, isTablet, isDesktop, isWide };
}

export function useFinePointer() {
  return useMediaQuery('(hover: hover) and (pointer: fine)');
}
