/* =========================================================================
   DOORBELL CHIME (two-note "ding-dong"). Pressing the button closes a 16 V
   circuit through a coil (solenoid). The magnetic field pulls an iron plunger
   into the coil so hard that it overshoots and strikes the high-note bar:
   "ding". While the button is held the plunger stays in the coil, squeezing a
   return spring. Release the button, the field collapses, and the spring
   throws the plunger the other way into the low-note bar: "dong". The metal
   bars then ring on by themselves for a second or two.
   Side view along X. 1 unit = 100 mm.
   Cycle 360: 0..120 press, 120..240 release, 240..360 ring out.
   ========================================================================= */
import { HUES, D2R, mod, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const HALF = 0.375, COLLAR = 0.33, CX0 = -0.15, CX1 = 0.2;   // plunger half-length, collar offset, coil ends
const REST = -0.1, HIT1 = 0.08, HOLD = 0.05, HIT2 = -0.14;
const DING = HIT1 + HALF, DONG = HIT2 - HALF;               // bar faces
const C = { press: HUES.blue, release: HUES.ochre, ring: HUES.red };

const buttonOf = (phi) => { const q = mod(phi, 360); return smooth(6, 12, q) * (1 - smooth(124, 130, q)); };
function plungerOf(phi) {
  const q = mod(phi, 360);
  if (q < 15) return REST;
  if (q < 30) { const t = (q - 15) / 15; return REST + (HIT1 - REST) * t * t; }
  if (q < 130) return HIT1 + (HOLD - HIT1) * smooth(30, 40, q);
  if (q < 148) { const t = (q - 130) / 18; return HOLD + (HIT2 - HOLD) * t * t; }
  return HIT2 + (REST - HIT2) * smooth(148, 175, q);
}
const ringOf = (q, t0) => (q < t0 ? 0 : Math.exp(-(q - t0) / 110));

export default {
  id: 'doorchime',
  meta: {
    pageTitle: 'How a Doorbell Chime Works',
    fig: 'Fig. 48',
    caption: 'Two-note doorbell chime · button · solenoid coil · iron plunger · return spring · tone bars',
    title: 'How a doorbell <em>says ding-dong</em>',
    lede: 'One push of the button makes two notes. A coil fires an iron rod into one metal bar, and a spring fires it back into the other.',
    titleBlock: { title: 'Doorbell chime', dwg: 'KIT-48-360' },
    alt: 'Interactive 3D doorbell chime with push button, wires, solenoid coil, iron plunger, return spring, high and low tone bars',
    layout: 'figure',
  },
  cycle: 360,
  start: 268.9,
  phases: [
    { name: 'Press', nick: 'press', list: 'Press', short: 'PRESS', key: 'Coil pulls the plunger', color: C.press,
      text: 'Pressing the button sends current through a coil of wire. It becomes a magnet and yanks an iron rod forward so hard it smacks the first metal bar. Ding.' },
    { name: 'Release', nick: 'release', list: 'Release', short: 'RELEASE', key: 'Spring throws it back', color: C.release,
      text: 'Let go and the magnet switches off. A squeezed spring throws the rod backward into the second, longer bar. Dong.' },
    { name: 'Ring out', nick: 'ring', list: 'Ring out', short: 'RING', key: 'Bars ring on their own', color: C.ring,
      text: 'The bars keep vibrating by themselves, a high note and a low note fading together, until the rod settles back in the middle.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Chime', short: 'Chime', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'Rings per minute.',
    input: 0.05,
    target: (x) => 3 + 27 * x,
    inputFormat: (x) => `${(3 + 27 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [2, 1, 0.5],
  speed: 2,
  gauge: { max: 1.5, red: 1.4, minor: 0.1, major: 0.5, label: 'Coil', unit: 'A', value: (s) => s.mech.amps ?? 0, readout: (v) => v.toFixed(1) },
  plot: { label: 'Plunger position vs cycle', x: (phi) => phi / 360, y: (phi) => (plungerOf(phi) - REST) * 100, yUnit: 'mm', xTicks: ['rest', 'cycle', 'rest'] },
  chart: { label: 'Cycle chart', note: 'Ding on the press, dong on the release.', markers: [] },
  layers: [{ key: 'case', label: 'Case', on: true }],
  view: PORTRAIT
    ? { target: [-0.03, -0.05, 0], dir: [0.55, 0.7, 2.0], radius: 0.74, radiusFigure: 0.74, radiusCompact: 0.74, minDist: 3, maxDist: 30,
        box: [[-0.7, -0.45, -0.2], [0.65, 0.4, 0.25]] }
    : { target: [-0.03, -0.05, 0], dir: [0.55, 0.7, 2.0], radius: 0.95, radiusFigure: 0.95, radiusCompact: 0.95, minDist: 3, maxDist: 30,
        box: [[-0.7, -0.45, -0.2], [0.65, 0.4, 0.25]] },
  compactCallouts: [1, 2, 3, 4, 5, 6],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon, springGeometry } = kit;
    const root = new THREE.Group(); scene.add(root);

    // ---- case back plate ----
    const kase = new THREE.Group(); root.add(kase);
    kase.add(ghost(new THREE.BoxGeometry(1.35, 0.8, 0.03).translate(-0.02, -0.02, -0.16)));
    kase.add(ghost(new THREE.BoxGeometry(1.35, 0.03, 0.3).translate(-0.02, -0.42, -0.02)));

    // ---- tone bars (vertical plates) ----
    const barMatD = toon('#c3ccd8'), barMatG = toon('#c3ccd8');
    const ding = new THREE.Group(); root.add(ding);
    ding.add(part(new THREE.BoxGeometry(0.035, 0.5, 0.16).translate(DING + 0.0175, -0.02, 0), barMatD));
    const dong = new THREE.Group(); root.add(dong);
    dong.add(part(new THREE.BoxGeometry(0.035, 0.7, 0.16).translate(DONG - 0.0175, -0.06, 0), barMatG));
    for (const [x, y0, y1] of [[DING + 0.0175, -0.27, 0.23], [DONG - 0.0175, -0.41, 0.29]]) {
      for (const y of [y0 + 0.04, y1 - 0.04]) root.add(part(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 10).rotateX(Math.PI / 2).translate(x, y, -0.02), M.dark));
    }
    // sound arcs
    const arcs = [];
    for (const [x, dir, col] of [[DING + 0.035, 1, C.ring], [DONG - 0.035, -1, C.ring]]) {
      for (let k = 0; k < 3; k++) {
        const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
        const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 6, 40, Math.PI * 0.6).rotateZ(-Math.PI * 0.3), mat);
        if (dir < 0) m.rotation.y = Math.PI;
        m.position.set(x, -0.02, 0.02); root.add(m); arcs.push({ m, mat, k, side: dir });
      }
    }

    // ---- coil ----
    const coilMat = toon('#c98a4e');
    const cl = CX1 - CX0, cc = (CX0 + CX1) / 2;
    root.add(part(new THREE.CylinderGeometry(0.11, 0.11, cl - 0.02, 32, 1, true).rotateZ(Math.PI / 2).translate(cc, 0, 0), coilMat, { outline: false }));
    root.add(ghost(new THREE.CylinderGeometry(0.11, 0.11, cl - 0.02, 32, 1, true).rotateZ(Math.PI / 2).translate(cc, 0, 0)));
    const windMat = toon('#a8692f');
    for (let i = 0; i < 12; i++) root.add(part(new THREE.TorusGeometry(0.111, 0.006, 6, 40).rotateY(Math.PI / 2).translate(CX0 + 0.02 + i * (cl - 0.04) / 11, 0, 0), windMat, { edges: 0, outline: false }));
    for (const x of [CX0, CX1]) root.add(part(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 32).rotateZ(Math.PI / 2).translate(x, 0, 0), toon('#dfe4ec')));
    root.add(part(new THREE.BoxGeometry(cl + 0.04, 0.4, 0.06).translate(cc, -0.2, -0.12), toon('#e8ecf2')));
    root.add(part(new THREE.BoxGeometry(0.05, 0.27, 0.05).translate(cc, -0.28, -0.02), toon('#dfe4ec')));

    // ---- plunger with collar and striker tips ----
    const plMat = toon('#8d97a8');
    const pl = new THREE.Group(); root.add(pl);
    pl.add(part(new THREE.CylinderGeometry(0.045, 0.045, 2 * HALF - 0.04, 24).rotateZ(Math.PI / 2), plMat));
    for (const s of [-1, 1]) pl.add(part(new THREE.CylinderGeometry(0.035, 0.045, 0.02, 20).rotateZ(Math.PI / 2).translate(s * (HALF - 0.01), 0, 0), toon('#f4efe4')));
    pl.add(part(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 24).rotateZ(Math.PI / 2).translate(-COLLAR, 0, 0), toon('#c3ccd8')));
    const springMat = toon('#c3ccd8');
    const spring = part(springGeometry(0.068, 7, 0.008), springMat, { outline: false });
    spring.rotation.z = Math.PI / 2; spring.position.set(CX0 - 0.01, 0, 0); root.add(spring);

    // ---- button and wires ----
    const btnMat = toon('#eef1f5');
    root.add(part(new THREE.BoxGeometry(0.16, 0.06, 0.12).translate(-0.48, -0.36, 0.1), toon('#dfe4ec')));
    const cap = part(new THREE.CylinderGeometry(0.035, 0.035, 0.035, 20), btnMat); root.add(cap);
    const wireMat = toon('#59627a');
    const wpts = [[[-0.44, -0.33, 0.1], [-0.3, -0.25, 0.1], [CX0 + 0.04, -0.16, 0.06], [CX0 + 0.04, -0.1, 0.02]],
                  [[-0.52, -0.33, 0.12], [-0.4, -0.2, 0.16], [CX1 - 0.04, -0.17, 0.1], [CX1 - 0.04, -0.1, 0.02]]];
    const curves = wpts.map((p) => new THREE.CatmullRomCurve3(p.map((v) => new THREE.Vector3(...v))));
    curves.forEach((c) => root.add(new THREE.Mesh(new THREE.TubeGeometry(c, 40, 0.006, 6), wireMat)));
    const dotMat = toon('#3f7de0');
    const dots = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), dotMat); root.add(m); return m; });

    const cP = new THREE.Color(C.press), cR = new THREE.Color(C.release), cG = new THREE.Color(C.ring);
    const base = new THREE.Color('#c3ccd8'), coil0 = new THREE.Color('#c98a4e'), pl0 = new THREE.Color('#8d97a8'), w0 = new THREE.Color('#eef1f5');
    function pose(theta) {
      const q = mod(theta, 360), ph = q < 120 ? 0 : q < 240 ? 1 : 2, lp = q - ph * 120;
      const glow = smooth(0, 15, lp) * (1 - smooth(105, 120, lp));
      const b = buttonOf(q), x = plungerOf(q), on = b > 0.5;
      cap.position.set(-0.48, -0.31 - 0.015 * b, 0.1);
      pl.position.x = x;
      spring.scale.y = Math.max(0.02, (CX0 - 0.01) - (x - COLLAR) - 0.01);
      const r1 = ringOf(q, 30), r2 = ringOf(q, 148);
      ding.position.x = 0.006 * r1 * Math.sin(q * 9);
      dong.position.x = 0.008 * r2 * Math.sin(q * 6);
      arcs.forEach((a) => {
        const r = a.side > 0 ? r1 : r2, t0 = a.side > 0 ? 30 : 148;
        if (q < t0) { a.mat.opacity = 0; return; }
        const f = (((q - t0) / 40) + a.k / 3) % 1, s = 0.08 + 0.22 * f;
        a.m.scale.set(s, s, s); a.mat.opacity = 0.75 * r * (1 - f);
      });
      dots.forEach((m, i) => { m.visible = on; const c = curves[i % 2], u = ((i / dots.length) + q / 30) % 1; c.getPointAt(i % 2 ? 1 - u : u, m.position); });
      coilMat.color.copy(coil0).lerp(cP, on ? 0.55 * (ph === 0 ? glow : 0.4) : 0);
      plMat.color.copy(pl0).lerp(cP, ph === 0 ? 0.5 * glow : 0);
      btnMat.color.copy(w0).lerp(cP, ph === 0 ? 0.6 * glow : 0);
      springMat.color.copy(base).lerp(cR, ph === 1 ? 0.75 * glow : 0);
      barMatD.color.copy(base).lerp(cG, ph === 2 ? 0.5 * glow : 0);
      barMatG.color.copy(base).lerp(cG, ph === 2 ? 0.6 * glow : 0);
      state.mech.amps = on ? 1.0 : 0;
      state.mech.travel = (x - REST) * 100;
      state.mech.note = q >= 148 && r2 > 0.05 ? (r1 > 0.05 ? 'ding + dong' : 'dong') : r1 > 0.05 && q >= 30 ? 'ding' : 'quiet';
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'case') kase.visible = on; },
      callouts: [
        { n: 1, name: 'Button', at: (v) => v.set(-0.48, -0.3, 0.1) },
        { n: 2, name: 'Coil', at: (v) => v.set(cc, 0.11, 0.02) },
        { n: 3, name: 'Iron plunger', at: (v) => pl.localToWorld(v.set(HALF - 0.08, 0.045, 0)) },
        { n: 4, name: 'Spring', at: (v) => v.set((CX0 + plungerOf(state.theta) - COLLAR) / 2, 0.07, 0) },
        { n: 5, name: 'High bar', at: (v) => v.set(DING + 0.02, 0.2, 0.08) },
        { n: 6, name: 'Low bar', at: (v) => v.set(DONG - 0.02, 0.25, 0.08) },
      ],
      readouts: [
        { label: 'Button', value: ({ s }) => ((s.mech.amps ?? 0) > 0 ? { text: 'pressed', cls: 'hot' } : 'released') },
        { label: 'Coil', value: ({ s }) => `${(s.mech.amps ?? 0).toFixed(1)} A at 16 V` },
        { label: 'Plunger', value: ({ s }) => `${(s.mech.travel ?? 0) >= 0 ? '+' : ''}${(s.mech.travel ?? 0).toFixed(0)} mm` },
        { label: 'Sound', value: ({ s }) => s.mech.note ?? 'quiet' },
      ],
    };
  },
};
