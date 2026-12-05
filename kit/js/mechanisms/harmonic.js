/* =========================================================================
   HARMONIC (STRAIN WAVE) DRIVE: an oval wave generator spins inside a thin
   flexible gear (the flexspline, 30 teeth), which sits inside a rigid ring
   with 32 internal teeth (the circular spline, fixed).
   theta = wave generator (input) angle in degrees.
   The oval pushes the flexspline out at its long axis, so the teeth mesh
   fully there (two patches, opposite each other) and are clear of the ring
   at the short axis. Radial push: w = e cos(2 x (angle - theta)), e = one
   module, so at the long axis the flex pitch circle reaches the ring's.
   The ring has 2 more teeth, so every wave generator turn the flexspline is
   walked back by 2 teeth: output = -theta x 2/30 = -theta / 15 (15:1).
   Teeth sizes are enlarged (30/32 instead of 200/202) so the flexing shows.
   The page follows one flexspline tooth (drawn in phase colour). Its angle
   from the wave generator's long axis grows at 16/15 of theta, and the long
   axis comes round every 180 degrees, so one cycle = 180 x 15/16 = 168.75.
   ========================================================================= */
import { HUES, D2R, mod, smooth } from '../kit.js';

const ZF = 30, ZC = 32, MOD = 0.08, E = MOD;
const RF = (ZF * MOD) / 2, RC = (ZC * MOD) / 2;                 // 1.2, 1.28
const R_ROOT = RF - 1.25 * MOD, R_IN = R_ROOT - 0.07, W = 0.3, RC_OUT = RC + 0.24;
const OFF = 6;                                                   // flex tooth centres at 6 + 12 k degrees
const CYC = 168.75;
const phaseOf = (phi) => (phi < CYC / 3 ? 0 : phi < (2 * CYC) / 3 ? 1 : 2);
const C = { grip: HUES.blue, lift: HUES.ochre, step: HUES.red };
const outAt = (theta) => -theta / 15;                            // flexspline (output) angle
const tooth = (a, z) => { const u = Math.abs(mod((a / (2 * Math.PI)) * z + 0.5, 1) - 0.5); return 1 - smooth(0.12, 0.3, u); };

export default {
  id: 'harmonic',
  meta: {
    pageTitle: 'How a Harmonic Drive Works',
    fig: 'Fig. 23',
    caption: 'Harmonic drive · flexspline 30 · circular spline 32 · 15 : 1',
    title: 'The gear that <em>bends</em> to slow down',
    lede: 'An oval spins inside a thin, flexible gear and squeezes its teeth into a rigid ring with two more teeth. Huge gear ratios in one small, flat step.',
    titleBlock: { title: 'Harmonic drive', dwg: 'GTR-23-169' },
    alt: 'Interactive 3D harmonic drive with oval wave generator, flexspline and circular spline',
    layout: 'figure',
  },
  cycle: CYC,
  start: 115.7,
  phases: [
    { name: 'Teeth in mesh', nick: 'grip', list: 'Grip', short: 'GRIP', key: 'Tooth engaged', color: C.grip,
      text: 'The long side of the spinning oval pushes this part of the thin gear outwards, so its teeth sit deep in the gaps of the fixed outer ring. Two patches of teeth, on opposite sides, always grip like this.' },
    { name: 'Lifted clear', nick: 'lift', list: 'Lift', short: 'LIFT', key: 'Tooth free', color: C.lift,
      text: 'The oval turns on. Under its short side the thin gear relaxes inwards, and the marked tooth lifts right out of the outer ring, free to shift sideways.' },
    { name: 'Drops back in', nick: 'step', list: 'Step', short: 'STEP', key: 'Tooth re-engaging', color: C.step,
      text: 'The other end of the oval arrives and pushes the tooth back in. But the outer ring has two more teeth than the thin gear, so the tooth lands one gap further back than before.' },
  ],
  bounds: () => [0, CYC / 3, (2 * CYC) / 3],
  instances: { count: 1, label: 'Tooth', short: 'Tooth', offset: [0] },
  driver: {
    inputLabel: 'Motor speed',
    inputHint: 'Every turn of the oval walks the thin gear back two teeth: 15 to 1 here, over 100 to 1 in real robot joints.',
    input: 0.0,
    target: (x) => 1000 + 2000 * x,
    inputFormat: (x) => `${Math.round(1000 + 2000 * x)} rpm motor`,
    inertia: 1.5,
    degPerSec: (rpm) => (rpm / 60) * 360,
  },
  speeds: [950, 150, 30],
  speed: 950,
  gauge: { max: 3200, red: 3000, minor: 100, major: 500, tick: (v) => v / 100, label: 'RPM x100', unit: 'rpm', value: (s) => s.rate, readout: (v) => Math.round(v) },
  plot: { label: 'Tooth depth in mesh', x: (phi) => phi / CYC, y: (phi) => 50 + 50 * Math.cos(2 * D2R * ((phi * 16) / 15 - 30)), yUnit: '% engaged', xTicks: ['0°', 'oval angle', `${CYC}°`], yMin: 100 },
  chart: { label: 'Cycle chart', note: 'Each half turn of the oval, every tooth steps back one gap. Thirty teeth, two steps a turn: 15 to 1.', markers: [] },
  layers: [{ key: 'ring', label: 'Outer ring', on: true }, { key: 'oval', label: 'Wave generator', on: true }],
  view: { target: [0, 0, 0], dir: [0.7, 1.0, 6.4], radius: 1.7, radiusFigure: 1.7, radiusCompact: 1.55, minDist: 4, maxDist: 30,
          box: [[-1.55, -1.55, -0.4], [1.55, 1.55, 0.9]] },
  compactCallouts: [1, 2, 3, 4, 5, 6],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, markLine, toon, INK } = kit;
    const root = new THREE.Group(); scene.add(root);
    const g = new THREE.Group(); g.rotation.z = 60 * D2R; root.add(g);      // turned so the followed tooth works at the top

    /* circular spline: fixed ring with 32 internal teeth (tooth centred on 0 deg) */
    const ringG = new THREE.Group(); g.add(ringG);
    const rs = new THREE.Shape(); rs.absarc(0, 0, RC_OUT, 0, Math.PI * 2, false);
    const h = new THREE.Path(), KC = ZC * 24;
    for (let k = 0; k <= KC; k++) { const a = -(k / KC) * Math.PI * 2, r = RC + 1.15 * MOD - 2.2 * MOD * tooth(a, ZC); k ? h.lineTo(r * Math.cos(a), r * Math.sin(a)) : h.moveTo(r * Math.cos(a), r * Math.sin(a)); }
    rs.holes.push(h);
    ringG.add(part(new THREE.ExtrudeGeometry(rs, { depth: W, bevelEnabled: false, curveSegments: 64 }).translate(0, 0, -W / 2 - 0.02), M.steel));
    for (let k = 0; k < 6; k++) { const a = k * 60 * D2R, b = part(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 16).rotateX(Math.PI / 2), M.dark); b.position.set((RC_OUT - 0.1) * Math.cos(a), (RC_OUT - 0.1) * Math.sin(a), W / 2 - 0.01); ringG.add(b); }
    const back = ghost(new THREE.CylinderGeometry(RC_OUT, RC_OUT, 0.04, 64).rotateX(Math.PI / 2)); back.position.z = -W / 2 - 0.12; g.add(back);

    /* flexspline: a flat ribbon with a toothed outer edge, rebuilt each frame from the bend */
    const KF = ZF * 20, NV = KF * 2;
    const pos = new Float32Array(NV * 2 * 3), nrm = new Float32Array(NV * 2 * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    for (let i = 0; i < NV * 2; i++) nrm[i * 3 + 2] = i < NV ? 1 : -1;
    geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    const idx = [];
    for (let k = 0; k < KF; k++) {
      const a = 2 * k, b = 2 * k + 1, c = 2 * ((k + 1) % KF), d = c + 1;
      idx.push(a, c, b, b, c, d);                       // front (outer = even, inner = odd)
      idx.push(NV + a, NV + b, NV + c, NV + b, NV + d, NV + c);
      idx.push(a, NV + a, c, c, NV + a, NV + c);        // outer side wall
    }
    geo.setIndex(idx);
    const flexMat = toon(0xeef1f5);
    const flex = new THREE.Mesh(geo, flexMat); g.add(flex);
    const outerLine = new THREE.LineLoop(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: INK }));
    const innerLine = new THREE.LineLoop(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: INK }));
    g.add(outerLine, innerLine);
    const oP = new Float32Array(KF * 3), iP = new Float32Array(KF * 3);
    outerLine.geometry.setAttribute('position', new THREE.BufferAttribute(oP, 3));
    innerLine.geometry.setAttribute('position', new THREE.BufferAttribute(iP, 3));
    const baseOut = [], baseAng = [];
    for (let k = 0; k < KF; k++) { const a = (k / KF) * Math.PI * 2; baseAng.push(a); baseOut.push(R_ROOT + 2.2 * MOD * tooth(a - OFF * D2R, ZF)); }

    /* followed tooth marker (tooth 2 sits at 30 deg at theta 0) and a red reference tooth mark */
    const markMat = toon(C.grip);
    const marker = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.17, 0.05), markMat); g.add(marker);

    /* wave generator: oval cam (same bend law) + bearing line + hub + input shaft */
    const oval = new THREE.Group(); g.add(oval);
    const os = new THREE.Shape(), KO = 120;
    for (let k = 0; k <= KO; k++) { const a = (k / KO) * Math.PI * 2, r = R_IN - 0.03 + E * Math.cos(2 * a); k ? os.lineTo(r * Math.cos(a), r * Math.sin(a)) : os.moveTo(r * Math.cos(a), r * Math.sin(a)); }
    os.holes.push(new THREE.Path().absarc(0, 0, 0.12, 0, Math.PI * 2, true));
    oval.add(part(new THREE.ExtrudeGeometry(os, { depth: W - 0.04, bevelEnabled: false }).translate(0, 0, -(W - 0.04) / 2), M.alloy));
    oval.add(part(new THREE.CylinderGeometry(0.12, 0.12, 0.9, 24).rotateX(Math.PI / 2).translate(0, 0, 0.35), M.dark));
    const axis = new THREE.Mesh(new THREE.BoxGeometry(2 * (R_IN - 0.1), 0.04, 0.02), toon(0xe5482f)); axis.position.z = W / 2 - 0.01; oval.add(axis);

    const bend = (aw, theta) => E * Math.cos(2 * (aw - theta * D2R));
    const cols = [new THREE.Color(C.grip), new THREE.Color(C.lift), new THREE.Color(C.step)];
    function pose(theta) {
      const o = outAt(theta) * D2R, z1 = W / 2, z0 = -W / 2;
      for (let k = 0; k < KF; k++) {
        const aw = baseAng[k] + o, w = bend(aw, theta), c = Math.cos(aw), s = Math.sin(aw);
        const ro = baseOut[k] + w, ri = R_IN + w;
        const j = 2 * k * 3;
        pos[j] = ro * c; pos[j + 1] = ro * s; pos[j + 2] = z1;
        pos[j + 3] = ri * c; pos[j + 4] = ri * s; pos[j + 5] = z1;
        const b = (NV + 2 * k) * 3;
        pos[b] = ro * c; pos[b + 1] = ro * s; pos[b + 2] = z0;
        pos[b + 3] = ri * c; pos[b + 4] = ri * s; pos[b + 5] = z0;
        oP[k * 3] = ro * c; oP[k * 3 + 1] = ro * s; oP[k * 3 + 2] = z1 + 0.002;
        iP[k * 3] = ri * c; iP[k * 3 + 1] = ri * s; iP[k * 3 + 2] = z1 + 0.002;
      }
      geo.attributes.position.needsUpdate = true; geo.computeBoundingSphere();
      outerLine.geometry.attributes.position.needsUpdate = true; innerLine.geometry.attributes.position.needsUpdate = true;
      oval.rotation.z = theta * D2R;
      const at = (deg, rOff, obj, zz) => { const aw = deg * D2R + o, r = rOff + bend(aw, theta); obj.position.set(r * Math.cos(aw), r * Math.sin(aw), zz); obj.rotation.z = aw - Math.PI / 2; };
      at(30, R_ROOT + 1.1 * MOD, marker, z1 + 0.03);
      markMat.color.copy(cols[phaseOf(mod(theta, CYC))]);
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'ring') ringG.visible = on; if (key === 'oval') oval.visible = on; },
      callouts: [
        { n: 1, name: 'Wave generator (oval)', at: (v) => oval.localToWorld(v.set(0.55, 0.0, W / 2)) },
        { n: 2, name: 'Flexspline (thin gear)', at: (v) => { const aw = (-60 + outAt(state.theta)) * D2R; const r = R_IN + 0.04 + bend(aw, state.theta); return g.localToWorld(v.set(r * Math.cos(aw), r * Math.sin(aw), W / 2)); } },
        { n: 3, name: 'Circular spline (fixed)', at: (v) => g.localToWorld(v.set(-(RC_OUT - 0.08) * 0.7, -(RC_OUT - 0.08) * 0.7, W / 2 - 0.02)) },
        { n: 4, name: 'Followed tooth', at: (v) => marker.localToWorld(v.set(0, 0.04, 0.02)) },
        { n: 5, name: 'Teeth in mesh', at: (v) => { const a = state.theta * D2R; return g.localToWorld(v.set(RC * Math.cos(a), RC * Math.sin(a), W / 2)); } },
        { n: 6, name: 'Input shaft', at: (v) => oval.localToWorld(v.set(0, 0.08, 0.75)) },
        { n: 7, name: 'Teeth clear', at: (v) => { const a = state.theta * D2R + Math.PI / 2; return g.localToWorld(v.set((RC - 0.05) * Math.cos(a), (RC - 0.05) * Math.sin(a), W / 2)); } },
      ],
      readouts: [
        { label: 'Oval turns', value: ({ s }) => `${(s.theta / 360).toFixed(2)}` },
        { label: 'Output turned', value: ({ s }) => `${(-s.theta / 15).toFixed(1)}°` },
        { label: 'Tooth', value: ({ phi }) => [{ text: 'gripping', cls: 'on' }, 'lifted clear', { text: 'stepping back', cls: 'hot' }][phaseOf(phi)] },
        { label: 'Ratio', value: () => '15 : 1, backwards' },
      ],
    };
  },
};
