/* =========================================================================
   TWO-STROKE ENGINE: one cylinder, crankcase scavenged, piston ported.
   theta = crank angle (degrees). One cycle = 360 (one crank turn).
   No valves: the piston itself uncovers the exhaust port (right wall) and
   the transfer port (left wall). Port tops are placed where the crown sits
   at 95 deg (exhaust opens) and 120 deg (transfer opens) after the top, so
   the timing is symmetric about the bottom, as on a real piston-ported engine.
   While the piston rises, the crankcase below grows and sucks fresh mix in
   through a reed valve; while it falls, it squeezes that mix up the transfer.
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

const R = 0.5, L = 1.5, PIN_TO_CROWN = 0.3;
const DECK = R + L + PIN_TO_CROWN + 0.13;
const BORE = 0.56;
const EO = 95, TO = 120, SPARK = 345;
const crownY = (a) => R * Math.cos(a * D2R) + Math.sqrt(L * L - (R * Math.sin(a * D2R)) ** 2) + PIN_TO_CROWN;
const EX_TOP = crownY(EO), TR_TOP = crownY(TO), PORT_BOT = crownY(180);
const exOpen = (phi) => clamp01((EX_TOP - crownY(phi)) / (EX_TOP - PORT_BOT));   // 0 covered .. 1 fully open
const trOpen = (phi) => clamp01((TR_TOP - crownY(phi)) / (TR_TOP - PORT_BOT));
const rising = (phi) => mod(phi, 360) > 180;
const reed = (phi) => { const p = mod(phi, 360); return p > 190 && p < 350 ? Math.sin(((p - 190) / 160) * Math.PI) : 0; };  // opens on the way up
const C = { pw: HUES.red, ex: HUES.grey, fresh: HUES.blue, co: HUES.ochre };

export default {
  id: 'twostroke',
  meta: {
    pageTitle: 'How a Two-Stroke Engine Works',
    fig: 'Fig. 14',
    caption: 'Single cylinder · two-stroke · piston ports, reed valve',
    title: 'How an engine <em>fires every turn</em>',
    lede: 'No valves, no camshaft. The piston itself opens and closes holes in the cylinder wall, so it gets a power stroke on every turn of the crank.',
    titleBlock: { title: 'Two-stroke engine', dwg: 'ENG-14-360' },
    alt: 'Interactive 3D two-stroke engine with exhaust and transfer ports',
    layout: 'figure',
  },
  cycle: 360,
  start: 265.95,
  phases: [
    { name: 'Power', nick: 'bang', list: 'Bang', short: 'POWER', key: 'Burning', color: C.pw,
      text: 'The spark fires at the top and the burning gas drives the piston down. On the way, the piston squeezes the fresh mix waiting in the crankcase below it.' },
    { name: 'Ports open', nick: 'swap', list: 'Swap', short: 'PORTS', key: 'Exhaust out, fresh in', color: C.ex,
      text: 'Near the bottom, the piston uncovers the exhaust port and the burnt gas rushes out. A moment later it uncovers the transfer port, and the squeezed fresh mix flows up from the crankcase and pushes the last of the exhaust out.' },
    { name: 'Compression', nick: 'squeeze', list: 'Squeeze', short: 'COMPRESS', key: 'Squeezed', color: C.co,
      text: 'The piston rises, covers both ports and squeezes the new charge. At the same time the crankcase below grows, and it sucks the next fresh mix in through the reed valve.' },
  ],
  bounds: () => [0, EO, 360 - EO],
  instances: { count: 1, label: 'Cylinder', short: 'Cyl', offset: [0] },
  driver: {
    inputLabel: 'Engine speed',
    inputHint: 'One bang on every single turn of the crank.',
    input: 0.0,
    target: (x) => 800 + 7200 * x,
    inputFormat: (x) => `${Math.round(800 + 7200 * x)} rpm`,
    inertia: 1.6,
    degPerSec: (rpm) => (rpm / 60) * 360,
  },
  speeds: [393, 60, 10],
  speed: 393,
  gauge: { max: 9000, red: 8000, minor: 250, major: 1000, tick: (v) => v / 1000, label: 'RPM x1000', unit: 'rpm', value: (s) => s.rate, readout: (v) => Math.round(v) },
  plot: { label: 'Port opening vs crank angle', x: (phi) => phi / 360, y: (phi) => 100 * exOpen(phi), yUnit: '% exhaust', xTicks: ['top', 'crank angle', 'top'], yMin: 100 },
  chart: { label: 'Cycle chart', note: 'One turn, one bang. The ports open around the bottom, exhaust first.', markers: [{ at: SPARK, kind: 'spark' }] },
  layers: [{ key: 'casing', label: 'Casing', on: true }, { key: 'gas', label: 'Gas flow', on: true }],
  view: { target: [0, 1.3, 0], dir: [1.5, 0.9, 6.4], radius: 2.7, radiusFigure: 2.6, radiusCompact: 2.15, minDist: 5, maxDist: 30,
          box: [[-1.6, -1.05, -0.6], [1.6, 3.1, 0.6]] },
  compactCallouts: [1, 3, 4, 5],

  build(kit, { state }) {
    const { THREE, part, ghost, ghostRings, M, scene, markLine, stream, toon, flash } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const zCyl = (r, len, seg = 40) => new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2);

    /* crank, flywheel, rod, piston */
    const crank = new THREE.Group(); root.add(crank);
    const web = new THREE.Shape();
    web.absarc(0, 0, 0.72, Math.PI * 1.15, Math.PI * 1.85, false);
    web.lineTo(0.2, 0.05); web.absarc(0, R, 0.2, -0.1, Math.PI + 0.1, false); web.lineTo(-0.2, 0.05); web.closePath();
    crank.add(part(new THREE.ExtrudeGeometry(web, { depth: 0.14, bevelEnabled: false, curveSegments: 24 }).translate(0, 0, -0.32), M.steel));
    crank.add(part(zCyl(0.17, 0.6, 32), M.dark));
    const cpin = part(zCyl(0.11, 0.3, 24), M.steel); cpin.position.set(0, R, -0.1); crank.add(cpin);
    const mk = markLine(0.3, 0.3); mk.rotation.z = -Math.PI / 2; mk.position.z = -0.17; crank.add(mk);
    const fly = part(zCyl(0.95, 0.12, 64), M.alloy); fly.position.z = -0.7; root.add(fly);
    const flyMark = markLine(0.3, 0.6); flyMark.rotation.z = -Math.PI / 2; flyMark.position.z = 0.065; fly.add(flyMark);
    const rod = new THREE.Group(); root.add(rod);
    rod.add(part(new THREE.BoxGeometry(0.13, L, 0.1).translate(0, L / 2, 0), M.steel));
    rod.add(part(zCyl(0.17, 0.12, 28), M.steel));
    const piston = new THREE.Group(); root.add(piston);
    piston.add(part(new THREE.CylinderGeometry(BORE - 0.03, BORE - 0.03, 0.62, 48).translate(0, -0.01, 0), M.alloy));
    piston.add(part(zCyl(0.08, 0.7, 20), M.dark));
    const ring = part(new THREE.TorusGeometry(BORE - 0.025, 0.012, 6, 48).rotateX(Math.PI / 2), M.dark, { outline: false }); ring.position.y = 0.24; piston.add(ring);

    /* cylinder, head, crankcase, ports and ducts */
    const casing = new THREE.Group(); root.add(casing);
    const bore = ghost(new THREE.CylinderGeometry(BORE + 0.05, BORE + 0.05, DECK - 0.75, 48, 1, true)); bore.position.y = (DECK + 0.75) / 2; casing.add(bore);
    const head = ghost(new THREE.CylinderGeometry(BORE + 0.25, BORE + 0.25, 0.4, 40)); head.position.y = DECK + 0.2; casing.add(head);
    const cc = ghost(new THREE.CylinderGeometry(1.08, 1.08, 1.0, 48, 1, false).rotateX(Math.PI / 2)); cc.position.z = -0.1; casing.add(cc);
    const portFrame = (x, top, bot) => {
      const g = new THREE.Group(); g.position.set(x, (top + bot) / 2, 0);
      g.add(part(new THREE.BoxGeometry(0.06, top - bot, 0.42), M.dark));
      root.add(g); return g;
    };
    portFrame(BORE + 0.05, EX_TOP, PORT_BOT - 0.05);
    portFrame(-BORE - 0.05, TR_TOP, PORT_BOT - 0.05);
    const exCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(BORE + 0.08, (EX_TOP + PORT_BOT) / 2, 0), new THREE.Vector3(1.05, (EX_TOP + PORT_BOT) / 2 + 0.05, 0), new THREE.Vector3(1.5, EX_TOP + 0.45, 0)]);
    const trCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.75, -0.55, 0), new THREE.Vector3(-1.25, 0.15, 0), new THREE.Vector3(-1.05, 1.0, 0), new THREE.Vector3(-BORE - 0.08, (TR_TOP + PORT_BOT) / 2, 0)]);
    const inCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(1.6, -0.75, 0), new THREE.Vector3(1.25, -0.6, 0), new THREE.Vector3(0.95, -0.45, 0)]);
    for (const [cv, r] of [[exCurve, 0.16], [trCurve, 0.13], [inCurve, 0.13]]) { root.add(new THREE.Mesh(new THREE.TubeGeometry(cv, 32, r, 20, false), M.glass)); root.add(ghostRings(cv, r, 4)); }
    // reed valve: a thin petal at the crankcase inlet that bends open on the upstroke
    const reedG = new THREE.Group(); reedG.position.set(0.98, -0.32, 0); root.add(reedG);
    reedG.add(part(new THREE.BoxGeometry(0.03, 0.28, 0.3).translate(0, -0.14, 0), M.rubber));

    /* spark plug */
    const plug = new THREE.Group(); plug.position.set(0, DECK + 0.4, 0); root.add(plug);
    plug.add(part(new THREE.CylinderGeometry(0.06, 0.06, 0.4, 16).translate(0, 0.05, 0), M.ceramic));
    plug.add(part(new THREE.CylinderGeometry(0.1, 0.1, 0.14, 6).translate(0, 0.3, 0), M.dark));
    const spark = flash(); spark.position.set(0, DECK - 0.03, 0.05); root.add(spark);

    /* gas */
    const gas = new THREE.Group(); root.add(gas);
    const gasMat = toon(C.co, { transparent: true, opacity: 0.3, depthWrite: false });
    const col = new THREE.Mesh(new THREE.CylinderGeometry(BORE - 0.04, BORE - 0.04, 1, 40).translate(0, 0.5, 0), gasMat); gas.add(col);
    const ccMat = toon(C.fresh, { transparent: true, opacity: 0.12, depthWrite: false });
    const ccGas = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.8, 40).rotateX(Math.PI / 2), ccMat); ccGas.position.z = -0.1; gas.add(ccGas);
    const sEx = stream([new THREE.Vector3(0.1, PORT_BOT + 0.35, 0.05)].concat(exCurve.getPoints(6)), C.ex, { count: 36, size: 6, parent: gas });
    const sTr = stream(trCurve.getPoints(8).concat([new THREE.Vector3(-0.2, PORT_BOT + 0.4, 0.05), new THREE.Vector3(0.15, PORT_BOT + 0.55, 0.05)]), C.fresh, { count: 40, size: 6, parent: gas });
    const sIn = stream(inCurve.getPoints(4).concat([new THREE.Vector3(0.55, -0.55, 0.15), new THREE.Vector3(0.0, -0.75, 0.15)]), C.fresh, { count: 26, size: 6, parent: gas });
    const cPw = new THREE.Color(C.pw), cEx = new THREE.Color(C.ex), cFr = new THREE.Color(C.fresh), cCo = new THREE.Color(C.co);

    let last = state.theta;
    function pose(theta) {
      const phi = mod(theta, 360), a = theta * D2R;
      crank.rotation.z = -a; fly.rotation.z = -a;
      const px = R * Math.sin(a), py = R * Math.cos(a), yp = crownY(theta) - PIN_TO_CROWN;
      rod.position.set(px, py, -0.08); rod.rotation.z = Math.atan2(px, yp - py);
      piston.position.y = yp;
      const cy = crownY(phi); col.position.y = cy; col.scale.y = Math.max(0.01, DECK - cy);
      const ex = exOpen(phi), tr = trOpen(phi), rd = reed(phi);
      if (phi < EO) gasMat.color.copy(cPw).lerp(cEx, smooth(30, EO, phi));
      else if (phi < 360 - EO) gasMat.color.copy(cEx).lerp(cFr, smooth(TO, 200, phi));
      else gasMat.color.copy(cFr).lerp(cCo, smooth(360 - EO, 330, phi));
      gasMat.opacity = phi < EO ? 0.5 - 0.15 * phi / EO : phi < 360 - EO ? 0.3 : 0.3 + 0.2 * smooth(360 - EO, 360, phi);
      ccMat.opacity = 0.06 + 0.14 * (rising(phi) ? smooth(180, 360, phi) : 1 - smooth(TO, 240, phi));
      const sk = phi > SPARK || phi < 18 ? Math.sin(((mod(phi - SPARK, 360)) / 33) * Math.PI) : 0;
      spark.scale.setScalar(Math.max(0.001, sk * 0.85)); spark.material.opacity = clamp01(sk * 1.5);
      reedG.rotation.z = -0.6 * rd;
      const d = theta - last; last = theta;
      if (Math.abs(d) < 180) { const f = Math.max(0, d) / 100; sEx.advance(f * 1.6 * ex); sTr.advance(f * 1.4 * tr); sIn.advance(f * 1.0 * rd); }
      sEx.mat.opacity = clamp01(ex * 4) * 0.95; sTr.mat.opacity = clamp01(tr * 4) * 0.95; sIn.mat.opacity = clamp01(rd * 3) * 0.9;
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'casing') casing.visible = on; if (key === 'gas') gas.visible = on; },
      callouts: [
        { n: 1, name: 'Piston', at: (v) => piston.localToWorld(v.set(BORE - 0.05, 0.1, 0.1)) },
        { n: 2, name: 'Connecting rod', at: (v) => rod.localToWorld(v.set(0, L * 0.45, 0.05)) },
        { n: 3, name: 'Exhaust port', at: (v) => v.set(1.25, (EX_TOP + PORT_BOT) / 2 + 0.12, 0.1) },
        { n: 4, name: 'Transfer port', at: (v) => v.set(-1.2, 0.6, 0.1) },
        { n: 5, name: 'Crankcase', at: (v) => v.set(-0.85, -0.6, 0.35) },
        { n: 6, name: 'Spark plug', at: (v) => v.set(0, DECK + 0.65, 0.1) },
        { n: 7, name: 'Reed valve', at: (v) => reedG.localToWorld(v.set(0, -0.14, 0.1)) },
        { n: 8, name: 'Crankshaft', at: (v) => v.set(0.5, -0.45, 0.0) },
      ],
      readouts: [
        { label: 'Crank angle', value: ({ phi }) => `${Math.round(phi)}°` },
        { label: 'Exhaust port', value: ({ phi }) => (exOpen(phi) > 0 ? { text: `${Math.round(100 * exOpen(phi))}% open`, cls: 'on' } : 'covered') },
        { label: 'Transfer port', value: ({ phi }) => (trOpen(phi) > 0 ? { text: `${Math.round(100 * trOpen(phi))}% open`, cls: 'on' } : 'covered') },
        { label: 'Crankcase', value: ({ phi }) => (rising(phi) ? { text: 'sucking mix in', cls: 'on' } : 'squeezing mix') },
      ],
    };
  },
};
