import { useEffect, useRef } from 'react';
import { isCoarsePointerDevice } from '../../lib/deviceProfile';
import { playMouseClick, unlockAudioContext } from '../../lib/sfx';
import { useChurnStore } from '../../stores/useChurnStore';

interface Spark {
  x: number;
  y: number;
  angle: number;
  startTime: number;
}

export function ClickSpark() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sparksRef = useRef<Spark[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isTouchMobile = isCoarsePointerDevice() || window.innerWidth < 768;
    const dpr = Math.min(window.devicePixelRatio || 1, isTouchMobile ? 1.15 : 2);
    const sparkCount = 8;
    const sparkRadius = 26;
    const sparkSize = 9;
    const duration = 380;
    let lastWidth = 0;
    let rafId = 0;

    const resize = () => {
      const nextW = window.innerWidth;
      if (isTouchMobile && Math.abs(nextW - lastWidth) < 8 && canvas.width > 0) return;
      lastWidth = nextW;
      canvas.width = Math.round(nextW * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (now: number) => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      sparksRef.current = sparksRef.current.filter((spark) => {
        const elapsed = now - spark.startTime;
        if (elapsed >= duration) return false;

        const progress = elapsed / duration;
        const ease = 1 - Math.pow(1 - progress, 3);
        const distance = ease * sparkRadius;
        const len = sparkSize * (1 - ease);
        const alpha = 1 - progress;

        const x1 = spark.x + distance * Math.cos(spark.angle);
        const y1 = spark.y + distance * Math.sin(spark.angle);
        const x2 = spark.x + (distance + len) * Math.cos(spark.angle);
        const y2 = spark.y + (distance + len) * Math.sin(spark.angle);

        ctx.strokeStyle = `rgba(223, 196, 152, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        return true;
      });

      if (sparksRef.current.length > 0) {
        rafId = requestAnimationFrame(draw);
      } else {
        rafId = 0;
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      unlockAudioContext();
      const target = e.target as HTMLElement | null;
      const enabled = useChurnStore.getState().sfxEnabled;

      if (target && !target.closest('input[type="range"]')) {
        const primaryHit = target.closest('[data-cursor-sound="primary"], .star-border-wrap');
        const controlHit = target.closest('button, a[href], select, [role="button"], .cursor-target, [data-cursor-target]');
        if (primaryHit) {
          playMouseClick(enabled, 'primary');
        } else if (controlHit) {
          playMouseClick(enabled, 'control');
        } else if (!target.closest('input, textarea')) {
          playMouseClick(enabled, 'surface');
        }
      }

      const now = performance.now();
      for (let i = 0; i < sparkCount; i += 1) {
        sparksRef.current.push({
          x: e.clientX,
          y: e.clientY,
          angle: (2 * Math.PI * i) / sparkCount + (Math.random() - 0.5) * 0.16,
          startTime: now,
        });
      }

      if (!rafId) {
        rafId = requestAnimationFrame(draw);
      }
    };

    const onKeyUnlock = () => unlockAudioContext();

    resize();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('keydown', onKeyUnlock, { passive: true, once: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyUnlock);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 z-[75] h-full w-full"
    />
  );
}
