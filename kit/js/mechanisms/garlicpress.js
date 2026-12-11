/* =========================================================================
   GARLIC PRESS. Two handles share a hinge at one end. The lower handle ends
   in a small cup with a grid of holes in its floor. The upper handle carries
   a plunger on a pin, so the plunger stays upright while the handle swings.
   The hand squeezes about 4 times farther from the hinge than the plunger
   sits, so the plunger presses about 4 times harder than the hand (a second
   class lever). The crushed clove is forced out through the holes; the
   papery skin cannot pass and stays in the cup.
   Side view in XY, hinge at (-0.4, 0.5), cup centred on x = 0.
   alpha (deg): upper handle opening angle, 0 = closed.
   Cycle 360: 0..120 load, 120..240 squeeze, 240..360 open.
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const HX = -0.4, HY = 0.5;                       // hinge
const PIN = [0.4, -0.05];                        // plunger pin on the upper handle (local)
const PL = 0.4;                                  // pin to plunger face
const GRIP = 1.65, LEVER = GRIP / 0.4;           // hand to hinge vs plunger to hinge
const OPEN = 62, TOUCH = 37;                     // handle angles: fully open, plunger meets clove
const H0 = 0.28, FLOOR = 0.03;                   // clove height, cup floor
const C = { load: HUES.blue, sq: HUES.red, open: HUES.ochre };

const alphaOf = (phi) => {
  const p = mod(phi, 360);
  if (p < 120) return OPEN + (TOUCH - OPEN) * smooth(55, 120, p);
  if (p < 240) return TOUCH * (1 - smooth(120, 232, p));
  return OPEN * smooth(250, 320, p);
};
const pinOf = (a) => { const c = Math.cos(a * D2R), s = Math.sin(a * D2R); return [HX + PIN[0] * c - PIN[1] * s, HY + PIN[0] * s + PIN[1] * c]; };
const faceOf = (a) => pinOf(a)[1] - PL;
const dropOf = (phi) => { const p = mod(phi, 360); return p < 10 ? 1 : p < 50 ? 1 - ((p - 10) / 40) ** 2 : 0; };   // clove falling in
const cloveH = (phi) => { const p = mod(phi, 360); if (p >= 240) return p < 345 ? 0.03 : 0.03; return Math.max(0.03, Math.min(H0, faceOf(alphaOf(phi)) - FLOOR)); };
const outOf = (phi) => { const p = mod(phi, 360); if (p >= 240) return 1; return clamp01((H0 - cloveH(phi)) / (H0 - 0.03)); };

export default {
  id: 'garlicpress',
  meta: {
    pageTitle: 'How a Garlic Press Works',
    fig: 'Fig. 40',
    caption: 'Garlic press · hinged lever · plunger and perforated cup',
    title: 'How a garlic press <em>multiplies your squeeze</em>',
    lede: 'A garlic press is a lever. Your hand is about four times farther from the hinge than the plunger, so the plunger pushes about four times harder.',
    titleBlock: { title: 'Garlic press', dwg: 'KIT-40-360' },
    alt: 'Interactive 3D garlic press with hinge, handles, plunger, cup with holes, a clove and pressed garlic',
    layout: 'figure',
  },
  cycle: 360,
  start: 273.9,
  phases: [
    { name: 'Load', nick: 'load', list: 'Load', short: 'LOAD', key: 'Clove in, plunger comes down', color: C.load,
      text: 'Open the handles and drop a clove into the little cup. Closing them swings the upper handle down on its hinge, and the plunger comes down to meet the clove.' },
    { name: 'Squeeze', nick: 'press', list: 'Squeeze', short: 'SQUEEZE', key: 'Lever pushes garlic through', color: C.sq,
      text: 'Your hand is about four times farther from the hinge than the plunger, so the plunger pushes about four times harder. The clove is crushed and forced out through the holes.' },
    { name: 'Open', nick: 'open', list: 'Open', short: 'OPEN', key: 'Skin stays behind', color: C.open,
      text: 'Open the handles and the plunger lifts out of the cup. The papery skin is too big for the holes, so it stays behind, ready to tip out.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Press', short: 'Press', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'Cloves pressed per minute.',
    input: 0.05,
    target: (x) => 3 + 27 * x,
    inputFormat: (x) => `${(3 + 27 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [2, 1, 0.5],
  speed: 2,
  gauge: { max: 300, red: 301, minor: 10, major: 50, label: 'Plunger', unit: 'N', value: (s) => s.mech.force ?? 0, readout: (v) => v.toFixed(0) },
  plot: { label: 'Handle angle vs cycle', x: (phi) => phi / 360, y: (phi) => alphaOf(phi), yUnit: 'deg', xTicks: ['open', 'cycle', 'open'], yMin: 80 },
  chart: { label: 'Cycle chart', note: 'Only the squeeze phase needs force.', markers: [] },
  layers: [{ key: 'cup', label: 'Cup', on: true }],
  view: PORTRAIT
    ? { target: [0.5, 0.78, 0], dir: [1.2, 1.1, 3.0], radius: 1.2, radiusFigure: 1.2, radiusCompact: 1.2, minDist: 3, maxDist: 30,
        box: [[-0.55, -0.3, -0.25], [1.65, 2.1, 0.25]] }
    : { target: [0.5, 0.5, 0], dir: [1.2, 1.1, 3.0], radius: 1.25, radiusFigure: 1.25, radiusCompact: 1.3, minDist: 3, maxDist: 30,
        box: [[-0.55, -0.3, -0.25], [1.65, 1.95, 0.25]] },
  compactCallouts: [1, 2, 3, 4, 5, 6],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon } = kit;
    const root = new THREE.Group(); scene.add(root);
    const metal = toon('#dfe4ec');

    // ---- lower handle with the cup (see-through walls, floor with holes) ----
    const cup = new THREE.Group(); root.add(cup);
    const wallMat = toon('#c3ccd8', { transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });
    for (const [w, d, x, z] of [[0.02, 0.32, -0.2, 0], [0.02, 0.32, 0.2, 0], [0.42, 0.02, 0, -0.16], [0.42, 0.02, 0, 0.16]]) {
      cup.add(new THREE.Mesh(new THREE.BoxGeometry(w, 0.42, d).translate(x, 0.21, z), wallMat));
    }
    cup.add(ghost(new THREE.BoxGeometry(0.42, 0.42, 0.34).translate(0, 0.21, 0)));
    cup.add(part(new THREE.BoxGeometry(0.42, 0.025, 0.34).translate(0, 0.0125, 0), metal));
    const holes = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) holes.push([-0.135 + i * 0.09, -0.09 + j * 0.09]);
    const holeMat = new THREE.MeshBasicMaterial({ color: '#4a5263' });
    for (const [x, z] of holes) cup.add(new THREE.Mesh(new THREE.CircleGeometry(0.018, 12).rotateX(-Math.PI / 2).translate(x, 0.027, z), holeMat));
    root.add(part(new THREE.BoxGeometry(1.45, 0.06, 0.12).rotateZ(-0.12).translate(0.92, 0.32, 0), metal));                 // lower handle
    root.add(part(new THREE.BoxGeometry(0.22, 0.06, 0.12).translate(-0.3, 0.44, 0), metal));                                // hinge ear
    root.add(part(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 16).rotateX(Math.PI / 2).translate(HX, HY, 0), M.dark));    // hinge pin

    // ---- upper handle (swings about the hinge) and the plunger on its pin ----
    const upper = new THREE.Group(); upper.position.set(HX, HY, 0); root.add(upper);
    const upperMat = toon('#e3e8ef');
    upper.add(part(new THREE.BoxGeometry(1.8, 0.06, 0.12).translate(0.9, 0.04, 0), upperMat));
    upper.add(part(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 20).rotateX(Math.PI / 2), upperMat));
    const plunger = new THREE.Group(); root.add(plunger);
    const plMat = toon('#c3ccd8');
    plunger.add(part(new THREE.BoxGeometry(0.26, 0.05, 0.24).translate(0, -PL + 0.025, 0), plMat));             // face
    plunger.add(part(new THREE.BoxGeometry(0.06, PL - 0.05, 0.06).translate(0, -(PL - 0.05) / 2, 0), plMat));  // stem
    plunger.add(part(new THREE.CylinderGeometry(0.025, 0.025, 0.16, 12).rotateX(Math.PI / 2), M.dark));         // pin

    // ---- clove, skin, pressed garlic strands ----
    const cloveMat = toon('#f6efd6');
    const clove = part(new THREE.SphereGeometry(1, 24, 16), cloveMat, { edges: 0 });
    root.add(clove);
    const skinMat = toon('#e9dcc0', { transparent: true, opacity: 1 });
    const skin = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.012, 0.22), skinMat); root.add(skin);
    const strands = new THREE.Group(); root.add(strands);
    const strandMat = toon('#efe2a8', { transparent: true, opacity: 1 });
    const strandMeshes = holes.map(([x, z]) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.012, 1, 8).translate(0, -0.5, 0), strandMat);
      m.position.set(x, 0, z); strands.add(m); return m;
    });

    const uBase = new THREE.Color('#e3e8ef'), pBase = new THREE.Color('#c3ccd8'), cBase = new THREE.Color('#f6efd6');
    const cL = new THREE.Color(C.load), cS = new THREE.Color(C.sq), cO = new THREE.Color(C.open);
    function pose(theta) {
      const phi = mod(theta, 360), a = alphaOf(phi), [px, py] = pinOf(a);
      const ph = phi < 120 ? 0 : phi < 240 ? 1 : 2, lp = phi - ph * 120, glow = smooth(0, 15, lp) * (1 - smooth(105, 120, lp));
      upper.rotation.z = a * D2R;
      plunger.position.set(px, py, 0);
      const h = cloveH(phi), out = outOf(phi), drop = dropOf(phi);
      const vis = phi < 240;
      clove.visible = vis && h > 0.035;
      const sq = h / H0;
      clove.scale.set(0.16 / Math.sqrt(Math.max(sq, 0.55)), h / 2, 0.12 / Math.sqrt(Math.max(sq, 0.55)));
      clove.position.set(0, FLOOR + h / 2 + drop * 0.85, 0);
      skin.visible = phi >= 150 && !(phi > 359);
      skin.position.set(0, FLOOR + 0.008, 0);
      skinMat.opacity = phi < 340 ? 1 : 1 - smooth(340, 358, phi);
      const fall = phi < 300 ? 0 : (phi - 300) / 40;
      strands.position.y = -0.6 * fall * fall;
      strandMat.opacity = 1 - smooth(310, 345, phi);
      strandMeshes.forEach((m, i) => { m.scale.y = Math.max(0.001, out * (0.2 + 0.05 * ((i * 7) % 3))); });
      upperMat.color.copy(uBase).lerp(ph === 1 ? cS : cL, (ph === 2 ? 0 : 0.45) * glow);
      plMat.color.copy(pBase).lerp(cS, ph === 1 ? 0.55 * glow : 0);
      cloveMat.color.copy(cBase).lerp(cS, ph === 1 ? 0.25 * glow : 0);
      skinMat.color.set('#e9dcc0').lerp(cO, ph === 2 ? 0.5 * glow : 0);
      const pressing = ph === 1 && h < H0 - 0.005 && h > 0.035;
      state.mech.a = a; state.mech.out = out; state.mech.force = pressing ? 50 * LEVER : 0;
      state.mech.depth = Math.max(0, (H0 + FLOOR) - faceOf(a));
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'cup') cup.visible = on; },
      callouts: [
        { n: 1, name: 'Hinge', at: (v) => v.set(HX, HY + 0.04, 0.1) },
        { n: 2, name: 'Upper handle', at: (v) => upper.localToWorld(v.set(1.6, 0.07, 0.06)) },
        { n: 3, name: 'Plunger', at: (v) => plunger.localToWorld(v.set(0.13, -PL + 0.03, 0.08)) },
        { n: 4, name: 'Cup', at: (v) => v.set(0.2, 0.36, 0.16) },
        { n: 5, name: 'Holes', at: (v) => v.set(0.13, 0.0, 0.1) },
        { n: 6, name: 'Garlic clove', at: (v) => v.set(0.05, FLOOR + cloveH(state.theta) * 0.8 + dropOf(state.theta) * 0.85, 0.1) },
        { n: 7, name: 'Lower handle', at: (v) => v.set(1.4, 0.26, 0.06) },
      ],
      readouts: [
        { label: 'Handles', value: ({ s }) => `${Math.round(s.mech.a ?? 0)} deg open` },
        { label: 'Leverage', value: () => `${LEVER.toFixed(1)} x` },
        { label: 'Plunger', value: ({ s }) => ((s.mech.force ?? 0) > 0 ? { text: `${Math.round(s.mech.force)} N`, cls: 'hot' } : '0 N') },
        { label: 'Pressed', value: ({ s }) => `${Math.round(100 * (s.mech.out ?? 0))} %` },
      ],
    };
  },
};
