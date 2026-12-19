/* =========================================================================
   HYDRAULIC BOTTLE JACK. A small pump piston and a big ram share one pocket
   of oil. Lifting the handle pulls the pump piston up and sucks oil from the
   tank through an inlet check valve. Pushing the handle down forces that oil
   through an outlet check valve under the ram. The ram has 4 times the area
   of the pump piston (40 mm vs 20 mm bore), and the handle gives 4 times
   leverage, so the hand's push comes out 16 times bigger. The ram rises a
   quarter of the pump stroke per stroke. When pumping stops both check valves
   are shut and the trapped oil holds the load. Turning the release screw opens
   a channel back to the tank and the load pushes the ram down.
   Side cutaway in XY, 1 unit = 100 mm. Main cylinder on x = 0, pump on
   x = PX, handle pivot at (HX, HY). The tank surrounds the cylinder (shown as
   its back half).
   Cycle 360: 0..120 pump (3 strokes), 120..240 hold, 240..360 release.
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const RB = 0.2, RP = 0.1;                         // ram and pump bore radius (40 mm, 20 mm)
const AREA = (RB / RP) ** 2;                      // 4
const HX = 0.44, HY = 1.1, ARM = 0.35, HL = 1.4;  // handle pivot, pin arm, handle length
const LEVER = HL / ARM;                           // 4
const PX = 0.78, BMAX = 25;                       // pump axis, handle swing +-25 deg
const STROKE = ARM * 2 * Math.sin(BMAX * D2R);    // 0.296 = 30 mm
const DRISE = STROKE / AREA;                      // ram rise per stroke, 7.4 mm
const Y0 = 0.16, BASE = 0.15, CYL_TOP = 1.3, RAM_L = 1.32, PL_L = 0.62;
const HAND = 300, FORCE = HAND * LEVER * AREA;    // N
const BAR = FORCE / (Math.PI * 0.02 * 0.02) / 1e5; // oil pressure under the ram, bar
const C = { pump: HUES.red, hold: HUES.blue, rel: HUES.ochre };

// handle angle and ram rise from the cycle angle only
function poseOf(phi) {
  const p = mod(phi, 360);
  if (p < 120) {
    const k = Math.min(2, Math.floor(p / 40)), u = (p - 40 * k) / 40;
    const up = u < 0.5;
    const b = up ? -BMAX + 2 * BMAX * smooth(0.04, 0.46, u) : BMAX - 2 * BMAX * smooth(0.54, 0.96, u);
    const push = up ? 0 : smooth(0.54, 0.96, u);
    return { b, rise: DRISE * (k + push), inlet: up ? Math.sin(Math.PI * clamp01((u - 0.04) / 0.42)) : 0, outlet: up ? 0 : Math.sin(Math.PI * clamp01((u - 0.54) / 0.42)), rel: 0 };
  }
  if (p < 240) return { b: -BMAX, rise: 3 * DRISE, inlet: 0, outlet: 0, rel: 0 };
  const rel = smooth(244, 262, p) * (1 - smooth(342, 358, p));
  return { b: -BMAX, rise: 3 * DRISE * (1 - smooth(262, 338, p)), inlet: 0, outlet: 0, rel, flow: p > 262 && p < 338 ? Math.sin(Math.PI * (p - 262) / 76) : 0 };
}
const plungerTop = (b) => HY + ARM * Math.sin(b * D2R);

export default {
  id: 'bottlejack',
  meta: {
    pageTitle: 'How a Hydraulic Bottle Jack Works',
    fig: 'Fig. 54',
    caption: 'Hydraulic bottle jack · pump piston · check valves · ram · release screw',
    title: 'How a jack lifts a car with <em>one hand</em>',
    lede: 'A small piston pushes oil under a big one. The big piston has four times the area, and the handle gives four times the leverage, so your push comes out sixteen times bigger.',
    titleBlock: { title: 'Bottle jack', dwg: 'KIT-54-360' },
    alt: 'Interactive 3D hydraulic bottle jack with handle, pump piston, inlet and outlet check valves, oil tank, ram, release screw and a load',
    layout: 'figure',
  },
  cycle: 360,
  start: 278.96,
  phases: [
    { name: 'Pump', nick: 'pump', list: 'Pump', short: 'PUMP', key: 'Small piston pushes oil under the ram', color: C.pump,
      text: 'Lift the handle and the small piston sucks oil from the tank through a one way valve. Push it down and the oil is forced through a second valve, under the big ram.' },
    { name: 'Hold', nick: 'hold', list: 'Hold', short: 'HOLD', key: 'Trapped oil holds the load', color: C.hold,
      text: 'Stop pumping and both valves snap shut. Oil can hardly be squeezed, so the trapped oil holds the load up with no effort at all.' },
    { name: 'Release', nick: 'release', list: 'Release', short: 'RELEASE', key: 'Oil flows back to the tank', color: C.rel,
      text: 'Turn the release screw and a channel opens back to the tank. The weight of the load pushes the ram down and the oil flows home.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Jack', short: 'Jack', offset: [0] },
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
  gauge: { max: 60, red: 61, minor: 2, major: 10, label: 'Oil', unit: 'bar', value: (s) => s.mech.bar ?? 0, readout: (v) => v.toFixed(0) },
  plot: { label: 'Ram height vs cycle', x: (phi) => phi / 360, y: (phi) => poseOf(phi).rise * 100, yUnit: 'mm', xTicks: ['down', 'cycle', 'down'], yMin: 0 },
  chart: { label: 'Cycle chart', note: 'Four times the area, four times the leverage: sixteen times the force.', markers: [] },
  layers: [{ key: 'body', label: 'Body', on: true }],
  view: PORTRAIT
    ? { target: [0.56, 1.0, 0], dir: [0.9, 0.7, 3.0], radius: 1.27, radiusFigure: 1.27, radiusCompact: 1.27, minDist: 3, maxDist: 30,
        box: [[-0.7, 0, -0.42], [1.85, 2.05, 0.42]] }
    : { target: [0.55, 0.95, 0], dir: [1.0, 0.8, 3.0], radius: 1.3, radiusFigure: 1.3, radiusCompact: 1.4, minDist: 3, maxDist: 30,
        box: [[-0.7, 0, -0.42], [1.85, 2.05, 0.42]] },
  compactCallouts: [1, 2, 3, 4, 5, 7, 8],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon, stream } = kit;
    const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
    const root = new THREE.Group(); scene.add(root);
    const body = new THREE.Group(); root.add(body);
    const metal = toon('#dfe4ec');

    // ---- base block with drilled channels, main cylinder, tank, pump barrel ----
    body.add(ghost(new THREE.BoxGeometry(1.75, BASE, 0.7).translate(0.17, BASE / 2, 0)));
    root.add(part(new THREE.BoxGeometry(1.75, 0.03, 0.7).translate(0.17, 0.015, 0), metal));
    const glassTube = (r, y0, y1, x = 0) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, y1 - y0, 48, 1, true).translate(x, (y0 + y1) / 2, 0), M.glass);
    body.add(glassTube(RB + 0.03, BASE, CYL_TOP));
    body.add(ghost(new THREE.CylinderGeometry(RB + 0.03, RB + 0.03, CYL_TOP - BASE, 40, 1, true).translate(0, (CYL_TOP + BASE) / 2, 0)));
    body.add(ghost(new THREE.CylinderGeometry(0.4, 0.4, 1.0 - BASE, 40, 1, true).translate(0, (1.0 + BASE) / 2, 0)));
    root.add(part(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 48).translate(0, 1.02, 0), metal));           // tank cap
    root.add(part(new THREE.CylinderGeometry(0.27, 0.27, 0.06, 48).translate(0, CYL_TOP + 0.03, 0), metal));  // gland nut
    body.add(glassTube(RP + 0.025, BASE, 0.85, PX));
    root.add(part(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 32).translate(PX, 0.86, 0), metal));           // pump gland
    const tankOilMat = toon('#f0c66e', { transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide });
    const tankOil = new THREE.Mesh(new THREE.CylinderGeometry(0.385, 0.385, 1, 40, 1, true, Math.PI / 2, Math.PI).translate(0, 0.5, 0), tankOilMat);
    tankOil.position.y = BASE; root.add(tankOil);
    const tankBack = new THREE.Mesh(new THREE.PlaneGeometry(0.77, 1).translate(0, 0.5, 0), tankOilMat); tankBack.position.set(0, BASE, -0.001); root.add(tankBack);
    const ch = (pts, r = 0.028) => { const cv = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.01); body.add(new THREE.Mesh(new THREE.TubeGeometry(cv, 40, r, 12, false), M.glass)); return cv; };
    ch([V(0.3, 0.32), V(0.3, 0.25), V(PX - RP, 0.25)]);            // inlet: tank to pump
    ch([V(PX, BASE + 0.02), V(PX, 0.07), V(0.0, 0.07), V(0, BASE + 0.02)]); // outlet: pump to ram
    ch([V(0, 0.07), V(-0.3, 0.07), V(-0.3, 0.3)]);                  // release: ram to tank

    // ---- oil volumes under the ram and in the pump ----
    const ramOilMat = toon('#f0c66e', { transparent: true, opacity: 0.5, depthWrite: false });
    const ramOil = new THREE.Mesh(new THREE.CylinderGeometry(RB - 0.005, RB - 0.005, 1, 40).translate(0, 0.5, 0), ramOilMat); ramOil.position.y = BASE; root.add(ramOil);
    const pumpOil = new THREE.Mesh(new THREE.CylinderGeometry(RP - 0.005, RP - 0.005, 1, 24).translate(0, 0.5, 0), ramOilMat); pumpOil.position.set(PX, BASE, 0); root.add(pumpOil);

    // ---- ram with saddle and load ----
    const ram = new THREE.Group(); root.add(ram);
    const ramMat = toon('#c3ccd8');
    ram.add(part(new THREE.CylinderGeometry(RB - 0.01, RB - 0.01, RAM_L, 48).translate(0, RAM_L / 2, 0), ramMat));
    ram.add(part(new THREE.CylinderGeometry(0.24, 0.2, 0.08, 40).translate(0, RAM_L + 0.04, 0), ramMat));
    const loadMat = toon('#eef1f5');
    ram.add(part(new THREE.BoxGeometry(1.0, 0.2, 0.42).translate(0, RAM_L + 0.18, 0), loadMat));

    // ---- handle on its pivot, pump plunger, link ----
    root.add(part(new THREE.BoxGeometry(0.06, HY - BASE + 0.05, 0.12).translate(HX, (HY + BASE) / 2, 0), metal));   // pivot post
    root.add(part(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 16).rotateX(Math.PI / 2).translate(HX, HY, 0), M.dark));
    const handle = new THREE.Group(); handle.position.set(HX, HY, 0); root.add(handle);
    const handleMat = toon('#e3e8ef');
    handle.add(part(new THREE.BoxGeometry(0.5, 0.08, 0.1).translate(0.22, 0, 0), handleMat));
    handle.add(part(new THREE.CylinderGeometry(0.035, 0.035, HL - 0.4, 20).rotateZ(Math.PI / 2).translate(0.4 + (HL - 0.4) / 2, 0, 0), handleMat));
    const plunger = new THREE.Group(); root.add(plunger);
    const plMat = toon('#c3ccd8');
    plunger.add(part(new THREE.CylinderGeometry(RP - 0.01, RP - 0.01, PL_L, 32).translate(0, PL_L / 2, 0), plMat));

    // ---- check valve balls and the release screw ----
    const ballMat = toon('#dde3ec');
    const inBall = part(new THREE.SphereGeometry(0.034, 20, 14), ballMat); root.add(inBall);
    const outBall = part(new THREE.SphereGeometry(0.034, 20, 14), ballMat); root.add(outBall);
    const screw = new THREE.Group(); root.add(screw);
    const screwMat = toon('#c3ccd8');
    screw.add(part(new THREE.CylinderGeometry(0.022, 0.022, 0.3, 16).rotateZ(Math.PI / 2).translate(-0.15, 0, 0), screwMat));
    const knob = part(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 6).rotateZ(Math.PI / 2).translate(-0.32, 0, 0), screwMat); screw.add(knob);
    const mark = part(new THREE.BoxGeometry(0.065, 0.1, 0.014).translate(-0.32, 0.02, 0.0), toon('#e5482f'), { edges: 0, outline: false }); screw.add(mark);

    // ---- oil streams ----
    const sIn = stream([V(0.25, 0.6, -0.15), V(0.3, 0.35), V(0.3, 0.25), V(0.55, 0.25), V(PX - 0.03, 0.27), V(PX, 0.35)], C.pump, { count: 22, size: 6, parent: root });
    const sOut = stream([V(PX, 0.3), V(PX, 0.07), V(0.4, 0.07), V(0.0, 0.07), V(0, 0.3)], C.pump, { count: 26, size: 6, parent: root });
    const sRel = stream([V(0, 0.3), V(0, 0.07), V(-0.3, 0.07), V(-0.3, 0.3), V(-0.22, 0.6, -0.15)], C.rel, { count: 22, size: 6, parent: root });

    const hBase = new THREE.Color('#e3e8ef'), pBase = new THREE.Color('#c3ccd8'), oBase = new THREE.Color('#f0c66e');
    const cP = new THREE.Color(C.pump), cH = new THREE.Color(C.hold), cR = new THREE.Color(C.rel);
    let last = state.theta;
    function pose(theta, dt, s) {
      const phi = mod(theta, 360), q = poseOf(phi);
      const ph = phi < 120 ? 0 : phi < 240 ? 1 : 2, lp = phi - ph * 120, glow = smooth(0, 12, lp) * (1 - smooth(108, 120, lp));
      handle.rotation.z = q.b * D2R;
      const top = plungerTop(q.b);
      plunger.position.set(PX, top - PL_L, 0);
      const yR = Y0 + q.rise;
      ram.position.y = yR;
      ramOil.scale.y = Math.max(0.01, yR - BASE);
      pumpOil.scale.y = Math.max(0.01, top - PL_L - BASE);
      inBall.position.set(0.5 + 0.035 * q.inlet, 0.25, 0);
      outBall.position.set(0.5 - 0.035 * q.outlet, 0.07, 0);
      screw.position.set(-0.3 - 0.04 * q.rel, 0.07, 0); screw.rotation.x = q.rel * Math.PI * 3;
      tankOil.scale.y = tankBack.scale.y = 0.62 - (q.rise / DRISE) * 0.012;
      const d = theta - last; last = theta;
      if (Math.abs(d) < 180) {
        const f = Math.max(0, d) / 60;
        sIn.advance(f * q.inlet); sOut.advance(f * q.outlet); sRel.advance(f * (q.flow ?? 0));
      }
      sIn.mat.opacity = clamp01(q.inlet * 3) * 0.95; sOut.mat.opacity = clamp01(q.outlet * 3) * 0.95; sRel.mat.opacity = clamp01((q.flow ?? 0) * 3) * 0.95;
      const pushing = q.outlet > 0.05;
      handleMat.color.copy(hBase).lerp(cP, ph === 0 ? 0.45 * glow : 0);
      plMat.color.copy(pBase).lerp(cP, ph === 0 && pushing ? 0.55 : 0);
      ramMat.color.copy(pBase).lerp(ph === 2 ? cR : cP, ph === 0 && pushing ? 0.45 : ph === 2 ? 0.35 * glow : 0);
      ramOilMat.color.copy(oBase).lerp(ph === 0 ? cP : ph === 1 ? cH : cR, 0.35 * glow);
      screwMat.color.copy(pBase).lerp(cR, ph === 2 ? 0.55 * glow : 0);
      ballMat.color.set('#dde3ec').lerp(cH, ph === 1 ? 0.55 * glow : 0);
      s.mech.bar = q.rise > 0.002 || pushing ? BAR : 0;
      s.mech.rise = q.rise; s.mech.push = pushing ? HAND : 0;
    }
    return {
      root,
      pose,
      setLayer(key, on) { body.visible = on; },
      callouts: [
        { n: 1, name: 'Handle', at: (v) => handle.localToWorld(v.set(HL - 0.15, 0.03, 0.03)) },
        { n: 2, name: 'Pump piston', at: (v) => plunger.localToWorld(v.set(RP - 0.01, PL_L * 0.55, 0.05)) },
        { n: 3, name: 'Inlet valve', at: (v) => inBall.localToWorld(v.set(0, 0.03, 0.03)) },
        { n: 4, name: 'Outlet valve', at: (v) => outBall.localToWorld(v.set(0, -0.03, 0.03)) },
        { n: 5, name: 'Ram', at: (v) => ram.localToWorld(v.set(-RB + 0.02, CYL_TOP - Y0 + 0.08, 0.06)) },
        { n: 6, name: 'Oil tank', at: (v) => v.set(-0.36, 0.55, 0.12) },
        { n: 7, name: 'Release screw', at: (v) => knob.localToWorld(v.set(-0.32, 0.04, 0.04)) },
        { n: 8, name: 'Load', at: (v) => ram.localToWorld(v.set(-0.45, RAM_L + 0.22, 0.1)) },
      ],
      readouts: [
        { label: 'Hand push', value: ({ s }) => ((s.mech.push ?? 0) > 0 ? { text: `${HAND} N`, cls: 'hot' } : '0 N') },
        { label: 'Ram push', value: () => `${Math.round(FORCE / 100) * 100} N` },
        { label: 'Oil', value: ({ s }) => `${Math.round(s.mech.bar ?? 0)} bar` },
        { label: 'Ram up', value: ({ s }) => `${Math.round((s.mech.rise ?? 0) * 100)} mm` },
      ],
    };
  },
};
