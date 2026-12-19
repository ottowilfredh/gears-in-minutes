/* =========================================================================
   DUMP TRUCK TIPPER (front-mounted telescopic cylinder). The bed turns on a
   hinge at the back of the chassis. A four tube telescopic cylinder between
   the chassis and the front of the bed pushes it up. Oil pushes the widest
   tube out first (biggest area, lowest pressure), then the next, so the
   pressure steps up as each thinner stage takes over. Gravel holds on by
   friction until the bed passes about 35 deg, then slides; the tailgate,
   hung from its top edge, swings open. Lowering: a valve lets the weight of
   the empty bed push the oil back to the tank.
   Side view in XY, hinge at (HX, HY), 1 unit ~ 2 m (drawn small).
   beta: bed angle, 0 to 50 deg.
   Cycle 360: 0..120 raise, 120..240 dump, 240..360 lower.
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const HX = -0.95, HY = 0.62, BL = 1.4, BH = 0.5, BZ = 0.42;   // hinge, bed length, wall height, half width
const PIN = [1.5, 0.25], BASE = [0.62, 0.32];                 // cylinder pins: bed (local) and chassis
const TUBE = 0.52, OVER = 0.08, R = [0.1, 0.082, 0.064, 0.046]; // telescopic tubes (outer barrel + 3 stages)
const DIA = [0.14, 0.11, 0.08];                                // stage diameters, m (real scale)
const SLIDE = 35, TOP = 50;
const MBED = 4000, MLOAD = 15000, G = 9.81;
const C = { up: HUES.red, dump: HUES.ochre, down: HUES.blue };

const betaOf = (phi) => { const p = mod(phi, 360); if (p < 120) return SLIDE * smooth(8, 115, p); if (p < 240) return SLIDE + (TOP - SLIDE) * smooth(122, 200, p); return TOP * (1 - smooth(248, 350, p)); };
const outOf = (phi) => { const p = mod(phi, 360); if (p < 120) return 0; if (p < 240) return smooth(128, 228, p); return 1 - smooth(345, 359.5, p); };
const rot = ([x, y], b) => { const c = Math.cos(b * D2R), s = Math.sin(b * D2R); return [HX + x * c - y * s, HY + x * s + y * c]; };
const lenOf = (b) => { const [x, y] = rot(PIN, b); return Math.hypot(x - BASE[0], y - BASE[1]); };
const L0 = lenOf(0), STEP = TUBE - OVER;
const stageOf = (b) => { const e = lenOf(b) - L0; return [0, 1, 2].map((i) => clamp01((e - i * STEP) / STEP) * STEP); };  // widest first
const movingStage = (b) => { const e = lenOf(b) - L0; return Math.min(2, Math.floor(Math.max(0, e - 1e-6) / STEP)); };
const forceOf = (b, out) => { const e = 0.2; const y = (bb) => rot([0.7, 0.25], bb)[1]; const m = MBED + MLOAD * (1 - out); return m * G * (y(b + e) - y(b - e)) / (lenOf(b + e) - lenOf(b - e)); };
const barOf = (b, out) => { const i = movingStage(b); return forceOf(b, out) / (Math.PI * (DIA[i] / 2) ** 2) / 1e5; };

export default {
  id: 'dumptruck',
  meta: {
    pageTitle: 'How a Dump Truck Tips Its Load',
    fig: 'Fig. 57',
    caption: 'Dump truck tipper · telescopic cylinder · hinged bed · swinging tailgate',
    title: 'How a dump truck <em>tips out its load</em>',
    lede: 'One telescopic cylinder lifts the whole bed. Oil pushes its widest tube out first, then each thinner one, and the gravel slides out once the bed is steep enough.',
    titleBlock: { title: 'Dump truck', dwg: 'KIT-57-360' },
    alt: 'Interactive 3D dump truck with chassis, cab, hinged bed, four stage telescopic cylinder, tailgate and gravel',
    layout: 'figure',
  },
  cycle: 360,
  start: 275.31,
  phases: [
    { name: 'Raise', nick: 'raise', list: 'Raise', short: 'RAISE', key: 'Widest tube first, then the thinner ones', color: C.up,
      text: 'Oil pushes the widest tube of the cylinder out first, then the next, then the thinnest. Each thinner tube needs more pressure, and the bed tips up on its back hinge.' },
    { name: 'Dump', nick: 'dump', list: 'Dump', short: 'DUMP', key: 'Gravel slides, tailgate swings', color: C.dump,
      text: 'Past about 35 degrees friction can no longer hold the gravel, and it slides. The tailgate hangs from its top edge, so it swings open and the load pours out.' },
    { name: 'Lower', nick: 'lower', list: 'Lower', short: 'LOWER', key: 'Weight pushes the oil home', color: C.down,
      text: 'Open the valve and the weight of the empty bed pushes the oil back to the tank. The tubes slide home, thinnest first, and the bed settles onto the chassis.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Truck', short: 'Truck', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'Loads per minute.',
    input: 0.05,
    target: (x) => 3 + 27 * x,
    inputFormat: (x) => `${(3 + 27 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [2, 1, 0.5],
  speed: 2,
  gauge: { max: 150, red: 151, minor: 5, major: 25, label: 'Oil', unit: 'bar', value: (s) => s.mech.bar ?? 0, readout: (v) => v.toFixed(0) },
  plot: { label: 'Bed angle vs cycle', x: (phi) => phi / 360, y: (phi) => betaOf(phi), yUnit: 'deg', xTicks: ['down', 'cycle', 'down'], yMin: 0 },
  chart: { label: 'Cycle chart', note: 'Pressure steps up each time a thinner tube takes over.', markers: [] },
  layers: [{ key: 'walls', label: 'Bed walls', on: true }],
  view: PORTRAIT
    ? { target: [-0.12, 0.95, 0], dir: [0.9, 0.55, 3.0], radius: 1.72, radiusFigure: 1.72, radiusCompact: 1.72, minDist: 3, maxDist: 30,
        box: [[-1.6, 0, -0.5], [1.4, 2.3, 0.5]] }
    : { target: [-0.05, 0.9, 0], dir: [1.1, 0.6, 3.0], radius: 1.4, radiusFigure: 1.4, radiusCompact: 1.5, minDist: 3, maxDist: 30,
        box: [[-1.6, 0, -0.5], [1.4, 2.3, 0.5]] },
  compactCallouts: [1, 2, 3, 4, 5, 6, 7],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon, stream } = kit;
    const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
    const root = new THREE.Group(); scene.add(root);
    const metal = toon('#dfe4ec');

    // ---- chassis, cab, wheels ----
    for (const z of [-0.3, 0.3]) root.add(part(new THREE.BoxGeometry(2.35, 0.1, 0.07).translate(0.17, 0.47, z), metal));
    root.add(part(new THREE.BoxGeometry(0.12, 0.16, 0.66).translate(BASE[0], 0.36, 0), metal));       // cross member under the cylinder
    root.add(part(new THREE.BoxGeometry(0.1, 0.1, 0.7).translate(HX + 0.02, HY - 0.08, 0), metal));    // hinge bracket
    root.add(part(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 16).rotateX(Math.PI / 2).translate(HX, HY, 0), M.dark));
    const cab = new THREE.Group(); root.add(cab);
    cab.add(part(new THREE.BoxGeometry(0.55, 0.62, 0.84).translate(1.08, 0.83, 0), toon('#eef1f5')));
    cab.add(part(new THREE.BoxGeometry(0.3, 0.24, 0.86).translate(1.1, 0.97, 0), toon('#8dbcf2', { transparent: true, opacity: 0.45 })));
    const wheels = [];
    for (const x of [-0.55, 1.05]) for (const z of [-0.36, 0.36]) {
      const w = new THREE.Group(); w.position.set(x, 0.25, z); root.add(w);
      w.add(part(new THREE.CylinderGeometry(0.25, 0.25, 0.16, 40).rotateX(Math.PI / 2), M.rubber));
      w.add(part(new THREE.CylinderGeometry(0.12, 0.12, 0.17, 30).rotateX(Math.PI / 2), metal));
      wheels.push(w);
    }

    // ---- bed (hinged at the back), walls, tailgate, gravel ----
    const bed = new THREE.Group(); bed.position.set(HX, HY, 0); root.add(bed);
    const bedMat = toon('#e3e8ef');
    bed.add(part(new THREE.BoxGeometry(BL, 0.05, 2 * BZ).translate(BL / 2, 0.025, 0), bedMat));
    bed.add(part(new THREE.BoxGeometry(0.05, BH + 0.1, 2 * BZ).translate(BL + 0.025, (BH + 0.1) / 2, 0), bedMat));   // front wall
    bed.add(part(new THREE.BoxGeometry(0.12, 0.08, 0.2).translate(PIN[0] - 0.05, PIN[1], 0), metal));                // cylinder bracket
    const walls = new THREE.Group(); bed.add(walls);
    for (const z of [-BZ, BZ]) {
      walls.add(new THREE.Mesh(new THREE.BoxGeometry(BL, BH, 0.02).translate(BL / 2, BH / 2, z), M.glass));
      walls.add(ghost(new THREE.BoxGeometry(BL, BH, 0.02).translate(BL / 2, BH / 2, z)));
      walls.add(part(new THREE.BoxGeometry(BL, 0.04, 0.03).translate(BL / 2, BH, z), bedMat));
    }
    const gate = new THREE.Group(); gate.position.set(0, BH, 0); bed.add(gate);
    const gateMat = toon('#dde3ec');
    gate.add(part(new THREE.BoxGeometry(0.04, BH - 0.04, 2 * BZ - 0.02).translate(-0.02, -(BH - 0.04) / 2, 0), gateMat));
    gate.add(part(new THREE.CylinderGeometry(0.025, 0.025, 2 * BZ + 0.06, 12).rotateX(Math.PI / 2), M.dark));
    const gravelMat = toon('#d8cdb4');
    const gravel = part(new THREE.BoxGeometry(1, 1, 2 * BZ - 0.06).translate(0.5, 0.5, 0), gravelMat); bed.add(gravel);
    const pileMat = toon('#d8cdb4');
    const pile = part(new THREE.ConeGeometry(0.45, 0.35, 32).translate(0, 0.175, 0), pileMat); pile.position.set(-1.35, 0, 0); root.add(pile);
    const pour = stream([V(-1.0, 0.75, 0), V(-1.12, 0.55, 0.05), V(-1.25, 0.32, 0), V(-1.33, 0.12, -0.05)], C.dump, { count: 30, size: 7, parent: root });

    // ---- telescopic cylinder: barrel + 3 stages ----
    const cyl = new THREE.Group(); cyl.position.set(BASE[0], BASE[1], 0); root.add(cyl);
    const tubeMats = R.map((r, i) => toon(i === 0 ? '#c3ccd8' : '#dde3ec'));
    const tubes = R.map((r, i) => {
      const g = new THREE.Group(); cyl.add(g);
      g.add(part(new THREE.CylinderGeometry(r, r, TUBE, 32).translate(0, TUBE / 2, 0), tubeMats[i]));
      g.add(part(new THREE.CylinderGeometry(r + 0.008, r + 0.008, 0.03, 32).translate(0, TUBE - 0.015, 0), tubeMats[i]));
      return g;
    });
    root.add(part(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 12).rotateX(Math.PI / 2).translate(BASE[0], BASE[1], 0), M.dark));
    const topPin = part(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 12).rotateX(Math.PI / 2), M.dark); root.add(topPin);

    const bBase = new THREE.Color('#e3e8ef'), tBase = new THREE.Color('#dde3ec'), gBase = new THREE.Color('#dde3ec'), grBase = new THREE.Color('#d8cdb4');
    const cU = new THREE.Color(C.up), cD = new THREE.Color(C.dump), cL = new THREE.Color(C.down);
    let last = state.theta;
    function pose(theta, dt, s) {
      const phi = mod(theta, 360), b = betaOf(phi), out = outOf(phi);
      const ph = phi < 120 ? 0 : phi < 240 ? 1 : 2, lp = phi - ph * 120, glow = smooth(0, 12, lp) * (1 - smooth(108, 120, lp));
      bed.rotation.z = b * D2R;
      const [px, py] = rot(PIN, b);
      topPin.position.set(px, py, 0);
      cyl.rotation.z = Math.atan2(py - BASE[1], px - BASE[0]) - Math.PI / 2;
      const st = stageOf(b);
      let acc = 0;
      tubes.forEach((g, i) => { if (i > 0) acc += st[i - 1]; g.position.y = acc + (L0 - TUBE) * (i === 3 ? 1 : 0) * 0; });
      // the inner end of the thinnest stage meets the top pin: spread the slack (L0 - TUBE) on the last stage
      tubes[3].position.y = acc + (L0 - TUBE);
      const mv = movingStage(b), moving = (ph === 0 || ph === 2) && b > 0.3 && b < TOP - 0.3 && !(ph === 1);
      tubeMats.forEach((m, i) => m.color.copy(i === 0 ? new THREE.Color('#c3ccd8') : tBase).lerp(ph === 0 ? cU : cL, moving && i === mv + 1 ? 0.6 : 0));
      // gate: latched until the gravel starts to slide, then hangs plumb, pushed out by the flow
      const gOpen = ph === 1 || (ph === 2 && phi < 300) ? smooth(0, 1, (b - SLIDE) / 3 + (ph === 2 ? 1 : 0)) : 0;
      gate.rotation.z = -b * D2R * gOpen - 0.35 * (out > 0 && out < 1 ? Math.sin(Math.PI * out) : 0);
      const front = 1.32 - 1.22 * out;
      gravel.visible = front > 0.12;
      gravel.position.set(0.08, 0.05, 0); gravel.scale.set(Math.max(0.01, front - 0.08), 0.3 * (0.5 + 0.5 * clamp01((front - 0.08) / 1.24)), 1);
      pile.visible = out > 0.02 && phi < 359.5; pile.scale.setScalar(Math.max(0.05, Math.cbrt(out)));
      const d = theta - last; last = theta;
      const flowing = ph === 1 && out > 0.01 && out < 0.99;
      if (Math.abs(d) < 180) pour.advance(Math.max(0, d) / 25 * (flowing ? 1 : 0));
      pour.mat.opacity = flowing ? 0.95 : 0;
      bedMat.color.copy(bBase).lerp(ph === 0 ? cU : ph === 1 ? cD : cL, 0.25 * glow);
      gateMat.color.copy(gBase).lerp(cD, ph === 1 ? 0.55 * glow : 0);
      gravelMat.color.copy(grBase).lerp(cD, ph === 1 ? 0.25 * glow : 0);
      const lifting = ph === 0 || ph === 1;
      s.mech.b = b; s.mech.out = out; s.mech.stage = mv + 1;
      s.mech.bar = b < 0.2 && ph !== 0 ? 0 : (lifting || ph === 2) ? barOf(Math.max(b, 0.5), out) : 0;
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'walls') walls.visible = on; },
      callouts: [
        { n: 1, name: 'Bed', at: (v) => bed.localToWorld(v.set(BL * 0.7, BH * 0.9, BZ)) },
        { n: 2, name: 'Hinge', at: (v) => v.set(HX, HY, 0.4) },
        { n: 3, name: 'Telescopic cylinder', at: (v) => tubes[1].localToWorld(v.set(R[1], TUBE * 0.5, 0)) },
        { n: 4, name: 'Thinnest tube', at: (v) => tubes[3].localToWorld(v.set(R[3], TUBE * 0.6, 0)) },
        { n: 5, name: 'Tailgate', at: (v) => gate.localToWorld(v.set(-0.03, -BH * 0.6, BZ - 0.05)) },
        { n: 6, name: 'Gravel', at: (v) => (state.mech.out ?? 0) < 0.6 ? bed.localToWorld(v.set(0.5, 0.25, BZ - 0.1)) : v.set(-1.35, 0.15, 0.2) },
        { n: 7, name: 'Chassis', at: (v) => v.set(0.3, 0.45, 0.33) },
        { n: 8, name: 'Cab', at: (v) => v.set(1.3, 1.05, 0.42) },
      ],
      readouts: [
        { label: 'Bed', value: ({ s }) => `${Math.round(s.mech.b ?? 0)} deg` },
        { label: 'Stage', value: ({ s }) => `${s.mech.stage ?? 1} of 3` },
        { label: 'Oil', value: ({ s }) => { const v = Math.round(s.mech.bar ?? 0); return v > 100 ? { text: `${v} bar`, cls: 'hot' } : `${v} bar`; } },
        { label: 'Load out', value: ({ s }) => `${Math.round(100 * (s.mech.out ?? 0))} %` },
      ],
    };
  },
};
