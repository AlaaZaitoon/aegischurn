import { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { useChurnStore } from '../stores/useChurnStore';
import { CameraRig } from './CameraRig';
import { ExplodedBankCard } from './ExplodedBankCard';

function SceneCompileNotifier() {
  const setSceneCompiled = useChurnStore((s) => s.setSceneCompiled);
  useEffect(() => {
    const id = requestAnimationFrame(() => setSceneCompiled(true));
    return () => cancelAnimationFrame(id);
  }, [setSceneCompiled]);
  return null;
}

export function PersistentStage() {
  const [lowPerf, setLowPerf] = useState(false);
  const [webglSupported, setWebglSupported] = useState(true);
  const [isMobileView, setIsMobileView] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768,
  );
  const setSceneCompiled = useChurnStore((s) => s.setSceneCompiled);
  const setWebglFailed = useChurnStore((s) => s.setWebglFailed);

  useEffect(() => {
    const syncWidth = () => setIsMobileView(window.innerWidth < 768);
    window.addEventListener('resize', syncWidth, { passive: true });
    return () => window.removeEventListener('resize', syncWidth);
  }, []);

  useEffect(() => {
    try {
      const probe = document.createElement('canvas');
      const ctx = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!ctx) {
        setWebglSupported(false);
        setWebglFailed(true);
        setSceneCompiled(true);
      }
    } catch {
      setWebglSupported(false);
      setWebglFailed(true);
      setSceneCompiled(true);
    }
  }, [setSceneCompiled, setWebglFailed]);

  if (!webglSupported) {
    return null;
  }

  return (
    <div
      id="persistent-stage-wrapper"
      className="no-print fixed inset-0 z-10 pointer-events-none"
      aria-hidden="true"
    >
      <Canvas
        dpr={lowPerf ? [1, 1.05] : isMobileView ? [1, 1.3] : [1, 1.5]}
        camera={{ position: [0, 0, 6.2], fov: 40, near: 0.1, far: 45 }}
        gl={{ antialias: true, powerPreference: 'high-performance', alpha: true }}
        style={{ width: '100%', height: '100%', pointerEvents: 'none' }}
      >
        <ambientLight intensity={0.38} color="#F2F0EC" />
        <directionalLight position={[4, 5, 6]} intensity={1.1} color="#FFF8EE" />
        <directionalLight position={[-4, -2, 3]} intensity={0.45} color="#C8A46E" />

        {/* 100% offline procedural studio lighting via Lightformer panels */}
        <Environment resolution={256}>
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#F2F0EC"
            scale={[10, 3, 1]}
            position={[0, 5, 3]}
            rotation={[Math.PI / 3, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={2.2}
            color="#C8A46E"
            scale={[5, 2.5, 1]}
            position={[-5, 1.5, 2]}
            rotation={[0, Math.PI / 2, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.3}
            color="#9A9891"
            scale={[6, 4, 1]}
            position={[5, -1, 1]}
            rotation={[0, -Math.PI / 2, 0]}
          />
          <Lightformer
            form="ring"
            intensity={0.9}
            color="#DFC498"
            scale={[4, 4, 1]}
            position={[0, -4, -3]}
            rotation={[-Math.PI / 2, 0, 0]}
          />
        </Environment>

        <PerformanceMonitor onDecline={() => setLowPerf(true)} />
        <CameraRig />
        <ExplodedBankCard lowPerf={lowPerf} />
        <SceneCompileNotifier />

        {!lowPerf && (
          <EffectComposer multisampling={0}>
            <Bloom mipmapBlur luminanceThreshold={0.92} intensity={0.34} />
            <Vignette darkness={0.42} offset={0.22} />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
}
