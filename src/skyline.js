// What stands past the edge of a phone's map: plain blocks of the right size in the right place, one shape drawn many times, so that streets still end in a town.
import * as THREE from 'three';
import { hash } from './data.js';
import { SMALL, EDGE } from './outline.js';
/** b: six numbers a block: x, z, width, depth, angle, height. */
export function skyline(scene, b) {
  const n = b.length / 6, g = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial(), n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), C = new THREE.Color(), INK = [0x8f7a66, 0xa8977f, 0x9a8a78, 0xb5a994, 0x86736a];
  for (let i = 0; i < n; i++) { const o = i * 6; m.setMatrixAt(i, M.compose(P.set(b[o], 0, b[o + 1]), Q.setFromAxisAngle(Y, -b[o + 4]), S.set(b[o + 2], b[o + 5], b[o + 3]))); m.setColorAt(i, C.setHex(INK[Math.floor(hash(i, 5) * INK.length)])); }
  // the ground they stand on, and what is seen of it between them
  const box = (S, a, b2, c, d) => S.moveTo(a, b2).lineTo(c, b2).lineTo(c, d).lineTo(a, d).closePath(), s = box(new THREE.Shape(), -6000, -6000, 5000, 5000); s.holes.push(box(new THREE.Path(), SMALL[0] - EDGE, -SMALL[3] - EDGE, SMALL[2] + EDGE, EDGE - SMALL[1]));
  const f = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x77746d })); f.position.y = -.05; f.name = 'far-ground';
  m.name = 'far-blocks'; m.frustumCulled = false; scene.add(m, f); return m;
}
