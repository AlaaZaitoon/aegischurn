import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isCoarsePointerDevice } from '../lib/deviceProfile';
import { useChurnStore } from '../stores/useChurnStore';

export function CameraRig() {
  const desiredPos = useRef(new THREE.Vector3(0, 0, 6.2));
  const desiredTarget = useRef(new THREE.Vector3(0, 0, 0));
  const currentLookAt = useRef(new THREE.Vector3(0, 0, 0));

  useFrame((state, delta) => {
    const { transient } = useChurnStore.getState();
    const isMobile = isCoarsePointerDevice() || window.innerWidth < 768;
    const rate = Math.min(1, delta * (isMobile ? 16.0 : 7.0));

    if (transient.stageMode === 'simulator') {
      // Lock camera deterministically on simulator entry so slot projection math never drifts
      state.camera.position.set(0, 0, 5.4);
      currentLookAt.current.set(0, 0, 0);
      state.camera.lookAt(0, 0, 0);
      state.camera.updateMatrixWorld();
      return;
    } else if (transient.stageMode === 'story') {
      desiredPos.current.set(transient.camPos[0], transient.camPos[1], transient.camPos[2]);
      desiredTarget.current.set(transient.camTarget[0], transient.camTarget[1], transient.camTarget[2]);
    } else {
      return;
    }

    state.camera.position.lerp(desiredPos.current, rate);
    currentLookAt.current.lerp(desiredTarget.current, rate);
    state.camera.lookAt(currentLookAt.current);
  }, -1);

  return null;
}
