import { useEffect, useRef } from 'react';

export function AmbientWaves() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let width = window.innerWidth;
    let height = window.innerHeight;
    let pointerRatioY = 0.5;
    let rafId = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (now: number) => {
      ctx.clearRect(0, 0, width, height);
      const t = now * 0.00055;
      const scrollPhase = window.scrollY * 0.0012;
      const baseCenterY = height * (0.34 + (pointerRatioY - 0.5) * 0.12);

      for (let line = 0; line < 4; line += 1) {
        const amp = 22 + line * 11;
        const freq = 0.0022 + line * 0.00045;
        const phase = t * (0.8 + line * 0.18) + scrollPhase + line * 1.1;
        const yOffset = baseCenterY + (line - 1.5) * 34;

        ctx.beginPath();
        for (let x = 0; x <= width; x += 28) {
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

      rafId = requestAnimationFrame(draw);
    };

    const onMove = (e: PointerEvent) => {
      pointerRatioY = e.clientY / Math.max(1, height);
    };

    resize();
    rafId = requestAnimationFrame(draw);
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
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
