/* =========================================================================
   GATE VALVE (rising stem): a flat wedge gate slides down across the pipe.
   The handwheel turns a nut held in the yoke; the nut screws the stem, and
   the gate on its end, up or down. Many turns of the wheel for one stroke.
   Pipe along X, stem along Y. g: 0 = gate up (open), 1 = gate down (shut).
   Cycle 360: 0..120 open, 120..240 closing (the wheel turns, the gate
   drops), 240..360 shut, with a quick reopen at the end so the loop closes.
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const RP = 0.26, L = 1.6;                         // pipe radius, half pipe length
const GH = 2 * RP + 0.1, GW = 2 * RP + 0.12, GT = 0.1; // gate height, width (z), thickness (x)
const YO = RP + GH / 2 + 0.04, YS = 0;             // gate centre open / shut
const STEM = 1.32, TURNS = 5;                       // stem length above the gate, wheel turns per stroke
const YWHEEL = 1.5;
const C = { open: HUES.blue, close: HUES.ochre, shut: HUES.red };
const gateOf = (phi) => {
  const p = mod(phi, 360);
  if (p < 120) return 0;
  if (p < 240) return smooth(128, 232, p);
  return 1 - smooth(334, 358, p);
};
// fraction of the pipe bore left open below the gate's lower edge
const flowOf = (g) => {
  const tt = Math.max(-1, Math.min(1, 1 - 2 * g));   // lower edge height / RP, 1 .. -1
  return clamp01((Math.acos(-tt) + tt * Math.sqrt(1 - tt * tt)) / Math.PI);
};

export default {
  id: 'gatevalve',
  meta: {
    pageTitle: 'How a Gate Valve Works',
    fig: 'Fig. 31',
    caption: 'Rising stem gate valve · wedge gate · threaded stem · handwheel and yoke',
    title: 'Why a gate valve takes <em>so many turns</em>',
    lede: 'A flat gate slides down across the pipe like a guillotine. The handwheel drives it on a screw, so it takes several turns to close.',
    titleBlock: { title: 'Gate valve', dwg: 'VLV-31-360' },
    alt: 'Interactive 3D gate valve with wedge gate, rising threaded stem, yoke and handwheel',
    layout: 'figure',
  },
  cycle: 360,
  start: 267.1,
  phases: [
    { name: 'Open', nick: 'open', list: 'Open', short: 'OPEN', key: 'Gate pulled up out of the bore', color: C.open,
      text: 'The gate sits up inside the bonnet, clear of the pipe, so the bore is completely open and water passes straight through.' },
    { name: 'Closing', nick: 'close', list: 'Closing', short: 'CLOSING', key: 'Wheel turns, screw lowers the gate', color: C.close,
      text: 'Turning the wheel turns a nut in the yoke. The nut screws the stem down, and the gate on its end slides across the flow.' },
    { name: 'Shut', nick: 'shut', list: 'Shut', short: 'SHUT', key: 'Wedge jammed between two seats', color: C.shut,
      text: 'At the bottom the wedge shaped gate jams between two seats, sealing on both faces. The stem has sunk down into the wheel.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Valve', short: 'Valve', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'How often the valve is opened and shut.',
    input: 0.14,
    target: (x) => 6 + 54 * x,
    inputFormat: (x) => `${(6 + 54 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [6, 2, 1],
  speed: 6,
  gauge: { max: 60, red: 61, minor: 2, major: 10, label: 'Per min', unit: '/min', value: (s) => s.rate, readout: (v) => v.toFixed(0) },
  plot: { label: 'Flow vs cycle', x: (phi) => phi / 360, y: (phi) => 100 * flowOf(gateOf(phi)), yUnit: '% flow', xTicks: ['open', 'cycle', 'open'], yMin: 100 },
  chart: { label: 'Cycle chart', note: 'The flow falls slowly at first and fast at the end.', markers: [] },
  layers: [{ key: 'body', label: 'Body', on: true }, { key: 'water', label: 'Water', on: true }],
  view: PORTRAIT
    ? { target: [0, 0.85, 0], dir: [2.0, 1.1, 5.0], radius: 1.3, radiusFigure: 1.3, radiusCompact: 1.3, minDist: 3, maxDist: 30,
        box: [[-1.0, -0.45, -0.5], [1.0, 2.3, 0.5]] }
    : { target: [0, 0.85, 0], dir: [2.0, 1.1, 5.0], radius: 1.9, radiusFigure: 1.9, radiusCompact: 2.0, minDist: 3, maxDist: 30,
        box: [[-1.6, -0.45, -0.5], [1.6, 2.3, 0.5]] },
  compactCallouts: [1, 2, 3, 4, 5],

  build(kit, { state }) {
    const { THREE, part, ghost, ghostRings, M, scene, stream, toon } = kit;
    const root = new THREE.Group(); scene.add(root);
    const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
    const xCylG = (r, len, seg = 40, open = false) => new THREE.CylinderGeometry(r, r, len, seg, 1, open).rotateZ(Math.PI / 2);

    // ---- pipe, body, bonnet, yoke ----
    const body = new THREE.Group(); root.add(body);
    for (const s of [-1, 1]) {
      body.add(new THREE.Mesh(xCylG(RP + 0.03, L - 0.45, 40, true).translate(s * (L + 0.45) / 2, 0, 0), M.glass));
      body.add(ghostRings(new THREE.LineCurve3(V(s * 0.5, 0), V(s * L, 0)), RP + 0.03, 3));
      body.add(part(xCylG(RP + 0.13, 0.06, 32).translate(s * 0.47, 0, 0), M.steel));      // flanges
    }
    body.add(ghost(new THREE.BoxGeometry(0.62, 0.78, GW + 0.14).translate(0, 0.02, 0)));           // valve body
    body.add(ghost(new THREE.BoxGeometry(0.34, 0.72, GW + 0.08).translate(0, 0.76, 0)));           // bonnet
    body.add(part(new THREE.BoxGeometry(0.5, 0.06, GW + 0.16).translate(0, 1.14, 0), M.steel));     // bonnet flange
    for (const s of [-1, 1]) body.add(part(new THREE.BoxGeometry(0.06, 0.34, 0.08).translate(s * 0.2, 1.33, 0), M.steel)); // yoke legs
    body.add(part(new THREE.BoxGeometry(0.5, 0.06, 0.14).translate(0, YWHEEL - 0.03, 0), M.steel)); // yoke bridge
    body.add(part(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 20).translate(0, 1.2, 0), M.dark));  // packing gland

    // ---- seats ----
    const seatMat = toon('#c9a26b');
    const seats = [];
    for (const s of [-1, 1]) {
      const m = part(new THREE.TorusGeometry(RP + 0.01, 0.03, 10, 40).rotateY(Math.PI / 2).translate(s * (GT / 2 + 0.03), 0, 0), seatMat);
      root.add(m); seats.push(m);
    }

    // ---- gate and stem (move together along Y) ----
    const gateMat = toon('#dfe5ee');
    const mover = new THREE.Group(); root.add(mover);
    const ws = new THREE.Shape();                                      // wedge seen from the side (x, y): thicker at the top
    ws.moveTo(-GT / 2 + 0.015, -GH / 2); ws.lineTo(GT / 2 - 0.015, -GH / 2); ws.lineTo(GT / 2, GH / 2); ws.lineTo(-GT / 2, GH / 2); ws.closePath();
    const gate = part(new THREE.ExtrudeGeometry(ws, { depth: GW, bevelEnabled: false }).translate(0, 0, -GW / 2), gateMat);
    mover.add(gate);
    const stem = part(new THREE.CylinderGeometry(0.045, 0.045, STEM, 20).translate(0, GH / 2 + STEM / 2, 0), M.valve);
    mover.add(stem);
    const threadMat = toon('#9aa3b2');
    for (let y = GH / 2 + STEM * 0.45; y < GH / 2 + STEM - 0.02; y += 0.045) {
      mover.add(new THREE.Mesh(new THREE.TorusGeometry(0.047, 0.008, 6, 20).rotateX(Math.PI / 2).translate(0, y, 0), threadMat));
    }
    mover.add(part(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 20).translate(0, GH / 2 + STEM, 0), M.dark));

    // ---- handwheel (turns, stays at the same height) ----
    const wheel = new THREE.Group(); wheel.position.y = YWHEEL + 0.06; root.add(wheel);
    const wheelMat = toon(HUES.red);
    wheel.add(part(new THREE.TorusGeometry(0.42, 0.035, 12, 64).rotateX(Math.PI / 2), wheelMat));
    for (let k = 0; k < 3; k++) {
      const sp = part(new THREE.CylinderGeometry(0.022, 0.022, 0.4, 10).rotateZ(Math.PI / 2).translate(0.21, 0, 0), wheelMat);
      sp.rotation.y = (k * 2 * Math.PI) / 3; wheel.add(sp);
    }
    wheel.add(part(new THREE.CylinderGeometry(0.09, 0.09, 0.1, 6), M.copper));   // nut / hub
    wheel.add(part(new THREE.SphereGeometry(0.04, 12, 8).translate(0.42, 0.05, 0), M.dark)); // knob marks the turns

    // ---- water ----
    const water = new THREE.Group(); root.add(water);
    const wMat = toon(HUES.blue, { transparent: true, opacity: 0.16, depthWrite: false });
    water.add(new THREE.Mesh(xCylG(RP - 0.01, L - 0.4).translate(-(L + 0.4) / 2, 0, 0), wMat));
    const wR = new THREE.Mesh(xCylG(RP - 0.01, L - 0.4).translate((L + 0.4) / 2, 0, 0), wMat.clone()); water.add(wR);
    const laneY = [-0.17, -0.06, 0.06, 0.17];
    const lanes = laneY.map((y, k) => {
      const z = k % 2 ? 0.08 : -0.06;
      const s = stream([V(-L, y, z), V(-0.3, y, z), V(0.3, y, z), V(L, y, z)], C.open, { count: 20, size: 6, parent: water });
      s.y = y; return s;
    });
    const stuck = stream([V(-L, 0.04, 0.1), V(-0.6, 0.04, 0.1), V(-GT / 2 - 0.05, 0.04, 0.1)], C.shut, { count: 10, size: 6, parent: water });

    const base = new THREE.Color('#dfe5ee'), cO = new THREE.Color(C.open), cC = new THREE.Color(C.close), cS = new THREE.Color(C.shut), seatBase = new THREE.Color('#c9a26b');
    let last = state.theta;
    function pose(theta) {
      const phi = mod(theta, 360), g = gateOf(phi), f = flowOf(g), ph = phi < 120 ? 0 : phi < 240 ? 1 : 2;
      mover.position.y = YO + (YS - YO) * g;
      wheel.rotation.y = -g * TURNS * 2 * Math.PI;
      const edge = mover.position.y - GH / 2;                    // lower edge of the gate
      const d = theta - last; last = theta;
      const st = Math.abs(d) < 180 ? Math.max(0, d) / 100 : 0;
      lanes.forEach((l) => { const open = clamp01((edge - l.y) / 0.06); l.advance(st * 1.2 * Math.max(f, 0.15) * (open > 0 ? 1 : 0)); l.mat.opacity = 0.95 * open; });
      stuck.advance(0);
      stuck.mat.opacity = 0.9 * clamp01((g - 0.85) / 0.12);
      wR.material.opacity = 0.16 * clamp01(0.3 + f);
      const lp = phi - ph * 120, on = smooth(0, 15, lp) * (1 - smooth(105, 120, lp));
      gateMat.color.copy(base).lerp(ph === 0 ? cO : ph === 1 ? cC : cS, 0.45 * on);
      seatMat.color.copy(seatBase).lerp(cS, ph === 2 ? 0.6 * on : 0);
      state.mech.g = g; state.mech.f = f;
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'body') body.visible = on; if (key === 'water') water.visible = on; },
      callouts: [
        { n: 1, name: 'Handwheel', at: (v) => wheel.localToWorld(v.set(-0.42, 0, 0)) },
        { n: 2, name: 'Threaded stem', at: (v) => mover.localToWorld(v.set(0.05, GH / 2 + STEM * 0.82, 0)) },
        { n: 3, name: 'Wedge gate', at: (v) => mover.localToWorld(v.set(GT / 2, -GH * 0.15, GW / 2)) },
        { n: 4, name: 'Seats', at: (v) => v.set(GT / 2 + 0.03, -RP, 0.05) },
        { n: 5, name: 'Bonnet', at: (v) => v.set(0.17, 0.85, (GW + 0.08) / 2) },
        { n: 6, name: 'Pipe', at: (v) => v.set(-1.2, RP + 0.03, 0.05) },
      ],
      readouts: [
        { label: 'Wheel', value: ({ s }) => `${((s.mech.g ?? 0) * TURNS).toFixed(1)} turns` },
        { label: 'Gate down', value: ({ s }) => `${Math.round(100 * (s.mech.g ?? 0))}%` },
        { label: 'Flow', value: ({ s }) => { const f = s.mech.f ?? 1; return { text: `${Math.round(100 * f)}%`, cls: f > 0.5 ? 'on' : f < 0.02 ? 'hot' : '' }; } },
        { label: 'Valve', value: ({ s }) => ((s.mech.g ?? 0) < 0.01 ? { text: 'open', cls: 'on' } : (s.mech.g ?? 0) > 0.99 ? { text: 'shut', cls: 'hot' } : 'closing') },
      ],
    };
  },
};
