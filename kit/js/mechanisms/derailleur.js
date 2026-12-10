/* =========================================================================
   REAR DERAILLEUR on a 5-speed cassette, seen from behind the drive side.
   The chain runs from the chainring (off to the left) over the top of the
   cassette, wraps the engaged cog, comes off the bottom, passes in front of
   the upper (guide) pulley and behind the lower (tension) pulley and goes
   back to the chainring. A slanted parallelogram carries the cage: pulling
   the shift cable moves it inward (-Z) and down the cone of cogs, so the
   chain is pushed onto a bigger cog. A spring pulls it back when the cable
   is let out. The cage swings about the guide pulley to keep the chain tight:
   its angle is solved every frame so the chain length stays the same.
   Bike faces -X, up +Y, drive side +Z. Cog k = 0 (11 teeth) is outermost.
   Cycle 360: 0..120 shift up five cogs, 120..240 big cog, 240..360 back down.
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const TEETH = [11, 14, 17, 21, 25];
const RC = (T) => 0.019 * T;                      // cog pitch radius
const ZC = (k) => 0.3 - 0.075 * k;                // cog plane
const RING = { x: -3.0, y: 0.0, r: 0.88, z: 0.15 };
const RP = 0.055, CAGE = 0.6;                    // pulley radius, pulley centre distance
const C = { up: HUES.blue, big: HUES.ochre, down: HUES.red };

const gearOf = (phi) => {
  const p = mod(phi, 360);
  let g = 0;
  if (p < 240) for (let k = 0; k < 4; k++) g += smooth(8 + 25 * k, 24 + 25 * k, p);
  else { g = 4; for (let k = 0; k < 4; k++) g -= smooth(250 + 25 * k, 266 + 25 * k, p); }
  return g;
};
const lerpK = (f, g) => { const k = Math.min(3, Math.floor(g)); return f(k) + (f(k + 1) - f(k)) * (g - k); };
const rOf = (g) => lerpK((k) => RC(TEETH[k]), g);
const zOf = (g) => lerpK(ZC, g);

// ---- belt geometry: circles with a wrap sense s (+1 counter clockwise, -1 clockwise) ----
function tangent(A, B) {
  const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
  const ra = A.s * A.r, rb = B.s * B.r, c = (ra - rb) / L, h = Math.sqrt(Math.max(0, 1 - c * c));
  for (const sg of [1, -1]) {
    const nx = c * ux - sg * h * uy, ny = c * uy + sg * h * ux;
    const pa = { x: A.x + nx * ra, y: A.y + ny * ra }, pb = { x: B.x + nx * rb, y: B.y + ny * rb };
    const cr = (pa.x - A.x) * (pb.y - pa.y) - (pa.y - A.y) * (pb.x - pa.x);
    if (A.r === 0 || cr * A.s > 0) {
      const cr2 = (pb.x - B.x) * (pb.y - pa.y) - (pb.y - B.y) * (pb.x - pa.x);
      if (B.r === 0 || cr2 * B.s > 0) return [pa, pb];
    }
  }
  return null;
}
// closed loop through circles in order; returns sampled points and total length
function loop(circles, step = 0.012) {
  const n = circles.length, tans = [];
  for (let i = 0; i < n; i++) { const t = tangent(circles[i], circles[(i + 1) % n]); if (!t) return null; tans.push(t); }
  const pts = []; let len = 0;
  const push = (x, y) => { if (pts.length) { const q = pts[pts.length - 1]; len += Math.hypot(x - q.x, y - q.y); } pts.push({ x, y, s: len }); };
  for (let i = 0; i < n; i++) {
    const C0 = circles[i], [a0] = tans[i], prev = tans[(i - 1 + n) % n][1];
    // arc on C0 from prev (arrival) to a0 (departure) in its wrap sense
    let t0 = Math.atan2(prev.y - C0.y, prev.x - C0.x), t1 = Math.atan2(a0.y - C0.y, a0.x - C0.x);
    let sweep = t1 - t0; if (C0.s > 0) { while (sweep < 0) sweep += 2 * Math.PI; } else { while (sweep > 0) sweep -= 2 * Math.PI; }
    const m = Math.max(2, Math.ceil(Math.abs(sweep) * C0.r / step));
    for (let j = 0; j <= m; j++) { const t = t0 + (sweep * j) / m; push(C0.x + C0.r * Math.cos(t), C0.y + C0.r * Math.sin(t)); }
    const b = tans[i][1], segs = Math.max(1, Math.ceil(Math.hypot(b.x - a0.x, b.y - a0.y) / step));
    for (let j = 1; j < segs; j++) push(a0.x + ((b.x - a0.x) * j) / segs, a0.y + ((b.y - a0.y) * j) / segs);
  }
  const f = pts[0]; len += Math.hypot(f.x - pts[pts.length - 1].x, f.y - pts[pts.length - 1].y);
  return { pts, len };
}
const guideOf = (g) => { const r = rOf(g); return { x: 0.04, y: -(r + 0.15) }; };
const circlesOf = (g, beta) => {
  const r = rOf(g), G = guideOf(g);
  return [
    { x: RING.x, y: RING.y, r: RING.r, s: -1 },
    { x: 0, y: 0, r, s: -1 },
    { x: G.x, y: G.y, r: RP, s: 1 },
    { x: G.x - CAGE * Math.sin(beta), y: G.y - CAGE * Math.cos(beta), r: RP, s: -1 },
  ];
};
const lenOf = (g, beta) => { const L = loop(circlesOf(g, beta), 0.02); return L ? L.len : NaN; };
const CHAIN = lenOf(0, -0.45);
function betaOf(g) {   // cage angle that keeps the chain length constant (bisection)
  let lo = -0.8, hi = 1.0;
  for (let it = 0; it < 30; it++) { const m = (lo + hi) / 2, L = lenOf(g, m); if (L > CHAIN) lo = m; else hi = m; }   // swinging the cage forward shortens the loop
  return (lo + hi) / 2;
}

export default {
  id: 'derailleur',
  meta: {
    pageTitle: 'How a Bike Derailleur Works',
    fig: 'Fig. 35',
    caption: 'Rear derailleur · slanted parallelogram · cage with two pulleys · 11 to 25 tooth cassette',
    title: 'How a bike <em>changes gear</em>',
    lede: 'A rear derailleur pushes the moving chain sideways from one cog to the next. A slanted parallelogram, a shift cable and a spring do all the work.',
    titleBlock: { title: 'Rear derailleur', dwg: 'BIK-35-360' },
    alt: 'Interactive 3D rear bicycle derailleur moving the chain across a five speed cassette',
    layout: 'figure',
  },
  cycle: 360,
  start: 275.9,
  phases: [
    { name: 'Shift up', nick: 'up', list: 'Shift up', short: 'SHIFT UP', key: 'Cable pulls the cage inward', color: C.up,
      text: 'Each click of the shifter pulls a little more cable. The parallelogram swings inward and the cage pushes the moving chain sideways, so it climbs onto the next bigger cog.' },
    { name: 'Big cog', nick: 'big', list: 'Big cog', short: 'BIG COG', key: 'Fewer wheel turns per pedal turn', color: C.big,
      text: 'On the biggest cog one turn of the pedals turns the wheel fewer times, so climbing a hill feels easy. The cage has swung forward to take up the extra chain.' },
    { name: 'Spring back', nick: 'down', list: 'Spring back', short: 'SPRING BACK', key: 'Spring pulls the cage back out', color: C.down,
      text: 'Let the cable out and a spring inside the parallelogram pulls the cage back out. The chain steps down to the small cogs, and every pedal turn now turns the wheel further.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Derailleur', short: 'Derailleur', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'How fast the rider runs through the gears.',
    input: 0.13,
    target: (x) => 6 + 54 * x,
    inputFormat: (x) => `${(6 + 54 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [6, 2, 1],
  speed: 6,
  gauge: { max: 60, red: 61, minor: 2, major: 10, label: 'Per min', unit: '/min', value: (s) => s.rate, readout: (v) => v.toFixed(0) },
  plot: { label: 'Cog in use vs cycle', x: (phi) => phi / 360, y: (phi) => lerpK((k) => TEETH[k], gearOf(phi)), yUnit: 'teeth', xTicks: ['small', 'cycle', 'small'], yMin: 26 },
  chart: { label: 'Cycle chart', note: 'One click moves the chain exactly one cog.', markers: [] },
  layers: [{ key: 'frame', label: 'Frame', on: true }, { key: 'chain', label: 'Chain', on: true }],
  view: PORTRAIT
    ? { target: [-0.05, -0.28, 0.1], dir: [3.4, 1.3, 3.2], radius: 0.95, radiusFigure: 0.95, radiusCompact: 0.95, minDist: 3, maxDist: 30,
        box: [[-0.8, -1.25, -0.2], [0.75, 0.65, 0.6]] }
    : { target: [-0.2, -0.28, 0.1], dir: [3.4, 1.3, 3.2], radius: 1.2, radiusFigure: 1.2, radiusCompact: 1.25, minDist: 3, maxDist: 30,
        box: [[-1.4, -1.25, -0.2], [0.75, 0.65, 0.6]] },
  compactCallouts: [1, 2, 3, 4, 5, 6],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon, gearGeometry, springGeometry } = kit;
    const root = new THREE.Group(); scene.add(root);
    const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
    const UP = V(0, 1, 0);
    const span = (mesh, a, b) => { const d = b.clone().sub(a); mesh.position.copy(a).addScaledVector(d, 0.5); mesh.scale.set(1, d.length(), 1); mesh.quaternion.setFromUnitVectors(UP, d.normalize()); };

    // ---- frame: dropout, chainstay, hanger (fixed) ----
    const frame = new THREE.Group(); root.add(frame);
    frame.add(ghost(new THREE.CylinderGeometry(0.06, 0.07, 1.6, 20).rotateZ(Math.PI / 2 - 0.12).translate(-0.85, -0.08, 0.5)));
    frame.add(ghost(new THREE.CylinderGeometry(0.05, 0.06, 1.4, 20).rotateZ(-0.62).translate(-0.45, 0.6, 0.5)));
    frame.add(ghost(new THREE.BoxGeometry(0.3, 0.26, 0.05).translate(0.06, -0.06, 0.5)));
    frame.add(part(new THREE.CylinderGeometry(0.035, 0.035, 0.8, 16).rotateX(Math.PI / 2).translate(0, 0, 0.12), M.steel));   // axle

    // ---- cassette ----
    const cass = new THREE.Group(); root.add(cass);
    const cogMat = TEETH.map(() => toon('#d7dde6'));
    TEETH.forEach((T, k) => cass.add(part(gearGeometry(RC(T) + 0.012, T, 0.022, 0.06, 0.03).rotateY(-Math.PI / 2).translate(0, 0, ZC(k)), cogMat[k], { edges: 40 })));
    cass.add(part(new THREE.CylinderGeometry(0.12, 0.12, 0.34, 24).rotateX(Math.PI / 2).translate(0, 0, 0.15), M.dark));

    // ---- derailleur body on the hanger, parallelogram links, knuckle, cage ----
    const B = V(0.34, -0.28, 0.46);
    const der = new THREE.Group(); root.add(der);
    der.add(part(new THREE.BoxGeometry(0.09, 0.12, 0.1).translate(B.x, B.y, B.z), toon('#cfd6e0')));
    der.add(part(new THREE.BoxGeometry(0.05, 0.22, 0.04).translate(B.x - 0.08, B.y + 0.15, 0.5), toon('#cfd6e0')));   // hanger arm
    const linkMat = toon('#e3e8ef');
    const links = [0, 1].map(() => { const m = part(new THREE.BoxGeometry(0.035, 1, 0.07), linkMat); der.add(m); return m; });
    const knuckle = part(new THREE.BoxGeometry(0.1, 0.14, 0.1), toon('#cfd6e0')); der.add(knuckle);
    const spring = part(springGeometry(0.022, 7, 0.006), M.steel, { outline: false }); der.add(spring);
    const cable = part(new THREE.CylinderGeometry(0.007, 0.007, 1, 6), toon('#7f8897'), { outline: false }); der.add(cable);
    const housing = part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(B.x + 0.02, B.y + 0.1, B.z), V(0.52, -0.05, 0.49), V(0.7, 0.06, 0.48)]), 20, 0.025, 10), toon('#aeb6c3'));
    der.add(housing);
    const cage = new THREE.Group(); root.add(cage);
    const plateMat = toon('#dfe5ee');
    const plateO = part(new THREE.BoxGeometry(0.11, 1, 0.012), plateMat); cage.add(plateO);
    const plateI = ghost(new THREE.BoxGeometry(0.11, 1, 0.012)); cage.add(plateI);
    const pulleys = [0, 1].map(() => { const g = new THREE.Group(); g.add(part(gearGeometry(RP, 11, 0.024, 0.012, 0.016).rotateY(-Math.PI / 2), toon('#b8c0cc'), { edges: 40 })); cage.add(g); return g; });

    // ---- chain: links laid along the loop every frame ----
    const chain = new THREE.Group(); root.add(chain);
    const NL = Math.round(CHAIN / 0.05);
    const linkGeo = new THREE.BoxGeometry(0.05, 0.022, 0.032);
    const chainMat = [toon('#a9b2bf'), toon('#c9d0da')];
    const clinks = [];
    for (let i = 0; i < NL; i++) { const m = part(linkGeo, chainMat[i % 2], { edges: 40, outline: false }); chain.add(m); clinks.push(m); }

    const base = new THREE.Color('#d7dde6'), cUp = new THREE.Color(C.up), cBig = new THREE.Color(C.big), cDn = new THREE.Color(C.down), linkBase = new THREE.Color('#e3e8ef');
    let last = state.theta, sOff = 0, cogA = 0;
    const tmp = V(0, 0, 0), q = new THREE.Quaternion(), ZA = V(0, 0, 1);
    function at(L, s) {   // point and heading at arc length s
      const pts = L.pts, n = pts.length; s = mod(s, L.len);
      let lo = 0, hi = n - 1;
      if (s >= pts[n - 1].s) { const a = pts[n - 1], b = pts[0]; const f = (s - a.s) / Math.max(1e-6, L.len - a.s); return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, h: Math.atan2(b.y - a.y, b.x - a.x) }; }
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pts[m].s <= s) lo = m; else hi = m; }
      const a = pts[lo], b = pts[hi], f = (s - a.s) / Math.max(1e-6, b.s - a.s);
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, h: Math.atan2(b.y - a.y, b.x - a.x) };
    }
    function pose(theta) {
      const phi = mod(theta, 360), g = gearOf(phi), r = rOf(g), z = zOf(g), beta = betaOf(g), ph = phi < 120 ? 0 : phi < 240 ? 1 : 2;
      const d = theta - last; last = theta;
      const adv = Math.abs(d) < 180 && d > 0 ? d * 0.006 : 0;     // chain moves only as theta goes forward (rider pedals)
      sOff += adv; cogA -= adv / r;
      cass.rotation.z = cogA;
      const cs = circlesOf(g, beta), Gp = cs[2], Tp = cs[3];
      // cage
      const zc = z + 0.0;
      const gW = V(Gp.x, Gp.y, zc), tW = V(Tp.x, Tp.y, zc);
      pulleys[0].position.copy(gW); pulleys[1].position.copy(tW);
      pulleys[0].rotation.z = -sOff / RP; pulleys[1].rotation.z = sOff / RP;
      span(plateO, gW.clone().setZ(zc + 0.035), tW.clone().setZ(zc + 0.035));
      span(plateI, gW.clone().setZ(zc - 0.035), tW.clone().setZ(zc - 0.035));
      plateO.scale.y += 0.12; plateI.scale.y += 0.12;
      // knuckle just behind the guide pulley; parallelogram links to the body
      const K = V(Gp.x + 0.15, Gp.y + 0.05, zc + 0.08);
      knuckle.position.copy(K);
      span(links[0], V(B.x - 0.04, B.y + 0.05, B.z - 0.04), V(K.x - 0.03, K.y + 0.05, K.z));
      span(links[1], V(B.x + 0.04, B.y - 0.05, B.z - 0.04), V(K.x + 0.03, K.y - 0.05, K.z));
      span(spring, V(B.x - 0.03, B.y - 0.04, B.z - 0.07), V(K.x + 0.02, K.y + 0.04, K.z - 0.02));
      const clamp = V(0, 0, 0).addVectors(V(B.x + 0.04, B.y - 0.05, B.z - 0.04), V(K.x + 0.03, K.y - 0.05, K.z)).multiplyScalar(0.5);
      span(cable, V(B.x + 0.04, B.y + 0.1, B.z), clamp);
      // chain
      const L = loop(cs, 0.012);
      if (L) {
        const pitch = L.len / NL;
        for (let i = 0; i < NL; i++) {
          const p = at(L, sOff + i * pitch);
          clinks[i].position.set(p.x, p.y, zc);
          clinks[i].quaternion.setFromAxisAngle(ZA, p.h);
        }
      }
      const lp = phi - ph * 120, on = smooth(0, 15, lp) * (1 - smooth(105, 120, lp)), ki = Math.round(g);
      cogMat.forEach((m, k) => m.color.copy(base).lerp(ph === 0 ? cUp : ph === 1 ? cBig : cDn, k === ki ? 0.55 * on + 0.15 : 0));
      linkMat.color.copy(linkBase).lerp(ph === 2 ? cDn : cUp, (ph === 1 ? 0 : 0.4) * on);
      state.mech.g = g; state.mech.T = TEETH[ki]; state.mech.beta = beta;
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'frame') frame.visible = on; if (key === 'chain') chain.visible = on; },
      callouts: [
        { n: 1, name: 'Cassette', at: (v) => v.set(-0.33, 0.3, ZC(4)) },
        { n: 2, name: 'Chain', at: (v) => clinks[Math.round(NL * 0.62)].getWorldPosition(v) },
        { n: 3, name: 'Parallelogram', at: (v) => links[0].getWorldPosition(v) },
        { n: 4, name: 'Guide pulley', at: (v) => pulleys[0].getWorldPosition(v).add(tmp.set(0, 0, 0.03)) },
        { n: 5, name: 'Shift cable', at: (v) => v.set(0.6, 0.0, 0.49) },
        { n: 6, name: 'Tension pulley', at: (v) => pulleys[1].getWorldPosition(v).add(tmp.set(0, 0, 0.03)) },
        { n: 7, name: 'Spring', at: (v) => spring.getWorldPosition(v) },
        { n: 8, name: 'Cage', at: (v) => plateO.getWorldPosition(v) },
      ],
      readouts: [
        { label: 'Cog', value: ({ s }) => `${s.mech.T ?? 11} teeth` },
        { label: 'Wheel turns', value: ({ s }) => `${(42 / (s.mech.T ?? 11)).toFixed(1)} per pedal turn` },
        { label: 'Cable pulled', value: ({ s }) => `${(2.3 * (s.mech.g ?? 0)).toFixed(1)} mm` },
        { label: 'Pedalling', value: ({ s }) => ((s.mech.T ?? 11) >= 21 ? { text: 'easy', cls: 'on' } : (s.mech.T ?? 11) <= 14 ? { text: 'hard', cls: 'hot' } : 'medium') },
      ],
    };
  },
};
