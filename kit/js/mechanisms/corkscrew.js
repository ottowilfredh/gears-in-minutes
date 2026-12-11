/* =========================================================================
   WINGED CORKSCREW. A bell sits on the bottle's lip. Through it runs a stem
   with ring-shaped teeth (so it can turn freely) and a spiral worm at the
   bottom. Two wings pivot on the collar; each ends in a small gear that
   meshes with the stem's rings, like a rack and pinion. Turning the handle
   screws the worm about 5 turns into the cork; the sinking stem turns the
   gears and lifts the wings. Pushing the wings down drives the stem back up
   and the cork comes with it. Leverage = wing length / gear radius (~3.5).
   Y up, bottle lip at y = 0, wings swing in the XY plane.
   beta: wing angle from hanging straight down (0) towards straight up (180).
   Cycle 360: 0..120 twist, 120..240 press, 240..360 out.
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const TRAVEL = 0.6, WL = 0.55, TURNS = 5;               // stem travel, worm length, worm turns
const PITCH = WL / TURNS;
const RP = TRAVEL / ((150 * Math.PI) / 180);             // pinion radius so the wings swing 150 deg
const PX = 0.05 + RP, PY = 0.78;                          // pinion centre
const WING = 0.8, LEV = WING / RP;
const YS0 = 0.13 + WL, CORK = 0.55;                       // stem origin (worm top) at rest, cork length
const C = { twist: HUES.blue, press: HUES.red, out: HUES.ochre };

// stem lowered: 0 at rest, TRAVEL with the worm fully in the cork
const lowOf = (phi) => { const p = mod(phi, 360); return p < 120 ? TRAVEL * smooth(8, 112, p) : p < 240 ? TRAVEL * (1 - smooth(128, 232, p)) : 0; };
const liftOf = (phi) => { const p = mod(phi, 360); return p < 240 ? 0 : 0.32 * smooth(250, 290, p) * (1 - smooth(330, 356, p)); };
const twistOf = (phi) => { const p = mod(phi, 360); return p < 120 ? (lowOf(phi) / PITCH) * 360 : TURNS * 360 * 1.09 * (p >= 240 ? 1 - smooth(300, 330, p) : 1); };
const corkOf = (phi) => { const p = mod(phi, 360); return p < 120 ? 0 : p < 240 ? TRAVEL - lowOf(phi) : TRAVEL; };   // cork raised
const betaOf = (phi) => 15 + (lowOf(phi) / TRAVEL) * 150;

export default {
  id: 'corkscrew',
  meta: {
    pageTitle: 'How a Winged Corkscrew Works',
    fig: 'Fig. 41',
    caption: 'Winged corkscrew · worm · rack and pinion wings',
    title: 'How a winged corkscrew <em>pulls a cork for you</em>',
    lede: 'The wings are levers with gears on their ends. Screw the worm in and they rise. Push them down and the cork comes out.',
    titleBlock: { title: 'Winged corkscrew', dwg: 'KIT-41-360' },
    alt: 'Interactive 3D winged corkscrew with handle, worm, toothed stem, two wings with gears, bell, cork and bottle neck',
    layout: 'figure',
  },
  cycle: 360,
  start: 283.5,
  phases: [
    { name: 'Twist', nick: 'twist', list: 'Twist', short: 'TWIST', key: 'Worm in, wings rise', color: C.twist,
      text: 'Turn the handle and the spiral worm screws about five turns down into the cork. As the stem sinks, its ring-shaped teeth turn a small gear on each wing, so the wings rise.' },
    { name: 'Press', nick: 'press', list: 'Press', short: 'PRESS', key: 'Wings drive the stem up', color: C.press,
      text: 'Push the wings down. Now their gears drive the stem back up, and the worm drags the cork with it. Each wing is a lever, so you lift with about three times the force of your push.' },
    { name: 'Out', nick: 'out', list: 'Out', short: 'OUT', key: 'Cork comes free', color: C.out,
      text: 'The cork slides free of the neck. Lift the corkscrew away, twist the cork off the worm, and the wings hang down ready for the next bottle.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Corkscrew', short: 'Corkscrew', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'Bottles opened per minute.',
    input: 0.11,
    target: (x) => 2 + 18 * x,
    inputFormat: (x) => `${(2 + 18 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [2, 1, 0.5],
  speed: 2,
  gauge: { max: 50, red: 51, minor: 1, major: 10, label: 'Cork out', unit: 'mm', value: (s) => s.mech.cork ?? 0, readout: (v) => v.toFixed(0) },
  plot: { label: 'Wing angle vs cycle', x: (phi) => phi / 360, y: (phi) => betaOf(phi), yUnit: 'deg', xTicks: ['rest', 'cycle', 'rest'], yMin: 180 },
  chart: { label: 'Cycle chart', note: 'Wings up means the worm is in. Wings down means the cork is out.', markers: [] },
  layers: [{ key: 'glass', label: 'Bottle', on: true }],
  view: PORTRAIT
    ? { target: [0, 0.55, 0], dir: [0.9, 0.7, 3.2], radius: 1.32, radiusFigure: 1.32, radiusCompact: 1.32, minDist: 3, maxDist: 30,
        box: [[-1.1, -0.85, -0.3], [1.1, 2.05, 0.3]] }
    : { target: [0, 0.6, 0], dir: [0.9, 0.7, 3.2], radius: 1.5, radiusFigure: 1.5, radiusCompact: 1.55, minDist: 3, maxDist: 30,
        box: [[-1.1, -0.85, -0.3], [1.1, 2.05, 0.3]] },
  compactCallouts: [1, 2, 3, 4, 5, 6],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon, gearGeometry } = kit;
    const root = new THREE.Group(); scene.add(root);

    // ---- bottle neck (glass) and cork ----
    const glass = new THREE.Group(); root.add(glass);
    const gMat = toon('#9fd0b0', { transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide });
    glass.add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.85, 40, 1, true).translate(0, -0.425, 0), gMat));
    glass.add(ghost(new THREE.CylinderGeometry(0.16, 0.2, 0.85, 20, 1, true).translate(0, -0.425, 0)));
    glass.add(part(new THREE.TorusGeometry(0.17, 0.025, 10, 40).rotateX(Math.PI / 2).translate(0, -0.03, 0), toon('#bfe0c9'), { outline: false }));
    const corkMat = toon('#e2c08d', { transparent: true, opacity: 0.6, depthWrite: false });
    const cork = part(new THREE.CylinderGeometry(0.125, 0.125, CORK, 32).translate(0, -CORK / 2, 0), corkMat);
    root.add(cork);

    // ---- the tool: bell, collar, stem with ring teeth, handle, worm, wings ----
    const tool = new THREE.Group(); root.add(tool);
    const bodyMat = toon('#c3ccd8', { transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide });
    tool.add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.62, 32, 1, true).translate(0, 0.31, 0), bodyMat));
    tool.add(ghost(new THREE.CylinderGeometry(0.15, 0.2, 0.62, 16, 1, true).translate(0, 0.31, 0)));
    tool.add(part(new THREE.BoxGeometry(2 * PX + 0.16, 0.06, 0.16).translate(0, PY - RP - 0.06, 0), toon('#dfe4ec')));   // collar
    tool.add(ghost(new THREE.BoxGeometry(2 * PX + 0.16, 2 * RP + 0.1, 0.12).translate(0, PY, 0)));

    const stem = new THREE.Group(); tool.add(stem);
    const stemMat = toon('#dfe4ec');
    stem.add(part(new THREE.CylinderGeometry(0.035, 0.035, 0.95, 16).translate(0, 0.475, 0), stemMat));
    for (let k = 0; k < 16; k++) stem.add(part(new THREE.CylinderGeometry(0.05, 0.05, 0.022, 20).translate(0, 0.07 + k * 0.052, 0), stemMat, { outline: false }));
    const spin = new THREE.Group(); stem.add(spin);
    const handleMat = toon('#e3e8ef');
    spin.add(part(new THREE.BoxGeometry(0.6, 0.07, 0.09).translate(0, 1.0, 0), handleMat));
    spin.add(part(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 16).translate(0, 0.98, 0), handleMat));
    const wormPts = [];
    for (let k = 0; k <= TURNS * 24; k++) { const a = (k / 24) * Math.PI * 2, y = -(k / (TURNS * 24)) * WL; wormPts.push(new THREE.Vector3(0.05 * Math.cos(a), y, 0.05 * Math.sin(a))); }
    const wormMat = toon('#c3ccd8');
    spin.add(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wormPts), TURNS * 48, 0.013, 6), wormMat, { edges: 0 }));

    const wingMat = toon('#e3e8ef'), gearMat = toon('#c3ccd8');
    const wings = [-1, 1].map((sx) => {
      const g = new THREE.Group(); g.position.set(sx * PX, PY, 0); tool.add(g);
      g.add(part(gearGeometry(RP, 9, 0.06, 0.15, 0.04).translate(0, 0, -0.03), gearMat));
      g.add(part(new THREE.BoxGeometry(0.08, WING, 0.05).translate(0, -WING / 2 - 0.05, 0.05), wingMat));
      g.add(part(new THREE.SphereGeometry(0.065, 16, 12).translate(0, -WING - 0.05, 0.05), wingMat));
      return { g, sx };
    });

    const corkBase = new THREE.Color('#e2c08d'), wBase = new THREE.Color('#e3e8ef'), hBase = new THREE.Color('#e3e8ef'), wmBase = new THREE.Color('#c3ccd8');
    const cT = new THREE.Color(C.twist), cP = new THREE.Color(C.press), cO = new THREE.Color(C.out);
    function pose(theta) {
      const phi = mod(theta, 360), low = lowOf(phi), lift = liftOf(phi), b = betaOf(phi) * D2R;
      const ph = phi < 120 ? 0 : phi < 240 ? 1 : 2, lp = phi - ph * 120, glow = smooth(0, 15, lp) * (1 - smooth(105, 120, lp));
      tool.position.y = lift;
      stem.position.y = YS0 - low;
      spin.rotation.y = -twistOf(phi) * D2R;
      wings.forEach(({ g, sx }) => { g.rotation.z = sx * b; });
      const cr = corkOf(phi);
      cork.position.y = cr + lift;
      const fresh = phi > 340;                      // a new cork for the next bottle
      cork.visible = !(phi > 344 && phi < 359.5);
      if (phi >= 359.5) cork.position.y = 0;
      handleMat.color.copy(hBase).lerp(cT, ph === 0 ? 0.5 * glow : 0);
      wormMat.color.copy(wmBase).lerp(cT, ph === 0 ? 0.5 * glow : 0);
      wingMat.color.copy(wBase).lerp(ph === 1 ? cP : cT, ph === 1 ? 0.5 * glow : ph === 0 ? 0.3 * glow : 0);
      corkMat.color.copy(corkBase).lerp(cO, ph === 2 ? 0.45 * glow : 0);
      state.mech.cork = Math.min(44, (cr / CORK) * 44); state.mech.beta = betaOf(phi); state.mech.turns = twistOf(phi) / 360;
      state.mech.fresh = fresh;
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'glass') glass.visible = on; },
      callouts: [
        { n: 1, name: 'Handle', at: (v) => spin.localToWorld(v.set(0.25, 1.03, 0.04)) },
        { n: 2, name: 'Wing', at: (v) => wings[1].g.localToWorld(v.set(0, -WING * 0.7, 0.08)) },
        { n: 3, name: 'Gear', at: (v) => wings[0].g.localToWorld(v.set(0, 0, 0.04)) },
        { n: 4, name: 'Toothed stem', at: (v) => stem.localToWorld(v.set(0.05, 0.85, 0.03)) },
        { n: 5, name: 'Worm', at: (v) => spin.localToWorld(v.set(0.05, -0.12, 0)) },
        { n: 6, name: 'Cork', at: (v) => cork.localToWorld(v.set(0.12, -0.2, 0.04)) },
        { n: 7, name: 'Bottle neck', at: (v) => v.set(0.19, -0.6, 0.06) },
      ],
      readouts: [
        { label: 'Handle', value: ({ s }) => `${(s.mech.turns ?? 0).toFixed(1)} turns` },
        { label: 'Wings', value: ({ s }) => `${Math.round(s.mech.beta ?? 0)} deg` },
        { label: 'Leverage', value: () => `${LEV.toFixed(1)} x` },
        { label: 'Cork', value: ({ s }) => ((s.mech.cork ?? 0) >= 43 ? { text: 'out', cls: 'on' } : `${Math.round(s.mech.cork ?? 0)} mm up`) },
      ],
    };
  },
};
