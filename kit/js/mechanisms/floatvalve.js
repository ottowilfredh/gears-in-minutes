/* =========================================================================
   FLOAT VALVE (toilet cistern fill valve): a float on a lever arm rides on
   the water. When the tank empties the float drops, the lever's short arm
   pulls a piston back from the inlet nozzle and water pours in. As the
   level rises, the float lifts and the short arm pushes the piston's rubber
   washer onto the nozzle, shutting the water off exactly when the tank is
   full. Drawn in the XY plane, seen from the front (+Z).
   Cycle 360: 0..120 flush (level falls), 120..240 refill (level rises),
   240..360 shut off (washer closes the nozzle, tank stays full).
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const TX = 0.85, TB = -0.88, TT = 0.78, TZ = 0.32;      // tank half width, bottom, top, half depth
const P = { x: -0.36, y: 0.33 };                          // lever pivot
const LF = 0.95, LS = 0.13, SA = 95;                      // float arm, short arm, short arm offset angle
const RF = 0.13;                                          // float radius
const NY = 0.455, NX = -0.503;                            // nozzle axis height, nozzle tip
const H1 = P.y + 0.02, H0 = -0.16;                        // full level, low level
const C = { flush: HUES.ochre, fill: HUES.blue, shut: HUES.red };
const levelOf = (phi) => {
  const p = mod(phi, 360);
  if (p < 120) return H1 + (H0 - H1) * smooth(8, 88, p);
  if (p < 258) { const u = clamp01((p - 122) / (258 - 122)); return H0 + (H1 - H0) * (1 - (1 - u) ** 1.7); }
  return H1;
};
const armOf = (lev) => Math.min(0, Math.asin(Math.max(-1, (lev - 0.02 - P.y) / LF)));          // float arm angle, rad
const tipOf = (al) => ({ x: P.x + LS * Math.cos(al + SA * D2R), y: P.y + LS * Math.sin(al + SA * D2R) });
const TIP0 = tipOf(0).x;
const gapOf = (al) => Math.max(0, tipOf(al).x - TIP0);     // how far the washer stands off the nozzle

export default {
  id: 'floatvalve',
  meta: {
    pageTitle: 'How a Toilet Float Valve Works',
    fig: 'Fig. 33',
    caption: 'Cistern float valve · float and lever · piston with rubber washer · inlet nozzle',
    title: 'How a toilet tank knows <em>when to stop filling</em>',
    lede: 'A float on a lever rides on the water. As the tank fills, the lever pushes a rubber washer onto the inlet and the water stops.',
    titleBlock: { title: 'Float valve', dwg: 'VLV-33-360' },
    alt: 'Interactive 3D toilet cistern float valve with float, lever arm, piston and inlet nozzle',
    layout: 'figure',
  },
  cycle: 360,
  start: 260.9,
  phases: [
    { name: 'Flush', nick: 'flush', list: 'Flush', short: 'FLUSH', key: 'Level drops, float drops, inlet opens', color: C.flush,
      text: 'The flush lets the water out. The float sinks with the level, the lever tips, and its short arm pulls the piston back off the inlet.' },
    { name: 'Refill', nick: 'fill', list: 'Refill', short: 'REFILL', key: 'Water pours in, float rises', color: C.fill,
      text: 'Mains water rushes in through the open nozzle. As the level climbs, the float rises and the lever slowly turns back.' },
    { name: 'Shut off', nick: 'shut', list: 'Shut', short: 'SHUT OFF', key: 'Washer pressed onto the nozzle', color: C.shut,
      text: 'Near the top, the short arm pushes the rubber washer hard onto the nozzle. The long arm gives leverage, so a light float holds back mains pressure.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Tank', short: 'Tank', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'How often the toilet is flushed.',
    input: 0.12,
    target: (x) => 6 + 54 * x,
    inputFormat: (x) => `${(6 + 54 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [6, 2, 1],
  speed: 6,
  gauge: { max: 60, red: 61, minor: 2, major: 10, label: 'Per min', unit: '/min', value: (s) => s.rate, readout: (v) => v.toFixed(0) },
  plot: { label: 'Water level vs cycle', x: (phi) => phi / 360, y: (phi) => (100 * (levelOf(phi) - H0)) / (H1 - H0), yUnit: '% full', xTicks: ['flush', 'cycle', 'flush'], yMin: 100 },
  chart: { label: 'Cycle chart', note: 'The fill slows down as the float closes the valve.', markers: [] },
  layers: [{ key: 'body', label: 'Tank', on: true }, { key: 'water', label: 'Water', on: true }],
  view: PORTRAIT
    ? { target: [0, -0.02, 0], dir: [0.9, 0.55, 5.0], radius: 1.2, radiusFigure: 1.2, radiusCompact: 1.2, minDist: 3, maxDist: 30,
        box: [[-0.9, -1.1, -0.35], [0.9, 0.85, 0.35]] }
    : { target: [0, -0.02, 0], dir: [0.9, 0.55, 5.0], radius: 1.7, radiusFigure: 1.7, radiusCompact: 1.8, minDist: 3, maxDist: 30,
        box: [[-0.9, -1.1, -0.35], [0.9, 0.85, 0.35]] },
  compactCallouts: [1, 2, 3, 4, 5],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, stream, toon } = kit;
    const root = new THREE.Group(); scene.add(root);
    const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
    const xCylG = (r, len, seg = 24) => new THREE.CylinderGeometry(r, r, len, seg).rotateZ(Math.PI / 2);

    // ---- tank, inlet riser, overflow tube, outlet ----
    const body = new THREE.Group(); root.add(body);
    body.add(ghost(new THREE.BoxGeometry(2 * TX, TT - TB, 2 * TZ).translate(0, (TT + TB) / 2, 0)));
    body.add(part(new THREE.CylinderGeometry(0.05, 0.05, NY - TB + 0.28, 20).translate(-0.7, (NY + TB - 0.28) / 2, 0), M.copper));   // riser
    body.add(part(xCylG(0.05, 0.2).translate(-0.6, NY, 0), M.copper));                          // elbow run to the valve
    body.add(part(new THREE.SphereGeometry(0.05, 16, 10).translate(-0.7, NY, 0), M.copper));
    const nozzle = part(new THREE.CylinderGeometry(0.022, 0.04, 0.06, 20).rotateZ(-Math.PI / 2).translate(NX - 0.03, NY, 0), M.steel); body.add(nozzle);
    const guide = ghost(xCylG(0.06, 0.26).translate(-0.4, NY, 0)); body.add(guide);              // valve body around the piston
    body.add(part(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 12).rotateX(Math.PI / 2).translate(P.x, P.y, 0), M.dark));   // pivot pin
    body.add(part(new THREE.BoxGeometry(0.03, NY - P.y + 0.04, 0.04).translate(P.x - 0.07, (NY + P.y) / 2, -0.04), M.steel)); // bracket
    body.add(ghost(new THREE.CylinderGeometry(0.06, 0.06, H1 + 0.18 - TB, 24, 1, true).translate(0.2, (H1 + 0.18 + TB) / 2, 0)));  // overflow tube
    body.add(part(new THREE.CylinderGeometry(0.11, 0.11, 0.28, 24).translate(0.2, TB - 0.14, 0), M.steel));                      // outlet to the bowl
    const flapper = new THREE.Group(); flapper.position.set(0.09, TB + 0.03, 0); root.add(flapper);
    flapper.add(part(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 28).translate(0.11, 0, 0), M.rubber));

    // ---- lever: float arm, short arm, float ----
    const lever = new THREE.Group(); lever.position.set(P.x, P.y, 0); root.add(lever);
    lever.add(part(xCylG(0.016, LF - RF + 0.02).translate((LF - RF) / 2, 0, 0), M.valve));        // float arm
    const shortArm = part(xCylG(0.02, LS + 0.02).translate(LS / 2, 0, 0), M.valve); shortArm.rotation.z = SA * D2R; lever.add(shortArm);
    lever.add(part(new THREE.CylinderGeometry(0.035, 0.035, 0.07, 16).rotateX(Math.PI / 2), M.valve));
    const floatMat = toon('#f0f0ea');
    const flo = part(new THREE.SphereGeometry(RF, 32, 20).translate(LF, 0, 0), floatMat); lever.add(flo);

    // ---- piston with its rubber washer (slides along X) ----
    const piston = new THREE.Group(); piston.position.set(TIP0, NY, 0); root.add(piston);
    piston.add(part(xCylG(0.045, 0.12).translate(-0.06, 0, 0), M.steel));
    const washerMat = toon('#2b2b2b');
    const washer = part(xCylG(0.042, 0.014).translate(-0.127, 0, 0), washerMat); piston.add(washer);

    // ---- water ----
    const water = new THREE.Group(); root.add(water);
    const wMat = toon(HUES.blue, { transparent: true, opacity: 0.17, depthWrite: false });
    const pool = new THREE.Mesh(new THREE.BoxGeometry(2 * TX - 0.04, 1, 2 * TZ - 0.04).translate(0, 0.5, 0), wMat); pool.position.y = TB + 0.01; water.add(pool);
    const surf = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(2 * TX - 0.04, 2 * TZ - 0.04).rotateX(-Math.PI / 2)), new THREE.LineBasicMaterial({ color: HUES.blue, transparent: true, opacity: 0.7 }));
    water.add(surf);
    const inflow = stream([V(-0.7, TB - 0.25, 0.06), V(-0.7, NY - 0.1, 0.06), V(-0.62, NY, 0.06), V(NX + 0.01, NY + 0.005, 0.06), V(NX + 0.03, NY - 0.06, 0.07), V(-0.52, NY - 0.3, 0.08), V(-0.55, H0 - 0.1, 0.08)], C.fill, { count: 26, size: 6, parent: water });
    const outflow = [0, 1].map((k) => stream([V(-0.3 + 0.5 * k, -0.4, 0.12), V(0.05 + 0.15 * k, TB + 0.12, 0.12), V(0.2, TB - 0.05, 0.1), V(0.2, TB - 0.3, 0.1)], C.flush, { count: 14, size: 6, parent: water }));

    const fBase = new THREE.Color('#f0f0ea'), cF = new THREE.Color(C.flush), cI = new THREE.Color(C.fill), cS = new THREE.Color(C.shut), wBase = new THREE.Color('#2b2b2b');
    let last = state.theta;
    function pose(theta) {
      const phi = mod(theta, 360), lev = levelOf(phi), al = armOf(lev), gap = gapOf(al), inl = clamp01(gap / 0.025), ph = phi < 120 ? 0 : phi < 240 ? 1 : 2;
      lever.rotation.z = al;
      piston.position.x = tipOf(al).x;
      pool.scale.y = lev - TB - 0.01; surf.position.y = lev;
      const out = phi < 120 ? smooth(3, 12, phi) * (1 - smooth(80, 96, phi)) : 0;
      flapper.rotation.z = 1.1 * out;
      const d = theta - last; last = theta;
      const st = Math.abs(d) < 180 ? Math.max(0, d) / 100 : 0;
      inflow.advance(st * 1.3 * inl); inflow.mat.opacity = 0.95 * clamp01(inl * 1.5);
      outflow.forEach((o) => { o.advance(st * 1.6 * out); o.mat.opacity = 0.95 * out; });
      const lp = phi - ph * 120, on = smooth(0, 15, lp) * (1 - smooth(105, 120, lp));
      floatMat.color.copy(fBase).lerp(ph === 0 ? cF : ph === 1 ? cI : cS, 0.5 * on);
      washerMat.color.copy(wBase).lerp(cS, ph === 2 ? 0.7 * on : 0);
      state.mech.lev = (lev - H0) / (H1 - H0); state.mech.al = al / D2R; state.mech.gap = gap; state.mech.inl = inl;
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'body') body.visible = on; if (key === 'water') water.visible = on; },
      callouts: [
        { n: 1, name: 'Float', at: (v) => flo.localToWorld(v.set(LF, RF * 0.6, RF * 0.6)) },
        { n: 2, name: 'Float arm', at: (v) => lever.localToWorld(v.set(LF * 0.55, 0, 0.02)) },
        { n: 3, name: 'Pivot', at: (v) => v.set(P.x, P.y, 0.04) },
        { n: 4, name: 'Rubber washer', at: (v) => piston.localToWorld(v.set(-0.127, 0.04, 0.02)) },
        { n: 5, name: 'Inlet nozzle', at: (v) => v.set(-0.62, NY + 0.05, 0.02) },
        { n: 6, name: 'Overflow tube', at: (v) => v.set(0.26, H1 + 0.1, 0) },
      ],
      readouts: [
        { label: 'Level', value: ({ s }) => `${Math.round(100 * (s.mech.lev ?? 1))}%` },
        { label: 'Float arm', value: ({ s }) => `${Math.round(s.mech.al ?? 0)} deg` },
        { label: 'Washer gap', value: ({ s }) => `${((s.mech.gap ?? 0) * 100).toFixed(1)} mm` },
        { label: 'Inlet', value: ({ s }) => ((s.mech.inl ?? 0) > 0.05 ? { text: 'open', cls: 'on' } : { text: 'shut', cls: 'hot' }) },
      ],
    };
  },
};
