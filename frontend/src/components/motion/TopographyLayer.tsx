import { useEffect, useRef } from 'react';

export interface TopographyLayerProps {
  className?: string;
}

export function TopographyLayer({ className = '' }: TopographyLayerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let width = canvas.parentElement?.clientWidth || 720;
    let height = canvas.parentElement?.clientHeight || 420;
    let phase = 0;
    let visible = false;
    let rafId = 0;
    let lastTs = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      width = Math.max(240, parent.clientWidth);
      height = Math.max(240, parent.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderContours();
    };

    const renderContours = () => {
      ctx.clearRect(0, 0, width, height);
      const rows = 14;
      const stepX = 16;

      for (let r = 0; r < rows; r += 1) {
        const yBase = ((r + 0.5) / rows) * height;
        const isMajor = r % 3 === 0;
        ctx.strokeStyle = isMajor ? 'rgba(200, 164, 110, 0.16)' : 'rgba(200, 164, 110, 0.065)';
        ctx.lineWidth = isMajor ? 1.1 : 0.7;
        ctx.beginPath();

        for (let x = 0; x <= width + stepX; x += stepX) {
          const elev =
            Math.sin(x * 0.0085 + phase + r * 0.48) * 14 +
            Math.cos(x * 0.017 - phase * 0.65 + r * 0.9) * 7;
          const py = yBase + elev;
          if (x === 0) ctx.moveTo(x, py);
          else ctx.lineTo(x, py);
        }
        ctx.stroke();
      }
    };

    const tick = (now: number) => {
      if (!visible || reduceMotion) {
        rafId = 0;
        return;
      }
      const dt = lastTs ? Math.min(0.05, (now - lastTs) / 1000) : 1 / 60;
      lastTs = now;
      phase += dt * 0.45;
      renderContours();
      rafId = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (visible && !reduceMotion && !rafId) {
          lastTs = 0;
          rafId = requestAnimationFrame(tick);
        }
      },
      { threshold: 0.05 },
    );

    observer.observe(canvas);
    window.addEventListener('resize', resize, { passive: true });
    resize();

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', resize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full opacity-80 ${className}`}
    />
  );
}
