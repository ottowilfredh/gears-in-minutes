/* =========================================================================
   V-BRAKE (linear pull rim brake), seen from the front of the wheel.
   Two long arms pivot on bosses brazed to the fork. A cable runs from the
   curved noodle on the left arm top to a clamp on the right arm top. Pulling
   the brake lever shortens that cable, the arm tops are drawn together and
   the pads, halfway up the arms, close on the rim sidewalls.
   Wheel plane = YZ (axle along X, the rider looks along -Z at us).
   Lever pull l (0..1): pads touch the rim at l = 0.85, then squeeze.
   Cycle 360: 0..120 squeeze (pads travel), 120..240 grip (wheel slows),
   240..360 release (springs open the arms, wheel spins up again).
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const R = 2.4;                       // wheel radius to the rim braking track
const RW = 0.11;                     // half width of the rim
const PX = 0.42, PY = -0.75;         // pivot bosses at (+-PX, PY)
const ARM = 1.6, PADH = 0.75;        // arm length, pad height above the pivot
const GAP = 0.08;                    // pad clearance each side (about 2 mm in real life)
const AC = GAP / PADH, AMAX = AC + 0.008;
const C = { sq: HUES.blue, grip: HUES.red, rel: HUES.ochre };

const pullOf = (phi) => {
  const p = mod(phi, 360);
  if (p < 120) return 0.85 * smooth(4, 116, p);
  if (p < 240) return 0.85 + 0.15 * smooth(122, 160, p);
  return 1 - smooth(244, 282, p);
};
const angOf = (l) => (Math.min(l, 0.85) / 0.85) * AC + (Math.max(0, l - 0.85) / 0.15) * (AMAX - AC);
const speedOf = (phi) => {
  const p = mod(phi, 360);
  if (p < 120) return 1;
  if (p < 240) return 1 - 0.78 * smooth(124, 236, p);
  return 0.22 + 0.78 * smooth(268, 356, p);
};
const forceOf = (l) => clamp01((l - 0.85) / 0.15);

export default {
  id: 'vbrake',
  meta: {
    pageTitle: 'How a V-Brake Works',
    fig: 'Fig. 34',
    caption: 'V-brake · linear pull rim brake · two arms · noodle and cable',
    title: 'How a small squeeze <em>stops a whole bike</em>',
    lede: 'A V-brake has two long arms that pivot on the fork. A short cable pull at the top closes the brake pads on the rim, and long arms turn a gentle squeeze into a hard grip.',
    titleBlock: { title: 'V-brake', dwg: 'BIK-34-360' },
    alt: 'Interactive 3D V-brake with two pivoting arms, noodle, cable, brake pads and a spinning rim',
    layout: 'figure',
  },
  cycle: 360,
  start: 274.2,
  phases: [
    { name: 'Squeeze', nick: 'sq', list: 'Squeeze', short: 'SQUEEZE', key: 'Cable draws the arm tops together', color: C.sq,
      text: 'Pulling the brake lever shortens the cable between the arm tops. Both arms swing on their pivots and the pads move in toward the rim.' },
    { name: 'Grip', nick: 'grip', list: 'Grip', short: 'GRIP', key: 'Pads clamp the spinning rim', color: C.grip,
      text: 'The pads touch the rim and squeeze it from both sides. The cable pulls at the very top of each arm, twice as far from the pivot as the pad, so the pads press twice as hard as the cable pulls. Friction turns speed into heat and the wheel slows down.' },
    { name: 'Release', nick: 'rel', list: 'Release', short: 'RELEASE', key: 'Springs push the arms open', color: C.rel,
      text: 'Let go of the lever and a small spring at each pivot pushes its arm back out. The pads leave the rim and the wheel is free to spin again.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Brake', short: 'Brake', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'How often the rider brakes.',
    input: 0.13,
    target: (x) => 6 + 54 * x,
    inputFormat: (x) => `${(6 + 54 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [6, 2, 1],
  speed: 6,
  gauge: { max: 60, red: 61, minor: 2, major: 10, label: 'Per min', unit: '/min', value: (s) => s.rate, readout: (v) => v.toFixed(0) },
  plot: { label: 'Pad force vs cycle', x: (phi) => phi / 360, y: (phi) => 100 * forceOf(pullOf(phi)), yUnit: '%', xTicks: ['free', 'cycle', 'free'], yMin: 100 },
  chart: { label: 'Cycle chart', note: 'The pads only press once they touch the rim.', markers: [] },
  layers: [{ key: 'wheel', label: 'Wheel', on: true }, { key: 'fork', label: 'Fork', on: true }],
  view: PORTRAIT
    ? { target: [0, 0.0, 0], dir: [1.0, 1.0, 5.0], radius: 1.08, radiusFigure: 1.08, radiusCompact: 1.08, minDist: 3, maxDist: 30,
        box: [[-0.75, -0.95, -0.4], [0.75, 0.95, 0.4]] }
    : { target: [0, 0.0, 0], dir: [1.1, 0.75, 5.0], radius: 1.25, radiusFigure: 1.25, radiusCompact: 1.3, minDist: 3, maxDist: 30,
        box: [[-0.9, -0.95, -0.4], [0.9, 0.95, 0.4]] },
  compactCallouts: [1, 2, 3, 4, 5, 6],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon, springGeometry } = kit;
    const root = new THREE.Group(); scene.add(root);
    const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
    const UP = V(0, 1, 0);
    const span = (mesh, a, b) => { const d = b.clone().sub(a); mesh.position.copy(a).addScaledVector(d, 0.5); mesh.scale.set(1, d.length(), 1); mesh.quaternion.setFromUnitVectors(UP, d.normalize()); };

    // ---- wheel: rim, tyre, spokes; axle along X at (0, -R) ----
    const wheel = new THREE.Group(); wheel.position.set(0, -R, 0); root.add(wheel);
    const spin = new THREE.Group(); wheel.add(spin);
    const A0 = -55 * D2R, A1 = 7 * D2R;   // cutaway: only the arc near the brake is drawn (rim and tyre look the same as they turn)
    const prof = [[R - 0.16, -0.08], [R - 0.1, -RW], [R + 0.12, -RW], [R + 0.12, -RW + 0.025], [R + 0.135, -RW + 0.03], [R + 0.135, RW - 0.03], [R + 0.12, RW - 0.025], [R + 0.12, RW], [R - 0.1, RW], [R - 0.16, 0.08], [R - 0.16, -0.08]]
      .map(([r, x]) => new THREE.Vector2(r, x));
    const rimMat = toon('#dfe4ec');
    wheel.add(part(new THREE.LatheGeometry(prof, 40, 1.5 * Math.PI + A0, A1 - A0).rotateZ(-Math.PI / 2), rimMat, { edges: 50, outline: false }));
    wheel.add(part(new THREE.TorusGeometry(R + 0.3, 0.17, 20, 40, A1 - A0).rotateZ(Math.PI / 2 + A0).rotateY(Math.PI / 2), toon('#c3c9d3'), { edges: 50, outline: false }));
    const capMat = toon('#ccd3dd');
    const rimShape = new THREE.Shape(prof.map((p) => new THREE.Vector2(p.y, p.x)));
    const tyreShape = new THREE.Shape(); tyreShape.absarc(0, R + 0.3, 0.17, 0, Math.PI * 2, false);
    for (const d of [A0, A1]) {
      wheel.add(part(new THREE.ShapeGeometry(rimShape).rotateX(d), capMat, { outline: false }));
      wheel.add(part(new THREE.ShapeGeometry(tyreShape, 24).rotateX(d), capMat, { outline: false }));
    }
    const knobs = [];
    for (let k = 0; k < 72; k++) {
      const a = (k / 72) * Math.PI * 2, g = new THREE.Group(); g.rotation.x = a; spin.add(g);
      g.add(part(new THREE.BoxGeometry(0.2, 0.035, 0.05).translate(0, R + 0.465, 0), toon('#aab2be'), { edges: false }));
      knobs.push({ g, a });
    }
    const stick = new THREE.Group(); spin.add(stick);
    stick.add(part(new THREE.BoxGeometry(0.03, 0.06, 0.16).translate(-RW - 0.012, R + 0.04, 0), toon(HUES.red), { outline: false }));
    knobs.push({ g: stick, a: 0 });

    // ---- fork legs and bosses (fixed) ----
    const fork = new THREE.Group(); root.add(fork);
    for (const s of [-1, 1]) {
      fork.add(ghost(new THREE.CylinderGeometry(0.075, 0.09, 2.2, 24).translate(0, 0.0, 0).rotateZ(-s * 0.06).translate(s * 0.5, -0.15, -0.12)));
      fork.add(part(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 16).rotateX(Math.PI / 2).translate(s * PX, PY, -0.04), M.dark));
    }

    // ---- arms ----
    const armMat = [toon('#e3e8ef'), toon('#e3e8ef')];
    const padMat = [toon('#9aa3b1'), toon('#9aa3b1')];
    const arms = [];
    for (const s of [-1, 1]) {
      const i = s < 0 ? 0 : 1;
      const g = new THREE.Group(); g.position.set(s * PX, PY, 0.06); root.add(g);
      g.add(part(new THREE.BoxGeometry(0.07, ARM + 0.08, 0.05).translate(0, ARM / 2 - 0.02, 0), armMat[i]));
      g.add(part(new THREE.CylinderGeometry(0.055, 0.055, 0.08, 20).rotateX(Math.PI / 2), armMat[i]));
      g.add(part(springGeometry(0.06, 3, 0.012).scale(1, 0.1, 1).rotateX(Math.PI / 2).translate(0, 0, -0.08), M.steel, { outline: false }));
      // pad post and pad, pointing at the rim
      const inX = -s * (PX - RW - GAP - 0.035);
      g.add(part(new THREE.CylinderGeometry(0.018, 0.018, Math.abs(inX), 10).rotateZ(Math.PI / 2).translate(inX / 2, PADH, 0), M.dark));
      const pad = part(new THREE.BoxGeometry(0.07, 0.09, 0.34).translate(inX, PADH, 0), padMat[i]);
      g.add(pad);
      g.add(part(new THREE.BoxGeometry(0.03, 0.1, 0.36).translate(inX + s * 0.045, PADH, 0), M.steel));
      arms.push(g);
    }
    // noodle on the left arm top, cable clamp on the right arm top
    const noodleCurve = new THREE.CatmullRomCurve3([V(0.0, ARM + 0.03, 0), V(0.02, ARM + 0.2, 0), V(-0.12, ARM + 0.42, 0), V(-0.36, ARM + 0.55, 0)]);
    arms[0].add(part(new THREE.TubeGeometry(noodleCurve, 30, 0.028, 10), M.steel));
    arms[0].add(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.36, ARM + 0.55, 0), V(-0.62, ARM + 0.66, 0), V(-0.9, ARM + 0.7, 0)]), 20, 0.04, 10), toon('#aeb6c3')));
    arms[1].add(part(new THREE.CylinderGeometry(0.04, 0.04, 0.07, 6).rotateZ(Math.PI / 2).translate(0.0, ARM, 0.0), M.dark));
    const cable = part(new THREE.CylinderGeometry(0.009, 0.009, 1, 6), toon('#7f8897'), { outline: false });
    root.add(cable);
    const boot = part(new THREE.CylinderGeometry(0.03, 0.03, 1, 10), toon('#aab3c0'));
    root.add(boot);

    const base = new THREE.Color('#e3e8ef'), padBase = new THREE.Color('#9aa3b1'), cSq = new THREE.Color(C.sq), cGrip = new THREE.Color(C.grip), cRel = new THREE.Color(C.rel);
    let last = state.theta, wa = 0;
    const tL = new THREE.Vector3(), tR = new THREE.Vector3(), mid = new THREE.Vector3();
    function pose(theta) {
      const phi = mod(theta, 360), l = pullOf(phi), a = angOf(l), w = speedOf(phi), f = forceOf(l), ph = phi < 120 ? 0 : phi < 240 ? 1 : 2;
      arms[0].rotation.z = -a; arms[1].rotation.z = a;
      const d = theta - last; last = theta;
      if (Math.abs(d) < 180 && d > 0) wa += d * w * 0.022;   // wheel turns only as theta moves forward
      spin.rotation.x = -wa;
      for (const k of knobs) { const e = mod(k.a - wa + Math.PI, 2 * Math.PI) - Math.PI; k.g.visible = e > A0 + 0.01 && e < A1 - 0.01; }
      arms[0].localToWorld(tL.set(0.0, ARM + 0.03, 0));
      arms[1].localToWorld(tR.set(0.0, ARM, 0));
      span(cable, tL, tR);
      mid.copy(tL).lerp(tR, 0.22); span(boot, tL, mid);
      const lp = phi - ph * 120, on = smooth(0, 15, lp) * (1 - smooth(105, 120, lp));
      for (let i = 0; i < 2; i++) {
        armMat[i].color.copy(base).lerp(ph === 0 ? cSq : ph === 1 ? cGrip : cRel, 0.4 * on);
        padMat[i].color.copy(padBase).lerp(cGrip, 0.75 * f);
      }
      state.mech.l = l; state.mech.gap = Math.max(0, 1 - Math.min(l, 0.85) / 0.85); state.mech.f = f; state.mech.w = w;
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'wheel') wheel.visible = on; if (key === 'fork') fork.visible = on; },
      callouts: [
        { n: 1, name: 'Brake pad', at: (v) => arms[1].localToWorld(v.set(-(PX - RW - GAP - 0.035), PADH - 0.04, 0.17)) },
        { n: 2, name: 'Rim', at: (v) => v.set(-RW, -0.12, 0.25) },
        { n: 3, name: 'Arm', at: (v) => arms[1].localToWorld(v.set(0.035, ARM * 0.82, 0.02)) },
        { n: 4, name: 'Pivot boss', at: (v) => v.set(-PX, PY, 0.1) },
        { n: 5, name: 'Noodle', at: (v) => arms[0].localToWorld(v.set(0.015, ARM + 0.2, 0.02)) },
        { n: 6, name: 'Cable', at: (v) => v.copy(tL).lerp(tR, 0.6) },
        { n: 7, name: 'Return spring', at: (v) => v.set(PX, PY + 0.05, -0.1) },
        { n: 8, name: 'Tyre', at: (v) => v.set(0.12, 0.42, 0.1) },
      ],
      readouts: [
        { label: 'Cable pull', value: ({ s }) => `${(9 * (s.mech.l ?? 0)).toFixed(1)} mm` },
        { label: 'Pad gap', value: ({ s }) => `${(2 * (s.mech.gap ?? 1)).toFixed(1)} mm` },
        { label: 'Pad force', value: ({ s }) => ((s.mech.f ?? 0) > 0.02 ? { text: `${Math.round(400 * s.mech.f)} N`, cls: 'hot' } : '0 N') },
        { label: 'Wheel', value: ({ s }) => `${Math.round(25 * (s.mech.w ?? 1))} km/h` },
      ],
    };
  },
};
