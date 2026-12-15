/**
 * Runtime device capability helpers used to adapt touch scrolling, WebGL FBO
 * passes, and compositor effects without degrading desktop hardware rendering.
 */

export function isCoarsePointerDevice(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia?.('(pointer: coarse)').matches) return true;
  return navigator.maxTouchPoints > 0 && window.innerWidth < 1024;
}

export function isConstrainedMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.innerWidth < 768) return true;
  if (isCoarsePointerDevice() && (navigator.hardwareConcurrency || 8) <= 6) return true;
  return false;
}
