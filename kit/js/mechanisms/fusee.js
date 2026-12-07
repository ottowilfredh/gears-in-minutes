/* =========================================================================
   FUSEE: how old clocks and marine chronometers got an even push from a
   mainspring that gets weaker as it runs down. The spring sits in a barrel.
   A chain runs from the barrel to a cone (the fusee) with a spiral groove.
   Fully wound, the strong spring pulls on the smallest radius of the cone;
   run down, the weak spring pulls on the largest. Pull x radius stays the
   same, so the clock gets a constant turning force.
   Here: spring torque falls linearly with barrel unwinding to half; the cone
   radius is r = RMIN * T0 / T, so the output torque T/RB * r is constant.
   Fusee angle f (deg turned since fully wound) drives everything:
     barrel angle b(f) from db/df = r(f)/RB, chain height y(f) along the groove.
   theta drives one cycle: run (0-240, f from 0 to F) and wind (240-360, back).
   Axes vertical (Y). Barrel at -X, fusee at +X, chain on the front (+Z).
   ========================================================================= */
import { HUES, D2R, mod, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const TURNS = 6, F = TURNS * 360;                // fusee turns from wound to run down
const PITCH = 0.25, YTOP = 0.85;                 // groove pitch, top of the groove (small end)
const RMIN = 0.2, RB = 0.5;                      // smallest cone radius, barrel radius (to the chain)
const XB = -0.78, XF = 0.62, D = XF - XB;
const NS = 720;
// k from bisection: spring torque T = 1 - k b reaches 0.5 at f = F
function run(k) {
  const tab = [{ f: 0, b: 0, r: RMIN, T: 1 }]; let b = 0;
  for (let i = 1; i <= NS; i++) { const f = (F * i) / NS, T = Math.max(0.05, 1 - k * b), r = RMIN / T; b += ((F / NS) * r) / RB; const T2 = Math.max(0.05, 1 - k * b); tab.push({ f, b, r: RMIN / T2, T: T2 }); }
  return tab;
}
let lo = 1e-6, hi = 0.01;
for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2, t = run(m); (t[NS].T < 0.5 ? (hi = m) : (lo = m)); }
const TAB = run((lo + hi) / 2);
const at = (f) => { const x = Math.min(NS, Math.max(0, (f / F) * NS)), i = Math.min(NS - 1, Math.floor(x)), u = x - i, a = TAB[i], c = TAB[i + 1];
  return { b: a.b + (c.b - a.b) * u, r: a.r + (c.r - a.r) * u, T: a.T + (c.T - a.T) * u }; };
const yOf = (f) => YTOP - (PITCH * f) / 360;
const BMAX = TAB[NS].b, RMAX = TAB[NS].r;
/** fusee angle for a cycle angle */
function fOf(phi) {
  if (phi < 240) return (F * phi) / 240;
  return F * (1 - smooth(244, 356, phi));
}
/** tangent direction (angle in the XZ plane, our convention) for cone radius r: front-side open-belt tangent */
const tanA = (r) => { const nx = (RB - r) / D, nz = Math.sqrt(1 - nx * nx); return Math.atan2(-nz, nx); };

export default {
  id: 'fusee',
  meta: {
    pageTitle: 'How a Fusee Evens Out a Mainspring',
    fig: 'Fig. 28',
    caption: 'Fusee and chain · mainspring barrel · spiral cone · great wheel',
    title: 'How a weak spring <em>pulls just as hard</em>',
    lede: 'A mainspring pulls hard when wound and gently when nearly run down. A chain and a cone even that out, so the clock keeps steady time.',
    titleBlock: { title: 'Fusee', dwg: 'CLK-28-360' },
    alt: 'Interactive 3D fusee with chain, mainspring barrel and spiral cone',
    layout: 'figure',
  },
  cycle: 360,
  start: 237.6,
  phases: [
    { name: 'Strong spring', nick: 'strong', list: 'Wound', short: 'WOUND', key: 'Big pull, small lever', color: HUES.red,
      text: 'Fully wound, the spring in the barrel pulls the chain hard. But the chain leaves the cone at its narrowest, so that big pull works on a short lever. The clock gets a moderate, steady push.' },
    { name: 'Weak spring', nick: 'weak', list: 'Run down', short: 'RUN DOWN', key: 'Small pull, big lever', color: HUES.blue,
      text: 'As the spring unwinds it pulls more gently, but the chain has walked down the spiral to the wide end of the cone. Half the pull on twice the lever: exactly the same push as before.' },
    { name: 'Winding', nick: 'wind', list: 'Wind', short: 'WINDING', key: 'Chain back onto the cone', color: HUES.grey,
      text: 'The key turns the fusee backwards. It pulls the chain off the barrel and back up the cone, winding the spring tight again, until a stop catches it at the top.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Clock', short: 'Clock', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'A real fusee clock takes about eight days to run down.',
    input: 0.12,
    target: (x) => 6 + 54 * x,
    inputFormat: (x) => `${(6 + 54 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [6, 2, 1],
  speed: 6,
  gauge: { max: 60, red: 61, minor: 2, major: 10, label: 'Per min', unit: '/min', value: (s) => s.rate, readout: (v) => v.toFixed(0) },
  plot: { label: 'Spring pull vs cycle', x: (phi) => phi / 360, y: (phi) => 100 * at(fOf(phi)).T, yUnit: '% of full', xTicks: ['wound', 'cycle', 'wound'], yMin: 100 },
  chart: { label: 'Cycle chart', note: 'The spring pull halves, the cone radius doubles. Their product, the push on the clock, never changes.', markers: [{ at: 240, kind: 'tick' }] },
  layers: [{ key: 'barrel', label: 'Barrel', on: true }, { key: 'wheel', label: 'Great wheel', on: true }],
  view: PORTRAIT
    ? { target: [-0.05, -0.05, 0], dir: [1.0, 1.6, 6.0], radius: 1.4, radiusFigure: 1.4, radiusCompact: 1.4, minDist: 4, maxDist: 30,
        box: [[-1.35, -1.25, -0.6], [1.25, 1.15, 0.6]] }
    : { target: [-0.05, -0.05, 0], dir: [1.0, 1.6, 6.0], radius: 1.9, radiusFigure: 1.9, radiusCompact: 2.1, minDist: 4, maxDist: 30,
        box: [[-1.35, -1.25, -0.6], [1.25, 1.15, 0.6]] },
  compactCallouts: [1, 2, 3, 4, 5, 6, 7],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon } = kit;
    const root = new THREE.Group(); scene.add(root);
    const yCyl = (r, len, seg = 32) => new THREE.CylinderGeometry(r, r, len, seg);
    const chainMat = toon('#7b8494'), red = toon(HUES.red);
    const P = (R, a, y) => new THREE.Vector3(R * Math.cos(a), y, -R * Math.sin(a));
    const CW = 0.014;

    // ---- fusee: lathe cone under the groove, chain still on it, great wheel, winding square ----
    const fusee = new THREE.Group(); fusee.position.x = XF; root.add(fusee);
    const prof = [new THREE.Vector2(0.001, YTOP + 0.08), new THREE.Vector2(RMIN - CW, YTOP + 0.08)];
    for (let i = 0; i <= 60; i++) { const f = (F * i) / 60; prof.push(new THREE.Vector2(at(f).r - CW, yOf(f))); }
    prof.push(new THREE.Vector2(RMAX - CW, yOf(F) - 0.1), new THREE.Vector2(0.001, yOf(F) - 0.1));
    fusee.add(part(new THREE.LatheGeometry(prof.reverse(), 48), M.alloy, { edges: 50 }));
    const fPts = []; for (let i = 0; i <= 1440; i++) { const f = (F * i) / 1440, s = at(f); fPts.push(P(s.r, tanA(s.r) + f * D2R, yOf(f))); }
    const fChainGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fPts), 2880, CW, 5);
    const fChain = new THREE.Mesh(fChainGeo, chainMat); fusee.add(fChain);
    const groove = new THREE.Line(new THREE.BufferGeometry().setFromPoints(fPts.map((p) => p.clone().multiplyScalar(1).setX(p.x * (1 - 0.06)).setZ(p.z * (1 - 0.06)))), new THREE.LineBasicMaterial({ color: '#161b26' }));
    fusee.add(groove);
    fusee.add(part(yCyl(0.05, 2.6).translate(0, -0.15, 0), M.dark));
    const sq = part(new THREE.BoxGeometry(0.1, 0.16, 0.1).translate(0, YTOP + 0.35, 0), M.steel); fusee.add(sq);
    const fMark = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.03), red); fMark.position.set(RMIN * 0.6, YTOP + 0.09, 0); fusee.add(fMark);
    const wheelG = new THREE.Group(); fusee.add(wheelG);
    const gs = new THREE.Shape(), ZT = 60, R0 = 0.62;
    for (let k = 0; k <= ZT * 4; k++) { const a = (k / (ZT * 4)) * Math.PI * 2, r = k % 4 < 2 ? R0 : R0 - 0.03; k ? gs.lineTo(r * Math.cos(a), r * Math.sin(a)) : gs.moveTo(r * Math.cos(a), r * Math.sin(a)); }
    gs.holes.push(new THREE.Path().absarc(0, 0, 0.06, 0, Math.PI * 2, true));
    const gw = part(new THREE.ExtrudeGeometry(gs, { depth: 0.05, bevelEnabled: false }).translate(0, 0, -0.025).rotateX(Math.PI / 2), M.steel); gw.position.y = yOf(F) - 0.22; wheelG.add(gw);
    const gwMark = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.03), red); gwMark.position.set(0.5, yOf(F) - 0.19, 0); wheelG.add(gwMark);

    // ---- barrel: drum with the chain wound on it, glass lid with the mainspring spiral ----
    const barrelG = new THREE.Group(); root.add(barrelG);
    const barrel = new THREE.Group(); barrel.position.x = XB; barrelG.add(barrel);
    const bTop = YTOP + 0.12, bBot = yOf(F) - 0.12;
    barrel.add(part(yCyl(RB - CW, bTop - bBot, 48).translate(0, (bTop + bBot) / 2, 0), M.steel));
    const flange = (y) => { const f = part(yCyl(RB + 0.05, 0.03, 48).translate(0, y, 0), M.dark); barrel.add(f); };
    flange(bTop); flange(bBot);
    barrel.add(part(yCyl(0.05, 2.4).translate(0, -0.15, 0), M.dark));
    const bPts = []; for (let i = 0; i <= 1440; i++) { const f = (F * i) / 1440, s = at(f); bPts.push(P(RB, tanA(s.r) + s.b * D2R, yOf(f))); }
    const bChainGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bPts), 2880, CW, 5);
    const bChain = new THREE.Mesh(bChainGeo, chainMat); barrel.add(bChain);
    const bMark = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.03), red); bMark.position.set(RB * 0.55, bTop + 0.02, 0); barrel.add(bMark);
    // mainspring: a flat spiral on the lid that winds tighter with tension
    const SN = 260, spPos = new Float32Array((SN + 1) * 3);
    const spGeo = new THREE.BufferGeometry(); spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
    const spring = new THREE.Line(spGeo, new THREE.LineBasicMaterial({ color: HUES.red })); spring.position.set(XB, bTop + 0.035, 0); barrelG.add(spring);

    // ---- straight chain between the two tangent points ----
    const span = new THREE.Mesh(yCyl(CW, 1, 6), chainMat); root.add(span);

    const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    function pose(theta) {
      const phi = mod(theta, 360), f = fOf(phi), s = at(f), y = yOf(f), a = tanA(s.r);
      fusee.rotation.y = -f * D2R;
      barrel.rotation.y = -s.b * D2R;
      // chain still on the fusee: from f to F; chain on the barrel: from 0 to f (tube index runs along the path)
      const segF = Math.round((f / F) * 2880);             // 30 indices per tube segment (5 radial x 6)
      fChainGeo.setDrawRange(segF * 30, (2880 - segF) * 30);
      bChainGeo.setDrawRange(0, segF * 30);
      // spring spiral: inner end on the arbor, outer on the barrel wall, more turns when wound
      const turns = 3 + 4 * (1 - s.b / BMAX), r0 = 0.07, r1 = RB - 0.06, rot = -s.b * D2R * 0.15;
      for (let i = 0; i <= SN; i++) { const u = i / SN, rr = r0 + (r1 - r0) * Math.pow(u, 0.85), ang = u * turns * Math.PI * 2 + rot; spPos[3 * i] = rr * Math.cos(ang); spPos[3 * i + 1] = 0; spPos[3 * i + 2] = -rr * Math.sin(ang); }
      spGeo.attributes.position.needsUpdate = true;
      tmpA.set(XB + RB * Math.cos(a), y, -RB * Math.sin(a));
      tmpB.set(XF + s.r * Math.cos(a), y, -s.r * Math.sin(a));
      span.position.copy(tmpA).add(tmpB).multiplyScalar(0.5);
      span.scale.set(1, tmpA.distanceTo(tmpB), 1);
      span.quaternion.setFromUnitVectors(up, tmpB.clone().sub(tmpA).normalize());
      state.mech.T = s.T; state.mech.r = s.r; state.mech.f = f; state.mech.y = y; state.mech.a = a;
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'barrel') barrelG.visible = on; if (key === 'wheel') wheelG.visible = on; },
      callouts: [
        { n: 1, name: 'Mainspring (in the barrel)', at: (v) => v.set(XB + 0.2, bTop + 0.04, 0.1) },
        { n: 2, name: 'Barrel', at: (v) => v.set(XB - RB, (bTop + bBot) / 2 - 0.3, 0.05) },
        { n: 3, name: 'Chain', at: (v) => span.localToWorld(v.set(0, 0.1, 0.01)) },
        { n: 4, name: 'Fusee (spiral cone)', at: (v) => v.set(XF + 0.25, YTOP - 0.25, 0.25) },
        { n: 5, name: 'Great wheel (to the clock)', at: (v) => v.set(XF + 0.45, yOf(F) - 0.22, 0.4) },
        { n: 6, name: 'Winding square', at: (v) => sq.localToWorld(v.set(0, YTOP + 0.38, 0.05)) },
        { n: 7, name: 'Groove', at: (v) => v.set(XF + 0.36, yOf(F * 0.75), 0.1) },
      ],
      readouts: [
        { label: 'Spring pull', value: ({ s }) => { const t = s.mech.T ?? 1; return { text: `${Math.round(100 * t)}%`, cls: t > 0.9 ? 'hot' : '' }; } },
        { label: 'Lever (cone)', value: ({ s }) => `${Math.round((100 * (s.mech.r ?? RMIN)) / RMIN)}%` },
        { label: 'Push on clock', value: ({ s }) => ({ text: `${Math.round(100 * (s.mech.T ?? 1) * (s.mech.r ?? RMIN) / RMIN)}%`, cls: 'on' }) },
        { label: 'Fusee turns', value: ({ s }) => `${((s.mech.f ?? 0) / 360).toFixed(1)} of ${TURNS}` },
      ],
    };
  },
};
