/* =========================================================================
   HYDRAULIC SCISSOR LIFT (two scissor stages, one cylinder). Each stage is
   two equal arms pinned at their middles. One end of every arm pair turns on
   a fixed pin, the other end rolls, so the X can open. A hydraulic cylinder
   between the base and a cross bar on the lowest arms pushes the X upright.
   The platform climbs about four times as far as the rod moves, so the rod
   must push at least 2.4 times the load, and over ten times the load at the
   bottom where the arms lie flat (virtual work, forceOf). A check valve in the power unit holds the oil; opening the
   lowering valve lets the load push the oil back to the tank.
   Side view in XY, two scissor sides at z = +-ZS, cylinder at z = 0.
   1 unit = 1 m. theta: arm angle from horizontal, 8 to 45 deg.
   Cycle 360: 0..120 raise, 120..240 hold, 240..360 lower.
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const L = 1.2, X0 = -0.6, Y0 = 0.17, ZS = 0.32, TLO = 8, THI = 45;
const BX = 0.75, BY = 0.17, F = 0.6, BARREL = 0.6, ROD = 0.6;   // cylinder base pin, attach fraction on the lower arm
const W = 3000;                                                  // load + platform, N
const C = { up: HUES.red, hold: HUES.blue, down: HUES.ochre };

const angOf = (phi) => { const p = mod(phi, 360); if (p < 120) return TLO + (THI - TLO) * smooth(8, 112, p); if (p < 240) return THI; return THI - (THI - TLO) * smooth(250, 350, p); };
const hOf = (t) => L * Math.sin(t * D2R), wOf = (t) => L * Math.cos(t * D2R);
const topOf = (t) => Y0 + 2 * hOf(t);
const attachOf = (t) => [X0 + F * wOf(t), Y0 + F * hOf(t)];
const cylLen = (t) => { const [x, y] = attachOf(t); return Math.hypot(x - BX, y - BY); };
const forceOf = (t) => { const e = 0.05; return W * (topOf(t + e) - topOf(t - e)) / (cylLen(t + e) - cylLen(t - e)); };  // virtual work
const GAIN = (topOf(THI) - topOf(TLO)) / (cylLen(THI) - cylLen(TLO));

export default {
  id: 'scissorlift',
  meta: {
    pageTitle: 'How a Scissor Lift Works',
    fig: 'Fig. 56',
    caption: 'Hydraulic scissor lift · two scissor stages · cylinder · rollers · lowering valve',
    title: 'How a scissor lift turns <em>a short push into a tall lift</em>',
    lede: 'A hydraulic cylinder opens a stack of X shaped arms. The platform climbs about four times as far as the rod moves, so the rod has to push several times harder than the load weighs.',
    titleBlock: { title: 'Scissor lift', dwg: 'KIT-56-360' },
    alt: 'Interactive 3D scissor lift with base, two scissor stages, centre pins, rollers, hydraulic cylinder, power unit and platform with a load',
    layout: 'figure',
  },
  cycle: 360,
  start: 267.21,
  phases: [
    { name: 'Raise', nick: 'raise', list: 'Raise', short: 'RAISE', key: 'Oil pushes the rod, the X stands up', color: C.up,
      text: 'The pump pushes oil into the cylinder and the rod slides out against the lowest arms. The X shapes stand up, and the platform climbs four times as far as the rod moves.' },
    { name: 'Hold', nick: 'hold', list: 'Hold', short: 'HOLD', key: 'Check valve traps the oil', color: C.hold,
      text: 'The pump stops and a one way valve traps the oil in the cylinder. The arms are locked open, so the platform stays up while you work.' },
    { name: 'Lower', nick: 'lower', list: 'Lower', short: 'LOWER', key: 'Weight pushes the oil home', color: C.down,
      text: 'Open the lowering valve and the weight of the platform squeezes the oil back to the tank. The rollers slide out and the X folds flat.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Lift', short: 'Lift', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'Lifts per minute.',
    input: 0.05,
    target: (x) => 3 + 27 * x,
    inputFormat: (x) => `${(3 + 27 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [2, 1, 0.5],
  speed: 2,
  gauge: { max: 2, red: 2.1, minor: 0.1, major: 0.5, label: 'Height', unit: 'm', value: (s) => s.mech.top ?? 0, readout: (v) => v.toFixed(2) },
  plot: { label: 'Platform height vs cycle', x: (phi) => phi / 360, y: (phi) => topOf(angOf(phi)), yUnit: 'm', xTicks: ['down', 'cycle', 'down'], yMin: 0 },
  chart: { label: 'Cycle chart', note: 'The rod pushes hardest at the bottom, where the arms are flattest.', markers: [] },
  layers: [{ key: 'unit', label: 'Power unit', on: true }],
  view: PORTRAIT
    ? { target: [0.05, 1.0, 0], dir: [1.3, 0.75, 3.0], radius: 1.2, radiusFigure: 1.2, radiusCompact: 1.2, minDist: 3, maxDist: 30,
        box: [[-0.95, 0, -0.45], [1.0, 2.3, 0.45]] }
    : { target: [0.05, 1.0, 0], dir: [1.3, 0.75, 3.0], radius: 1.25, radiusFigure: 1.25, radiusCompact: 1.35, minDist: 3, maxDist: 30,
        box: [[-0.95, 0, -0.45], [1.0, 2.3, 0.45]] },
  compactCallouts: [1, 2, 3, 4, 5, 6, 7],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon, stream } = kit;
    const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
    const root = new THREE.Group(); scene.add(root);
    const metal = toon('#dfe4ec');

    // ---- base frame ----
    root.add(part(new THREE.BoxGeometry(1.7, 0.08, 0.8).translate(0.05, 0.04, 0), metal));
    for (const z of [-ZS, ZS]) root.add(part(new THREE.BoxGeometry(0.1, 0.1, 0.06).translate(X0, Y0 - 0.06, z), metal));
    root.add(part(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 16).rotateZ(Math.PI / 2).translate(BX + 0.0, BY - 0.04, 0), M.dark));
    root.add(part(new THREE.BoxGeometry(0.12, 0.1, 0.16).translate(BX, BY - 0.05, 0), metal));

    // ---- scissor arms: 2 stages x 2 sides x 2 arms ----
    const armMat = toon('#e3e8ef');
    const arms = [];
    for (let k = 0; k < 2; k++) for (const z of [-ZS, ZS]) for (const kind of ['A', 'B']) {
      const m = part(new THREE.BoxGeometry(L + 0.06, 0.06, 0.04), armMat);
      root.add(m); arms.push({ m, k, z: z + (kind === 'A' ? -0.025 : 0.025), kind });
    }
    const pins = [];
    for (let k = 0; k < 2; k++) for (const z of [-ZS, ZS]) { const p = part(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 16).rotateX(Math.PI / 2), M.dark); root.add(p); pins.push({ p, k, z }); }
    const rollers = [];
    for (const top of [0, 1]) for (const z of [-ZS, ZS]) { const r = part(new THREE.CylinderGeometry(0.045, 0.045, 0.07, 20).rotateX(Math.PI / 2), M.rubber); root.add(r); rollers.push({ r, top, z }); }
    const bar = part(new THREE.CylinderGeometry(0.025, 0.025, 2 * ZS + 0.04, 16).rotateX(Math.PI / 2), M.dark); root.add(bar);

    // ---- platform with rails and a load ----
    const plat = new THREE.Group(); root.add(plat);
    plat.add(part(new THREE.BoxGeometry(1.7, 0.07, 0.8).translate(0.05, 0.035 + 0.06, 0), metal));
    for (const z of [-0.38, 0.38]) {
      plat.add(part(new THREE.BoxGeometry(1.6, 0.025, 0.025).translate(0.05, 0.55, z), metal));
      for (const x of [-0.7, 0.05, 0.8]) plat.add(part(new THREE.BoxGeometry(0.025, 0.45, 0.025).translate(x, 0.33, z), metal));
    }
    const loadMat = toon('#eef1f5');
    plat.add(part(new THREE.BoxGeometry(0.45, 0.35, 0.4).translate(-0.3, 0.3, 0), loadMat));

    // ---- hydraulic cylinder ----
    const cyl = new THREE.Group(); root.add(cyl);
    const barrelMat = toon('#c3ccd8');
    cyl.add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, BARREL, 32, 1, true).rotateZ(-Math.PI / 2).translate(BARREL / 2, 0, 0), M.glass));
    cyl.add(ghost(new THREE.CylinderGeometry(0.07, 0.07, BARREL, 32, 1, true).rotateZ(-Math.PI / 2).translate(BARREL / 2, 0, 0)));
    cyl.add(part(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 32).rotateZ(-Math.PI / 2).translate(0.02, 0, 0), barrelMat));
    cyl.add(part(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 32).rotateZ(-Math.PI / 2).translate(BARREL - 0.02, 0, 0), barrelMat));
    const oilMat = toon('#f0c66e', { transparent: true, opacity: 0.55, depthWrite: false });
    const oil = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 1, 24).rotateZ(-Math.PI / 2).translate(0.5, 0, 0), oilMat); cyl.add(oil);
    const rodG = new THREE.Group(); cyl.add(rodG);
    const rodMat = toon('#dde3ec');
    rodG.add(part(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 24).rotateZ(-Math.PI / 2).translate(0.02, 0, 0), rodMat));
    rodG.add(part(new THREE.CylinderGeometry(0.03, 0.03, ROD, 20).rotateZ(-Math.PI / 2).translate(ROD / 2, 0, 0), rodMat));

    // ---- power unit (tank, pump, valves) and hose ----
    const unit = new THREE.Group(); root.add(unit);
    unit.add(ghost(new THREE.BoxGeometry(0.3, 0.26, 0.3).translate(0.62, 0.21, -0.25)));
    unit.add(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.28).translate(0.62, 0.15, -0.25), toon('#f0c66e', { transparent: true, opacity: 0.35, depthWrite: false })));
    unit.add(part(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 20).translate(0.62, 0.42, -0.25), metal));
    const hoseCv = new THREE.CatmullRomCurve3([V(0.62, 0.3, -0.1), V(0.7, 0.24, -0.05), V(BX - 0.02, BY, 0)]);
    unit.add(new THREE.Mesh(new THREE.TubeGeometry(hoseCv, 20, 0.02, 10, false), M.glass));
    const sUp = stream([V(0.62, 0.15, -0.25), V(0.62, 0.3, -0.12), V(0.7, 0.24, -0.05), V(BX - 0.02, BY, 0)], C.up, { count: 16, size: 6, parent: unit });
    const sDn = stream([V(BX - 0.02, BY, 0), V(0.7, 0.24, -0.05), V(0.62, 0.3, -0.12), V(0.62, 0.15, -0.25)], C.down, { count: 16, size: 6, parent: unit });

    const aBase = new THREE.Color('#e3e8ef'), rBase = new THREE.Color('#dde3ec'), oBase = new THREE.Color('#f0c66e');
    const cU = new THREE.Color(C.up), cH = new THREE.Color(C.hold), cD = new THREE.Color(C.down);
    let last = state.theta, lastL = cylLen(angOf(state.theta));
    function pose(theta, dt, s) {
      const phi = mod(theta, 360), t = angOf(phi), h = hOf(t), w = wOf(t), a = t * D2R;
      const ph = phi < 120 ? 0 : phi < 240 ? 1 : 2, lp = phi - ph * 120, glow = smooth(0, 12, lp) * (1 - smooth(108, 120, lp));
      for (const { m, k, z, kind } of arms) {
        m.position.set(X0 + w / 2, Y0 + k * h + h / 2, z);
        m.rotation.z = kind === 'A' ? a : Math.PI - a;
      }
      for (const { p, k, z } of pins) p.position.set(X0 + w / 2, Y0 + k * h + h / 2, z);
      for (const { r, top, z } of rollers) r.position.set(X0 + w, top ? Y0 + 2 * h : Y0, z + (top ? 0.025 : -0.025));
      plat.position.y = Y0 + 2 * h;
      const [ax, ay] = attachOf(t), len = Math.hypot(ax - BX, ay - BY);
      bar.position.set(ax, ay, 0);
      cyl.position.set(BX, BY, 0); cyl.rotation.z = Math.atan2(ay - BY, ax - BX);
      const pist = len - ROD;
      rodG.position.x = pist;
      oil.scale.x = Math.max(0.01, pist); oil.position.x = 0;
      const d = theta - last; last = theta;
      const dl = len - lastL; lastL = len;
      if (Math.abs(d) < 180) { sUp.advance(Math.max(0, dl) * 3); sDn.advance(Math.max(0, -dl) * 3); }
      sUp.mat.opacity = ph === 0 && phi > 8 && phi < 112 ? 0.95 : 0; sDn.mat.opacity = ph === 2 && phi > 250 && phi < 350 ? 0.95 : 0;
      armMat.color.copy(aBase).lerp(ph === 0 ? cU : cD, ph === 1 ? 0 : 0.2 * glow);
      rodMat.color.copy(rBase).lerp(ph === 0 ? cU : ph === 1 ? cH : cD, 0.5 * glow);
      oilMat.color.copy(oBase).lerp(ph === 0 ? cU : ph === 1 ? cH : cD, 0.35 * glow);
      s.mech.top = topOf(t); s.mech.rod = len - cylLen(TLO); s.mech.force = forceOf(t); s.mech.t = t;
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'unit') unit.visible = on; },
      callouts: [
        { n: 1, name: 'Platform', at: (v) => plat.localToWorld(v.set(0.75, 0.1, 0.38)) },
        { n: 2, name: 'Scissor arms', at: (v) => { const t = angOf(state.theta); return v.set(X0 + wOf(t) * 0.25, Y0 + hOf(t) * 1.75, ZS + 0.03); } },
        { n: 3, name: 'Centre pin', at: (v) => { const t = angOf(state.theta); return v.set(X0 + wOf(t) / 2, Y0 + hOf(t) * 0.5, ZS + 0.05); } },
        { n: 4, name: 'Roller', at: (v) => { const t = angOf(state.theta); return v.set(X0 + wOf(t), Y0, ZS + 0.04); } },
        { n: 5, name: 'Cylinder', at: (v) => cyl.localToWorld(v.set(0.25, 0.07, 0)) },
        { n: 6, name: 'Piston rod', at: (v) => rodG.localToWorld(v.set(ROD * 0.6, 0.03, 0)) },
        { n: 7, name: 'Power unit', at: (v) => v.set(0.62, 0.34, -0.1) },
        { n: 8, name: 'Fixed pin', at: (v) => v.set(X0, Y0, ZS + 0.05) },
      ],
      readouts: [
        { label: 'Height', value: ({ s }) => `${(s.mech.top ?? 0).toFixed(2)} m` },
        { label: 'Rod out', value: ({ s }) => `${Math.round((s.mech.rod ?? 0) * 100)} cm` },
        { label: 'Rod push', value: ({ s }) => { const f = s.mech.force ?? 0; const t = `${(f / 1000).toFixed(1)} kN`; return f > 12000 ? { text: t, cls: 'hot' } : t; } },
        { label: 'Lift gain', value: () => `${GAIN.toFixed(1)} x` },
      ],
    };
  },
};
