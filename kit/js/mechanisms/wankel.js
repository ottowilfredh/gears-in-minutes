/* =========================================================================
   WANKEL ROTARY ENGINE, seen face on.
   theta = eccentric shaft angle (degrees). One chamber's cycle = 1080
   (the rotor turns once while the shaft turns three times).
   Housing: epitrochoid x = e cos 3a + R cos a, y = e sin 3a + R sin a.
   The rotor centre rides the eccentric at angle theta + 90 and the rotor
   turns at theta / 3 + 30, so every apex stays on the housing (checked
   numerically: no flank point leaves it for any theta).
   Chamber 1 sits between apex 0 and apex 1. Its volume is smallest at the
   top at theta 0 and at the bottom at 540, biggest at 270 and 810, so the
   strokes are 270 shaft degrees each. The intake port (upper left) and the
   exhaust port (upper right) are uncovered by the apexes themselves:
   exhaust opens at 780 and closes at 60, intake opens at 1020 and closes at 300.
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const R = 1.0, E = 0.15, SAG = 0.13, DEPTH = 0.5;
const A_IN = 130, A_EX = 50, A_PLUG = 270, SPARK = 528;
const T3 = (2 * Math.PI) / 3;
const H = (a) => [E * Math.cos(3 * a) + R * Math.cos(a), E * Math.sin(3 * a) + R * Math.sin(a)];
const ecc = (th) => [E * Math.cos((th + 90) * D2R), E * Math.sin((th + 90) * D2R)];
const rotAng = (th) => (th / 3 + 30) * D2R;
/** Flank arc (rotor-local or world) from a to b, bulging away from o by SAG. */
function flank(o, a, b, n = 24) {
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], c = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, rad = (c * c + SAG * SAG) / (2 * SAG);
  let ux = m[0] - o[0], uy = m[1] - o[1]; const l = Math.hypot(ux, uy); ux /= l; uy /= l;
  const cc = [m[0] - ux * (rad - SAG), m[1] - uy * (rad - SAG)];
  const a0 = Math.atan2(a[1] - cc[1], a[0] - cc[0]); let a1 = Math.atan2(b[1] - cc[1], b[0] - cc[0]);
  while (a1 < a0) a1 += 2 * Math.PI; if (a1 - a0 > Math.PI) a1 -= 2 * Math.PI;
  return Array.from({ length: n + 1 }, (_, i) => { const t = a0 + ((a1 - a0) * i) / n; return [cc[0] + rad * Math.cos(t), cc[1] + rad * Math.sin(t)]; });
}
function apexes(th) { const o = ecc(th), r0 = rotAng(th); return { o, r0, ap: [0, 1, 2].map((k) => [o[0] + R * Math.cos(r0 + k * T3), o[1] + R * Math.sin(r0 + k * T3)]) }; }
/** Chamber k outline (world): housing arc from apex k to apex k+1, then the flank back. */
function chamberPts(th, k) {
  const { o, r0, ap } = apexes(th), a0 = r0 + k * T3;
  return Array.from({ length: 41 }, (_, i) => H(a0 + (T3 * i) / 40)).concat(flank(o, ap[k], ap[(k + 1) % 3]).reverse());
}
const area = (p) => Math.abs(p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0)) / 2;
const V_MIN = area(chamberPts(0, 0)), V_MAX = area(chamberPts(270, 0));
// chamber k (between apex k and k+1) reaches the top at theta = -360 k, so its own cycle angle is theta + 360 k
const chPhi = (th, k) => mod(th + 360 * k, 1080);
const phaseIdx = (p) => Math.floor(mod(p, 1080) / 270);
/** Is housing angle a (deg) inside chamber k's span right now? */
const spans = (th, k, aDeg) => mod(aDeg * D2R - (rotAng(th) + k * T3), 2 * Math.PI) < T3;
const PH = [HUES.blue, HUES.ochre, HUES.red, HUES.grey];

export default {
  id: 'wankel',
  meta: {
    pageTitle: 'How a Wankel Rotary Engine Works',
    fig: 'Fig. 15',
    caption: 'Wankel rotary engine · epitrochoid housing · face view',
    title: 'How an engine works <em>with no pistons</em>',
    lede: 'A rounded triangle rolls around inside a peanut-shaped housing. Its three faces each run all four strokes, one after another.',
    titleBlock: { title: 'Wankel rotary engine', dwg: 'WNK-15-1080' },
    alt: 'Interactive 3D Wankel rotary engine with rotor, housing and ports',
    layout: 'figure',
  },
  cycle: 1080,
  start: 845.6,
  phases: [
    { name: 'Intake', nick: 'suck', list: 'Suck', short: 'INTAKE', key: 'Air + fuel', color: PH[0],
      text: 'As the rotor turns, the space between one face and the housing grows. The tip of the rotor has just passed the intake port, so the growing chamber pulls in air and fuel.' },
    { name: 'Compression', nick: 'squeeze', list: 'Squeeze', short: 'COMPRESS', key: 'Squeezed', color: PH[1],
      text: 'The next tip seals off the port. The chamber is carried round to the narrow waist of the housing and squeezed into a small space.' },
    { name: 'Power', nick: 'bang', list: 'Bang', short: 'POWER', key: 'Burning', color: PH[2],
      text: 'At the waist the spark plug fires. The burning gas pushes on the rotor face, and because the rotor sits off centre, that push turns the shaft.' },
    { name: 'Exhaust', nick: 'blow', list: 'Blow', short: 'EXHAUST', key: 'Exhaust', color: PH[3],
      text: 'The leading tip uncovers the exhaust port and the shrinking chamber pushes the burnt gas out. Then that face starts on intake again.' },
  ],
  bounds: () => [0, 270, 540, 810],
  instances: { count: 1, label: 'Chamber', short: 'Ch 1', offset: [0] },
  driver: {
    inputLabel: 'Shaft speed',
    inputHint: 'The shaft turns three times for every turn of the rotor.',
    input: 0.0,
    target: (x) => 800 + 7200 * x,
    inputFormat: (x) => `${Math.round(800 + 7200 * x)} rpm`,
    inertia: 1.6,
    degPerSec: (rpm) => (rpm / 60) * 360,
  },
  speeds: [172, 30, 6],
  speed: 172,
  gauge: { max: 9000, red: 8500, minor: 250, major: 1000, tick: (v) => v / 1000, label: 'RPM x1000', unit: 'rpm', value: (s) => s.rate, readout: (v) => Math.round(v) },
  plot: { label: 'Chamber 1 volume vs shaft angle', x: (phi) => phi / 1080, y: (phi) => area(chamberPts(phi, 0)) / V_MAX * 100, yUnit: '% of max', xTicks: ['0°', 'shaft angle', '1080°'], yMin: 100 },
  chart: { label: 'Cycle chart', note: 'One rotor turn, three shaft turns, and each face fires once.', markers: [{ at: SPARK, kind: 'spark' }] },
  layers: [{ key: 'casing', label: 'Housing', on: true }, { key: 'gas', label: 'Gas', on: true }],
  view: PORTRAIT
    ? { target: [0, 0.05, 0], dir: [0.9, 0.7, 6.4], radius: 1.75, radiusFigure: 1.7, radiusCompact: 1.62, minDist: 4, maxDist: 30, box: [[-1.35, -1.6, -0.4], [1.35, 1.6, 0.4]] }
    : { target: [0, 0, 0], dir: [0.9, 0.7, 6.4], radius: 1.75, radiusFigure: 1.7, radiusCompact: 2.0, minDist: 4, maxDist: 30, box: [[-1.6, -1.35, -0.4], [1.6, 1.35, 0.4]] },
  compactCallouts: [1, 2, 4, 6, 7],

  build(kit, { state }) {
    const { THREE, part, ghost, ghostRings, M, scene, markLine, stream, toon, flash, gearGeometry, inkRing } = kit;
    const root = new THREE.Group();
    scene.add(root);
    if (PORTRAIT) root.rotation.z = Math.PI / 2;           // long axis vertical for 9:16; same engine
    const zCyl = (r, len, seg = 40) => new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2);
    const toShape = (pts) => { const s = new THREE.Shape(); pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]))); s.closePath(); return s; };

    /* housing: ghosted wall around the epitrochoid, plus a dark rim line */
    const casing = new THREE.Group(); root.add(casing);
    const inner = Array.from({ length: 240 }, (_, i) => H((i / 240) * 2 * Math.PI));
    const outer = inner.map(([x, y]) => [x * 1.17, y * 1.22]);
    const wall = toShape(outer); wall.holes.push(new THREE.Path(inner.map(([x, y]) => new THREE.Vector2(x, y)).reverse()));
    casing.add(ghost(new THREE.ExtrudeGeometry(wall, { depth: DEPTH + 0.1, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -(DEPTH + 0.1) / 2)));
    const rim = new THREE.Line(new THREE.BufferGeometry().setFromPoints(inner.concat([inner[0]]).map(([x, y]) => new THREE.Vector3(x, y, DEPTH / 2 + 0.05))), kit.lineMat);
    root.add(rim);
    const back = ghost(new THREE.ExtrudeGeometry(toShape(outer), { depth: 0.04, bevelEnabled: false }).translate(0, 0, -DEPTH / 2 - 0.12)); casing.add(back);

    /* ports and spark plug */
    const portAt = (aDeg, len) => { const p = H(aDeg * D2R), n = [Math.cos(aDeg * D2R), Math.sin(aDeg * D2R)];
      return new THREE.CatmullRomCurve3([new THREE.Vector3(p[0] * 0.99, p[1] * 0.99, 0), new THREE.Vector3(p[0] + n[0] * len * 0.5, p[1] + n[1] * len * 0.5, 0), new THREE.Vector3(p[0] + n[0] * len, p[1] + n[1] * len + 0.1, 0)]); };
    const inCurve = portAt(A_IN, 0.55), exCurve = portAt(A_EX, 0.55);
    for (const cv of [inCurve, exCurve]) { root.add(new THREE.Mesh(new THREE.TubeGeometry(cv, 24, 0.12, 18, false), M.glass)); root.add(ghostRings(cv, 0.12, 3)); }
    const plug = new THREE.Group(); const pp = H(A_PLUG * D2R); plug.position.set(pp[0], pp[1], 0); root.add(plug);
    plug.add(part(new THREE.CylinderGeometry(0.05, 0.05, 0.36, 16).translate(0, -0.2, 0), M.ceramic));
    plug.add(part(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 6).translate(0, -0.42, 0), M.dark));
    const spark = flash(); spark.position.set(pp[0], pp[1] + 0.05, 0.3); root.add(spark);

    /* rotor: three flanks, internal gear ring, timing mark */
    const rotor = new THREE.Group(); root.add(rotor);
    const local = [0, 1, 2].map((k) => [R * Math.cos(k * T3), R * Math.sin(k * T3)]);
    const outline = [0, 1, 2].flatMap((k) => flank([0, 0], local[k], local[(k + 1) % 3]).slice(0, -1));
    const rs = toShape(outline); rs.holes.push(new THREE.Path().absarc(0, 0, 0.5, 0, Math.PI * 2, true));
    rotor.add(part(new THREE.ExtrudeGeometry(rs, { depth: DEPTH, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -DEPTH / 2), M.alloy));
    const ringGear = part(new THREE.TorusGeometry(0.47, 0.03, 6, 72), M.dark, { outline: false }); ringGear.position.z = DEPTH / 2 + 0.01; rotor.add(ringGear);
    for (let k = 0; k < 36; k++) { const t = part(new THREE.BoxGeometry(0.05, 0.05, 0.06), M.dark, { outline: false }); t.position.set(0.45 * Math.cos(k * Math.PI / 18), 0.45 * Math.sin(k * Math.PI / 18), DEPTH / 2); rotor.add(t); }
    const seals = local.map(([x, y]) => { const s = part(new THREE.BoxGeometry(0.06, 0.06, DEPTH + 0.02), M.dark); s.position.set(x * 0.985, y * 0.985, 0); rotor.add(s); return s; });
    const rMark = markLine(0.25, 0.55); rMark.position.z = DEPTH / 2 + 0.02; rotor.add(rMark);

    /* fixed gear and eccentric shaft */
    const fixed = part(gearGeometry(0.3, 24, 0.12), M.steel); fixed.position.z = DEPTH / 2 + 0.02; root.add(fixed);
    const shaft = new THREE.Group(); root.add(shaft);
    shaft.add(part(zCyl(0.13, DEPTH + 0.9, 28), M.dark));
    const lobe = part(zCyl(0.36, DEPTH * 0.9, 40).translate(0, E, 0), M.steel); shaft.add(lobe);
    const sMark = markLine(0.22, 0.12); sMark.rotation.z = Math.PI / 2; sMark.position.z = DEPTH / 2 + 0.47; shaft.add(sMark);
    const pulley = part(zCyl(0.3, 0.1, 40), M.alloy); pulley.position.z = DEPTH / 2 + 0.4; shaft.add(pulley);

    /* gas in the three chambers + port streams */
    const gas = new THREE.Group(); root.add(gas);
    const chMats = PH.slice(0, 3).map(() => toon(HUES.blue, { transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }));
    const chMesh = chMats.map((m) => { const me = new THREE.Mesh(new THREE.BufferGeometry(), m); me.position.z = 0.0; me.renderOrder = 2; gas.add(me); return me; });
    const sIn = stream(inCurve.getPoints(6).reverse().concat([new THREE.Vector3(...H((A_IN + 25) * D2R).map((v) => v * 0.8), 0.3)]), PH[0], { count: 30, size: 6, parent: gas });
    const sEx = stream([new THREE.Vector3(...H((A_EX - 25) * D2R).map((v) => v * 0.8), 0.3)].concat(exCurve.getPoints(6)), PH[3], { count: 30, size: 6, parent: gas });
    const cols = PH.map((h) => new THREE.Color(h));

    let last = state.theta;
    function pose(theta) {
      const { o, r0 } = apexes(theta);
      rotor.position.set(o[0], o[1], 0); rotor.rotation.z = r0;
      shaft.rotation.z = (theta) * D2R;
      for (let k = 0; k < 3; k++) {
        const p = chPhi(theta, k), ph = phaseIdx(p), pts = chamberPts(theta, k);
        chMesh[k].geometry.dispose(); chMesh[k].geometry = new THREE.ShapeGeometry(toShape(pts));
        chMats[k].color.copy(cols[ph]);
        const q = mod(p, 270) / 270;
        chMats[k].opacity = [0.14 + 0.14 * q, 0.28 + 0.2 * q, 0.5 - 0.22 * q, 0.28 - 0.14 * q][ph];
      }
      const p0 = mod(theta, 1080);
      const sk = mod(p0 - SPARK, 1080) < 30 ? Math.sin((mod(p0 - SPARK, 1080) / 30) * Math.PI) : 0;
      let skAny = sk; for (const k of [1, 2]) { const pk = chPhi(theta, k), s2 = mod(pk - SPARK, 1080) < 30 ? Math.sin((mod(pk - SPARK, 1080) / 30) * Math.PI) : 0; skAny = Math.max(skAny, s2); }
      spark.scale.setScalar(Math.max(0.001, skAny * 0.7)); spark.material.opacity = clamp01(skAny * 1.5);
      // a port flows when the chamber that spans it is in the matching stroke
      let fin = 0, fex = 0;
      for (let k = 0; k < 3; k++) { const ph = phaseIdx(chPhi(theta, k)); if (spans(theta, k, A_IN) && ph === 0) fin = 1; if (spans(theta, k, A_EX) && ph === 3) fex = 1; }
      const d = theta - last; last = theta;
      if (Math.abs(d) < 540) { sIn.advance(Math.max(0, d) / 270 * 1.4 * fin); sEx.advance(Math.max(0, d) / 270 * 1.4 * fex); }
      sIn.mat.opacity = fin * 0.95; sEx.mat.opacity = fex * 0.95;
    }
    const ch1Centre = (v) => { const pts = chamberPts(state.theta, 0); const c = pts.reduce((s, p) => [s[0] + p[0], s[1] + p[1]], [0, 0]); return root.localToWorld(v.set(c[0] / pts.length, c[1] / pts.length, 0.25)); };
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'casing') { casing.visible = on; rim.visible = on; } if (key === 'gas') gas.visible = on; },
      callouts: [
        { n: 1, name: 'Rotor', at: (v) => rotor.localToWorld(v.set(-0.3, -0.35, DEPTH / 2)) },
        { n: 2, name: 'Housing', at: (v) => root.localToWorld(v.set(-1.12, 0.35, 0.25)) },
        { n: 3, name: 'Eccentric shaft', at: (v) => shaft.localToWorld(v.set(0.12, 0, DEPTH / 2 + 0.45)) },
        { n: 4, name: 'Intake port', at: (v) => v.copy(root.localToWorld(inCurve.getPoint(0.7).setZ(0.1))) },
        { n: 5, name: 'Exhaust port', at: (v) => v.copy(root.localToWorld(exCurve.getPoint(0.7).setZ(0.1))) },
        { n: 6, name: 'Spark plug', at: (v) => root.localToWorld(v.set(pp[0], pp[1] - 0.42, 0.08)) },
        { n: 7, name: 'Chamber 1', at: ch1Centre },
        { n: 8, name: 'Apex seal', at: (v) => seals[1].localToWorld(v.set(0, 0, DEPTH / 2)) },
        { n: 9, name: 'Fixed gear', at: (v) => root.localToWorld(v.set(-0.2, -0.22, DEPTH / 2 + 0.05)) },
      ],
      readouts: [
        { label: 'Shaft angle', value: ({ phi }) => `${Math.round(mod(phi, 360))}° (turn ${Math.floor(phi / 360) + 1} of 3)` },
        { label: 'Rotor angle', value: ({ phi }) => `${Math.round(phi / 3)}°` },
        { label: 'Chamber 1', value: ({ phi }) => { const v = area(chamberPts(phi, 0)) / V_MAX; return phaseIdx(phi) === 2 ? { text: `${Math.round(100 * v)}% · burning`, cls: 'hot' } : `${Math.round(100 * v)}% of max`; } },
        { label: 'Ports', value: () => { const t = state.theta; const i = [0, 1, 2].some((k) => spans(t, k, A_IN) && phaseIdx(chPhi(t, k)) === 0), x = [0, 1, 2].some((k) => spans(t, k, A_EX) && phaseIdx(chPhi(t, k)) === 3); return i && x ? { text: 'both flowing', cls: 'on' } : i ? { text: 'intake flowing', cls: 'on' } : x ? { text: 'exhaust flowing', cls: 'on' } : 'sealed'; } },
      ],
    };
  },
};
