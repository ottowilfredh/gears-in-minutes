/* =========================================================================
   RATCHET AND PAWL: why a ratchet wrench turns a bolt only one way.
   theta = handle swing cycle (degrees). 0..180 drive stroke (clockwise),
   180..360 return stroke. The pawl locks into the 24-tooth gear on the drive
   stroke and clicks over 4 teeth (60 degrees) on the return.
   ========================================================================= */
import { HUES, D2R, mod } from '../kit.js';

const A = 30;                         // handle swing amplitude, degrees each way
const TEETH = 24, PITCH = 360 / TEETH;
const R_OUT = 0.62, R_IN = 0.5;       // gear tooth tip / root radius
const GEAR_Y = 0.95;                  // gear centre height (handle hangs below)

/** Handle angle (deg, + = counter-clockwise). Drive stroke swings it clockwise from +A to -A. */
const handle = (theta) => A * Math.cos(theta * D2R);
/** Gear (and bolt) angle: follows the handle on drive strokes, holds on return strokes. */
function gear(theta) {
  const k = Math.floor(theta / 360), phi = mod(theta, 360);
  return phi < 180 ? -2 * A * k + (handle(theta) - A) : -2 * A * (k + 1);
}
/** Pawl lift 0..1 as it rides up a tooth slope on the return stroke, snapping back at each tooth. */
function pawlLift(theta) {
  const phi = mod(theta, 360);
  if (phi < 180) return 0;
  const rel = handle(theta) + A;               // 0 .. 2A relative travel over the teeth
  if (rel >= 2 * A - 1e-6) return 0;
  return mod(rel, PITCH) / PITCH;
}
const clicks = (theta) => (mod(theta, 360) < 180 ? 0 : Math.floor((handle(theta) + A + 1e-6) / PITCH));

export default {
  id: 'ratchet',
  meta: {
    pageTitle: 'How a Ratchet Wrench Works',
    fig: 'Fig. 06',
    caption: 'Ratchet and pawl · 24 teeth · socket wrench',
    title: 'Why a ratchet <em>only turns one way</em>',
    lede: 'Swing the handle back and forth and the bolt only ever turns one way. A hinged tooth and a ring of sloped teeth do the sorting.',
    titleBlock: { title: 'Ratchet and pawl', dwg: 'RAT-06-024' },
    alt: 'Interactive 3D ratchet wrench with its pawl and gear',
    layout: 'figure',
  },
  cycle: 360,
  start: 196.4,
  phases: [
    { name: 'Drive stroke', nick: 'turn', list: 'Drive', short: 'DRIVE', key: 'Pawl locked, bolt turns', color: HUES.blue,
      text: 'A small hinged tooth called the pawl is jammed against the steep face of a gear tooth, so the handle, the gear and the bolt turn together as one.' },
    { name: 'Return stroke', nick: 'click', list: 'Return', short: 'RETURN', key: 'Pawl clicks, bolt holds', color: HUES.ochre,
      text: 'Swinging back, the sloped side of each tooth lifts the pawl up and over, one tooth at a time. That is the click you hear, and the bolt stays where it is.' },
  ],
  bounds: () => [0, 180],
  instances: { count: 1, label: 'Wrench', short: 'Wrench', offset: [0] },
  driver: {
    inputLabel: 'Swing rate',
    inputHint: 'Every forward stroke turns the bolt 60 degrees.',
    input: 0.15,
    target: (x) => 12 + 108 * x,
    inputFormat: (x) => `${Math.round(12 + 108 * x)} strokes/min`,
    inertia: 2,
    degPerSec: (spm) => (spm / 60) * 360,
  },
  speeds: [9, 3, 1],
  speed: 9,
  gauge: { max: 120, red: 125, minor: 5, major: 20, label: 'Strokes/min', unit: 'spm', value: (s) => s.rate, readout: (v) => Math.round(v) },
  plot: { label: 'Bolt turn vs handle cycle', x: (phi) => phi / 360, y: (phi) => -gear(phi), yUnit: '° bolt', xTicks: ['0°', 'handle cycle', '360°'], yMin: 70 },
  chart: { label: 'Cycle chart', note: 'Drag to scrub one back-and-forth swing: only the first half turns the bolt.', markers: [] },
  layers: [{ key: 'cover', label: 'Head cover', on: true }],
  view: { target: [0, -0.35, 0], dir: [1.3, 1.6, 6.4], radius: 2.6, radiusFigure: 2.45, radiusCompact: 2.0, minDist: 5, maxDist: 30,
          box: [[-1.6, -2.75, -0.4], [1.6, 1.9, 0.5]] },
  compactCallouts: [1, 2, 3, 5],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, markLine, springGeometry } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const extrude = (shape, depth) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, -depth / 2);

    // gear: sawtooth, radius rising counter-clockwise across each tooth, then a steep drop
    const gs = new THREE.Shape();
    for (let k = 0; k < TEETH; k++) {
      const a0 = k * PITCH * D2R, a1 = (k + 1) * PITCH * D2R;
      for (let j = 0; j <= 6; j++) {
        const a = a0 + (a1 - a0) * (j / 6), r = R_IN + (R_OUT - R_IN) * (j / 6);
        k === 0 && j === 0 ? gs.moveTo(Math.cos(a) * r, Math.sin(a) * r) : gs.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      gs.lineTo(Math.cos(a1) * R_IN, Math.sin(a1) * R_IN);
    }
    gs.holes.push(new THREE.Path().absarc(0, 0, 0.16, 0, Math.PI * 2, true));
    const gearG = new THREE.Group();
    gearG.position.set(0, GEAR_Y, 0);
    root.add(gearG);
    gearG.add(part(extrude(gs, 0.2), M.steel));
    const gMark = markLine(0.2, 0.2); gMark.position.z = 0.105; gearG.add(gMark);
    // socket drive + bolt head in front, turning with the gear
    const square = part(new THREE.BoxGeometry(0.26, 0.26, 0.3).translate(0, 0, 0.25), M.dark); gearG.add(square);
    const bolt = part(new THREE.CylinderGeometry(0.27, 0.27, 0.22, 6).rotateX(Math.PI / 2).translate(0, 0, 0.52), M.alloy); gearG.add(bolt);
    const bMark = markLine(0.22, 0.12); bMark.position.z = 0.635; gearG.add(bMark);

    // handle (rotates about the gear centre): solid bar below the head, ghosted head cover
    const handleG = new THREE.Group();
    handleG.position.set(0, GEAR_Y, 0);
    root.add(handleG);
    const barShape = new THREE.Shape();
    barShape.moveTo(-0.24, -0.78); barShape.lineTo(0.24, -0.78); barShape.lineTo(0.2, -3.55);
    barShape.absarc(0, -3.55, 0.2, 0, Math.PI, true); barShape.lineTo(-0.24, -0.78);
    handleG.add(part(extrude(barShape, 0.22), M.alloy));
    const grip = part(new THREE.CylinderGeometry(0.23, 0.23, 1.3, 32).translate(0, -2.85, 0), M.rubber); handleG.add(grip);
    const cover = new THREE.Group(); handleG.add(cover);
    const ring = new THREE.Shape(); ring.absarc(0, 0, 0.88, 0, Math.PI * 2, false);
    ring.holes.push(new THREE.Path().absarc(0, 0, 0.7, 0, Math.PI * 2, true));
    cover.add(ghost(extrude(ring, 0.3)));
    const neck = ghost(new THREE.BoxGeometry(0.5, 0.25, 0.3).translate(0, -0.82, 0)); cover.add(neck);

    // pawl: a lever hinged on the handle, its tip resting in the gear's tooth valleys at the bottom
    const PIVOT = [0.42, -R_IN - 0.1];
    const LEN = 0.44;
    const pawlG = new THREE.Group(); pawlG.position.set(PIVOT[0], PIVOT[1], 0); handleG.add(pawlG);
    const ps = new THREE.Shape();
    ps.moveTo(0.06, 0.06); ps.lineTo(-LEN + 0.04, 0.1); ps.lineTo(-LEN, 0.1); ps.lineTo(-LEN + 0.02, -0.02); ps.lineTo(0.06, -0.08);
    ps.absarc(0, 0, 0.08, -Math.PI / 4, Math.PI / 2, false);
    const pawl = part(extrude(ps, 0.16), M.valve); pawlG.add(pawl);
    const pin = part(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 16).rotateX(Math.PI / 2), M.dark); pawlG.add(pin);
    const springBase = [0.2, -R_IN - 0.42];
    const pSpring = part(springGeometry(0.045, 6, 0.012), M.copper, { outline: false });
    pSpring.position.set(springBase[0], springBase[1], 0); handleG.add(pSpring);

    function pose(theta) {
      const h = handle(theta), g = gear(theta);
      handleG.rotation.z = h * D2R;
      gearG.rotation.z = g * D2R;
      const lift = pawlLift(theta);
      const rise = (R_OUT - R_IN) * lift;               // tip pushed outward (down) by the tooth slope
      pawlG.rotation.z = -Math.asin(Math.min(0.9, rise / LEN));
      const tipY = PIVOT[1] + Math.sin(pawlG.rotation.z) * (springBase[0] - PIVOT[0]) * -1;
      pSpring.scale.y = Math.max(0.08, tipY - springBase[1]);
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'cover') cover.visible = on; },
      callouts: [
        { n: 1, name: 'Handle', at: (v) => handleG.localToWorld(v.set(0.22, -2.2, 0.11)) },
        { n: 2, name: 'Ratchet gear', at: (v) => gearG.localToWorld(v.set(0.5, 0.25, 0.1)) },
        { n: 3, name: 'Pawl', at: (v) => pawlG.localToWorld(v.set(-0.25, 0.04, 0.08)) },
        { n: 4, name: 'Pawl spring', at: (v) => handleG.localToWorld(v.set(springBase[0], springBase[1] + 0.12, 0.05)) },
        { n: 5, name: 'Bolt', at: (v) => gearG.localToWorld(v.set(-0.28, 0.12, 0.62)) },
        { n: 6, name: 'Sloped teeth', at: (v) => gearG.localToWorld(v.set(-0.42, 0.42, 0.1)) },
        { n: 7, name: 'Head', at: (v) => handleG.localToWorld(v.set(-0.8, -0.3, 0.15)) },
      ],
      readouts: [
        { label: 'Handle', value: ({ s }) => `${Math.round(handle(s.theta))}°` },
        { label: 'Bolt turned', value: ({ s }) => `${Math.round(-gear(s.theta))}°` },
        { label: 'Pawl', value: ({ phi }) => (phi < 180 ? { text: 'locked', cls: 'on' } : 'clicking') },
        { label: 'Clicks', value: ({ s }) => `${clicks(s.theta)} of 4` },
      ],
    };
  },
};
