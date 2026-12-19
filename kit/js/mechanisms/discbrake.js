/* =========================================================================
   HYDRAULIC CAR BRAKE (pedal, master cylinder, line, fixed disc caliper).
   The pedal is a lever: the pushrod sits a quarter of the way from the pivot
   to the foot, so the master piston gets 4 times the foot force. Brake fluid
   cannot be squeezed, so the same pressure reaches the caliper. The caliper
   pistons have 2.5 times the diameter of the master piston, 6.25 times the
   area, so each one pushes 6.25 times harder than the master piston, and the
   pads squeeze the spinning disc from both sides. The pedal travels a long
   way, the pads only a hair. Releasing, the square rubber seals pull the
   pistons back and the disc turns freely.
   1 unit ~ 100 mm for the pedal; the brake corner is drawn smaller.
   Pedal and master cylinder in XY at the top, disc in XY (axis Z) below,
   caliper pistons and pads act along Z.
   Cycle 360: 0..120 press, 120..240 clamp, 240..360 release.
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const PVX = -0.7, PVY = 2.25, ARM = 0.32, PED = 1.28;   // pedal pivot, pushrod arm, pedal length
const LEVER = PED / ARM;                                 // 4
const RM = 0.06, RC = 0.15, AREA = (RC / RM) ** 2;      // master and caliper bores, 6.25
const SMAX = 0.15, GAP = SMAX * RM * RM / (2 * RC * RC); // master stroke; pad travel each side (0.012)
const MY = PVY - ARM, DX = 0.45, DY = 0.55, DR = 0.55, DT = 0.05;  // master axis height, disc centre, radius, thickness
const FOOT = 200, BAR = FOOT * LEVER / (Math.PI * 0.01 * 0.01) / 1e5;   // 25 bar with a 20 mm master bore
const PAD_N = BAR * 1e5 * Math.PI * 0.025 * 0.025;                       // per caliper piston, 50 mm bore
const C = { press: HUES.blue, clamp: HUES.red, rel: HUES.ochre };

const strokeOf = (phi) => { const p = mod(phi, 360); if (p < 120) return SMAX * smooth(8, 92, p); if (p < 240) return SMAX * (1 + 0.04 * smooth(120, 150, p)); return SMAX * 1.04 * (1 - smooth(248, 330, p)); };
const pressOf = (phi) => { const p = mod(phi, 360); if (p < 120) return 0.08 * smooth(80, 118, p); if (p < 240) return 0.08 + 0.92 * smooth(120, 150, p); return 1 - smooth(246, 272, p); };
const alphaOf = (phi) => Math.asin(clamp01(strokeOf(phi) / ARM)) / D2R;
const padOf = (phi) => Math.min(GAP, strokeOf(phi) * RM * RM / (2 * RC * RC));
const wOf = (phi) => { const p = mod(phi, 360); if (p < 120) return 1; if (p < 240) return 1 - smooth(122, 222, p); return smooth(272, 350, p); };
// closed-form disc angle: cumulative table of the wheel speed over one cycle
const TAB = [0]; for (let i = 1; i <= 720; i++) TAB.push(TAB[i - 1] + 0.5 * (wOf((i - 0.5) / 2)));
const TOTAL = TAB[720], SPIN = 1.6 * D2R;                // disc degrees per cycle degree at full speed
const discOf = (theta) => { const n = Math.floor(theta / 360), p = mod(theta, 360), i = Math.floor(p * 2), f = p * 2 - i; return SPIN * (n * TOTAL + TAB[i] + f * (TAB[Math.min(720, i + 1)] - TAB[i])); };

export default {
  id: 'discbrake',
  meta: {
    pageTitle: 'How Hydraulic Car Brakes Work',
    fig: 'Fig. 55',
    caption: 'Hydraulic disc brake · pedal lever · master cylinder · caliper pistons · pads',
    title: 'How your foot <em>stops a whole car</em>',
    lede: 'The pedal is a lever, and the brake fluid carries the push to pistons with six times the area. A gentle push becomes a squeeze of thousands of newtons on the disc.',
    titleBlock: { title: 'Disc brake', dwg: 'KIT-55-360' },
    alt: 'Interactive 3D hydraulic brake with pedal, pushrod, master cylinder, reservoir, brake line, caliper pistons, pads and a spinning disc',
    layout: 'figure',
  },
  cycle: 360,
  start: 260.04,
  phases: [
    { name: 'Press', nick: 'push', list: 'Press', short: 'PRESS', key: 'Pedal pushes fluid down the line', color: C.press,
      text: 'Press the pedal and it pushes a small piston into the master cylinder. Brake fluid cannot be squeezed, so it pushes the caliper pistons and the pads close in on the disc.' },
    { name: 'Clamp', nick: 'squeeze', list: 'Clamp', short: 'CLAMP', key: 'Big pistons, big squeeze', color: C.clamp,
      text: 'The same pressure acts on pistons with six times the area, so they push six times harder. The pads squeeze the spinning disc and friction slows the wheel.' },
    { name: 'Release', nick: 'free', list: 'Release', short: 'RELEASE', key: 'Seals pull the pistons back', color: C.rel,
      text: 'Let go and the pressure drops. Rubber seals pull the pistons back a hair, the pads let go, and the disc spins freely again.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Brake', short: 'Brake', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'Stops per minute.',
    input: 0.05,
    target: (x) => 3 + 27 * x,
    inputFormat: (x) => `${(3 + 27 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [2, 1, 0.5],
  speed: 2,
  gauge: { max: 30, red: 31, minor: 1, major: 5, label: 'Fluid', unit: 'bar', value: (s) => s.mech.bar ?? 0, readout: (v) => v.toFixed(0) },
  plot: { label: 'Fluid pressure vs cycle', x: (phi) => phi / 360, y: (phi) => pressOf(phi) * BAR, yUnit: 'bar', xTicks: ['off', 'cycle', 'off'], yMin: 0 },
  chart: { label: 'Cycle chart', note: 'Long pedal travel, tiny pad travel, big squeeze.', markers: [] },
  layers: [{ key: 'caliper', label: 'Caliper', on: true }],
  view: PORTRAIT
    ? { target: [0.05, 1.18, 0], dir: [1.6, 0.7, 2.6], radius: 1.12, radiusFigure: 1.12, radiusCompact: 1.12, minDist: 3, maxDist: 30,
        box: [[-0.85, 0, -0.35], [1.0, 2.35, 0.35]] }
    : { target: [0.05, 1.18, 0], dir: [1.6, 0.7, 2.6], radius: 1.3, radiusFigure: 1.3, radiusCompact: 1.4, minDist: 3, maxDist: 30,
        box: [[-0.85, 0, -0.35], [1.0, 2.35, 0.35]] },
  compactCallouts: [1, 2, 3, 4, 5, 6, 7],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon, stream } = kit;
    const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
    const root = new THREE.Group(); scene.add(root);
    const metal = toon('#dfe4ec');
    const fluidMat = toon('#f0c66e', { transparent: true, opacity: 0.5, depthWrite: false });

    // ---- pedal on its pivot, pushrod ----
    root.add(part(new THREE.BoxGeometry(0.22, 0.08, 0.2).translate(PVX, PVY + 0.04, 0), metal));
    root.add(part(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 16).rotateX(Math.PI / 2).translate(PVX, PVY, 0), M.dark));
    const pedal = new THREE.Group(); pedal.position.set(PVX, PVY, 0); root.add(pedal);
    const pedalMat = toon('#e3e8ef');
    pedal.add(part(new THREE.BoxGeometry(0.06, PED, 0.06).translate(0, -PED / 2, 0), pedalMat));
    pedal.add(part(new THREE.BoxGeometry(0.06, 0.24, 0.26).translate(0.03, -PED, 0), toon('#a4afbe')));
    const rod = part(new THREE.CylinderGeometry(0.018, 0.018, 1, 12).rotateZ(Math.PI / 2).translate(0.5, 0, 0), M.dark); root.add(rod);

    // ---- master cylinder with reservoir ----
    const MX0 = -0.48, MX1 = 0.12;
    const xc = (r, x0, x1) => new THREE.CylinderGeometry(r, r, x1 - x0, 40, 1, true).rotateZ(Math.PI / 2).translate((x0 + x1) / 2, MY, 0);
    root.add(new THREE.Mesh(xc(RM + 0.02, MX0, MX1), M.glass));
    root.add(ghost(xc(RM + 0.02, MX0, MX1)));
    root.add(part(new THREE.CylinderGeometry(RM + 0.02, RM + 0.02, 0.02, 32).rotateZ(Math.PI / 2).translate(MX1, MY, 0), metal));
    const resv = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.14).translate(-0.18, MY + 0.2, 0), M.glass); root.add(resv);
    root.add(ghost(new THREE.BoxGeometry(0.24, 0.2, 0.14).translate(-0.18, MY + 0.2, 0)));
    root.add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.12).translate(-0.18, MY + 0.16, 0), toon('#f0c66e', { transparent: true, opacity: 0.4, depthWrite: false })));
    const master = new THREE.Group(); root.add(master);
    const mpMat = toon('#c3ccd8');
    master.add(part(new THREE.CylinderGeometry(RM - 0.004, RM - 0.004, 0.12, 32).rotateZ(Math.PI / 2).translate(0.06, 0, 0), mpMat));
    const mFluid = new THREE.Mesh(new THREE.CylinderGeometry(RM - 0.006, RM - 0.006, 1, 24).rotateZ(Math.PI / 2).translate(-0.5, 0, 0), fluidMat); root.add(mFluid);
    const mSpring = part(kit.springGeometry(RM * 0.7, 6, 0.008).rotateZ(-Math.PI / 2), M.dark, { edges: 0 }); root.add(mSpring);

    // ---- brake line ----
    const lineCv = new THREE.CatmullRomCurve3([V(MX1, MY), V(0.38, MY - 0.03), V(DX, MY - 0.3), V(DX, 1.32)], false, 'catmullrom', 0.2);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(lineCv, 40, 0.022, 12, false), M.glass));
    root.add(new THREE.Mesh(new THREE.TubeGeometry(lineCv, 40, 0.014, 8, false), fluidMat));

    // ---- disc with hub and timing mark ----
    const disc = new THREE.Group(); disc.position.set(DX, DY, 0); root.add(disc);
    const discMat = toon('#c3ccd8');
    disc.add(part(new THREE.CylinderGeometry(DR, DR, DT, 72).rotateX(Math.PI / 2), discMat));
    disc.add(part(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 48).rotateX(Math.PI / 2).translate(0, 0, 0.05), metal));
    for (let k = 0; k < 5; k++) { const a = k * 2 * Math.PI / 5; disc.add(part(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 12).rotateX(Math.PI / 2).translate(0.12 * Math.cos(a), 0.12 * Math.sin(a), 0.06), M.dark)); }
    disc.add(part(new THREE.BoxGeometry(0.3, 0.03, 0.01).translate(0.38, 0, DT / 2 + 0.006), toon('#e5482f'), { edges: 0, outline: false }));

    // ---- fixed caliper: body, two opposed pistons, two pads ----
    const caliper = new THREE.Group(); root.add(caliper);
    const CY = DY + DR - 0.1;
    caliper.add(ghost(new THREE.BoxGeometry(0.5, 0.36, 0.56).translate(DX, CY + 0.06, 0)));
    caliper.add(part(new THREE.BoxGeometry(0.5, 0.08, 0.56).translate(DX, CY + 0.2, 0), metal));
    const pistons = [], pads = [];
    const cpMat = toon('#c3ccd8'), padMat = toon('#a4afbe');
    for (const sg of [-1, 1]) {
      const pg = new THREE.Group(); root.add(pg);
      pg.add(part(new THREE.CylinderGeometry(RC, RC, 0.1, 40).rotateX(Math.PI / 2), cpMat));
      const fl = new THREE.Mesh(new THREE.CylinderGeometry(RC - 0.005, RC - 0.005, 1, 32).rotateX(Math.PI / 2).translate(0, 0, 0.5), fluidMat); root.add(fl);
      const pad = new THREE.Group(); root.add(pad);
      pad.add(part(new THREE.BoxGeometry(0.42, 0.2, 0.03), padMat));
      pad.add(part(new THREE.BoxGeometry(0.44, 0.22, 0.012).translate(0, 0, sg * 0.021), metal));
      pistons.push({ pg, fl, sg }); pads.push({ pad, sg });
    }

    // ---- fluid stream along the line ----
    const fwd = stream([V(-0.3, MY, 0), V(MX1, MY), V(0.38, MY - 0.03), V(DX, MY - 0.3), V(DX, 1.32), V(DX, CY + 0.1, 0.2)], C.press, { count: 26, size: 6, parent: root });
    const back = stream([V(DX, CY + 0.1, 0.2), V(DX, 1.32), V(DX, MY - 0.3), V(0.38, MY - 0.03), V(MX1, MY), V(-0.3, MY, 0)], C.rel, { count: 26, size: 6, parent: root });

    const base = new THREE.Color('#c3ccd8'), pBase = new THREE.Color('#e3e8ef'), padBase = new THREE.Color('#a4afbe'), fBase = new THREE.Color('#f0c66e');
    const cP = new THREE.Color(C.press), cC = new THREE.Color(C.clamp), cR = new THREE.Color(C.rel);
    let last = state.theta, lastS = strokeOf(state.theta);
    function pose(theta, dt, s) {
      const phi = mod(theta, 360), st = strokeOf(phi), a = alphaOf(phi), pr = pressOf(phi), gap = padOf(phi);
      const ph = phi < 120 ? 0 : phi < 240 ? 1 : 2, lp = phi - ph * 120, glow = smooth(0, 12, lp) * (1 - smooth(108, 120, lp));
      pedal.rotation.z = a * D2R;
      const rx = PVX + ARM * Math.sin(a * D2R);
      const px = MX0 + 0.1 + st;                       // piston back face
      rod.position.set(rx, MY, 0); rod.scale.x = Math.max(0.01, px - rx);
      master.position.set(px, MY, 0);
      mFluid.position.set(MX1, MY, 0); mFluid.scale.x = Math.max(0.01, MX1 - (px + 0.12));
      mSpring.position.set(px + 0.12, MY, 0); mSpring.scale.x = Math.max(0.02, MX1 - px - 0.12);
      disc.rotation.z = -discOf(theta);
      const zc = DT / 2 + 0.015 + (GAP - gap) * 4;      // pad face distance from the disc (gap drawn 4x)
      for (const { pg, fl, sg } of pistons) {
        pg.position.set(DX, CY, sg * (zc + 0.03 + 0.05));
        fl.position.set(DX, CY, sg * (zc + 0.03 + 0.1)); fl.scale.z = sg * Math.max(0.01, 0.27 - (zc + 0.13));
      }
      for (const { pad, sg } of pads) pad.position.set(DX, CY - 0.02, sg * (zc + 0.015));
      const d = theta - last; last = theta;
      const ds = st - lastS; lastS = st;
      if (Math.abs(d) < 180) { fwd.advance(Math.max(0, ds) * 6); back.advance(Math.max(0, -ds) * 6); }
      fwd.mat.opacity = ph === 0 && phi > 8 && phi < 95 ? 0.95 : 0; back.mat.opacity = ph === 2 && phi > 248 && phi < 332 ? 0.95 : 0;
      pedalMat.color.copy(pBase).lerp(cP, ph === 0 ? 0.45 * glow : 0);
      mpMat.color.copy(base).lerp(cP, ph === 0 ? 0.5 * glow : 0);
      cpMat.color.copy(base).lerp(ph === 1 ? cC : cR, ph === 1 ? 0.55 * glow : ph === 2 ? 0.4 * glow : 0);
      padMat.color.copy(padBase).lerp(cC, ph === 1 ? 0.6 * glow : 0);
      fluidMat.color.copy(fBase).lerp(ph === 1 ? cC : ph === 0 ? cP : cR, 0.3 * glow);
      discMat.color.copy(base).lerp(cC, ph === 1 ? 0.06 * glow : 0);
      s.mech.bar = pr * BAR; s.mech.foot = pr * FOOT; s.mech.w = wOf(phi); s.mech.pad = pr * PAD_N;
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'caliper') caliper.visible = on; },
      callouts: [
        { n: 1, name: 'Brake pedal', at: (v) => pedal.localToWorld(v.set(0.04, -PED + 0.05, 0.13)) },
        { n: 2, name: 'Pivot', at: (v) => v.set(PVX, PVY, 0.08) },
        { n: 3, name: 'Master cylinder', at: (v) => v.set(MX1 - 0.08, MY - RM - 0.02, 0.05) },
        { n: 4, name: 'Brake line', at: (v) => v.set(DX, MY - 0.5, 0.02) },
        { n: 5, name: 'Caliper piston', at: (v) => pistons[1].pg.localToWorld(v.set(RC * 0.7, 0, 0.05)) },
        { n: 6, name: 'Brake pad', at: (v) => pads[1].pad.localToWorld(v.set(-0.2, -0.08, 0.02)) },
        { n: 7, name: 'Disc', at: (v) => v.set(DX - DR * 0.7, DY - DR * 0.5, DT / 2) },
        { n: 8, name: 'Fluid tank', at: (v) => v.set(-0.28, MY + 0.26, 0.07) },
      ],
      readouts: [
        { label: 'Foot', value: ({ s }) => `${Math.round(s.mech.foot ?? 0)} N` },
        { label: 'Fluid', value: ({ s }) => `${Math.round(s.mech.bar ?? 0)} bar` },
        { label: 'Each pad', value: ({ s }) => ((s.mech.pad ?? 0) > 500 ? { text: `${Math.round((s.mech.pad ?? 0) / 100) * 100} N`, cls: 'hot' } : `${Math.round((s.mech.pad ?? 0) / 100) * 100} N`) },
        { label: 'Wheel', value: ({ s }) => `${Math.round(50 * (s.mech.w ?? 0))} km/h` },
      ],
    };
  },
};
