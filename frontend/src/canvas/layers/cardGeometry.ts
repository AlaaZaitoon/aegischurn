import * as THREE from 'three';

export const CARD_WIDTH = 3.42;
export const CARD_HEIGHT = 2.16;
export const CARD_RADIUS = 0.16;

export function createRoundedCardShape(
  width = CARD_WIDTH,
  height = CARD_HEIGHT,
  radius = CARD_RADIUS,
): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;

  shape.moveTo(-hw + radius, -hh);
  shape.lineTo(hw - radius, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + radius);
  shape.lineTo(hw, hh - radius);
  shape.quadraticCurveTo(hw, hh, hw - radius, hh);
  shape.lineTo(-hw + radius, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - radius);
  shape.lineTo(-hw, -hh + radius);
  shape.quadraticCurveTo(-hw, -hh, -hw + radius, -hh);
  return shape;
}

export function createBevelFrameGeometry(
  outerW = CARD_WIDTH + 0.056,
  outerH = CARD_HEIGHT + 0.056,
  thickness = 0.036,
  radius = CARD_RADIUS + 0.028,
  depth = 0.030,
): THREE.ExtrudeGeometry {
  const outer = createRoundedCardShape(outerW, outerH, radius);
  const inner = createRoundedCardShape(outerW - thickness * 2, outerH - thickness * 2, Math.max(0.04, radius - thickness));
  outer.holes.push(inner);

  const geom = new THREE.ExtrudeGeometry(outer, {
    depth,
    bevelEnabled: false,
    curveSegments: 24,
  });
  geom.center();
  return geom;
}
