/* =========================================================================
   PANIC EXIT BAR (rim exit device). A long push pad rides on two short
   links, like a parallelogram. Pushing the pad toward the door swings the
   links down, so the pad also slides sideways toward the latch end. That
   sideways slide pushes the bottom of a rocker in the head; the top of the
   rocker pulls the latch bolt back out of the strike on the frame. Any push,
   anywhere along the bar, frees the door: nobody has to find a handle in a
   crowd. Let go and a spring returns pad and bolt; when the door closes the
   slanted bolt rides over the strike and snaps into it.
   Door in the XY plane, pusher on +z, hinge at the left (x = -1), door
   swings to -z. 1 unit = 500 mm.
   Cycle 360: 0..120 push, 120..240 open, 240..360 reset.
   ========================================================================= */
import { HUES, D2R, mod, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const HX = -1.0, EDGE = 0.75, LL = 0.12, T0 = 60, T1 = 33;    // hinge, door edge, link length, link angles
const LINKS = [-0.7, 0.3], RZ = 0.035;                          // link pivots, rail face z
const RK = [0.63, -0.02], ARM_LO = 0.07, ARM_HI = 0.1;           // rocker pivot (x, y), arms
const BY = 0.08, BZ = 0.06, THROW = 0.06, OPEN = 18;
const C = { push: HUES.blue, open: HUES.ochre, reset: HUES.red };

const pushOf = (phi) => { const q = mod(phi, 360); return smooth(12, 55, q) * (1 - smooth(245, 268, q)); };
const doorOf = (phi) => { const q = mod(phi, 360); return OPEN * smooth(128, 205, q) * (1 - smooth(272, 340, q)); };
const linkAng = (p) => (T0 + (T1 - T0) * p) * D2R;
const padOff = (p) => { const a = linkAng(p), a0 = T0 * D2R; return [LL * (Math.cos(a) - Math.cos(a0)), LL * (Math.sin(a) - Math.sin(a0))]; };
const DXMAX = padOff(1)[0];
function boltOf(phi) {
  const q = mod(phi, 360), p = pushOf(q), byBar = THROW * (1 - Math.min(1, (padOff(p)[0] / DXMAX) * 1.1));
  const d = doorOf(q);
  // closing: the slanted bolt meets the strike in the last 2.5 deg and is pushed in, then snaps out
  if (q > 300 && q < 338 && d < 2.5) return Math.min(byBar, THROW * Math.max(0, (2.5 - d) / 2.5 < 0.85 ? 1 - (2.5 - d) / 2.5 : 0.15));
  return byBar;
}

export default {
  id: 'panicbar',
  meta: {
    pageTitle: 'How a Panic Exit Bar Works',
    fig: 'Fig. 49',
    caption: 'Panic exit bar · push pad · parallel links · rocker · latch bolt · strike',
    title: 'How a panic bar <em>opens with any push</em>',
    lede: 'Fire exits use a long bar instead of a handle. Push it anywhere, with a hip, a hand or a crowd behind you, and the door is free.',
    titleBlock: { title: 'Panic exit bar', dwg: 'KIT-49-360' },
    alt: 'Interactive 3D panic exit bar with push pad, two parallel links, return spring, rocker lever, latch bolt, door and strike on the frame',
    layout: 'figure',
  },
  cycle: 360,
  start: 263.7,
  phases: [
    { name: 'Push', nick: 'push', list: 'Push', short: 'PUSH', key: 'Pad slides, rocker pulls bolt', color: C.push,
      text: 'Push the bar and it swings down on two short links, so it also slides sideways. That slide tips a rocker in the head, which pulls the latch bolt out of the frame.' },
    { name: 'Open', nick: 'open', list: 'Open', short: 'OPEN', key: 'Door swings free', color: C.open,
      text: 'With the bolt pulled in, the same push simply swings the door open. No handle to find, no knob to turn.' },
    { name: 'Reset', nick: 'reset', list: 'Reset', short: 'RESET', key: 'Spring returns, bolt snaps in', color: C.reset,
      text: 'Let go and a spring pushes the bar back out. As the door closes, the slanted bolt rides over the strike and snaps in. Locked again from outside.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Door', short: 'Door', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'Exits per minute.',
    input: 0.04,
    target: (x) => 3 + 27 * x,
    inputFormat: (x) => `${(3 + 27 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [2, 1, 0.5],
  speed: 2,
  gauge: { max: 30, red: 31, minor: 1, major: 10, label: 'Door', unit: 'deg', value: (s) => s.mech.door ?? 0, readout: (v) => v.toFixed(0) },
  plot: { label: 'Latch bolt vs cycle', x: (phi) => phi / 360, y: (phi) => boltOf(phi) * 500, yUnit: 'mm', xTicks: ['shut', 'cycle', 'shut'], yMin: 0 },
  chart: { label: 'Cycle chart', note: 'Bolt out = locked from outside.', markers: [] },
  layers: [{ key: 'frame', label: 'Frame', on: true }],
  view: PORTRAIT
    ? { target: [0.6, 0.02, 0.03], dir: [0.55, 1.3, 1.7], radius: 0.37, radiusFigure: 0.37, radiusCompact: 0.37, minDist: 0.8, maxDist: 30,
        box: [[0.0, -0.2, -0.1], [0.9, 0.22, 0.2]] }
    : { target: [0.0, 0.0, 0.0], dir: [0.75, 0.9, 1.6], radius: 1.1, radiusFigure: 1.1, radiusCompact: 1.1, minDist: 3, maxDist: 30,
        box: [[-0.95, -0.5, -0.5], [0.95, 0.5, 0.3]] },
  compactCallouts: [1, 2, 3, 4, 5, 6],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon, springGeometry } = kit;
    const root = new THREE.Group(); scene.add(root);

    // ---- frame (jamb + strike) ----
    const frame = new THREE.Group(); root.add(frame);
    const jg = new THREE.BoxGeometry(0.2, 1.2, 0.2).translate(EDGE + 0.115, 0, -0.06);
    frame.add(new THREE.Mesh(jg, toon('#e3e8ef', { transparent: true, opacity: 0.5, depthWrite: false }))); frame.add(ghost(jg));
    const strikeMat = toon('#c3ccd8');
    root.add(part(new THREE.BoxGeometry(0.035, 0.12, 0.1).translate(EDGE + 0.1, BY, BZ - 0.01), strikeMat));
    root.add(part(new THREE.BoxGeometry(0.1, 0.12, 0.02).translate(EDGE + 0.06, BY, BZ - 0.065), strikeMat));

    // ---- door (pivots at the hinge) ----
    const hinge = new THREE.Group(); hinge.position.set(HX, 0, 0); root.add(hinge);
    const door = new THREE.Group(); door.position.set(-HX, 0, 0); hinge.add(door);
    const dg = new THREE.BoxGeometry(EDGE - HX, 1.2, 0.08).translate((EDGE + HX) / 2, 0, -0.04);
    const doorMat = toon('#eef1f5', { transparent: true, opacity: 0.55, depthWrite: false });
    door.add(new THREE.Mesh(dg, doorMat)); door.add(ghost(dg));
    // rail and head
    door.add(part(new THREE.BoxGeometry(1.27, 0.1, RZ).translate(-0.215, 0, RZ / 2), toon('#dfe4ec')));
    const headGeo = new THREE.BoxGeometry(0.22, 0.3, 0.12).translate(0.62, 0.02, 0.06);
    door.add(new THREE.Mesh(headGeo, toon('#dfe4ec', { transparent: true, opacity: 0.3, depthWrite: false }))); door.add(ghost(headGeo));
    // links
    const linkMat = toon('#8d97a8');
    const links = LINKS.map((x) => {
      const g = new THREE.Group(); g.position.set(x, 0, RZ); door.add(g);
      g.add(part(new THREE.BoxGeometry(LL + 0.02, 0.05, 0.016).translate(LL / 2, 0, 0), linkMat));
      g.add(part(new THREE.CylinderGeometry(0.01, 0.01, 0.07, 10), M.dark));
      return g;
    });
    // push pad
    const padMat = toon('#eef1f5', { transparent: true, opacity: 0.85, depthWrite: false });
    const pad = new THREE.Group(); door.add(pad);
    const pz0 = RZ + LL * Math.sin(T0 * D2R);
    const pg = new THREE.BoxGeometry(1.25, 0.11, 0.05).translate(-0.205, 0, pz0 + 0.025);
    pad.add(new THREE.Mesh(pg, padMat)); pad.add(ghost(pg));
    for (const x of LINKS) pad.add(part(new THREE.CylinderGeometry(0.01, 0.01, 0.07, 10).translate(x + LL * Math.cos(T0 * D2R), 0, pz0), M.dark));
    // slide rod from pad end to rocker
    const rodMat = toon('#c3ccd8');
    const slideX0 = RK[0] - 0.012, slideLen = slideX0 - 0.42;
    const rod = part(new THREE.BoxGeometry(slideLen, 0.025, 0.025).translate(0.42 + slideLen / 2, RK[1] - ARM_LO, pz0 - 0.02), rodMat);
    pad.add(rod);
    // return spring between head wall and pad end
    const springMat = toon('#c3ccd8');
    const spring = part(springGeometry(0.022, 6, 0.005), springMat, { outline: false });
    spring.rotation.z = Math.PI / 2; door.add(spring);
    // rocker (pivots about z)
    const rockMat = toon('#8d97a8');
    const rocker = new THREE.Group(); rocker.position.set(RK[0], RK[1], pz0 - 0.02); door.add(rocker);
    rocker.add(part(new THREE.BoxGeometry(0.025, ARM_LO + ARM_HI + 0.02, 0.02).translate(0, (ARM_HI - ARM_LO) / 2, 0), rockMat));
    rocker.add(part(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 10).rotateX(Math.PI / 2), M.dark));
    // latch bolt (slant faces the closing direction, -z side)
    const boltMat = toon('#9aa6ba');
    const bolt = new THREE.Group(); door.add(bolt);
    const bs = new THREE.Shape(); bs.moveTo(0, -0.022); bs.lineTo(0.18, -0.022); bs.lineTo(0.18, 0.0); bs.lineTo(0.155, 0.022); bs.lineTo(0, 0.022); bs.closePath();
    const bgeo = new THREE.ExtrudeGeometry(bs, { depth: 0.05, bevelEnabled: false }).translate(0, 0, -0.025).rotateX(-Math.PI / 2);
    bolt.add(part(bgeo, boltMat));
    bolt.add(part(new THREE.BoxGeometry(0.02, 0.02, 0.02).translate(0.01, 0.045, 0), rodMat));

    const cP = new THREE.Color(C.push), cO = new THREE.Color(C.open), cR = new THREE.Color(C.reset);
    const base = new THREE.Color('#c3ccd8'), w0 = new THREE.Color('#eef1f5'), l0 = new THREE.Color('#8d97a8'), b0 = new THREE.Color('#9aa6ba');
    function pose(theta) {
      const q = mod(theta, 360), ph = q < 120 ? 0 : q < 240 ? 1 : 2, lp = q - ph * 120;
      const glow = smooth(0, 15, lp) * (1 - smooth(105, 120, lp));
      const p = pushOf(q), [dx, dz] = padOff(p), a = linkAng(p), d = doorOf(q), b = boltOf(q);
      hinge.rotation.y = d * D2R;
      links.forEach((g) => { g.rotation.y = -a; });
      pad.position.set(dx, 0, dz);
      const rk = Math.atan2(dx, ARM_LO);
      rocker.rotation.z = rk;
      const sx = 0.43 + dx;
      spring.position.set(RK[0] - 0.09, RK[1] - ARM_LO + 0.04, pz0 - 0.02 + dz);
      spring.scale.y = Math.max(0.02, (RK[0] - 0.09) - (0.5 + dx) + 0.02);
      bolt.position.set(EDGE - 0.18 + b, BY, BZ);
      // keep the rocker's top touching the bolt tail visually
      padMat.color.copy(w0).lerp(cP, ph === 0 ? 0.5 * glow : 0);
      linkMat.color.copy(l0).lerp(cP, ph === 0 ? 0.6 * glow : 0);
      rockMat.color.copy(l0).lerp(cP, ph === 0 ? 0.6 * glow : 0);
      doorMat.color.copy(w0).lerp(cO, ph === 1 ? 0.3 * glow : 0);
      springMat.color.copy(base).lerp(cR, ph === 2 ? 0.7 * glow : 0);
      boltMat.color.copy(b0).lerp(ph === 2 ? cR : cP, ph === 2 ? 0.6 * glow : ph === 0 ? 0.5 * glow : 0);
      strikeMat.color.copy(base).lerp(cR, ph === 2 ? 0.4 * glow : 0);
      state.mech.door = d; state.mech.push = p * 500 * Math.hypot(dx, dz) / Math.max(p, 1e-6) || 0; state.mech.bolt = b * 500;
      state.mech.locked = b > THROW * 0.8 && d < 0.5;
      void sx;
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'frame') frame.visible = on; },
      callouts: [
        { n: 1, name: 'Push bar', at: (v) => pad.localToWorld(v.set(-0.3, 0.055, pz0 + 0.05)) },
        { n: 2, name: 'Links', at: (v) => links[1].localToWorld(v.set(LL * 0.5, 0.025, 0)) },
        { n: 3, name: 'Rocker', at: (v) => rocker.localToWorld(v.set(0, ARM_HI - 0.01, 0.01)) },
        { n: 4, name: 'Latch bolt', at: (v) => bolt.localToWorld(v.set(0.12, 0.0, 0.0)) },
        { n: 5, name: 'Strike', at: (v) => v.set(EDGE + 0.12, BY + 0.06, BZ) },
        { n: 6, name: 'Return spring', at: (v) => spring.localToWorld(v.set(0.022, 0.5, 0)) },
      ],
      readouts: [
        { label: 'Bar pushed', value: ({ s }) => `${(s.mech.push ?? 0).toFixed(0)} mm` },
        { label: 'Bolt out', value: ({ s }) => `${(s.mech.bolt ?? 0).toFixed(0)} mm` },
        { label: 'Door', value: ({ s }) => `${(s.mech.door ?? 0).toFixed(0)} deg` },
        { label: 'Outside', value: ({ s }) => (s.mech.locked ? 'locked' : { text: 'free', cls: 'hot' }) },
      ],
    };
  },
};
