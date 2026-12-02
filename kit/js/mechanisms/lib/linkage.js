/* Shared helpers for planar linkages (bars and pins in the XY plane). */

/** Intersection of circle (ax, ay, ra) and circle (bx, by, rb); s = +1 / -1 picks the branch (left / right of a->b). */
export function circ(ax, ay, ra, bx, by, rb, s) {
  const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy);
  const a = (ra * ra - rb * rb + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, ra * ra - a * a));
  const mx = ax + (a * dx) / d, my = ay + (a * dy) / d;
  return [mx - (s * h * dy) / d, my + (s * h * dx) / d];
}

/** Bars, pins and placement on top of the Inkworks kit. */
export function linkKit(kit) {
  const { THREE, part, M } = kit;
  /** Capsule bar from (0,0) to (len,0), width w, thickness t, centred on z = 0. */
  function bar(len, { w = 0.14, t = 0.07, mat = M.steel, holes = true } = {}) {
    const r = w / 2, s = new THREE.Shape();
    s.moveTo(0, -r); s.lineTo(len, -r); s.absarc(len, 0, r, -Math.PI / 2, Math.PI / 2, false);
    s.lineTo(0, r); s.absarc(0, 0, r, Math.PI / 2, Math.PI * 1.5, false);
    if (holes) for (const x of [0, len]) s.holes.push(new THREE.Path().absarc(x, 0, r * 0.38, 0, Math.PI * 2, true));
    const g = new THREE.Group();
    g.add(part(new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 16 }).translate(0, 0, -t / 2), mat));
    return g;
  }
  /** Pin along z. */
  const pin = (r = 0.05, len = 0.3, mat = M.dark) => part(new THREE.CylinderGeometry(r, r, len, 20).rotateX(Math.PI / 2), mat);
  /** Put a bar built along +x so it runs from (ax, ay) toward (bx, by) at depth z. */
  function place(obj, ax, ay, bx, by, z = obj.position.z) {
    obj.position.set(ax, ay, z);
    obj.rotation.z = Math.atan2(by - ay, bx - ax);
  }
  return { bar, pin, place };
}
