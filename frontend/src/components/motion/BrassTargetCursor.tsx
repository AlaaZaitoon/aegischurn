import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { playTargetLock } from '../../lib/sfx';
import { useChurnStore } from '../../stores/useChurnStore';

export interface BrassTargetCursorProps {
  targetSelector?: string;
  padding?: number;
  spinDuration?: number;
  hideDefaultCursor?: boolean;
}

interface SpringState {
  x: number;
  v: number;
}

const DEFAULT_SELECTOR =
  'button:not(:disabled), a[href], select, [role="button"], .cursor-target, [data-cursor-target]';

const TONE_COLORS: Record<string, string> = {
  brass: '#C8A46E',
  safe: '#3E9B6C',
  danger: '#D94E41',
  warn: '#D4943A',
};

function stepSpring(s: SpringState, goal: number, omega: number, zeta: number, dt: number): void {
  const f = 1 + 2 * dt * zeta * omega;
  const oo = omega * omega;
  const doo = dt * oo;
  const det = f + dt * doo;
  const nx = (f * s.x + dt * s.v + dt * doo * goal) / det;
  const nv = (s.v + doo * (goal - s.x)) / det;
  s.x = nx;
  s.v = nv;
}

function isFinePointerDevice(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(pointer: fine) and (hover: hover)').matches;
}

function isTextInputElement(el: Element | null): boolean {
  if (!el) return false;
  const input = el.closest('input, textarea, [contenteditable="true"]') as HTMLElement | null;
  if (!input) return false;
  if (input.tagName === 'INPUT') {
    const type = (input as HTMLInputElement).type;
    return type !== 'range' && type !== 'checkbox' && type !== 'radio' && type !== 'button' && type !== 'submit';
  }
  return true;
}

export function BrassTargetCursor({
  targetSelector = DEFAULT_SELECTOR,
  padding = 5,
  spinDuration = 9,
  hideDefaultCursor = true,
}: BrassTargetCursorProps) {
  const [enabled, setEnabled] = useState<boolean>(() => isFinePointerDevice());

  const rootRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(pointer: fine) and (hover: hover)');
    const sync = () => setEnabled(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!enabled) {
      document.documentElement.classList.remove('aegis-custom-cursor');
      return;
    }

    if (hideDefaultCursor) {
      document.documentElement.classList.add('aegis-custom-cursor');
    }

    let raf = 0;
    let lastTs = 0;
    let lockedEl: HTMLElement | null = null;
    let lockedAngle = 0;
    let lastLabel = '';
    let lastColor = '';

    const pointer = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5, inside: false, pressed: false, typing: false };

    const cx: SpringState = { x: pointer.x, v: 0 };
    const cy: SpringState = { x: pointer.y, v: 0 };
    const halfW: SpringState = { x: 13, v: 0 };
    const halfH: SpringState = { x: 13, v: 0 };
    const turn: SpringState = { x: 0, v: 0 };
    const lockMix: SpringState = { x: 0, v: 0 };
    const pressMix: SpringState = { x: 0, v: 0 };
    const presence: SpringState = { x: 0, v: 0 };

    const findTarget = (x: number, y: number, rawEl: Element | null): HTMLElement | null => {
      const fromPoint = document.elementFromPoint(x, y);
      const source = fromPoint ?? rawEl;
      if (!source || isTextInputElement(source)) return null;
      // Preserve wrapper pip aperture (e.g. WakeSlider) over nested overlay buttons
      const pipHit = source.closest('[data-cursor-mode="pip"]') as HTMLElement | null;
      if (pipHit) {
        if (pipHit.getAttribute('aria-disabled') === 'true') return null;
        return pipHit;
      }
      const hit = source.closest(targetSelector) as HTMLElement | null;
      if (!hit) return null;
      if (hit.getAttribute('aria-disabled') === 'true') return null;
      return hit;
    };

    const setTarget = (next: HTMLElement | null) => {
      if (next === lockedEl) return;
      lockedEl = next;
      if (next) {
        // 180-degree bracket symmetry ensures horizontal width & vertical height axes never swap on lock
        lockedAngle = Math.round(turn.x / 180) * 180;
        playTargetLock(useChurnStore.getState().sfxEnabled);
      } else {
        turn.x = ((turn.x % 360) + 360) % 360;
        turn.v = 0;
      }
    };

    const tick = (now: number) => {
      raf = 0;
      const dt = lastTs ? Math.min(0.032, (now - lastTs) / 1000) : 1 / 60;
      lastTs = now;

      if (lockedEl && !document.contains(lockedEl)) {
        setTarget(null);
      }

      let goalX = pointer.x;
      let goalY = pointer.y;
      let goalW = 13;
      let goalH = 13;
      let targetAngle = turn.x;
      const isLocked = Boolean(lockedEl && document.contains(lockedEl));

      if (isLocked && lockedEl) {
        const rect = lockedEl.getBoundingClientRect();
        const isPip =
          lockedEl.dataset.cursorMode === 'pip' || rect.width > 340 || rect.height > 110;
        if (isPip) {
          goalX = pointer.x;
          goalY = pointer.y;
          goalW = 17;
          goalH = 17;
        } else {
          const parallaxX = ((pointer.x - (rect.left + rect.width * 0.5)) / Math.max(1, rect.width)) * 2.5;
          const parallaxY = ((pointer.y - (rect.top + rect.height * 0.5)) / Math.max(1, rect.height)) * 2.5;
          goalX = rect.left + rect.width * 0.5 + parallaxX;
          goalY = rect.top + rect.height * 0.5 + parallaxY;
          goalW = Math.min(260, rect.width * 0.5 + padding);
          goalH = Math.min(120, rect.height * 0.5 + padding);
        }
        targetAngle = lockedAngle;
      } else if (pointer.inside) {
        const degPerSec = spinDuration > 0 ? 360 / spinDuration : 0;
        turn.x = (turn.x + degPerSec * dt) % 360;
        targetAngle = turn.x;
      }

      const squeezeTarget = pointer.pressed ? 1 : 0;
      const presenceGoal = pointer.inside ? (pointer.typing ? 0.14 : 1) : 0;
      const lockGoal = isLocked ? 1 : 0;

      stepSpring(cx, goalX, isLocked ? 28 : 34, 0.92, dt);
      stepSpring(cy, goalY, isLocked ? 28 : 34, 0.92, dt);
      stepSpring(halfW, goalW, 24, 0.86, dt);
      stepSpring(halfH, goalH, 24, 0.86, dt);
      stepSpring(lockMix, lockGoal, 24, 0.9, dt);
      stepSpring(pressMix, squeezeTarget, 34, 0.85, dt);
      stepSpring(presence, presenceGoal, 22, 1.0, dt);
      if (isLocked) {
        stepSpring(turn, targetAngle, 22, 0.88, dt);
      }

      const scale = 1 - pressMix.x * 0.14;
      const curW = halfW.x * 2 * scale;
      const curH = halfH.x * 2 * scale;
      const left = cx.x - curW * 0.5;
      const top = cy.x - curH * 0.5;

      const root = rootRef.current;
      const frame = frameRef.current;
      const dot = dotRef.current;
      const label = labelRef.current;

      const tone = lockedEl?.dataset.cursorTone ?? 'brass';
      const activeColor = isLocked ? TONE_COLORS[tone] ?? '#C8A46E' : '#C8A46E';
      if (root) {
        root.style.opacity = Math.max(0, Math.min(1, presence.x)).toFixed(3);
        if (activeColor !== lastColor) {
          root.style.setProperty('--reticle-color', activeColor);
          lastColor = activeColor;
        }
      }

      if (frame) {
        frame.style.transform = `translate3d(${cx.x.toFixed(2)}px, ${cy.x.toFixed(2)}px, 0) translate(-50%, -50%) rotate(${turn.x.toFixed(2)}deg)`;
        frame.style.width = `${Math.max(18, curW).toFixed(2)}px`;
        frame.style.height = `${Math.max(18, curH).toFixed(2)}px`;
      }

      if (dot) {
        const dotScale = 1 - pressMix.x * 0.35;
        dot.style.transform = `translate3d(${pointer.x.toFixed(2)}px, ${pointer.y.toFixed(2)}px, 0) translate(-50%, -50%) scale(${dotScale.toFixed(3)})`;
      }

      if (label) {
        const text = isLocked ? lockedEl?.dataset.cursorLabel ?? '' : '';
        if (text && text !== lastLabel) {
          label.textContent = text;
          lastLabel = text;
        }
        const alpha = text ? Math.max(0, Math.min(1, lockMix.x)) : 0;
        const flipBelow = top < 34;
        const labelY = flipBelow ? top + curH + 6 : top - 7;
        const maxLeft = Math.max(8, window.innerWidth - (label.offsetWidth || 96) - 8);
        const clampedLeft = Math.min(maxLeft, Math.max(8, left));
        label.style.transform = `translate3d(${clampedLeft.toFixed(2)}px, ${labelY.toFixed(2)}px, 0) translateY(${flipBelow ? '0%' : '-100%'})`;
        label.style.opacity = alpha.toFixed(3);
      }

      const settled =
        Math.abs(goalX - cx.x) +
          Math.abs(goalY - cy.x) +
          Math.abs(goalW - halfW.x) +
          Math.abs(goalH - halfH.x) +
          Math.abs(targetAngle - turn.x) +
          Math.abs(cx.v) +
          Math.abs(cy.v) +
          Math.abs(turn.v) +
          Math.abs(pressMix.v) +
          Math.abs(lockMix.v) +
          Math.abs(presence.v) <
        0.05;

      const keepSpinning = pointer.inside && !isLocked && spinDuration > 0;
      const keepFading = Math.abs(presenceGoal - presence.x) > 0.01;
      if (keepSpinning || !settled || keepFading) {
        raf = requestAnimationFrame(tick);
      } else {
        lastTs = 0;
      }
    };

    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.inside = true;
      const el = e.target as Element | null;
      pointer.typing = isTextInputElement(el);
      setTarget(pointer.typing ? null : findTarget(pointer.x, pointer.y, el));
      wake();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      pointer.pressed = true;
      wake();
    };

    const onPointerUp = () => {
      pointer.pressed = false;
      wake();
    };

    const onLeave = () => {
      pointer.inside = false;
      pointer.pressed = false;
      setTarget(null);
      wake();
    };

    const onScroll = () => {
      if (!pointer.inside) return;
      setTarget(pointer.typing ? null : findTarget(pointer.x, pointer.y, null));
      wake();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('blur', onLeave);
    document.addEventListener('mouseleave', onLeave);

    return () => {
      document.documentElement.classList.remove('aegis-custom-cursor');
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('blur', onLeave);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [enabled, hideDefaultCursor, padding, spinDuration, targetSelector]);

  if (!enabled || typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={rootRef}
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 z-[9999] opacity-0"
      style={{ '--reticle-color': '#C8A46E' } as React.CSSProperties}
    >
      {/* 4 Rotatable Brushed Brass Corner Brackets */}
      <div ref={frameRef} className="fixed top-0 left-0 will-change-transform">
        <span
          className="absolute top-0 left-0 h-2.5 w-2.5 rounded-tl-[3px] border-t-[1.75px] border-l-[1.75px]"
          style={{ borderColor: 'var(--reticle-color)' }}
        />
        <span
          className="absolute top-0 right-0 h-2.5 w-2.5 rounded-tr-[3px] border-t-[1.75px] border-r-[1.75px]"
          style={{ borderColor: 'var(--reticle-color)' }}
        />
        <span
          className="absolute bottom-0 left-0 h-2.5 w-2.5 rounded-bl-[3px] border-b-[1.75px] border-l-[1.75px]"
          style={{ borderColor: 'var(--reticle-color)' }}
        />
        <span
          className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-br-[3px] border-r-[1.75px] border-b-[1.75px]"
          style={{ borderColor: 'var(--reticle-color)' }}
        />
      </div>

      {/* Central Precision Pip */}
      <div
        ref={dotRef}
        className="fixed top-0 left-0 h-[5px] w-[5px] rounded-full border border-[#0B0B0C] bg-[#DFC498] shadow-[0_0_8px_rgba(223,196,152,0.55)] will-change-transform"
      />

      {/* Contextual Brass Tag */}
      <div
        ref={labelRef}
        className="fixed top-0 left-0 rounded-[4px] border border-[var(--reticle-color)]/60 bg-[#0B0B0C]/90 px-1.5 py-0.5 text-[9px] font-mono-tabular font-semibold tracking-wider text-[#DFC498] uppercase opacity-0 shadow-sm backdrop-blur-sm will-change-transform"
      />
    </div>,
    document.body,
  );
}
