/* =========================================================================
   SCOTCH YOKE: spin in, pure straight back-and-forth out.
   theta = crank wheel angle (degrees). The crank pin rides in a vertical slot
   in the yoke, so the yoke (and its piston rod) sits at x = -R cos(theta):
   a perfect sine wave. 0..180 the yoke pushes out, 180..360 it comes back.
   ========================================================================= */
import { HUES, D2R, mod, clamp01 } from '../kit.js';

const R = 0.7;                      // crank pin radius
const PIN_R = 0.085;
const ROD = 1.6;                    // rod length from yoke edge to piston
const YW = 0.5, YH = 2 * R + 0.62;  // yoke frame outer size
const SLOT_W = 0.24, SLOT_H = 2 * R + 0.3;
const CYL0 = 1.0, CYL1 = 2.78, CYL_R = 0.34;

const yokeX = (theta) => -R * Math.cos(theta * D2R);
const stroke = (phi) => (1 - Math.cos(phi * D2R)) / 2;          // 0..1 of the stroke
const speedFrac = (phi) => Math.sin(phi * D2R);                 // +1 = full speed outward

export default {
  id: 'scotch',
  meta: {
    pageTitle: 'How a Scotch Yoke Works',
    fig: 'Fig. 07',
    caption: 'Scotch yoke · crank pin in a slotted frame · piston pump',
    title: 'How a wheel makes a <em>perfectly smooth</em> push and pull',
    lede: 'A pin on a spinning wheel slides inside a slotted frame. The frame can only go sideways, so it traces a perfect back and forth.',
    titleBlock: { title: 'Scotch yoke', dwg: 'SCY-07-070' },
    alt: 'Interactive 3D Scotch yoke driving a piston',
    layout: 'figure',
  },
  cycle: 360,
  start: 205.2,
  phases: [
    { name: 'Yoke pushes out', nick: 'out', list: 'Out', short: 'OUT', key: 'Pushing out', color: HUES.blue,
      text: 'As the wheel turns, its pin slides up and down inside the slot and shoves the whole yoke, rod and piston out to the right.' },
    { name: 'Yoke comes back', nick: 'back', list: 'Back', short: 'BACK', key: 'Pulling back', color: HUES.ochre,
      text: 'Past the far end the pin comes round the other side and drags the yoke back again. The rod never tilts: it only slides, so nothing rubs sideways on the piston.' },
  ],
  bounds: () => [0, 180],
  instances: { count: 1, label: 'Yoke', short: 'Yoke', offset: [0] },
  driver: {
    inputLabel: 'Wheel speed',
    inputHint: 'Faster spin, faster pumping, same smooth shape.',
    input: 0.3,
    target: (x) => 10 + 110 * x,
    inputFormat: (x) => `${Math.round(10 + 110 * x)} rpm`,
    inertia: 2,
    degPerSec: (rpm) => rpm * 6,
  },
  speeds: [13, 4, 1],
  speed: 13,
  gauge: { max: 120, red: 125, minor: 5, major: 20, label: 'RPM', unit: 'rpm', value: (s) => s.rate, readout: (v) => Math.round(v) },
  plot: { label: 'Rod position vs wheel angle', x: (phi) => phi / 360, y: (phi) => 100 * stroke(phi), yUnit: '% stroke', xTicks: ['0°', 'wheel angle', '360°'], yMin: 110 },
  chart: { label: 'Cycle chart', note: 'Drag to scrub one turn: half pushes, half pulls, a perfect sine wave.', markers: [{ at: 90, kind: 'tick' }, { at: 270, kind: 'tick' }] },
  layers: [{ key: 'frame', label: 'Frame', on: true }],
  view: { target: [0.92, 0, 0], dir: [1.4, 2.0, 6.2], radius: 2.55, radiusFigure: 2.45, radiusCompact: 2.25, minDist: 5, maxDist: 30,
          box: [[-1.0, -1.1, -0.45], [CYL1 + 0.1, 1.1, 0.45]] },
  compactCallouts: [1, 3, 4, 7],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, markLine, xCyl, toon } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const zCyl = (r, len, seg = 40) => new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2);

    // crank wheel + pin (behind the yoke)
    const wheel = new THREE.Group(); root.add(wheel);
    const disc = part(zCyl(R + 0.22, 0.16, 56).translate(0, 0, -0.26), M.steel); wheel.add(disc);
    const pin = part(zCyl(PIN_R, 0.46, 20).translate(-R, 0, -0.06), M.dark); wheel.add(pin);
    const wMark = markLine(0.26, 0.12); wMark.rotation.z = Math.PI / 2; wMark.position.z = -0.175; wheel.add(wMark);
    const shaft = part(zCyl(0.1, 0.7, 24).translate(0, 0, -0.45), M.dark); root.add(shaft);

    // sliding block on the pin (moves up and down in the slot)
    const block = part(new THREE.BoxGeometry(SLOT_W - 0.02, 0.32, 0.16), M.copper); root.add(block);

    // yoke: frame with a vertical slot, plus rod and piston
    const yoke = new THREE.Group(); root.add(yoke);
    const ys = new THREE.Shape();
    ys.moveTo(-YW / 2, -YH / 2); ys.lineTo(YW / 2, -YH / 2); ys.lineTo(YW / 2, YH / 2); ys.lineTo(-YW / 2, YH / 2); ys.lineTo(-YW / 2, -YH / 2);
    const hole = new THREE.Path();
    hole.moveTo(-SLOT_W / 2, -SLOT_H / 2); hole.lineTo(-SLOT_W / 2, SLOT_H / 2); hole.lineTo(SLOT_W / 2, SLOT_H / 2); hole.lineTo(SLOT_W / 2, -SLOT_H / 2); hole.lineTo(-SLOT_W / 2, -SLOT_H / 2);
    ys.holes.push(hole);
    yoke.add(part(new THREE.ExtrudeGeometry(ys, { depth: 0.14, bevelEnabled: false }).translate(0, 0, -0.07), M.alloy));
    const rod = part(xCyl(0.07, ROD, 24).translate(YW / 2 + ROD / 2, 0, 0), M.valve); yoke.add(rod);
    const piston = part(xCyl(CYL_R - 0.02, 0.16, 40).translate(YW / 2 + ROD, 0, 0), M.alloy); yoke.add(piston);
    for (const dx of [-0.05, 0.05]) {
      const ringG = new THREE.Mesh(new THREE.TorusGeometry(CYL_R - 0.02, 0.008, 6, 48).rotateY(Math.PI / 2), kit.lineMat);
      ringG.position.x = YW / 2 + ROD + dx; yoke.add(ringG);
    }

    // pump cylinder (glass) with the fluid being pushed, coloured by phase
    const frame = new THREE.Group(); root.add(frame);
    const cyl = new THREE.Mesh(xCyl(CYL_R, CYL1 - CYL0, 48, true).translate((CYL0 + CYL1) / 2, 0, 0), M.glass); root.add(cyl);
    const cap = part(xCyl(CYL_R + 0.05, 0.08, 48).translate(CYL1 + 0.04, 0, 0), M.steel); root.add(cap);
    const gland = part(xCyl(CYL_R + 0.05, 0.1, 48).translate(CYL0 - 0.05, 0, 0), M.steel); root.add(gland);
    const fluidMat = toon(HUES.blue, { transparent: true, opacity: 0.22, depthWrite: false, polygonOffset: false });
    const fluid = new THREE.Mesh(xCyl(CYL_R - 0.03, 1, 40), fluidMat); root.add(fluid);
    const plate = ghost(new THREE.BoxGeometry(4.2, 2.3, 0.08)); plate.position.set(0.95, 0, -0.5); frame.add(plate);
    const rails = [0.95, -0.95].map((y) => { const g = ghost(new THREE.BoxGeometry(1.9, 0.08, 0.2)); g.position.set(0, y * (YH / 2 + 0.05) / 0.95, 0); frame.add(g); return g; });

    function pose(theta) {
      const phi = mod(theta, 360);
      const a = theta * D2R;
      wheel.rotation.z = a;
      const x = yokeX(theta);
      yoke.position.x = x;
      block.position.set(x, -R * Math.sin(a), 0);   // pin sits at (-R cos, -R sin), always in the slot
      const pFace = x + YW / 2 + ROD + 0.08;
      const len = Math.max(0.02, CYL1 - pFace);
      fluid.scale.x = len; fluid.position.x = pFace + len / 2;
      fluidMat.color.set(phi < 180 ? HUES.blue : HUES.ochre);
      fluidMat.opacity = 0.14 + 0.16 * clamp01(stroke(phi));
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'frame') frame.visible = on; },
      callouts: [
        { n: 1, name: 'Crank wheel', at: (v) => v.set(-0.55, -0.6, -0.17) },
        { n: 2, name: 'Crank pin', at: (v) => pin.localToWorld(v.set(-R, 0, 0.16)) },
        { n: 3, name: 'Sliding block', at: (v) => block.localToWorld(v.set(0.08, 0.1, 0.08)) },
        { n: 4, name: 'Slotted yoke', at: (v) => yoke.localToWorld(v.set(0.2, YH / 2 - 0.12, 0.07)) },
        { n: 5, name: 'Piston rod', at: (v) => yoke.localToWorld(v.set(YW / 2 + ROD * 0.35, 0.06, 0.04)) },
        { n: 6, name: 'Piston', at: (v) => yoke.localToWorld(v.set(YW / 2 + ROD, CYL_R - 0.05, 0.1)) },
        { n: 7, name: 'Pump cylinder', at: (v) => v.set(CYL1 - 0.3, CYL_R, 0.05) },
        { n: 8, name: 'Guide rails', at: (v) => v.set(-0.7, -(YH / 2 + 0.05), 0.1) },
      ],
      readouts: [
        { label: 'Wheel angle', value: ({ phi }) => `${Math.round(phi)}°` },
        { label: 'Rod position', value: ({ phi }) => `${Math.round(100 * stroke(phi))}% out` },
        { label: 'Rod speed', value: ({ phi }) => { const v = speedFrac(phi); return { text: `${Math.round(Math.abs(v) * 100)}% of max`, cls: Math.abs(v) > 0.9 ? 'hot' : 'on' }; } },
        { label: 'Direction', value: ({ phi }) => (phi < 180 ? { text: 'out', cls: 'on' } : 'back') },
      ],
    };
  },
};
