/* =========================================================================
   QUICK-RETURN (crank and slotted lever), as in a metal shaper.
   theta = bull-gear (crank) cycle. Lever pivot at (0,0), crank centre at
   (0, H), crank radius R = H/2, so the lever swings 60..120 degrees and the
   crank spends 240 degrees on the cutting stroke and 120 on the return:
   a 2:1 time ratio from geometry alone. theta 0 = ram at its right end.
   ========================================================================= */
import { HUES, D2R, mod } from '../kit.js';
import { linkKit } from './lib/linkage.js';

const H = 1.6, R = 0.8, L = 3.2, YR = 2.6;      // crank height, crank radius, lever length, ram pin height
const CUT = 240;                                  // crank degrees on the cutting stroke
const crankDeg = (theta) => 330 + theta;          // crank turns counter-clockwise from the right-hand extreme
function solve(theta) {
  const a = crankDeg(theta) * D2R;
  const Q = [R * Math.cos(a), H + R * Math.sin(a)];
  const phi = Math.atan2(Q[1], Q[0]);
  return { Q, phi, xr: (YR * Math.cos(phi)) / Math.sin(phi) };
}
const ramX = (theta) => solve(theta).xr;
const ramV = (phi) => ramX(phi + 0.5) - ramX(phi - 0.5);
const VMAX = (() => { let m = 0; for (let t = 0; t < 360; t += 1) m = Math.max(m, Math.abs(ramV(t))); return m; })();

export default {
  id: 'quickreturn',
  meta: {
    pageTitle: 'How a Quick-Return Mechanism Works',
    fig: 'Fig. 10',
    caption: 'Crank and slotted lever · metal shaper · 2:1 return',
    title: 'Why a shaper <em>cuts slowly and returns fast</em>',
    lede: 'A pin on a steadily turning gear drives a slotted arm. Where the arm is pivoted decides how long each stroke takes.',
    titleBlock: { title: 'Quick return', dwg: 'QRM-10-240' },
    alt: 'Interactive 3D crank and slotted lever quick-return mechanism of a shaper',
    layout: 'figure',
  },
  cycle: 360,
  start: 241.7,
  phases: [
    { name: 'Cutting stroke', nick: 'cut', list: 'Cut', short: 'CUT', key: 'Cutting, slow', color: HUES.blue,
      text: 'The crank pin travels the long way round, over the top of the gear. It swings the slotted arm and pushes the ram and its cutting tool slowly through the metal.' },
    { name: 'Quick return', nick: 'return', list: 'Return', short: 'RETURN', key: 'Returning, fast', color: HUES.red,
      text: 'Now the pin takes the short way back, under the gear and close to the arm\'s pivot. The arm makes the same swing in half the time, so the tool races home.' },
  ],
  bounds: () => [0, CUT],
  instances: { count: 1, label: 'Ram', short: 'Ram', offset: [0] },
  driver: {
    inputLabel: 'Crank speed',
    inputHint: 'The return is always twice as fast as the cut.',
    input: 0.3,
    target: (x) => 10 + 50 * x,
    inputFormat: (x) => `${Math.round(10 + 50 * x)} strokes/min`,
    inertia: 2,
    degPerSec: (rpm) => rpm * 6,
  },
  speeds: [9, 3, 1],
  speed: 9,
  gauge: { max: 60, red: 61, minor: 5, major: 10, label: 'Strokes/min', unit: '/min', value: (s) => s.rate, readout: (v) => Math.round(v) },
  plot: { label: 'Ram position vs crank angle', x: (phi) => phi / 360, y: (phi) => ramX(0) - ramX(phi), yUnit: 'travel', xTicks: ['0°', 'crank angle', '360°'], yMin: 3.8 },
  chart: { label: 'Cycle chart', note: 'Drag to scrub one turn: two thirds cutting, one third returning.', markers: [] },
  layers: [{ key: 'frame', label: 'Frame', on: true }],
  view: { target: [-1.05, 1.3, 0], dir: [0.9, 1.3, 6.4], radius: 3.2, radiusFigure: 3.05, radiusCompact: 3.25, minDist: 5, maxDist: 30,
          box: [[-4.05, -0.45, -0.4], [2.15, 3.15, 0.4]] },
  compactCallouts: [1, 3, 5, 6],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, markLine } = kit;
    const { pin } = linkKit(kit);
    const root = new THREE.Group();
    scene.add(root);
    const extrude = (shape, depth) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, -depth / 2);

    // bull gear (crank) with the crank pin
    const gear = new THREE.Group(); gear.position.set(0, H, -0.18); root.add(gear);
    gear.add(part(kit.gearGeometry(1.05, 40, 0.14, 0.12, 0.05).rotateY(-Math.PI / 2), M.steel));
    const gMark = markLine(0.22, 0.2); gMark.position.z = 0.08; gear.add(gMark);
    const crankPin = pin(0.06, 0.42); root.add(crankPin);
    const block = part(new THREE.BoxGeometry(0.34, 0.2, 0.12), M.copper); root.add(block);

    // slotted lever, pivoted at the bottom
    const lever = new THREE.Group(); root.add(lever); lever.position.z = 0.08;
    const ls = new THREE.Shape(); const w = 0.17;
    ls.moveTo(0, -w); ls.lineTo(L, -w); ls.absarc(L, 0, w, -Math.PI / 2, Math.PI / 2, false); ls.lineTo(0, w); ls.absarc(0, 0, w, Math.PI / 2, Math.PI * 1.5, false);
    const slot = new THREE.Path(); const s0 = 0.55, s1 = L - 0.12, sw = 0.065;
    slot.moveTo(s0, -sw); slot.lineTo(s0, sw); slot.lineTo(s1, sw); slot.lineTo(s1, -sw); slot.lineTo(s0, -sw);
    ls.holes.push(slot);
    lever.add(part(extrude(ls, 0.07), M.alloy));
    const pivot = pin(0.09, 0.5); pivot.position.z = 0; root.add(pivot);

    // ram, tool and workpiece
    const ram = new THREE.Group(); ram.position.y = YR + 0.22; root.add(ram);
    ram.add(part(new THREE.BoxGeometry(3.2, 0.3, 0.42).translate(-0.95, 0, 0), M.steel));
    const toolHead = part(new THREE.BoxGeometry(0.22, 0.4, 0.24).translate(-2.4, -0.32, 0), M.dark); ram.add(toolHead);
    const tool = part(new THREE.CylinderGeometry(0.02, 0.06, 0.2, 12).translate(-2.4, -0.6, 0), M.valve); ram.add(tool);
    const ramPin = pin(0.055, 0.5); root.add(ramPin);
    const ramBlock = part(new THREE.BoxGeometry(0.3, 0.16, 0.12), M.copper); root.add(ramBlock);
    const work = part(new THREE.BoxGeometry(2.4, 0.42, 0.5), M.dark); work.position.set(-2.55, YR - 0.73, 0); root.add(work);
    const groove = new THREE.Mesh(new THREE.BoxGeometry(1, 0.03, 0.06), kit.toon('#e5482f')); groove.position.set(0, YR - 0.51, 0.0); root.add(groove);

    const frame = new THREE.Group(); root.add(frame);
    const col = ghost(new THREE.BoxGeometry(2.5, 3.2, 0.5)); col.position.set(0, 1.4, -0.55); frame.add(col);
    const guide = ghost(new THREE.BoxGeometry(2.6, 0.12, 0.5)); guide.position.set(0, YR + 0.02, -0.1); frame.add(guide);
    const table = ghost(new THREE.BoxGeometry(2.7, 1.9, 0.7)); table.position.set(-2.55, YR - 1.89, 0); frame.add(table);

    function pose(theta) {
      const { Q, phi, xr } = solve(theta);
      gear.rotation.z = crankDeg(theta) * D2R;
      crankPin.position.set(Q[0], Q[1], 0);
      block.position.set(Q[0], Q[1], 0.08); block.rotation.z = phi;
      lever.rotation.z = phi;
      ram.position.x = xr - 0.0;
      ramPin.position.set(xr, YR, 0.05); ramBlock.position.set(xr, YR, 0.08); ramBlock.rotation.z = phi;
      // groove cut so far on this cutting stroke (tool moves left while cutting)
      const p = mod(theta, 360), tx = xr - 2.4;
      const left = Math.max(-3.75, Math.min(tx, -1.35)), right = -1.35;
      const len = p < CUT ? Math.max(0.001, right - left) : 0.001;
      groove.scale.x = len; groove.position.x = (left + right) / 2; groove.visible = p < CUT && len > 0.01;
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'frame') frame.visible = on; },
      callouts: [
        { n: 1, name: 'Bull gear (crank)', at: (v) => v.set(-0.75, H - 0.55, -0.1) },
        { n: 2, name: 'Crank pin and block', at: (v) => block.localToWorld(v.set(0.1, 0.1, 0.06)) },
        { n: 3, name: 'Slotted lever', at: (v) => lever.localToWorld(v.set(2.3, 0.15, 0.04)) },
        { n: 4, name: 'Lever pivot', at: (v) => v.set(0.08, -0.08, 0.25) },
        { n: 5, name: 'Ram', at: (v) => ram.localToWorld(v.set(0.2, 0.15, 0.21)) },
        { n: 6, name: 'Cutting tool', at: (v) => ram.localToWorld(v.set(-2.4, -0.62, 0.06)) },
        { n: 7, name: 'Workpiece', at: (v) => v.set(-3.4, YR - 0.73, 0.25) },
        { n: 8, name: 'Frame', at: (v) => v.set(1.2, 0.0, -0.3) },
      ],
      readouts: [
        { label: 'Crank angle', value: ({ phi }) => `${Math.round(mod(crankDeg(phi), 360))}°` },
        { label: 'Ram travel', value: ({ phi }) => `${Math.round(100 * (ramX(0) - ramX(phi)) / (ramX(0) - ramX(CUT)))}% of stroke` },
        { label: 'Ram speed', value: ({ phi }) => { const v = ramV(phi) / VMAX; return { text: `${Math.round(Math.abs(v) * 100)}% of max`, cls: v > 0 ? 'hot' : 'on' }; } },
        { label: 'Stroke', value: ({ phi }) => (phi < CUT ? { text: 'cutting', cls: 'on' } : { text: 'returning', cls: 'hot' }) },
      ],
    };
  },
};
