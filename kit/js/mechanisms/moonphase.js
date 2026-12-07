/* =========================================================================
   MOON PHASE: the moon in a watch dial. A disc with 59 teeth carries two
   painted moons. A finger on a wheel that turns once a day pushes the disc
   one tooth every 24 hours, and a jumper spring holds it in between.
   59 teeth for two moons = 29.5 days per moon, the real lunar month is
   29.53 days, so it drifts one day in about 2.7 years.
   Two humps on the dial hide the moon as it enters and leaves the window.
   theta = day wheel angle in degrees (360 = one day). Cycle = 29.5 days.
   The disc turns clockwise (seen from the front); everything is in XY, the
   dial towards +Z.
   ========================================================================= */
import { HUES, D2R, mod, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const N = 59, P = 360 / N;                       // teeth, pitch in degrees
const DAY = 360, CYC = 29.5 * DAY;
const OY = 0.55;                                  // disc centre
const RT = 1.12, RR = 1.04, RC = 1.075;           // tooth tip, root, where the finger pin runs
const RM = 0.62, MR = 0.32;                       // moon centre radius, moon radius
const CA = -50;                                   // where the finger pushes (deg on the disc)
const G = mod(CA, P);                             // tooth offset: a gap sits at CA mid-push
const RP = 0.45;                                  // finger pin radius on the day wheel
const DCX = (RC + RP) * Math.cos(CA * D2R), DCY = OY + (RC + RP) * Math.sin(CA * D2R);
const W = 0.057 / RP / D2R;                       // half push window (deg of day wheel): pin travel = half a tooth
const JA = (Math.round((225 - G) / P - 0.5) + 0.5) * P + G;   // jumper sits in a gap near 225 deg
const steps = (theta) => Math.floor(theta / DAY) + smooth(180 - W, 180 + W, mod(theta, DAY));
const age = (theta) => mod(theta, CYC) / DAY;

export default {
  id: 'moonphase',
  meta: {
    pageTitle: 'How a Watch Shows the Moon',
    fig: 'Fig. 27',
    caption: 'Moon phase · 59 tooth disc with two moons · day finger · jumper spring',
    title: 'How a watch <em>shows the moon</em>',
    lede: 'One disc, two painted moons and a finger that pushes it one tooth a day. Two humps on the dial do the rest.',
    titleBlock: { title: 'Moon phase', dwg: 'CLK-27-10620' },
    alt: 'Interactive 3D watch moon phase mechanism with 59 tooth disc, day finger and jumper spring',
    layout: 'figure',
  },
  cycle: CYC,
  start: 7758.4,
  phases: [
    { name: 'Waxing', nick: 'grow', list: 'Waxing', short: 'WAXING', key: 'Moon slides out', color: HUES.blue,
      text: 'Once a day a finger on the day wheel catches a tooth and pushes the disc one step, then the jumper spring drops into the next gap and holds it. The moon slides out from behind the left hump, a thin crescent first.' },
    { name: 'Full', nick: 'full', list: 'Full', short: 'FULL', key: 'Whole moon in the window', color: HUES.ochre,
      text: 'Fifteen pushes later the moon is at the top of the window, a full round disc. Nothing else moves: it is just one tooth a day, every day.' },
    { name: 'Waning', nick: 'shrink', list: 'Waning', short: 'WANING', key: 'Moon slides away', color: HUES.grey,
      text: 'The moon slides under the right hump and the window goes dark for a new moon, while the second moon on the disc comes round to start again.' },
  ],
  bounds: () => [0, CYC / 3, (2 * CYC) / 3],
  instances: { count: 1, label: 'Watch', short: 'Watch', offset: [0] },
  driver: {
    inputLabel: 'Days per minute',
    inputHint: 'A real watch takes 29 and a half days for one moon.',
    input: 0.28,
    target: (x) => 120 + 880 * x,
    inputFormat: (x) => `${(120 + 880 * x).toFixed(0)} days per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [6, 2, 1],
  speed: 6,
  gauge: { max: 1000, red: 1001, minor: 50, major: 200, tick: (v) => v / 100, label: 'Days/min x100', unit: 'd/min', value: (s) => s.rate, readout: (v) => v.toFixed(0) },
  plot: { label: 'Moon disc steps vs days', x: (phi) => phi / CYC, y: (phi) => steps(phi), yUnit: 'teeth', xTicks: ['new', 'days', 'new'], yMin: 30 },
  chart: { label: 'Cycle chart', note: '59 teeth, two moons: 29.5 days a moon. The real month is 29.53 days, so it is one day off in about 2.7 years.', markers: [{ at: CYC / 2, kind: 'tick' }] },
  layers: [{ key: 'dial', label: 'Dial', on: true }, { key: 'jumper', label: 'Jumper', on: true }],
  view: PORTRAIT
    ? { target: [0.15, 0.25, 0], dir: [1.4, 0.9, 6.2], radius: 1.75, radiusFigure: 1.75, radiusCompact: 1.7, minDist: 4, maxDist: 30,
        box: [[-1.45, -1.1, -0.3], [1.55, 1.95, 0.3]] }
    : { target: [0.15, 0.25, 0], dir: [1.4, 0.9, 6.2], radius: 1.9, radiusFigure: 1.9, radiusCompact: 2.1, minDist: 4, maxDist: 30,
        box: [[-1.45, -1.1, -0.3], [1.55, 1.95, 0.3]] },
  compactCallouts: [1, 2, 3, 4, 5, 6, 7],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon } = kit;
    const root = new THREE.Group(); scene.add(root);
    const zCyl = (r, len, seg = 28) => new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2);
    const disc = (r, th, seg = 64) => zCyl(r, th, seg);
    const red = toon(HUES.red);

    // ---- moon disc: 59 star teeth, two moons on the front face ----
    const moonDisc = new THREE.Group(); moonDisc.position.set(0, OY, 0); root.add(moonDisc);
    const ds = new THREE.Shape();
    for (let k = 0; k <= 2 * N; k++) {
      const a = (G + (k * P) / 2) * D2R, r = k % 2 ? RR : RT;
      k ? ds.lineTo(r * Math.cos(a), r * Math.sin(a)) : ds.moveTo(r * Math.cos(a), r * Math.sin(a));
    }
    ds.holes.push(new THREE.Path().absarc(0, 0, 0.05, 0, Math.PI * 2, true));
    moonDisc.add(part(new THREE.ExtrudeGeometry(ds, { depth: 0.05, bevelEnabled: false }).translate(0, 0, -0.025), toon('#8fb2e8')));
    const moonMat = toon('#f2c14e');
    for (const a of [180, 0]) {
      const m = part(disc(MR, 0.012, 48), moonMat); m.position.set(RM * Math.cos(a * D2R), RM * Math.sin(a * D2R), 0.032); moonDisc.add(m);
    }
    for (const [a, r] of [[120, 0.35], [60, 0.85], [300, 0.4], [240, 0.82], [95, 0.9], [275, 0.9], [20, 0.3], [200, 0.3]]) {
      const st = new THREE.Mesh(new THREE.CircleGeometry(0.022, 5), toon('#ffffff')); st.position.set(r * Math.cos(a * D2R), r * Math.sin(a * D2R), 0.027); moonDisc.add(st);
    }
    moonDisc.add(part(zCyl(0.05, 0.16), M.dark));

    // ---- day wheel (turns once a day) with its finger and pin, behind the disc plane ----
    const day = new THREE.Group(); day.position.set(DCX, DCY, -0.07); root.add(day);
    const gs = new THREE.Shape(), ZT = 24, R0 = 0.34;
    for (let k = 0; k <= ZT * 4; k++) { const a = (k / (ZT * 4)) * Math.PI * 2, r = k % 4 < 2 ? R0 : R0 - 0.035; k ? gs.lineTo(r * Math.cos(a), r * Math.sin(a)) : gs.moveTo(r * Math.cos(a), r * Math.sin(a)); }
    gs.holes.push(new THREE.Path().absarc(0, 0, 0.04, 0, Math.PI * 2, true));
    day.add(part(new THREE.ExtrudeGeometry(gs, { depth: 0.05, bevelEnabled: false }).translate(0, 0, -0.025), M.alloy));
    const finger = part(new THREE.BoxGeometry(RP + 0.04, 0.07, 0.03).translate((RP + 0.04) / 2 - 0.02, 0, 0.04), M.steel); day.add(finger);
    const pin = part(zCyl(0.026, 0.13, 16), toon(HUES.red)); pin.position.set(RP, 0, 0.09); day.add(pin);
    day.add(part(zCyl(0.045, 0.14), M.dark));

    // ---- jumper spring: a lever with a V tip held in a gap, pivot below left ----
    const jumperG = new THREE.Group(); root.add(jumperG);
    const ja = JA * D2R, tip = new THREE.Vector3(RR * Math.cos(ja), OY + RR * Math.sin(ja), 0);
    const tan = new THREE.Vector3(-Math.sin(ja), Math.cos(ja), 0);           // along the rim
    const piv = tip.clone().addScaledVector(tan, -0.75);
    const LJ = piv.distanceTo(tip);
    const jumper = new THREE.Group(); jumper.position.copy(piv); jumper.position.z = 0.045; jumper.rotation.z = Math.atan2(tip.y - piv.y, tip.x - piv.x); jumperG.add(jumper);
    jumper.add(part(new THREE.BoxGeometry(LJ - 0.06, 0.06, 0.04).translate((LJ - 0.06) / 2, -0.02, 0), M.steel));
    const vs = new THREE.Shape(); vs.moveTo(LJ - 0.1, -0.05); vs.lineTo(LJ - 0.1, 0.0); vs.lineTo(LJ, 0.0); vs.lineTo(LJ - 0.05, -0.05);
    // the V tip points towards the disc centre: build it in the jumper frame
    const vTip = part(new THREE.ConeGeometry(0.045, 0.09, 3).rotateZ(Math.PI).translate(0, 0.0, 0), M.steel);
    vTip.position.set(LJ - 0.0, 0, 0); jumper.add(vTip);
    jumperG.add(part(zCyl(0.05, 0.08), M.dark).translateX(piv.x).translateY(piv.y));
    const spring = part(new THREE.TorusGeometry(0.09, 0.012, 6, 24, Math.PI * 1.4), M.dark); spring.position.copy(piv); spring.rotation.z = jumper.rotation.z + 0.6; jumperG.add(spring);
    // turn the cone so it points along -radial (into the gap)
    const inward = new THREE.Vector3(-Math.cos(ja), -Math.sin(ja), 0);
    const local = inward.clone().applyAxisAngle(new THREE.Vector3(0, 0, 1), -jumper.rotation.z);
    vTip.rotation.z = Math.atan2(local.y, local.x) + Math.PI / 2;
    vTip.position.addScaledVector(local, -0.03);

    // ---- dial mask: covers the top half, with the window and its two humps ----
    const dialG = new THREE.Group(); dialG.position.set(0, OY, 0.08); root.add(dialG);
    const outer = new THREE.Shape(); outer.absarc(0, 0, 1.26, 0, Math.PI * 2, false);
    for (const [a0, a1] of [[-78, -18], [200, 258]]) {               // cut-aways: show the teeth, the finger and the jumper
      const cut = new THREE.Path(); cut.absarc(0, 0, 1.19, a0 * D2R, a1 * D2R, false); cut.absarc(0, 0, 0.97, a1 * D2R, a0 * D2R, true); outer.holes.push(cut);
    }
    const RW = RM + MR + 0.02, win = new THREE.Path();
    win.moveTo(-RW, 0); win.lineTo(-(RM + MR), 0);
    win.absarc(-RM, 0, MR, Math.PI, 0, true);
    win.lineTo(RM - MR, 0);
    win.absarc(RM, 0, MR, Math.PI, 0, true);
    win.lineTo(RW, 0);
    win.absarc(0, 0, RW, 0, Math.PI, false);
    outer.holes.push(win);
    const mask = part(new THREE.ExtrudeGeometry(outer, { depth: 0.03, bevelEnabled: false, curveSegments: 40 }), toon('#eef1f5'));
    dialG.add(mask);
    for (const x of [-RM, RM]) { const hm = part(new THREE.RingGeometry(MR - 0.005, MR + 0.005, 40, 1, 0, Math.PI), M.dark); hm.position.set(x, 0, 0.032); dialG.add(hm); }

    const J0 = Math.atan2(tip.y - piv.y, tip.x - piv.x);
    const perp = new THREE.Vector3(-(tip.y - piv.y), tip.x - piv.x, 0);           // tip motion for a CCW turn of the arm
    const JS = Math.sign(perp.dot(new THREE.Vector3(Math.cos(ja), Math.sin(ja), 0))); // turn so the tip moves outwards
    function pose(theta) {
      const st = steps(theta);
      moonDisc.rotation.z = -st * P * D2R;
      day.rotation.z = (CA + 180 + mod(theta, DAY) - 180) * D2R;
      const s = st - Math.floor(st), lift = (RT - RR) * (1 - Math.abs(1 - 2 * s));
      jumper.rotation.z = J0 + JS * lift / LJ;
      state.mech.age = age(theta); state.mech.pushes = Math.floor(st);
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'dial') dialG.visible = on; if (key === 'jumper') jumperG.visible = on; },
      callouts: [
        { n: 1, name: 'Moon disc (59 teeth)', at: (v) => v.set(1.08 * Math.cos(-35 * D2R), OY + 1.08 * Math.sin(-35 * D2R), 0.03) },
        { n: 2, name: 'Moon', at: (v) => moonDisc.localToWorld(v.set(-RM, 0, 0.04)) },
        { n: 3, name: 'Window', at: (v) => v.set(0, OY + 0.75, 0.1) },
        { n: 4, name: 'Hump', at: (v) => v.set(-RM, OY + MR * 0.7, 0.11) },
        { n: 5, name: 'Day wheel (1 turn a day)', at: (v) => day.localToWorld(v.set(-0.2, -0.15, 0.03)) },
        { n: 6, name: 'Finger', at: (v) => pin.localToWorld(v.set(0, 0, 0.06)) },
        { n: 7, name: 'Jumper spring', at: (v) => jumper.localToWorld(v.set(LJ * 0.4, -0.02, 0.03)) },
        { n: 8, name: 'Dial (cut away)', at: (v) => v.set(0.85, OY + 0.85, 0.11) },
      ],
      readouts: [
        { label: 'Moon age', value: ({ s }) => `${(s.mech.age ?? 0).toFixed(1)} days` },
        { label: 'Moon', value: ({ s }) => { const a = s.mech.age ?? 0; return a < 1.5 || a > 28 ? 'new' : Math.abs(a - 14.75) < 1.5 ? { text: 'full', cls: 'on' } : a < 14.75 ? 'waxing' : 'waning'; } },
        { label: 'Pushes', value: ({ s }) => `${s.mech.pushes ?? 0}` },
        { label: 'Teeth', value: () => '59 for 2 moons' },
      ],
    };
  },
};
