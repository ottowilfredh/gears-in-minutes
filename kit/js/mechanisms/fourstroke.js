/* =========================================================================
   FOUR-STROKE ENGINE: one cylinder, seen from the side.
   theta = crank angle (degrees). One cycle = 720 (two crank turns).
   Crank pin at angle theta from the top; slider-crank gives the piston.
   Two camshafts turn at half crank speed and open the intake valve on the
   way down (0..180) and the exhaust valve on the last way up (540..720).
   Valve timing is simplified to exactly one stroke each (real engines open
   a little early and close a little late); the order and the logic are real.
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

const R = 0.5;                 // crank throw (stroke 1.0)
const L = 1.5;                 // con rod
const PIN_TO_CROWN = 0.3;
const DECK = R + L + PIN_TO_CROWN + 0.14;   // head face: crown at TDC sits 0.14 below -> about 8:1
const BORE = 0.56;
const VX = 0.3;                // valves at x = -VX (intake) and +VX (exhaust)
const VLIFT = 0.18;            // drawn about 2x real lift so it can be seen
const CAM_Y = DECK + 1.45, CAM_R0 = 0.17;
const SPARK = 352;             // spark 8 degrees before top

const pinY = (a) => R * Math.cos(a * D2R) + Math.sqrt(L * L - (R * Math.sin(a * D2R)) ** 2);
const crownY = (phi) => pinY(phi) + PIN_TO_CROWN;
const gap = (phi) => DECK - crownY(phi);           // height of gas above the piston
const G_MAX = gap(180), G_MIN = gap(0);
const bump = (p, a, b) => (p > a && p < b ? (1 - Math.cos((2 * Math.PI * (p - a)) / (b - a))) / 2 : 0);
const liftIn = (phi) => VLIFT * bump(mod(phi, 720), 0, 180);
const liftEx = (phi) => VLIFT * bump(mod(phi, 720), 540, 720);
/** Rough gas pressure in bar (shape only): intake ~1, compression adiabatic, burn spike, expansion, exhaust ~1. */
function pressure(phi) {
  const p = mod(phi, 720);
  if (p < 180) return 0.95;
  if (p < 360) return Math.min(40, 0.95 * Math.pow(G_MAX / gap(p), 1.3)) * (1 + 2.2 * smooth(SPARK, 372, p));
  if (p < 540) { const peak = 0.95 * Math.pow(G_MAX / G_MIN, 1.3) * 3.2; return Math.max(1.1, peak * Math.pow(G_MIN / gap(p), 1.3) * smooth(355, 372, p + 0)); }
  return 1.1;
}
const C = { in: HUES.blue, co: HUES.ochre, pw: HUES.red, ex: HUES.grey };

export default {
  id: 'fourstroke',
  meta: {
    pageTitle: 'How a Four-Stroke Engine Works',
    fig: 'Fig. 13',
    caption: 'Single cylinder · four-stroke petrol · side view',
    title: 'How an engine <em>turns fuel into motion</em>',
    lede: 'Suck, squeeze, bang, blow. One piston does four jobs in two turns of the crank, and only one of them pushes.',
    titleBlock: { title: 'Four-stroke engine', dwg: 'ENG-13-720' },
    alt: 'Interactive 3D single cylinder four-stroke engine with valves, piston and crank',
    layout: 'figure',
  },
  cycle: 720,
  start: 552.9,
  phases: [
    { name: 'Intake', nick: 'suck', list: 'Suck', short: 'INTAKE', key: 'Air + fuel', color: C.in,
      text: 'The piston slides down with the intake valve open, and the falling pressure pulls a mist of air and petrol into the cylinder.' },
    { name: 'Compression', nick: 'squeeze', list: 'Squeeze', short: 'COMPRESS', key: 'Squeezed', color: C.co,
      text: 'Both valves shut and the piston comes back up, squeezing the mix into about an eighth of the space. Squeezed gas gets hot, so it will burn fast.' },
    { name: 'Power', nick: 'bang', list: 'Bang', short: 'POWER', key: 'Burning', color: C.pw,
      text: 'Just before the top, the spark plug fires. The burning gas pushes hard on the piston and drives it down, and the rod turns that push into rotation. This is the only stroke that makes work.' },
    { name: 'Exhaust', nick: 'blow', list: 'Blow', short: 'EXHAUST', key: 'Exhaust', color: C.ex,
      text: 'The exhaust valve opens and the rising piston pushes the burnt gas out. Then the intake valve opens and it all starts again.' },
  ],
  bounds: () => [0, 180, 360, 540],
  instances: { count: 1, label: 'Cylinder', short: 'Cyl', offset: [0] },
  driver: {
    inputLabel: 'Engine speed',
    inputHint: 'Every two turns of the crank, one bang.',
    input: 0.0,
    target: (x) => 800 + 5200 * x,
    inputFormat: (x) => `${Math.round(800 + 5200 * x)} rpm`,
    inertia: 1.6,
    degPerSec: (rpm) => (rpm / 60) * 360,
  },
  speeds: [224, 40, 8],
  speed: 224,
  gauge: { max: 7000, red: 6200, minor: 250, major: 1000, tick: (v) => v / 1000, label: 'RPM x1000', unit: 'rpm', value: (s) => s.rate, readout: (v) => Math.round(v) },
  plot: { label: 'Pressure vs volume', x: (phi) => gap(phi) / G_MAX, y: (phi) => pressure(phi), yUnit: 'bar', xTicks: ['top', 'volume', 'bottom'], yMin: 45 },
  chart: { label: 'Cycle chart', note: 'Four strokes, two crank turns, one spark. Drag to scrub.', markers: [{ at: SPARK, kind: 'spark' }] },
  layers: [{ key: 'casing', label: 'Casing', on: true }, { key: 'gas', label: 'Gas flow', on: true }],
  view: { target: [0, 1.75, 0], dir: [1.5, 0.9, 6.4], radius: 2.9, radiusFigure: 2.75, radiusCompact: 2.15, minDist: 5, maxDist: 30,
          box: [[-1.5, -1.0, -0.6], [1.5, 4.6, 0.6]] },
  compactCallouts: [1, 2, 4, 6],

  build(kit, { state }) {
    const { THREE, part, ghost, ghostRings, M, scene, markLine, springGeometry, stream, toon, flash } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const zCyl = (r, len, seg = 40) => new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2);

    /* crank: web disc with counterweight, pin, timing mark */
    const crank = new THREE.Group(); root.add(crank);
    const web = new THREE.Shape();
    web.absarc(0, 0, 0.72, Math.PI * 1.15, Math.PI * 1.85, false);
    web.lineTo(0.2, 0.05); web.absarc(0, R, 0.2, -0.1, Math.PI + 0.1, false); web.lineTo(-0.2, 0.05); web.closePath();
    crank.add(part(new THREE.ExtrudeGeometry(web, { depth: 0.14, bevelEnabled: false, curveSegments: 24 }).translate(0, 0, -0.32), M.steel));
    crank.add(part(zCyl(0.17, 0.6, 32), M.dark));
    const cpin = part(zCyl(0.11, 0.3, 24), M.steel); cpin.position.set(0, R, -0.1); crank.add(cpin);
    const mk = markLine(0.3, 0.3); mk.rotation.z = -Math.PI / 2; mk.position.z = -0.17; crank.add(mk);
    const fly = part(zCyl(0.95, 0.12, 64), M.alloy); fly.position.z = -0.62; root.add(fly);
    const flyMark = markLine(0.3, 0.6); flyMark.rotation.z = -Math.PI / 2; flyMark.position.z = 0.065; fly.add(flyMark);

    /* con rod and piston */
    const rod = new THREE.Group(); root.add(rod); rod.position.z = -0.08;
    rod.add(part(new THREE.BoxGeometry(0.13, L, 0.1).translate(0, L / 2, 0), M.steel));
    rod.add(part(zCyl(0.17, 0.12, 28), M.steel));
    const piston = new THREE.Group(); root.add(piston);
    piston.add(part(new THREE.CylinderGeometry(BORE - 0.03, BORE - 0.03, 0.5, 48).translate(0, 0.05, 0), M.alloy));
    piston.add(part(zCyl(0.08, 0.7, 20), M.dark));
    for (const y of [0.2, 0.25]) { const ring = part(new THREE.TorusGeometry(BORE - 0.025, 0.012, 6, 48).rotateX(Math.PI / 2), M.dark, { outline: false }); ring.position.y = y; piston.add(ring); }

    /* cylinder and crankcase (ghosted), head with ports */
    const casing = new THREE.Group(); root.add(casing);
    const bore = ghost(new THREE.CylinderGeometry(BORE + 0.05, BORE + 0.05, 1.5, 48, 1, true)); bore.position.y = DECK - 0.75; casing.add(bore);
    const head = ghost(new THREE.BoxGeometry(1.7, 0.75, 1.2)); head.position.y = DECK + 0.375; casing.add(head);
    const caseG = ghost(new THREE.CylinderGeometry(1.05, 1.05, 1.0, 48, 1, false).rotateX(Math.PI / 2)); caseG.position.z = -0.1; casing.add(caseG);
    const portCurve = (s) => new THREE.CatmullRomCurve3([new THREE.Vector3(s * 1.55, DECK + 0.62, 0), new THREE.Vector3(s * 0.95, DECK + 0.55, 0), new THREE.Vector3(s * 0.45, DECK + 0.32, 0), new THREE.Vector3(s * VX, DECK + 0.1, 0)]);
    const inCurve = portCurve(-1), exCurve = portCurve(1);
    for (const cv of [inCurve, exCurve]) { root.add(new THREE.Mesh(new THREE.TubeGeometry(cv, 32, 0.15, 20, false), M.glass)); root.add(ghostRings(cv, 0.15, 4)); }

    /* valves, springs, cams */
    const mkValve = (x) => {
      const g = new THREE.Group(); g.position.x = x; root.add(g);
      g.add(part(new THREE.CylinderGeometry(0.035, 0.035, 1.2, 16).translate(0, 0.6, 0), M.valve));
      g.add(part(new THREE.CylinderGeometry(0.06, 0.17, 0.08, 32).translate(0, 0.04, 0), M.valve));
      const ret = part(new THREE.CylinderGeometry(0.1, 0.08, 0.04, 24), M.steel); ret.position.y = 1.05; g.add(ret);
      const tap = part(new THREE.CylinderGeometry(0.12, 0.12, 0.14, 28).translate(0, 0.07, 0), M.alloy); tap.position.y = 1.2; g.add(tap);
      g.position.y = DECK;
      const sp = part(springGeometry(0.1, 6, 0.014), M.copper, { outline: false }); sp.position.set(x, DECK + 0.75, 0); root.add(sp);
      return { g, sp };
    };
    const vIn = mkValve(-VX), vEx = mkValve(VX);
    const camLift = { in: (c) => VLIFT * bump(c, 0, 90), ex: (c) => VLIFT * bump(c, 270, 360) };
    const mkCam = (x, f) => {
      const s = new THREE.Shape();
      for (let k = 0; k <= 240; k++) { const p = (k / 240) * 360, r = CAM_R0 + f(p), a = (p - 90) * D2R; k ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
      const g = new THREE.Group(); g.position.set(x, CAM_Y, 0); root.add(g);
      g.add(part(new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false, curveSegments: 24 }).translate(0, 0, -0.1), M.steel));
      g.add(part(zCyl(0.06, 0.5, 20), M.dark));
      const m = markLine(0.08, 0.06); m.rotation.z = Math.PI; m.position.z = 0.105; g.add(m);
      return g;
    };
    const camIn = mkCam(-VX, camLift.in), camEx = mkCam(VX, camLift.ex);
    const camTop = CAM_Y - CAM_R0;     // tappet top when shut
    // shift valves so the tappet top meets the base circle when shut
    const valveBaseY = camTop - 1.34;
    vIn.g.position.y = vEx.g.position.y = valveBaseY;

    /* spark plug */
    const plug = new THREE.Group(); plug.position.set(0, DECK, 0); root.add(plug);
    plug.add(part(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 16).translate(0, 0.3, 0), M.ceramic));
    plug.add(part(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 6).translate(0, 0.62, 0), M.dark));
    const spark = flash(); spark.position.set(0, DECK - 0.04, 0.05); root.add(spark);

    /* gas: column above the piston, coloured by stroke; streams in the ports */
    const gas = new THREE.Group(); root.add(gas);
    const gasMat = toon(C.in, { transparent: true, opacity: 0.25, depthWrite: false });
    const col = new THREE.Mesh(new THREE.CylinderGeometry(BORE - 0.04, BORE - 0.04, 1, 40).translate(0, 0.5, 0), gasMat); gas.add(col);
    const sIn = stream(inCurve.getPoints(6).concat([new THREE.Vector3(-0.2, DECK - 0.25, 0.05), new THREE.Vector3(0.1, DECK - 0.55, 0.05)]), C.in, { count: 40, size: 6, parent: gas });
    const sEx = stream([new THREE.Vector3(-0.1, DECK - 0.35, 0.05), new THREE.Vector3(0.2, DECK - 0.1, 0.05)].concat(exCurve.getPoints(6).reverse()), C.ex, { count: 40, size: 6, parent: gas });
    const cIn = new THREE.Color(C.in), cCo = new THREE.Color(C.co), cPw = new THREE.Color(C.pw), cEx = new THREE.Color(C.ex), tmp = new THREE.Color();

    let last = state.theta;
    function pose(theta) {
      const phi = mod(theta, 720), a = theta * D2R;
      crank.rotation.z = -a; fly.rotation.z = -a;
      const px = R * Math.sin(a), py = R * Math.cos(a), yp = pinY(theta);
      rod.position.set(px, py, -0.08); rod.rotation.z = Math.atan2(px, yp - py);   // rod points from crank pin up to wrist pin
      piston.position.y = yp;
      const c = mod(theta / 2, 360);
      camIn.rotation.z = camEx.rotation.z = -c * D2R;
      const li = liftIn(phi), le = liftEx(phi);
      vIn.g.position.y = valveBaseY - li; vEx.g.position.y = valveBaseY - le;
      for (const [v, l] of [[vIn, li], [vEx, le]]) { v.sp.position.y = DECK + 0.75; v.sp.scale.y = (valveBaseY + 1.03 - l) - (DECK + 0.75); }   // spring sits on the head, squeezed by the retainer
      // gas column
      const cy = crownY(phi); col.position.y = cy; col.scale.y = Math.max(0.01, DECK - cy);
      if (phi < 180) tmp.copy(cIn);
      else if (phi < 360) tmp.copy(cIn).lerp(cCo, smooth(180, 300, phi));
      else if (phi < 540) tmp.copy(cPw).lerp(cEx, smooth(420, 540, phi));
      else tmp.copy(cEx);
      gasMat.color.copy(tmp);
      gasMat.opacity = phi < 180 ? 0.12 + 0.16 * phi / 180 : phi < 360 ? 0.28 + 0.2 * smooth(180, 360, phi) : phi < 540 ? 0.5 - 0.25 * smooth(380, 540, phi) : 0.25 - 0.15 * smooth(540, 720, phi);
      const sk = phi > SPARK && phi < SPARK + 22 ? Math.sin(((phi - SPARK) / 22) * Math.PI) : 0;
      spark.scale.setScalar(Math.max(0.001, sk * 0.9)); spark.material.opacity = clamp01(sk * 1.5);
      const d = theta - last; last = theta;
      if (Math.abs(d) < 360) { sIn.advance(Math.max(0, d) / 180 * 1.6 * (li / VLIFT)); sEx.advance(Math.max(0, d) / 180 * 1.6 * (le / VLIFT)); }
      sIn.mat.opacity = clamp01((li / VLIFT) * 3) * 0.95; sEx.mat.opacity = clamp01((le / VLIFT) * 3) * 0.95;
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'casing') casing.visible = on; if (key === 'gas') gas.visible = on; },
      callouts: [
        { n: 1, name: 'Piston', at: (v) => piston.localToWorld(v.set(BORE - 0.05, 0.05, 0.1)) },
        { n: 2, name: 'Connecting rod', at: (v) => rod.localToWorld(v.set(0, L * 0.45, 0.05)) },
        { n: 3, name: 'Crankshaft', at: (v) => v.set(-0.55, -0.4, 0.0) },
        { n: 4, name: 'Intake valve', at: (v) => vIn.g.localToWorld(v.set(-0.12, 0.05, 0.05)) },
        { n: 5, name: 'Exhaust valve', at: (v) => vEx.g.localToWorld(v.set(0.12, 0.05, 0.05)) },
        { n: 6, name: 'Spark plug', at: (v) => v.set(0, DECK + 0.62, 0.1) },
        { n: 7, name: 'Camshaft', at: (v) => v.set(-VX - 0.2, CAM_Y + 0.05, 0.1) },
        { n: 8, name: 'Cylinder', at: (v) => v.set(-BORE - 0.05, DECK - 1.2, 0.2) },
        { n: 9, name: 'Exhaust port', at: (v) => v.set(1.2, DECK + 0.6, 0.1) },
      ],
      readouts: [
        { label: 'Crank angle', value: ({ phi }) => `${Math.round(phi)}°` },
        { label: 'Piston', value: ({ phi }) => (mod(phi, 360) < 180 ? 'going down' : 'going up') },
        { label: 'Valves', value: ({ phi }) => (liftIn(phi) > 0.005 ? { text: 'intake open', cls: 'on' } : liftEx(phi) > 0.005 ? { text: 'exhaust open', cls: 'on' } : 'both shut') },
        { label: 'Pressure', value: ({ phi }) => { const p = pressure(phi); return p > 8 ? { text: `${p.toFixed(0)} bar`, cls: 'hot' } : `${p.toFixed(1)} bar`; } },
      ],
    };
  },
};
