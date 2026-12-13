/* =========================================================================
   TUBULAR DOOR LATCH (60 mm backset, 12 mm bolt throw). A lever handle turns
   a square spindle; a cam on the spindle pulls a retractor that draws the
   slanted bolt into the door. A coil spring pushes the bolt back out.
   The slanted face lets the door latch by itself: when the door closes, the
   strike plate rides over the slant and pushes the bolt in, and the spring
   snaps it into the strike hole.
   Door edge at x = 0, bolt slides along X, spindle axis along Z at
   (-0.6, 0); the jamb moves along Z as the door opens. 1 unit = 100 mm.
   Cycle 360: 0..120 turn, 120..240 open, 240..360 close.
   ========================================================================= */
import { HUES, D2R, mod, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const BS = 0.6, THROW = 0.12, BH = 0.1, BW = 0.065, SLANT = 0.1, GAP = 0.03;
const HA = 40, HL = 1.05, DT = 0.225, OPEN = 0.95;
const C = { turn: HUES.blue, open: HUES.ochre, close: HUES.red };

const handleOf = (phi) => {
  const q = mod(phi, 360);
  if (q < 120) return HA * smooth(10, 60, q);
  if (q < 240) return HA * (1 - smooth(205, 232, q));
  return 0;
};
const jambOf = (phi) => {
  const q = mod(phi, 360);
  if (q < 120) return 0;
  if (q < 240) return OPEN * smooth(128, 200, q);
  return OPEN * (1 - smooth(245, 345, q));
};
// bolt protrusion: handle pulls it in, the jamb face pushes it in, the pocket lets it out
const boltOf = (phi) => {
  const byHandle = THROW * (1 - handleOf(phi) / HA);
  const jc = jambOf(phi);
  if (Math.abs(jc) < 0.004) return byHandle;
  const e = jc - DT;                                  // leading edge of the jamb (it covers z >= e)
  const byJamb = e >= BW ? THROW : Math.max(GAP, GAP + SLANT * (e + BW) / (2 * BW));
  return Math.min(byHandle, byJamb);
};

export default {
  id: 'doorlatch',
  meta: {
    pageTitle: 'How a Door Latch Works',
    fig: 'Fig. 46',
    caption: 'Tubular door latch · lever handle · spindle cam · slanted spring bolt · strike',
    title: 'How a door latch <em>locks itself shut</em>',
    lede: 'A door latch is a spring bolt with a slanted face. The handle pulls it in, and the slant lets the door push it in by itself when it closes.',
    titleBlock: { title: 'Door latch', dwg: 'KIT-46-360' },
    alt: 'Interactive 3D tubular door latch with lever handles, spindle, cam, retractor, spring, slanted bolt, faceplate and strike plate on the jamb',
    layout: 'figure',
  },
  cycle: 360,
  start: 249.1,
  phases: [
    { name: 'Turn', nick: 'turn', list: 'Turn', short: 'TURN', key: 'Handle pulls the bolt in', color: C.turn,
      text: 'Push the handle down and it turns a square spindle. A cam on the spindle drags a retractor back, pulling the bolt into the door.' },
    { name: 'Open', nick: 'open', list: 'Open', short: 'OPEN', key: 'Spring pushes the bolt out', color: C.open,
      text: 'With the bolt in, the door swings free of the frame. Let go of the handle and a coil spring pushes the bolt straight back out.' },
    { name: 'Close', nick: 'close', list: 'Close', short: 'CLOSE', key: 'Slant rides over the strike', color: C.close,
      text: 'Push the door shut. The strike plate rides over the bolt’s slanted face and shoves it in, then the spring snaps it into the strike hole.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Door', short: 'Door', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'Openings per minute.',
    input: 0.06,
    target: (x) => 3 + 27 * x,
    inputFormat: (x) => `${(3 + 27 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [2, 1, 0.5],
  speed: 2,
  gauge: { max: 12, red: 13, minor: 1, major: 4, label: 'Bolt', unit: 'mm', value: (s) => s.mech.bolt ?? 0, readout: (v) => v.toFixed(1) },
  plot: { label: 'Bolt throw vs cycle', x: (phi) => phi / 360, y: (phi) => boltOf(phi) * 100, yUnit: 'mm', xTicks: ['shut', 'cycle', 'shut'], yMin: 0 },
  chart: { label: 'Cycle chart', note: 'The slant does the work when the door closes.', markers: [] },
  layers: [{ key: 'door', label: 'Door', on: true }],
  view: PORTRAIT
    ? { target: [-0.4, -0.05, 0.1], dir: [1.5, 1.6, -2.4], radius: 1.0, radiusFigure: 1.0, radiusCompact: 1.0, minDist: 3, maxDist: 30,
        box: [[-1.75, -0.6, -0.5], [0.65, 0.6, 1.25]] }
    : { target: [-0.25, 0.0, 0.1], dir: [1.5, 1.6, -2.4], radius: 1.1, radiusFigure: 1.25, radiusCompact: 1.25, minDist: 3, maxDist: 30,
        box: [[-1.75, -0.6, -0.5], [0.65, 0.6, 1.25]] },
  compactCallouts: [1, 2, 3, 4, 5, 6],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon, springGeometry } = kit;
    const root = new THREE.Group(); scene.add(root);

    // ---- door slab (ghost) with latch case and faceplate ----
    const door = new THREE.Group(); root.add(door);
    door.add(ghost(new THREE.BoxGeometry(1.75, 1.3, 2 * DT).translate(-0.875, 0, 0)));
    const caseMat = toon('#dfe4ec', { transparent: true, opacity: 0.35, depthWrite: false });
    root.add(new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.7, 28, 1, true).rotateZ(Math.PI / 2).translate(-0.35, 0, 0), caseMat));
    root.add(ghost(new THREE.CylinderGeometry(0.115, 0.115, 0.7, 28, 1, true).rotateZ(Math.PI / 2).translate(-0.35, 0, 0)));
    const face = new THREE.Shape(); face.moveTo(-0.11, -0.32); face.lineTo(0.11, -0.32); face.lineTo(0.11, 0.32); face.lineTo(-0.11, 0.32); face.lineTo(-0.11, -0.32);
    const fh = new THREE.Path(); fh.moveTo(-BW - 0.006, -BH - 0.006); fh.lineTo(-BW - 0.006, BH + 0.006); fh.lineTo(BW + 0.006, BH + 0.006); fh.lineTo(BW + 0.006, -BH - 0.006); fh.lineTo(-BW - 0.006, -BH - 0.006); face.holes.push(fh);
    root.add(part(new THREE.ExtrudeGeometry(face, { depth: 0.02, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-0.02, 0, 0), toon('#c3ccd8')));

    // ---- bolt: box with a slanted front face (thin at +z, full at -z) ----
    const bs = new THREE.Shape();
    bs.moveTo(-BW, -0.36); bs.lineTo(-BW, 0); bs.lineTo(BW, -SLANT); bs.lineTo(BW, -0.36); bs.lineTo(-BW, -0.36);
    const boltGeo = new THREE.ExtrudeGeometry(bs, { depth: 2 * BH, bevelEnabled: false }).translate(0, 0, -BH);
    boltGeo.rotateX(-Math.PI / 2); boltGeo.rotateY(-Math.PI / 2);   // shape x -> world z, shape y -> world x, depth -> y
    const boltMat = toon('#9aa6ba');
    const bolt = new THREE.Group(); root.add(bolt);
    const bm = part(boltGeo, boltMat); bolt.add(bm);
    bolt.add(part(new THREE.CylinderGeometry(0.022, 0.022, 0.42, 12).rotateZ(Math.PI / 2).translate(-0.57, 0, 0), M.dark));
    const retrMat = toon('#c3ccd8');
    bolt.add(part(new THREE.BoxGeometry(0.04, 0.26, 0.16).translate(-0.78, 0.05, 0), retrMat));
    const springMat = toon('#c3ccd8');
    const spring = part(springGeometry(0.05, 7, 0.008), springMat, { outline: false });
    spring.rotation.z = -Math.PI / 2; root.add(spring);

    // ---- spindle, cam, handles and roses ----
    const hub = new THREE.Group(); hub.position.set(-BS, 0, 0); root.add(hub);
    hub.add(part(new THREE.BoxGeometry(0.06, 0.06, 2 * DT + 0.2), M.dark));
    const camMat = toon('#c3ccd8');
    hub.add(part(new THREE.BoxGeometry(0.05, 0.2, 0.12).translate(0, 0.1, 0), camMat));
    const handleMat = toon('#eef1f5');
    for (const s of [-1, 1]) {
      root.add(part(new THREE.CylinderGeometry(0.2, 0.22, 0.05, 32).rotateX(Math.PI / 2).translate(-BS, 0, s * (DT + 0.025)), toon('#dfe4ec')));
      const h = new THREE.Group(); h.position.z = s * (DT + 0.1); hub.add(h);
      h.add(part(new THREE.CylinderGeometry(0.055, 0.055, 0.15, 20).rotateX(Math.PI / 2).translate(0, 0, s * 0.02), handleMat));
      h.add(part(new THREE.BoxGeometry(HL, 0.09, 0.07).translate(-HL / 2, 0, s * 0.08), handleMat));
    }

    // ---- jamb with strike plate and pocket ----
    const jamb = new THREE.Group(); root.add(jamb);
    const jambMat = toon('#e3e8ef', { transparent: true, opacity: 0.55, depthWrite: false });
    const js = new THREE.Shape();
    js.moveTo(GAP, -DT); js.lineTo(0.62, -DT); js.lineTo(0.62, DT); js.lineTo(GAP, DT); js.lineTo(GAP, -DT);
    const jg = new THREE.ExtrudeGeometry(js, { depth: 1.3, bevelEnabled: false }).translate(0, 0, -0.65).rotateX(Math.PI / 2);
    jamb.add(new THREE.Mesh(jg, jambMat)); jamb.add(ghost(jg));
    const strikeMat = toon('#c3ccd8');
    const ss = new THREE.Shape(); ss.moveTo(-0.14, -0.3); ss.lineTo(0.14, -0.3); ss.lineTo(0.14, 0.3); ss.lineTo(-0.14, 0.3); ss.lineTo(-0.14, -0.3);
    const sh = new THREE.Path(); sh.moveTo(-BW - 0.012, -BH - 0.012); sh.lineTo(-BW - 0.012, BH + 0.012); sh.lineTo(BW + 0.012, BH + 0.012); sh.lineTo(BW + 0.012, -BH - 0.012); sh.lineTo(-BW - 0.012, -BH - 0.012); ss.holes.push(sh);
    jamb.add(part(new THREE.ExtrudeGeometry(ss, { depth: 0.015, bevelEnabled: false }).rotateY(Math.PI / 2).translate(GAP - 0.012, 0, 0), strikeMat));
    jamb.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 2 * BH + 0.02, 2 * BW + 0.02).translate(GAP + 0.08, 0, 0), toon('#59627a', { transparent: true, opacity: 0.22, depthWrite: false })));

    const cT = new THREE.Color(C.turn), cO = new THREE.Color(C.open), cC = new THREE.Color(C.close);
    const base = new THREE.Color('#c3ccd8'), bB = new THREE.Color('#9aa6ba'), hB = new THREE.Color('#eef1f5');
    function pose(theta) {
      const phi = mod(theta, 360), ha = handleOf(phi), b = boltOf(phi), jc = jambOf(phi);
      const ph = phi < 120 ? 0 : phi < 240 ? 1 : 2, lp = phi - ph * 120, glow = smooth(0, 15, lp) * (1 - smooth(105, 120, lp));
      hub.rotation.z = ha * D2R;
      bolt.position.x = b;
      spring.position.x = -0.55; spring.scale.y = Math.max(0.05, b + 0.19);
      jamb.position.z = jc;
      handleMat.color.copy(hB).lerp(cT, ph === 0 ? 0.5 * glow : 0);
      camMat.color.copy(base).lerp(cT, ph === 0 ? 0.6 * glow : 0);
      retrMat.color.copy(base).lerp(cT, ph === 0 ? 0.5 * glow : 0);
      springMat.color.copy(base).lerp(cO, ph === 1 ? 0.75 * glow : 0);
      boltMat.color.copy(bB).lerp(ph === 2 ? cC : cO, ph === 2 ? 0.6 * glow : ph === 1 ? 0.35 * glow : 0);
      strikeMat.color.copy(base).lerp(cC, ph === 2 ? 0.5 * glow : 0);
      state.mech.bolt = b * 100; state.mech.handle = ha; state.mech.spring = 6 + 20 * (THROW - b) / THROW;
      state.mech.latched = Math.abs(jc) < 0.004 && b > THROW - 0.005;
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'door') door.visible = on; },
      callouts: [
        { n: 1, name: 'Handle', at: (v) => hub.localToWorld(v.set(-0.8, 0.045, -DT - 0.18)) },
        { n: 2, name: 'Spindle cam', at: (v) => hub.localToWorld(v.set(0, 0.16, 0.06)) },
        { n: 3, name: 'Spring', at: (v) => v.set(-0.42, 0.05, 0.03) },
        { n: 4, name: 'Slanted bolt', at: (v) => v.set(boltOf(state.theta) - 0.05, BH, 0) },
        { n: 5, name: 'Strike plate', at: (v) => v.set(GAP, 0.25, jambOf(state.theta) - 0.1) },
        { n: 6, name: 'Door frame', at: (v) => v.set(0.45, 0.5, jambOf(state.theta) - DT) },
      ],
      readouts: [
        { label: 'Handle', value: ({ s }) => `${(s.mech.handle ?? 0).toFixed(0)} deg` },
        { label: 'Bolt out', value: ({ s }) => `${(s.mech.bolt ?? 0).toFixed(1)} mm` },
        { label: 'Spring', value: ({ s }) => `${(s.mech.spring ?? 0).toFixed(0)} N` },
        { label: 'Door', value: ({ s }) => (s.mech.latched ? { text: 'latched', cls: 'hot' } : 'free') },
      ],
    };
  },
};
