/* =========================================================================
   TRUMPET PISTON VALVE (the 2nd valve). A brass piston slides in a casing.
   It carries two sets of passages: with the piston up, a straight passage
   lines up with the main tube and the air goes straight through. Press the
   finger button and the piston slides down about 18 mm: now two bent
   passages line up instead and send the air out round the valve slide, an
   extra loop of tube about 9 cm long, and back. Longer tube, lower note:
   the 2nd valve lowers the pitch by a half step. A spring under the piston
   pushes it back up when you let go.
   1 unit = 10 mm. Casing along Y, main tube along X, slide loop behind (-Z).
   Cycle 360: 0..120 up, 120..240 press, 240..360 release.
   ========================================================================= */
import { HUES, mod, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const C = { up: HUES.blue, press: HUES.ochre, release: HUES.red };
const TR = 1.8;                     // piston travel
const RC = 0.85, RP = 0.75, RT = 0.32;
const CB = -4.2, CT = 3.4;           // casing bottom/top
const PB = -1.6, PT = 3.0;           // piston bottom/top (local)
const pressOf = (q) => (q < 120 ? 0 : q < 240 ? smooth(124, 150, q) : 1 - smooth(244, 268, q));

export default {
  id: 'trumpetvalve',
  meta: {
    pageTitle: 'How a Trumpet Valve Works',
    fig: 'Fig. 52',
    caption: 'Trumpet piston valve · piston with two sets of passages · casing · return spring · valve slide loop',
    title: 'How a trumpet valve <em>changes the note</em>',
    lede: 'Press a valve and the air takes a detour through an extra loop of tube. Longer tube, lower note.',
    titleBlock: { title: 'Trumpet valve', dwg: 'KIT-52-360' },
    alt: 'Interactive 3D trumpet piston valve with casing, ported piston, return spring and valve slide loop',
    layout: 'figure',
  },
  cycle: 360,
  start: 262.0,
  phases: [
    { name: 'Up', nick: 'up', list: 'Up', short: 'UP', key: 'Air goes straight through', color: C.up,
      text: 'With the valve up, holes in the piston line up straight, and the air takes the short way through the horn.' },
    { name: 'Press', nick: 'press', list: 'Press', short: 'PRESS', key: 'Air goes round the slide', color: C.press,
      text: 'Press the valve and the piston slides down. Now its holes send the air around an extra loop of tube, so the note drops.' },
    { name: 'Release', nick: 'release', list: 'Release', short: 'RELEASE', key: 'Spring pushes the piston up', color: C.release,
      text: 'Let go and a spring pushes the piston back up, and the air goes straight through again.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Valve', short: 'Valve', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'Presses per minute.',
    input: 0.05,
    target: (x) => 3 + 27 * x,
    inputFormat: (x) => `${(3 + 27 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [2, 1, 0.5],
  speed: 2,
  gauge: { max: 18, red: 19, minor: 2, major: 6, label: 'Piston', unit: 'mm', value: (s) => s.mech.travel ?? 0, readout: (v) => v.toFixed(0) },
  plot: { label: 'Piston travel vs cycle', x: (phi) => phi / 360, y: (phi) => pressOf(mod(phi, 360)) * 18, yUnit: 'mm', xTicks: ['up', 'press', 'release'], yMin: 0 },
  chart: { label: 'Cycle chart', note: 'Down sends the air the long way round.', markers: [] },
  layers: [{ key: 'case', label: 'Casing', on: true }],
  view: PORTRAIT
    ? { target: [0.2, 0.7, -1.3], dir: [1.0, 0.9, 1.25], radius: 4.9, radiusFigure: 4.9, radiusCompact: 4.9, minDist: 1, maxDist: 80,
        box: [[-4.5, -4.3, -4.3], [5, 5.5, 1.2]] }
    : { target: [0.3, 0.4, -1.3], dir: [0.8, 0.8, 1.5], radius: 7, radiusFigure: 7, radiusCompact: 7, minDist: 2, maxDist: 80,
        box: [[-4.5, -4.3, -4.3], [5, 5.5, 1.2]] },
  compactCallouts: [1, 2, 3, 4, 5, 6, 7],

  build(kit, { state }) {
    const { THREE, part, ghost, toon, scene, springGeometry, stream } = kit;
    const root = new THREE.Group(); scene.add(root);
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const curve = (pts) => new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const glass = (hex, op = 0.3) => toon(hex, { transparent: true, opacity: op, depthWrite: false });

    // ---- tubes (translucent brass) ----
    const tubeMat = glass('#d9b46a', 0.38), slideMat = glass('#d9b46a', 0.38);
    const tube = (pts, mat, seg = 40) => { const g = new THREE.TubeGeometry(curve(pts), seg, RT, 14, false); root.add(new THREE.Mesh(g, mat)); root.add(ghost(g)); };
    tube([V(-3.6, 0, 0), V(-2, 0, 0), V(-RC, 0, 0)], tubeMat, 8);
    tube([V(RC, 0, 0), V(2, 0, 0), V(3.4, 0, 0)], tubeMat, 8);
    const flare = new THREE.CylinderGeometry(RT, 1.4, 1.6, 28, 1, true).rotateZ(-Math.PI / 2).translate(4.2, 0, 0);
    root.add(new THREE.Mesh(flare, tubeMat)); root.add(ghost(flare));
    const mp = new THREE.CylinderGeometry(0.62, RT, 0.9, 24, 1, true).rotateZ(-Math.PI / 2).translate(-4.05, 0, 0);
    root.add(part(mp, toon('#c3ccd8')));
    const R0 = 0.95, ZL = -3.3;
    const slidePts = [V(-0.55, 0, -0.62), V(-0.85, 0, -1.6), V(-R0, 0, ZL)];
    for (let k = 1; k < 12; k++) { const a = Math.PI * k / 12; slidePts.push(V(-R0 * Math.cos(a), 0, ZL - R0 * Math.sin(a))); }
    slidePts.push(V(R0, 0, ZL), V(0.85, 0, -1.6), V(0.55, 0, -0.62));
    tube(slidePts, slideMat, 80);
    root.add(part(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 12).rotateX(Math.PI / 2).translate(0, -0.1, ZL - R0 - 0.2), toon('#c3ccd8')));

    // ---- casing (translucent) ----
    const casing = new THREE.Group(); root.add(casing);
    const cg = new THREE.CylinderGeometry(RC, RC, CT - CB, 40, 1, true).translate(0, (CT + CB) / 2, 0);
    casing.add(new THREE.Mesh(cg, glass('#c3ccd8', 0.22))); casing.add(ghost(cg));
    casing.add(part(new THREE.CylinderGeometry(RC + 0.1, RC + 0.1, 0.3, 40).translate(0, CB - 0.15, 0), toon('#d9b46a')));
    casing.add(part(new THREE.CylinderGeometry(RC + 0.1, RC + 0.1, 0.3, 40).translate(0, CT + 0.15, 0), toon('#d9b46a')));

    // ---- piston with passages ----
    const piston = new THREE.Group(); root.add(piston);
    const pistonMat = glass('#e3c58d', 0.42);
    const pg = new THREE.CylinderGeometry(RP, RP, PT - PB, 36).translate(0, (PT + PB) / 2, 0);
    piston.add(new THREE.Mesh(pg, pistonMat)); piston.add(ghost(pg));
    const straightMat = toon('#59627a'), bentMat = toon('#59627a');
    const pass = (pts, mat) => piston.add(part(new THREE.TubeGeometry(curve(pts), 20, RT * 0.85, 12, false), mat, { outline: false }));
    pass([V(-RP, 0, 0), V(0, 0, 0), V(RP, 0, 0)], straightMat);
    pass([V(-RP, TR, 0), V(-0.45, TR, -0.12), V(-0.5, TR, -0.55)], bentMat);
    pass([V(RP, TR, 0), V(0.45, TR, -0.12), V(0.5, TR, -0.55)], bentMat);
    piston.add(part(new THREE.CylinderGeometry(0.16, 0.16, 2.5, 12).translate(0, PT + 1.25, 0), toon('#c3ccd8')));
    const btnMat = toon('#eef1f5');
    piston.add(part(new THREE.CylinderGeometry(0.8, 0.8, 0.28, 32).translate(0, PT + 2.6, 0), btnMat));

    // ---- spring ----
    const springMat = toon('#a4afbe');
    const spring = part(springGeometry(0.55, 7, 0.06), springMat, { outline: false });
    spring.position.y = CB; root.add(spring);

    // ---- air ----
    const sA = stream([V(-3.6, 0, 0), V(-1.5, 0, 0), V(0, 0, 0), V(1.5, 0, 0), V(4.6, 0, 0)], C.up, { count: 26, size: 8, parent: root });
    const sB = stream([V(-3.6, 0, 0), V(-RC, 0, 0), V(-0.5, 0, -0.55), ...slidePts.slice(1, -1), V(0.5, 0, -0.55), V(RC, 0, 0), V(4.6, 0, 0)], C.press, { count: 60, size: 8, parent: root });

    const cU = new THREE.Color(C.up), cP = new THREE.Color(C.press), cR = new THREE.Color(C.release);
    const brass = new THREE.Color('#d9b46a'), pB = new THREE.Color('#e3c58d'), dark = new THREE.Color('#59627a'), sp0 = new THREE.Color('#a4afbe'), b0 = new THREE.Color('#eef1f5');
    let last = null;
    function pose(theta) {
      const q = mod(theta, 360), ph = q < 120 ? 0 : q < 240 ? 1 : 2, lp = q - ph * 120;
      const glow = smooth(0, 15, lp) * (1 - smooth(105, 120, lp));
      const p = pressOf(q);
      piston.position.y = -TR * p;
      spring.scale.y = (PB - TR * p) - CB;
      const dTh = last === null ? 0 : theta - last; last = theta;
      const step = Math.abs(dTh) > 60 ? 0 : dTh / 140;
      sA.advance(step); sB.advance(step * 0.45);
      const open = Math.max(0, 1 - 2.2 * Math.min(p, 1 - p) / 0.5);
      sA.mat.opacity = p < 0.5 ? open : 0;
      sB.mat.opacity = p >= 0.5 ? open : 0;
      straightMat.color.copy(dark).lerp(cU, p < 0.5 ? 0.8 * (1 - 2 * p) : 0);
      bentMat.color.copy(dark).lerp(cP, p >= 0.5 ? 0.8 * (2 * p - 1) : 0);
      slideMat.color.copy(brass).lerp(cP, 0.55 * p);
      tubeMat.color.copy(brass);
      pistonMat.color.copy(pB).lerp(ph === 2 ? cR : cP, ph === 2 ? 0.5 * glow : ph === 1 ? 0.3 * glow : 0);
      springMat.color.copy(sp0).lerp(cR, ph === 2 ? 0.8 * glow : 0);
      btnMat.color.copy(b0).lerp(cP, ph === 1 ? 0.5 * glow : 0);
      state.mech.travel = 18 * p;
      state.mech.slide = p > 0.5;
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'case') casing.visible = on; },
      callouts: [
        { n: 1, name: 'Piston', at: (v) => piston.localToWorld(v.set(RP * 0.7, 1.0, RP * 0.7)) },
        { n: 2, name: 'Valve casing', at: (v) => v.set(-RC * 0.7, 2.6, RC * 0.7) },
        { n: 3, name: 'Spring', at: (v) => v.set(0.5, CB + 0.6, 0.2) },
        { n: 4, name: 'Finger button', at: (v) => piston.localToWorld(v.set(0.6, PT + 2.7, 0.3)) },
        { n: 5, name: 'Valve slide', at: (v) => v.set(-R0 * 0.7, 0.3, ZL - R0 * 0.7) },
        { n: 6, name: 'From mouthpiece', at: (v) => v.set(-3.0, RT, 0) },
        { n: 7, name: 'To the bell', at: (v) => v.set(3.8, 0.7, 0) },
      ],
      readouts: [
        { label: 'Valve', value: ({ s }) => ((s.mech.travel ?? 0) > 9 ? { text: 'down', cls: 'hot' } : 'up') },
        { label: 'Air path', value: ({ s }) => (s.mech.slide ? 'round the slide' : 'straight') },
        { label: 'Tube length', value: ({ s }) => (s.mech.slide ? '157 cm' : '148 cm') },
        { label: 'Note', value: ({ s }) => (s.mech.slide ? 'half step lower' : 'open') },
      ],
    };
  },
};
