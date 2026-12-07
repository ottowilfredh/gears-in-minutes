/* =========================================================================
   ANCHOR ESCAPEMENT (Graham deadbeat): the part of a pendulum clock that
   lets the escape wheel advance half a tooth per swing and gives the
   pendulum a tiny push each time.
   Escape wheel: 30 teeth, turns clockwise (seen from the front), centre at
   the origin. Anchor arbor straight above at D = RW*sqrt(2), so the lines
   from the arbor to the wheel at 45 and 135 degrees are tangents and the
   pallets span 90 degrees = 7.5 teeth.
   Each pallet has a LOCKING face that is an arc around the anchor arbor
   (the tooth rests on it and the wheel does not move while the pendulum
   swings on: "dead beat") and a sloped IMPULSE face at its tip.
   Kinematics are written the other way round: the pendulum angle alpha is
   a sine of theta, the wheel advance per beat is a function of alpha
   (locked, impulse while |alpha| is small, then a quick drop), and the
   pallet faces are built from where the tooth tips actually are.
   theta: 180 degrees = one beat (one swing). Cycle = 3 beats.
   ========================================================================= */
import { HUES, D2R, mod, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const N = 30, PITCH = 360 / N, HALF = PITCH / 2;         // 12 deg per tooth, 6 deg per beat
const RW = 0.7, RR = 0.56, D = RW * Math.SQRT2;          // tip radius, root radius, arbor height
const A = 8, I = 1.5, J = 2.5;                           // swing amplitude, impulse starts at -I/+I, ends at +J/-J
const IMP = 5.1, DROP = HALF - IMP;                      // wheel turn during impulse and during the drop
const SHIFT = 30;                                        // pendulum extreme sits 30 deg before each phase start
const BEAT = 180, CYC = 3 * BEAT;
const LP = 2.45;                                         // pendulum length (arbor to bob centre)
const ZL = { plate: -0.34, rod: -0.2, wheel: 0, anchor: 0, hand: 0.11 };
const C = { lock: HUES.blue, imp: HUES.ochre, drop: HUES.red };

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const alphaOf = (theta) => -A * Math.cos((theta + SHIFT) * D2R);
// wheel advance in degrees (clockwise positive) and what the wheel is doing
function wheelOf(theta) {
  const b = Math.floor((theta + SHIFT) / BEAT), s = b % 2 === 0 ? 1 : -1, al = alphaOf(theta);
  const p = clamp01((s * al + I) / (I + J));
  const frac = (IMP / HALF) * p + (DROP / HALF) * smooth(0.985, 1, p);
  const status = p <= 0 ? 'Locked' : p < 0.985 ? 'Impulse' : p < 1 ? 'Drop' : 'Locked';
  return { w: HALF * (b + frac), status, side: s > 0 ? 'right' : 'left', b };
}
// a point on the wheel's tip circle at standard angle phi (deg), seen from the arbor
const tipXY = (phi) => [RW * Math.cos(phi * D2R), RW * Math.sin(phi * D2R)];
const fromArbor = (phi) => { const [x, y] = tipXY(phi); return { r: Math.hypot(x, D - y), psi: Math.atan2(x, D - y) / D2R }; };

// where the tips are: right tooth locks at PHI_R, left tooth locks half a tooth later
const rIn = RW - 0.032;
const PHI_R = Math.asin((RW * RW + D * D - rIn * rIn) / (2 * RW * D)) / D2R;  // > 45 deg, inner side
const PHI_L = PHI_R + 90;                                                     // tooth 8 once the wheel has moved half a tooth
const R1 = fromArbor(PHI_R), R2 = fromArbor(PHI_R - IMP);                    // right: lock, end of impulse
const L1 = fromArbor(PHI_L), L2 = fromArbor(PHI_L - IMP);                    // left: lock, end of impulse
const T = 0.1, LEN = 15;                                                      // pallet thickness and length (deg)
const PHI0 = PHI_R;                                                           // tooth 0 tip angle at w = 0

export default {
  id: 'anchor',
  meta: {
    pageTitle: 'How a Clock Anchor Escapement Works',
    fig: 'Fig. 29',
    caption: 'Graham deadbeat anchor escapement · 30 tooth escape wheel · pendulum',
    title: 'How a clock <em>ticks</em>',
    lede: 'A small anchor rocks with the pendulum and lets the escape wheel slip forward half a tooth per swing, giving the pendulum a nudge each time.',
    titleBlock: { title: 'Anchor escapement', dwg: 'CLK-29-540' },
    alt: 'Interactive 3D anchor escapement with pendulum, pallets and escape wheel',
    layout: 'figure',
  },
  cycle: CYC,
  start: 377.6,
  phases: [
    { name: 'Lock', nick: 'lock', list: 'Lock', short: 'DEAD STILL', key: 'Tooth on the curved face', color: C.lock,
      text: 'A tooth rests on the curved locking face of a pallet. That face is a circle around the anchor pivot, so the pendulum swings on while the wheel stays dead still.' },
    { name: 'Impulse', nick: 'push', list: 'Push', short: 'IMPULSE', key: 'Tooth slides down the slope', color: C.imp,
      text: 'Near the middle of the swing the tooth reaches the sloped tip of the pallet. It slides along the slope and pushes the anchor, which gives the pendulum a tiny kick.' },
    { name: 'Tick', nick: 'tick', list: 'Tick', short: 'DROP', key: 'Half a tooth per swing', color: C.drop,
      text: 'The tooth slips off the tip and the wheel jumps a little until the other pallet catches the next tooth. That drop is the tick. Half a tooth per swing, 30 teeth: one turn every 60 swings.' },
  ],
  bounds: () => [0, BEAT, 2 * BEAT],
  instances: { count: 1, label: 'Clock', short: 'Clock', offset: [0] },
  driver: {
    inputLabel: 'Beats',
    inputHint: 'Swings of the pendulum per minute. A seconds pendulum beats 60 times a minute.',
    input: 0.27,
    target: (x) => 10 + 40 * x,
    inputFormat: (x) => `${(2 * (10 + 40 * x)).toFixed(0)} beats per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [6, 2, 1],
  speed: 6,
  gauge: { max: 50, red: 51, minor: 2, major: 10, label: 'Beats/min /2', unit: '', value: (s) => s.rate, readout: (v) => (2 * v).toFixed(0) },
  plot: { label: 'Escape wheel angle', x: (phi) => phi / CYC, y: (phi) => wheelOf(phi).w - wheelOf(0).w, yUnit: 'deg', xTicks: ['beat 1', 'beat 2', 'beat 3'], yMin: 18 },
  chart: { label: 'Cycle chart', note: 'The wheel stands still for most of each swing, then moves half a tooth in one quick push and drop.', markers: [{ at: BEAT, kind: 'tick' }, { at: 2 * BEAT, kind: 'tick' }] },
  layers: [{ key: 'plate', label: 'Plate', on: true }, { key: 'hand', label: 'Seconds hand', on: true }],
  view: PORTRAIT
    ? { target: [0, -0.3, 0], dir: [0.45, 0.35, 6.0], radius: 1.5, radiusFigure: 1.5, radiusCompact: 1.5, minDist: 3, maxDist: 30,
        box: [[-0.95, -1.85, -0.3], [0.95, 1.25, 0.2]] }
    : { target: [0, -0.32, 0], dir: [1.2, 0.7, 6.0], radius: 2.1, radiusFigure: 2.1, radiusCompact: 2.2, minDist: 3, maxDist: 30,
        box: [[-0.95, -1.85, -0.3], [0.95, 1.25, 0.2]] },
  compactCallouts: [1, 2, 3, 4, 5, 6],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon } = kit;
    const root = new THREE.Group(); scene.add(root);
    const zCyl = (r, len, seg = 28) => new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2);
    const ext = (shape, depth) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 48 }).translate(0, 0, -depth / 2);
    const pa = (psi, r) => [r * Math.sin(psi * D2R), -r * Math.cos(psi * D2R)];  // anchor frame, psi from straight down

    // ---- plate (ghost) ----
    const plateG = new THREE.Group(); root.add(plateG);
    const plate = ghost(new THREE.BoxGeometry(1.9, 1.95, 0.05)); plate.position.set(0, 0.35, ZL.plate); plateG.add(plate);

    // ---- escape wheel: 30 forward-raked teeth, clockwise ----
    const wheelMat = toon('#efe3bd');
    const wheel = new THREE.Group(); root.add(wheel);
    const ws = new THREE.Shape();
    const P = (phi, r) => [r * Math.cos(phi * D2R), r * Math.sin(phi * D2R)];
    for (let k = 0; k < N; k++) {
      const f = PHI0 + k * PITCH;
      const pts = [P(f - 3, RR), P(f + 1.2, RR + 0.02), P(f, RW), P(f + 8.5, RR)];
      pts.forEach(([x, y], i) => (k === 0 && i === 0 ? ws.moveTo(x, y) : ws.lineTo(x, y)));
    }
    ws.closePath();
    ws.holes.push(new THREE.Path().absarc(0, 0, 0.04, 0, Math.PI * 2, true));
    for (let k = 0; k < 5; k++) {                                   // crossing-out windows
      const a0 = (k / 5) * 360 + 10, a1 = a0 + 52, hp = new THREE.Path();
      hp.absarc(0, 0, 0.47, a0 * D2R, a1 * D2R, false); hp.absarc(0, 0, 0.16, a1 * D2R, a0 * D2R, true); hp.closePath();
      ws.holes.push(hp);
    }
    wheel.add(part(ext(ws, 0.05), wheelMat));
    wheel.add(part(zCyl(0.05, ZL.hand - ZL.plate).translate(0, 0, (ZL.hand + ZL.plate) / 2), M.dark));
    const handG = new THREE.Group(); handG.position.z = ZL.hand; wheel.add(handG);
    const hs = new THREE.Shape(); hs.moveTo(-0.012, -0.14); hs.lineTo(0.012, -0.14); hs.lineTo(0.006, 0.6); hs.lineTo(-0.006, 0.6); hs.closePath();
    const handMat = toon(HUES.red);
    handG.add(part(ext(hs, 0.016), handMat));
    handG.add(part(zCyl(0.045, 0.03), M.dark));

    // ---- anchor: hub, two arms, two pallets ----
    const palMatL = toon('#dfe5ee'), palMatR = toon('#dfe5ee');
    const anchor = new THREE.Group(); anchor.position.set(0, D, ZL.anchor); root.add(anchor);
    const pallet = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return ext(s, 0.07); };
    const arcPts = (r, p0, p1, n = 16) => Array.from({ length: n + 1 }, (_, i) => pa(p0 + ((p1 - p0) * i) / n, r));
    // right (exit) pallet: lock face is the inner arc at R1.r, impulse face from (R1.psi + I, R1.r) to (R2.psi - J, R2.r)
    const rA = R1.psi + I, rB = R2.psi - J, rEnd = rA + LEN;
    const right = [pa(rB, R2.r), ...arcPts(R1.r + T, rB, rEnd).slice(0), ...arcPts(R1.r, rEnd, rA), pa(rA, R1.r)];
    // left (entry) pallet: lock face is the outer arc at L1.r, impulse face from (L1.psi - I, L1.r) to (L2.psi + J, L2.r)
    const lA = L1.psi - I, lB = L2.psi + J, lEnd = lA - LEN;
    const left = [pa(lB, L2.r), ...arcPts(L1.r - T, lB, lEnd), ...arcPts(L1.r, lEnd, lA), pa(lA, L1.r)];
    const palR = part(pallet(right), palMatR), palL = part(pallet(left), palMatL);
    anchor.add(palR, palL);
    const armTo = (psi, r) => {
      const [x, y] = pa(psi, r), len = Math.hypot(x, y), b = part(new THREE.BoxGeometry(len, 0.07, 0.05), M.steel);
      b.position.set(x / 2, y / 2, 0); b.rotation.z = Math.atan2(y, x); anchor.add(b);
    };
    armTo(rEnd - 2, R1.r + T / 2); armTo(lEnd + 2, L1.r - T / 2);
    anchor.add(part(zCyl(0.085, 0.09), M.steel));
    anchor.add(part(zCyl(0.035, ZL.anchor - ZL.plate + 0.08).translate(0, 0, (ZL.anchor + ZL.plate) / 2), M.dark));

    // ---- pendulum (rocks with the anchor through the crutch, behind the wheel) ----
    const pend = new THREE.Group(); pend.position.set(0, D, 0); root.add(pend);
    pend.add(part(new THREE.BoxGeometry(0.03, LP, 0.025).translate(0, -LP / 2, ZL.rod), M.dark));
    pend.add(part(new THREE.BoxGeometry(0.05, 0.14, 0.03).translate(0, -0.12, (ZL.rod + ZL.anchor) / 2), M.steel));
    const bob = part(zCyl(0.26, 0.09, 48).translate(0, -LP, ZL.rod), M.alloy); pend.add(bob);

    const base = new THREE.Color('#dfe5ee'), wBase = new THREE.Color('#efe3bd');
    const cL = new THREE.Color(C.lock), cI = new THREE.Color(C.imp), cD = new THREE.Color(C.drop);
    const W0 = wheelOf(0).w;
    function pose(theta) {
      const phi = mod(theta, CYC), ph = Math.min(2, Math.floor(phi / BEAT)), lp = phi - ph * BEAT;
      const on = smooth(0, 25, lp) * (1 - smooth(BEAT - 25, BEAT, lp));
      const al = alphaOf(theta), wh = wheelOf(theta);
      anchor.rotation.z = al * D2R;
      pend.rotation.z = al * D2R;
      wheel.rotation.z = -wh.w * D2R;
      palMatL.color.copy(base); palMatR.color.copy(base); wheelMat.color.copy(wBase);
      if (ph === 0) { palMatL.color.lerp(cL, 0.6 * on); palMatR.color.lerp(cL, 0.6 * on); }
      if (ph === 1) { const m = wh.side === 'right' ? palMatR : palMatL; m.color.lerp(cI, 0.65 * on); wheelMat.color.lerp(cI, 0.35 * on); }
      if (ph === 2) wheelMat.color.lerp(cD, 0.45 * on);
      state.mech.alpha = al; state.mech.status = wh.status; state.mech.w = wh.w - W0;
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'plate') plateG.visible = on; if (key === 'hand') handG.visible = on; },
      callouts: [
        { n: 1, name: 'Escape wheel (30)', at: (v) => wheel.localToWorld(v.set(-0.42, -0.42, 0.03)) },
        { n: 2, name: 'Anchor', at: (v) => anchor.localToWorld(v.set(0, 0.0, 0.05)) },
        { n: 3, name: 'Entry pallet', at: (v) => anchor.localToWorld(v.set(...pa(lEnd + 5, L1.r - T / 2), 0.04)) },
        { n: 4, name: 'Exit pallet', at: (v) => anchor.localToWorld(v.set(...pa(rEnd - 5, R1.r + T / 2), 0.04)) },
        { n: 5, name: 'Pendulum', at: (v) => pend.localToWorld(v.set(0, -1.75, ZL.rod)) },
        { n: 6, name: 'Bob', at: (v) => pend.localToWorld(v.set(0.18, -LP, ZL.rod + 0.05)) },
        { n: 7, name: 'Seconds hand', at: (v) => handG.localToWorld(v.set(0, 0.5, 0.01)) },
      ],
      readouts: [
        { label: 'Wheel', value: ({ s }) => { const st = s.mech.status ?? 'Locked'; return { text: st, cls: st === 'Locked' ? '' : st === 'Drop' ? 'hot' : 'on' }; } },
        { label: 'Pendulum', value: ({ s }) => `${(s.mech.alpha ?? 0) >= 0 ? '+' : ''}${(s.mech.alpha ?? 0).toFixed(1)} deg` },
        { label: 'Per swing', value: () => 'half a tooth' },
        { label: 'Wheel turned', value: ({ s }) => `${Math.round(mod(s.mech.w ?? 0, 360))} deg` },
      ],
    };
  },
};
