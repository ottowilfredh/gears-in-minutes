/* =========================================================================
   MOTION WORKS: the little gear train behind a clock dial that makes the
   hour hand turn 12 times slower than the minute hand, on the same centre.
   Cannon pinion 10 (carries the minute hand) drives minute wheel 30 (1/3).
   Minute pinion 8 (fixed to the minute wheel) drives hour wheel 32 (1/4).
   1/3 x 1/4 = 1/12. Both pairs share one centre distance: 10+30 = 8+32 = 40
   teeth, so the hour wheel sits on a tube right over the cannon pinion.
   theta = minute hand angle in degrees (360 = one hour). Cycle = 12 hours.
   Gears turn in the XY plane (axes along Z), dial towards +Z (the viewer).
   ========================================================================= */
import { HUES, D2R, mod, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const MODL = 0.05, W = 0.1;
const Z = { cannon: 10, mwheel: 30, mpinion: 8, hour: 32 };
const CD = (MODL * (Z.cannon + Z.mwheel)) / 2;          // 1.0, same for both pairs
const CY = 0.5, MY = CY - CD;                           // centre arbor and minute wheel arbor (minute wheel below)
const ZL = { plate: -0.42, cannon: -0.2, front: -0.04, dial: 0.2, hourHand: 0.27, minHand: 0.33 };
const H = 360, CYC = 12 * H;
const C = { one: HUES.blue, two: HUES.ochre, three: HUES.red };
const phaseOf = (phi) => (phi < 4 * H ? 0 : phi < 8 * H ? 1 : 2);
const clock = (theta) => {
  const m = mod(theta, CYC) / H, h = Math.floor(m), mm = Math.floor((m - h) * 60 + 1e-6);
  return `${h === 0 ? 12 : h}:${String(mm).padStart(2, '0')}`;
};

export default {
  id: 'motionworks',
  meta: {
    pageTitle: 'How Clock Motion Works Turn the Hour Hand',
    fig: 'Fig. 26',
    caption: 'Clock motion works · cannon pinion 10 · minute wheel 30 · pinion 8 · hour wheel 32',
    title: 'Why the hour hand <em>turns 12 times slower</em>',
    lede: 'Two tiny gear pairs behind the dial slow the minute hand down twelve times and bring it back to the very same centre.',
    titleBlock: { title: 'Motion works', dwg: 'CLK-26-4320' },
    alt: 'Interactive 3D clock motion works with cannon pinion, minute wheel and hour wheel',
    layout: 'figure',
  },
  cycle: CYC,
  start: 3030.2,
  phases: [
    { name: 'Minute wheel', nick: 'third', list: '1 : 3', short: 'FIRST PAIR', key: 'Three times slower', color: C.one,
      text: 'The minute hand sits on the cannon pinion, which has 10 teeth. It turns the 30 tooth minute wheel, so the minute wheel goes round three times slower, the other way.' },
    { name: 'Hour wheel', nick: 'quarter', list: '1 : 4', short: 'SECOND PAIR', key: 'Four times slower', color: C.two,
      text: 'A small 8 tooth pinion is fixed to the minute wheel. It drives the 32 tooth hour wheel, four times slower again. Three times four is twelve: one hour hand turn for every twelve of the minute hand.' },
    { name: 'One centre', nick: 'centre', list: 'Centre', short: 'SAME CENTRE', key: '10 + 30 = 8 + 32', color: C.three,
      text: 'The hour wheel rides on a tube around the cannon pinion, so both hands turn on one centre. That only works because both pairs are spaced alike: 10 plus 30 teeth, and 8 plus 32.' },
  ],
  bounds: () => [0, 4 * H, 8 * H],
  instances: { count: 1, label: 'Clock', short: 'Clock', offset: [0] },
  driver: {
    inputLabel: 'Clock speed',
    inputHint: 'How many clock hours pass per real minute. A real clock runs at 1.',
    input: 0.16,
    target: (x) => 60 + 540 * x,
    inputFormat: (x) => `${(60 + 540 * x).toFixed(0)} h per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [6, 2, 1],
  speed: 6,
  gauge: { max: 600, red: 601, minor: 20, major: 100, tick: (v) => v / 100, label: 'Hours/min x100', unit: 'h/min', value: (s) => s.rate, readout: (v) => v.toFixed(0) },
  plot: { label: 'Hour hand vs minute hand turns', x: (phi) => phi / CYC, y: (phi) => phi / 12, yUnit: 'deg', xTicks: ['12:00', 'minute hand turns', '12:00'], yMin: 360 },
  chart: { label: 'Cycle chart', note: 'Twelve turns of the minute hand, one turn of the hour hand. Same centre, two gear pairs.', markers: [{ at: 4 * H, kind: 'tick' }, { at: 8 * H, kind: 'tick' }] },
  layers: [{ key: 'dial', label: 'Dial', on: true }, { key: 'plate', label: 'Plate', on: true }],
  view: PORTRAIT
    ? { target: [0.05, -0.05, 0], dir: [3.2, 1.7, 5.2], radius: 1.75, radiusFigure: 1.75, radiusCompact: 1.7, minDist: 4, maxDist: 30,
        box: [[-1.5, -1.45, -0.5], [1.5, 2.05, 0.4]] }
    : { target: [0.05, -0.05, 0], dir: [2.0, 1.1, 6.0], radius: 2.1, radiusFigure: 2.1, radiusCompact: 2.3, minDist: 4, maxDist: 30,
        box: [[-1.6, -1.45, -0.5], [1.6, 2.05, 0.4]] },
  compactCallouts: [1, 2, 3, 4, 5, 6, 7],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon } = kit;
    const root = new THREE.Group(); scene.add(root);
    const zCyl = (r, len, seg = 28) => new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2);
    const tooth = (a, z) => { const u = Math.abs(mod((a / (2 * Math.PI)) * z + 0.5, 1) - 0.5); return 1 - smooth(0.13, 0.3, u); };
    const red = toon(HUES.red);
    // spur gear with its axis along Z, a tooth centred on local angle 0 (+X)
    const gear = (z, hole = 0.05, w = W) => {
      const R = (z * MODL) / 2, s = new THREE.Shape(), K = z * 20;
      for (let k = 0; k <= K; k++) { const a = (k / K) * Math.PI * 2, r = R - 1.2 * MODL + 2.2 * MODL * tooth(a, z); k ? s.lineTo(r * Math.cos(a), r * Math.sin(a)) : s.moveTo(r * Math.cos(a), r * Math.sin(a)); }
      if (hole) s.holes.push(new THREE.Path().absarc(0, 0, hole, 0, Math.PI * 2, true));
      return new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2);
    };
    const spokes = (grp, rIn, rOut, z, n = 4) => {     // cut-out look: dark spokes drawn on the face
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2, b = part(new THREE.BoxGeometry(rOut - rIn, 0.05, 0.012), M.dark);
        b.position.set(Math.cos(a) * (rIn + rOut) / 2, Math.sin(a) * (rIn + rOut) / 2, z); b.rotation.z = a; grp.add(b);
      }
    };
    const mark = (grp, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.025, 0.015), red); m.position.set(x, y, z); grp.add(m); return m; };

    // ---- movement plate (ghost) and the two arbors ----
    const plateG = new THREE.Group(); root.add(plateG);
    const plate = ghost(new THREE.BoxGeometry(2.6, 3.1, 0.06)); plate.position.set(0, 0.25, ZL.plate); plateG.add(plate);
    const mStud = part(zCyl(0.05, 0.4).translate(0, 0, (ZL.plate + ZL.front + 0.05) / 2), M.dark); mStud.position.set(0, MY, 0); root.add(mStud);

    // ---- centre: arbor + cannon pinion (10) + minute hand ----
    const cannonMat = toon('#eef1f5');
    const cannon = new THREE.Group(); cannon.position.set(0, CY, 0); root.add(cannon);
    cannon.add(part(zCyl(0.035, ZL.minHand - ZL.plate + 0.06).translate(0, 0, (ZL.minHand + ZL.plate) / 2), M.dark));
    cannon.add(part(gear(Z.cannon, 0.03).translate(0, 0, ZL.cannon), cannonMat));
    cannon.add(part(zCyl(0.07, ZL.minHand - ZL.cannon - 0.02).translate(0, 0, (ZL.minHand + ZL.cannon) / 2 - 0.01), M.steel));   // the cannon tube
    const minHand = new THREE.Group(); minHand.position.z = ZL.minHand; cannon.add(minHand);
    const mh = new THREE.Shape(); mh.moveTo(-0.22, -0.035); mh.lineTo(1.18, -0.012); mh.lineTo(1.3, 0); mh.lineTo(1.18, 0.012); mh.lineTo(-0.22, 0.035); mh.lineTo(-0.22, -0.035);
    minHand.add(part(new THREE.ExtrudeGeometry(mh, { depth: 0.025, bevelEnabled: false }).translate(0, 0, -0.0125).rotateZ(Math.PI / 2), toon('#5d6878')));
    minHand.add(part(zCyl(0.06, 0.04), M.dark));

    // ---- minute wheel (30) + minute pinion (8) on one arbor below ----
    const mwMat = toon('#eef1f5'), mpMat = toon('#eef1f5');
    const mwheel = new THREE.Group(); mwheel.position.set(0, MY, 0); root.add(mwheel);
    mwheel.add(part(gear(Z.mwheel, 0.06).translate(0, 0, ZL.cannon), mwMat));
    const mp = part(gear(Z.mpinion, 0.06, W).translate(0, 0, ZL.front), mpMat); mp.rotation.z = 16.5 * D2R; mwheel.add(mp);
    mwheel.add(part(zCyl(0.09, ZL.front - ZL.cannon).translate(0, 0, (ZL.front + ZL.cannon) / 2), M.steel));
    mark(mwheel, 0.5, 0, ZL.cannon + W / 2 + 0.012);

    // ---- hour wheel (32) on a tube over the cannon tube + hour hand ----
    const hwMat = toon('#dbe6f5', { transparent: true, opacity: 0.4, depthWrite: false });
    const hour = new THREE.Group(); hour.position.set(0, CY, 0); root.add(hour);
    const hg = gear(Z.hour, 0.08).translate(0, 0, ZL.front);
    hour.add(new THREE.Mesh(hg, hwMat));
    hour.add(new THREE.LineSegments(new THREE.EdgesGeometry(hg, 30), new THREE.LineBasicMaterial({ color: '#161b26' })));
    hour.add(part(zCyl(0.1, ZL.hourHand - ZL.front).translate(0, 0, (ZL.hourHand + ZL.front) / 2), M.valve));   // the hour pipe
    const hourHand = new THREE.Group(); hourHand.position.z = ZL.hourHand; hour.add(hourHand);
    const hh = new THREE.Shape(); hh.moveTo(-0.16, -0.05); hh.lineTo(0.7, -0.03); hh.lineTo(0.82, 0); hh.lineTo(0.7, 0.03); hh.lineTo(-0.16, 0.05); hh.lineTo(-0.16, -0.05);
    hourHand.add(part(new THREE.ExtrudeGeometry(hh, { depth: 0.025, bevelEnabled: false }).translate(0, 0, -0.0125).rotateZ(Math.PI / 2), toon('#7b8494')));
    mark(hour, 0.62, 0, ZL.front + W / 2 + 0.012);

    // ---- dial (ghost) with hour marks ----
    const dialG = new THREE.Group(); dialG.position.set(0, CY, ZL.dial); root.add(dialG);
    const ds = new THREE.Shape(); ds.absarc(0, 0, 1.42, 0, Math.PI * 2, false); ds.holes.push(new THREE.Path().absarc(0, 0, 0.14, 0, Math.PI * 2, true));
    dialG.add(ghost(new THREE.ExtrudeGeometry(ds, { depth: 0.02, bevelEnabled: false, curveSegments: 64 })));
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2, big = k % 3 === 0;
      const t = part(new THREE.BoxGeometry(big ? 0.05 : 0.03, big ? 0.2 : 0.12, 0.012), M.dark);
      t.position.set(Math.sin(a) * (1.3 - (big ? 0.1 : 0.06)), Math.cos(a) * (1.3 - (big ? 0.1 : 0.06)), 0.03); t.rotation.z = -a; dialG.add(t);
    }

    const base = new THREE.Color('#eef1f5'), baseH = new THREE.Color('#dbe6f5');
    const cOne = new THREE.Color(C.one), cTwo = new THREE.Color(C.two), cThree = new THREE.Color(C.three);
    function pose(theta) {
      const phi = mod(theta, CYC), ph = phaseOf(phi), lp = phi - ph * 4 * H;
      const on = smooth(0, 300, lp) * (1 - smooth(4 * H - 300, 4 * H, lp));
      cannon.rotation.z = -theta * D2R;
      mwheel.rotation.z = (theta / 3 + 6) * D2R;
      hour.rotation.z = (-theta / 12) * D2R;
      cannonMat.color.copy(base).lerp(cOne, ph === 0 ? 0.6 * on : 0);
      mwMat.color.copy(base).lerp(cOne, ph === 0 ? 0.6 * on : 0);
      mpMat.color.copy(base).lerp(cTwo, ph === 1 ? 0.6 * on : 0);
      hwMat.color.copy(baseH).lerp(ph === 1 ? cTwo : cThree, ph === 1 ? 0.6 * on : ph === 2 ? 0.45 * on : 0);
      if (ph === 2) cannonMat.color.copy(base).lerp(cThree, 0.45 * on);
      state.mech.theta = theta;
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'dial') dialG.visible = on; if (key === 'plate') plateG.visible = on; },
      callouts: [
        { n: 1, name: 'Minute hand', at: (v) => minHand.localToWorld(v.set(0, 0.95, 0.02)) },
        { n: 2, name: 'Hour hand', at: (v) => hourHand.localToWorld(v.set(0, 0.55, 0.02)) },
        { n: 3, name: 'Cannon pinion (10)', at: (v) => cannon.localToWorld(v.set(0.2, 0.0, ZL.cannon)) },
        { n: 4, name: 'Minute wheel (30)', at: (v) => mwheel.localToWorld(v.set(-0.55, -0.35, ZL.cannon)) },
        { n: 5, name: 'Minute pinion (8)', at: (v) => v.set(0.16, MY + 0.1, ZL.front + 0.05) },
        { n: 6, name: 'Hour wheel (32)', at: (v) => hour.localToWorld(v.set(0.55, 0.45, ZL.front)) },
        { n: 7, name: 'Hour pipe', at: (v) => v.set(0.1, CY - 0.02, (ZL.front + ZL.hourHand) / 2) },
        { n: 8, name: 'Dial', at: (v) => v.set(-1.0, CY + 0.95, ZL.dial) },
      ],
      readouts: [
        { label: 'Time', value: ({ s }) => clock(s.mech.theta ?? 0) },
        { label: 'Minute wheel', value: () => '1/3 speed' },
        { label: 'Hour hand', value: () => '1/12 speed' },
        { label: 'Hour turns', value: ({ phi }) => ({ text: `${(phi / CYC).toFixed(2)}`, cls: phi > CYC - 200 ? 'on' : '' }) },
      ],
    };
  },
};
