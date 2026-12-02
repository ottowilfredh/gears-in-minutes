/* =========================================================================
   WATT'S LINKAGE locating a car's rear axle (seen from behind).
   theta = suspension bounce cycle. Left arm pivots on the body at (-A, C),
   right arm at (A, -C); the short centre link (2C) joins their ends and its
   midpoint is pinned to the axle. Left arm angle = -PHI cos(theta);
   everything else is solved from the bar lengths. 0..180 axle rises.
   ========================================================================= */
import { HUES, D2R, mod } from '../kit.js';
import { circ, linkKit } from './lib/linkage.js';

const A = 1.8, C = 0.45, PHI = 22;            // arm length, half link, arm swing (deg)
const P1 = [-A, C], P2 = [A, -C];
const UNIT_MM = 250;                           // 1 scene unit ~ 25 cm
function solve(theta) {
  const f1 = -PHI * Math.cos(theta * D2R) * D2R;
  const E1 = [P1[0] + A * Math.cos(f1), P1[1] + A * Math.sin(f1)];
  const E2 = circ(E1[0], E1[1], 2 * C, P2[0], P2[1], A, -1);
  return { E1, E2, M: [(E1[0] + E2[0]) / 2, (E1[1] + E2[1]) / 2] };
}
const PATH = Array.from({ length: 181 }, (_, k) => solve(k * 2).M);
const YMIN = Math.min(...PATH.map((p) => p[1])), YMAX = Math.max(...PATH.map((p) => p[1]));
const XDEV = Math.max(...PATH.map((p) => Math.abs(p[0])));

export default {
  id: 'watt',
  meta: {
    pageTitle: "How Watt's Linkage Works",
    fig: 'Fig. 11',
    caption: "Watt's linkage · rear axle location · seen from behind",
    title: 'How two swinging arms make a <em>straight line</em>',
    lede: "James Watt needed a piston rod to move straight using only parts that swing in circles. His three-bar answer still locates race-car axles.",
    titleBlock: { title: "Watt's linkage", dwg: 'WAT-11-022' },
    alt: "Interactive 3D Watt's linkage on a car rear axle",
    layout: 'figure',
  },
  cycle: 360,
  start: 189.9,
  phases: [
    { name: 'Axle rises', nick: 'bump', list: 'Rise', short: 'RISE', key: 'Axle rising', color: HUES.blue,
      text: 'As the axle rises, the two long arms swing in opposite directions and the short centre link tilts. Each arm end moves on a curve, but the curves lean opposite ways.' },
    { name: 'Axle drops', nick: 'rebound', list: 'Drop', short: 'DROP', key: 'Axle dropping', color: HUES.ochre,
      text: 'As it drops, everything swings back. The middle of the centre link, where the axle hangs, stays on a nearly straight vertical line, so the axle cannot wander sideways.' },
  ],
  bounds: () => [0, 180],
  instances: { count: 1, label: 'Axle', short: 'Axle', offset: [0] },
  driver: {
    inputLabel: 'Bump rate',
    inputHint: 'How often the road pushes the axle up and down.',
    input: 0.15,
    target: (x) => 20 + 100 * x,
    inputFormat: (x) => `${Math.round(20 + 100 * x)} bumps/min`,
    inertia: 2,
    degPerSec: (bpm) => bpm * 6,
  },
  speeds: [10, 3, 1],
  speed: 10,
  gauge: { max: 120, red: 121, minor: 5, major: 20, label: 'Bumps/min', unit: '/min', value: (s) => s.rate, readout: (v) => Math.round(v) },
  plot: { label: 'Axle height vs bounce cycle', x: (phi) => phi / 360, y: (phi) => solve(phi).M[1] - YMIN, yUnit: 'height', xTicks: ['0°', 'bounce cycle', '360°'], yMin: 1.5 },
  chart: { label: 'Cycle chart', note: 'Drag to scrub one bounce: up, then down.', markers: [] },
  layers: [{ key: 'body', label: 'Car body', on: true }, { key: 'trace', label: 'Traces', on: true }],
  view: { target: [0, 0.05, 0], dir: [0.8, 1.2, 6.4], radius: 2.75, radiusFigure: 2.6, radiusCompact: 2.8, minDist: 5, maxDist: 30,
          box: [[-2.75, -1.25, -0.5], [2.75, 1.45, 0.5]] },
  compactCallouts: [2, 3, 4, 6],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, springGeometry } = kit;
    const { bar, pin, place } = linkKit(kit);
    const root = new THREE.Group();
    scene.add(root);

    // car body (fixed) with the two arm brackets
    const body = new THREE.Group(); root.add(body);
    const shell = ghost(new THREE.BoxGeometry(5.2, 0.5, 0.9)); shell.position.set(0, 1.15, -0.2); body.add(shell);
    for (const [x, y, h] of [[P1[0], P1[1], 1.15 - P1[1]], [P2[0], P2[1], 1.15 - P2[1]]]) {
      const br = part(new THREE.BoxGeometry(0.16, h, 0.12).translate(0, h / 2, 0), M.dark); br.position.set(x, y, -0.12); root.add(br);
    }
    const armL = bar(A, { w: 0.15, t: 0.07, mat: M.steel }); root.add(armL);
    const armR = bar(A, { w: 0.15, t: 0.07, mat: M.steel }); root.add(armR);
    const link = bar(2 * C, { w: 0.18, t: 0.08, mat: M.alloy }); link.position.z = 0.08; root.add(link);
    const pins = [pin(0.06, 0.34), pin(0.06, 0.34), pin(0.06, 0.4), pin(0.06, 0.4), pin(0.08, 0.5)];
    pins.forEach((p) => root.add(p));

    // axle assembly: differential, tubes, wheels; moves with the link midpoint
    const axle = new THREE.Group(); root.add(axle);
    axle.add(part(new THREE.SphereGeometry(0.34, 32, 20).scale(1, 1, 0.8), M.steel));
    axle.add(part(kit.xCyl(0.1, 4.2, 24), M.steel));
    for (const s of [-1, 1]) {
      const tyre = part(kit.xCyl(0.62, 0.42, 48).translate(s * 2.32, 0, 0), M.rubber); axle.add(tyre);
      const rim = part(kit.xCyl(0.4, 0.44, 40).translate(s * 2.32, 0, 0), M.alloy, { outline: false }); axle.add(rim);
    }
    const springs = [-1, 1].map((s) => { const sp = part(springGeometry(0.16, 6, 0.025), M.copper, { outline: false }); sp.position.set(s * 1.25, 0.12, -0.25); root.add(sp); return sp; });

    // traces: arm-end arcs and the axle-centre path
    const trace = new THREE.Group(); root.add(trace);
    const arc = (P, a0, a1) => { const pts = []; for (let k = 0; k <= 40; k++) { const a = (a0 + (a1 - a0) * k / 40) * D2R; pts.push(new THREE.Vector3(P[0] + A * Math.cos(a), P[1] + A * Math.sin(a), 0.15)); } const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), kit.ghostLine); l.computeLineDistances(); return l; };
    trace.add(arc(P1, -PHI - 3, PHI + 3));
    trace.add(arc(P2, 180 - PHI - 3, 180 + PHI + 3));
    const mpath = new THREE.Line(new THREE.BufferGeometry().setFromPoints(PATH.map((p) => new THREE.Vector3(p[0] * 1, p[1], 0.2))), new THREE.LineBasicMaterial({ color: 0xe5482f }));
    trace.add(mpath);

    function pose(theta) {
      const { E1, E2, M: m } = solve(theta);
      place(armL, P1[0], P1[1], E1[0], E1[1], 0);
      place(armR, P2[0], P2[1], E2[0], E2[1], 0);
      place(link, E2[0], E2[1], E1[0], E1[1]);
      pins[0].position.set(P1[0], P1[1], 0); pins[1].position.set(P2[0], P2[1], 0);
      pins[2].position.set(E1[0], E1[1], 0.04); pins[3].position.set(E2[0], E2[1], 0.04); pins[4].position.set(m[0], m[1], 0.06);
      axle.position.set(m[0], m[1], -0.45);
      springs.forEach((sp) => { sp.position.y = m[1] + 0.1; sp.scale.y = Math.max(0.2, 1.05 - (m[1] + 0.1)); });
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'body') body.visible = on; if (key === 'trace') trace.visible = on; },
      callouts: [
        { n: 1, name: 'Car body', at: (v) => v.set(-2.2, 1.3, 0.25) },
        { n: 2, name: 'Left arm', at: (v) => armL.localToWorld(v.set(A * 0.45, 0.07, 0.04)) },
        { n: 3, name: 'Right arm', at: (v) => armR.localToWorld(v.set(A * 0.45, -0.07, 0.04)) },
        { n: 4, name: 'Centre link', at: (v) => link.localToWorld(v.set(C * 0.5, 0.09, 0.05)) },
        { n: 5, name: 'Axle pivot', at: (v) => pins[4].getWorldPosition(v).add(new THREE.Vector3(0.05, -0.05, 0.2)) },
        { n: 6, name: 'Rear axle', at: (v) => axle.localToWorld(v.set(1.0, 0.1, 0)) },
        { n: 7, name: 'Wheel', at: (v) => axle.localToWorld(v.set(-2.32, 0.62, 0.1)) },
        { n: 8, name: 'Spring', at: (v) => springs[1].getWorldPosition(v).add(new THREE.Vector3(0.15, 0.4, 0)) },
      ],
      readouts: [
        { label: 'Axle height', value: ({ phi }) => `${Math.round((solve(phi).M[1]) * UNIT_MM)} mm` },
        { label: 'Sideways drift', value: ({ phi }) => { const d = Math.abs(solve(phi).M[0]) * UNIT_MM; return { text: `${d.toFixed(1)} mm`, cls: 'on' }; } },
        { label: 'Left arm', value: ({ phi }) => `${(-PHI * Math.cos(phi * D2R)).toFixed(0)}°` },
        { label: 'Height range', value: () => `${Math.round((YMAX - YMIN) * UNIT_MM)} mm, drift under ${Math.ceil(XDEV * UNIT_MM)} mm` },
      ],
    };
  },
};
