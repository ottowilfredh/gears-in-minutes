/* =========================================================================
   PERISTALTIC PUMP: a two-roller rotor squeezing a soft tube against a
   U-shaped track. theta = rotor angle (degrees, counter-clockwise).
   The tube runs down the left wall, round the bottom of the track and up
   the right wall, so liquid moves left to right. A roller seals the tube
   where the gap between it and the wall is under SEAL; that happens from
   A_IN to A_OUT (solved from the geometry below), a little more than half a
   turn, so with two rollers 180 deg apart there is always at least one
   roller sealing the tube: liquid can never run back.
   theta 0 = roller 1 just seals at the inlet. Phase 1: roller 1 pushes the
   trapped dose round. Phase 2: roller 1 lifts off at the outlet and travels
   back over the open top while roller 2 does the pushing.
   Tube thickness at each point = the free gap between the roller and the
   wall, capped at the round tube's diameter (it springs back open).
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

const RA = 0.75, RW = 0.22, RT = 1.01, TR = 0.12, LEG = 1.45, SEAL = 0.06;   // roller orbit, roller radius, track wall, tube radius, leg height, sealed gap
// free gap between roller centred at angle a (deg) and the wall at a tube point (outer wall point q)
const rollerAt = (a) => [RA * Math.cos(a * D2R), RA * Math.sin(a * D2R)];
const gapAt = (qx, qy, a) => { const [rx, ry] = rollerAt(a); return Math.hypot(qx - rx, qy - ry) - RW; };
// tube path as outer-wall points with inward normals: left leg (top to bottom), arc 180..360, right leg (bottom to top)
const PATH = (() => {
  const p = [], nL = 22, nA = 60;
  for (let k = 0; k < nL; k++) { const y = LEG - (LEG * k) / nL; p.push({ q: [-RT, y], n: [1, 0], t: [0, -1] }); }
  for (let k = 0; k <= nA; k++) { const a = (180 + (180 * k) / nA) * D2R; p.push({ q: [RT * Math.cos(a), RT * Math.sin(a)], n: [-Math.cos(a), -Math.sin(a)], t: [-Math.sin(a), Math.cos(a)] }); }
  for (let k = 1; k <= nL; k++) { const y = (LEG * k) / nL; p.push({ q: [RT, y], n: [-1, 0], t: [0, 1] }); }
  return p;
})();
const minGap = (a) => Math.min(...PATH.map(({ q }) => gapAt(q[0], q[1], a)));
const solve = (from, dir) => { let a = from; for (let k = 0; k < 4000; k++, a += dir * 0.05) if (minGap(a) > SEAL) return a - dir * 0.05; return from; };
const A_IN = solve(270, -1), A_OUT = solve(270, 1);            // ~167 and ~373 deg
const PUSH = A_OUT - A_IN;
const ML_PER_TURN = 2.4;
const C = { push: HUES.blue, back: HUES.ochre };

export default {
  id: 'peristaltic',
  meta: {
    pageTitle: 'How a Peristaltic Pump Works',
    fig: 'Fig. 19',
    caption: 'Peristaltic pump · two rollers · soft tube in a U track',
    title: 'How a pump <em>never touches</em> the liquid',
    lede: 'Rollers squeeze a soft tube shut and roll along it, pushing the liquid ahead like toothpaste. The liquid only ever touches the inside of the tube.',
    titleBlock: { title: 'Peristaltic pump', dwg: 'PMP-19-360' },
    alt: 'Interactive 3D peristaltic pump with two rollers squeezing a tube',
    layout: 'figure',
  },
  cycle: 360,
  start: 228,
  phases: [
    { name: 'Squeeze and push', nick: 'push', list: 'Push', short: 'PUSH', key: 'Roller 1 sealing', color: C.push,
      text: 'Roller 1 pinches the tube shut at the inlet and rolls along it, pushing the liquid ahead of it to the outlet. Behind it, the squashed tube springs back open and sucks fresh liquid in.' },
    { name: 'Lift off', nick: 'release', list: 'Release', short: 'RELEASE', key: 'Roller 2 sealing', color: C.back,
      text: 'Roller 1 rolls off the tube at the outlet. Roller 2 is already pinching the tube at the inlet, so the liquid can never run back, and now it pushes the next dose along.' },
  ],
  bounds: () => [0, PUSH],
  instances: { count: 1, label: 'Roller', short: 'Roller', offset: [0] },
  driver: {
    inputLabel: 'Rotor speed',
    inputHint: 'Each turn moves the same small dose, so the speed sets the dose exactly.',
    input: 0.0,
    target: (x) => 30 + 90 * x,
    inputFormat: (x) => `${Math.round(30 + 90 * x)} turns per min`,
    inertia: 1.4,
    degPerSec: (rpm) => (rpm / 60) * 360,
  },
  speeds: [9, 3, 1],
  speed: 9,
  gauge: { max: 130, red: 120, minor: 5, major: 20, label: 'RPM', unit: 'rpm', value: (s) => s.rate, readout: (v) => Math.round(v) },
  plot: { label: 'Rollers sealing vs rotor angle', x: (phi) => phi / 360, y: (phi) => (phi < PUSH ? 1 : 0) + (mod(phi + 180, 360) < PUSH ? 1 : 0), yUnit: 'rollers', xTicks: ['0°', 'rotor angle', '360°'], yMin: 2.2 },
  chart: { label: 'Cycle chart', note: 'Each roller seals the tube for a bit more than half a turn, so one is always sealing.', markers: [{ at: 180, kind: 'tick' }] },
  layers: [{ key: 'casing', label: 'Track', on: true }, { key: 'liquid', label: 'Liquid', on: true }],
  view: { target: [0, 0.2, 0], dir: [1.2, 1.1, 6.4], radius: 1.95, radiusFigure: 1.95, radiusCompact: 1.65, minDist: 4, maxDist: 30,
          box: [[-1.3, -1.3, -0.4], [1.3, 1.65, 0.5]] },
  compactCallouts: [2, 3, 4, 6, 7],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, markLine, stream, toon } = kit;
    const root = new THREE.Group(); scene.add(root);
    state.mech.ml = 0;
    const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
    const zCyl = (r, len, seg = 32) => new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2);

    /* rotor: hub, two arms, two rollers on their own axles */
    const rotor = new THREE.Group(); root.add(rotor);
    rotor.add(part(zCyl(0.3, 0.16, 40).translate(0, 0, 0.18), M.alloy));
    rotor.add(part(zCyl(0.08, 0.7, 20), M.dark));
    rotor.add(part(new THREE.BoxGeometry(2 * RA, 0.16, 0.06).translate(0, 0, 0.25), M.steel));
    const hubMark = markLine(0.2, 0.08); hubMark.position.z = 0.265; rotor.add(hubMark);
    const rollers = [0, 1].map((k) => {
      const axle = new THREE.Group(); axle.position.set(k ? -RA : RA, 0, 0); rotor.add(axle);
      axle.add(part(zCyl(0.05, 0.6, 16), M.dark));
      const roll = new THREE.Group(); axle.add(roll);
      roll.add(part(zCyl(RW, 0.4, 40), k ? M.steel : M.alloy));
      const mk = markLine(0.14, 0.06); mk.position.z = 0.205; roll.add(mk);
      return { axle, roll };
    });

    /* track: U-shaped wall (ghost) */
    const casing = new THREE.Group(); root.add(casing);
    const ts = new THREE.Shape(), TW = 0.14;
    ts.moveTo(-RT, LEG); ts.lineTo(-RT, 0); ts.absarc(0, 0, RT, Math.PI, Math.PI * 2, false); ts.lineTo(RT, LEG); ts.lineTo(RT + TW, LEG); ts.lineTo(RT + TW, 0);
    ts.absarc(0, 0, RT + TW, 0, -Math.PI, true); ts.lineTo(-RT - TW, LEG); ts.closePath();
    casing.add(ghost(new THREE.ExtrudeGeometry(ts, { depth: 0.5, bevelEnabled: false, curveSegments: 48 }).translate(0, 0, -0.25)));
    const plate = ghost(new THREE.CylinderGeometry(RT + TW, RT + TW, 0.05, 48).rotateX(Math.PI / 2)); plate.position.z = -0.3; casing.add(plate);

    /* tube: one short segment per path point, squashed by the rollers */
    const tubeMat = toon('#9aa4b3', { transparent: true, opacity: 0.38, depthWrite: false });
    const liqMat = toon(C.push, { transparent: true, opacity: 0.4, depthWrite: false });
    const liquid = new THREE.Group(); root.add(liquid);
    const segs = PATH.map((p, k) => {
      const nxt = PATH[Math.min(k + 1, PATH.length - 1)], prv = PATH[Math.max(k - 1, 0)];
      const len = Math.hypot(nxt.q[0] - prv.q[0], nxt.q[1] - prv.q[1]) / 2 + 0.012;
      const g = new THREE.Group(); g.rotation.z = Math.atan2(p.t[1], p.t[0]) - Math.PI / 2; root.add(g);
      const t = new THREE.Mesh(new THREE.CylinderGeometry(TR, TR, len, 16), tubeMat); g.add(t);
      const l = new THREE.Mesh(new THREE.CylinderGeometry(TR * 0.8, TR * 0.8, len, 12), liqMat); liquid.add(l);
      return { p, g, t, l };
    });
    for (const sx of [-1, 1]) { const f = part(new THREE.CylinderGeometry(TR + 0.04, TR + 0.04, 0.1, 24), M.steel); f.position.set(sx * (RT - TR), LEG + 0.05, 0); root.add(f); }
    const center = PATH.map(({ q, n }) => V(q[0] + n[0] * TR, q[1] + n[1] * TR, 0.0));
    const sFlow = stream([V(-RT + TR, LEG + 0.15, 0)].concat(center, [V(RT - TR, LEG + 0.15, 0)]), C.push, { count: 56, size: 5, parent: liquid });
    sFlow.points.renderOrder = 4;
    const flowLen = sFlow.curve.getLength();

    let last = state.theta;
    const ax = new THREE.Vector3();
    function pose(theta, dt, s) {
      const phi = mod(theta, 360), a1 = theta + A_IN, a2 = a1 + 180;
      rotor.rotation.z = a1 * D2R;
      for (const r of rollers) r.roll.rotation.z = -a1 * D2R * (RT - SEAL / 2) / RW;   // rolls along the tube
      for (const sg of segs) {
        const { q, n } = sg.p;
        const free = Math.min(gapAt(q[0], q[1], a1), gapAt(q[0], q[1], a2));
        const th = Math.max(0.025, Math.min(2 * TR, free)), k = th / (2 * TR);
        const cx = q[0] + n[0] * th / 2, cy = q[1] + n[1] * th / 2;
        sg.g.position.set(cx, cy, 0);
        sg.g.scale.set(k, 1, 1 + 0.45 * (1 - k));
        sg.l.position.set(cx, cy, 0); sg.l.rotation.z = sg.g.rotation.z; sg.l.scale.set(Math.max(0.001, k - 0.15) / 0.85, 1, (1 + 0.45 * (1 - k)) * 0.95);
        sg.l.visible = k > 0.2;
      }
      const d = theta - last; last = theta;
      if (Math.abs(d) < 180) {
        const f = (Math.max(0, d) * D2R * (RT - TR)) / flowLen;      // liquid moves with the pinch points
        sFlow.advance(f);
        if (d > 0) s.mech.ml += (ML_PER_TURN * d) / 360;
      }
      sFlow.mat.opacity = 0.9;
    }
    const pinch = (v, a) => { const [rx, ry] = rollerAt(a); const m = Math.hypot(rx, ry); return v.set((rx / m) * (RT - 0.04), (ry / m) * (RT - 0.04), 0.15); };
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'casing') casing.visible = on; if (key === 'liquid') liquid.visible = on; },
      callouts: [
        { n: 1, name: 'Rotor', at: (v) => rotor.localToWorld(v.set(0, 0.2, 0.26)) },
        { n: 2, name: 'Roller 1', at: (v) => rollers[0].axle.localToWorld(v.set(0, 0.12, 0.2)) },
        { n: 3, name: 'Roller 2', at: (v) => rollers[1].axle.localToWorld(v.set(0, -0.12, 0.2)) },
        { n: 4, name: 'Soft tube', at: (v, s) => v.set(-0.62, -0.78, 0.1) },
        { n: 5, name: 'Pinch point', at: (v, s) => pinch(v, mod(s.theta, 360) < PUSH ? s.theta + A_IN : s.theta + A_IN + 180) },
        { n: 6, name: 'Inlet', at: (v) => v.set(-RT + TR, LEG - 0.1, 0.1) },
        { n: 7, name: 'Outlet', at: (v) => v.set(RT - TR, LEG - 0.1, 0.1) },
        { n: 8, name: 'Track', at: (v) => v.set(0.55, -RT - 0.07, 0.25) },
      ],
      readouts: [
        { label: 'Rotor angle', value: ({ phi }) => `${Math.round(phi)}°` },
        { label: 'Roller 1', value: ({ phi }) => (phi < PUSH ? { text: 'squeezing', cls: 'on' } : 'lifted off') },
        { label: 'Tube sealed by', value: ({ phi }) => { const n = (phi < PUSH ? 1 : 0) + (mod(phi + 180, 360) < PUSH ? 1 : 0); return n === 2 ? { text: '2 rollers', cls: 'on' } : '1 roller'; } },
        { label: 'Pumped', value: ({ s }) => `${(s.mech.ml ?? 0).toFixed(1)} mL` },
      ],
    };
  },
};
