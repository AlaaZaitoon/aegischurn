import * as THREE from 'three';

export function createHoloFoilMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uRiskColor: { value: new THREE.Color('#C8A46E') },
      uTilt: { value: new THREE.Vector2(0, 0) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uRiskColor;
      uniform vec2 uTilt;

      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      vec3 palette(float t) {
        vec3 a = vec3(0.56, 0.52, 0.46);
        vec3 b = vec3(0.28, 0.24, 0.18);
        vec3 c = vec3(1.0, 1.0, 1.0);
        vec3 d = vec3(0.08, 0.18, 0.26);
        return a + b * cos(6.28318 * (c * t + d));
      }

      void main() {
        vec3 viewDir = normalize(vViewPos);
        float angleShift = dot(normalize(vNormalView), viewDir);
        float pattern = sin(vUv.x * 28.0 + vUv.y * 12.0 + uTime * 0.6) * 0.08;
        float t = vUv.x * 1.3 + angleShift * 1.6 + uTilt.x * 0.8 + pattern;
        vec3 foil = mix(palette(t), uRiskColor, 0.28);
        float microLine = 0.92 + 0.08 * sin(vUv.y * 90.0);
        gl_FragColor = vec4(foil * microLine, 1.0);
      }
    `,
  });
}
