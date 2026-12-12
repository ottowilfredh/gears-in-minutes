/* =========================================================================
   STAPLER (desk stapler, 26/6 staples: 12.7 mm crown, 6 mm legs).
   The head (cover + magazine) swings on a hinge at the back. Pushing it down
   presses the magazine onto the paper; a thin driver blade at the front then
   pushes the front staple down. Its legs pierce the paper, hit two curved
   grooves in the anvil and fold inward (clinch). A spring lifts the head and
   a second spring pushes the strip of staples forward by one staple.
   Side view in XY, hinge at (-1.5, 0.45); 1 unit = about 50 mm.
   Cycle 360: 0..120 press, 120..240 clinch, 240..360 return and feed.
   ========================================================================= */
import { HUES, D2R, mod, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const MM = 50;
const HX = -1.5, HY = 0.45;                      // hinge
const FRONT = 1.8;                               // driver position along the head (local x)
const MB = -0.29;                                // magazine floor (local y) = paper top when closed
const PT = 0.16, PB = 0.1;                       // paper top / bottom (= anvil top)
const LEG = 0.12, LB = 0.05, CW = 0.254, W = 0.016;
const PITCH = 0.025, N = 16;                     // staples in the strip
const OPEN = 10;
const C = { press: HUES.blue, clinch: HUES.red, ret: HUES.ochre };

const angOf = (phi) => { const q = mod(phi, 360); if (q < 120) return OPEN * (1 - smooth(5, 55, q)); if (q < 240) return 0; return OPEN * smooth(265, 325, q); };
const drvOf = (phi) => {
  const q = mod(phi, 360);
  if (q < 120) return 0.06 * smooth(60, 115, q);
  if (q < 240) return 0.06 + 0.05 * smooth(125, 200, q);
  return 0.11 * (1 - smooth(245, 275, q));
};
const bendOf = (phi) => { const q = mod(phi, 360); if (q < 120) return 0; if (q < 240) return Math.max(0, (drvOf(q) - 0.06) / 0.05); return 1; };
const feedOf = (phi) => { const q = mod(phi, 360); return q < 240 ? 0 : smooth(300, 345, q); };

function stapleGroup(THREE, part, mat) {
  // crown along z at local y = 0; legs hang down. Each leg: upper straight part + lower part that bends inward
  const g = new THREE.Group();
  g.add(part(new THREE.BoxGeometry(W, W, CW + W), mat, { outline: false }));
  const legs = [];
  for (const s of [-1, 1]) {
    const up = part(new THREE.BoxGeometry(W, LEG - LB, W).translate(0, -(LEG - LB) / 2, 0), mat, { outline: false });
    up.position.z = s * CW / 2; g.add(up);
    const joint = new THREE.Group(); joint.position.set(0, -(LEG - LB), s * CW / 2); g.add(joint);
    joint.add(part(new THREE.BoxGeometry(W, LB, W).translate(0, -LB / 2, 0), mat, { outline: false }));
    legs.push({ joint, s });
  }
  g.userData.bend = (b) => { for (const { joint, s } of legs) joint.rotation.x = s * b * Math.PI / 2; };
  return g;
}

export default {
  id: 'stapler',
  meta: {
    pageTitle: 'How a Stapler Works',
    fig: 'Fig. 43',
    caption: 'Desk stapler · driver blade · anvil grooves · feed spring',
    title: 'How a stapler <em>folds the legs flat</em>',
    lede: 'A stapler is a hinge, a thin blade and a dented plate. The blade pushes a staple through the paper, and two curved grooves under it bend the legs flat.',
    titleBlock: { title: 'Stapler', dwg: 'KIT-43-360' },
    alt: 'Interactive 3D desk stapler with hinged head, magazine, staple strip, driver blade, anvil grooves, springs and paper',
    layout: 'figure',
  },
  cycle: 360,
  start: 263.5,
  phases: [
    { name: 'Press', nick: 'press', list: 'Press', short: 'PRESS', key: 'Blade drives the staple', color: C.press,
      text: 'Pushing down swings the head on its hinge until the magazine sits on the paper. Then a thin blade drives the front staple down, and its legs punch through the paper.' },
    { name: 'Clinch', nick: 'clinch', list: 'Clinch', short: 'CLINCH', key: 'Anvil grooves fold the legs', color: C.clinch,
      text: 'Under the paper the legs hit two curved grooves in the anvil. The grooves turn them inward, and they fold flat against the back of the paper.' },
    { name: 'Return', nick: 'ret', list: 'Return', short: 'RETURN', key: 'Springs lift and feed', color: C.ret,
      text: 'Let go and a spring lifts the head. A second spring pushes the whole strip forward by one staple, so the next one waits under the blade.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Stapler', short: 'Stapler', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'Staples per minute.',
    input: 0.06,
    target: (x) => 3 + 27 * x,
    inputFormat: (x) => `${(3 + 27 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [2, 1, 0.5],
  speed: 2,
  gauge: { max: 90, red: 91, minor: 5, major: 30, label: 'Leg bend', unit: 'deg', value: (s) => s.mech.bend ?? 0, readout: (v) => v.toFixed(0) },
  plot: { label: 'Blade travel vs cycle', x: (phi) => phi / 360, y: (phi) => drvOf(phi) * MM, yUnit: 'mm', xTicks: ['up', 'cycle', 'up'], yMin: 0 },
  chart: { label: 'Cycle chart', note: 'The legs only bend once they reach the anvil.', markers: [] },
  layers: [{ key: 'cover', label: 'Cover', on: true }],
  view: PORTRAIT
    ? { target: [-0.2, 0.35, 0], dir: [2.7, 1.5, 1.7], radius: 0.78, radiusFigure: 0.78, radiusCompact: 0.78, minDist: 3, maxDist: 30,
        box: [[-1.75, -0.05, -0.5], [1.0, 1.0, 0.5]] }
    : { target: [-0.35, 0.3, 0], dir: [1.6, 1.25, 2.6], radius: 1.3, radiusFigure: 1.3, radiusCompact: 1.3, minDist: 3, maxDist: 30,
        box: [[-1.75, -0.05, -0.5], [1.0, 1.0, 0.5]] },
  compactCallouts: [1, 2, 3, 4, 5, 6],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon, springGeometry } = kit;
    const root = new THREE.Group(); scene.add(root);

    // ---- base, anvil with two grooves, paper ----
    const baseMat = toon('#e3e8ef');
    root.add(part(new THREE.BoxGeometry(2.25, 0.1, 0.42).translate(-0.48, 0.05, 0), baseMat));
    const anvilMat = toon('#c3ccd8');
    root.add(part(new THREE.BoxGeometry(0.16, 0.012, 0.34).translate(0.3, PB - 0.006 + 0.001, 0), anvilMat, { outline: false }));
    const grooveMat = new THREE.MeshBasicMaterial({ color: '#4a5263' });
    for (const s of [-1, 1]) root.add(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.002, 0.08).translate(0.3, PB + 0.002, s * 0.085), grooveMat));
    const paperMat = toon('#ffffff', { transparent: true, opacity: 0.45, depthWrite: false });
    const paper = part(new THREE.BoxGeometry(1.2, PT - PB, 0.9).translate(0.3, (PT + PB) / 2, 0), paperMat, { outline: false });
    root.add(paper);
    for (let k = 1; k < 4; k++) root.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1.2, 0.9).rotateX(-Math.PI / 2).translate(0.3, PB + k * (PT - PB) / 4, 0)), new THREE.LineBasicMaterial({ color: '#b9c2cf' })));

    // ---- hinge post and return spring ----
    root.add(part(new THREE.BoxGeometry(0.16, 0.4, 0.3).translate(HX, 0.3, 0), baseMat));
    root.add(part(new THREE.CylinderGeometry(0.035, 0.035, 0.36, 16).rotateX(Math.PI / 2).translate(HX, HY, 0), M.dark));
    const retMat = toon('#c3ccd8');
    const retSpring = part(springGeometry(0.05, 5, 0.008), retMat, { outline: false });
    retSpring.position.set(-1.15, 0.1, 0); root.add(retSpring);

    // ---- head: magazine, cover, driver blade, strip, follower, feed spring ----
    const head = new THREE.Group(); head.position.set(HX, HY, 0); root.add(head);
    const magMat = toon('#dfe4ec', { transparent: true, opacity: 0.55 });
    const mag = new THREE.Group(); head.add(mag);
    mag.add(part(new THREE.BoxGeometry(1.75, 0.012, 0.32).translate(0.95, MB + 0.006, 0), magMat, { outline: false }));           // floor
    for (const s of [-1, 1]) mag.add(part(new THREE.BoxGeometry(1.75, 0.17, 0.012).translate(0.95, MB + 0.085, s * 0.16), magMat, { outline: false }));
    mag.add(ghost(new THREE.BoxGeometry(1.75, 0.17, 0.32).translate(0.95, MB + 0.085, 0)));
    const cover = new THREE.Group(); head.add(cover);
    const coverMat = toon('#eef1f5', { transparent: true, opacity: 0.35, depthWrite: false });
    cover.add(new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.14, 0.36).translate(1.0, -0.04, 0), coverMat));
    cover.add(ghost(new THREE.BoxGeometry(2.05, 0.14, 0.36).translate(1.0, -0.04, 0)));
    head.add(part(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 20).rotateX(Math.PI / 2), toon('#eef1f5')));
    const bladeMat = toon('#c3ccd8');
    const blade = part(new THREE.BoxGeometry(0.014, 0.18, 0.27).translate(0, 0.09, 0), bladeMat);
    head.add(blade);
    const stapleMat = toon('#6f7d92');
    const front = stapleGroup(THREE, part, stapleMat); head.add(front);
    const strip = new THREE.Group(); head.add(strip);
    const stripMat = toon('#b4bfcd');
    const sl = (N - 1) * PITCH;
    strip.add(part(new THREE.BoxGeometry(sl, W, CW + W).translate(-sl / 2, 0, 0), stripMat));
    for (const s of [-1, 1]) strip.add(part(new THREE.BoxGeometry(sl, LEG, W).translate(-sl / 2, -LEG / 2, s * CW / 2), stripMat));
    const follower = part(new THREE.BoxGeometry(0.08, 0.1, 0.22).translate(-0.04, -0.06, 0), toon('#dfe4ec'));
    strip.add(follower); follower.position.x = -sl;
    const feedMat = toon('#c3ccd8');
    const feedSpring = part(springGeometry(0.035, 9, 0.006), feedMat, { outline: false });
    feedSpring.rotation.z = -Math.PI / 2; head.add(feedSpring);

    // ---- the staple left in the paper after clinching ----
    const done = stapleGroup(THREE, part, toon('#6f7d92')); done.position.set(HX + FRONT, HY + MB + LEG - 0.11, 0); done.userData.bend(1); root.add(done);
    const doneMats = []; done.traverse((o) => { if (o.material && o.material.isMeshToonMaterial) { o.material.transparent = true; doneMats.push(o.material); } });

    const cHead = new THREE.Color('#e3e8ef'), cBlade = new THREE.Color('#c3ccd8'), cStaple = new THREE.Color('#6f7d92'), cAnv = new THREE.Color('#c3ccd8'), cSp = new THREE.Color('#c3ccd8');
    const cP = new THREE.Color(C.press), cC = new THREE.Color(C.clinch), cR = new THREE.Color(C.ret);
    const tmp = new THREE.Vector3();
    function pose(theta) {
      const phi = mod(theta, 360), a = angOf(phi), d = drvOf(phi), b = bendOf(phi), f = feedOf(phi);
      const ph = phi < 120 ? 0 : phi < 240 ? 1 : 2, lp = phi - ph * 120, glow = smooth(0, 15, lp) * (1 - smooth(105, 120, lp));
      head.rotation.z = a * D2R;
      const crownY = MB + LEG - d;                       // local y of the crown
      blade.position.set(FRONT, crownY + W / 2, 0);
      front.visible = ph < 2;
      front.position.set(FRONT, crownY, 0); front.userData.bend(b);
      done.visible = ph === 2;
      for (const m of doneMats) m.opacity = phi < 335 ? 1 : 1 - smooth(335, 355, phi);
      const sx = FRONT - PITCH + PITCH * f;
      strip.position.set(sx, MB + LEG, 0);
      const fx = sx - sl;                                // follower front face (local x)
      feedSpring.position.set(0.12, MB + 0.07, 0); feedSpring.scale.y = Math.max(0.05, fx - 0.08 - 0.12);
      head.localToWorld(tmp.set(0.35, MB, 0));
      retSpring.scale.y = Math.max(0.05, tmp.y - 0.1);
      bladeMat.color.copy(cBlade).lerp(cP, ph === 0 ? 0.6 * glow : 0);
      stapleMat.color.copy(cStaple).lerp(ph === 0 ? cP : cC, ph < 2 ? 0.6 * glow : 0);
      anvilMat.color.copy(cAnv).lerp(cC, ph === 1 ? 0.7 * glow : 0);
      retMat.color.copy(cSp).lerp(cR, ph === 2 ? 0.7 * glow : 0);
      feedMat.color.copy(cSp).lerp(cR, ph === 2 ? 0.7 * glow : 0);
      baseMat.color.copy(cHead);
      state.mech.a = a; state.mech.d = d * MM; state.mech.bend = b * 90; state.mech.left = N - (ph === 2 ? 1 : 0);
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'cover') cover.visible = on; },
      callouts: [
        { n: 1, name: 'Hinge', at: (v) => v.set(HX, HY + 0.04, 0.18) },
        { n: 2, name: 'Driver blade', at: (v) => head.localToWorld(v.set(FRONT, MB + LEG + 0.12 - drvOf(state.theta), 0.135)) },
        { n: 3, name: 'Staple', at: (v) => (mod(state.theta, 360) < 240 ? head.localToWorld(v.set(FRONT, MB + LEG - drvOf(state.theta), 0.13)) : v.set(HX + FRONT, PT + 0.01, 0.13)) },
        { n: 4, name: 'Anvil grooves', at: (v) => v.set(0.3, PB, 0.17) },
        { n: 5, name: 'Staple strip', at: (v) => head.localToWorld(v.set(1.2, MB + LEG, 0.13)) },
        { n: 6, name: 'Feed spring', at: (v) => head.localToWorld(v.set(0.5, MB + 0.07, 0.04)) },
        { n: 7, name: 'Return spring', at: (v) => v.set(-1.1, 0.2, 0.05) },
      ],
      readouts: [
        { label: 'Head', value: ({ s }) => `${(s.mech.a ?? 0).toFixed(1)} deg` },
        { label: 'Blade', value: ({ s }) => `${(s.mech.d ?? 0).toFixed(1)} mm` },
        { label: 'Legs', value: ({ s }) => ((s.mech.bend ?? 0) > 1 ? { text: `${Math.round(s.mech.bend)} deg bent`, cls: 'hot' } : 'straight') },
        { label: 'Staple', value: () => '12.7 x 6 mm' },
      ],
    };
  },
};
