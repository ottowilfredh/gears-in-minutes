/* =========================================================================
   POP-UP TOASTER. Pushing the side lever slides the bread carriage down a
   vertical rod and stretches the pop-up spring. At the bottom a steel latch
   plate on the carriage meets a small electromagnet. Pushing down also closes
   the power switch, so the nichrome elements on both sides of the slot glow
   and the electromagnet holds the latch. When the timer runs out it cuts the
   magnet's current, the latch lets go and the spring yanks the carriage up.
   Real numbers (rounded): carriage travel about 12 cm, elements about 600 C,
   a medium toast takes about 2 minutes (shown sped up here).
   Y up, slot along X, element panels at z = +-0.17.
   Cycle 360: 0..120 down, 120..240 toast, 240..360 pop.
   ========================================================================= */
import { HUES, mod, clamp01, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const W = 1.5, H = 1.05, DZ = 0.62;           // housing width (x), height, depth (z)
const YUP = 0.66, YDN = 0.25;                 // carriage height up / down
const ROD = 0.86;                             // slide rod x
const TOAST_S = 120;                          // timer setting, seconds
const C = { down: HUES.blue, toast: HUES.red, pop: HUES.ochre };

// carriage height: pushed down, held, then flung up by the spring with a small bounce
const carOf = (phi) => {
  const p = mod(phi, 360);
  if (p < 120) return YUP + (YDN - YUP) * smooth(8, 70, p);
  if (p < 240) return YDN;
  const t = p - 240;
  if (t < 8) return YDN + (YUP - YDN) * (t / 8) ** 2;
  const u = t - 8;
  return YUP - 0.035 * Math.exp(-u / 9) * Math.abs(Math.sin(u * 0.32));
};
const latchedOf = (phi) => { const p = mod(phi, 360); return p >= 70 && p < 240; };
const heatOf = (phi) => { const p = mod(phi, 360); return p < 70 ? 0 : p < 240 ? smooth(70, 120, p) : 1 - smooth(240, 320, p); };
const brownOf = (phi) => { const p = mod(phi, 360); return p < 120 ? 0 : p < 240 ? smooth(120, 238, p) : 1 - smooth(346, 360, p); };
// toast hops a little above the carriage when it slams to the top
const hopOf = (phi) => { const p = mod(phi, 360) - 247; return p > 0 && p < 30 ? 0.16 * (1 - ((p - 15) / 15) ** 2) : 0; };
const timerOf = (phi) => { const p = mod(phi, 360); return p < 120 ? TOAST_S : p < 240 ? TOAST_S * (1 - (p - 120) / 120) : 0; };

export default {
  id: 'toaster',
  meta: {
    pageTitle: 'How a Pop-Up Toaster Works',
    fig: 'Fig. 38',
    caption: 'Pop-up toaster · spring carriage · electromagnet latch',
    title: 'How a toaster <em>pops up on time</em>',
    lede: 'A toaster is a spring that wants to throw the bread up, and a small magnet that holds it down until the timer says stop.',
    titleBlock: { title: 'Pop-up toaster', dwg: 'KIT-38-360' },
    alt: 'Interactive 3D pop-up toaster with bread carriage, lever, heating elements, spring, latch and electromagnet',
    layout: 'figure',
  },
  cycle: 360,
  start: 275.5,
  phases: [
    { name: 'Push down', nick: 'down', list: 'Push down', short: 'DOWN', key: 'Lever lowers the bread', color: C.down,
      text: 'Pushing the lever slides the bread carriage down a rod and stretches the pop-up spring. At the bottom, a steel latch meets a small electromagnet and the power switches on.' },
    { name: 'Toast', nick: 'toast', list: 'Toast', short: 'TOAST', key: 'Elements glow, magnet holds', color: C.toast,
      text: 'Thin nichrome wires on both sides of the slot glow at about 600 degrees and brown the bread. All the while the magnet holds the latch, and the timer counts down.' },
    { name: 'Pop', nick: 'pop', list: 'Pop', short: 'POP', key: 'Magnet lets go, spring throws', color: C.pop,
      text: 'When the timer runs out it cuts the magnet\'s current. The latch lets go, and the stretched spring yanks the carriage up so fast the toast hops.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Toaster', short: 'Toaster', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'Toasts per minute at real speed.',
    input: 0.1,
    target: (x) => 0.3 + 1.7 * x,
    inputFormat: (x) => `${(0.3 + 1.7 * x).toFixed(1)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [0.2, 0.1, 0.05],
  speed: 0.2,
  gauge: { max: 700, red: 650, minor: 20, major: 100, label: 'Element', unit: 'C', value: (s) => 20 + 580 * (s.mech.heat ?? 0), readout: (v) => v.toFixed(0) },
  plot: { label: 'Carriage height vs cycle', x: (phi) => phi / 360, y: (phi) => (carOf(phi) - YDN) / (YUP - YDN) * 12, yUnit: 'cm', xTicks: ['up', 'cycle', 'up'], yMin: 13 },
  chart: { label: 'Cycle chart', note: 'The magnet holds the bread down only while the timer runs.', markers: [] },
  layers: [{ key: 'case', label: 'Case', on: true }],
  view: PORTRAIT
    ? { target: [0.27, 0.74, 0], dir: [1.0, 0.8, 3.1], radius: 1.04, radiusFigure: 1.04, radiusCompact: 1.04, minDist: 3, maxDist: 30,
        box: [[-0.85, 0, -0.4], [1.35, 1.6, 0.4]] }
    : { target: [0.1, 0.65, 0], dir: [1.1, 0.8, 3.2], radius: 1.25, radiusFigure: 1.25, radiusCompact: 1.3, minDist: 3, maxDist: 30,
        box: [[-0.85, 0, -0.4], [1.15, 1.6, 0.4]] },
  compactCallouts: [1, 2, 3, 4, 5, 6],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon, springGeometry } = kit;
    const root = new THREE.Group(); scene.add(root);

    // ---- housing (hidden-line ghost) and base ----
    const shell = new THREE.Group(); root.add(shell);
    shell.add(ghost(new THREE.BoxGeometry(W, H, DZ).translate(0.05, H / 2, 0)));
    root.add(part(new THREE.BoxGeometry(W + 0.08, 0.05, DZ + 0.08).translate(0.05, 0.025, 0), toon('#dfe4ec')));   // base / crumb tray
    root.add(part(new THREE.BoxGeometry(0.98, 0.012, 0.16).translate(-0.05, H + 0.006, 0), M.dark, { outline: false })); // slot lip

    // ---- heating elements: mica panels with zig-zag nichrome wire, both sides of the slot ----
    const wireMats = [];
    for (const z of [-0.17, 0.17]) {
      root.add(new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.78, 0.012).translate(-0.05, 0.56, z), toon('#e9dcb8', { transparent: true, opacity: 0.22, depthWrite: false })));
      const pts = [];
      for (let k = 0; k <= 16; k++) { const x = -0.5 + k / 16; pts.push(new THREE.Vector3(x, k % 2 ? 0.92 : 0.2, 0)); }
      const wm = toon('#b08f80'); wireMats.push(wm);
      const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0), 160, 0.0055, 5), wm);
      wire.position.set(-0.05, 0, z - Math.sign(z) * 0.012);
      root.add(wire);
    }

    // ---- slide rod, carriage, bread ----
    root.add(part(new THREE.CylinderGeometry(0.018, 0.018, 0.9, 12).translate(ROD - 0.1, 0.5, 0), M.steel));
    const car = new THREE.Group(); root.add(car);
    const carMat = toon('#dfe4ec');
    car.add(part(new THREE.BoxGeometry(1.0, 0.03, 0.12).translate(-0.05, -0.08, 0), carMat));              // bread rack
    car.add(part(new THREE.BoxGeometry(0.06, 0.16, 0.12).translate(ROD - 0.1, -0.03, 0), carMat));         // slider block on the rod
    car.add(part(new THREE.BoxGeometry(0.38, 0.03, 0.05).translate(ROD + 0.08, 0.02, 0.0), carMat));      // arm through the side slot
    const knobMat = toon('#e3e8ef');
    car.add(part(new THREE.BoxGeometry(0.12, 0.07, 0.16).translate(ROD + 0.27, 0.02, 0), knobMat));         // lever knob
    const latch = part(new THREE.BoxGeometry(0.1, 0.02, 0.1).translate(ROD - 0.1, -0.12, 0), M.steel);     // latch plate
    car.add(latch);
    const breadMat = toon('#f2dfb5');
    const bread = new THREE.Group(); car.add(bread);
    bread.add(part(new THREE.BoxGeometry(0.82, 0.78, 0.08, 1, 1, 1).translate(-0.05, 0.33, 0), breadMat));
    const crustMat = toon('#d8b47c');
    bread.add(part(new THREE.BoxGeometry(0.86, 0.04, 0.085).translate(-0.05, 0.74, 0), crustMat, { outline: false }));

    // ---- electromagnet under the latch, pop-up spring above the slider ----
    const coilMat = toon('#d39a63');
    root.add(part(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 20).translate(ROD - 0.1, YDN - 0.18, 0), coilMat));
    root.add(part(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 12).translate(ROD - 0.1, YDN - 0.18, 0), M.dark, { outline: false }));
    const spring = part(springGeometry(0.035, 7, 0.006), M.steel, { outline: false });
    spring.position.set(ROD - 0.1, 0, 0); root.add(spring);
    const TOPY = 0.97;

    // ---- timer knob on the front, pointer counts down ----
    const knob = new THREE.Group(); knob.position.set(0.62, 0.32, DZ / 2 + 0.01); root.add(knob);
    knob.add(part(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 24).rotateX(Math.PI / 2), toon('#e3e8ef')));
    const pointer = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.06, 0.012).translate(0, 0.03, 0.025), new THREE.MeshBasicMaterial({ color: HUES.red }));
    knob.add(pointer);

    const base = new THREE.Color('#dfe4ec'), kBase = new THREE.Color('#e3e8ef'), wireCold = new THREE.Color('#b08f80'), wireHot = new THREE.Color('#ff6a1f');
    const bread0 = new THREE.Color('#f2dfb5'), bread1 = new THREE.Color('#b8783a'), crust0 = new THREE.Color('#d8b47c'), crust1 = new THREE.Color('#8a5326');
    const coil0 = new THREE.Color('#d39a63'), cD = new THREE.Color(C.down), cT = new THREE.Color(C.toast), cP = new THREE.Color(C.pop);
    function pose(theta) {
      const phi = mod(theta, 360), y = carOf(phi), heat = heatOf(phi), br = brownOf(phi), on = latchedOf(phi);
      const ph = phi < 120 ? 0 : phi < 240 ? 1 : 2, lp = phi - ph * 120, glow = smooth(0, 15, lp) * (1 - smooth(105, 120, lp));
      car.position.y = y;
      bread.position.y = hopOf(phi);
      spring.position.y = y + 0.07; spring.scale.y = Math.max(0.05, TOPY - (y + 0.07));
      wireMats.forEach((m) => m.color.copy(wireCold).lerp(wireHot, heat));
      breadMat.color.copy(bread0).lerp(bread1, br * 0.85);
      crustMat.color.copy(crust0).lerp(crust1, br);
      coilMat.color.copy(coil0).lerp(cD, on ? 0.75 : 0);
      knobMat.color.copy(kBase).lerp(ph === 0 ? cD : cP, (ph === 1 ? 0 : 0.5) * glow);
      carMat.color.copy(base).lerp(cP, ph === 2 ? 0.45 * glow : 0);
      pointer.parent.rotation.z = -(timerOf(phi) / TOAST_S) * 4.2;
      state.mech.heat = heat; state.mech.y = y; state.mech.on = on; state.mech.timer = timerOf(phi);
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'case') shell.visible = on; },
      callouts: [
        { n: 1, name: 'Bread carriage', at: (v) => car.localToWorld(v.set(-0.4, -0.08, 0.06)) },
        { n: 2, name: 'Lever', at: (v) => car.localToWorld(v.set(ROD + 0.3, 0.05, 0.05)) },
        { n: 3, name: 'Heating element', at: (v) => v.set(-0.42, 0.85, 0.16) },
        { n: 4, name: 'Pop-up spring', at: (v) => v.set(ROD - 0.07, (TOPY + carOf(state.theta) + 0.07) / 2, 0) },
        { n: 5, name: 'Electromagnet', at: (v) => v.set(ROD - 0.04, YDN - 0.18, 0.04) },
        { n: 6, name: 'Latch', at: (v) => latch.localToWorld(v.set(ROD - 0.05, -0.12, 0.05)) },
        { n: 7, name: 'Timer', at: (v) => v.set(0.62, 0.36, DZ / 2 + 0.03) },
      ],
      readouts: [
        { label: 'Carriage', value: ({ s }) => `${Math.round(((YUP - (s.mech.y ?? YUP)) / (YUP - YDN)) * 12)} cm down` },
        { label: 'Element', value: ({ s }) => ((s.mech.heat ?? 0) > 0.3 ? { text: `${Math.round(20 + 580 * s.mech.heat)} C`, cls: 'hot' } : `${Math.round(20 + 580 * (s.mech.heat ?? 0))} C`) },
        { label: 'Magnet', value: ({ s }) => (s.mech.on ? { text: 'holding', cls: 'on' } : 'off') },
        { label: 'Timer', value: ({ s }) => `${Math.round(s.mech.timer ?? 0)} s` },
      ],
    };
  },
};
