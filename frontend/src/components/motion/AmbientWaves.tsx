import { useEffect, useRef } from 'react';
import { isCoarsePointerDevice } from '../../lib/deviceProfile';

export function AmbientWaves() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isTouchMobile = isCoarsePointerDevice() || window.innerWidth < 768;
    const dpr = Math.min(window.devicePixelRatio || 1, isTouchMobile ? 1 : 1.5);
    let width = window.innerWidth;
    let height = window.innerHeight;
    let sizedWidth = 0;
    let pointerRatioY = 0.5;
    let rafId = 0;

    const renderWaves = (now: number) => {
      ctx.clearRect(0, 0, width, height);
      const t = now * 0.00055;
      const scrollPhase = isTouchMobile ? 0 : window.scrollY * 0.0012;
      const baseCenterY = height * (0.34 + (pointerRatioY - 0.5) * 0.12);

      for (let line = 0; line < 4; line += 1) {
        const amp = 22 + line * 11;
        const freq = 0.0022 + line * 0.00045;
        const phase = t * (0.8 + line * 0.18) + scrollPhase + line * 1.1;
        const yOffset = baseCenterY + (line - 1.5) * 34;

        ctx.beginPath();
        const stepX = isTouchMobile ? 42 : 28;
        for (let x = 0; x <= width; x += stepX) {
          const y =
            yOffset +
            Math.sin(x * freq + phase) * amp +
            Math.cos(x * freq * 0.5 - phase * 0.7) * (amp * 0.4);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle =
          line % 2 === 0
            ? 'rgba(200, 164, 110, 0.065)'
            : 'rgba(242, 240, 236, 0.032)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    };

    const resize = () => {
      const nextW = window.innerWidth;
      const nextH = window.innerHeight;
      if (isTouchMobile && sizedWidth > 0 && Math.abs(nextW - sizedWidth) < 8) return;
      sizedWidth = nextW;
      width = nextW;
      height = nextH;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (isTouchMobile) {
        renderWaves(0);
      }
    };

    resize();

    if (isTouchMobile) {
      renderWaves(0);
      window.addEventListener('resize', resize, { passive: true });
      return () => {
        window.removeEventListener('resize', resize);
      };
    }

    const shouldRun = () => !document.hidden && window.scrollY <= height * 2.6;

    const draw = (now: number) => {
      rafId = 0;
      if (!shouldRun()) return;
      renderWaves(now);
      rafId = requestAnimationFrame(draw);
    };

    const ensureLoop = () => {
      if (!rafId && shouldRun()) {
        rafId = requestAnimationFrame(draw);
      }
    };

    const onMove = (e: PointerEvent) => {
      pointerRatioY = e.clientY / Math.max(1, height);
    };

    ensureLoop();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('scroll', ensureLoop, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('visibilitychange', ensureLoop);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', ensureLoop);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', ensureLoop);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 z-[2] h-full w-full"
    />
  );
}
