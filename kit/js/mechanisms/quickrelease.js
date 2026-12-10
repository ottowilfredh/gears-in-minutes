/* =========================================================================
   QUICK RELEASE SKEWER clamping a wheel hub in the fork dropouts.
   A thin rod runs through the hollow axle. A nut sits on one end, a cam
   lever on the other. The cam is an eccentric on the lever's pivot pin:
   turning the lever pulls the rod toward it, squeezing both dropouts between
   the nut and the cam housing. The cam lift peaks about 10 degrees before
   the lever is fully closed, so the clamp force pushes a closed lever further
   shut against its stop: it is locked "over centre".
   Axle along X, fork legs along +Y. Lever pin along Z on the +X end.
   a (deg): lever angle, 0 = folded along the fork leg (closed), 95 = open.
   Cycle 360: 0..120 closing, 120..240 over centre, 240..360 open again.
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const DX = 0.5;                     // dropout inner faces at +-DX
const GAP = 0.045;                  // nut clearance when the lever is open (exaggerated)
const PEAK = 10, OPEN = 90, TOUCH = 0.6;
const C = { close: HUES.blue, lock: HUES.red, open: HUES.ochre };

const angOf = (phi) => {
  const p = mod(phi, 360);
  if (p < 120) return OPEN - (OPEN - 12) * smooth(6, 116, p);
  if (p < 240) return 12 * (1 - smooth(124, 168, p));
  return OPEN * smooth(250, 300, p);
};
const liftOf = (a) => (1 + Math.cos((Math.PI * (a - PEAK)) / (OPEN + 5))) / 2;   // cam lift 0..1, peak at 10 deg
const forceOf = (a) => clamp01((liftOf(a) - TOUCH) / (1 - TOUCH));             // clamp force once the gap is gone
const travelOf = (a) => GAP * Math.min(1, liftOf(a) / TOUCH);

export default {
  id: 'quickrelease',
  meta: {
    pageTitle: 'How a Bike Quick Release Works',
    fig: 'Fig. 36',
    caption: 'Quick release skewer · eccentric cam lever · over centre lock',
    title: 'How one lever <em>locks a wheel on</em>',
    lede: 'A quick release holds a bike wheel with no tools. A cam on the lever pulls a thin rod through the axle and clamps the fork, and a clever over centre trick keeps it shut.',
    titleBlock: { title: 'Quick release skewer', dwg: 'BIK-36-360' },
    alt: 'Interactive 3D bicycle quick release skewer with cam lever, rod, nut, hub and fork dropouts',
    layout: 'figure',
  },
  cycle: 360,
  start: 273.2,
  phases: [
    { name: 'Closing', nick: 'close', list: 'Closing', short: 'CLOSING', key: 'Cam pulls the rod', color: C.close,
      text: 'Swinging the lever turns an off centre cam on its pivot pin. The cam pulls the rod through the hollow axle, and the nut on the far end squeezes the fork from both sides.' },
    { name: 'Over centre', nick: 'lock', list: 'Over centre', short: 'OVER CENTRE', key: 'Peak passed, lever locks', color: C.lock,
      text: 'The pull is strongest just before the lever is fully closed. Pushed past that point, the clamping force itself presses the lever shut against its stop, so it cannot shake open.' },
    { name: 'Open', nick: 'open', list: 'Open', short: 'OPEN', key: 'Pull back over the peak', color: C.open,
      text: 'To open it you pull the lever back over the peak. After that the cam lets the rod go, the squeeze disappears and the wheel drops out of the fork.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Skewer', short: 'Skewer', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'How often the lever is opened and closed.',
    input: 0.13,
    target: (x) => 6 + 54 * x,
    inputFormat: (x) => `${(6 + 54 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [6, 2, 1],
  speed: 6,
  gauge: { max: 60, red: 61, minor: 2, major: 10, label: 'Per min', unit: '/min', value: (s) => s.rate, readout: (v) => v.toFixed(0) },
  plot: { label: 'Clamp force vs lever angle', x: (phi) => phi / 360, y: (phi) => 100 * forceOf(angOf(phi)), yUnit: '%', xTicks: ['open', 'cycle', 'open'], yMin: 100 },
  chart: { label: 'Cycle chart', note: 'The force peaks a little before the lever is shut.', markers: [] },
  layers: [{ key: 'fork', label: 'Fork', on: true }, { key: 'hub', label: 'Hub', on: true }],
  view: PORTRAIT
    ? { target: [0.12, 0.25, 0], dir: [1.0, 0.8, 5.0], radius: 1.1, radiusFigure: 1.1, radiusCompact: 1.1, minDist: 3, maxDist: 30,
        box: [[-0.8, -0.5, -0.35], [1.35, 1.0, 0.35]] }
    : { target: [0.15, 0.25, 0], dir: [1.0, 0.8, 5.0], radius: 1.3, radiusFigure: 1.3, radiusCompact: 1.35, minDist: 3, maxDist: 30,
        box: [[-0.9, -0.45, -0.35], [1.4, 1.1, 0.35]] },
  compactCallouts: [1, 2, 3, 4, 5, 6],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon, springGeometry } = kit;
    const root = new THREE.Group(); scene.add(root);
    const xCylG = (r, len, seg = 32) => new THREE.CylinderGeometry(r, r, len, seg).rotateZ(Math.PI / 2);

    // ---- fork: two dropouts with slots and the legs above ----
    const fork = new THREE.Group(); root.add(fork);
    const dropMat = toon('#d3dae4');
    for (const s of [-1, 1]) {
      const sh = new THREE.Shape();
      sh.moveTo(-0.13, 0.75); sh.lineTo(-0.13, 0.04); sh.absarc(-0.08, -0.03, 0.05, Math.PI * 0.75, Math.PI * 1.5, false);
      sh.lineTo(-0.035, -0.08); sh.lineTo(-0.035, 0.0); sh.absarc(0, 0, 0.035, Math.PI, 0, true); sh.lineTo(0.035, -0.08);
      sh.lineTo(0.09, -0.08); sh.absarc(0.09, -0.02, 0.06, -Math.PI / 2, 0, false); sh.lineTo(0.15, 0.75); sh.lineTo(-0.13, 0.75);
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false, curveSegments: 12 }).translate(0, 0, -0.025).rotateY(Math.PI / 2).translate(s * (DX + 0.025), 0, 0);
      fork.add(part(g, dropMat));
      fork.add(ghost(new THREE.CylinderGeometry(0.075, 0.075, 0.9, 20).translate(s * (DX + 0.025), 1.2, 0.01)));
    }

    // ---- hub: shell, flanges, spoke stubs, locknuts (fixed) ----
    const hub = new THREE.Group(); root.add(hub);
    hub.add(part(xCylG(0.1, 0.62), toon('#e4e8ee')));
    for (const s of [-1, 1]) {
      hub.add(part(xCylG(0.25, 0.03, 40).translate(s * 0.27, 0, 0), toon('#e4e8ee')));
      hub.add(part(xCylG(0.07, 0.07, 6).translate(s * (DX - 0.035), 0, 0), M.dark));     // locknut
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2 + (s > 0 ? 0.3 : 0);
        hub.add(part(new THREE.CylinderGeometry(0.009, 0.009, 0.5, 6).translate(0, 0.47, 0).rotateX(a).translate(s * 0.27, 0, 0), M.steel, { outline: false }));
      }
    }
    hub.add(ghost(xCylG(0.045, 2 * DX - 0.01)));   // hollow axle

    // ---- skewer: rod, nut and springs move with the rod ----
    const rod = new THREE.Group(); root.add(rod);
    rod.add(part(xCylG(0.02, 1.36).translate(0.06, 0, 0), M.steel));
    const nutMat = toon('#c7ced9');
    rod.add(part(xCylG(0.085, 0.09, 10).translate(-DX - 0.05 - 0.045 - GAP, 0, 0), nutMat));
    const springL = part(springGeometry(0.05, 4, 0.008), M.steel, { outline: false }); springL.rotation.z = -Math.PI / 2;
    root.add(springL);
    // cam housing (cup) pressed on the outer face of the right dropout
    const housing = part(xCylG(0.08, 0.08, 32).translate(DX + 0.05 + 0.04, 0, 0), toon('#c7ced9'));
    root.add(housing);
    // lever: pivot pin along Z at the rod end, eccentric cam, long handle
    const PIN = DX + 0.05 + 0.08 + 0.07;
    const lever = new THREE.Group(); lever.position.set(PIN, 0, 0); rod.add(lever);
    const camMat = toon('#e2e7ee');
    const E = 0.022;
    lever.add(part(new THREE.CylinderGeometry(0.07, 0.07, 0.07, 32).rotateX(Math.PI / 2).translate(-E * Math.cos(PEAK * D2R), -E * Math.sin(PEAK * D2R), 0), camMat));
    lever.add(part(new THREE.CylinderGeometry(0.015, 0.015, 0.11, 12).rotateX(Math.PI / 2), M.dark));
    const handleShape = new THREE.Shape();
    handleShape.moveTo(-0.04, 0.02); handleShape.lineTo(0.045, 0.02); handleShape.quadraticCurveTo(0.07, 0.4, 0.05, 0.78); handleShape.quadraticCurveTo(0.0, 0.84, -0.03, 0.78); handleShape.lineTo(-0.04, 0.02);
    const handleMat = toon('#e9edf2');
    lever.add(part(new THREE.ExtrudeGeometry(handleShape, { depth: 0.045, bevelEnabled: false }).scale(1, 0.75, 1).translate(0, 0, -0.0225), handleMat));

    const base = new THREE.Color('#e9edf2'), cC = new THREE.Color(C.close), cL = new THREE.Color(C.lock), cO = new THREE.Color(C.open), dBase = new THREE.Color('#d3dae4');
    function pose(theta) {
      const phi = mod(theta, 360), a = angOf(phi), f = forceOf(a), t = travelOf(a), ph = phi < 120 ? 0 : phi < 240 ? 1 : 2;
      rod.position.x = t;
      lever.rotation.z = -a * D2R;
      springL.position.set(-DX - 0.05 - GAP + t, 0, 0);   // conical spring between the nut and the dropout
      springL.scale.y = Math.max(0.003, GAP - t);
      const lp = phi - ph * 120, on = smooth(0, 15, lp) * (1 - smooth(105, 120, lp));
      handleMat.color.copy(base).lerp(ph === 0 ? cC : ph === 1 ? cL : cO, 0.45 * on);
      dropMat.color.copy(dBase).lerp(cL, 0.5 * f);
      state.mech.a = a; state.mech.f = f;
      const slope = -Math.sin((Math.PI * (a - PEAK)) / (OPEN + 5));   // sign of d(lift)/da
      state.mech.lock = f > 0.05 ? (slope > 0 ? 'shut' : 'open') : 'none';
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'fork') fork.visible = on; if (key === 'hub') hub.visible = on; },
      callouts: [
        { n: 1, name: 'Cam lever', at: (v) => lever.localToWorld(v.set(0.02, 0.45, 0.03)) },
        { n: 2, name: 'Eccentric cam', at: (v) => lever.localToWorld(v.set(-0.06, -0.03, 0.04)) },
        { n: 3, name: 'Rod', at: (v) => v.set(-0.62 + rod.position.x, 0, 0.02) },
        { n: 4, name: 'Dropout', at: (v) => v.set(DX + 0.05, 0.42, 0.05) },
        { n: 5, name: 'Nut', at: (v) => v.set(-DX - 0.1 - GAP + rod.position.x, 0.06, 0.06) },
        { n: 6, name: 'Hub', at: (v) => v.set(-0.1, 0.1, 0.04) },
        { n: 7, name: 'Hollow axle', at: (v) => v.set(0.4, 0.045, 0) },
      ],
      readouts: [
        { label: 'Lever', value: ({ s }) => `${Math.round(s.mech.a ?? OPEN)} deg` },
        { label: 'Clamp force', value: ({ s }) => ((s.mech.f ?? 0) > 0.02 ? { text: `${(5 * s.mech.f).toFixed(1)} kN`, cls: 'hot' } : '0 kN') },
        { label: 'Wheel', value: ({ s }) => ((s.mech.f ?? 0) > 0.6 ? { text: 'held', cls: 'on' } : 'loose') },
        { label: 'Lever pushed', value: ({ s }) => (s.mech.lock === 'shut' ? { text: 'shut', cls: 'on' } : s.mech.lock === 'open' ? { text: 'open', cls: 'hot' } : 'free') },
      ],
    };
  },
};
