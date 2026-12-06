/* =========================================================================
   DISC DETAINER LOCK: a lock with rotating discs instead of pins.
   Seven discs sit in a turning core, each with a gate notch cut in its rim
   at a different angle. Turning the key rotates every disc by a different
   amount (set by the key's cuts) until all the gates line up under the
   sidebar. The sidebar drops into the gates, out of its groove in the
   housing, and the whole core can turn and throw the bolt.
   theta = one cycle of use: set the discs (0-120), sidebar in and core turns
   (120-240), turn back and reset (240-360).
   Lock frame: x along the core (key goes in along +x), y up to the sidebar.
   ?portrait stands the lock up so the key comes in from below.
   ========================================================================= */
import { HUES, D2R, mod, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const N = 7, PITCH = 0.3, X0 = 0.3, DT = 0.2;            // discs: count, spacing, first position, thickness
const RD = 0.55;                                          // disc radius
const A = [60, 20, 75, 35, 85, 50, 10];                   // how far the key turns each disc (its cuts), degrees
const DROP = 0.12;                                        // sidebar travel into the gates
const LEN = X0 + (N - 1) * PITCH + 0.4;                   // core length
const CAM_R = 0.34;

/** Key angle, core turn, sidebar drop (0..1) for a cycle angle phi. */
function use(phi) {
  if (phi < 120) return { key: 90 * smooth(4, 116, phi), core: 0 };
  if (phi < 240) { const c = 90 * smooth(124, 234, phi); return { key: 90 + c, core: c }; }
  if (phi < 300) { const c = 90 * (1 - smooth(242, 298, phi)); return { key: 90 + c, core: c }; }
  return { key: 90 * (1 - smooth(302, 356, phi)), core: 0 };
}
/** Disc i angle relative to the core: the key picks it up late enough that it ends exactly a_i on. 0 = gate at the top. */
const discAngle = (i, key) => -A[i] + Math.min(A[i], Math.max(0, Math.min(key, 90) - (90 - A[i])));
const sidebarIn = (core) => smooth(0, 15, core);          // the groove's slope pushes the sidebar in as the core starts to turn

export default {
  id: 'disc',
  meta: {
    pageTitle: 'How a Disc Detainer Lock Works',
    fig: 'Fig. 27',
    caption: 'Disc detainer lock · 7 rotating discs · sidebar and core',
    title: 'A lock with <em>no pins at all</em>',
    lede: 'Seven discs, each with a notch. The key turns every disc a different amount until the notches line up.',
    titleBlock: { title: 'Disc detainer lock', dwg: 'LCK-27-360' },
    alt: 'Interactive 3D disc detainer lock with rotating discs, sidebar and core',
    layout: 'figure',
  },
  cycle: 360,
  start: 247.0,
  phases: [
    { name: 'Key turns the discs', nick: 'set', list: 'Set', short: 'SET', key: 'Discs rotate', color: HUES.blue,
      text: 'The key turns, and each disc is caught by its own cut on the key. Some start moving at once, some only near the end, so each disc turns by a different amount. When the key stops, every notch has come round to the top.' },
    { name: 'Sidebar drops, core turns', nick: 'turn', list: 'Turn', short: 'TURN', key: 'Sidebar in the gates', color: HUES.red,
      text: 'With all seven notches in a row, the sidebar can slide down into them and out of its groove in the housing. Nothing holds the core any more, so it turns with the key and the cam pulls the bolt in.' },
    { name: 'Back to zero', nick: 'reset', list: 'Reset', short: 'RESET', key: 'Discs scrambled', color: HUES.grey,
      text: 'Turn back: the groove pushes the sidebar out, then the key spins every disc back to its start. The notches scatter again and the core is held fast.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Lock', short: 'Lock', offset: [0] },
  driver: {
    inputLabel: 'Unlocks',
    inputHint: 'One cycle is setting the discs, turning the core and turning back.',
    input: 0.11,
    target: (x) => 6 + 54 * x,
    inputFormat: (x) => `${(6 + 54 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [6, 2, 1],
  speed: 6,
  gauge: { max: 60, red: 61, minor: 2, major: 10, label: 'Per min', unit: '/min', value: (s) => s.rate, readout: (v) => v.toFixed(0) },
  plot: { label: 'Core turn vs cycle', x: (phi) => phi / 360, y: (phi) => use(phi).core, yUnit: 'deg', xTicks: ['0', 'cycle', '1'], yMin: 100 },
  chart: { label: 'Cycle chart', note: 'Drag to scrub: the core can only turn once all seven notches sit under the sidebar.', markers: [{ at: 120, kind: 'tick' }] },
  layers: [{ key: 'housing', label: 'Housing', on: true }, { key: 'core', label: 'Core', on: true }],
  view: PORTRAIT
    ? { target: [0.05, 1.05, 0], dir: [2.4, 1.6, 6.0], radius: 1.85, radiusFigure: 1.85, radiusCompact: 1.7, minDist: 4, maxDist: 30,
        box: [[-1.0, -0.95, -0.9], [1.6, 3.25, 0.9]] }
    : { target: [1.1, 0, 0], dir: [2.4, 1.6, 6.0], radius: 2.1, radiusFigure: 2.0, radiusCompact: 2.4, minDist: 4, maxDist: 30,
        box: [[-0.95, -1.6, -0.9], [3.25, 1.0, 0.9]] },
  compactCallouts: [1, 2, 3, 4, 5, 6],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon } = kit;
    const root = new THREE.Group(); scene.add(root);
    const lock = new THREE.Group(); root.add(lock);
    if (PORTRAIT) lock.rotation.z = Math.PI / 2;
    const spin = new THREE.Group(); spin.rotation.x = PORTRAIT ? 1.5 : -0.9; lock.add(spin);   // sidebar side turned toward the viewer
    const xCyl = (r, len, seg = 48) => new THREE.CylinderGeometry(r, r, len, seg).rotateZ(Math.PI / 2);
    // a flat shape (X = -z, Y = y) turned so it lies in the y-z plane, thickness along x
    const yz = (shape, t) => new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 32 }).translate(0, 0, -t / 2).rotateY(Math.PI / 2);
    const red = toon(HUES.red);

    // ---- housing with the sidebar groove (ghosted) ----
    const housing = new THREE.Group(); spin.add(housing);
    const shell = ghost(xCyl(RD + 0.22, LEN, 48)); shell.position.x = LEN / 2; housing.add(shell);
    const groove = ghost(new THREE.BoxGeometry(LEN - 0.1, 0.14, 0.2)); groove.position.set(LEN / 2, RD + 0.13, 0); housing.add(groove);

    // ---- core: glass sleeve, discs, key, sidebar all turn together ----
    const core = new THREE.Group(); spin.add(core);
    const sleeve = new THREE.Mesh(xCyl(RD + 0.05, LEN, 48), M.glass); sleeve.position.x = LEN / 2; core.add(sleeve);
    const face = part(new THREE.RingGeometry(RD - 0.02, RD + 0.05, 48).rotateY(Math.PI / 2), M.steel); face.position.x = -0.001; core.add(face);

    const discs = [];
    const mats = [M.alloy, M.valve];
    for (let i = 0; i < N; i++) {
      const s = new THREE.Shape();
      const half = 0.075 / RD, K = 96;
      for (let k = 0; k <= K; k++) {                       // rim with a gate notch at the top (+Y)
        const t = Math.PI / 2 + half + (k / K) * (Math.PI * 2 - 2 * half);
        k ? s.lineTo(Math.cos(t) * RD, Math.sin(t) * RD) : s.moveTo(Math.cos(t) * RD, Math.sin(t) * RD);
      }
      const yIn = RD - DROP - 0.02;
      s.lineTo(Math.cos(Math.PI / 2 - half) * RD, yIn); s.lineTo(Math.cos(Math.PI / 2 + half) * RD, yIn);
      const kh = new THREE.Path();                          // key hole: a half-moon slot with room to turn
      kh.absarc(0, 0, 0.17, 0, Math.PI, false); kh.lineTo(-0.17, -0.04); kh.lineTo(0.17, -0.04); kh.lineTo(0.17, 0);
      s.holes.push(kh);
      const g = new THREE.Group(); g.position.x = X0 + i * PITCH; core.add(g);
      g.add(part(yz(s, DT), mats[i % 2]));
      const mk = new THREE.Mesh(new THREE.BoxGeometry(DT + 0.004, 0.035, 0.035), red); mk.position.set(0, RD - DROP - 0.04, 0); g.add(mk);
      discs.push(g);
    }
    const key = new THREE.Group(); core.add(key);
    key.add(part(new THREE.BoxGeometry(LEN + 0.15, 0.2, 0.08).translate((LEN + 0.15) / 2 - 0.15, 0.06, 0), M.steel));
    const bowS = new THREE.Shape(); bowS.absarc(0, 0, 0.4, 0, Math.PI * 2, false); bowS.holes.push(new THREE.Path().absarc(0, -0.18, 0.1, 0, Math.PI * 2, true));
    const bow = part(new THREE.ExtrudeGeometry(bowS, { depth: 0.1, bevelEnabled: false }).translate(0, 0, -0.05), M.alloy);
    bow.position.set(-0.55, 0.06, 0); key.add(bow);
    key.add(part(new THREE.BoxGeometry(0.2, 0.32, 0.12).translate(-0.2, 0.06, 0), M.alloy));
    const sidebar = part(new THREE.BoxGeometry(N * PITCH, 0.14, 0.1), M.copper);
    const sbX = X0 + ((N - 1) * PITCH) / 2;
    sidebar.position.set(sbX, RD + 0.05, 0); core.add(sidebar);

    // ---- cam and bolt at the back ----
    const cam = new THREE.Group(); cam.position.x = LEN + 0.08; core.add(cam);
    const camPlate = part(new THREE.BoxGeometry(0.12, 0.22, CAM_R + 0.14).translate(0, 0, -(CAM_R + 0.14) / 2 + 0.11), M.steel); cam.add(camPlate);
    const camPin = part(xCyl(0.06, 0.3, 20), M.dark); camPin.position.set(0.18, 0, -CAM_R); cam.add(camPin);
    const boltG = new THREE.Group(); spin.add(boltG);
    const bolt = new THREE.Group(); bolt.position.x = LEN + 0.26; boltG.add(bolt);
    const bShape = new THREE.Shape();
    bShape.moveTo(-0.52, 0.17); bShape.lineTo(0.14, 0.17); bShape.lineTo(0.14, -0.3); bShape.lineTo(-0.12, -0.3);
    bShape.lineTo(-0.12, -1.3); bShape.lineTo(-0.52, -1.3); bShape.lineTo(-0.52, 0.17);
    bShape.holes.push(new THREE.Path().moveTo(-0.46, -0.075).lineTo(0.08, -0.075).lineTo(0.08, 0.075).lineTo(-0.46, 0.075).lineTo(-0.46, -0.075));
    bolt.add(part(new THREE.ExtrudeGeometry(bShape, { depth: 0.14, bevelEnabled: false }).translate(0, 0, -0.07).rotateY(-Math.PI / 2), M.valve));
    const keeper = ghost(new THREE.BoxGeometry(0.4, 0.5, 0.6)); keeper.position.set(LEN + 0.26, -1.3, -0.32); boltG.add(keeper);

    function pose(theta) {
      const { key: k, core: c } = use(mod(theta, 360));
      core.rotation.x = c * D2R;
      key.rotation.x = (k - c) * D2R;
      discs.forEach((g, i) => { g.rotation.x = discAngle(i, k) * D2R; });
      sidebar.position.y = RD + 0.05 - DROP * sidebarIn(c);
      bolt.position.y = CAM_R * Math.sin(c * D2R);
      state.mech.key = k; state.mech.core = c;
    }
    return {
      root,
      pose,
      setLayer(k2, on) { if (k2 === 'housing') housing.visible = on; if (k2 === 'core') sleeve.visible = on; },
      callouts: [
        { n: 1, name: 'Key', at: (v) => bow.localToWorld(v.set(0, 0.25, 0.05)) },
        { n: 2, name: 'Disc', at: (v) => discs[1].localToWorld(v.set(0, -0.25, -RD * 0.85)) },
        { n: 3, name: 'Gate notch', at: (v) => discs[4].localToWorld(v.set(0, RD - DROP, 0)) },
        { n: 4, name: 'Sidebar', at: (v) => sidebar.localToWorld(v.set(0.6, 0.05, 0.05)) },
        { n: 5, name: 'Core', at: (v) => core.localToWorld(v.set(LEN - 0.3, -RD - 0.02, 0.2)) },
        { n: 6, name: 'Housing groove', at: (v) => spin.localToWorld(v.set(LEN - 0.4, RD + 0.2, 0)) },
        { n: 7, name: 'Bolt', at: (v) => bolt.localToWorld(v.set(0.07, -0.95, -0.3)) },
      ],
      readouts: [
        { label: 'Key turn', value: ({ s }) => `${Math.round(s.mech.key ?? 0)}°` },
        { label: 'Notches in line', value: ({ s }) => { const k = s.mech.key ?? 0; const n = A.filter((_, i) => Math.abs(discAngle(i, k)) < 0.5).length; return n === N ? { text: `${N} of ${N}`, cls: 'on' } : `${n} of ${N}`; } },
        { label: 'Core turn', value: ({ s }) => `${Math.round(s.mech.core ?? 0)}°` },
        { label: 'Bolt', value: ({ s }) => ((s.mech.core ?? 0) > 80 ? { text: 'pulled in', cls: 'hot' } : (s.mech.core ?? 0) > 1 ? 'moving' : 'locked') },
      ],
    };
  },
};
