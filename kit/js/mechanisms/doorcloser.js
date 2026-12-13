/* =========================================================================
   OVERHEAD DOOR CLOSER (rack and pinion, regular arm). The body sits on the
   door; its pinion shaft carries the main arm, and a forearm links the arm to
   a bracket on the frame. Opening the door turns the pinion, which drives a
   rack piston along the body and compresses a strong spring; oil passes the
   piston freely through a check valve. Closing, the spring pushes the piston
   back, but now the oil must squeeze through a small adjustable valve, so the
   door swings shut slowly (sweep). In the last ~12 deg a second, larger
   channel opens and the door snaps into the latch (latch speed).
   Top view in XZ, hinge axis = Y at the origin, door closed along +X and
   opening toward +Z. 1 unit = 500 mm (door shown 600 mm of its width).
   Cycle 360: 0..120 open, 120..240 close (sweep), 240..360 latch.
   ========================================================================= */
import { HUES, D2R, mod, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const PX = 0.3, PZ = 0.1, BY = -0.12;                  // pinion on the door (local), body height
const FX = 0.95, FZ = 0.2, LA = 0.55, LB = 0.6;          // frame bracket, arm, forearm
const RP = 0.045, OPEN = 90, SWEEP = 12;
const C = { open: HUES.blue, close: HUES.ochre, latch: HUES.red };

const doorOf = (phi) => {
  const q = mod(phi, 360);
  if (q < 120) return OPEN * smooth(10, 100, q);
  if (q < 240) return OPEN - (OPEN - SWEEP) * smooth(126, 236, q);
  return SWEEP * (1 - smooth(248, 266, q));
};
const P = (d) => { const c = Math.cos(d * D2R), s = Math.sin(d * D2R); return [PX * c - PZ * s, PX * s + PZ * c]; };
function linkage(d) {
  const [px, pz] = P(d), dx = FX - px, dz = FZ - pz, L = Math.hypot(dx, dz);
  const a = (LA * LA - LB * LB + L * L) / (2 * L), h = Math.sqrt(Math.max(0, LA * LA - a * a));
  const mx = px + a * dx / L, mz = pz + a * dz / L;
  const e1 = [mx - h * dz / L, mz + h * dx / L], e2 = [mx + h * dz / L, mz - h * dx / L];
  const E = e1[1] > e2[1] ? e1 : e2;
  return { px, pz, ex: E[0], ez: E[1], phi: Math.atan2(E[1] - pz, E[0] - px) };
}
const rel = (d) => linkage(d).phi - d * D2R;
const REL0 = rel(0), SGN = Math.sign(rel(OPEN) - REL0) || 1;
const strokeOf = (d) => RP * SGN * (rel(d) - REL0);       // rack travel, grows as the door opens
const SMAX = strokeOf(OPEN);

export default {
  id: 'doorcloser',
  meta: {
    pageTitle: 'How a Door Closer Works',
    fig: 'Fig. 47',
    caption: 'Overhead door closer · rack and pinion · spring · oil valves · arm linkage',
    title: 'How a door closer <em>shuts the door gently</em>',
    lede: 'A door closer is a spring that wants to slam the door and a pocket of oil that will not let it. Two tiny valves set how fast it swings and how hard it latches.',
    titleBlock: { title: 'Door closer', dwg: 'KIT-47-360' },
    alt: 'Interactive 3D overhead door closer with body, pinion, rack piston, spring, oil valve channel, main arm, forearm, frame bracket and door',
    layout: 'figure',
  },
  cycle: 360,
  start: 267.1,
  phases: [
    { name: 'Open', nick: 'open', list: 'Open', short: 'OPEN', key: 'Pinion squeezes the spring', color: C.open,
      text: 'Open the door and the arm turns a small gear inside the closer. The gear drives a toothed piston along the body and squeezes a strong spring. Oil flows past freely.' },
    { name: 'Close', nick: 'close', list: 'Close', short: 'CLOSE', key: 'Oil slows the spring', color: C.close,
      text: 'Let go and the spring pushes the piston back. But the oil now has to squeeze through a tiny valve, so the door swings shut slowly instead of slamming.' },
    { name: 'Latch', nick: 'latch', list: 'Latch', short: 'LATCH', key: 'Second valve for the last bit', color: C.latch,
      text: 'For the last few degrees a second, bigger channel opens. The door speeds up just enough to push its latch home.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Door', short: 'Door', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'Openings per minute.',
    input: 0.05,
    target: (x) => 3 + 27 * x,
    inputFormat: (x) => `${(3 + 27 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [2, 1, 0.5],
  speed: 2,
  gauge: { max: 100, red: 101, minor: 5, major: 30, label: 'Door', unit: 'deg', value: (s) => s.mech.door ?? 0, readout: (v) => v.toFixed(0) },
  plot: { label: 'Door angle vs cycle', x: (phi) => phi / 360, y: (phi) => doorOf(phi), yUnit: 'deg', xTicks: ['shut', 'cycle', 'shut'], yMin: 0 },
  chart: { label: 'Cycle chart', note: 'Sweep valve for the slow swing, latch valve for the last 12 degrees.', markers: [] },
  layers: [{ key: 'frame', label: 'Frame', on: true }],
  view: PORTRAIT
    ? { target: [0.45, -0.12, 0.3], dir: [0.9, 2.2, 1.7], radius: 0.62, radiusFigure: 0.62, radiusCompact: 0.62, minDist: 3, maxDist: 30,
        box: [[-0.45, -0.7, -0.2], [1.3, 0.35, 1.3]] }
    : { target: [0.35, -0.15, 0.45], dir: [0.9, 2.2, 1.7], radius: 1.2, radiusFigure: 1.2, radiusCompact: 1.2, minDist: 3, maxDist: 30,
        box: [[-0.45, -0.7, -0.2], [1.3, 0.35, 1.3]] },
  compactCallouts: [1, 2, 3, 4, 5, 6],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon, springGeometry, gearGeometry } = kit;
    const root = new THREE.Group(); scene.add(root);

    // ---- frame head, hinge, bracket ----
    const frame = new THREE.Group(); root.add(frame);
    frame.add(ghost(new THREE.BoxGeometry(1.5, 0.22, 0.14).translate(0.55, 0.13, -0.05)));
    frame.add(ghost(new THREE.BoxGeometry(0.12, 0.9, 0.14).translate(-0.08, -0.35, -0.05)));
    root.add(part(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 16).translate(0, -0.4, 0.01), M.dark));
    root.add(part(new THREE.BoxGeometry(0.12, 0.08, FZ - 0.02).translate(FX, 0.07, (FZ + 0.02) / 2), toon('#dfe4ec')));
    root.add(part(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 16).translate(FX, 0.06, FZ), M.dark));

    // ---- door (rotates about Y) with the closer body on it ----
    const door = new THREE.Group(); root.add(door);
    const doorMat = toon('#eef1f5', { transparent: true, opacity: 0.55, depthWrite: false });
    const dg = new THREE.BoxGeometry(1.2, 0.8, 0.08).translate(0.62, -0.42, -0.04);
    door.add(new THREE.Mesh(dg, doorMat)); door.add(ghost(dg));
    door.add(part(new THREE.BoxGeometry(0.62, 0.04, 0.12).translate(0.33, BY - 0.085, PZ - 0.02), toon('#dfe4ec')));
    const bodyGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.6, 32).rotateZ(Math.PI / 2).translate(0.33, BY, PZ);
    const oilMat = toon('#e9c46a', { transparent: true, opacity: 0.18, depthWrite: false });
    door.add(new THREE.Mesh(bodyGeo, oilMat)); door.add(ghost(bodyGeo));
    for (const x of [0.03, 0.63]) door.add(part(new THREE.CylinderGeometry(0.078, 0.078, 0.02, 32).rotateZ(Math.PI / 2).translate(x, BY, PZ), toon('#c3ccd8')));
    // valve channel with moving oil drops
    const chanMat = toon('#e9c46a', { transparent: true, opacity: 0.35, depthWrite: false });
    door.add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.56, 10).rotateZ(Math.PI / 2).translate(0.33, BY - 0.06, PZ + 0.05), chanMat));
    const valveMat = toon('#c3ccd8');
    const valves = [0.12, 0.2].map((x) => { const v = part(new THREE.CylinderGeometry(0.014, 0.014, 0.06, 10).translate(x, BY - 0.06, PZ + 0.09).rotateX(0), valveMat); door.add(v); return v; });
    const dropMat = toon('#d9a520');
    const drops = Array.from({ length: 7 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), dropMat); door.add(m); return m; });
    // piston + rack, spring
    const pistonMat = toon('#c3ccd8');
    const piston = new THREE.Group(); door.add(piston);
    piston.add(part(new THREE.CylinderGeometry(0.066, 0.066, 0.05, 28).rotateZ(Math.PI / 2).translate(0.4, BY, PZ), pistonMat));
    piston.add(part(new THREE.BoxGeometry(0.24, 0.03, 0.022).translate(0.27, BY, PZ + RP + 0.012), pistonMat));
    for (let k = 0; k < 9; k++) piston.add(part(new THREE.BoxGeometry(0.012, 0.03, 0.014).translate(0.17 + k * 0.025, BY, PZ + RP + 0.001), pistonMat, { edges: 0 }));
    const springMat = toon('#c3ccd8');
    const spring = part(springGeometry(0.052, 8, 0.009), springMat, { outline: false });
    spring.rotation.z = Math.PI / 2; spring.position.set(0.62, BY, PZ); door.add(spring);
    // pinion + shaft
    const pinMat = toon('#c3ccd8');
    const pin = new THREE.Group(); pin.position.set(PX, BY, PZ); door.add(pin);
    pin.add(part(gearGeometry(RP, 12, 0.03, 0.01, 0.012).rotateZ(Math.PI / 2), pinMat));
    pin.add(part(new THREE.CylinderGeometry(0.018, 0.018, 0.2, 12).translate(0, 0.1, 0), M.dark));

    // ---- arms (world) ----
    const armMat = toon('#eef1f5');
    const arm = new THREE.Group(); root.add(arm);
    arm.add(part(new THREE.BoxGeometry(LA + 0.06, 0.025, 0.05).translate(LA / 2, 0, 0), armMat));
    const fore = new THREE.Group(); root.add(fore);
    fore.add(part(new THREE.BoxGeometry(LB + 0.04, 0.02, 0.035).translate(LB / 2, 0, 0), armMat));
    const elbow = part(new THREE.CylinderGeometry(0.02, 0.02, 0.07, 12), M.dark); root.add(elbow);

    const cO = new THREE.Color(C.open), cC = new THREE.Color(C.close), cL = new THREE.Color(C.latch);
    const base = new THREE.Color('#c3ccd8'), aB = new THREE.Color('#eef1f5'), oil0 = new THREE.Color('#e9c46a');
    let flowPhase = 0, lastTheta = null;
    function pose(theta) {
      const phi = mod(theta, 360), d = doorOf(phi), L = linkage(d), s = strokeOf(d);
      const ph = phi < 120 ? 0 : phi < 240 ? 1 : 2, lp = phi - ph * 120, glow = smooth(0, 15, lp) * (1 - smooth(105, 120, lp));
      door.rotation.y = -d * D2R;
      pin.rotation.y = -(L.phi - d * D2R);
      piston.position.x = s;
      spring.scale.y = Math.max(0.05, 0.62 - (0.425 + s));
      arm.position.set(L.px, 0.02, L.pz); arm.rotation.y = -L.phi;
      fore.position.set(L.ex, 0.05, L.ez); fore.rotation.y = -Math.atan2(FZ - L.ez, FX - L.ex);
      elbow.position.set(L.ex, 0.035, L.ez);
      // oil drops run along the channel while the door is closing
      const rate = -(doorOf(phi + 0.5) - doorOf(phi - 0.5));
      const closing = rate > 0.01;
      if (lastTheta !== null) flowPhase += Math.max(0, rate) * 0.02;
      lastTheta = theta;
      const fp = rate > 0.01 ? (phi * (ph === 2 ? 0.06 : 0.02)) % 1 : 0;
      drops.forEach((m, i) => { m.visible = closing; m.position.set(0.06 + 0.54 * ((i / drops.length + fp) % 1), BY - 0.06, PZ + 0.05); });
      armMat.color.copy(aB).lerp(cO, ph === 0 ? 0.45 * glow : 0);
      pinMat.color.copy(base).lerp(cO, ph === 0 ? 0.6 * glow : 0);
      pistonMat.color.copy(base).lerp(cO, ph === 0 ? 0.4 * glow : 0);
      springMat.color.copy(base).lerp(cC, ph === 1 ? 0.7 * glow : 0);
      valveMat.color.copy(base).lerp(ph === 2 ? cL : cC, ph >= 1 ? 0.7 * glow : 0);
      chanMat.color.copy(oil0).lerp(ph === 2 ? cL : cC, ph >= 1 ? 0.5 * glow : 0);
      doorMat.color.copy(aB).lerp(cL, ph === 2 ? 0.25 * glow : 0);
      state.mech.door = d; state.mech.spring = 60 + 380 * s / SMAX;
      state.mech.valve = rate < -0.01 ? 'check valve open' : !closing ? 'shut' : d > SWEEP ? 'sweep valve' : 'latch valve';
    }
    const v2 = new THREE.Vector3();
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'frame') frame.visible = on; },
      callouts: [
        { n: 1, name: 'Arm', at: (v) => arm.localToWorld(v.set(LA * 0.6, 0.015, 0)) },
        { n: 2, name: 'Pinion', at: (v) => pin.localToWorld(v.set(0, 0.0, RP)) },
        { n: 3, name: 'Spring', at: (v) => door.localToWorld(v.set(0.56, BY + 0.05, PZ)) },
        { n: 4, name: 'Oil valves', at: (v) => door.localToWorld(v.set(0.16, BY - 0.06, PZ + 0.11)) },
        { n: 5, name: 'Rack piston', at: (v) => door.localToWorld(v.set(0.4 + strokeOf(doorOf(state.theta)), BY + 0.06, PZ)) },
        { n: 6, name: 'Door', at: (v) => door.localToWorld(v.set(1.0, -0.5, 0)) },
        { n: 7, name: 'Forearm', at: (v) => fore.localToWorld(v2.set(LB * 0.5, 0.01, 0)) && v.copy(v2) },
      ],
      readouts: [
        { label: 'Door', value: ({ s }) => `${(s.mech.door ?? 0).toFixed(0)} deg` },
        { label: 'Spring', value: ({ s }) => `${(s.mech.spring ?? 0).toFixed(0)} N` },
        { label: 'Oil path', value: ({ s }) => (s.mech.valve === 'sweep valve' || s.mech.valve === 'latch valve' ? { text: s.mech.valve, cls: 'hot' } : (s.mech.valve ?? 'shut')) },
        { label: 'Sweep', value: () => '90 to 12 deg in about 5 s' },
      ],
    };
  },
};
