/* =========================================================================
   PEAUCELLIER-LIPKIN LINKAGE (1864): the first exact straight-line linkage.
   theta = input swing cycle. Fixed pivots O (0,0) and O1 (R,0). The input
   arm O1-D (length R) keeps D on a circle through O. Long arms O-B, O-C (L)
   and the rhombus D-B-P-C (side S) make OD x OP = L^2 - S^2, so P is the
   inverse of D and moves on the straight line x = (L^2 - S^2) / (2R).
   Input angle = -AMP cos(theta): 0..180 the tip rises, 180..360 it falls.
   ========================================================================= */
import { HUES, D2R } from '../kit.js';
import { circ, linkKit } from './lib/linkage.js';

const R = 1.0, L = 2.6, S = 1.1, AMP = 40;
const LINE_X = (L * L - S * S) / (2 * R);
function solve(theta) {
  const al = -AMP * Math.cos(theta * D2R) * D2R;
  const Dp = [R + R * Math.cos(al), R * Math.sin(al)];
  const B = circ(0, 0, L, Dp[0], Dp[1], S, 1), C = circ(0, 0, L, Dp[0], Dp[1], S, -1);
  return { al, Dp, B, C, P: [B[0] + C[0] - Dp[0], B[1] + C[1] - Dp[1]] };
}
const PMAX = solve(180).P[1];
const UNIT_MM = 100;

export default {
  id: 'peaucellier',
  meta: {
    pageTitle: 'How the Peaucellier Linkage Works',
    fig: 'Fig. 12',
    caption: 'Peaucellier-Lipkin linkage · exact straight line · 1864',
    title: 'Seven bars that draw a <em>perfectly straight</em> line',
    lede: 'Every pin here turns in a circle, yet the far corner of the diamond moves on an exactly straight line. No rails, no guides.',
    titleBlock: { title: 'Peaucellier linkage', dwg: 'PCL-12-1864' },
    alt: 'Interactive 3D Peaucellier-Lipkin straight-line linkage',
    layout: 'figure',
  },
  cycle: 360,
  start: 144,
  phases: [
    { name: 'Input swings up', nick: 'up', list: 'Up', short: 'UP', key: 'Tip rising', color: HUES.blue,
      text: 'The input arm swings up. The diamond of four equal bars folds and its far corner, the tip, slides straight up.' },
    { name: 'Input swings down', nick: 'down', list: 'Down', short: 'DOWN', key: 'Tip falling', color: HUES.ochre,
      text: 'Swinging back, the diamond opens again and the tip slides down along exactly the same line. The two long arms keep OD times OP constant, which turns the circle of D into a straight line for P.' },
  ],
  bounds: () => [0, 180],
  instances: { count: 1, label: 'Linkage', short: 'Linkage', offset: [0] },
  driver: {
    inputLabel: 'Swing rate',
    inputHint: 'Faster or slower, the tip never leaves its line.',
    input: 0.2,
    target: (x) => 10 + 50 * x,
    inputFormat: (x) => `${Math.round(10 + 50 * x)} swings/min`,
    inertia: 2,
    degPerSec: (spm) => spm * 6,
  },
  speeds: [6, 2, 1],
  speed: 6,
  gauge: { max: 60, red: 61, minor: 5, major: 10, label: 'Swings/min', unit: '/min', value: (s) => s.rate, readout: (v) => Math.round(v) },
  plot: { label: 'Tip height vs swing cycle', x: (phi) => phi / 360, y: (phi) => solve(phi).P[1] + PMAX, yUnit: 'height', xTicks: ['0°', 'swing cycle', '360°'], yMin: 2.3 },
  chart: { label: 'Cycle chart', note: 'Drag to scrub one swing: the tip only ever moves up and down.', markers: [] },
  layers: [{ key: 'guides', label: 'Construction', on: true }],
  view: { target: [1.4, 0, 0], dir: [1.0, 1.2, 6.4], radius: 2.4, radiusFigure: 2.3, radiusCompact: 2.2, minDist: 5, maxDist: 30,
          box: [[-0.35, -1.75, -0.4], [3.15, 1.75, 0.4]] },
  compactCallouts: [2, 3, 5, 6],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, markLine } = kit;
    const { bar, pin, place } = linkKit(kit);
    const root = new THREE.Group();
    scene.add(root);

    const crank = bar(R, { w: 0.16, t: 0.08, mat: M.copper }); crank.position.z = -0.12; root.add(crank);
    const longB = bar(L, { w: 0.13, t: 0.06, mat: M.steel }); longB.position.z = -0.04; root.add(longB);
    const longC = bar(L, { w: 0.13, t: 0.06, mat: M.steel }); longC.position.z = -0.04; root.add(longC);
    const rh = [0, 1, 2, 3].map(() => { const b = bar(S, { w: 0.12, t: 0.05, mat: M.alloy }); b.position.z = 0.05; root.add(b); return b; });
    const pins = Array.from({ length: 6 }, (_, k) => { const p = pin(k < 2 ? 0.08 : 0.055, 0.42); root.add(p); return p; });
    const penTip = part(new THREE.ConeGeometry(0.07, 0.22, 16).rotateX(-Math.PI / 2), M.dark); root.add(penTip);
    const base = ghost(new THREE.BoxGeometry(1.6, 0.25, 0.3)); base.position.set(R / 2, -0.25, -0.3); root.add(base);
    const posts = [0, R].map((x) => { const p = part(new THREE.BoxGeometry(0.14, 0.25, 0.12).translate(0, -0.12, 0), M.dark); p.position.set(x, 0, -0.22); root.add(p); return p; });

    // construction: circle of D (through O), the straight line, and the ink trail drawn by the tip
    const guides = new THREE.Group(); root.add(guides);
    const dc = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(new THREE.Path().absarc(R, 0, R, 0, Math.PI * 2).getPoints(64).map((p) => new THREE.Vector3(p.x, p.y, -0.15))), kit.ghostLine);
    dc.computeLineDistances(); guides.add(dc);
    const ref = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(LINE_X, -1.7, -0.07), new THREE.Vector3(LINE_X, 1.7, -0.07)]), kit.ghostLine);
    ref.computeLineDistances(); guides.add(ref);
    const trail = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(LINE_X, -PMAX, -0.06), new THREE.Vector3(LINE_X, PMAX, -0.06)]), new THREE.LineBasicMaterial({ color: 0xe5482f }));
    guides.add(trail);
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 3.2), kit.toon('#ffffff', { transparent: true, opacity: 0.7, depthWrite: false, polygonOffset: false }));
    paper.position.set(LINE_X, 0, -0.1); guides.add(paper);

    function pose(theta) {
      const { Dp, B, C, P } = solve(theta);
      place(crank, R, 0, Dp[0], Dp[1]);
      place(longB, 0, 0, B[0], B[1]); place(longC, 0, 0, C[0], C[1]);
      place(rh[0], Dp[0], Dp[1], B[0], B[1]); place(rh[1], Dp[0], Dp[1], C[0], C[1]);
      place(rh[2], B[0], B[1], P[0], P[1]); place(rh[3], C[0], C[1], P[0], P[1]);
      [[0, 0], [R, 0], Dp, B, C, P].forEach((q, k) => pins[k].position.set(q[0], q[1], 0));
      penTip.position.set(P[0], P[1], -0.08);
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'guides') guides.visible = on; },
      callouts: [
        { n: 1, name: 'Fixed pivots', at: (v) => v.set(0.02, -0.28, 0.1) },
        { n: 2, name: 'Input arm', at: (v) => crank.localToWorld(v.set(R * 0.55, 0.08, 0.04)) },
        { n: 3, name: 'Long arms', at: (v) => longB.localToWorld(v.set(L * 0.5, 0.07, 0.03)) },
        { n: 4, name: 'Diamond (4 equal bars)', at: (v) => rh[3].localToWorld(v.set(S * 0.5, -0.06, 0.03)) },
        { n: 5, name: 'Tip', at: (v) => pins[5].getWorldPosition(v).add(new THREE.Vector3(0.06, 0.06, 0.1)) },
        { n: 6, name: 'Perfect straight line', at: (v) => v.set(LINE_X + 0.02, 1.45, -0.18) },
        { n: 7, name: "Circle of D", at: (v) => v.set(R - 0.7, 0.71, -0.15) },
      ],
      readouts: [
        { label: 'Input arm', value: ({ phi }) => `${Math.round(solve(phi).al / D2R)}°` },
        { label: 'Tip height', value: ({ phi }) => `${Math.round(solve(phi).P[1] * UNIT_MM)} mm` },
        { label: 'Off the line', value: ({ phi }) => ({ text: `${Math.abs((solve(phi).P[0] - LINE_X) * UNIT_MM).toFixed(2)} mm`, cls: 'on' }) },
        { label: 'OD × OP', value: ({ phi }) => { const { Dp, P } = solve(phi); return `${(Math.hypot(...Dp) * Math.hypot(...P)).toFixed(3)} (constant)`; } },
      ],
    };
  },
};
