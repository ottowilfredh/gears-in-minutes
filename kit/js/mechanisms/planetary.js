/* =========================================================================
   PLANETARY GEARSET: a sun gear, three planets on a carrier, and a ring gear
   with teeth on the inside. theta = sun (input shaft) angle in degrees.
   Sun 12 teeth, planets 12, ring 36 (= 12 + 2 x 12), so the gears always
   obey  (sun - carrier) x 12 + (ring - carrier) x 36 = 0.
   One gearset gives three ratios depending on which part is held, like the
   gearsets inside an automatic gearbox. The cycle runs through all three,
   720 sun degrees each:
     Low      ring held by its brake   -> carrier turns 1/4 as fast, same way
     Reverse  carrier held by its brake -> ring turns 1/3 as fast, backwards
     Direct   clutch locks sun to carrier -> everything turns as one, 1:1
   The carrier angle is written piecewise from theta (closed form, so stepping
   and scrubbing work); the ring and planets follow from the gear equation.
   ========================================================================= */
import { HUES, D2R, mod, smooth } from '../kit.js';

const ZS = 12, ZP = 12, ZR = 36, MOD = 0.06;
const RS = (ZS * MOD) / 2, RP = (ZP * MOD) / 2, RR = (ZR * MOD) / 2, CR = RS + RP;   // pitch radii, carrier radius
const W = 0.3, RING_OUT = RR + 0.17, RIM = RING_OUT + 0.2;
const PH = 720, CYC = 3 * PH;
const phaseOf = (phi) => (phi < PH ? 0 : phi < 2 * PH ? 1 : 2);
const C = { low: HUES.blue, rev: HUES.ochre, dir: HUES.red };
// carrier angle from sun angle: per cycle it gains 180 (Low) + 0 (Reverse) + 720 (Direct) = 900
const carrierAt = (theta) => {
  const n = Math.floor(theta / CYC), phi = theta - n * CYC;
  const c = phi < PH ? phi / 4 : phi < 2 * PH ? PH / 4 : PH / 4 + (phi - 2 * PH);
  return n * 900 + c;
};
const ringAt = (theta) => { const c = carrierAt(theta); return c - ((theta - c) * ZS) / ZR; };
const planetAt = (theta) => { const c = carrierAt(theta); return c - ((theta - c) * ZS) / ZP; };   // absolute spin
const RATIO = ['4 : 1', '3 : 1 back', '1 : 1'];

export default {
  id: 'planetary',
  meta: {
    pageTitle: 'How a Planetary Gearset Works',
    fig: 'Fig. 21',
    caption: 'Planetary gearset · sun 12 · planets 12 · ring 36',
    title: 'One gearset, <em>three gears</em>',
    lede: 'A sun gear, three planets and a ring with teeth on the inside. Hold a different part and the same gears give low, reverse or direct drive.',
    titleBlock: { title: 'Planetary gearset', dwg: 'GTR-21-2160' },
    alt: 'Interactive 3D planetary gearset with ring brake, carrier brake and lock-up clutch',
    layout: 'figure',
  },
  cycle: CYC,
  start: 1509.1,
  phases: [
    { name: 'Ring held', nick: 'low', list: 'Low', short: 'LOW', key: 'Ring braked', color: C.low,
      text: 'The brake grips the ring so it cannot move. The sun turns the planets, and they walk round the inside of the ring, dragging the carrier with them. The carrier turns the same way, but four times slower and four times stronger.' },
    { name: 'Carrier held', nick: 'reverse', list: 'Reverse', short: 'REVERSE', key: 'Carrier braked', color: C.rev,
      text: 'Now the carrier is held instead. The planets can only spin on their pins, so they pass the turn straight to the ring, and every gear in a row flips the direction. The ring turns backwards, three times slower.' },
    { name: 'Locked together', nick: 'direct', list: 'Direct', short: 'DIRECT', key: 'Clutch locked', color: C.dir,
      text: 'Both brakes let go and a clutch locks the sun to the carrier. With two parts joined, nothing can turn against anything else, so the whole set spins as one solid block. Output equals input.' },
  ],
  bounds: () => [0, PH, 2 * PH],
  instances: { count: 1, label: 'Gearset', short: 'Set', offset: [0] },
  driver: {
    inputLabel: 'Engine speed',
    inputHint: 'The engine turns the sun. The brakes and the clutch decide what comes out.',
    input: 0.0,
    target: (x) => 800 + 2400 * x,
    inputFormat: (x) => `${Math.round(800 + 2400 * x)} rpm engine`,
    inertia: 1.5,
    degPerSec: (rpm) => (rpm / 60) * 360,
  },
  speeds: [66, 12, 3],
  speed: 66,
  gauge: { max: 3400, red: 3200, minor: 100, major: 500, tick: (v) => v / 100, label: 'RPM x100', unit: 'rpm', value: (s) => s.rate, readout: (v) => Math.round(v) },
  plot: { label: 'Output speed vs sun angle', x: (phi) => phi / CYC, y: (phi) => [25, -33.3, 100][phaseOf(phi)], yUnit: '% of input', xTicks: ['0', 'sun angle', '6 turns'], yMin: 100 },
  chart: { label: 'Cycle chart', note: 'Same gears, three results. Automatic gearboxes stack two or three of these sets to get all their gears.', markers: [] },
  layers: [{ key: 'brakes', label: 'Brakes', on: true }, { key: 'carrier', label: 'Carrier', on: true }],
  view: { target: [0, -0.05, 0], dir: [1.1, 1.5, 6.4], radius: 2.0, radiusFigure: 2.0, radiusCompact: 1.7, minDist: 4, maxDist: 30,
          box: [[-1.6, -2.05, -0.5], [1.6, 2.0, 0.9]] },
  compactCallouts: [1, 2, 3, 4, 5, 6, 7],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, markLine, toon } = kit;
    const root = new THREE.Group(); scene.add(root);
    const zCyl = (r, len, seg = 32) => new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2);
    const tooth = (a, z) => { const u = Math.abs(mod((a / (2 * Math.PI)) * z + 0.5, 1) - 0.5); return 1 - smooth(0.13, 0.3, u); };
    const ext = (R, z, hole) => {                       // external gear, tooth centred on local angle 0
      const s = new THREE.Shape(), K = z * 24;
      for (let k = 0; k <= K; k++) { const a = (k / K) * Math.PI * 2, r = R - 1.2 * MOD + 2.2 * MOD * tooth(a, z); k ? s.lineTo(r * Math.cos(a), r * Math.sin(a)) : s.moveTo(r * Math.cos(a), r * Math.sin(a)); }
      if (hole) s.holes.push(new THREE.Path().absarc(0, 0, hole, 0, Math.PI * 2, true));
      return new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: false }).translate(0, 0, -W / 2);
    };
    const ringGeo = () => {                             // internal gear: teeth point inward, tooth centred on 0
      const s = new THREE.Shape(); s.absarc(0, 0, RING_OUT, 0, Math.PI * 2, false);
      const h = new THREE.Path(), K = ZR * 24;
      for (let k = 0; k <= K; k++) { const a = -(k / K) * Math.PI * 2, r = RR + 1.2 * MOD - 2.2 * MOD * tooth(a, ZR); k ? h.lineTo(r * Math.cos(a), r * Math.sin(a)) : h.moveTo(r * Math.cos(a), r * Math.sin(a)); }
      s.holes.push(h);
      return new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: false, curveSegments: 64 }).translate(0, 0, -W / 2);
    };
    const tint = (base, hex, k) => base.clone().lerp(new THREE.Color(hex), k);

    /* sun + input shaft (from behind) */
    const sun = new THREE.Group(); root.add(sun);
    const sunMat = toon(0xeef1f5); sun.add(part(ext(RS, ZS, 0.07), sunMat));
    sun.add(part(zCyl(0.07, 1.2, 20).translate(0, 0, -0.55), M.dark));
    const mkS = markLine(0.16, 0.1); mkS.position.z = W / 2 + 0.005; sun.add(mkS);

    /* ring + its outer drum */
    const ring = new THREE.Group(); root.add(ring);
    const ringMat = toon(0xc3ccd8); ring.add(part(ringGeo(), ringMat));
    const mkR = markLine(0.12, RING_OUT - 0.13); mkR.rotation.z = Math.PI / 2; mkR.position.z = W / 2 + 0.005; ring.add(mkR);

    /* carrier: front spider, pins, planets, output shaft, rim for its brake */
    const carrier = new THREE.Group(); root.add(carrier);
    const carMat = toon(0xdde3ec), carrierParts = new THREE.Group(); carrier.add(carrierParts);
    const zF = W / 2 + 0.06;
    const hub = part(zCyl(0.13, 0.06, 28).translate(0, 0, zF), carMat); carrierParts.add(hub);
    for (let k = 0; k < 3; k++) {                                                            // three slim arms to the planet pins
      const a = (k * 120 + 90) * D2R, arm = part(new THREE.BoxGeometry(CR, 0.07, 0.05).translate(CR / 2, 0, 0), carMat);
      arm.rotation.z = a; arm.position.z = zF; carrierParts.add(arm);
      const boss = part(zCyl(0.075, 0.06, 20), carMat); boss.position.set(CR * Math.cos(a), CR * Math.sin(a), zF); carrierParts.add(boss);
    }
    carrierParts.add(part(zCyl(0.09, 0.9, 20).translate(0, 0, zF + 0.45), M.dark));          // output shaft toward the viewer
    for (let k = 0; k < 3; k++) {                                                            // spokes out to the brake rim
      const a = (k * 120 + 30) * D2R, len = RIM - 0.2;
      const sp = part(new THREE.BoxGeometry(len, 0.05, 0.04).translate(len / 2 + 0.15, 0, 0), carMat); sp.rotation.z = a; sp.position.z = zF; carrierParts.add(sp);
    }
    const rim = part(new THREE.TorusGeometry(RIM, 0.045, 10, 96), carMat); rim.position.z = zF; carrierParts.add(rim);
    const mkC = markLine(0.14, CR - 0.07); mkC.rotation.z = 90 * D2R; mkC.position.z = zF + 0.035; carrierParts.add(mkC);
    const planets = [0, 1, 2].map((k) => {
      const b = (k * 120 + 90) * D2R, pg = new THREE.Group(); pg.position.set(CR * Math.cos(b), CR * Math.sin(b), 0); carrier.add(pg);
      const spin = new THREE.Group(); pg.add(spin);
      spin.add(part(ext(RP, ZP, 0.05), k === 0 ? M.valve : M.steel));
      const mk = markLine(0.12, 0.1); mk.position.z = W / 2 + 0.005; spin.add(mk);
      pg.add(part(zCyl(0.045, W + 0.12, 16), M.dark));                                   // pin
      return { spin, b };
    });

    /* brakes: a caliper on the ring (bottom) and on the carrier rim (top), clutch collar at the centre */
    const brakes = new THREE.Group(); root.add(brakes);
    const shoeGeo = new THREE.BoxGeometry(0.34, 0.09, W + 0.08);
    const ringShoes = [-1, 1].map((sx) => {
      const g = new THREE.Group(); g.rotation.z = (-90 + sx * 14) * D2R; brakes.add(g);
      const m = toon(0xa4afbe), sh = part(shoeGeo.clone().rotateZ(Math.PI / 2), m); g.add(sh);
      return { sh, m };
    });
    const ringYoke = part(new THREE.BoxGeometry(0.9, 0.12, 0.12), M.dark); ringYoke.position.set(0, -(RING_OUT + 0.42), 0); brakes.add(ringYoke);
    const ringMount = ghost(new THREE.BoxGeometry(0.4, 0.3, 0.5)); ringMount.position.set(0, -(RING_OUT + 0.6), 0); brakes.add(ringMount);
    const carShoes = [-1, 1].map((sz) => {
      const m = toon(0xa4afbe), sh = part(new THREE.BoxGeometry(0.3, 0.16, 0.05), m); sh.position.set(0, RIM, zF + sz * 0.1); brakes.add(sh);
      return { sh, m, sz };
    });
    const carBody = part(new THREE.BoxGeometry(0.36, 0.14, 0.32), M.dark); carBody.position.set(0, RIM + 0.17, zF); brakes.add(carBody);
    const carMount = ghost(new THREE.BoxGeometry(0.42, 0.3, 0.5)); carMount.position.set(0, RIM + 0.36, zF); brakes.add(carMount);
    const clutchMat = toon(0xa4afbe);
    const clutch = part(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 28).rotateX(Math.PI / 2), clutchMat); root.add(clutch);

    const base = { shoe: new THREE.Color(0xa4afbe), ring: new THREE.Color(0xc3ccd8), car: new THREE.Color(0xdde3ec), sun: new THREE.Color(0xeef1f5) };
    function pose(theta) {
      const phi = mod(theta, CYC), ph = phaseOf(phi);
      const c = carrierAt(theta), r = ringAt(theta), p = planetAt(theta);
      sun.rotation.z = theta * D2R;
      carrier.rotation.z = c * D2R;
      ring.rotation.z = r * D2R;
      for (const pl of planets) pl.spin.rotation.z = (p - c + (pl.b / D2R + 180 + 180 / ZP)) * D2R;   // gap faces the sun tooth at start
      // engagement ramps in over the first 40 sun degrees of each phase and out over the last 20
      const into = (k) => (ph === k ? Math.min(smooth(0, 40, phi - k * PH), 1 - smooth(PH - 20, PH, phi - k * PH)) : 0);
      const eR = into(0), eC = into(1), eL = into(2);
      for (const s of ringShoes) { s.sh.position.set(RING_OUT + 0.07 + 0.08 * (1 - eR), 0, 0); s.m.color.copy(tint(base.shoe, C.low, eR)); }
      ringYoke.position.y = -(RING_OUT + 0.42) - 0.05 * (1 - eR);
      ringMat.color.copy(tint(base.ring, C.low, 0.45 * eR));
      for (const s of carShoes) { s.sh.position.z = zF + s.sz * (0.075 + 0.06 * (1 - eC)); s.m.color.copy(tint(base.shoe, C.rev, eC)); }
      carMat.color.copy(tint(base.car, C.rev, 0.45 * eC));
      clutch.position.set(0, 0, zF + 0.32 - 0.22 * eL); clutch.rotation.z = (eL > 0.5 ? c : theta) * D2R;
      clutchMat.color.copy(tint(base.shoe, C.dir, eL));
      sunMat.color.copy(tint(base.sun, C.dir, 0.35 * eL));
    }
    const W2 = W / 2;
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'brakes') brakes.visible = on; if (key === 'carrier') carrierParts.visible = on; },
      callouts: [
        { n: 1, name: 'Sun gear (input)', at: (v) => sun.localToWorld(v.set(0.2, -0.2, W2)) },
        { n: 2, name: 'Planet gear', at: (v) => planets[0].spin.localToWorld(v.set(0.2, 0.2, W2)) },
        { n: 3, name: 'Ring gear', at: (v) => ring.localToWorld(v.set(-(RR + 0.12) * 0.7, -(RR + 0.12) * 0.7, W2)) },
        { n: 4, name: 'Planet carrier', at: (v) => carrier.localToWorld(v.set(RIM * Math.cos(30 * D2R), RIM * Math.sin(30 * D2R), zF)) },
        { n: 5, name: 'Ring brake', at: (v) => v.set(0.4, -(RING_OUT + 0.42), 0.06) },
        { n: 6, name: 'Carrier brake', at: (v) => v.set(0.18, RIM + 0.2, zF + 0.16) },
        { n: 7, name: 'Lock-up clutch', at: (v) => clutch.localToWorld(v.set(0.12, 0.08, 0.05)) },
        { n: 8, name: 'Output shaft', at: (v) => carrier.localToWorld(v.set(0, 0, zF + 0.85)) },
      ],
      readouts: [
        { label: 'Held', value: ({ phi }) => [{ text: 'ring', cls: 'on' }, { text: 'carrier', cls: 'on' }, { text: 'sun + carrier', cls: 'hot' }][phaseOf(phi)] },
        { label: 'Output', value: ({ phi }) => ['carrier, slow', 'ring, backwards', 'all as one'][phaseOf(phi)] },
        { label: 'Ratio', value: ({ phi }) => RATIO[phaseOf(phi)] },
        { label: 'Sun turns', value: ({ phi }) => `${(mod(phi, PH) / 360).toFixed(1)}` },
      ],
    };
  },
};
