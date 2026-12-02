/* =========================================================================
   WINDSHIELD WIPER: a crank-rocker four-bar linkage.
   theta = motor crank cycle (degrees). Ground 2.3, crank 0.5, coupler 2.2,
   rocker 0.75 (Grashof crank-rocker): the rocker swings about 84 degrees and
   the wiper arm, fixed to the rocker spindle, sweeps with it. Phase bounds
   are the two toggle positions, found numerically from the geometry.
   ========================================================================= */
import { HUES, D2R, mod } from '../kit.js';
import { circ, linkKit } from './lib/linkage.js';

const A = 0.5, B = 2.2, C = 0.75, GND = 2.3;     // crank, coupler, rocker, ground
const O2 = [-GND, 0], O4 = [0, 0];               // motor crank pivot, wiper spindle
const ARM = 2.55;                                  // spindle to blade centre

function solve(cr) {                              // cr = crank angle (deg) -> crank pin, rocker pin, rocker angle (deg)
  const a = cr * D2R;
  const P = [O2[0] + A * Math.cos(a), O2[1] + A * Math.sin(a)];
  const Q = circ(P[0], P[1], B, O4[0], O4[1], C, 1);
  return { P, Q, psi: Math.atan2(Q[1] - O4[1], Q[0] - O4[0]) / D2R };
}
// toggle positions: rocker angle extremes
let PMIN = 1e9, PMAX = -1e9, CMIN = 0, CMAX = 0;
for (let c = 0; c < 360; c += 0.05) { const { psi } = solve(c); if (psi < PMIN) { PMIN = psi; CMIN = c; } if (psi > PMAX) { PMAX = psi; CMAX = c; } }
const SWEEP = mod(CMAX - CMIN, 360);              // crank degrees for the sweep (about 178.5)
const PMID = (PMIN + PMAX) / 2, SWING = PMAX - PMIN;
const at = (theta) => solve(CMIN + theta);        // theta 0 = blade at one end of its sweep
const wiperDeg = (theta) => at(theta).psi - PMID; // blade angle from the centre line
const bladeSpeed = (phi) => Math.abs(wiperDeg(phi + 0.5) - wiperDeg(phi - 0.5));

export default {
  id: 'wiper',
  meta: {
    pageTitle: 'How Windshield Wipers Work',
    fig: 'Fig. 09',
    caption: 'Crank-rocker four-bar linkage · wiper drive',
    title: 'How one motor makes a wiper <em>swing back and forth</em>',
    lede: 'The motor only ever turns one way. Four bars and four pins turn that spin into a sweep and a return.',
    titleBlock: { title: 'Four-bar linkage', dwg: 'FBL-09-084' },
    alt: 'Interactive 3D windshield wiper four-bar linkage',
    layout: 'figure',
  },
  cycle: 360,
  start: 206.25,
  phases: [
    { name: 'Blade sweeps across', nick: 'sweep', list: 'Sweep', short: 'SWEEP', key: 'Sweeping across', color: HUES.blue,
      text: 'The motor turns a short crank. A long rod, the coupler, drags the rocker lever on the wiper spindle, and the blade sweeps across the glass.' },
    { name: 'Blade sweeps back', nick: 'return', list: 'Return', short: 'RETURN', key: 'Sweeping back', color: HUES.ochre,
      text: 'Past the turn the crank keeps spinning the same way, but now the rod pushes the lever back and the blade returns. It slows to a stop at each end without the motor ever reversing.' },
  ],
  bounds: () => [0, SWEEP],
  instances: { count: 1, label: 'Wiper', short: 'Wiper', offset: [0] },
  driver: {
    inputLabel: 'Wiper speed',
    inputHint: 'One motor turn is one sweep there and back.',
    input: 0.35,
    target: (x) => 20 + 60 * x,
    inputFormat: (x) => `${Math.round(20 + 60 * x)} wipes/min`,
    inertia: 2,
    degPerSec: (rpm) => rpm * 6,
  },
  speeds: [12, 3, 1],
  speed: 12,
  gauge: { max: 80, red: 81, minor: 5, major: 20, label: 'Wipes/min', unit: '/min', value: (s) => s.rate, readout: (v) => Math.round(v) },
  plot: { label: 'Blade angle vs crank angle', x: (phi) => phi / 360, y: (phi) => at(phi).psi - PMIN, yUnit: '° swing', xTicks: ['0°', 'crank angle', '360°'], yMin: 90 },
  chart: { label: 'Cycle chart', note: 'Drag to scrub one motor turn: sweep, then return.', markers: [] },
  layers: [{ key: 'glass', label: 'Windshield', on: true }],
  view: { target: [-0.3, 1.25, 0], dir: [1.2, 1.4, 6.4], radius: 2.75, radiusFigure: 2.6, radiusCompact: 2.45, minDist: 5, maxDist: 30,
          box: [[-2.95, -0.7, -0.4], [2.25, 3.35, 0.4]] },
  compactCallouts: [1, 2, 3, 6],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, markLine, toon } = kit;
    const { bar, pin, place } = linkKit(kit);
    const root = new THREE.Group();
    scene.add(root);

    // windshield glass and the swept area
    const glass = new THREE.Group(); root.add(glass);
    const gs = new THREE.Shape();
    gs.moveTo(-2.6, 0.35); gs.lineTo(2.3, 0.35); gs.lineTo(2.0, 3.35); gs.lineTo(-2.3, 3.35); gs.lineTo(-2.6, 0.35);
    const pane = new THREE.Mesh(new THREE.ShapeGeometry(gs), M.glass); pane.position.z = -0.32; glass.add(pane);
    const paneEdge = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(gs.getPoints().map((p) => new THREE.Vector3(p.x, p.y, -0.32))), kit.lineMat);
    glass.add(paneEdge);
        const r1 = ARM + 0.72;
    const arcL = new THREE.Line(new THREE.BufferGeometry().setFromPoints(new THREE.Path().absarc(0, 0, r1, (90 - SWING / 2) * D2R, (90 + SWING / 2) * D2R).getPoints(48).map((p) => new THREE.Vector3(p.x, p.y, -0.3))), kit.ghostLine);
    arcL.computeLineDistances(); glass.add(arcL);

    // motor + crank
    const motor = part(new THREE.CylinderGeometry(0.42, 0.42, 0.36, 40).rotateX(Math.PI / 2), M.dark); motor.position.set(O2[0], O2[1], -0.32); root.add(motor);
    const gearbox = ghost(new THREE.BoxGeometry(1.0, 0.9, 0.3)); gearbox.position.set(O2[0], O2[1] - 0.05, -0.55); root.add(gearbox);
    const crank = bar(A, { w: 0.2, t: 0.08, mat: M.steel }); crank.position.z = -0.08; root.add(crank);
    const cMark = markLine(0.16, 0.12); cMark.rotation.z = -Math.PI / 2; cMark.position.z = 0.05; crank.add(cMark);
    const coupler = bar(B, { w: 0.13, t: 0.06, mat: M.alloy }); coupler.position.z = 0.02; root.add(coupler);
    const rocker = bar(C, { w: 0.2, t: 0.08, mat: M.steel }); rocker.position.z = -0.08; root.add(rocker);
    const pins = [pin(0.06, 0.4), pin(0.06, 0.32), pin(0.06, 0.32), pin(0.09, 0.6)];
    pins.forEach((p) => root.add(p));
    const base = ghost(new THREE.BoxGeometry(GND + 0.9, 0.18, 0.3)); base.position.set(-GND / 2, -0.55, -0.45); root.add(base);
    const spindleHousing = part(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 24).rotateX(Math.PI / 2), M.dark); spindleHousing.position.set(0, 0, -0.35); root.add(spindleHousing);

    // wiper arm + blade, fixed to the spindle
    const armG = new THREE.Group(); root.add(armG); armG.position.z = 0.16;
    const arm = bar(ARM - 0.55, { w: 0.12, t: 0.06, mat: M.dark, holes: false }); armG.add(arm);
    const blade = new THREE.Group(); blade.position.x = ARM; armG.add(blade);
    blade.add(part(new THREE.BoxGeometry(1.4, 0.09, 0.08), M.alloy));
    blade.add(part(new THREE.BoxGeometry(1.45, 0.04, 0.05).translate(0, -0.06, -0.05), M.rubber, { outline: false }));
    const yoke = part(new THREE.BoxGeometry(0.62, 0.12, 0.1).translate(-0.28, 0, 0.02), M.steel); blade.add(yoke);

    function pose(theta) {
      const { P, Q, psi } = at(theta);
      place(crank, O2[0], O2[1], P[0], P[1]);
      place(coupler, P[0], P[1], Q[0], Q[1]);
      place(rocker, O4[0], O4[1], Q[0], Q[1]);
      pins[0].position.set(O2[0], O2[1], -0.05); pins[1].position.set(P[0], P[1], 0); pins[2].position.set(Q[0], Q[1], 0);
      pins[3].position.set(O4[0], O4[1], 0);
      const w = (90 + (psi - PMID)) * D2R;
      armG.rotation.z = w;
      blade.rotation.z = 0;
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'glass') glass.visible = on; },
      callouts: [
        { n: 1, name: 'Motor crank', at: (v) => crank.localToWorld(v.set(A * 0.55, 0.06, 0.04)) },
        { n: 2, name: 'Coupler rod', at: (v) => coupler.localToWorld(v.set(B * 0.5, 0.05, 0.03)) },
        { n: 3, name: 'Rocker lever', at: (v) => rocker.localToWorld(v.set(C * 0.6, 0.08, 0.04)) },
        { n: 4, name: 'Wiper spindle', at: (v) => v.set(0.05, -0.12, 0.3) },
        { n: 5, name: 'Wiper arm', at: (v) => armG.localToWorld(v.set(1.3, 0.05, 0.03)) },
        { n: 6, name: 'Blade', at: (v) => blade.localToWorld(v.set(0.6, 0.05, 0.04)) },
        { n: 7, name: 'Windshield', at: (v) => v.set(-2.1, 3.0, -0.32) },
        { n: 8, name: 'Motor', at: (v) => v.set(O2[0] - 0.3, O2[1] - 0.3, -0.15) },
      ],
      readouts: [
        { label: 'Crank angle', value: ({ phi }) => `${Math.round(mod(CMIN + phi, 360))}°` },
        { label: 'Blade angle', value: ({ phi }) => `${Math.round(wiperDeg(phi))}° from centre` },
        { label: 'Blade speed', value: ({ phi }) => { const v = bladeSpeed(phi); return v < 0.08 ? 'stopped' : { text: `${Math.round((100 * v) / 0.75)}%`, cls: 'on' }; } },
        { label: 'Motor', value: () => 'always forward' },
      ],
    };
  },
};
