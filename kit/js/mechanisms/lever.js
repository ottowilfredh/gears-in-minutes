/* =========================================================================
   LEVER LOCK: the classic mortice deadlock with a turning key.
   Three levers pivot at the back of the case. Each has a window cut through
   it: a front pocket, a rear pocket and a narrow gate between them. A stump
   fixed to the bolt sits in a pocket, so the bolt cannot move. The key's bit
   is stepped: each step lifts one lever (on a flat belly) by a different
   height, and only the right key lifts all three so their gates line up with
   the stump. A finger on the bit then catches a notch in the bolt and slides
   it across; the levers drop and the stump is trapped in the other pocket.
   theta = one cycle of key use. Even cycles turn the key one way and lock,
   odd cycles turn it back the other way and unlock.
   Key axis along z (towards the viewer), y up.
   ========================================================================= */
import { HUES, D2R, mod, smooth } from '../kit.js';

const YB = 0.75;                        // lever belly height above the key axis
const G = [0.06, 0.14, 0.10];           // lift each lever needs at the belly
const R = G.map((g) => YB + g);         // bit step radii (the key's cuts)
const BETA = 30;                        // half-width of each arc-ended bit step (degrees)
const RF = 0.68;                        // bolt finger radius
const BOLT_Y = 0.6;                     // underside of the bolt
const THROW = 2 * RF * Math.sin(Math.acos(BOLT_Y / RF));   // finger is in the notch while it is above the bolt underside
const DF = Math.acos(BOLT_Y / RF) / D2R;                    // +- angle of that engagement (about 28 degrees)
const XP = 1.4, YP = 1.35;              // lever pivot
const XS = -0.9, YS = 1.35;             // stump (on the bolt) when the bolt is back
const LZ = [-0.1, -0.22, -0.34];        // lever layers (front to back)
const BZ = -0.47;                       // bolt layer

/** Key angle (degrees, 180 = bit straight up) for a cycle angle phi, one way round. */
function keyOneWay(phi) {
  if (phi < 120) return 180 - 75 + (phi / 120) * (75 - DF - 1);                     // lifting
  if (phi < 240) return 180 - DF - 1 + ((phi - 120) / 120) * (2 * DF + 2);           // throwing
  return 180 + DF + 1 + ((phi - 240) / 120) * (284 - DF);                          // drop, then round to the start
}
/** Lift of lever i at its belly for a key angle (arc-ended bit: flat lift while the arc is under the belly). */
function lift(i, k) {
  const d = Math.abs(mod(k - 180 + 180, 360) - 180);
  return Math.max(0, R[i] * Math.cos(Math.max(0, d - BETA) * D2R) - YB);
}
/** Bolt travel 0..THROW from the finger angle k (one way) relative to its start. */
function boltOneWay(k) {
  const d = mod(k - 180 + 180, 360) - 180;
  if (d <= -DF) return 0;
  if (d >= DF) return THROW;
  return RF * Math.sin(d * D2R) + THROW / 2;
}
/** Everything for theta: key angle (signed, real direction), lever lifts, bolt. */
function at(theta) {
  const n = Math.floor(theta / 360), phi = theta - n * 360;
  const k = keyOneWay(phi);
  const locking = mod(n, 2) === 0;
  const b1 = phi < 240 ? boltOneWay(k) : THROW;
  return { k: locking ? k : -k, b: locking ? b1 : THROW - b1, lifts: G.map((_, i) => lift(i, k)), locking, phi };
}

export default {
  id: 'lever',
  meta: {
    pageTitle: 'How a Lever Lock Works',
    fig: 'Fig. 26',
    caption: 'Three-lever mortice deadlock · stepped key bit · gates and stump',
    title: 'How an old key <em>moves the bolt</em>',
    lede: 'Each step of the key lifts one lever. Only when every gate lines up can the bolt slide.',
    titleBlock: { title: 'Lever lock', dwg: 'LCK-26-720' },
    alt: 'Interactive 3D three-lever lock with stepped key, levers, stump and bolt',
    layout: 'figure',
  },
  cycle: 360,
  start: -133.0,
  phases: [
    { name: 'Bit lifts the levers', nick: 'lift', list: 'Lift', short: 'LIFT', key: 'Levers rise', color: HUES.blue,
      text: 'As the key turns, each step of its bit pushes up the belly of one lever. The steps are different heights, so every lever rises by a different amount until all three gates line up with the stump on the bolt.' },
    { name: 'Bolt slides across', nick: 'throw', list: 'Throw', short: 'THROW', key: 'Stump in the gates', color: HUES.red,
      text: 'With the levers held at just the right height, a finger on the bit catches a notch in the bolt and pushes it across. The stump slides through the gates from one pocket to the other.' },
    { name: 'Levers drop', nick: 'drop', list: 'Drop', short: 'DROP', key: 'Stump trapped', color: HUES.grey,
      text: 'The bit swings on and the levers fall back. Now the stump is trapped in the other pocket, so nobody can push the bolt back without the key. Turning the key the other way does it all in reverse.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Lock', short: 'Lock', offset: [0] },
  driver: {
    inputLabel: 'Key turns',
    inputHint: 'One cycle is one turn of the key. The next turn goes back the other way.',
    input: 0.14,
    target: (x) => 6 + 54 * x,
    inputFormat: (x) => `${(6 + 54 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [6, 2, 1],
  speed: 6,
  gauge: { max: 60, red: 61, minor: 2, major: 10, label: 'Per min', unit: '/min', value: (s) => s.rate, readout: (v) => v.toFixed(0) },
  plot: { label: 'Bolt travel vs key turn', x: (phi) => phi / 360, y: (phi) => 100 * (phi < 240 ? boltOneWay(keyOneWay(phi)) : THROW) / THROW, yUnit: '% out', xTicks: ['0', 'key turn', '1 turn'], yMin: 100 },
  chart: { label: 'Cycle chart', note: 'Drag to scrub: the bolt can only move while all three gates line up.', markers: [{ at: 120, kind: 'tick' }] },
  layers: [{ key: 'case', label: 'Case', on: true }, { key: 'levers', label: 'Levers', on: true }],
  view: { target: [0.3, 0.45, 0], dir: [1.3, 1.1, 6.2], radius: 1.8, radiusFigure: 1.8, radiusCompact: 1.65, minDist: 4, maxDist: 30,
          box: [[-1.65, -1.05, -0.6], [2.35, 2.0, 1.0]] },
  compactCallouts: [1, 2, 3, 4, 5, 6, 7],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon } = kit;
    const root = new THREE.Group(); scene.add(root);
    const zCyl = (r, len, seg = 24) => new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2);
    const slab = (shape, z0, z1) => new THREE.ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: false, curveSegments: 16 }).translate(0, 0, z0);
    const poly = (pts, holes = []) => { const s = new THREE.Shape(); pts.forEach(([x, y], j) => (j ? s.lineTo(x, y) : s.moveTo(x, y))); holes.forEach((h) => s.holes.push(h)); return s; };
    const red = toon(HUES.red);

    // ---- case, keeper (ghosted) ----
    const caseG = new THREE.Group(); root.add(caseG);
    const box = ghost(new THREE.BoxGeometry(3.2, 2.6, 0.75)); box.position.set(0, 0.6, -0.22); caseG.add(box);
    const keeper = ghost(new THREE.BoxGeometry(0.6, 0.6, 0.5)); keeper.position.set(2.05, 0.78, BZ); caseG.add(keeper);
    const hole = ghost(zCyl(0.13, 0.8)); hole.position.z = -0.2; caseG.add(hole);

    // ---- bolt with its notch, tab and stump ----
    const bolt = new THREE.Group(); root.add(bolt);
    const xn = -THROW / 2;                                       // notch where the finger enters
    const bShape = poly([[-1.25, BOLT_Y], [xn - 0.075, BOLT_Y], [xn - 0.075, BOLT_Y + 0.22], [xn + 0.075, BOLT_Y + 0.22], [xn + 0.075, BOLT_Y],
      [1.55, BOLT_Y], [1.55, 0.96], [XS + 0.12, 0.96], [XS + 0.12, YS + 0.12], [XS - 0.12, YS + 0.12], [XS - 0.12, 0.96], [-1.25, 0.96]]);
    bolt.add(part(slab(bShape, BZ - 0.06, BZ + 0.06), M.valve));
    const stump = part(zCyl(0.055, 0.5).translate(XS, YS, -0.2), M.dark); bolt.add(stump);
    const bMark = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.3, 0.005), red); bMark.position.set(1.3, 0.78, BZ + 0.065); bolt.add(bMark);

    // ---- levers: plate with a belly, window = front pocket + gate + rear pocket ----
    const levers = new THREE.Group(); root.add(levers);
    const lv = [];
    const W = 0.072, XS1 = XS + THROW;
    const mats = [toon('#eef1f5', { transparent: true, opacity: 0.82 }), toon('#dde3ec', { transparent: true, opacity: 0.82 }), toon('#c3ccd8', { transparent: true, opacity: 0.82 })];
    G.forEach((g, i) => {
      const a = g / XP;                                          // lever turn (radians) when its belly is lifted g
      const unrot = (x, y) => { const dx = x - XP, dy = y - YP, c = Math.cos(a), s = Math.sin(a); return [XP + dx * c - dy * s, YP + dx * s + dy * c]; };
      const ch = (x, dy) => unrot(x, YS + dy);                   // gate line, in the lever's own (rest) frame
      const [x0, y0] = ch(XS, 0), [x1, y1] = ch(XS1, 0);
      const yc = (x) => y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
      const win = new THREE.Path();
      [[XS - W, YS + W], [XS + W, YS + W], [XS + W, yc(XS + W) + W], [XS1 - W, yc(XS1 - W) + W],
        [XS1 - W, YS + W], [XS1 + W, YS + W], [XS1 + W, yc(XS1 + W) - W], [XS - W, yc(XS - W) - W]].forEach(([x, y], j) => (j ? win.lineTo(x, y) : win.moveTo(x, y)));
      const plate = poly([[-1.45, 1.02], [-0.42, 1.02], [-0.42, YB], [0.42, YB], [0.42, 1.02], [XP + 0.16, 1.02], [XP + 0.16, 1.78], [-1.45, 1.78]], [win]);
      const grp = new THREE.Group(); grp.position.set(XP, YP, 0); levers.add(grp);
      const m = part(slab(plate, LZ[i] - 0.05, LZ[i] + 0.05).translate(-XP, -YP, 0), mats[i]); grp.add(m);
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.005), red); tick.position.set(-1.25 - XP, 1.7 - YP, LZ[i] + 0.052); grp.add(tick);
      lv.push(grp);
    });
    const pivot = part(zCyl(0.06, 0.6).translate(XP, YP, -0.2), M.steel); root.add(pivot);

    // ---- key: shank, bow, three arc-ended steps and the bolt finger ----
    const key = new THREE.Group(); root.add(key);
    key.add(part(zCyl(0.09, 1.55).translate(0, 0, 0.28), M.alloy));
    const bowS = new THREE.Shape(); bowS.absarc(0.12, 0, 0.3, 0, Math.PI * 2, false); bowS.holes.push(new THREE.Path().absarc(0.2, 0, 0.09, 0, Math.PI * 2, true));
    const bow = part(new THREE.ExtrudeGeometry(bowS, { depth: 0.07, bevelEnabled: false }).translate(0, 0, -0.035).rotateY(Math.PI / 2).translate(0, 0.0, 1.22), M.alloy);
    bow.rotation.set(0, 0, 0); key.add(bow);
    const sector = (r) => { const s = new THREE.Shape(); s.moveTo(-0.07, 0); s.lineTo(-0.07, 0.1); s.absarc(0, 0, r, Math.PI / 2 + BETA * D2R, Math.PI / 2 - BETA * D2R, true); s.lineTo(0.07, 0.1); s.lineTo(0.07, 0); return s; };
    R.forEach((r, i) => key.add(part(slab(sector(r), LZ[i] - 0.045, LZ[i] + 0.045), M.alloy)));
    const finger = poly([[-0.05, 0], [-0.05, RF], [0.05, RF], [0.05, 0]]);
    key.add(part(slab(finger, BZ - 0.045, BZ + 0.045), M.steel));
    const kMark = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.2, 0.005), red); kMark.position.set(0, 0.34, LZ[0] + 0.05); key.add(kMark);

    function pose(theta) {
      const s = at(theta);
      key.rotation.z = (180 - s.k) * D2R;                         // bit drawn pointing up: at k = 180 no turn
      bolt.position.x = s.b;
      s.lifts.forEach((l, i) => { lv[i].rotation.z = -l / XP; });
      state.mech = { ...state.mech, ...s };
    }
    return {
      root,
      pose,
      setLayer(k2, on) { if (k2 === 'case') caseG.visible = on; if (k2 === 'levers') levers.visible = on; },
      callouts: [
        { n: 1, name: 'Key bit', at: (v) => key.localToWorld(v.set(0, R[1] - 0.1, LZ[1])) },
        { n: 2, name: 'Lever', at: (v) => lv[0].localToWorld(v.set(-1.2 - XP, 1.6 - YP, LZ[0] + 0.05)) },
        { n: 3, name: 'Gate', at: (v) => lv[0].localToWorld(v.set((XS + XS + THROW) / 2 - XP, YS - 0.12 - YP, LZ[0] + 0.05)) },
        { n: 4, name: 'Stump', at: (v) => bolt.localToWorld(v.set(XS, YS, 0.05)) },
        { n: 5, name: 'Bolt', at: (v) => bolt.localToWorld(v.set(1.2, 0.85, BZ + 0.06)) },
        { n: 6, name: 'Belly', at: (v) => lv[0].localToWorld(v.set(0.3 - XP, YB + 0.05 - YP, LZ[0] + 0.05)) },
        { n: 7, name: 'Pivot', at: (v) => v.set(XP, YP, 0.1) },
        { n: 8, name: 'Bolt finger', at: (v) => key.localToWorld(v.set(0, RF - 0.05, BZ)) },
        { n: 9, name: 'Case', at: (v) => v.set(-1.5, -0.6, 0.15) },
      ],
      readouts: [
        { label: 'Key turn', value: ({ s }) => `${Math.round(mod(s.mech.k ?? 0, 360))}°` },
        { label: 'Gates', value: ({ s }) => { const l = s.mech.lifts || [0, 0, 0]; return G.every((g, i) => Math.abs(l[i] - g) < 0.004) ? { text: 'lined up', cls: 'on' } : 'blocked'; } },
        { label: 'Bolt', value: ({ s }) => { const b = s.mech.b ?? 0; return b > THROW - 0.005 ? { text: 'locked out', cls: 'hot' } : b < 0.005 ? 'back' : 'sliding'; } },
        { label: 'Turning', value: ({ s }) => (s.mech.locking === false ? 'back (unlock)' : 'forward (lock)') },
      ],
    };
  },
};
