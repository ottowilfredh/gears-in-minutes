/* =========================================================================
   LIFT PUMP: the village hand pump (pitcher pump) with two flap valves.
   theta = handle cycle angle (degrees). One cycle = 360 (one full stroke of
   the handle, down and back up). The handle is a lever on a pivot; its short
   arm lifts the pump rod, so pushing the handle DOWN lifts the piston.
   theta 0: handle up, piston at the bottom. 0..180 the piston rises,
   180..360 it sinks. The phase bounds are the piston's dead centres, where
   the handle reverses (beta = B cos theta has its extremes at 0 and 180).
   Upstroke: the flap on the piston is shut, so the piston lifts the water
   above it out of the spout, and the foot valve opens as water follows the
   piston up from the well. Downstroke: the foot valve drops shut and holds
   the column, the piston flap opens and the piston slides down through it.
   The pump is shown primed (full of water), as a working pump is.
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

const BORE = 0.36, CYL_TOP = 2.0, SPOUT_Y = 1.62;
const A = 0.75, B_LEN = 1.5, B = 37 * D2R;            // lever short arm, handle arm, half swing
const PX = 0.75, PY = 2.65;                           // pivot
const PIST_H = 0.14, Y_TOP = 1.25;                    // piston centre at the top of the stroke
const beta = (th) => B * Math.cos(th * D2R);
const endE = (th) => { const b = beta(th); return [PX - A * Math.cos(b), PY - A * Math.sin(b)]; };
const LR = (() => { const [x, y] = endE(180); return Math.hypot(x, y - (Y_TOP + 0.32)); })();   // rod: yoke top to lever end
const pistY = (th) => { const [x, y] = endE(th); return y - Math.sqrt(LR * LR - x * x) - 0.32; };
const Y_BOT = pistY(0);
const rising = (phi) => mod(phi, 360) < 180;
const speedFrac = (phi) => Math.abs(Math.sin(phi * D2R));           // piston speed, 0 at the dead centres
const LITRES = 0.7;                                                   // per upstroke (7.5 cm bore x 15 cm stroke, rounded)
const C = { lift: HUES.blue, back: HUES.ochre };

export default {
  id: 'liftpump',
  meta: {
    pageTitle: 'How a Hand Water Pump Works',
    fig: 'Fig. 17',
    caption: 'Hand lift pump · piston with flap valve · foot valve',
    title: 'How a hand pump <em>lifts water</em>',
    lede: 'Push the handle down and water pours out of the spout. Two little flaps that only open one way do all the clever work.',
    titleBlock: { title: 'Hand lift pump', dwg: 'PMP-17-360' },
    alt: 'Interactive 3D hand water pump with piston valve and foot valve',
    layout: 'figure',
  },
  cycle: 360,
  start: 196,
  phases: [
    { name: 'Upstroke', nick: 'lift', list: 'Lift', short: 'LIFT', key: 'Piston rising', color: C.lift,
      text: 'Push the handle down and the piston rises. Its flap is pressed shut, so it lifts all the water above it and out of the spout. Below it, the foot valve opens and water from the well follows the piston up.' },
    { name: 'Downstroke', nick: 'return', list: 'Return', short: 'RETURN', key: 'Piston sinking', color: C.back,
      text: 'Lift the handle and the piston sinks. The foot valve drops shut and holds the water in the pipe. The flap in the piston opens, so the piston slides down through the water, ready to lift it next time.' },
  ],
  bounds: () => [0, 180],
  instances: { count: 1, label: 'Pump', short: 'Pump', offset: [0] },
  driver: {
    inputLabel: 'Pumping speed',
    inputHint: 'Pump faster and more water comes out every minute.',
    input: 0.0,
    target: (x) => 30 + 30 * x,
    inputFormat: (x) => `${Math.round(30 + 30 * x)} strokes/min`,
    inertia: 1.4,
    degPerSec: (spm) => (spm / 60) * 360,
  },
  speeds: [9, 3, 1],
  speed: 9,
  gauge: { max: 70, red: 65, minor: 5, major: 10, label: 'Strokes/min', unit: 'spm', value: (s) => s.rate, readout: (v) => Math.round(v) },
  plot: { label: 'Piston height vs handle cycle', x: (phi) => phi / 360, y: (phi) => 100 * (pistY(phi) - Y_BOT) / (Y_TOP - Y_BOT), yUnit: '% stroke', xTicks: ['0°', 'handle cycle', '360°'], yMin: 100 },
  chart: { label: 'Cycle chart', note: 'Water only comes out on the upstroke. The downstroke just resets the piston.', markers: [] },
  layers: [{ key: 'casing', label: 'Ground', on: true }, { key: 'water', label: 'Water', on: true }],
  view: { target: [0.45, 0.85, 0], dir: [1.4, 0.8, 6.4], radius: 2.95, radiusFigure: 2.9, radiusCompact: 2.35, minDist: 5, maxDist: 30,
          box: [[-1.35, -2.0, -0.5], [2.3, 3.65, 0.5]] },
  compactCallouts: [1, 5, 6, 7, 8],

  build(kit, { state }) {
    const { THREE, part, ghost, ghostRings, M, scene, stream, toon } = kit;
    const root = new THREE.Group();
    scene.add(root);
    state.mech.litres = 0;
    const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
    const zCyl = (r, len, seg = 32) => new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2);
    const tube = (pts, r) => { const cv = new THREE.CatmullRomCurve3(pts); root.add(new THREE.Mesh(new THREE.TubeGeometry(cv, 40, r, 20, false), M.glass)); root.add(ghostRings(cv, r, 4)); return cv; };
    const ringGeo = (ro, ri, h) => { const s = new THREE.Shape(); s.absarc(0, 0, ro, 0, Math.PI * 2, false); s.holes.push(new THREE.Path().absarc(0, 0, ri, 0, Math.PI * 2, true));
      return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 40 }).rotateX(-Math.PI / 2).translate(0, -h / 2, 0); };

    /* barrel, cap, base, suction pipe, spout */
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(BORE + 0.03, BORE + 0.03, CYL_TOP, 48, 1, true).translate(0, CYL_TOP / 2, 0), M.glass); root.add(barrel);
    root.add(ghostRings(new THREE.LineCurve3(V(0, 0.05), V(0, CYL_TOP - 0.05)), BORE + 0.03, 5));
    const cap = part(ringGeo(BORE + 0.08, 0.05, 0.1), M.steel); cap.position.y = CYL_TOP + 0.05; root.add(cap);
    const base = part(ringGeo(BORE + 0.1, 0.1, 0.1), M.steel); base.position.y = -0.05; root.add(base);
    const pipeCv = tube([V(0, -0.1), V(0, -1.0), V(0, -1.8)], 0.1);
    const spoutCv = tube([V(-BORE - 0.02, SPOUT_Y), V(-0.75, SPOUT_Y), V(-0.98, SPOUT_Y - 0.12), V(-1.02, SPOUT_Y - 0.32)], 0.1);

    /* foot valve: a flap hinged on one edge of the seat at the bottom of the barrel */
    const seat = part(new THREE.TorusGeometry(0.13, 0.025, 8, 32).rotateX(Math.PI / 2), M.dark, { outline: false }); seat.position.y = 0.02; root.add(seat);
    const foot = new THREE.Group(); foot.position.set(-0.17, 0.05, 0); root.add(foot);
    foot.add(part(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 32).translate(0.17, 0, 0), M.rubber));

    /* piston (bucket) with its own flap, yoke and pump rod */
    const piston = new THREE.Group(); root.add(piston);
    piston.add(part(ringGeo(BORE - 0.01, 0.14, PIST_H), M.alloy));
    const cup = part(new THREE.TorusGeometry(BORE - 0.015, 0.018, 6, 48).rotateX(Math.PI / 2), M.dark, { outline: false }); cup.position.y = -0.03; piston.add(cup);
    const flap = new THREE.Group(); flap.position.set(-0.17, PIST_H / 2 + 0.01, 0); piston.add(flap);
    flap.add(part(new THREE.CylinderGeometry(0.17, 0.17, 0.025, 32).translate(0.17, 0, 0), M.rubber));
    for (const z of [-0.22, 0.22]) piston.add(part(new THREE.BoxGeometry(0.05, 0.3, 0.04).translate(0, PIST_H / 2 + 0.15, z), M.steel));
    piston.add(part(new THREE.BoxGeometry(0.08, 0.05, 0.5).translate(0, 0.32, 0), M.steel));
    const rod = new THREE.Group(); root.add(rod);
    rod.add(part(new THREE.CylinderGeometry(0.035, 0.035, LR, 16).translate(0, LR / 2, 0), M.valve));

    /* lever handle on its pivot bracket */
    const lever = new THREE.Group(); lever.position.set(PX, PY, 0); root.add(lever);
    lever.add(part(new THREE.BoxGeometry(A + B_LEN, 0.1, 0.09).translate((B_LEN - A) / 2, 0, 0), M.steel));
    lever.add(part(new THREE.CylinderGeometry(0.07, 0.07, 0.42, 20).rotateZ(Math.PI / 2).translate(B_LEN + 0.12, 0, 0), M.rubber));
    lever.add(part(zCyl(0.06, 0.16, 20).translate(-A, 0, 0), M.dark));
    root.add(part(zCyl(0.06, 0.34, 20).translate(PX, PY, 0), M.dark));
    for (const z of [-0.12, 0.12]) root.add(part(new THREE.BoxGeometry(0.12, PY - CYL_TOP + 0.05, 0.04).translate(PX, (PY + CYL_TOP) / 2 - 0.02, z), M.steel));
    root.add(part(new THREE.BoxGeometry(0.5, 0.06, 0.32).translate(PX - 0.15, CYL_TOP + 0.12, 0), M.steel));

    /* ground, well shaft, bucket */
    const casing = new THREE.Group(); root.add(casing);
    const ground = ghost(new THREE.BoxGeometry(3.0, 0.12, 0.9)); ground.position.set(-0.2, -0.21, 0); casing.add(ground);
    const shaft = ghost(new THREE.CylinderGeometry(0.42, 0.42, 1.75, 32, 1, true)); shaft.position.y = -1.13; casing.add(shaft);
    const bucket = ghost(new THREE.CylinderGeometry(0.32, 0.27, 0.55, 32, 1, true)); bucket.position.set(-1.02, 0.12, 0); casing.add(bucket);

    /* water */
    const water = new THREE.Group(); root.add(water);
    const wMat = toon(HUES.blue, { transparent: true, opacity: 0.16, depthWrite: false });
    const above = new THREE.Mesh(new THREE.CylinderGeometry(BORE - 0.02, BORE - 0.02, 1, 40).translate(0, 0.5, 0), wMat); water.add(above);
    const below = new THREE.Mesh(new THREE.CylinderGeometry(BORE - 0.02, BORE - 0.02, 1, 40).translate(0, 0.5, 0), wMat); below.position.y = 0.0; water.add(below);
    const inPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.5, 20).translate(0, -0.75, 0), wMat); inPipe.position.y = -0.05; water.add(inPipe);
    const well = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.5, 32).translate(0, 0.25, 0), wMat); well.position.y = -2.0; water.add(well);
    const inBucket = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.27, 1, 32).translate(0, 0.5, 0), wMat); inBucket.position.set(-1.02, -0.14, 0); water.add(inBucket);
    const sOut = stream([V(0.05, 1.4, 0.12), V(-0.2, SPOUT_Y - 0.02, 0.05)].concat(spoutCv.getPoints(6).slice(1), [V(-1.03, 0.9, 0), V(-1.03, 0.3, 0)]), C.lift, { count: 40, size: 6, parent: water });
    const sIn = stream(pipeCv.getPoints(6).reverse().concat([V(0.05, 0.12, 0.1), V(0.0, 0.3, 0.12)]), C.lift, { count: 36, size: 6, parent: water });
    const sThru = stream([V(0.08, -0.35, 0.12), V(0.02, -0.05, 0.1), V(0.0, 0.12, 0.1), V(0.06, 0.4, 0.12)], C.back, { count: 18, size: 6, parent: piston });

    let last = state.theta;
    function pose(theta, dt, s) {
      const phi = mod(theta, 360), b = beta(theta), [ex, ey] = endE(theta), yp = pistY(theta);
      lever.rotation.z = b;
      piston.position.y = yp;
      const yt = yp + 0.32; rod.position.set(0, yt, 0); rod.rotation.z = -Math.atan2(ex, ey - yt);
      const up = rising(phi), v = speedFrac(phi);
      const footOpen = up ? clamp01(v * 2.2) : 0, flapOpen = up ? 0 : clamp01(v * 2.2);
      foot.rotation.z = 0.6 * footOpen; flap.rotation.z = 0.85 * flapOpen;
      above.position.y = yp + PIST_H / 2; above.scale.y = Math.max(0.01, SPOUT_Y - 0.06 - (yp + PIST_H / 2));
      below.position.y = 0.06; below.scale.y = Math.max(0.01, yp - PIST_H / 2 - 0.06);
      const d = theta - last; last = theta;
      if (Math.abs(d) < 180) {
        const f = Math.max(0, d) / 100;
        sOut.advance(f * 1.4 * (up ? v : 0)); sIn.advance(f * 1.2 * (up ? v : 0)); sThru.advance(f * 1.6 * (up ? 0 : v));
        if (d > 0 && up) s.mech.litres += LITRES * d / 180;      // only forward motion fills the bucket; scrubbing back does not empty it
      }
      sOut.mat.opacity = up ? clamp01(v * 3) * 0.95 : 0; sIn.mat.opacity = up ? clamp01(v * 3) * 0.9 : 0; sThru.mat.opacity = up ? 0 : clamp01(v * 3) * 0.95;
      inBucket.scale.y = Math.max(0.01, 0.06 + 0.42 * clamp01(s.mech.litres / 12));
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'casing') casing.visible = on; if (key === 'water') water.visible = on; },
      callouts: [
        { n: 1, name: 'Handle', at: (v) => lever.localToWorld(v.set(B_LEN - 0.1, 0.05, 0.05)) },
        { n: 2, name: 'Pivot', at: (v) => v.set(PX, PY, 0.17) },
        { n: 3, name: 'Pump rod', at: (v) => rod.localToWorld(v.set(0, LR * 0.4, 0.03)) },
        { n: 4, name: 'Piston', at: (v) => piston.localToWorld(v.set(BORE - 0.05, -0.02, 0.1)) },
        { n: 5, name: 'Piston flap', at: (v) => flap.localToWorld(v.set(0.25, 0.02, 0.08)) },
        { n: 6, name: 'Foot valve', at: (v) => foot.localToWorld(v.set(0.28, 0.02, 0.08)) },
        { n: 7, name: 'Spout', at: (v) => v.set(-0.7, SPOUT_Y + 0.08, 0.05) },
        { n: 8, name: 'Suction pipe', at: (v) => v.set(0.08, -0.9, 0.05) },
      ],
      readouts: [
        { label: 'Piston', value: ({ phi }) => (rising(phi) ? { text: 'rising', cls: 'on' } : 'sinking') },
        { label: 'Piston flap', value: ({ phi }) => (rising(phi) ? 'shut' : { text: 'open', cls: 'on' }) },
        { label: 'Foot valve', value: ({ phi }) => (rising(phi) ? { text: 'open', cls: 'on' } : 'shut') },
        { label: 'Water out', value: ({ s }) => `${(s.mech.litres ?? 0).toFixed(1)} L` },
      ],
    };
  },
};
