/* =========================================================================
   CLICK PEN (retractable ballpoint). Inside the barrel a ring of ribs runs
   down from the top. A small rotor with 4 lugs sits on top of the refill,
   pushed up by the spring near the tip. The button (plunger) has a crown of
   slanted teeth on its lower end.
   Press: the plunger pushes the rotor down below the ends of the ribs; its
   slanted teeth twist the rotor 22.5 deg.
   Release: the spring pushes the rotor up; the slanted rib ends twist it
   another 22.5 deg and it stops against a rib end: tip stays out.
   Next click: the rotor twists off the rib end into a long groove between the
   ribs and the spring pushes it all the way up: tip hides.
   One click = 45 deg = 1/8 turn; out and back = 90 deg (4 lugs).
   Pen along +Y, tip at the bottom. 1 unit = about 54 mm (barrel 140 mm).
   Cycle 360: 0..120 press, 120..240 lock, 240..360 retract.
   ========================================================================= */
import { HUES, D2R, mod, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const MM = 54;                                   // mm per unit
const R = 0.2, TOP = 2.2;                        // barrel radius, barrel top
const S = 0.18;                                  // full press travel (about 10 mm)
const TIP0 = 0.06;                               // refill tip height at rest (inside the barrel)
const RB0 = 1.55, RH = 0.2, LUG = 0.12;          // rotor bottom at rest, rotor height, lug height
const LEDGE = RB0 - 0.8 * S + LUG;               // rib lower end: lug top when the tip is out
const PL = 0.75;                                 // plunger length
const C = { press: HUES.blue, lock: HUES.ochre, back: HUES.red };

// press depth p (0 = up, 0.8 = locked out, 1 = pushed fully) and rotor angle (deg)
const pressOf = (phi) => {
  const q = mod(phi, 360);
  if (q < 120) return smooth(8, 80, q);
  if (q < 240) return 1 - 0.2 * smooth(130, 185, q);
  const l = q - 240;
  return l < 50 ? 0.8 + 0.2 * smooth(5, 40, l) : 1 - smooth(55, 105, l);
};
const rotorOf = (phi) => {
  const q = mod(phi, 360);
  if (q < 120) return 22.5 * smooth(70, 110, q);
  if (q < 240) return 22.5 + 22.5 * smooth(130, 185, q);
  const l = q - 240;
  return 45 + 22.5 * smooth(25, 45, l) + 22.5 * smooth(55, 85, l);
};
const tipY = (phi) => TIP0 - pressOf(phi) * S;

export default {
  id: 'clickpen',
  meta: {
    pageTitle: 'How a Click Pen Works',
    fig: 'Fig. 42',
    caption: 'Retractable ballpoint · rotor, slanted teeth and barrel ribs',
    title: 'How a click pen <em>counts your clicks</em>',
    lede: 'A click pen counts to two with a tiny rotor. Each click turns it one eighth of a turn, so it stops on a rib end, then drops into a groove.',
    titleBlock: { title: 'Click pen', dwg: 'KIT-42-360' },
    alt: 'Interactive 3D click pen cutaway with button, slanted teeth, rotor, barrel ribs, spring, refill and tip',
    layout: 'figure',
  },
  cycle: 360,
  start: 242.6,
  phases: [
    { name: 'Press', nick: 'press', list: 'Press', short: 'PRESS', key: 'Teeth push and twist the rotor', color: C.press,
      text: 'Press the button and its slanted teeth push the rotor down, clear of the ribs inside the barrel. The refill slides down, the tip comes out, and the teeth twist the rotor a little.' },
    { name: 'Lock', nick: 'lock', list: 'Lock', short: 'LOCK', key: 'Rotor stops on a rib end', color: C.lock,
      text: 'Let go and the spring pushes the rotor back up. The slanted rib ends twist it a little more, and it stops against the end of a rib, so the tip stays out.' },
    { name: 'Retract', nick: 'back', list: 'Retract', short: 'RETRACT', key: 'Rotor drops into a groove', color: C.back,
      text: 'Click again and the rotor twists off the rib end, over a long groove. The spring pushes it all the way up the groove, and the tip hides inside the barrel.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Pen', short: 'Pen', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'Out and back cycles per minute.',
    input: 0.07,
    target: (x) => 3 + 27 * x,
    inputFormat: (x) => `${(3 + 27 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [2, 1, 0.5],
  speed: 2,
  gauge: { max: 3, red: 3.1, minor: 0.1, major: 0.5, label: 'Spring', unit: 'N', value: (s) => s.mech.spring ?? 0, readout: (v) => v.toFixed(1) },
  plot: { label: 'Tip position vs cycle', x: (phi) => phi / 360, y: (phi) => -tipY(phi) * MM, yUnit: 'mm', xTicks: ['in', 'cycle', 'in'], yMin: -6 },
  chart: { label: 'Cycle chart', note: 'Each click turns the rotor 1/8 of a turn.', markers: [] },
  layers: [{ key: 'barrel', label: 'Barrel', on: true }],
  view: PORTRAIT
    ? { target: [0, 1.2, 0], dir: [1.0, 0.75, 3.0], radius: 0.95, radiusFigure: 0.95, radiusCompact: 0.95, minDist: 3, maxDist: 30,
        box: [[-0.45, -0.25, -0.3], [0.45, 2.6, 0.3]] }
    : { target: [0, 1.2, 0], dir: [1.0, 0.75, 3.0], radius: 1.3, radiusFigure: 1.3, radiusCompact: 1.3, minDist: 3, maxDist: 30,
        box: [[-0.45, -0.25, -0.3], [0.45, 2.6, 0.3]] },
  compactCallouts: [1, 2, 3, 4, 5, 7],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon, springGeometry } = kit;
    const root = new THREE.Group(); scene.add(root);

    // ---- barrel: see-through shell with a tapered nose, a clip, and 4 ribs inside ----
    const barrel = new THREE.Group(); root.add(barrel);
    const shell = toon('#9cc3ee', { transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
    barrel.add(new THREE.Mesh(new THREE.CylinderGeometry(R, R, TOP - 0.3, 40, 1, true).translate(0, 0.3 + (TOP - 0.3) / 2, 0), shell));
    barrel.add(new THREE.Mesh(new THREE.CylinderGeometry(R, 0.07, 0.3, 40, 1, true).translate(0, 0.15, 0), shell));
    barrel.add(ghost(new THREE.CylinderGeometry(R, R, TOP - 0.3, 24, 1, true).translate(0, 0.3 + (TOP - 0.3) / 2, 0)));
    barrel.add(ghost(new THREE.CylinderGeometry(R, 0.07, 0.3, 24, 1, true).translate(0, 0.15, 0)));
    const clipMat = toon('#dfe4ec');
    barrel.add(part(new THREE.BoxGeometry(0.05, 0.75, 0.07).translate(R + 0.05, TOP - 0.42, 0), clipMat));
    barrel.add(part(new THREE.BoxGeometry(0.08, 0.06, 0.07).translate(R + 0.02, TOP - 0.05, 0), clipMat));
    const ribMat = toon('#c3ccd8');
    const ribs = new THREE.Group(); root.add(ribs);
    for (let k = 0; k < 4; k++) {
      const a = (45 + 90 * k) * D2R;
      const g = new THREE.BoxGeometry(0.045, 2.05 - LEDGE, 0.045).translate(0, LEDGE + (2.05 - LEDGE) / 2, 0);
      const rib = part(g, ribMat); rib.position.set(Math.cos(a) * 0.168, 0, Math.sin(a) * 0.168); rib.rotation.y = -a;
      ribs.add(rib);
    }
    root.add(part(new THREE.CylinderGeometry(R - 0.01, R - 0.01, 0.025, 32, 1, true).translate(0, 0.22, 0), M.dark, { outline: false }));  // spring seat

    // ---- refill, brass tip, collar ----
    const refill = new THREE.Group(); root.add(refill);
    const inkMat = toon('#7fa8dd');
    const L = RB0 - TIP0 - 0.1;
    refill.add(part(new THREE.CylinderGeometry(0.04, 0.04, L, 16).translate(0, 0.1 + L / 2, 0), inkMat));
    const tipMat = toon('#e2b866');
    refill.add(part(new THREE.CylinderGeometry(0.04, 0.012, 0.1, 16).translate(0, 0.05, 0), tipMat));
    refill.add(part(new THREE.SphereGeometry(0.012, 10, 8), M.dark, { edges: 0 }));
    const collarMat = toon('#dfe4ec');
    refill.add(part(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 24).translate(0, 0.55 - TIP0, 0), collarMat));

    // ---- spring between the seat and the collar ----
    const springMat = toon('#c3ccd8');
    const spring = part(springGeometry(0.068, 7, 0.007), springMat, { outline: false });
    root.add(spring);

    // ---- rotor with 4 lugs ----
    const rotor = new THREE.Group(); root.add(rotor);
    const rotMat = toon('#f2f4f8');
    rotor.add(part(new THREE.CylinderGeometry(0.12, 0.12, RH, 28).translate(0, RH / 2, 0), rotMat));
    for (let k = 0; k < 4; k++) {
      const a = 90 * k * D2R, lug = new THREE.Group();
      lug.add(part(new THREE.BoxGeometry(0.06, LUG, 0.05).translate(0.15, LUG / 2, 0), rotMat));
      lug.rotation.y = -a; rotor.add(lug);
    }

    // ---- plunger (button) with a crown of slanted teeth ----
    const plunger = new THREE.Group(); root.add(plunger);
    const plMat = toon('#e3e8ef');
    plunger.add(part(new THREE.CylinderGeometry(0.13, 0.13, PL - 0.08, 28).translate(0, 0.08 + (PL - 0.08) / 2, 0), plMat));
    for (let k = 0; k < 8; k++) {
      const a = (22.5 + 45 * k) * D2R;
      const t = part(new THREE.ConeGeometry(0.04, 0.08, 4).rotateX(Math.PI).translate(0, 0.04, 0), plMat, { outline: false });
      t.position.set(Math.cos(a) * 0.09, 0, Math.sin(a) * 0.09); plunger.add(t);
    }

    const base = { rot: new THREE.Color('#f2f4f8'), pl: new THREE.Color('#e3e8ef'), rib: new THREE.Color('#c3ccd8'), sp: new THREE.Color('#c3ccd8'), ink: new THREE.Color('#7fa8dd') };
    const cP = new THREE.Color(C.press), cL = new THREE.Color(C.lock), cB = new THREE.Color(C.back);
    function pose(theta) {
      const phi = mod(theta, 360), p = pressOf(phi), ang = rotorOf(phi);
      const ph = phi < 120 ? 0 : phi < 240 ? 1 : 2, lp = phi - ph * 120, glow = smooth(0, 15, lp) * (1 - smooth(105, 120, lp));
      const d = p * S;
      refill.position.y = TIP0 - d;
      rotor.position.y = RB0 - d; rotor.rotation.y = -ang * D2R;
      plunger.position.y = RB0 + RH - d;
      const collarY = 0.55 - d;
      spring.position.y = 0.235; spring.scale.y = Math.max(0.05, collarY - 0.25);
      plMat.color.copy(base.pl).lerp(cP, ph === 0 ? 0.55 * glow : ph === 2 ? 0.3 * glow : 0);
      rotMat.color.copy(base.rot).lerp(ph === 1 ? cL : ph === 0 ? cP : cB, 0.6 * glow);
      ribMat.color.copy(base.rib).lerp(cL, ph === 1 ? 0.6 * glow : 0);
      springMat.color.copy(base.sp).lerp(cB, ph === 2 ? 0.7 * glow : ph === 1 ? 0.35 * glow : 0);
      inkMat.color.copy(base.ink);
      const out = Math.max(0, -(TIP0 - d)) * MM;
      state.mech.tip = out; state.mech.rot = ang; state.mech.spring = 0.6 + 0.12 * (d * MM);
      state.mech.button = (TOP - (RB0 + RH + PL - d)) * -MM;
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'barrel') barrel.visible = on; },
      callouts: [
        { n: 1, name: 'Button', at: (v) => plunger.localToWorld(v.set(0.13, PL - 0.1, 0.05)) },
        { n: 2, name: 'Slanted teeth', at: (v) => plunger.localToWorld(v.set(0.1, 0.03, 0.06)) },
        { n: 3, name: 'Rotor', at: (v) => rotor.localToWorld(v.set(0.12, RH * 0.7, 0.04)) },
        { n: 4, name: 'Barrel ribs', at: (v) => v.set(Math.cos(45 * D2R) * 0.17, 1.85, Math.sin(45 * D2R) * 0.17) },
        { n: 5, name: 'Spring', at: (v) => v.set(0.07, 0.33, 0.03) },
        { n: 6, name: 'Refill', at: (v) => refill.localToWorld(v.set(0.04, 1.0, 0.02)) },
        { n: 7, name: 'Tip', at: (v) => refill.localToWorld(v.set(0.02, 0.03, 0.02)) },
      ],
      readouts: [
        { label: 'Tip', value: ({ s }) => ((s.mech.tip ?? 0) > 0.3 ? { text: `out ${(s.mech.tip).toFixed(1)} mm`, cls: 'hot' } : 'in') },
        { label: 'Rotor', value: ({ s }) => `${Math.round(s.mech.rot ?? 0)} deg` },
        { label: 'Spring', value: ({ s }) => `${(s.mech.spring ?? 0).toFixed(1)} N` },
        { label: 'Per click', value: () => '45 deg' },
      ],
    };
  },
};
