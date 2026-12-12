/* =========================================================================
   TWO-HOLE PUNCH (80 mm hole spacing, 6 mm holes). A long lever pivots on
   two posts at the back. Under it, two steel punches slide in a guide block,
   each held up by a coil spring. Paper lies in a slot between the guide
   block and a die plate with two matching holes.
   Pushing the handle swings the lever down; it presses both punches at once.
   The hand is 1.6 from the pivot and the punch tops 0.6, so the push is
   multiplied about 2.7 times. The punch edges shear the paper against the
   die holes; the paper discs (chads) drop into the tray underneath. The
   springs push the punches and the lever back up.
   Side view in XY, pivot at (-0.6, 0.95); 1 unit = 100 mm.
   Cycle 360: 0..120 press, 120..240 punch, 240..360 return.
   ========================================================================= */
import { HUES, D2R, mod, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const PX = -0.6, PY = 0.95, RC = 0.6, GRIP = 1.6, LEVER = GRIP / RC;
const PR = 0.035, PLEN = 0.68, ZS = 0.4;         // punch radius, length, half spacing
const DIE = 0.26, PT = 0.30, GT = 0.5;           // die top, paper top, guide block top
const OPEN = 22, TOUCH = 7.6;
const C = { press: HUES.blue, cut: HUES.red, ret: HUES.ochre };

const angOf = (phi) => {
  const q = mod(phi, 360);
  if (q < 120) return OPEN + (TOUCH - OPEN) * smooth(8, 105, q);
  if (q < 240) return TOUCH * (1 - smooth(125, 195, q));
  return OPEN * smooth(250, 330, q);
};
const topOf = (a) => PY + RC * Math.sin(a * D2R) - 0.05 * Math.cos(a * D2R);
const botOf = (a) => topOf(a) - PLEN;
// chad: rides on the punch through the paper, then falls into the tray
const chadY = (phi) => {
  const q = mod(phi, 360);
  if (q < 120) return PT - 0.02;
  const b = botOf(angOf(q)) - 0.02;
  if (q < 200) return Math.min(PT - 0.02, b);
  if (q < 240) { const t = (q - 200) / 40; return Math.min(PT - 0.02, botOf(0) - 0.02) - 0.19 * t * t; }
  return 0.03;
};
const cutOf = (phi) => { const q = mod(phi, 360); if (q < 120) return 0; if (q < 240) return Math.min(1, Math.max(0, (PT - botOf(angOf(q))) / (PT - DIE))); return 1; };

export default {
  id: 'holepunch',
  meta: {
    pageTitle: 'How a Hole Punch Works',
    fig: 'Fig. 44',
    caption: 'Two-hole punch · lever · spring punches · die plate',
    title: 'How a hole punch <em>cuts two clean holes</em>',
    lede: 'A hole punch is a lever and two sharp steel pins. The lever multiplies your push, and the pins shear the paper against holes in the plate below.',
    titleBlock: { title: 'Hole punch', dwg: 'KIT-44-360' },
    alt: 'Interactive 3D two-hole punch with lever, pivot posts, punches, springs, guide block, paper, die plate and chad tray',
    layout: 'figure',
  },
  cycle: 360,
  start: 271.7,
  phases: [
    { name: 'Press', nick: 'press', list: 'Press', short: 'PRESS', key: 'Lever pushes both punches', color: C.press,
      text: 'Push the handle and the lever swings down on its pivot. It presses on two steel punches at once, and they slide down their guides to the paper.' },
    { name: 'Punch', nick: 'cut', list: 'Punch', short: 'PUNCH', key: 'Punches shear the paper', color: C.cut,
      text: 'Your hand is nearly three times farther from the pivot than the punches, so they push nearly three times harder. Their sharp edges shear the paper against the holes in the plate, and two little discs drop out.' },
    { name: 'Return', nick: 'ret', list: 'Return', short: 'RETURN', key: 'Springs push everything back', color: C.ret,
      text: 'Let go and a coil spring around each punch pushes it back up, lifting the lever with it. The paper discs collect in the tray underneath.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Punch', short: 'Punch', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'Punches per minute.',
    input: 0.04,
    target: (x) => 3 + 27 * x,
    inputFormat: (x) => `${(3 + 27 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [2, 1, 0.5],
  speed: 2,
  gauge: { max: 200, red: 201, minor: 10, major: 50, label: 'Punches', unit: 'N', value: (s) => s.mech.force ?? 0, readout: (v) => v.toFixed(0) },
  plot: { label: 'Lever angle vs cycle', x: (phi) => phi / 360, y: (phi) => angOf(phi), yUnit: 'deg', xTicks: ['up', 'cycle', 'up'], yMin: 0 },
  chart: { label: 'Cycle chart', note: 'Only the punch phase needs force.', markers: [] },
  layers: [{ key: 'guide', label: 'Guide', on: true }],
  view: PORTRAIT
    ? { target: [0.15, 0.55, 0], dir: [1.5, 1.2, 2.8], radius: 1.1, radiusFigure: 1.1, radiusCompact: 1.1, minDist: 3, maxDist: 30,
        box: [[-0.8, -0.05, -0.65], [1.15, 1.4, 0.65]] }
    : { target: [0.15, 0.55, 0], dir: [1.5, 1.2, 2.8], radius: 1.25, radiusFigure: 1.25, radiusCompact: 1.25, minDist: 3, maxDist: 30,
        box: [[-0.8, -0.05, -0.65], [1.15, 1.4, 0.65]] },
  compactCallouts: [1, 2, 3, 4, 5, 6],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon, springGeometry } = kit;
    const root = new THREE.Group(); scene.add(root);

    // ---- tray (see-through), die plate with two holes, paper ----
    const trayMat = toon('#c3ccd8', { transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide });
    root.add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.2, 1.1).translate(-0.05, 0.1, 0), trayMat));
    root.add(ghost(new THREE.BoxGeometry(1.5, 0.2, 1.1).translate(-0.05, 0.1, 0)));
    root.add(part(new THREE.BoxGeometry(1.5, 0.012, 1.1).translate(-0.05, 0.006, 0), toon('#dfe4ec'), { outline: false }));
    const dieMat = toon('#c3ccd8');
    const die = new THREE.Shape(); die.moveTo(-0.8, -0.55); die.lineTo(0.7, -0.55); die.lineTo(0.7, 0.55); die.lineTo(-0.8, 0.55); die.lineTo(-0.8, -0.55);
    for (const s of [-1, 1]) { const h = new THREE.Path(); h.absarc(0, s * ZS, PR + 0.004, 0, Math.PI * 2, true); die.holes.push(h); }
    root.add(part(new THREE.ExtrudeGeometry(die, { depth: 0.06, bevelEnabled: false, curveSegments: 24 }).rotateX(Math.PI / 2).translate(0, DIE, 0), dieMat));
    const paperMat = toon('#ffffff', { transparent: true, opacity: 0.6, depthWrite: false });
    root.add(part(new THREE.BoxGeometry(1.35, PT - DIE, 1.05).translate(0.38, (PT + DIE) / 2, 0), paperMat, { outline: false }));
    const holeMat = new THREE.MeshBasicMaterial({ color: '#4a5263', transparent: true });
    const holes = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.CircleGeometry(PR, 24).rotateX(-Math.PI / 2).translate(0, PT + 0.002, s * ZS), holeMat); root.add(m); return m; });
    const chadMat = toon('#ffffff');
    const chads = [-1, 1].map((s) => { const c = part(new THREE.CylinderGeometry(PR, PR, PT - DIE, 20), chadMat); c.position.z = s * ZS; root.add(c); return c; });

    // ---- guide block, pivot posts ----
    const guide = new THREE.Group(); root.add(guide);
    const guideMat = toon('#dfe4ec', { transparent: true, opacity: 0.5, depthWrite: false });
    guide.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, GT - PT, 1.05).translate(0, (GT + PT) / 2 + 0.003, 0), guideMat));
    guide.add(ghost(new THREE.BoxGeometry(0.3, GT - PT, 1.05).translate(0, (GT + PT) / 2 + 0.003, 0)));
    const postMat = toon('#e3e8ef');
    for (const s of [-1, 1]) root.add(part(new THREE.BoxGeometry(0.14, PY - 0.2 + 0.06, 0.1).translate(PX, 0.2 + (PY - 0.2) / 2, s * 0.5), postMat));
    root.add(part(new THREE.CylinderGeometry(0.03, 0.03, 1.12, 16).rotateX(Math.PI / 2).translate(PX, PY, 0), M.dark));

    // ---- punches with collars and springs ----
    const punchMat = toon('#c3ccd8');
    const punches = [-1, 1].map((s) => {
      const g = new THREE.Group(); g.position.z = s * ZS; root.add(g);
      g.add(part(new THREE.CylinderGeometry(PR, PR, PLEN, 20).translate(0, -PLEN / 2, 0), punchMat));
      g.add(part(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 20).translate(0, -0.08, 0), punchMat));
      return g;
    });
    const springMat = toon('#c3ccd8');
    const springs = [-1, 1].map((s) => { const sp = part(springGeometry(0.055, 6, 0.007), springMat, { outline: false }); sp.position.set(0, GT, s * ZS); root.add(sp); return sp; });

    // ---- lever ----
    const lever = new THREE.Group(); lever.position.set(PX, PY, 0); root.add(lever);
    const leverMat = toon('#eef1f5');
    lever.add(part(new THREE.BoxGeometry(GRIP + 0.2, 0.06, 1.0).translate((GRIP + 0.2) / 2 - 0.1, -0.02, 0), leverMat));
    lever.add(part(new THREE.BoxGeometry(0.3, 0.1, 0.9).translate(GRIP - 0.05, 0.06, 0), leverMat));

    const cP = new THREE.Color(C.press), cC = new THREE.Color(C.cut), cR = new THREE.Color(C.ret);
    const lB = new THREE.Color('#eef1f5'), pB = new THREE.Color('#c3ccd8'), sB = new THREE.Color('#c3ccd8'), dB = new THREE.Color('#c3ccd8');
    function pose(theta) {
      const phi = mod(theta, 360), a = angOf(phi), top = topOf(a);
      const ph = phi < 120 ? 0 : phi < 240 ? 1 : 2, lp = phi - ph * 120, glow = smooth(0, 15, lp) * (1 - smooth(105, 120, lp));
      lever.rotation.z = a * D2R;
      for (const g of punches) g.position.y = top;
      for (const sp of springs) sp.scale.y = Math.max(0.05, top - 0.095 - GT);
      const cy = chadY(phi);
      for (const c of chads) { c.position.y = cy; c.visible = phi >= 120 && !(phi > 352); }
      const cut = cutOf(phi);
      holeMat.opacity = phi < 120 ? 0 : phi < 330 ? cut : cut * (1 - smooth(330, 355, phi));
      for (const h of holes) h.visible = phi >= 150;
      leverMat.color.copy(lB).lerp(cP, ph === 0 ? 0.5 * glow : ph === 1 ? 0.3 * glow : 0);
      punchMat.color.copy(pB).lerp(ph === 1 ? cC : cP, ph < 2 ? 0.6 * glow : 0);
      springMat.color.copy(sB).lerp(cR, ph === 2 ? 0.75 * glow : 0);
      dieMat.color.copy(dB).lerp(cC, ph === 1 ? 0.45 * glow : 0);
      const cutting = ph === 1 && cut > 0 && cut < 1;
      state.mech.a = a; state.mech.force = cutting ? 60 * LEVER : 0; state.mech.holes = cut >= 1 ? 2 : 0;
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'guide') guide.visible = on; },
      callouts: [
        { n: 1, name: 'Lever', at: (v) => lever.localToWorld(v.set(1.3, 0.01, 0.3)) },
        { n: 2, name: 'Pivot', at: (v) => v.set(PX, PY, 0.56) },
        { n: 3, name: 'Punch', at: (v) => v.set(0.035, topOf(angOf(state.theta)) - 0.25, ZS) },
        { n: 4, name: 'Spring', at: (v) => v.set(0.055, GT + 0.06, -ZS) },
        { n: 5, name: 'Paper', at: (v) => v.set(0.9, PT, 0.4) },
        { n: 6, name: 'Die plate', at: (v) => v.set(0.5, DIE - 0.03, 0.55) },
        { n: 7, name: 'Chad tray', at: (v) => v.set(0.5, 0.1, 0.55) },
      ],
      readouts: [
        { label: 'Lever', value: ({ s }) => `${(s.mech.a ?? 0).toFixed(1)} deg` },
        { label: 'Leverage', value: () => `${LEVER.toFixed(1)} x` },
        { label: 'Punches', value: ({ s }) => ((s.mech.force ?? 0) > 0 ? { text: `${Math.round(s.mech.force)} N`, cls: 'hot' } : '0 N') },
        { label: 'Holes', value: ({ s }) => `${s.mech.holes ?? 0} x 6 mm, 80 mm apart` },
      ],
    };
  },
};
