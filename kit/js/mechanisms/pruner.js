/* =========================================================================
   BYPASS PRUNING SHEARS. Two steel parts cross on one pivot bolt. The top
   part is the sharp blade plus one handle, the bottom part is the hook (the
   thick curved jaw that holds the branch) plus the other handle. Squeezing
   the handles swings the blade down onto a 20 mm branch resting in the hook.
   The hand grips about 1.5 units (150 mm) from the pivot, the branch sits
   0.34 units (34 mm) from it, so the blade pushes about 4.4 times harder than
   the hand. The blade slides PAST the hook (bypass), like scissors, so the cut
   is clean instead of crushed. A coil spring opens the handles again.
   Side view in XY, 1 unit = 100 mm, pivot at the origin, the whole tool is
   turned 84 degrees so the jaws point up (portrait).
   Cycle 360: 0..120 squeeze (blade bites in), 120..240 through (finishes the
   cut and passes the hook), 240..360 spring (opens, cut piece falls).
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const BX = 0.34, BR = 0.1;                    // branch centre x (on the hook) and radius: 20 mm branch
const GRIP = 1.5, LEVER = GRIP / BX;          // 4.4
const OPEN = 38, MID = 14, SHUT = -6;         // jaw angles, degrees
const HAND = 150, BLADE = Math.round(HAND * LEVER / 10) * 10;
const TILT = 84 * D2R;
const C = { sq: HUES.red, thr: HUES.ochre, spr: HUES.blue };

// blade angle from the cycle angle only
function jawOf(phi) {
  const p = mod(phi, 360);
  if (p < 120) return OPEN + (MID - OPEN) * smooth(4, 116, p);
  if (p < 240) return MID + (SHUT - MID) * smooth(124, 232, p);
  return SHUT + (OPEN - SHUT) * smooth(246, 330, p);
}
// how far the blade edge (a line through the pivot) has gone through the branch, 0..1
function cutOf(a) {
  const d = BR * Math.cos(a * D2R) - BX * Math.sin(a * D2R);   // signed distance, centre above the edge line
  return clamp01((d + BR) / (2 * BR));
}
const cutAt = (phi) => { const p = mod(phi, 360); return p >= 240 ? 1 : cutOf(jawOf(p)); };

export default {
  id: 'pruner',
  meta: {
    pageTitle: 'How Bypass Pruning Shears Work',
    fig: 'Fig. 58',
    caption: 'Bypass pruning shears · blade · hook · pivot bolt · lever handles · return spring',
    title: 'How pruners cut a branch <em>like butter</em>',
    lede: 'The branch sits close to the pivot and your hand sits far from it, so the blade pushes over four times harder than you squeeze. And it slides past the hook like scissors.',
    titleBlock: { title: 'Bypass pruner', dwg: 'KIT-58-360' },
    alt: 'Interactive 3D bypass pruning shears with blade, hook, pivot bolt, two handles, return spring and a branch being cut',
    layout: 'figure',
  },
  cycle: 360,
  start: 267.08,
  phases: [
    { name: 'Squeeze', nick: 'bite', list: 'Squeeze', short: 'SQUEEZE', key: 'The blade bites into the branch', color: C.sq,
      text: 'Squeeze the handles and the blade swings down. The hook holds the branch still while the sharp edge bites into the wood.' },
    { name: 'Through', nick: 'slice', list: 'Through', short: 'THROUGH', key: 'The blade slides past the hook', color: C.thr,
      text: 'The blade does not hit the hook. It slides past it, like one half of a pair of scissors, so the cut is clean instead of crushed.' },
    { name: 'Spring', nick: 'open', list: 'Spring', short: 'SPRING', key: 'The spring opens the jaws', color: C.spr,
      text: 'Let go and a coil spring pushes the handles apart. The jaws open, the cut piece drops, and the pruner is ready for the next branch.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Pruner', short: 'Pruner', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'Cuts per minute.',
    input: 0.05,
    target: (x) => 3 + 27 * x,
    inputFormat: (x) => `${(3 + 27 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [2, 1, 0.5],
  speed: 2,
  gauge: { max: 800, red: 801, minor: 20, major: 100, label: 'Blade', unit: 'N', value: (s) => s.mech.blade ?? 0, readout: (v) => v.toFixed(0) },
  plot: { label: 'Cut vs cycle', x: (phi) => phi / 360, y: (phi) => cutAt(phi) * 100, yUnit: '%', xTicks: ['open', 'cycle', 'open'], yMin: 0 },
  chart: { label: 'Cycle chart', note: 'Branch near the pivot, hand far from it: over four times the force.', markers: [] },
  layers: [{ key: 'body', label: 'Body', on: true }],
  view: PORTRAIT
    ? { target: [0.05, -0.55, 0], dir: [0.7, 0.45, 3.0], radius: 1.12, radiusFigure: 1.12, radiusCompact: 1.12, minDist: 3, maxDist: 30,
        box: [[-0.75, -2.0, -0.5], [0.75, 0.85, 0.5]] }
    : { target: [0.05, -0.55, 0], dir: [0.7, 0.45, 3.0], radius: 1.45, radiusFigure: 1.45, radiusCompact: 1.55, minDist: 3, maxDist: 30,
        box: [[-0.75, -2.0, -0.5], [0.75, 0.85, 0.5]] },
  compactCallouts: [1, 2, 3, 4, 5, 6, 7],

  build(kit, { state }) {
    const { THREE, part, M, scene, toon, springGeometry, stream } = kit;
    const root = new THREE.Group(); scene.add(root);
    root.rotation.z = TILT;
    const body = new THREE.Group(); root.add(body);
    const steel = toon('#dfe4ec');
    const ext = (shape, depth, z) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, z);

    // ---- the hook and its handle (fixed) ----
    const hook = new THREE.Shape();
    hook.moveTo(-0.12, -0.11); hook.lineTo(0.56, -0.11);
    hook.quadraticCurveTo(0.76, -0.08, 0.72, 0.17); hook.lineTo(0.63, 0.17);
    hook.quadraticCurveTo(0.6, 0.01, 0.47, 0.0); hook.lineTo(0.1, 0.0);
    hook.quadraticCurveTo(-0.04, 0.0, -0.12, 0.04); hook.lineTo(-0.12, -0.11);
    const hookMat = toon('#dfe4ec');
    root.add(part(ext(hook, 0.05, -0.065), hookMat));
    const lowMat = toon('#e3e8ef');
    root.add(part(new THREE.BoxGeometry(0.9, 0.11, 0.06).translate(-0.53, -0.055, -0.04), lowMat));
    root.add(part(new THREE.BoxGeometry(1.0, 0.15, 0.1).translate(-1.43, -0.06, -0.04), M.rubber));

    // ---- the blade and its handle (swing on the pivot) ----
    const upper = new THREE.Group(); root.add(upper);
    const blade = new THREE.Shape();
    blade.moveTo(-0.12, -0.06); blade.lineTo(0.0, 0.0); blade.lineTo(0.74, 0.0);
    blade.quadraticCurveTo(0.64, 0.18, 0.26, 0.17); blade.lineTo(-0.12, 0.1); blade.lineTo(-0.12, -0.06);
    const bladeMat = toon('#c3ccd8');
    upper.add(part(ext(blade, 0.03, 0.02), bladeMat));
    const edge = part(new THREE.BoxGeometry(0.72, 0.012, 0.032).translate(0.37, 0.006, 0.035), toon('#eef1f5'), { edges: 0, outline: false }); upper.add(edge);
    const upMat = toon('#e3e8ef');
    upper.add(part(new THREE.BoxGeometry(0.9, 0.11, 0.06).translate(-0.53, -0.04, 0.045), upMat));
    upper.add(part(new THREE.BoxGeometry(1.0, 0.15, 0.1).translate(-1.43, -0.05, 0.045), M.rubber));

    // ---- pivot bolt and nut ----
    root.add(part(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 24).rotateX(Math.PI / 2), M.dark));
    root.add(part(new THREE.CylinderGeometry(0.085, 0.085, 0.035, 6).rotateX(Math.PI / 2).translate(0, 0, 0.11), steel));
    const mark = part(new THREE.BoxGeometry(0.1, 0.018, 0.01).translate(0.03, 0, 0.13), toon('#e5482f'), { edges: 0, outline: false }); upper.add(mark);

    // ---- return spring between the handles ----
    const springMat = toon('#a4afbe');
    const spring = new THREE.Mesh(springGeometry(0.05, 9, 0.01), springMat); root.add(spring);
    const SP = -0.78;

    // ---- the branch: the back half stays on the bush, the front half drops after the cut ----
    const woodMat = toon('#e7d2b4');
    const back = part(new THREE.CylinderGeometry(BR, BR, 0.55, 28).rotateX(Math.PI / 2).translate(BX, BR, -0.275 + 0.035), woodMat); body.add(back);
    const frontMat = toon('#e7d2b4', { transparent: true, opacity: 0.55, depthWrite: false });
    const front = new THREE.Group(); root.add(front);
    front.add(part(new THREE.CylinderGeometry(BR, BR, 0.5, 28).rotateX(Math.PI / 2).translate(0, 0, 0.25), frontMat, { edges: 0 }));
    const chips = stream([new THREE.Vector3(BX + 0.02, 0.14, 0.06), new THREE.Vector3(BX + 0.15, 0.2, 0.15), new THREE.Vector3(BX + 0.3, 0.12, 0.25)], C.thr, { count: 12, size: 5, parent: root });

    const bBase = new THREE.Color('#c3ccd8'), hBase = new THREE.Color('#e3e8ef'), kBase = new THREE.Color('#dfe4ec'), sBase = new THREE.Color('#a4afbe');
    const cS = new THREE.Color(C.sq), cT = new THREE.Color(C.thr), cB = new THREE.Color(C.spr);
    const A = new THREE.Vector3(), B = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    let last = state.theta;
    function pose(theta, dt, s) {
      const phi = mod(theta, 360), a = jawOf(phi);
      const ph = phi < 120 ? 0 : phi < 240 ? 1 : 2, lp = phi - ph * 120, glow = smooth(0, 12, lp) * (1 - smooth(108, 120, lp));
      upper.rotation.z = a * D2R;
      const cut = cutAt(phi);
      // spring from the lower handle to the upper handle
      A.set(SP, 0.0, 0.0); B.set(SP * Math.cos(a * D2R) + 0.0 * Math.sin(a * D2R), SP * Math.sin(a * D2R) + 0.01, 0.0);
      const dir = B.clone().sub(A), len = Math.max(0.02, dir.length());
      spring.position.copy(A); spring.quaternion.setFromUnitVectors(up, dir.normalize()); spring.scale.set(1, len, 1);
      // the front half drops and fades after the cut, then a new branch fades in
      const fall = ph === 2 ? smooth(250, 315, phi) : 0;
      front.position.set(BX - 0.25 * fall, BR - 1.3 * fall * fall, 0.035 + 0.15 * fall);
      front.rotation.set(0.9 * fall, 0, 0.6 * fall);
      frontMat.opacity = 0.55 * (ph === 2 ? Math.max(1 - smooth(300, 328, phi), smooth(336, 356, phi)) : 1);
      if (ph === 2 && phi > 330) { front.position.set(BX, BR, 0.035); front.rotation.set(0, 0, 0); }
      const d = theta - last; last = theta;
      const biting = cut > 0.02 && cut < 0.99 && ph < 2;
      if (Math.abs(d) < 180) chips.advance(Math.max(0, d) / 40 * (biting ? 1 : 0));
      chips.mat.opacity = biting ? 0.9 : 0;
      bladeMat.color.copy(bBase).lerp(ph === 0 ? cS : cT, ph < 2 ? 0.5 * glow : 0);
      upMat.color.copy(hBase).lerp(cS, ph === 0 ? 0.35 * glow : 0);
      lowMat.color.copy(hBase).lerp(cS, ph === 0 ? 0.35 * glow : 0);
      hookMat.color.copy(kBase).lerp(cT, ph === 1 ? 0.45 * glow : 0);
      springMat.color.copy(sBase).lerp(cB, ph === 2 ? 0.6 * glow : 0);
      s.mech.a = a; s.mech.cut = cut;
      s.mech.blade = biting ? BLADE : 0; s.mech.hand = biting ? HAND : 0;
    }
    return {
      root,
      pose,
      setLayer(key, on) { body.visible = on; },
      callouts: [
        { n: 1, name: 'Blade', at: (v) => upper.localToWorld(v.set(0.55, 0.08, 0.05)) },
        { n: 2, name: 'Hook', at: (v) => root.localToWorld(v.set(0.68, 0.05, -0.02)) },
        { n: 3, name: 'Branch', at: (v) => root.localToWorld(v.set(BX, BR * 2, -0.35)) },
        { n: 4, name: 'Pivot bolt', at: (v) => root.localToWorld(v.set(0.0, 0.0, 0.13)) },
        { n: 5, name: 'Spring', at: (v) => spring.localToWorld(v.set(0.04, 0.5, 0.02)) },
        { n: 6, name: 'Blade handle', at: (v) => upper.localToWorld(v.set(-1.6, -0.05, 0.1)) },
        { n: 7, name: 'Hook handle', at: (v) => root.localToWorld(v.set(-1.6, -0.06, -0.09)) },
      ],
      readouts: [
        { label: 'Hand squeeze', value: ({ s }) => ((s.mech.hand ?? 0) > 0 ? { text: `${HAND} N`, cls: 'hot' } : '0 N') },
        { label: 'Blade push', value: ({ s }) => ((s.mech.blade ?? 0) > 0 ? { text: `${BLADE} N`, cls: 'hot' } : '0 N') },
        { label: 'Jaw angle', value: ({ s }) => `${Math.round(s.mech.a ?? 0)}°` },
        { label: 'Cut', value: ({ s }) => `${Math.round((s.mech.cut ?? 0) * 100)} %` },
      ],
    };
  },
};
