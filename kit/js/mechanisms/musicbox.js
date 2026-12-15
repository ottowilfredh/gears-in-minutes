/* =========================================================================
   CYLINDER MUSIC BOX (18-note movement). A wound spring in a barrel turns a
   brass drum through a pair of gears. Short steel pins stick out of the drum.
   As the drum turns, a pin catches the tip of one tooth of a tuned steel comb,
   bends it up, then slips off. The tooth springs back and rings like a tiny
   tuning fork. Long teeth (left) sing low, short teeth (right) sing high.
   The comb tips sit in one straight line along the drum; the lengths differ
   at the root. Pin lift and tooth wobble are drawn larger than real.
   1 unit = 50 mm. Drum turns 12 degrees per cycle (one featured note).
   Cycle 360: 0..120 lift, 120..240 ring, 240..360 next notes.
   ========================================================================= */
import { HUES, D2R, mod, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const N = 18, LEN = 1.2, PITCH = LEN / N, RC = 0.18, PIN = 0.035, H = 0.02;
const W = 4 * D2R;                       // drum angle over which a pin lifts a tooth
const DEG_PER_CYCLE = 12;                // drum degrees per 360 of theta
const F = 7;                             // featured tooth (C5)
const NOTES = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'B5', 'C6', 'D6', 'E6', 'F6'];
const toothLen = (i) => 0.78 - 0.4 * i / (N - 1);
const xOf = (i) => -LEN / 2 + PITCH * (i + 0.5);
const ROOT = 0.98;                       // z of the comb's back edge
const C = { lift: HUES.blue, ring: HUES.ochre, next: HUES.red };

// pins: [tooth, drum angle where it releases (deg)]
const MELODY = [9, 11, 4, 12, 9, 5, 14, 11, 2, 9, 12, 16, 4, 11, 9, 13, 5, 10, 14, 3, 12, 9, 6, 11, 15, 4, 10, 13, 9, 2];
const PINS = [];
for (let n = 0; n < 30; n++) {
  PINS.push([F, 4 + 12 * n]);
  const m = MELODY[n];
  PINS.push([m, 9.5 + 12 * n], [MELODY[(n + 7) % 30] === F ? 1 : MELODY[(n + 7) % 30], 10.5 + 12 * n], [MELODY[(n + 13) % 30] === F ? 17 : MELODY[(n + 13) % 30], 11.5 + 12 * n]);
}
const drumDeg = (theta) => theta * DEG_PER_CYCLE / 360;
// lift of tooth i at drum angle a (deg): ramp up while a pin is under it, ring after release
function toothLift(i, a) {
  let lift = 0;
  for (const [t, rel] of PINS) {
    if (t !== i) continue;
    let d = mod(a - rel + 180, 360) - 180;          // deg past release
    d *= D2R;
    if (d >= -W && d < 0) lift = Math.max(lift, H * (1 + d / W));
    else if (d >= 0 && d < 3 * W) lift += H * 0.7 * Math.exp(-d / (0.55 * W)) * Math.cos(d * 2 * Math.PI * 4 / W);
  }
  return lift;
}
const ringAmp = (i, a) => {
  let r = 0;
  for (const [t, rel] of PINS) { if (t !== i) continue; const d = (mod(a - rel + 180, 360) - 180) * D2R; if (d >= 0 && d < 3 * W) r = Math.max(r, Math.exp(-d / (0.55 * W))); }
  return r;
};

export default {
  id: 'musicbox',
  meta: {
    pageTitle: 'How a Music Box Works',
    fig: 'Fig. 50',
    caption: 'Cylinder music box · 18-note steel comb · pinned brass drum · spring barrel · drive gears',
    title: 'How a music box <em>plays a tune</em> by itself',
    lede: 'A turning drum covered in tiny pins plucks the teeth of a tuned steel comb, one note at a time.',
    titleBlock: { title: 'Music box', dwg: 'KIT-50-360' },
    alt: 'Interactive 3D cylinder music box with pinned drum, 18-tooth steel comb, spring barrel and drive gears',
    layout: 'figure',
  },
  cycle: 360,
  start: 249.1,
  phases: [
    { name: 'Lift', nick: 'lift', list: 'Lift', short: 'LIFT', key: 'Pin bends a tooth up', color: C.lift,
      text: 'As the drum turns, a pin catches the tip of one comb tooth and slowly bends it up.' },
    { name: 'Ring', nick: 'ring', list: 'Ring', short: 'RING', key: 'Tooth snaps back and rings', color: C.ring,
      text: 'The pin slips off and the tooth snaps back, ringing like a tiny tuning fork. Short teeth sing high, long teeth sing low.' },
    { name: 'Next notes', nick: 'next', list: 'Next notes', short: 'NEXT', key: 'Next pins reach their teeth', color: C.next,
      text: 'The drum keeps turning on its wound-up spring, and the next pins reach their teeth, one note after another.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Box', short: 'Box', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'Notes per minute on the marked tooth.',
    input: 0.05,
    target: (x) => 3 + 27 * x,
    inputFormat: (x) => `${(3 + 27 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [2, 1, 0.5],
  speed: 2,
  gauge: { max: 1.2, red: 1.1, minor: 0.1, major: 0.5, label: 'Lift', unit: 'mm', value: (s) => Math.max(0, s.mech.lift ?? 0), readout: (v) => v.toFixed(2) },
  plot: { label: 'Marked tooth tip vs cycle', x: (phi) => phi / 360, y: (phi) => toothLift(F, drumDeg(phi)) / H, yUnit: 'lift', xTicks: ['pin', 'release', 'next'] },
  chart: { label: 'Cycle chart', note: 'One pin, one pluck, one note.', markers: [] },
  layers: [{ key: 'case', label: 'Bed plate', on: true }],
  view: PORTRAIT
    ? { target: [0.05, 0.0, 0.25], dir: [0.75, 1.35, -1.25], radius: 0.74, radiusFigure: 0.74, radiusCompact: 0.74, minDist: 0.8, maxDist: 30,
        box: [[-0.75, -0.3, -0.25], [0.7, 0.3, 1.0]] }
    : { target: [0, 0.02, 0.3], dir: [0.9, 1.0, 1.6], radius: 0.95, radiusFigure: 0.95, radiusCompact: 0.95, minDist: 0.8, maxDist: 30,
        box: [[-0.75, -0.3, -0.25], [0.7, 0.3, 1.0]] },
  compactCallouts: [1, 2, 3, 4, 5, 6, 7],

  build(kit, { state }) {
    const { THREE, part, ghost, toon, xCyl, gearGeometry } = kit;
    const root = new THREE.Group(); scene0(); function scene0() { kit.scene.add(root); }

    // ---- bed plate ----
    const bed = new THREE.Group(); root.add(bed);
    bed.add(ghost(new THREE.BoxGeometry(1.55, 0.04, 1.35).translate(-0.05, -0.3, 0.35)));
    for (const x of [-0.66, 0.66]) bed.add(part(new THREE.BoxGeometry(0.04, 0.32, 0.12).translate(x, -0.14, 0), toon('#dfe4ec')));

    // ---- drum with pins ----
    const brass = toon('#d9b46a');
    const drum = new THREE.Group(); root.add(drum);
    drum.add(part(xCyl(RC, LEN, 48), brass));
    drum.add(part(xCyl(0.02, LEN + 0.2, 12), toon('#a4afbe')));
    const pinMat = toon('#8d97a8'), pinHot = toon('#8d97a8');
    const pinGeo = new THREE.CylinderGeometry(0.006, 0.006, PIN + 0.01, 6).translate(0, RC + PIN / 2 - 0.005, 0);
    const featuredPins = [];
    for (const [t, rel] of PINS) {
      const m = new THREE.Mesh(pinGeo, t === F ? pinHot : pinMat);
      m.position.x = xOf(t); m.rotation.x = -rel * D2R; drum.add(m);
      if (t === F) featuredPins.push(m);
    }
    // drive gear on the drum, spring barrel below
    const g1 = part(gearGeometry(0.14, 24, 0.03, 0.02, 0.018), toon('#d9b46a')); g1.position.x = -LEN / 2 - 0.07; drum.add(g1);
    const barrel = new THREE.Group(); barrel.position.set(-LEN / 2 - 0.07, -0.08, -0.33); root.add(barrel);
    barrel.add(part(gearGeometry(0.19, 32, 0.03, 0.02, 0.018).translate(0.0, 0, 0), toon('#d9b46a')));
    const barrelMat = toon('#c3ccd8');
    barrel.add(part(xCyl(0.15, 0.16, 40).translate(0.11, 0, 0), barrelMat));
    const coil = [];
    for (let k = 0; k <= 80; k++) { const a = k / 80 * Math.PI * 7, r = 0.03 + 0.11 * k / 80; coil.push(new THREE.Vector3(0.195, r * Math.cos(a), r * Math.sin(a))); }
    const coilLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(coil), new THREE.LineBasicMaterial({ color: '#59627a' }));
    barrel.add(coilLine);
    barrel.add(part(xCyl(0.02, 0.4, 12).translate(0.1, 0, 0), toon('#a4afbe')));
    barrel.add(part(new THREE.BoxGeometry(0.03, 0.16, 0.05).translate(-0.12, 0.06, 0), toon('#eef1f5')));

    // ---- comb ----
    const combMat = toon('#c3ccd8'), rootMat = toon('#a4afbe');
    const teeth = [], toothMats = [];
    for (let i = 0; i < N; i++) {
      const L = toothLen(i), mat = toon('#c3ccd8'); toothMats.push(mat);
      const pivot = new THREE.Group(); pivot.position.set(xOf(i), RC + PIN - 0.012 + 0.006, L - 0.02); root.add(pivot);
      pivot.add(part(new THREE.BoxGeometry(PITCH * 0.72, 0.012, L).translate(0, 0, -L / 2), mat, { edges: 30 }));
      teeth.push(pivot);
      root.add(part(new THREE.BoxGeometry(PITCH, 0.03, ROOT - L + 0.02).translate(xOf(i), RC + PIN - 0.006 + 0.003, (L - 0.02 + ROOT) / 2), rootMat, { edges: 30, outline: false }));
      if (i > 12) root.add(part(new THREE.BoxGeometry(PITCH * 0.5, 0.02, 0.08).translate(xOf(17 - i + 0), RC + PIN - 0.03, toothLen(17 - i) - 0.08), toon('#8f98a7'), { outline: false }));
    }
    root.add(part(new THREE.BoxGeometry(LEN + 0.02, 0.032, 0.08).translate(0, RC + PIN - 0.002, ROOT - 0.04), combMat));
    for (const x of [-0.45, 0, 0.45]) root.add(part(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 16).translate(x, RC + PIN + 0.02, ROOT - 0.04), toon('#a4afbe')));
    root.add(part(new THREE.BoxGeometry(LEN + 0.1, 0.24, 0.1).translate(0, RC + PIN - 0.14, ROOT - 0.04), toon('#e8ecf2')));

    // sound arcs above the featured tooth tip
    const arcs = [];
    for (let k = 0; k < 3; k++) {
      const mat = new THREE.MeshBasicMaterial({ color: C.ring, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
      const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.01, 6, 40, Math.PI * 0.7).rotateZ(Math.PI * 0.15), mat);
      m.position.set(xOf(F), RC + PIN + 0.03, 0.12); m.rotation.y = Math.PI / 2; root.add(m); arcs.push({ m, mat, k });
    }

    const cL = new THREE.Color(C.lift), cR = new THREE.Color(C.ring), cN = new THREE.Color(C.next);
    const base = new THREE.Color('#c3ccd8'), pin0 = new THREE.Color('#8d97a8');
    function pose(theta) {
      const q = mod(theta, 360), ph = q < 120 ? 0 : q < 240 ? 1 : 2, lp = q - ph * 120;
      const glow = smooth(0, 15, lp) * (1 - smooth(105, 120, lp));
      const a = drumDeg(theta);
      drum.rotation.x = a * D2R;
      barrel.rotation.x = -a * D2R * 24 / 32;
      let sounding = 0;
      for (let i = 0; i < N; i++) {
        const lift = toothLift(i, a);
        teeth[i].rotation.x = lift / toothLen(i);
        const r = ringAmp(i, a);
        if (r > 0.08) sounding++;
        if (i === F) toothMats[i].color.copy(base).lerp(ph === 0 ? cL : cR, ph < 2 ? 0.6 * glow : 0);
        else toothMats[i].color.copy(base).lerp(cN, ph === 2 ? 0.7 * r : 0);
      }
      pinHot.color.copy(pin0).lerp(cL, ph === 0 ? 0.8 * glow : 0);
      const rF = ringAmp(F, a);
      arcs.forEach((o) => {
        const f = ((q / 30) + o.k / 3) % 1, s = 0.05 + 0.16 * f;
        o.m.scale.set(s, s, s); o.mat.opacity = 0.7 * rF * (1 - f);
      });
      const liftF = toothLift(F, a);
      state.mech.lift = (liftF / H) * 0.6;            // real tip lift ~0.6 mm at full
      state.mech.drum = mod(a, 360);
      state.mech.note = rF > 0.08 ? NOTES[F] : '-';
      state.mech.sounding = sounding;
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'case') bed.visible = on; },
      callouts: [
        { n: 1, name: 'Pinned drum', at: (v) => v.set(0.3, -RC * 0.6, -RC * 0.8) },
        { n: 2, name: 'Pin', at: (v) => v.set(xOf(F), RC + PIN, -0.02) },
        { n: 3, name: 'Comb tooth', at: (v) => v.set(xOf(F), RC + PIN + 0.01, 0.35) },
        { n: 4, name: 'Steel comb', at: (v) => v.set(0.2, RC + PIN + 0.02, ROOT - 0.04) },
        { n: 5, name: 'Spring barrel', at: (v) => v.set(-LEN / 2 + 0.05, -0.08, -0.33) },
        { n: 6, name: 'Short tooth: high', at: (v) => v.set(xOf(16), RC + PIN, 0.2) },
        { n: 7, name: 'Long tooth: low', at: (v) => v.set(xOf(1), RC + PIN, 0.55) },
      ],
      readouts: [
        { label: 'Marked tooth', value: () => `${NOTES[F]} (tooth 8 of 18)` },
        { label: 'Tip lift', value: ({ s }) => `${Math.max(0, s.mech.lift ?? 0).toFixed(2)} mm` },
        { label: 'Sound', value: ({ s }) => ((s.mech.note ?? '-') !== '-' ? { text: `ringing ${s.mech.note}`, cls: 'hot' } : 'quiet') },
        { label: 'Teeth ringing', value: ({ s }) => `${s.mech.sounding ?? 0}` },
      ],
    };
  },
};
