/* =========================================================================
   OPEN DIFFERENTIAL: drive pinion, crown wheel, differential case, two spider
   gears on a cross pin and two side gears on the axle shafts.
   theta = crown wheel (case) angle in degrees. Pinion 9 teeth, crown 36, so
   the propshaft turns 4 times per case turn. Spider and side gears 12 teeth.
   The gears always obey  left + right = 2 x case. Write the axles as
   left = case - s, right = case + s; s is how far the spiders have spun
   (spider spin relative to the case = s, since spider and side gears match).
   The cycle shows three driving situations, 360 case degrees each:
     Straight  both wheels the same speed, spiders do not spin (s fixed)
     Corner    turning left: left wheel 30 percent slower, right 30 faster
     Ice       right wheel on ice: left (gripping) stops, right spins at 2x
   s is written piecewise from theta (closed form, so stepping works).
   ========================================================================= */
import { HUES, D2R, mod, smooth } from '../kit.js';

const PH = 360, CYC = 3 * PH, ZP = 9, ZC = 36, ZG = 12;
const phaseOf = (phi) => (phi < PH ? 0 : phi < 2 * PH ? 1 : 2);
const C = { str: HUES.blue, turn: HUES.ochre, ice: HUES.red };
const sAt = (theta) => {                    // per cycle s gains 0 + 0.3 x 360 + 360 = 468
  const n = Math.floor(theta / CYC), phi = theta - n * CYC;
  const s = phi < PH ? 0 : phi < 2 * PH ? 0.3 * (phi - PH) : 0.3 * PH + (phi - 2 * PH);
  return n * 468 + s;
};
const SPLIT = [[100, 100], [70, 130], [0, 200]];
const XC = -0.42, CR_OUT = 0.82, CR_IN = 0.56, XW = 1.25, RW = 0.4;

export default {
  id: 'differential',
  meta: {
    pageTitle: 'How a Car Differential Works',
    fig: 'Fig. 22',
    caption: 'Open differential · pinion 9 · crown 36 · spider and side gears 12',
    title: 'Why your wheels <em>can turn at different speeds</em>',
    lede: 'In a corner the outside wheel has further to go. The differential lets each wheel take its own speed while the engine pushes both.',
    titleBlock: { title: 'Open differential', dwg: 'GTR-22-1080' },
    alt: 'Interactive 3D open differential with crown wheel, spider gears and side gears',
    layout: 'figure',
  },
  cycle: CYC,
  start: 828.3,
  phases: [
    { name: 'Driving straight', nick: 'straight', list: 'Straight', short: 'STRAIGHT', key: 'Wheels equal', color: C.str,
      text: 'The propshaft turns the pinion, the pinion turns the big crown wheel and the case bolted to it. The spider gears ride round with the case without spinning, pushing both side gears equally, so both wheels turn at the same speed.' },
    { name: 'Turning a corner', nick: 'corner', list: 'Corner', short: 'CORNER', key: 'Spiders spin', color: C.turn,
      text: 'In a left turn the right wheel has further to go. Now the spider gears start to spin on their pin. They slow the left side gear and speed up the right one by exactly the same amount, so the average still matches the case.' },
    { name: 'One wheel on ice', nick: 'ice', list: 'Ice', short: 'ICE', key: 'One wheel slips', color: C.ice,
      text: 'The catch: the power always takes the easy way. With the right wheel on ice, the spiders spin flat out, the gripping left wheel stops dead and the icy one spins at twice the speed. The car goes nowhere.' },
  ],
  bounds: () => [0, PH, 2 * PH],
  instances: { count: 1, label: 'Diff', short: 'Diff', offset: [0] },
  driver: {
    inputLabel: 'Road speed',
    inputHint: 'The case always turns at the average of the two wheels.',
    input: 0.0,
    target: (x) => 10 + 90 * x,
    inputFormat: (x) => `${Math.round(10 + 90 * x)} km/h`,
    inertia: 1.5,
    degPerSec: (kmh) => (kmh / 3.6 / 2.0) * 360,      // 2 m tyre circumference
  },
  speeds: [15, 4, 1],
  speed: 15,
  gauge: { max: 110, red: 100, minor: 5, major: 10, label: 'km/h', unit: 'km/h', value: (s) => s.rate, readout: (v) => Math.round(v) },
  plot: { label: 'Right wheel vs case', x: (phi) => phi / CYC, y: (phi) => SPLIT[phaseOf(phi)][1], yUnit: '% of case', xTicks: ['0', 'case angle', '3 turns'], yMin: 200 },
  chart: { label: 'Cycle chart', note: 'Left plus right always equals twice the case. That is the whole trick, and the reason cars get stuck on ice.', markers: [] },
  layers: [{ key: 'case', label: 'Case', on: true }, { key: 'wheels', label: 'Wheels', on: true }],
  view: { target: [0, -0.35, 0], dir: [1.5, 2.6, 5.2], radius: 1.75, radiusFigure: 1.75, radiusCompact: 1.7, minDist: 4, maxDist: 30,
          box: [[-1.45, -1.9, -0.9], [1.45, 0.9, 0.9]] },
  compactCallouts: [1, 2, 3, 4, 5, 6, 7],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, markLine, toon } = kit;
    const root = new THREE.Group(); scene.add(root);
    const xCylG = (r, len, seg = 24) => new THREE.CylinderGeometry(r, r, len, seg).rotateZ(Math.PI / 2);
    const tooth = (a, z) => { const u = Math.abs(mod((a / (2 * Math.PI)) * z + 0.5, 1) - 0.5); return 1 - smooth(0.13, 0.3, u); };
    // bevel gear along +Y: big end at -h/2, small end (toward the cone apex) at +h/2, tooth centred on local angle 0 (+X)
    const bevel = (z, rBig, rSmall, h, depth) => {
      const g = new THREE.CylinderGeometry(rSmall, rBig, h, z * 8, 2, false), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), zz = p.getZ(i), r = Math.hypot(x, zz);
        if (r < 1e-4) continue;
        const a = Math.atan2(-zz, x), rr = r - depth * (r / rBig) * (1 - tooth(a, z));
        p.setXYZ(i, (x / r) * rr, y, (zz / r) * rr);
      }
      g.computeVertexNormals(); return g;
    };

    /* propshaft + pinion (axis along Y, apex up at the axle line) */
    const pinion = new THREE.Group(); pinion.position.set(XC + 0.21, -0.62, 0); root.add(pinion);
    pinion.add(part(bevel(ZP, 0.2, 0.12, 0.26, 0.05), M.alloy));
    pinion.add(part(new THREE.CylinderGeometry(0.075, 0.075, 1.2, 20).translate(0, -0.72, 0), M.dark));
    const red = toon(0xe5482f);
    const mkP = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.5, 0.03), red); mkP.position.set(0.07, -0.8, 0); pinion.add(mkP);
    const yoke = part(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 20).translate(0, -1.3, 0), M.steel); pinion.add(yoke);

    /* crown wheel + case + cross pin + spiders (all turn about X with theta) */
    const cage = new THREE.Group(); root.add(cage);
    const crownMat = toon(0xc3ccd8);
    const crown = part(bevel(ZC, CR_OUT, CR_IN, 0.12, 0.055).rotateZ(-Math.PI / 2), crownMat);   // teeth face +X
    crown.position.x = XC; cage.add(crown);
    const crownHub = part(new THREE.RingGeometry(0.2, CR_IN, 48).rotateY(Math.PI / 2), M.steel); crownHub.position.x = XC - 0.061; cage.add(crownHub);
    const mkCr = markLine(0.16, CR_OUT - 0.18); mkCr.rotation.y = -Math.PI / 2; mkCr.position.x = XC - 0.07; cage.add(mkCr);
    const caseG = new THREE.Group(); cage.add(caseG);
    const shell = ghost(new THREE.SphereGeometry(0.44, 28, 16).scale(1.1, 1, 1)); caseG.add(shell);
    const crossPin = part(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 12), M.dark); caseG.add(crossPin);
    const spiders = [1, -1].map((sy) => {
      const g = new THREE.Group(); g.position.y = sy * 0.24; if (sy > 0) g.rotation.z = Math.PI; caseG.add(g);
      const spin = new THREE.Group(); g.add(spin);
      spin.add(part(bevel(ZG, 0.17, 0.1, 0.12, 0.04), sy > 0 ? M.valve : M.steel));
      const mk = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.1).translate(0, 0, 0.07), red); mk.position.y = -0.065; spin.add(mk);
      return { spin, sy };
    });

    /* side gears, axles and wheels */
    const axleL = new THREE.Group(), axleR = new THREE.Group(); root.add(axleL, axleR);
    const sideL = part(bevel(ZG, 0.17, 0.1, 0.12, 0.04).rotateZ(-Math.PI / 2), M.alloy); sideL.position.x = -0.24; axleL.add(sideL);
    const sideR = part(bevel(ZG, 0.17, 0.1, 0.12, 0.04).rotateZ(Math.PI / 2), M.alloy); sideR.position.x = 0.24; axleR.add(sideR);
    axleL.add(part(xCylG(0.05, XW - 0.3).translate(-(XW + 0.3) / 2, 0, 0), M.dark));
    axleR.add(part(xCylG(0.05, XW - 0.3).translate((XW + 0.3) / 2, 0, 0), M.dark));
    const wheels = new THREE.Group(); root.add(wheels);
    const wheel = (axle, sx) => {
      const w = new THREE.Group(); w.position.x = sx * XW; axle.add(w);
      w.add(part(new THREE.TorusGeometry(RW - 0.09, 0.09, 12, 40).rotateY(Math.PI / 2), M.rubber));
      w.add(part(xCylG(RW - 0.13, 0.08, 32), M.steel));
      const mk = new THREE.Mesh(new THREE.BoxGeometry(0.03, RW - 0.12, 0.07).translate(0, (RW - 0.12) / 2 + 0.03, 0), red); mk.position.x = 0.06; w.add(mk); const mk2 = mk.clone(); mk2.position.x = -0.06; w.add(mk2);
      return w;
    };
    const wL = wheel(axleL, -1), wR = wheel(axleR, 1);
    const iceMat = new THREE.MeshBasicMaterial({ color: 0x8dbcf2, transparent: true, opacity: 0, depthWrite: false });
    const ice = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.9), iceMat); ice.position.set(XW, -RW - 0.01, 0); root.add(ice);
    const road = ghost(new THREE.BoxGeometry(3.0, 0.01, 0.9)); road.position.set(0, -RW - 0.02, 0); wheels.add(road);

    const base = new THREE.Color(0xc3ccd8);
    function pose(theta) {
      const phi = mod(theta, CYC), ph = phaseOf(phi), s = sAt(theta);
      cage.rotation.x = theta * D2R;
      pinion.rotation.y = -(theta * ZC) / ZP * D2R;
      axleL.rotation.x = (theta - s) * D2R;
      axleR.rotation.x = (theta + s) * D2R;
      for (const sp of spiders) sp.spin.rotation.y = sp.sy * s * D2R + 15 * D2R;
      const k = ph === 2 ? Math.min(smooth(0, 30, phi - 2 * PH), 1 - smooth(PH - 20, PH, phi - 2 * PH)) : 0;
      iceMat.opacity = 0.55 * k;
      crownMat.color.copy(base);
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'case') shell.visible = on; if (key === 'wheels') wheels.visible = wL.visible = wR.visible = on; },
      callouts: [
        { n: 1, name: 'Drive pinion', at: (v) => pinion.localToWorld(v.set(0.15, 0, 0.1)) },
        { n: 2, name: 'Crown wheel', at: (v) => crown.localToWorld(v.set(0, 0.55, 0.45)) },
        { n: 3, name: 'Spider gear', at: (v) => spiders[0].spin.localToWorld(v.set(0.1, 0, 0.1)) },
        { n: 4, name: 'Side gear', at: (v) => sideR.localToWorld(v.set(0, 0.1, 0.1)) },
        { n: 5, name: 'Left wheel', at: (v) => wL.localToWorld(v.set(0, RW - 0.05, 0)) },
        { n: 6, name: 'Right wheel', at: (v) => wR.localToWorld(v.set(0, RW - 0.05, 0)) },
        { n: 7, name: 'Propshaft', at: (v) => pinion.localToWorld(v.set(0.07, -1.0, 0)) },
        { n: 8, name: 'Case', at: (v) => caseG.localToWorld(v.set(0.2, 0.3, 0.25)) },
      ],
      readouts: [
        { label: 'Left wheel', value: ({ phi }) => `${SPLIT[phaseOf(phi)][0]}%` },
        { label: 'Right wheel', value: ({ phi }) => { const r = SPLIT[phaseOf(phi)][1]; return r > 100 ? { text: `${r}%`, cls: 'hot' } : `${r}%`; } },
        { label: 'Spiders', value: ({ phi }) => [ 'riding still', { text: 'spinning', cls: 'on' }, { text: 'flat out', cls: 'hot' }][phaseOf(phi)] },
        { label: 'Propshaft', value: () => '4 turns per wheel turn' },
      ],
    };
  },
};
