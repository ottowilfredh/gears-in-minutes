/* =========================================================================
   SWING CHECK VALVE: a disc hangs from a hinge pin above the seat. Water
   flowing forward pushes it open; when the flow stops it swings down by its
   own weight, and any water trying to run backwards presses it onto the
   seat even harder. No handle, no motor: it works by itself.
   Pipe along X, forward flow toward +X. Hinge pin along Z above the seat.
   b (deg): disc swing, 0 = on the seat (shut), ~62 = held open by the flow.
   Cycle 360: 0..120 forward flow, 120..240 flow stops (disc falls),
   240..360 back pressure (disc sealed), quick reopen at the end.
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const RP = 0.26, L = 1.6, RD = RP + 0.04, HY = RP + 0.07, HX = -0.02;   // pipe radius, half length, disc radius, hinge
const BOPEN = 62;
const C = { fwd: HUES.blue, stop: HUES.ochre, back: HUES.red };
const swingOf = (phi) => {
  const p = mod(phi, 360);
  if (p < 120) return BOPEN + 2.5 * Math.sin(p * D2R * 9);                        // flutters in the stream
  if (p < 240) { const f = smooth(128, 190, p); const bounce = 7 * Math.sin(clamp01((p - 190) / 26) * Math.PI) * (p > 190 ? 1 : 0); return BOPEN * (1 - f) + bounce; }
  return BOPEN * smooth(336, 356, p);
};
const fwdOf = (phi) => { const p = mod(phi, 360); return p < 120 ? 1 : p < 240 ? 1 - smooth(120, 160, p) : smooth(336, 356, p); };
const backOf = (phi) => { const p = mod(phi, 360); return p < 240 ? 0 : smooth(240, 262, p) * (1 - smooth(330, 340, p)); };

export default {
  id: 'checkvalve',
  meta: {
    pageTitle: 'How a Check Valve Works',
    fig: 'Fig. 32',
    caption: 'Swing check valve · hinged disc · seat ring · flow one way only',
    title: 'The valve that lets water <em>go only one way</em>',
    lede: 'A swing check valve has no handle. A hinged disc is pushed open by water going forward and slammed shut by water trying to come back.',
    titleBlock: { title: 'Swing check valve', dwg: 'VLV-32-360' },
    alt: 'Interactive 3D swing check valve with hinged disc, seat ring and water flow',
    layout: 'figure',
  },
  cycle: 360,
  start: 238.2,
  phases: [
    { name: 'Forward flow', nick: 'fwd', list: 'Forward', short: 'FORWARD FLOW', key: 'Flow lifts the disc', color: C.fwd,
      text: 'Water pushing forward lifts the hinged disc off its seat and holds it up out of the way, so the flow passes underneath.' },
    { name: 'Flow stops', nick: 'stop', list: 'Stops', short: 'FLOW STOPS', key: 'Disc swings down by its weight', color: C.stop,
      text: 'When the pump stops, nothing holds the disc up any more. It swings down on its hinge pin under its own weight and lands on the seat.' },
    { name: 'Back pressure', nick: 'back', list: 'Back', short: 'BACK PRESSURE', key: 'Reverse flow presses it shut', color: C.back,
      text: 'Water that tries to run backwards only pushes the disc harder onto the seat. The harder it pushes, the tighter the valve seals.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Valve', short: 'Valve', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'How often the pump starts and stops.',
    input: 0.16,
    target: (x) => 6 + 54 * x,
    inputFormat: (x) => `${(6 + 54 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [6, 2, 1],
  speed: 6,
  gauge: { max: 60, red: 61, minor: 2, major: 10, label: 'Per min', unit: '/min', value: (s) => s.rate, readout: (v) => v.toFixed(0) },
  plot: { label: 'Disc angle vs cycle', x: (phi) => phi / 360, y: (phi) => swingOf(phi), yUnit: 'deg', xTicks: ['flow', 'cycle', 'flow'], yMin: 70 },
  chart: { label: 'Cycle chart', note: 'The disc drops as soon as the forward flow fades.', markers: [] },
  layers: [{ key: 'body', label: 'Body', on: true }, { key: 'water', label: 'Water', on: true }],
  view: PORTRAIT
    ? { target: [0.1, 0.12, 0], dir: [1.2, 0.9, 5.0], radius: 1.15, radiusFigure: 1.15, radiusCompact: 1.15, minDist: 3, maxDist: 30,
        box: [[-1.0, -0.45, -0.5], [1.1, 0.95, 0.5]] }
    : { target: [0.1, 0.12, 0], dir: [1.2, 0.9, 5.0], radius: 1.7, radiusFigure: 1.7, radiusCompact: 1.8, minDist: 3, maxDist: 30,
        box: [[-1.6, -0.45, -0.5], [1.6, 0.95, 0.5]] },
  compactCallouts: [1, 2, 3, 4, 5],

  build(kit, { state }) {
    const { THREE, part, ghost, ghostRings, M, scene, stream, toon } = kit;
    const root = new THREE.Group(); scene.add(root);
    const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
    const xCylG = (r, len, seg = 40, open = false) => new THREE.CylinderGeometry(r, r, len, seg, 1, open).rotateZ(Math.PI / 2);

    // ---- pipe and body ----
    const body = new THREE.Group(); root.add(body);
    for (const s of [-1, 1]) {
      body.add(new THREE.Mesh(xCylG(RP + 0.03, L - 0.6, 40, true).translate(s * (L + 0.6) / 2 + 0.1, 0, 0), M.glass));
      body.add(ghostRings(new THREE.LineCurve3(V(s * 0.7 + 0.1, 0), V(s * L + 0.1, 0)), RP + 0.03, 3));
      body.add(part(xCylG(RP + 0.13, 0.06, 32).translate(s * 0.67 + 0.1, 0, 0), M.steel));     // flanges
    }
    body.add(ghost(new THREE.SphereGeometry(0.5, 40, 24).scale(1.25, 1, 0.8).translate(0.18, 0.06, 0)));  // body chamber
    body.add(part(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 32).translate(0.18, 0.57, 0), M.steel));    // cover
    for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; body.add(part(new THREE.CylinderGeometry(0.025, 0.025, 0.05, 8).translate(0.18 + 0.19 * Math.cos(a), 0.62, 0.19 * Math.sin(a)), M.dark)); }

    // ---- seat ring, slightly tilted like a real swing check ----
    const seatMat = toon('#c9a26b');
    const seat = part(new THREE.TorusGeometry(RP - 0.01, 0.035, 10, 44).rotateY(Math.PI / 2).translate(HX - 0.005, 0, 0), seatMat);
    root.add(seat);
    body.add(part(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 12).rotateX(Math.PI / 2).translate(HX, HY, 0), M.steel));  // hinge pin

    // ---- disc on its arm, pivots about the pin (Z axis) ----
    const swing = new THREE.Group(); swing.position.set(HX, HY, 0); root.add(swing);
    const discMat = toon('#dfe5ee');
    const disc = part(new THREE.CylinderGeometry(RD, RD, 0.05, 44).rotateZ(Math.PI / 2).translate(0.035, -HY, 0), discMat);
    swing.add(disc);
    swing.add(part(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 6).rotateZ(Math.PI / 2).translate(0.085, -HY, 0), M.dark));   // disc nut
    const arm = part(new THREE.BoxGeometry(0.05, HY + 0.02, 0.07).translate(0.1, -HY / 2, 0), M.valve);
    swing.add(arm);
    swing.add(part(new THREE.CylinderGeometry(0.045, 0.045, 0.1, 16).rotateX(Math.PI / 2), M.valve));   // hinge eye

    // ---- water ----
    const water = new THREE.Group(); root.add(water);
    const wMat = toon(HUES.blue, { transparent: true, opacity: 0.16, depthWrite: false });
    water.add(new THREE.Mesh(xCylG(RP - 0.01, L - 0.6).translate(-(L + 0.6) / 2 + 0.1, 0, 0), wMat));
    water.add(new THREE.Mesh(xCylG(RP - 0.01, L - 0.6).translate((L + 0.6) / 2 + 0.1, 0, 0), wMat));
    const lanes = [];
    for (const [y, z] of [[-0.16, 0.06], [-0.06, -0.08], [0.04, 0.08], [0.13, -0.04]]) {
      lanes.push(stream([V(-L, y, z), V(-0.45, y, z), V(0.05, y - 0.06, z), V(0.55, y - 0.04, z), V(L + 0.2, y, z)], C.fwd, { count: 20, size: 6, parent: water }));
    }
    const back = [];
    for (const [y, z] of [[-0.1, 0.07], [0.02, -0.06], [0.12, 0.05]]) {
      back.push(stream([V(L + 0.2, y, z), V(0.8, y, z), V(0.3, y, z), V(0.11, y, z)], C.back, { count: 12, size: 6, parent: water }));
    }

    const base = new THREE.Color('#dfe5ee'), cF = new THREE.Color(C.fwd), cT = new THREE.Color(C.stop), cB = new THREE.Color(C.back), seatBase = new THREE.Color('#c9a26b');
    let last = state.theta;
    function pose(theta) {
      const phi = mod(theta, 360), b = swingOf(phi), fw = fwdOf(phi), bk = backOf(phi), ph = phi < 120 ? 0 : phi < 240 ? 1 : 2;
      swing.rotation.z = b * D2R;
      const d = theta - last; last = theta;
      const st = Math.abs(d) < 180 ? Math.max(0, d) / 100 : 0;
      lanes.forEach((l) => { l.advance(st * 1.3 * fw); l.mat.opacity = 0.95 * clamp01(fw * 1.4); });
      back.forEach((l) => { l.advance(st * 0.5 * bk); l.mat.opacity = 0.9 * bk; });
      const lp = phi - ph * 120, on = smooth(0, 15, lp) * (1 - smooth(105, 120, lp));
      discMat.color.copy(base).lerp(ph === 0 ? cF : ph === 1 ? cT : cB, 0.45 * on);
      seatMat.color.copy(seatBase).lerp(cB, ph === 2 ? 0.6 * on : 0);
      state.mech.b = b; state.mech.fw = fw; state.mech.bk = bk;
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'body') body.visible = on; if (key === 'water') water.visible = on; },
      callouts: [
        { n: 1, name: 'Disc', at: (v) => swing.localToWorld(v.set(0.06, -HY - RD * 0.55, 0.12)) },
        { n: 2, name: 'Hinge pin', at: (v) => v.set(HX, HY, 0.17) },
        { n: 3, name: 'Seat ring', at: (v) => v.set(HX, -RP + 0.01, 0.05) },
        { n: 4, name: 'Arm', at: (v) => swing.localToWorld(v.set(0.12, -HY * 0.45, 0.035)) },
        { n: 5, name: 'Cover', at: (v) => v.set(0.38, 0.58, 0.1) },
        { n: 6, name: 'Pipe', at: (v) => v.set(-1.1, RP + 0.03, 0.05) },
      ],
      readouts: [
        { label: 'Disc', value: ({ s }) => `${Math.max(0, Math.round(s.mech.b ?? 0))} deg` },
        { label: 'Flow', value: ({ s }) => ((s.mech.fw ?? 1) > 0.5 ? { text: 'forward', cls: 'on' } : (s.mech.bk ?? 0) > 0.3 ? { text: 'backward', cls: 'hot' } : 'none') },
        { label: 'Valve', value: ({ s }) => ((s.mech.b ?? 0) > 5 ? { text: 'open', cls: 'on' } : { text: 'shut', cls: 'hot' }) },
        { label: 'Back flow', value: () => 'blocked' },
      ],
    };
  },
};
