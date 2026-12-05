/* =========================================================================
   MANUAL GEARBOX (3 speeds): input shaft, layshaft, output shaft, two free
   gears on the output shaft and two sliding dog collars.
   theta = input (engine) shaft angle in degrees. Shafts run vertically here.
   Input gear 12 teeth drives layshaft gear 24 (layshaft at half speed,
   turning the other way). On the layshaft: 18 drives the free 2nd gear 18,
   and 12 drives the free 1st gear 24. All pairs share one centre distance
   (36 teeth). Every gear is always in mesh and always turning; a free gear
   only drives the output when a dog collar (splined to the output shaft)
   slides over and locks it.
     1st  lower collar locks the 24 gear:    output = theta x 1/2 x 1/2 = 1/4
     2nd  upper collar locks the 18 gear:    output = theta x 1/2 x 1   = 1/2
     Top  upper collar locks the input gear: output = theta (direct, 1:1)
   720 input degrees per gear. Output angle is written piecewise from theta;
   the collars slide during the first 70 degrees of each gear.
   ========================================================================= */
import { HUES, D2R, mod, smooth } from '../kit.js';

const MODL = 0.05, CD = 0.9, W = 0.16;
const PH = 720, CYC = 3 * PH, RATIO = [0.25, 0.5, 1];
const phaseOf = (phi) => (phi < PH ? 0 : phi < 2 * PH ? 1 : 2);
const C = { first: HUES.blue, second: HUES.ochre, top: HUES.red };
const outAt = (theta) => {                       // per cycle the output gains 180 + 360 + 720 = 1260
  const n = Math.floor(theta / CYC), phi = theta - n * CYC;
  const o = phi < PH ? phi / 4 : phi < 2 * PH ? PH / 4 + (phi - PH) / 2 : PH / 4 + PH / 2 + (phi - 2 * PH);
  return n * 1260 + o;
};
// gear positions along the shafts (y): input gear at the top, then 2nd, then 1st
const Y_IN = 0.95, Y_2 = 0.15, Y_1 = -0.85, Y_C1 = 0.55, Y_C2 = -0.45;
const LX = CD;                                   // layshaft x

export default {
  id: 'gearbox',
  meta: {
    pageTitle: 'How a Manual Gearbox Works',
    fig: 'Fig. 24',
    caption: 'Three-speed manual gearbox · layshaft · sliding dog collars',
    title: 'How a gearbox <em>picks a gear</em>',
    lede: 'Every gear is always meshed and always spinning. Changing gear just slides a collar that decides which one is locked to the output shaft.',
    titleBlock: { title: 'Manual gearbox', dwg: 'GTR-24-2160' },
    alt: 'Interactive 3D three-speed manual gearbox with layshaft and dog collars',
    layout: 'figure',
  },
  cycle: CYC,
  start: 1558.2,
  phases: [
    { name: 'First gear', nick: 'pull', list: '1st', short: 'FIRST', key: '1st locked', color: C.first,
      text: 'The lower collar slides onto the big first gear and locks it to the output shaft. The small layshaft gear drives the big one, so the output turns four times slower than the engine, with four times the push. For pulling away.' },
    { name: 'Second gear', nick: 'climb', list: '2nd', short: 'SECOND', key: '2nd locked', color: C.second,
      text: 'The lower collar lets go and the upper one slides down onto second gear. That pair are the same size, so only the first step down is left: the output turns at half the engine speed.' },
    { name: 'Top gear', nick: 'cruise', list: 'Top', short: 'TOP', key: 'Direct drive', color: C.top,
      text: 'The upper collar slides up and locks the output shaft straight to the input shaft. The layshaft still spins along, but carries no load. One to one, for cruising.' },
  ],
  bounds: () => [0, PH, 2 * PH],
  instances: { count: 1, label: 'Gearbox', short: 'Box', offset: [0] },
  driver: {
    inputLabel: 'Engine speed',
    inputHint: 'The gear you pick sets how fast the wheels turn for the same engine speed.',
    input: 0.0,
    target: (x) => 800 + 2400 * x,
    inputFormat: (x) => `${Math.round(800 + 2400 * x)} rpm engine`,
    inertia: 1.5,
    degPerSec: (rpm) => (rpm / 60) * 360,
  },
  speeds: [67, 12, 3],
  speed: 67,
  gauge: { max: 3400, red: 3200, minor: 100, major: 500, tick: (v) => v / 100, label: 'RPM x100', unit: 'rpm', value: (s) => s.rate, readout: (v) => Math.round(v) },
  plot: { label: 'Output speed vs input angle', x: (phi) => phi / CYC, y: (phi) => 100 * RATIO[phaseOf(phi)], yUnit: '% of engine', xTicks: ['0', 'input angle', '6 turns'], yMin: 100 },
  chart: { label: 'Cycle chart', note: 'Nothing slides into mesh. The gears never stop turning; only the collars move.', markers: [] },
  layers: [{ key: 'case', label: 'Casing', on: true }, { key: 'forks', label: 'Forks', on: true }],
  view: { target: [0.45, 0.0, 0], dir: [2.2, 2.0, 6.0], radius: 2.0, radiusFigure: 2.0, radiusCompact: 1.75, minDist: 4, maxDist: 30,
          box: [[-0.75, -1.9, -0.7], [1.65, 1.9, 0.7]] },
  compactCallouts: [1, 2, 3, 4, 5, 6, 7],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon } = kit;
    const root = new THREE.Group(); scene.add(root);
    const yCyl = (r, len, seg = 24) => new THREE.CylinderGeometry(r, r, len, seg);
    const tooth = (a, z) => { const u = Math.abs(mod((a / (2 * Math.PI)) * z + 0.5, 1) - 0.5); return 1 - smooth(0.13, 0.3, u); };
    const red = toon(0xe5482f);
    // spur gear with its axis along Y, tooth centred on local angle 0 (+X)
    const gear = (z, hole = 0.07) => {
      const R = (z * MODL) / 2, s = new THREE.Shape(), K = z * 20;
      for (let k = 0; k <= K; k++) { const a = (k / K) * Math.PI * 2, r = R - 1.2 * MODL + 2.2 * MODL * tooth(a, z); k ? s.lineTo(r * Math.cos(a), r * Math.sin(a)) : s.moveTo(r * Math.cos(a), r * Math.sin(a)); }
      s.holes.push(new THREE.Path().absarc(0, 0, hole, 0, Math.PI * 2, true));
      return new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: false }).translate(0, 0, -W / 2).rotateX(-Math.PI / 2);
    };
    const dogs = (r, n, y, sy) => {                // dog teeth on a face, pointing along sy
      const g = new THREE.Group();
      for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, d = part(new THREE.BoxGeometry(0.06, 0.06, 0.06), M.dark); d.position.set(r * Math.cos(a), y + sy * 0.03, r * Math.sin(a)); g.add(d); }
      return g;
    };
    const markOn = (grp, r, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.025), red); m.position.set(r, y, 0); grp.add(m); };

    /* input shaft + input gear (12) with dog teeth below it */
    const input = new THREE.Group(); root.add(input);
    input.add(part(yCyl(0.06, 1.0).translate(0, Y_IN + 0.5, 0), M.dark));
    input.add(part(gear(12), M.alloy).translateY(Y_IN));
    input.add(dogs(0.14, 4, Y_IN - W / 2, -1));
    markOn(input, 0.2, Y_IN + W / 2 + 0.01);
    const yokeIn = part(yCyl(0.12, 0.06, 24).translate(0, Y_IN + 0.95, 0), M.steel); input.add(yokeIn);

    /* layshaft with 24, 18, 12 */
    const lay = new THREE.Group(); lay.position.x = LX; root.add(lay);
    lay.add(part(yCyl(0.06, 2.2).translate(0, 0.05, 0), M.dark));
    const lgA = part(gear(24), M.steel); lgA.position.y = Y_IN; lay.add(lgA);
    const lgB = part(gear(18), M.steel); lgB.position.y = Y_2; lay.add(lgB);
    const lgC = part(gear(12), M.steel); lgC.position.y = Y_1; lay.add(lgC);
    markOn(lay, 0.36, Y_IN + W / 2 + 0.01);

    /* output shaft (splined), free gears with dog teeth, collars */
    const out = new THREE.Group(); root.add(out);
    out.add(part(yCyl(0.06, 2.75).translate(0, -0.5, 0), M.dark));
    out.add(part(yCyl(0.12, 0.06, 24).translate(0, -1.85, 0), M.steel));
    markOn(out, 0.13, -1.85 + 0.035);
    const g2 = new THREE.Group(); g2.position.y = Y_2; root.add(g2);
    const g2Mat = toon(0xeef1f5); g2.add(part(gear(18, 0.075), g2Mat)); g2.add(dogs(0.18, 4, W / 2, 1)); markOn(g2, 0.3, W / 2 + 0.01);
    const g1 = new THREE.Group(); g1.position.y = Y_1; root.add(g1);
    const g1Mat = toon(0xeef1f5); g1.add(part(gear(24, 0.075), g1Mat)); g1.add(dogs(0.18, 4, W / 2, 1)); markOn(g1, 0.42, W / 2 + 0.01);
    const collar = (mat) => {
      const c = new THREE.Group(); out.add(c);
      const ring = new THREE.Shape(); ring.absarc(0, 0, 0.24, 0, Math.PI * 2, false); ring.holes.push(new THREE.Path().absarc(0, 0, 0.065, 0, Math.PI * 2, true));
      c.add(part(new THREE.ExtrudeGeometry(ring, { depth: 0.14, bevelEnabled: false, curveSegments: 32 }).translate(0, 0, -0.07).rotateX(-Math.PI / 2), mat));
      const groove = part(new THREE.TorusGeometry(0.24, 0.025, 8, 40).rotateX(Math.PI / 2), M.dark); c.add(groove);
      c.add(dogs(0.18, 4, 0.07, 1)); c.add(dogs(0.18, 4, -0.07, -1));
      return c;
    };
    const cAm = toon(0xc3ccd8), cBm = toon(0xc3ccd8);
    const cA = collar(cAm), cB = collar(cBm);               // upper (top/2nd) and lower (1st)

    /* shift forks (do not turn) */
    const forks = new THREE.Group(); root.add(forks);
    const fork = () => {
      const f = new THREE.Group(); forks.add(f);
      const m = toon(0xa4afbe);
      f.add(part(new THREE.TorusGeometry(0.27, 0.025, 8, 24, Math.PI).rotateX(Math.PI / 2).rotateY(Math.PI / 2), m));
      f.add(part(new THREE.BoxGeometry(0.42, 0.05, 0.05).translate(-0.48, 0, 0), m));
      return { f, m };
    };
    const fA = fork(), fB = fork();
    const rail = part(yCyl(0.03, 2.4).translate(-0.69, -0.05, 0), M.steel); forks.add(rail);
    const casing = ghost(new THREE.BoxGeometry(2.1, 3.0, 1.45)); casing.position.set(0.45, 0.05, 0); root.add(casing);

    const baseC = new THREE.Color(0xc3ccd8), baseF = new THREE.Color(0xa4afbe), baseG = new THREE.Color(0xeef1f5);
    const cols = [new THREE.Color(C.first), new THREE.Color(C.second), new THREE.Color(C.top)];
    function pose(theta) {
      const phi = mod(theta, CYC), ph = phaseOf(phi), lp = phi - ph * PH;
      input.rotation.y = theta * D2R;
      lay.rotation.y = (-theta / 2 + 180 / 24) * D2R;          // half a tooth so it meshes with the input gear
      g2.rotation.y = (theta / 2) * D2R;
      g1.rotation.y = (theta / 4 + 180 / 24) * D2R;
      out.rotation.y = outAt(theta) * D2R;
      // collar targets: A: -1 down to 2nd, 0 neutral, +1 up to input; B: -1 down to 1st, 0 neutral
      const tgt = [[0, -1], [-1, 0], [1, 0]][ph], prev = [[1, 0], [0, -1], [-1, 0]][ph];
      const k = smooth(0, 70, lp);
      const a = prev[0] + (tgt[0] - prev[0]) * k, b = prev[1] + (tgt[1] - prev[1]) * k;
      const yA = Y_C1 + (a > 0 ? a * (Y_IN - W / 2 - 0.13 - Y_C1) : a * (Y_C1 - (Y_2 + W / 2 + 0.13)));
      const yB = Y_C2 + b * (Y_C2 - (Y_1 + W / 2 + 0.13));
      cA.position.y = yA; cB.position.y = yB;
      fA.f.position.y = yA; fB.f.position.y = yB;
      const onA = ph !== 0 ? k : 0, onB = ph === 0 ? k : 0;
      cAm.color.copy(baseC).lerp(cols[ph], 0.8 * onA); fA.m.color.copy(baseF).lerp(cols[ph], onA);
      cBm.color.copy(baseC).lerp(cols[0], 0.8 * onB); fB.m.color.copy(baseF).lerp(cols[0], onB);
      g1Mat.color.copy(baseG).lerp(cols[0], ph === 0 ? 0.5 * k : 0);
      g2Mat.color.copy(baseG).lerp(cols[1], ph === 1 ? 0.5 * k : 0);
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'case') casing.visible = on; if (key === 'forks') forks.visible = on; },
      callouts: [
        { n: 1, name: 'Input shaft (engine)', at: (v) => v.set(0, Y_IN + 0.75, 0.06) },
        { n: 2, name: 'Layshaft', at: (v) => v.set(LX, -0.35, 0.06) },
        { n: 3, name: 'Output shaft (wheels)', at: (v) => v.set(0, -1.55, 0.06) },
        { n: 4, name: '1st gear (free)', at: (v) => v.set(-0.45, Y_1, 0.35) },
        { n: 5, name: '2nd gear (free)', at: (v) => v.set(-0.35, Y_2, 0.25) },
        { n: 6, name: 'Dog collar', at: (v) => cA.localToWorld(v.set(0.15, 0.07, 0.18)) },
        { n: 7, name: 'Shift fork', at: (v) => fB.f.localToWorld(v.set(-0.6, 0, 0.03)) },
        { n: 8, name: 'Input gear', at: (v) => v.set(0.15, Y_IN + W / 2, 0.22) },
      ],
      readouts: [
        { label: 'Gear', value: ({ phi }) => [{ text: '1st', cls: 'on' }, { text: '2nd', cls: 'on' }, { text: 'top', cls: 'hot' }][phaseOf(phi)] },
        { label: 'Ratio', value: ({ phi }) => ['4 : 1', '2 : 1', '1 : 1'][phaseOf(phi)] },
        { label: 'Output', value: ({ phi, s }) => `${Math.round(s.rate * RATIO[phaseOf(phi)])} rpm` },
        { label: 'Layshaft', value: () => 'always turning' },
      ],
    };
  },
};
