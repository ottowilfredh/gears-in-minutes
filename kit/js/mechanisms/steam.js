/* =========================================================================
   STEAM ENGINE WITH A SLIDE VALVE: vertical, double acting, D slide valve.
   theta = crank angle (degrees), 0 = crank pin at the top (piston at the top).
   Crank and con rod drive a crosshead; the piston rod joins it to the piston.
   An eccentric on the crankshaft, set 90 degrees ahead of the crank, drives
   the D valve up and down over three ports: top, exhaust, bottom.
   Valve below centre: steam enters above the piston, the space below exhausts.
   Valve above centre: the reverse. Zero lap, so each port is fed for a full
   stroke (a simple early-style valve; later engines added lap for expansion).
   The phase bounds are where the valve crosses centre, solved numerically from
   the real eccentric rod geometry, so they sit very close to the dead centres.
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

const R = 0.45, L = 1.5, ROD = 1.2, PIST_H = 0.2, BORE = 0.42;
// eccentric throw, eccentric rod length, valve rod line x. The eccentric rod leans about 27 degrees, so the sheave is set
// 90 degrees ahead of the crank measured from that rod line: 117 degrees from the vertical. The valve then crosses centre
// at the dead centres (solved below), as a zero-lap valve should.
const RE = 0.15, ECC_ADV = 117, LE = 1.55, VX = BORE + 0.3;
const Y0 = 2.7, PW = 0.15, PI_ = 0.3;                        // valve face centre, port width, port inner offset
const xhY = (a) => R * Math.cos(a * D2R) + Math.sqrt(L * L - (R * Math.sin(a * D2R)) ** 2);
const pistY = (a) => xhY(a) + ROD;
const eccC = (a) => [RE * Math.sin((a + ECC_ADV) * D2R), RE * Math.cos((a + ECC_ADV) * D2R)];
const valveRaw = (a) => { const [ex, ey] = eccC(a); return ey + Math.sqrt(LE * LE - (VX - ex) ** 2); };
const V_MID = (() => { const v = Array.from({ length: 720 }, (_, k) => valveRaw(k / 2)); return (Math.max(...v) + Math.min(...v)) / 2; })();   // centre of travel
const vOff = (a) => valveRaw(a) - V_MID;                       // < 0: valve below centre
// phase starts: where the valve crosses centre going down (top fed) and going up (bottom fed)
const cross = (from, sgn) => { let a = from; for (let k = 0; k < 3600; k++, a += 0.1) if (Math.sign(vOff(a)) === sgn && Math.sign(vOff(a - 0.1)) !== sgn) return mod(a, 360); return from; };
const B1 = cross(-30, -1), B2 = cross(150, 1);
const topFed = (a) => vOff(a) < 0;
const openFrac = (a) => clamp01(Math.abs(vOff(a)) / PW);
const C = { down: HUES.red, up: HUES.ochre, ex: HUES.grey };

export default {
  id: 'steam',
  meta: {
    pageTitle: 'How a Steam Engine Slide Valve Works',
    fig: 'Fig. 16',
    caption: 'Vertical steam engine · double acting · D slide valve',
    title: 'How steam <em>pushes both ways</em>',
    lede: 'Steam pushes the piston down, then up, then down again. A sliding valve, driven by the engine itself, keeps switching which side gets the steam.',
    titleBlock: { title: 'Slide valve steam engine', dwg: 'STM-16-360' },
    alt: 'Interactive 3D vertical steam engine with D slide valve and eccentric',
    layout: 'figure',
  },
  cycle: 360,
  start: 198,
  phases: [
    { name: 'Steam on top', nick: 'down', list: 'Down', short: 'DOWN', key: 'Steam above piston', color: C.down,
      text: 'The valve slides down. Steam from the boiler rushes through the top port and pushes the piston down, while the used steam below it escapes through the hollow of the valve to the exhaust.' },
    { name: 'Steam underneath', nick: 'up', list: 'Up', short: 'UP', key: 'Steam below piston', color: C.up,
      text: 'At the bottom the valve has moved up. Now fresh steam enters through the bottom port and pushes the piston back up, and the steam on top goes out to the exhaust.' },
  ],
  bounds: () => [0, mod(B2 - B1, 360)],
  instances: { count: 1, label: 'Cylinder', short: 'Cyl', offset: [0] },
  driver: {
    inputLabel: 'Engine speed',
    inputHint: 'Open the steam a little more and it spins faster.',
    input: 0.0,
    target: (x) => 30 + 210 * x,
    inputFormat: (x) => `${Math.round(30 + 210 * x)} rpm`,
    inertia: 1.4,
    degPerSec: (rpm) => (rpm / 60) * 360,
  },
  speeds: [9, 3, 1],
  speed: 9,
  gauge: { max: 260, red: 245, minor: 10, major: 50, label: 'RPM', unit: 'rpm', value: (s) => s.rate, readout: (v) => Math.round(v) },
  plot: { label: 'Valve position vs crank angle', x: (phi) => phi / 360, y: (phi) => vOff(phi + B1) / RE * 50 + 50, yUnit: 'valve', xTicks: ['0°', 'crank angle', '360°'], yMin: 100 },
  chart: { label: 'Cycle chart', note: 'One turn, two pushes: steam works on both sides of the piston.', markers: [] },
  layers: [{ key: 'casing', label: 'Casing', on: true }, { key: 'gas', label: 'Steam', on: true }],
  view: { target: [0.15, 1.35, 0], dir: [1.5, 0.9, 6.4], radius: 2.7, radiusFigure: 2.6, radiusCompact: 2.2, minDist: 5, maxDist: 30,
          box: [[-1.1, -1.1, -0.6], [1.6, 3.75, 0.6]] },
  compactCallouts: [1, 3, 5, 7],

  build(kit, { state }) {
    const { THREE, part, ghost, ghostRings, M, scene, markLine, stream, toon } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const zCyl = (r, len, seg = 40) => new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2);
    // theta in this file is measured from B1 so that phase 1 starts at 0
    const A = (theta) => theta + B1;

    /* flywheel, crank, eccentric */
    const fly = new THREE.Group(); fly.position.z = -0.55; root.add(fly);
    const rimS = new THREE.Shape(); rimS.absarc(0, 0, 1.05, 0, Math.PI * 2, false); rimS.holes.push(new THREE.Path().absarc(0, 0, 0.88, 0, Math.PI * 2, true));
    fly.add(part(new THREE.ExtrudeGeometry(rimS, { depth: 0.16, bevelEnabled: false, curveSegments: 64 }).translate(0, 0, -0.08), M.alloy));
    for (let k = 0; k < 6; k++) { const sp = part(new THREE.BoxGeometry(0.08, 0.88, 0.07).translate(0, 0.44, 0), M.steel); sp.rotation.z = (k * Math.PI) / 3; fly.add(sp); }
    fly.add(part(zCyl(0.16, 0.2, 28), M.dark));
    const fm = markLine(0.25, 0.85); fm.rotation.z = Math.PI / 2; fm.position.z = 0.09; fly.add(fm);
    const crank = new THREE.Group(); root.add(crank);
    crank.add(part(zCyl(0.11, 1.1, 24), M.dark));
    const arm = part(new THREE.BoxGeometry(0.26, R + 0.24, 0.1).translate(0, (R - 0.12) / 2 + 0.06, -0.16), M.steel); crank.add(arm);
    const cpin = part(zCyl(0.08, 0.25, 20), M.steel); cpin.position.set(0, R, -0.05); crank.add(cpin);
    const ecc = part(zCyl(0.27, 0.1, 40).translate(0, RE, 0), M.steel); ecc.position.z = 0.3; crank.add(ecc);   // eccentric sheave, turned 90 deg ahead below
    ecc.rotation.z = -ECC_ADV * D2R;
    const eMark = markLine(0.12, 0.13); eMark.rotation.z = Math.PI / 2 - ECC_ADV * D2R; eMark.position.z = 0.36; crank.add(eMark);

    /* con rod, crosshead, piston rod, piston */
    const rod = new THREE.Group(); root.add(rod);
    rod.add(part(new THREE.BoxGeometry(0.12, L, 0.09).translate(0, L / 2, 0), M.steel));
    rod.add(part(zCyl(0.14, 0.11, 24), M.steel));
    const xh = part(new THREE.BoxGeometry(0.42, 0.2, 0.22), M.alloy); root.add(xh);
    const prod = part(new THREE.CylinderGeometry(0.045, 0.045, ROD, 16).translate(0, ROD / 2, 0), M.valve); root.add(prod);
    const piston = part(new THREE.CylinderGeometry(BORE - 0.02, BORE - 0.02, PIST_H, 40), M.alloy); root.add(piston);
    const ring = part(new THREE.TorusGeometry(BORE - 0.015, 0.012, 6, 40).rotateX(Math.PI / 2), M.dark, { outline: false }); piston.add(ring);

    /* eccentric rod, valve rod, D valve */
    const erod = new THREE.Group(); root.add(erod); erod.position.z = 0.3;
    erod.add(part(new THREE.BoxGeometry(0.07, LE, 0.06).translate(0, LE / 2, 0), M.steel));
    erod.add(part(new THREE.TorusGeometry(0.29, 0.04, 8, 40), M.steel));
    const valve = new THREE.Group(); root.add(valve);
    const vs = new THREE.Shape();      // D valve seen from the side: block with a hollow (the cavity) facing the ports
    vs.moveTo(0, -(PI_ + PW)); vs.lineTo(0.2, -(PI_ + PW)); vs.lineTo(0.2, PI_ + PW); vs.lineTo(0, PI_ + PW); vs.lineTo(0, PI_);
    vs.lineTo(0.1, PI_ - 0.05); vs.lineTo(0.1, -PI_ + 0.05); vs.lineTo(0, -PI_); vs.closePath();
    valve.add(part(new THREE.ExtrudeGeometry(vs, { depth: 0.34, bevelEnabled: false }).translate(0, 0, -0.17), M.copper));
    const VR = Y0 - (PI_ + PW) - V_MID;   // valve rod: from the valve down to the eccentric rod pin
    const vrod = part(new THREE.CylinderGeometry(0.03, 0.03, VR, 14).translate(0, -VR / 2 - (PI_ + PW), 0), M.valve); vrod.position.x = 0.1; valve.add(vrod);
    const FACE = BORE + 0.2;           // valve face x

    /* cylinder, ports, steam chest, frame (ghosted) */
    const casing = new THREE.Group(); root.add(casing);
    const cylTop = pistY(0) + PIST_H / 2 + 0.12, cylBot = pistY(180) - PIST_H / 2 - 0.12;
    const cyl = ghost(new THREE.CylinderGeometry(BORE + 0.05, BORE + 0.05, cylTop - cylBot, 40, 1, true)); cyl.position.y = (cylTop + cylBot) / 2; casing.add(cyl);
    for (const y of [cylTop, cylBot]) { const cap = ghost(new THREE.CylinderGeometry(BORE + 0.12, BORE + 0.12, 0.08, 40)); cap.position.y = y + (y === cylTop ? 0.04 : -0.04); casing.add(cap); }
    const chest = ghost(new THREE.BoxGeometry(0.5, 1.25, 0.6)); chest.position.set(FACE + 0.25, Y0, 0); casing.add(chest);
    const guides = [-0.26, 0.26].map((x) => { const g = part(new THREE.BoxGeometry(0.05, 1.25, 0.3), M.dark); g.position.set(x, (xhY(0) + xhY(180)) / 2, -0.05); root.add(g); return g; });
    const frame = ghost(new THREE.BoxGeometry(1.8, 0.35, 0.9)); frame.position.set(0, -0.55, -0.2); casing.add(frame);
    // port passages from the valve face into the cylinder ends, exhaust straight out to the right
    const pTop = new THREE.CatmullRomCurve3([new THREE.Vector3(FACE, Y0 + PI_ + PW / 2, 0), new THREE.Vector3(FACE - 0.1, cylTop - 0.02, 0), new THREE.Vector3(BORE - 0.05, cylTop - 0.08, 0)]);
    const pBot = new THREE.CatmullRomCurve3([new THREE.Vector3(FACE, Y0 - PI_ - PW / 2, 0), new THREE.Vector3(FACE - 0.1, cylBot + 0.02, 0), new THREE.Vector3(BORE - 0.05, cylBot + 0.08, 0)]);
    const pEx = new THREE.CatmullRomCurve3([new THREE.Vector3(FACE, Y0, -0.0), new THREE.Vector3(FACE + 0.35, Y0, -0.34), new THREE.Vector3(FACE + 0.8, Y0 - 0.1, -0.34)]);
    const pIn = new THREE.CatmullRomCurve3([new THREE.Vector3(FACE + 0.95, Y0 + 0.95, 0), new THREE.Vector3(FACE + 0.4, Y0 + 0.85, 0), new THREE.Vector3(FACE + 0.3, Y0 + 0.62, 0)]);
    for (const [cv, r] of [[pTop, 0.065], [pBot, 0.065], [pEx, 0.08], [pIn, 0.1]]) { root.add(new THREE.Mesh(new THREE.TubeGeometry(cv, 24, r, 14, false), M.glass)); root.add(ghostRings(cv, r, 3)); }

    /* steam volumes and flows */
    const gas = new THREE.Group(); root.add(gas);
    const mTop = toon(C.down, { transparent: true, opacity: 0.3, depthWrite: false }), mBot = toon(C.up, { transparent: true, opacity: 0.3, depthWrite: false });
    const vTop = new THREE.Mesh(new THREE.CylinderGeometry(BORE - 0.03, BORE - 0.03, 1, 36).translate(0, 0.5, 0), mTop); gas.add(vTop);
    const vBot = new THREE.Mesh(new THREE.CylinderGeometry(BORE - 0.03, BORE - 0.03, 1, 36).translate(0, 0.5, 0), mBot); gas.add(vBot);
    const chestMat = toon(C.down, { transparent: true, opacity: 0.16, depthWrite: false });
    const chestGas = new THREE.Mesh(new THREE.BoxGeometry(0.44, 1.18, 0.5), chestMat); chestGas.position.set(FACE + 0.25, Y0, 0); gas.add(chestGas);
    const sIn = stream(pIn.getPoints(5), C.down, { count: 18, size: 6, parent: gas });
    const sTopIn = stream([new THREE.Vector3(FACE + 0.3, Y0 + 0.55, 0.1)].concat(pTop.getPoints(6)).concat([new THREE.Vector3(0, cylTop - 0.2, 0.1)]), C.down, { count: 26, size: 6, parent: gas });
    const sBotIn = stream([new THREE.Vector3(FACE + 0.3, Y0 - 0.55, 0.1)].concat(pBot.getPoints(6)).concat([new THREE.Vector3(0, cylBot + 0.2, 0.1)]), C.up, { count: 26, size: 6, parent: gas });
    const sTopEx = stream([new THREE.Vector3(0, cylTop - 0.2, 0.1)].concat(pTop.getPoints(6).reverse()).concat([new THREE.Vector3(FACE + 0.12, Y0 + 0.1, 0.05)]).concat(pEx.getPoints(4).slice(1)), C.ex, { count: 26, size: 6, parent: gas });
    const sBotEx = stream([new THREE.Vector3(0, cylBot + 0.2, 0.1)].concat(pBot.getPoints(6).reverse()).concat([new THREE.Vector3(FACE + 0.12, Y0 - 0.1, 0.05)]).concat(pEx.getPoints(4).slice(1)), C.ex, { count: 26, size: 6, parent: gas });
    const cEx = new THREE.Color(C.ex), cDown = new THREE.Color(C.down), cUp = new THREE.Color(C.up);

    let last = state.theta;
    function pose(theta) {
      const a = A(theta), ar = a * D2R;
      crank.rotation.z = -ar; fly.rotation.z = -ar;
      const px = R * Math.sin(ar), py = R * Math.cos(ar), yx = xhY(a), yp = pistY(a);
      rod.position.set(px, py, 0.05); rod.rotation.z = Math.atan2(px, yx - py);
      xh.position.set(0, yx, 0.05); prod.position.set(0, yx, 0.05); piston.position.set(0, yp, 0);
      const [ex, ey] = eccC(a), vy = valveRaw(a);
      erod.position.set(ex, ey, 0.3);
      erod.rotation.z = -Math.atan2(VX - ex, vy - ey);
      valve.position.set(FACE, Y0 + vOff(a), 0);
      // steam volumes
      const top0 = yp + PIST_H / 2, bot1 = yp - PIST_H / 2;
      vTop.position.y = top0; vTop.scale.y = Math.max(0.01, cylTop - top0);
      vBot.position.y = cylBot; vBot.scale.y = Math.max(0.01, bot1 - cylBot);
      const tf = topFed(a), f = openFrac(a);
      mTop.color.copy(tf ? cDown : cEx); mBot.color.copy(tf ? cEx : cUp);
      mTop.opacity = tf ? 0.42 : 0.16; mBot.opacity = tf ? 0.16 : 0.42;
      chestMat.color.copy(tf ? cDown : cUp);
      const d = theta - last; last = theta;
      if (Math.abs(d) < 180) { const s = Math.max(0, d) / 90; sIn.advance(s * 0.8); sTopIn.advance(s * 1.2 * (tf ? f : 0)); sBotIn.advance(s * 1.2 * (tf ? 0 : f)); sTopEx.advance(s * 1.0 * (tf ? 0 : f)); sBotEx.advance(s * 1.0 * (tf ? f : 0)); }
      sIn.mat.opacity = 0.9; sIn.mat.color.copy(tf ? cDown : cUp);
      sTopIn.mat.opacity = tf ? clamp01(f * 3) : 0; sBotEx.mat.opacity = tf ? clamp01(f * 3) * 0.9 : 0;
      sBotIn.mat.opacity = tf ? 0 : clamp01(f * 3); sTopEx.mat.opacity = tf ? 0 : clamp01(f * 3) * 0.9;
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'casing') casing.visible = on; if (key === 'gas') gas.visible = on; },
      callouts: [
        { n: 1, name: 'Piston', at: (v) => piston.localToWorld(v.set(-BORE + 0.05, 0, 0.1)) },
        { n: 2, name: 'Cylinder', at: (v) => v.set(-BORE - 0.05, cylTop - 0.15, 0.2) },
        { n: 3, name: 'Slide valve', at: (v) => valve.localToWorld(v.set(0.2, 0.3, 0.17)) },
        { n: 4, name: 'Steam chest', at: (v) => v.set(FACE + 0.5, Y0 + 0.45, 0.3) },
        { n: 5, name: 'Eccentric', at: (v) => ecc.localToWorld(v.set(0.2, RE, 0.05)) },
        { n: 6, name: 'Crosshead', at: (v) => xh.localToWorld(v.set(-0.21, 0, 0.1)) },
        { n: 7, name: 'Flywheel', at: (v) => fly.localToWorld(v.set(-0.95, -0.3, 0.08)) },
        { n: 8, name: 'Exhaust', at: (v) => v.copy(pEx.getPoint(0.95)) },
        { n: 9, name: 'Steam in', at: (v) => v.copy(pIn.getPoint(0.1)) },
      ],
      readouts: [
        { label: 'Crank angle', value: ({ phi }) => `${Math.round(mod(phi + B1, 360))}°` },
        { label: 'Piston', value: ({ phi }) => (mod(phi + B1, 360) < 180 ? 'going down' : 'going up') },
        { label: 'Valve', value: ({ phi }) => (topFed(phi + B1) ? { text: 'feeding the top', cls: 'hot' } : { text: 'feeding the bottom', cls: 'on' }) },
        { label: 'Port open', value: ({ phi }) => `${Math.round(100 * openFrac(phi + B1))}%` },
      ],
    };
  },
};
