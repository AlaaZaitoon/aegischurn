import * as THREE from 'three';

export interface IridescentRimUniforms {
  uTime: THREE.IUniform<number>;
  uRiskColor: THREE.IUniform<THREE.Color>;
  uRiskIntensity: THREE.IUniform<number>;
  uPointer: THREE.IUniform<THREE.Vector2>;
}

export function createIridescentRimMaterial(): THREE.ShaderMaterial {
  const uniforms: IridescentRimUniforms = {
    uTime: { value: 0 },
    uRiskColor: { value: new THREE.Color('#C8A46E') },
    uRiskIntensity: { value: 0.25 },
    uPointer: { value: new THREE.Vector2(0, 0) },
  };

  return new THREE.ShaderMaterial({
    uniforms: uniforms as unknown as Record<string, THREE.IUniform>,
    transparent: true,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      void main() {
        vUv = uv;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPosition.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uRiskColor;
      uniform float uRiskIntensity;
      uniform vec2 uPointer;

      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      void main() {
        vec3 viewDir = normalize(vViewPos);
        float fresnel = pow(1.0 - abs(dot(normalize(vNormalView), viewDir)), 2.2);
        float speed = 1.2 + uRiskIntensity * 2.4;
        float sweep = 0.5 + 0.5 * sin(vUv.x * 10.0 + vUv.y * 4.0 - uTime * speed + uPointer.x * 2.5);
        vec3 champagne = vec3(0.875, 0.769, 0.596);
        vec3 col = mix(champagne, uRiskColor, 0.55 + 0.45 * uRiskIntensity);
        float alpha = clamp(0.45 + fresnel * 0.45 + sweep * 0.25, 0.0, 0.96);
        vec3 finalRgb = col * (0.85 + 0.65 * sweep + fresnel * 0.5);
        gl_FragColor = vec4(finalRgb, alpha);
      }
    `,
  });
}
