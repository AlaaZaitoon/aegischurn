import { useEffect, useRef } from 'react';
import { isCoarsePointerDevice } from '../../lib/deviceProfile';

interface ClickPulse {
  x: number;
  y: number;
  startAt: number;
}

export function InteractiveDotGrid() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isTouchMobile = isCoarsePointerDevice() || window.innerWidth < 768;
    const dpr = Math.min(window.devicePixelRatio || 1, isTouchMobile ? 1.15 : 1.5);
    const gap = isTouchMobile ? 52 : 42;
    const influenceRadius = 140;
    const pulseDuration = 560;
    const maxPulseRadius = 210;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let sizedWidth = 0;
    let pointerX = -9999;
    let pointerY = -9999;
    let activeUntil = 0;
    let rafId = 0;
    let pulses: ClickPulse[] = [];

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
      drawFrame();
    };

    const drawFrame = () => {
      const now = performance.now();
      ctx.clearRect(0, 0, width, height);
      pulses = pulses.filter((p) => now - p.startAt < pulseDuration);
      const rSq = influenceRadius * influenceRadius;

      for (let x = gap * 0.5; x < width; x += gap) {
        for (let y = gap * 0.5; y < height; y += gap) {
          const dx = pointerX - x;
          const dy = pointerY - y;
          const distSq = dx * dx + dy * dy;

          let pulseBoost = 0;
          for (const p of pulses) {
            const pAge = (now - p.startAt) / pulseDuration;
            const ringR = pAge * maxPulseRadius;
            const dPulse = Math.hypot(x - p.x, y - p.y);
            const bandDiff = Math.abs(dPulse - ringR);
            if (bandDiff < 38) {
              const band = 1 - bandDiff / 38;
              pulseBoost = Math.max(pulseBoost, band * (1 - pAge));
            }
          }

          if (distSq < rSq || pulseBoost > 0.01) {
            const dist = Math.sqrt(distSq);
            const pointerT = distSq < rSq ? 1 - dist / influenceRadius : 0;
            const eased = pointerT * pointerT;
            const totalGlow = Math.min(1, eased + pulseBoost * 0.85);
            const push = eased * 5.5;
            const nx = dx / (dist || 1);
            const ny = dy / (dist || 1);

            ctx.fillStyle = `rgba(223, 196, 152, ${(0.12 + totalGlow * 0.62).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(x - nx * push, y - ny * push, 1.15 + totalGlow * 1.7, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = 'rgba(242, 240, 236, 0.085)';
            ctx.beginPath();
            ctx.arc(x, y, 1.05, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    };

    const loop = () => {
      drawFrame();
      if (performance.now() < activeUntil || pulses.length > 0) {
        rafId = requestAnimationFrame(loop);
      } else {
        rafId = 0;
      }
    };

    const kickLoop = (ms = 260) => {
      activeUntil = Math.max(activeUntil, performance.now() + ms);
      if (!rafId) {
        rafId = requestAnimationFrame(loop);
      }
    };

    const onMove = (e: PointerEvent) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
      kickLoop(260);
    };

    const onDown = (e: PointerEvent) => {
      pulses.push({ x: e.clientX, y: e.clientY, startAt: performance.now() });
      kickLoop(pulseDuration + 40);
    };

    const onLeave = () => {
      pointerX = -9999;
      pointerY = -9999;
      kickLoop(180);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });
    if (isTouchMobile) {
      return () => {
        window.removeEventListener('resize', resize);
      };
    }

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerleave', onLeave, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 z-[1] h-full w-full"
    />
  );
}
