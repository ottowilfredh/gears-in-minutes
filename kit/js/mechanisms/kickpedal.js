/* =========================================================================
   BASS DRUM PEDAL (single chain drive). The footboard is hinged at the heel.
   A chain runs from its toe up over a sprocket on the axle. Pressing the toe
   pulls the chain down and turns the axle, which swings the beater forward
   into the drumhead. The head flexes and pushes the air: the boom. A return
   spring on a lever arm of the axle pulls everything back and lifts the
   footboard for the next hit.
   Real numbers: toe travel ~4 cm, sprocket radius ~4 cm (so ~57 deg of axle
   turn), beater head ~20 cm from the axle, head swing ~20 cm.
   1 unit = 100 mm. Side view in the XY plane, drum on the +X side.
   Cycle 360: 0..120 press, 120..240 hit, 240..360 return.
   ========================================================================= */
import { HUES, D2R, mod, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const C = { press: HUES.blue, hit: HUES.ochre, ret: HUES.red };
const AX = [0, 2.0], RS = 0.4;               // axle and sprocket radius
const HEEL = [-2.0, 0.22], FL = 2.36;        // heel hinge, footboard length
const TOE0 = 0.95, TRAVEL = 0.4;             // toe height at rest, toe travel
const BL = 2.0, REST = -45 * D2R, SWING = TRAVEL / RS;   // beater length, rest angle, swing (rad)
const XH = 0.57, DC = [XH, 2.75], DR = 2.6;  // drumhead plane x, drum centre, radius
const ARM = 0.42, ARM0 = 200 * D2R;          // spring arm

function pressOf(q) {
  if (q < 120) return 0.88 * smooth(6, 112, q);
  if (q < 240) return 0.88 + 0.12 * smooth(119, 126, q);
  return 1 - smooth(246, 322, q);
}
const flexOf = (q) => (q >= 126 && q < 240 ? Math.exp(-(q - 126) / 22) * Math.cos((q - 126) * 0.55) : 0);

export default {
  id: 'kickpedal',
  meta: {
    pageTitle: 'How a Bass Drum Pedal Works',
    fig: 'Fig. 53',
    caption: 'Bass drum pedal · hinged footboard · chain and sprocket · axle · beater · return spring · drumhead',
    title: 'How a kick pedal <em>swings the beater</em>',
    lede: 'One chain turns your foot’s push into a swinging felt hammer.',
    titleBlock: { title: 'Bass drum pedal', dwg: 'KIT-53-360' },
    alt: 'Interactive 3D bass drum pedal with footboard, chain, sprocket, axle, beater, return spring and drumhead',
    layout: 'figure',
  },
  cycle: 360,
  start: 250.9,
  phases: [
    { name: 'Press', nick: 'press', list: 'Press', short: 'PRESS', key: 'Chain turns the axle', color: C.press,
      text: 'Press the footboard down. A chain pulls on a wheel at the top, turning the axle and swinging the beater forward.' },
    { name: 'Hit', nick: 'hit', list: 'Hit', short: 'HIT', key: 'Beater flexes the head', color: C.hit,
      text: 'The beater smacks the drumhead. The skin flexes and pushes the air, and that’s the boom.' },
    { name: 'Return', nick: 'ret', list: 'Return', short: 'RETURN', key: 'Spring pulls it back', color: C.ret,
      text: 'Lift your foot and a spring pulls the axle back, swinging the beater away and raising the footboard for the next hit.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Pedal', short: 'Pedal', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'Hits per minute.',
    input: 0.08,
    target: (x) => 3 + 27 * x,
    inputFormat: (x) => `${(3 + 27 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [2, 1, 0.5],
  speed: 2,
  gauge: { max: 60, red: 62, minor: 5, major: 20, label: 'Beater', unit: 'deg', value: (s) => s.mech.swing ?? 0, readout: (v) => v.toFixed(0) },
  plot: { label: 'Beater swing vs cycle', x: (phi) => phi / 360, y: (phi) => pressOf(mod(phi, 360)) * SWING / D2R, yUnit: 'deg', xTicks: ['press', 'hit', 'return'], yMin: 0 },
  chart: { label: 'Cycle chart', note: 'Four centimetres of toe, twenty of beater.', markers: [] },
  layers: [{ key: 'drum', label: 'Drum', on: true }],
  view: PORTRAIT
    ? { target: [-0.3, 2.0, 0], dir: [-0.75, 0.45, 1.4], radius: 3.0, radiusFigure: 3.0, radiusCompact: 3.0, minDist: 1, maxDist: 60,
        box: [[-2.3, 0, -0.8], [1.6, 5.4, 0.8]] }
    : { target: [-0.2, 2.2, 0], dir: [-0.6, 0.4, 1.5], radius: 4, radiusFigure: 4, radiusCompact: 4, minDist: 1, maxDist: 60,
        box: [[-2.3, 0, -0.8], [1.6, 5.4, 0.8]] },
  compactCallouts: [1, 2, 3, 4, 5, 6, 7],

  build(kit, { state }) {
    const { THREE, part, ghost, toon, scene, springGeometry, gearGeometry, flash } = kit;
    const root = new THREE.Group(); scene.add(root);
    const zCyl = (r, len, seg = 24) => new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2);

    // ---- base and frame ----
    root.add(ghost(new THREE.BoxGeometry(4.6, 0.02, 2.2).translate(-0.4, -0.01, 0)));
    const frameMat = toon('#c3ccd8');
    root.add(part(new THREE.BoxGeometry(2.9, 0.08, 1.0).translate(-0.85, 0.04, 0), toon('#dfe4ec')));
    for (const z of [-0.5, 0.5]) {
      root.add(part(new THREE.BoxGeometry(0.14, AX[1] - 0.05, 0.1).translate(AX[0], (AX[1] - 0.05) / 2 + 0.05, z), frameMat));
      root.add(part(zCyl(0.11, 0.12, 20).translate(AX[0], AX[1], z), toon('#a4afbe')));
    }
    root.add(part(new THREE.BoxGeometry(0.22, 0.18, 1.0).translate(HEEL[0], 0.12, 0), toon('#a4afbe')));
    root.add(part(new THREE.BoxGeometry(0.5, 0.08, 1.0).translate(XH - 0.1, 0.13, 0), toon('#a4afbe')));

    // ---- axle, sprocket, beater, spring arm ----
    const axle = new THREE.Group(); axle.position.set(AX[0], AX[1], 0); root.add(axle);
    axle.add(part(zCyl(0.05, 1.2, 16), toon('#8d97a8')));
    const sprMat = toon('#c3ccd8');
    axle.add(part(gearGeometry(RS, 18, 0.07, 0.06, 0.04).rotateY(Math.PI / 2).translate(0, 0, 0.3), sprMat));
    const chainArc = [];
    for (let k = 0; k <= 16; k++) { const a = -Math.PI / 2 + k / 16 * Math.PI * 0.75; chainArc.push(new THREE.Vector3(RS * Math.cos(a + Math.PI / 2), RS * Math.sin(a + Math.PI / 2), 0.3)); }
    const beaterMat = toon('#a4afbe'), headMat = toon('#eef1f5');
    const beater = new THREE.Group(); axle.add(beater);
    beater.add(part(new THREE.CylinderGeometry(0.035, 0.035, BL, 12).translate(0, BL / 2, -0.1), beaterMat));
    beater.add(part(new THREE.BoxGeometry(0.16, 0.16, 0.16).translate(0, 0, -0.1), toon('#8d97a8')));
    beater.add(part(new THREE.CylinderGeometry(0.28, 0.28, 0.3, 28).rotateZ(Math.PI / 2).translate(0, BL, -0.1), headMat));
    const armMat = toon('#c3ccd8');
    axle.add(part(new THREE.BoxGeometry(ARM + 0.08, 0.07, 0.06).translate((ARM) / 2, 0, 0).rotateZ(ARM0).translate(0, 0, -0.62), armMat));
    const springMat = toon('#a4afbe');
    const spring = part(springGeometry(0.07, 10, 0.012), springMat, { outline: false });
    const SA = [AX[0] + ARM * Math.cos(ARM0), 0.35];
    spring.position.set(SA[0], SA[1], -0.62); root.add(spring);

    // ---- footboard and chain ----
    const fbMat = toon('#dfe4ec');
    const board = new THREE.Group(); board.position.set(HEEL[0], HEEL[1], 0); root.add(board);
    board.add(part(new THREE.BoxGeometry(FL, 0.06, 0.8).translate(FL / 2, 0, 0), fbMat));
    board.add(part(new THREE.BoxGeometry(0.5, 0.025, 0.7).translate(FL - 0.4, 0.04, 0), toon('#a4afbe'), { outline: false }));
    board.add(part(zCyl(0.06, 0.9, 16), toon('#8d97a8')));
    const chainMat = toon('#59627a');
    const chain = part(new THREE.BoxGeometry(0.05, 1, 0.05).translate(0, 0.5, 0), chainMat, { outline: false });
    root.add(chain);
    const arcLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(chainArc), new THREE.LineBasicMaterial({ color: '#59627a' }));
    axle.add(arcLine);

    // ---- drum: head, hoop, shell ghost, air rings ----
    const drum = new THREE.Group(); root.add(drum);
    const memGeo = new THREE.RingGeometry(0.001, DR, 56, 10).rotateY(Math.PI / 2).translate(XH, DC[1], 0);
    const memBase = memGeo.attributes.position.array.slice();
    const memMat = toon('#f6f1e4', { transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false });
    const mem = new THREE.Mesh(memGeo, memMat); drum.add(mem);
    drum.add(part(new THREE.TorusGeometry(DR, 0.06, 8, 72).rotateY(Math.PI / 2).translate(XH + 0.03, DC[1], 0), toon('#c3ccd8')));
    drum.add(ghost(new THREE.CylinderGeometry(DR, DR, 1.3, 64, 1, true).rotateZ(Math.PI / 2).translate(XH + 0.65, DC[1], 0)));
    const rings = [];
    for (let k = 0; k < 3; k++) {
      const mat = new THREE.MeshBasicMaterial({ color: C.hit, transparent: true, opacity: 0, depthWrite: false });
      const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.025, 6, 60).rotateY(Math.PI / 2), mat); m.position.set(XH, DC[1], 0); drum.add(m); rings.push({ m, mat, k });
    }
    const fl = flash(0.001); fl.position.set(XH - 0.05, AX[1] + BL * Math.cos(12 * D2R), 0.2); root.add(fl);

    const cP = new THREE.Color(C.press), cH = new THREE.Color(C.hit), cR = new THREE.Color(C.ret);
    const steel = new THREE.Color('#c3ccd8'), light = new THREE.Color('#dfe4ec'), felt = new THREE.Color('#eef1f5'), sp0 = new THREE.Color('#a4afbe'), mem0 = new THREE.Color('#f6f1e4');
    const hitY = AX[1] + BL * Math.cos(12 * D2R) - DC[1];
    function pose(theta) {
      const q = mod(theta, 360), ph = q < 120 ? 0 : q < 240 ? 1 : 2, lp = q - ph * 120;
      const glow = smooth(0, 15, lp) * (1 - smooth(105, 120, lp));
      const p = pressOf(q), fx = flexOf(q);
      const turn = -SWING * p;
      axle.rotation.z = turn;
      beater.rotation.z = -REST;                               // rest leans back toward the player
      const toeY = TOE0 - TRAVEL * p;
      const ang = Math.asin((toeY - HEEL[1]) / FL);
      board.rotation.z = ang;
      const tx = HEEL[0] + FL * Math.cos(ang) - 0.12, ty = HEEL[1] + FL * Math.sin(ang);
      const gx = AX[0] + RS, gy = AX[1];
      chain.position.set(tx, ty, 0.3);
      chain.scale.y = Math.hypot(gx - tx, gy - ty);
      chain.rotation.z = -Math.atan2(gx - tx, gy - ty);
      const ae = [AX[0] + ARM * Math.cos(ARM0 + turn), AX[1] + ARM * Math.sin(ARM0 + turn)];
      spring.scale.y = Math.hypot(ae[0] - SA[0], ae[1] - SA[1]);
      spring.rotation.z = -Math.atan2(ae[0] - SA[0], ae[1] - SA[1]);
      // drumhead flex: a dent at the hit point plus the whole skin breathing
      const pos = memGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const y = memBase[i * 3 + 1] - DC[1], z = memBase[i * 3 + 2];
        const r2 = (y * y + z * z) / (DR * DR), d2 = (y - hitY) ** 2 + z * z;
        pos.setX(i, XH + fx * (0.16 * Math.exp(-d2 / 0.5) + 0.12 * (1 - r2)));
      }
      pos.needsUpdate = true;
      const f = q >= 124 && q < 140 ? Math.sin(Math.PI * (q - 124) / 16) : 0;
      fl.scale.setScalar(0.001 + 0.5 * f);
      const air = q >= 126 && q < 240 ? (q - 126) : -1;
      rings.forEach((o) => {
        if (air < 0) { o.mat.opacity = 0; return; }
        const u = mod(air / 50 - o.k / 3, 1), on = air / 50 - o.k / 3 >= 0 && air < 150 ? 1 : 0;
        o.m.position.x = XH + 0.1 + 1.6 * u; const s = 0.4 + 1.6 * u; o.m.scale.set(s, s, s);
        o.mat.opacity = on * 0.75 * (1 - u) * Math.exp(-air / 120);
      });
      fbMat.color.copy(light).lerp(ph === 2 ? cR : cP, ph === 0 ? 0.5 * glow : ph === 2 ? 0.3 * glow : 0);
      chainMat.color.set('#59627a').lerp(cP, ph === 0 ? 0.6 * glow : 0);
      sprMat.color.copy(steel).lerp(cP, ph === 0 ? 0.5 * glow : 0);
      headMat.color.copy(felt).lerp(cH, ph === 1 ? 0.6 * glow : ph === 0 ? 0.25 * glow : 0);
      memMat.color.copy(mem0).lerp(cH, ph === 1 ? 0.5 * Math.min(1, Math.abs(fx) * 2 + 0.3) * glow : 0);
      springMat.color.copy(sp0).lerp(cR, ph === 2 ? 0.8 * glow : 0);
      armMat.color.copy(steel).lerp(cR, ph === 2 ? 0.5 * glow : 0);
      state.mech.swing = SWING * p / D2R;
      state.mech.toe = TRAVEL * p * 10;
      state.mech.head = SWING * p * BL * 10;
      state.mech.boom = Math.abs(fx) > 0.08;
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'drum') drum.visible = on; },
      callouts: [
        { n: 1, name: 'Footboard', at: (v) => board.localToWorld(v.set(FL * 0.45, 0.03, 0.3)) },
        { n: 2, name: 'Chain', at: (v) => v.set(AX[0] + RS - 0.03, 1.5, 0.3) },
        { n: 3, name: 'Sprocket', at: (v) => v.set(AX[0] - RS * 0.6, AX[1] + RS * 0.6, 0.3) },
        { n: 4, name: 'Axle', at: (v) => v.set(AX[0], AX[1], 0.5) },
        { n: 5, name: 'Beater', at: (v) => beater.localToWorld(v.set(0, BL, 0.3)) },
        { n: 6, name: 'Return spring', at: (v) => v.set(SA[0], 0.8, -0.62) },
        { n: 7, name: 'Drumhead', at: (v) => v.set(XH, DC[1] + 1.4, 0.6) },
      ],
      readouts: [
        { label: 'Toe travel', value: ({ s }) => `${(s.mech.toe ?? 0).toFixed(1)} cm` },
        { label: 'Beater angle', value: ({ s }) => `${(s.mech.swing ?? 0).toFixed(0)} deg` },
        { label: 'Head swing', value: ({ s }) => `${(s.mech.head ?? 0).toFixed(0)} cm` },
        { label: 'Drum', value: ({ s }) => (s.mech.boom ? { text: 'boom', cls: 'hot' } : 'quiet') },
      ],
    };
  },
};
