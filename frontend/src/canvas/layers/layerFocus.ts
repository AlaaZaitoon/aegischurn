import * as THREE from 'three';

export interface LayerFocusState {
  /** Smooth 0..1 highlight weight when this layer matches the active scroll story stage. */
  focus: number;
  /** Smooth 0..1 recession weight when another layer is highlighted in exploded view. */
  dim: number;
}

export function createLayerFocusState(): LayerFocusState {
  return { focus: 0, dim: 0 };
}

interface TransientFocusSnapshot {
  stageMode: string;
  activeLayer: number;
  explodeFactor: number;
}

/**
 * Smoothly steps focus/dim weights per frame without triggering React re-renders.
 * Keeps Hero (`activeLayer === 0`) and sealed Simulator card untouched (`focus = 0, dim = 0`).
 */
export function stepLayerFocus(
  current: LayerFocusState,
  delta: number,
  layerIndex: 1 | 2 | 3 | 4 | 5,
  transient: TransientFocusSnapshot,
  sealed = false,
): LayerFocusState {
  const inStoryLayers =
    !sealed &&
    transient.stageMode === 'story' &&
    transient.activeLayer >= 1 &&
    (transient.explodeFactor > 0.12 || transient.activeLayer === 5);

  const isTarget = inStoryLayers && transient.activeLayer === layerIndex;
  const targetFocus = isTarget ? 1 : 0;

  let targetDim = 0;
  if (inStoryLayers && !isTarget) {
    const spreadMask = THREE.MathUtils.clamp((transient.explodeFactor - 0.12) / 0.25, 0, 1);
    targetDim = spreadMask * (transient.activeLayer === 5 ? 0.65 : 0.88);
  }

  const rate = Math.min(1, delta * 9.5);
  current.focus = THREE.MathUtils.lerp(current.focus, targetFocus, rate);
  current.dim = THREE.MathUtils.lerp(current.dim, targetDim, rate);
  return current;
}
