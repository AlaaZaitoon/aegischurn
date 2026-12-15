import { useEffect, useRef, useState } from 'react';
import createGlobe from 'cobe';
import { isCoarsePointerDevice } from '../lib/deviceProfile';
import type { GeoStatItem, Geography } from '../types/api';

const COUNTRY_COORDS: Record<Geography, { lat: number; lng: number }> = {
  France: { lat: 46.2276, lng: 2.2137 },
  Germany: { lat: 51.1657, lng: 10.4515 },
  Spain: { lat: 40.4637, lng: -3.7492 },
};

function latLngToAngles(lat: number, lng: number): [number, number] {
  return [Math.PI - ((lng * Math.PI) / 180 - Math.PI / 2), (lat * Math.PI) / 180];
}

interface GeoGlobeProps {
  activeCountry: Geography;
  geoStats: GeoStatItem[];
}

export function GeoGlobe({ activeCountry, geoStats }: GeoGlobeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  const initialAngles = latLngToAngles(
    COUNTRY_COORDS[activeCountry].lat,
    COUNTRY_COORDS[activeCountry].lng,
  );
  const targetAnglesRef = useRef<[number, number]>(initialAngles);
  const currentAnglesRef = useRef<[number, number]>(initialAngles);
  const draggingRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    const found = geoStats.find((g) => g.country === activeCountry);
    const coords = found
      ? { lat: found.lat, lng: found.lng }
      : COUNTRY_COORDS[activeCountry];
    targetAnglesRef.current = latLngToAngles(coords.lat, coords.lng);
  }, [activeCountry, geoStats]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const isMobile = isCoarsePointerDevice() || window.innerWidth < 768;
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 2);
    let width = Math.max(container.clientWidth, 300);
    let height = width;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    let globe: ReturnType<typeof createGlobe> | null = null;
    try {
      globe = createGlobe(canvas, {
        devicePixelRatio: 1,
        width: canvas.width,
        height: canvas.height,
        phi: currentAnglesRef.current[0],
        theta: currentAnglesRef.current[1],
        dark: 1,
        diffuse: 1.35,
        scale: 1.06,
        mapSamples: isMobile ? 8000 : 14000,
        mapBrightness: 5.8,
        baseColor: [0.16, 0.16, 0.18],
        markerColor: [0.78, 0.64, 0.43],
        glowColor: [0.18, 0.16, 0.14],
        markers: [
          { location: [46.2276, 2.2137], size: 0.065, color: [0.24, 0.61, 0.42] },
          { location: [51.1657, 10.4515], size: 0.115, color: [0.85, 0.3, 0.25] },
          { location: [40.4637, -3.7492], size: 0.065, color: [0.83, 0.58, 0.23] },
        ],
        arcs: [
          {
            from: [46.2276, 2.2137],
            to: [51.1657, 10.4515],
            color: [0.85, 0.3, 0.25],
          },
          {
            from: [40.4637, -3.7492],
            to: [51.1657, 10.4515],
            color: [0.78, 0.64, 0.43],
          },
        ],
        arcColor: [0.78, 0.64, 0.43],
        arcWidth: 0.95,
        arcHeight: 0.35,
      });
    } catch {
      setFallbackMode(true);
      return;
    }

    let inView = false;
    let rafId = 0;

    const tick = (now: number) => {
      rafId = 0;
      if (!inView || !globe) return;
      const [tPhi, tTheta] = targetAnglesRef.current;
      if (!draggingRef.current.active) {
        const sway = Math.sin(now * 0.00055) * 0.06;
        currentAnglesRef.current[0] += (tPhi + sway - currentAnglesRef.current[0]) * 0.08;
        currentAnglesRef.current[1] += (tTheta - currentAnglesRef.current[1]) * 0.08;
      }
      globe.update({
        phi: currentAnglesRef.current[0],
        theta: currentAnglesRef.current[1],
      });
      rafId = requestAnimationFrame(tick);
    };

    const scheduleTick = () => {
      if (inView && !rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 260);
        if (Math.abs(w - width) > 4 && globe) {
          width = w;
          height = w;
          canvas.width = Math.round(width * dpr);
          canvas.height = Math.round(height * dpr);
          globe.update({ width: canvas.width, height: canvas.height });
        }
      }
    });
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        const visible = entry?.isIntersecting ?? false;
        if (visible !== inView) {
          inView = visible;
          if (inView) {
            scheduleTick();
          } else if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
        }
      },
      { threshold: 0.05 },
    );
    intersectionObserver.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      globe?.destroy();
    };
  }, []);

  if (fallbackMode) {
    return (
      <div className="vault-card flex aspect-square w-full max-w-[460px] flex-col items-center justify-center p-8 text-center">
        <span className="eyebrow-tag text-[var(--metal-brass)]">Regional Map</span>
        <p className="mt-3 text-lg font-semibold text-[var(--ink-primary)]">
          Focused Region: {activeCountry}
        </p>
        <p className="mt-2 max-w-xs text-sm text-[var(--ink-secondary)]">
          Germany records twice the exit rate (32.44%) compared with France (16.15%) and Spain (16.67%).
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      data-cursor-target
      data-cursor-mode="pip"
      data-cursor-label="SPIN GLOBE"
      className="relative mx-auto aspect-square w-full max-w-[min(100%,460px)] select-none"
    >
      <canvas
        ref={canvasRef}
        aria-label={`Interactive 3D globe centered on ${activeCountry}`}
        className="h-full w-full touch-pan-y cursor-grab active:cursor-grabbing"
        onPointerDown={(e) => {
          draggingRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current.active) return;
          const dx = e.clientX - draggingRef.current.lastX;
          const dy = e.clientY - draggingRef.current.lastY;
          draggingRef.current.lastX = e.clientX;
          draggingRef.current.lastY = e.clientY;
          currentAnglesRef.current[0] += dx * 0.008;
          currentAnglesRef.current[1] = Math.max(
            -0.5,
            Math.min(1.3, currentAnglesRef.current[1] + dy * 0.006),
          );
          targetAnglesRef.current = [currentAnglesRef.current[0], currentAnglesRef.current[1]];
        }}
        onPointerUp={() => {
          draggingRef.current.active = false;
        }}
        onPointerLeave={() => {
          draggingRef.current.active = false;
        }}
      />
      <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[var(--line-subtle)] bg-[var(--bg-glass)] px-3.5 py-1 text-xs font-mono-tabular text-[var(--ink-secondary)]">
        Drag to rotate · Centered on {activeCountry}
      </div>
    </div>
  );
}
