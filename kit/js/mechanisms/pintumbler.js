/* =========================================================================
   PIN TUMBLER LOCK: the lock in most front doors and padlocks.
   A plug turns inside a fixed housing. Five pin stacks (key pin + driver pin
   + spring) cross the gap between them, the "shear line". With no key the
   driver pins sit across the gap and the plug cannot turn. The right key
   lifts every key pin so its top is exactly at the shear line; then the plug
   (and the key) can turn, and a cam on its back pulls the bolt in.
   theta drives one cycle of use: key in (0-120), turn (120-240), turn back
   and pull the key out (240-360). Everything is a function of theta.
   Lock frame: x along the plug (key goes in along +x), y up through the pins.
   ?portrait turns the whole lock 90 degrees so the key comes in from below.
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const RP = 0.5;                                  // plug radius: the shear line is at y = RP
const LEN = 3.0;                                 // plug length
const PINS = [0.5, 1.0, 1.5, 2.0, 2.5];          // pin x positions (= cut positions on the key)
const CUT = [0.13, -0.03, 0.21, 0.03, 0.15];     // blade height at each cut (the bitting)
const HTOP = 0.3, HBOT = -0.32;                  // uncut blade top, blade bottom
const TIP = 2.85;                                // key tip, measured from the shoulder
const OUT = 3.25;                                // insertion offset when the key is out
const PIN_R = 0.085, YREST = -0.12;              // pin radius, where a key pin falls with no key under it
const KEYPIN = CUT.map((c) => RP - c);           // key pin lengths: right key puts every top on the shear line
const DRIVER = 0.42, TOP = RP + 1.25;            // driver pin length, top of the pin chambers
const CAM_R = 0.34;

/** Blade top height at u (distance from the shoulder): 90 degree V cuts and a ramped tip. */
function blade(u) {
  let h = HTOP;
  for (let i = 0; i < PINS.length; i++) h = Math.min(h, CUT[i] + Math.abs(u - PINS[i]));
  return Math.min(h, -0.12 + (TIP - u) * 1.4);
}
/** Insertion offset s (0 = fully in), plug turn in degrees, for a cycle angle phi. */
function use(phi) {
  if (phi < 120) return { s: OUT * (1 - smooth(4, 116, phi)), turn: 0 };
  if (phi < 240) return { s: 0, turn: 90 * smooth(124, 232, phi) };
  if (phi < 300) return { s: 0, turn: 90 * (1 - smooth(242, 296, phi)) };
  return { s: OUT * smooth(302, 356, phi), turn: 0 };
}
/** Bottom of key pin i for insertion s. */
function pinBottom(i, s) {
  const u = PINS[i] + s;
  return u <= TIP ? Math.max(YREST, blade(u)) : YREST;
}
/** Gap between the top of key pin i and the shear line (0 = lined up). */
const gapAt = (i, s) => pinBottom(i, s) + KEYPIN[i] - RP;

export default {
  id: 'pintumbler',
  meta: {
    pageTitle: 'How a Pin Tumbler Lock Works',
    fig: 'Fig. 25',
    caption: 'Pin tumbler lock · 5 pin stacks · plug, shear line, cam and bolt',
    title: 'How a key <em>opens a lock</em>',
    lede: 'Five tiny pin stacks jam the plug in place. Only the right key lifts every one of them to exactly the right height.',
    titleBlock: { title: 'Pin tumbler lock', dwg: 'LCK-25-360' },
    alt: 'Interactive 3D pin tumbler lock with key, pins, springs and bolt',
    layout: 'figure',
  },
  cycle: 360,
  start: 245.9,
  phases: [
    { name: 'Key goes in', nick: 'lift', list: 'Key in', short: 'KEY IN', key: 'Pins ride the cuts', color: HUES.blue,
      text: 'The key slides in and every pin rides up and down its cuts. When it stops, each cut has lifted its pin by just the right amount, so the gap between the two halves of every stack sits exactly on the edge of the plug.' },
    { name: 'Plug turns', nick: 'turn', list: 'Turn', short: 'TURN', key: 'Shear line clear', color: HUES.red,
      text: 'Nothing crosses that edge now, so the plug turns with the key. The bottom pins ride round inside it while the top pins stay up in the housing. A cam on the back of the plug pulls the bolt in.' },
    { name: 'Back and out', nick: 'lock', list: 'Out', short: 'OUT', key: 'Pins drop', color: HUES.grey,
      text: 'Turn back and pull the key out. The springs push every stack down, the top pins drop across the edge again, and the plug is jammed until the right key comes back.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Lock', short: 'Lock', offset: [0] },
  driver: {
    inputLabel: 'Unlocks',
    inputHint: 'One cycle is the key going in, turning, turning back and coming out.',
    input: 0.12,
    target: (x) => 6 + 54 * x,
    inputFormat: (x) => `${(6 + 54 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [6, 2, 1],
  speed: 6,
  gauge: { max: 60, red: 61, minor: 2, major: 10, label: 'Per min', unit: '/min', value: (s) => s.rate, readout: (v) => v.toFixed(0) },
  plot: { label: 'Plug turn vs cycle', x: (phi) => phi / 360, y: (phi) => use(phi).turn, yUnit: 'deg', xTicks: ['in', 'cycle', 'out'], yMin: 100 },
  chart: { label: 'Cycle chart', note: 'Drag to scrub: the plug can only turn while every gap sits on the shear line.', markers: [{ at: 120, kind: 'tick' }] },
  layers: [{ key: 'housing', label: 'Housing', on: true }, { key: 'bolt', label: 'Bolt', on: true }],
  view: PORTRAIT
    ? { target: [-0.55, -0.05, 0], dir: [1.5, 1.3, 6.2], radius: 2.75, radiusFigure: 2.75, radiusCompact: 2.55, minDist: 5, maxDist: 34,
        box: [[-1.8, -3.9, -0.6], [1.7, 3.6, 0.6]] }
    : { target: [0.4, 0.45, 0], dir: [1.5, 1.3, 6.2], radius: 3.4, radiusFigure: 3.3, radiusCompact: 3.9, minDist: 5, maxDist: 34,
        box: [[-3.9, -1.2, -0.6], [3.6, 1.8, 0.6]] },
  compactCallouts: [1, 2, 3, 4, 5, 7, 9],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, springGeometry, toon } = kit;
    const root = new THREE.Group(); scene.add(root);
    const lock = new THREE.Group(); root.add(lock);
    if (PORTRAIT) lock.rotation.z = Math.PI / 2;            // x (key travel) points up, pins point left
    const xCyl = (r, len, seg = 40) => new THREE.CylinderGeometry(r, r, len, seg).rotateZ(Math.PI / 2);
    const yCyl = (r, len, seg = 20) => new THREE.CylinderGeometry(r, r, len, seg);
    const red = toon(HUES.red);

    // ---- housing: shell around the plug and a tower of pin chambers (ghosted) ----
    const housing = new THREE.Group(); lock.add(housing);
    const shell = ghost(xCyl(RP + 0.32, LEN, 40)); shell.position.x = LEN / 2; housing.add(shell);
    const tower = ghost(new THREE.BoxGeometry(LEN - 0.2, TOP - RP + 0.1, 0.5)); tower.position.set(LEN / 2, (TOP + RP) / 2, 0); housing.add(tower);
    for (const x of PINS) { const b = ghost(yCyl(PIN_R + 0.02, TOP - RP + 0.02)); b.position.set(x, (TOP + RP) / 2, 0); housing.add(b); }

    // ---- plug (glass, so the pins inside show) with its pin holes, and the shear line ----
    const plug = new THREE.Group(); lock.add(plug);
    const plugBody = new THREE.Mesh(xCyl(RP, LEN, 48), M.glass); plugBody.position.x = LEN / 2; plug.add(plugBody);
    const plugEdge = part(new THREE.TorusGeometry(RP, 0.012, 6, 48).rotateY(Math.PI / 2), M.steel); plug.add(plugEdge);
    const face = part(new THREE.RingGeometry(RP - 0.04, RP, 48).rotateY(Math.PI / 2), M.steel); face.position.x = -0.001; plug.add(face);
    const shear = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.15, RP, 0.1), new THREE.Vector3(LEN + 0.1, RP, 0.1)]),
      new THREE.LineDashedMaterial({ color: HUES.red, dashSize: 0.06, gapSize: 0.04 }));
    shear.computeLineDistances(); lock.add(shear);

    // ---- key: blade profile from blade(u), bow outside ----
    const key = new THREE.Group(); plug.add(key);
    const ks = new THREE.Shape();
    ks.moveTo(-0.05, HBOT);
    ks.lineTo(TIP - 0.12, HBOT); ks.lineTo(TIP, -0.2);
    const N = 240;
    for (let k = 0; k <= N; k++) { const u = TIP - (TIP / N) * k; ks.lineTo(u, Math.max(HBOT + 0.02, blade(u))); }
    ks.lineTo(-0.05, HTOP);
    const blade3 = part(new THREE.ExtrudeGeometry(ks, { depth: 0.09, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -0.045), M.alloy);
    key.add(blade3);
    const bs = new THREE.Shape(); bs.absarc(-0.6, -0.01, 0.48, 0, Math.PI * 2, false);
    bs.holes.push(new THREE.Path().absarc(-0.82, -0.01, 0.12, 0, Math.PI * 2, true));
    const bow = part(new THREE.ExtrudeGeometry(bs, { depth: 0.13, bevelEnabled: false }).translate(0, 0, -0.065), M.alloy); key.add(bow);
    const shoulder = part(new THREE.BoxGeometry(0.12, 0.78, 0.13), M.alloy); shoulder.position.set(-0.11, -0.01, 0); key.add(shoulder);

    // ---- pin stacks: key pins (brass) turn with the plug, driver pins and springs stay ----
    const keyPins = [], drivers = [], springs = [];
    PINS.forEach((x, i) => {
      const kp = new THREE.Group(); plug.add(kp);
      const body = part(yCyl(PIN_R, KEYPIN[i] - 0.05).translate(0, 0.05 + (KEYPIN[i] - 0.05) / 2, 0), M.copper); kp.add(body);
      const tip = part(new THREE.ConeGeometry(PIN_R, 0.05, 20).rotateX(Math.PI).translate(0, 0.025, 0), M.copper); kp.add(tip);
      kp.position.x = x; keyPins.push(kp);
      const dp = part(yCyl(PIN_R, DRIVER).translate(0, DRIVER / 2, 0), M.steel); dp.position.x = x; lock.add(dp); drivers.push(dp);
      const sp = part(springGeometry(PIN_R * 0.8, 7, 0.011), M.dark); sp.position.x = x; lock.add(sp); springs.push(sp);
    });

    // ---- cam on the back of the plug, bolt with a slot the cam pin rides in ----
    const cam = new THREE.Group(); cam.position.x = LEN + 0.08; plug.add(cam);
    const camPlate = part(new THREE.BoxGeometry(0.12, 0.22, CAM_R + 0.14).translate(0, 0, -(CAM_R + 0.14) / 2 + 0.11), M.steel);
    camPlate.rotation.x = 0; cam.add(camPlate);
    const camPin = part(xCyl(0.06, 0.3, 20), M.dark); camPin.position.set(0.18, 0, -CAM_R); cam.add(camPin);
    const camMark = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.04, 0.2), red); camMark.position.set(0, 0, -0.06); cam.add(camMark);
    const boltG = new THREE.Group(); lock.add(boltG);
    const bolt = new THREE.Group(); bolt.position.x = LEN + 0.26; boltG.add(bolt);
    // plate in the y-z plane (shape X = z, shape Y = y) with a slot along z for the cam pin
    const bShape = new THREE.Shape();
    bShape.moveTo(-0.52, 0.17); bShape.lineTo(0.14, 0.17); bShape.lineTo(0.14, -0.3); bShape.lineTo(-0.12, -0.3);
    bShape.lineTo(-0.12, -1.42); bShape.lineTo(-0.52, -1.42); bShape.lineTo(-0.52, 0.17);
    bShape.holes.push(new THREE.Path().moveTo(-0.46, -0.075).lineTo(0.08, -0.075).lineTo(0.08, 0.075).lineTo(-0.46, 0.075).lineTo(-0.46, -0.075));
    const boltBody = part(new THREE.ExtrudeGeometry(bShape, { depth: 0.14, bevelEnabled: false }).translate(0, 0, -0.07).rotateY(-Math.PI / 2), M.valve);
    bolt.add(boltBody);
    const keeper = ghost(new THREE.BoxGeometry(0.4, 0.5, 0.6)); keeper.position.set(LEN + 0.26, -1.42, -0.32); boltG.add(keeper);

    const v = new THREE.Vector3();
    function pose(theta) {
      const phi = mod(theta, 360);
      const { s, turn } = use(phi);
      plug.rotation.x = turn * D2R;
      key.position.x = -s;
      PINS.forEach((x, i) => {
        const yb = pinBottom(i, s);
        keyPins[i].position.y = yb;
        const top = turn > 0.01 ? RP : yb + KEYPIN[i];               // turned: driver pins ride on the plug surface
        drivers[i].position.y = top;
        const y0 = top + DRIVER;
        springs[i].position.y = y0;
        springs[i].scale.y = TOP - y0;
      });
      bolt.position.y = CAM_R * Math.sin(turn * D2R);                 // the bolt follows the cam pin up and out of the keeper
      state.mech.s = s; state.mech.turn = turn;
    }
    return {
      root,
      pose,
      setLayer(key2, on) { if (key2 === 'housing') housing.visible = on; if (key2 === 'bolt') boltG.visible = on; },
      callouts: [
        { n: 1, name: 'Key', at: (w) => key.localToWorld(w.set(-0.6, 0.45, 0.06)) },
        { n: 2, name: 'Plug', at: (w) => plug.localToWorld(w.set(0.25, -0.3, RP * 0.6)) },
        { n: 3, name: 'Key pin', at: (w) => keyPins[1].localToWorld(w.set(0, 0.25, PIN_R)) },
        { n: 4, name: 'Driver pin', at: (w) => drivers[3].localToWorld(w.set(0, DRIVER * 0.5, PIN_R)) },
        { n: 5, name: 'Spring', at: (w) => springs[4].localToWorld(w.set(0, 0.5, PIN_R)) },
        { n: 6, name: 'Housing', at: (w) => lock.localToWorld(w.set(0.15, TOP - 0.1, 0.25)) },
        { n: 7, name: 'Shear line', at: (w) => lock.localToWorld(w.set(LEN - 0.25, RP, 0.1)) },
        { n: 8, name: 'Cam', at: (w) => camPlate.localToWorld(w.set(0, 0, -0.1)) },
        { n: 9, name: 'Bolt', at: (w) => bolt.localToWorld(w.set(0.07, -1.0, -0.3)) },
      ],
      readouts: [
        { label: 'Key', value: ({ s }) => { const k = s.mech.s ?? 0; return k < 0.005 ? { text: 'all the way in', cls: 'on' } : k > OUT - 0.01 ? 'out' : 'sliding'; } },
        { label: 'Pins on line', value: ({ s }) => { const k = s.mech.s ?? OUT; const n = PINS.filter((_, i) => Math.abs(gapAt(i, k)) < 0.012).length; return n === 5 ? { text: '5 of 5', cls: 'on' } : `${n} of 5`; } },
        { label: 'Plug turn', value: ({ s }) => `${Math.round(s.mech.turn ?? 0)}°` },
        { label: 'Bolt', value: ({ s }) => ((s.mech.turn ?? 0) > 80 ? { text: 'pulled in', cls: 'hot' } : (s.mech.turn ?? 0) > 1 ? 'moving' : 'locked') },
      ],
    };
  },
};
