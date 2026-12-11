/* =========================================================================
   ROTARY CAN OPENER (hand-held, top cutting). The head sits over the rim.
   Squeezing the handles pushes a sharp cutting wheel down through the lid
   just inside the rim, while a toothed drive wheel grips the outside of the
   rim's lip from below. Turning the key spins the drive wheel; its teeth
   drag the lip along, so the whole can turns under the head and the free
   spinning cutter rolls round the lid like a pizza cutter. One turn of the
   can = can radius / drive wheel radius turns of the key (about 4 to 5).
   Y up, can axis Y, the head sits on +X. Key axis and both wheels along X.
   Cycle 360: 0..120 clamp, 120..240 turn, 240..360 release.
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const RC = 0.56, HC = 0.9, YL = 0.875;          // can radius, rim height, lid height
const RD = 0.12, RCUT = 0.08, XC = 0.47;        // drive wheel radius, cutter radius, cutter x
const RATIO = RC / RD;                          // key turns per can turn
const CUT_UP = YL + RCUT + 0.05, CUT_DN = YL + RCUT - 0.035;
const C = { clamp: HUES.blue, turn: HUES.red, rel: HUES.ochre };

const clampOf = (phi) => { const p = mod(phi, 360); return p < 120 ? smooth(10, 85, p) : p < 240 ? 1 : 1 - smooth(250, 300, p); };
const canOf = (phi) => { const p = mod(phi, 360); return p < 120 ? 0 : p < 240 ? 360 * smooth(122, 236, p) : 360; };
const lidOf = (phi) => { const p = mod(phi, 360); return p < 300 ? 0 : smooth(300, 335, p) * (1 - smooth(348, 360, p)); };

export default {
  id: 'canopener',
  meta: {
    pageTitle: 'How a Can Opener Works',
    fig: 'Fig. 39',
    caption: 'Rotary can opener · cutting wheel · toothed drive wheel',
    title: 'How a can opener <em>cuts a perfect circle</em>',
    lede: 'A can opener never moves around the can. It holds still and turns the can, while a sharp wheel rolls around the lid.',
    titleBlock: { title: 'Rotary can opener', dwg: 'KIT-39-360' },
    alt: 'Interactive 3D hand can opener with cutting wheel, drive wheel, key, handles and a turning can',
    layout: 'figure',
  },
  cycle: 360,
  start: 264.8,
  phases: [
    { name: 'Clamp', nick: 'clamp', list: 'Clamp', short: 'CLAMP', key: 'Cutter pierces the lid', color: C.clamp,
      text: 'Squeezing the handles pushes a sharp cutting wheel down through the lid, just inside the rim. Underneath, a toothed drive wheel grips the outside of the rim.' },
    { name: 'Turn', nick: 'turn', list: 'Turn', short: 'TURN', key: 'Drive wheel turns the can', color: C.turn,
      text: 'Turning the key spins the drive wheel. Its teeth drag the rim along, so the whole can turns, and the free cutting wheel rolls round the lid like a pizza cutter.' },
    { name: 'Release', nick: 'free', list: 'Release', short: 'FREE', key: 'Circle closes, lid comes free', color: C.rel,
      text: 'After one full turn of the can the cut meets itself and closes a circle. Open the handles, the cutter lifts out and the lid comes away.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Can', short: 'Can', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'Cans opened per minute.',
    input: 0.17,
    target: (x) => 2 + 18 * x,
    inputFormat: (x) => `${(2 + 18 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [2, 1, 0.5],
  speed: 2,
  gauge: { max: 360, red: 361, minor: 15, major: 90, label: 'Can turned', unit: 'deg', value: (s) => s.mech.can ?? 0, readout: (v) => v.toFixed(0) },
  plot: { label: 'Can angle vs cycle', x: (phi) => phi / 360, y: (phi) => canOf(phi), yUnit: 'deg', xTicks: ['start', 'cycle', 'end'], yMin: 380 },
  chart: { label: 'Cycle chart', note: 'The opener stays put. The can does the turning.', markers: [] },
  layers: [{ key: 'can', label: 'Can', on: true }],
  view: PORTRAIT
    ? { target: [0.3, 0.62, -0.08], dir: [2.0, 1.9, 2.4], radius: 0.9, radiusFigure: 0.9, radiusCompact: 0.9, minDist: 3, maxDist: 30,
        box: [[-0.6, 0, -0.7], [1.05, 1.15, 0.6]] }
    : { target: [0.2, 0.6, -0.15], dir: [2.0, 1.9, 2.4], radius: 1.2, radiusFigure: 1.2, radiusCompact: 1.25, minDist: 3, maxDist: 30,
        box: [[-0.6, 0, -1.05], [1.05, 1.15, 0.6]] },
  compactCallouts: [1, 2, 3, 4, 5, 6],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon, gearGeometry, inkRing } = kit;
    const root = new THREE.Group(); scene.add(root);

    // ---- the can (turns about Y) ----
    const can = new THREE.Group(); root.add(can);
    const canBody = new THREE.Group(); can.add(canBody);
    canBody.add(new THREE.Mesh(new THREE.CylinderGeometry(RC - 0.01, RC - 0.01, HC - 0.04, 48, 1, true).translate(0, (HC - 0.04) / 2, 0),
      toon('#c3ccd8', { transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide })));
    canBody.add(ghost(new THREE.CylinderGeometry(RC - 0.01, RC - 0.01, HC - 0.04, 24, 1, true).translate(0, (HC - 0.04) / 2, 0)));
    for (const y of [0.02, 0.3, 0.6]) canBody.add(inkRing(RC - 0.005, y));
    const band = new THREE.Mesh(new THREE.CylinderGeometry(RC, RC, 0.22, 48, 1, true, 0, Math.PI * 0.7).translate(0, 0.42, 0),
      toon('#f3d9a4', { side: THREE.DoubleSide }));
    canBody.add(band);                                         // paper label, shows the can turning
    can.add(part(new THREE.TorusGeometry(RC + 0.005, 0.022, 10, 64).rotateX(Math.PI / 2).translate(0, HC, 0), M.steel, { outline: false }));   // rim lip
    const lid = new THREE.Group(); lid.position.set(-0.43, YL, 0); can.add(lid);
    const lidMat = toon('#dde3ec');
    lid.add(part(new THREE.CylinderGeometry(XC - 0.005, XC - 0.005, 0.012, 48).translate(0.43, 0, 0), lidMat));
    lid.add(inkRing(0.25, 0.008).translateX(0.43));
    const outer = part(new THREE.RingGeometry(XC, RC, 48).rotateX(-Math.PI / 2).translate(0, YL, 0), lidMat, { outline: false });
    can.add(outer);
    // the cut: a red arc on the lid that grows as the can turns under the cutter
    const N = 180, cutPts = [];
    for (let k = 0; k <= N; k++) { const a = (k / N) * Math.PI * 2; cutPts.push(new THREE.Vector3(XC * Math.cos(a), YL + 0.009, XC * Math.sin(a))); }
    const cutGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cutPts, false), N, 0.009, 5);
    const cutMat = new THREE.MeshBasicMaterial({ color: HUES.red, transparent: true, opacity: 1 });
    const cut = new THREE.Mesh(cutGeo, cutMat); can.add(cut);
    const perSeg = cutGeo.index.count / N;
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.01, 0.02).translate(-RC + 0.05, HC + 0.02, 0), new THREE.MeshBasicMaterial({ color: HUES.red }));
    can.add(mark);

    // ---- opener head: body, drive wheel + key (axis X), cutter (axis X), handles ----
    const headMat = toon('#e3e8ef');
    root.add(part(new THREE.BoxGeometry(0.12, 0.34, 0.2).translate(0.76, 0.86, 0), headMat));
    const drive = new THREE.Group(); drive.position.set(RC + 0.06, HC - RD - 0.005, 0); root.add(drive);
    const driveMat = toon('#c3ccd8');
    drive.add(part(gearGeometry(RD, 18, 0.04, 0.2, 0.025).rotateY(Math.PI / 2).translate(-0.02, 0, 0), driveMat));
    const shaft = new THREE.Group(); drive.add(shaft);
    shaft.add(part(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 12).rotateZ(Math.PI / 2).translate(0.2, 0, 0), M.dark));
    const keyMat = toon('#e3e8ef');
    const key = new THREE.Group(); key.position.x = 0.42; drive.add(key);
    key.add(part(new THREE.BoxGeometry(0.04, 0.34, 0.07), keyMat));
    key.add(part(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 20).rotateZ(Math.PI / 2).translate(0, 0.17, 0), keyMat));
    key.add(part(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 20).rotateZ(Math.PI / 2).translate(0, -0.17, 0), keyMat));

    const upper = new THREE.Group(); root.add(upper);
    const cutterG = new THREE.Group(); cutterG.position.set(XC, 0, 0); upper.add(cutterG);
    const cutterMat = toon('#c3ccd8');
    cutterG.add(part(new THREE.CylinderGeometry(RCUT, RCUT, 0.012, 32).rotateZ(Math.PI / 2), cutterMat));
    cutterG.add(part(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 12).rotateZ(Math.PI / 2), M.dark, { outline: false }));
    upper.add(part(new THREE.BoxGeometry(0.34, 0.05, 0.12).translate(0.62, 0.0, 0), headMat));           // cutter arm
    const handleMat = toon('#e3e8ef');
    upper.add(part(new THREE.BoxGeometry(0.07, 0.05, 0.62).translate(0.79, 0.04, -0.36), handleMat));      // upper handle
    root.add(part(new THREE.BoxGeometry(0.07, 0.05, 0.62).translate(0.79, 0.66, -0.36), handleMat));       // lower handle

    const tmp = new THREE.Vector3();
    const cBase = new THREE.Color('#c3ccd8'), kBase = new THREE.Color('#e3e8ef'), lBase = new THREE.Color('#dde3ec');
    const cC = new THREE.Color(C.clamp), cT = new THREE.Color(C.turn), cR = new THREE.Color(C.rel);
    function pose(theta) {
      const phi = mod(theta, 360), cl = clampOf(phi), ca = canOf(phi), lift = lidOf(phi);
      const ph = phi < 120 ? 0 : phi < 240 ? 1 : 2, lp = phi - ph * 120, glow = smooth(0, 15, lp) * (1 - smooth(105, 120, lp));
      upper.position.y = CUT_UP + (CUT_DN - CUT_UP) * cl;
      can.rotation.y = ca * D2R;
      const keyAng = ca * RATIO * D2R;
      drive.rotation.x = -keyAng;                 // teeth at the top move with the rim
      cutterG.rotation.x = keyAng * (RD / RCUT) * 0.0 + ca * D2R * (XC / RCUT);
      cutGeo.setDrawRange(0, Math.round((ca / 360) * N) * perSeg);
      cutMat.opacity = 1 - smooth(346, 360, phi);
      lid.rotation.z = lift * 0.22;
      cutterMat.color.copy(cBase).lerp(ph === 0 ? cC : cT, (ph === 2 ? 0 : 0.6) * glow);
      driveMat.color.copy(cBase).lerp(cT, ph === 1 ? 0.6 * glow : 0);
      keyMat.color.copy(kBase).lerp(cT, ph === 1 ? 0.5 * glow : 0);
      lidMat.color.copy(lBase).lerp(cR, ph === 2 ? 0.5 * glow : 0);
      state.mech.can = ca; state.mech.key = (ca / 360) * RATIO; state.mech.cl = cl;
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'can') canBody.visible = on; },
      callouts: [
        { n: 1, name: 'Cutting wheel', at: (v) => cutterG.localToWorld(v.set(0, RCUT * 0.6, 0.05)) },
        { n: 2, name: 'Drive wheel', at: (v) => drive.localToWorld(v.set(0, -RD * 0.7, 0.05)) },
        { n: 3, name: 'Key', at: (v) => key.localToWorld(v.set(0.03, 0.17, 0.05)) },
        { n: 4, name: 'Handles', at: (v) => v.set(0.79, 0.68, -0.6) },
        { n: 5, name: 'Rim', at: (v) => v.set(-RC * 0.7, HC, RC * 0.7) },
        { n: 6, name: 'Lid', at: (v) => v.set(-0.15, YL + 0.01, 0.1) },
        { n: 7, name: 'Can', at: (v) => v.set(-0.25, 0.3, RC) },
      ],
      readouts: [
        { label: 'Key', value: ({ s }) => `${(s.mech.key ?? 0).toFixed(1)} turns` },
        { label: 'Can', value: ({ s }) => `${Math.round(s.mech.can ?? 0)} deg` },
        { label: 'Cut', value: ({ s }) => ((s.mech.can ?? 0) >= 359 ? { text: 'circle closed', cls: 'on' } : `${Math.round(((s.mech.can ?? 0) / 360) * 100)} %`) },
        { label: 'Cutter', value: ({ s }) => ((s.mech.cl ?? 0) > 0.9 ? { text: 'in the lid', cls: 'hot' } : 'lifted') },
      ],
    };
  },
};
