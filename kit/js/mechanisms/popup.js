/* =========================================================================
   POP-UP SPRAY SPRINKLER. A plastic body is buried flush with the lawn. Inside
   it a riser (a tube with the nozzle on top and a flange at the bottom) sits
   on a coil spring. When the zone valve opens, water at about 2.5 bar fills
   the body and pushes up on the riser's 38 mm flange, about 280 N, far more
   than the spring's 20 N, so the riser shoots up 75 mm. At the top a rubber
   wiper seal closes around the riser, so the water can only leave through the
   nozzle. When the valve shuts the pressure drops, the spring wins, and the
   riser sinks back below the grass where the mower cannot hit it.
   Section in XY, 1 unit = 100 mm, lawn surface at y = G.
   Cycle 360: 0..120 rise, 120..240 spray, 240..360 retract.
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const G = 1.3, BR = 0.22, POP = 0.75, L = 0.95, RS = 0.1, RF = 0.19;
const BAR = 2.5, PUSH = Math.round(BAR * 1e5 * Math.PI * 0.019 * 0.019), K = 20;   // 284 N up, 20 N spring at full lift
const C = { rise: HUES.blue, spray: HUES.ochre, ret: HUES.red };

// riser lift (units), water pressure (bar) and flow from the cycle angle only
function stateOf(phi) {
  const p = mod(phi, 360);
  if (p < 120) return { lift: POP * smooth(18, 100, p), bar: BAR * smooth(0, 30, p), fill: smooth(2, 60, p), inflow: 1 - smooth(90, 118, p), spray: smooth(96, 118, p) };
  if (p < 240) return { lift: POP, bar: BAR, fill: 1, inflow: 0.5, spray: 1 };
  return { lift: POP * (1 - smooth(262, 336, p)), bar: BAR * (1 - smooth(240, 262, p)), fill: 1 - smooth(262, 350, p), inflow: 0, spray: 1 - smooth(240, 256, p), drain: Math.sin(Math.PI * clamp01((p - 262) / 90)) };
}

export default {
  id: 'popup',
  meta: {
    pageTitle: 'How a Pop-up Sprinkler Works',
    fig: 'Fig. 61',
    caption: 'Pop-up spray sprinkler · buried body · riser · nozzle · return spring · wiper seal',
    title: 'How a sprinkler <em>pops out of the lawn</em>',
    lede: 'Water pressure lifts the nozzle 75 millimetres up against a spring. When the water stops, the spring pulls it back under the grass.',
    titleBlock: { title: 'Pop-up sprinkler', dwg: 'KIT-61-360' },
    alt: 'Interactive 3D pop-up spray sprinkler in a lawn section with body, riser, nozzle, spring, wiper seal, inlet pipe and water',
    layout: 'figure',
  },
  cycle: 360,
  start: 277.26,
  phases: [
    { name: 'Rise', nick: 'pop', list: 'Rise', short: 'RISE', key: 'Water pressure pushes the riser up', color: C.rise,
      text: 'The valve opens and water fills the buried body. It pushes up on the flange under the riser with about 280 newtons, and the nozzle pops out of the grass.' },
    { name: 'Spray', nick: 'water', list: 'Spray', short: 'SPRAY', key: 'The seal shuts, the nozzle sprays', color: C.spray,
      text: 'At the top a rubber wiper seal closes around the riser. Now the water has only one way out, through the nozzle, in a wide fan over the lawn.' },
    { name: 'Retract', nick: 'hide', list: 'Retract', short: 'RETRACT', key: 'The spring pulls the riser down', color: C.ret,
      text: 'The valve shuts and the pressure drops. The squeezed spring pushes the riser back down until the nozzle sits flush with the lawn, safe from the mower.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Sprinkler', short: 'Sprinkler', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'Watering cycles per minute.',
    input: 0.05,
    target: (x) => 3 + 27 * x,
    inputFormat: (x) => `${(3 + 27 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [2, 1, 0.5],
  speed: 2,
  gauge: { max: 3, red: 3.1, minor: 0.1, major: 0.5, label: 'Water', unit: 'bar', value: (s) => s.mech.bar ?? 0, readout: (v) => v.toFixed(1) },
  plot: { label: 'Nozzle height vs cycle', x: (phi) => phi / 360, y: (phi) => stateOf(phi).lift * 100, yUnit: 'mm', xTicks: ['flush', 'cycle', 'flush'], yMin: 0 },
  chart: { label: 'Cycle chart', note: 'Water pushes up with 280 N, the spring only needs 20 N to win back.', markers: [] },
  layers: [{ key: 'body', label: 'Body', on: true }],
  view: PORTRAIT
    ? { target: [0.0, 1.12, 0], dir: [0.8, 0.9, 3.0], radius: 1.22, radiusFigure: 1.22, radiusCompact: 1.22, minDist: 3, maxDist: 30,
        box: [[-1.35, 0, -0.6], [1.35, 2.35, 0.6]] }
    : { target: [0.0, 1.12, 0], dir: [0.8, 0.9, 3.0], radius: 1.25, radiusFigure: 1.25, radiusCompact: 1.35, minDist: 3, maxDist: 30,
        box: [[-1.35, 0, -0.6], [1.35, 2.35, 0.6]] },
  compactCallouts: [1, 2, 3, 4, 5, 6, 7],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, toon, springGeometry, stream } = kit;
    const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
    const root = new THREE.Group(); scene.add(root);
    const body = new THREE.Group(); root.add(body);
    const plastic = toon('#dfe4ec');

    // ---- lawn section: soil behind the cut, turf on top ----
    const soilMat = toon('#ead9bf', { transparent: true, opacity: 0.45, depthWrite: false });
    const soil = new THREE.Mesh(new THREE.BoxGeometry(2.6, G - 0.05, 0.6).translate(0, (G - 0.05) / 2, -0.3), soilMat); root.add(soil);
    const turf = toon('#cfe3b8');
    for (const sx of [-1, 1]) root.add(part(new THREE.BoxGeometry(1.3 - BR - 0.03, 0.08, 1.0).translate(sx * (BR + 0.03 + (1.3 - BR - 0.03) / 2), G - 0.04, 0), turf, { edges: 0 }));
    const grassMat = toon('#b9d79c');
    for (let k = 0; k < 22; k++) {
      const x = (k % 2 ? 1 : -1) * (0.32 + ((k * 0.37) % 0.95)), z = -0.42 + ((k * 0.53) % 0.84);
      root.add(part(new THREE.BoxGeometry(0.02, 0.16 + (k % 3) * 0.03, 0.02).translate(x, G + 0.08, z), grassMat, { edges: 0 }));
    }

    // ---- buried body, cap with wiper seal, inlet pipe ----
    body.add(new THREE.Mesh(new THREE.CylinderGeometry(BR, BR, G - 0.12, 40, 1, true).translate(0, (G + 0.12) / 2 - 0.0, 0), M.glass));
    body.add(ghost(new THREE.CylinderGeometry(BR + 0.01, BR + 0.01, G - 0.12, 40, 1, true).translate(0, (G + 0.12) / 2, 0)));
    root.add(part(new THREE.CylinderGeometry(BR + 0.01, BR + 0.01, 0.04, 40).translate(0, 0.1, 0), plastic));
    const cap = new THREE.Shape(); cap.absarc(0, 0, BR + 0.05, 0, Math.PI * 2, false);
    const capHole = new THREE.Path(); capHole.absarc(0, 0, RS + 0.012, 0, Math.PI * 2, true); cap.holes.push(capHole);
    root.add(part(new THREE.ExtrudeGeometry(cap, { depth: 0.06, bevelEnabled: false, curveSegments: 32 }).rotateX(-Math.PI / 2).translate(0, G - 0.06, 0), plastic));
    const sealMat = toon('#a4afbe');
    root.add(part(new THREE.TorusGeometry(RS + 0.012, 0.014, 8, 40).rotateX(Math.PI / 2).translate(0, G - 0.07, 0), sealMat));
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.1, 24, 1, true).rotateZ(Math.PI / 2).translate(-0.75, 0.2, 0), M.glass); body.add(pipe);
    body.add(ghost(new THREE.CylinderGeometry(0.07, 0.07, 1.1, 24, 1, true).rotateZ(Math.PI / 2).translate(-0.75, 0.2, 0)));

    // ---- water in the body (translucent volume that fills) ----
    const waterMat = toon('#9cc6f0', { transparent: true, opacity: 0.45, depthWrite: false });
    const water = new THREE.Mesh(new THREE.CylinderGeometry(BR - 0.01, BR - 0.01, 1, 40).translate(0, 0.5, 0), waterMat); water.position.y = 0.12; root.add(water);

    // ---- the riser: stem, nozzle head, bottom flange ----
    const riser = new THREE.Group(); root.add(riser);
    const riserMat = toon('#e3e8ef');
    riser.add(part(new THREE.CylinderGeometry(RS, RS, L, 32, 1, true).translate(0, L / 2, 0), riserMat));
    const nozMat = toon('#c3ccd8');
    riser.add(part(new THREE.CylinderGeometry(RS + 0.025, RS + 0.025, 0.07, 32).translate(0, L + 0.035, 0), nozMat));
    riser.add(part(new THREE.BoxGeometry(0.03, 0.02, 0.2).translate(0, L + 0.075, 0), toon('#e5482f'), { edges: 0, outline: false }));
    const flangeMat = toon('#c3ccd8');
    riser.add(part(new THREE.CylinderGeometry(RF, RF, 0.05, 40).translate(0, 0.025, 0), flangeMat));

    // ---- return spring from the flange up to the cap ----
    const springMat = toon('#a4afbe');
    const spring = new THREE.Mesh(springGeometry(0.15, 5, 0.01), springMat); root.add(spring);

    // ---- water streams: in through the pipe, up the riser, the spray fan, the drain ----
    const sIn = stream([V(-1.3, 0.2), V(-0.25, 0.2), V(-0.05, 0.3), V(0, 0.55)], HUES.blue, { count: 22, size: 6, parent: root });
    const sUp = stream([V(0, 0.4), V(0, 1.2), V(0, 2.0)], HUES.blue, { count: 14, size: 6, parent: root });
    const fan = [[-1, 0], [1, 0], [0.45, 0.9], [-0.45, -0.9]].map(([dx, dz]) => stream([V(0, 0), V(0.35 * dx, 0.16, 0.35 * dz), V(0.8 * dx, 0.2, 0.8 * dz), V(1.2 * dx, 0.05, 1.2 * dz), V(1.32 * dx, -0.12, 1.32 * dz)], HUES.blue, { count: 18, size: 6, parent: root }));
    const sOut = stream([V(0, 0.55), V(-0.05, 0.3), V(-0.25, 0.2), V(-1.3, 0.2)], C.ret, { count: 18, size: 6, parent: root });

    const rBase = new THREE.Color('#e3e8ef'), nBase = new THREE.Color('#c3ccd8'), sBase = new THREE.Color('#a4afbe'), wBase = new THREE.Color('#9cc6f0');
    const cR = new THREE.Color(C.rise), cS = new THREE.Color(C.spray), cT = new THREE.Color(C.ret);
    const Y0 = G - L - 0.06;                 // riser bottom when the nozzle top is flush
    let last = state.theta;
    function pose(theta, dt, s) {
      const phi = mod(theta, 360), q = stateOf(phi);
      const ph = phi < 120 ? 0 : phi < 240 ? 1 : 2, lp = phi - ph * 120, glow = smooth(0, 12, lp) * (1 - smooth(108, 120, lp));
      const yb = Y0 + q.lift;
      riser.position.y = yb;
      const sb = yb + 0.05, st = G - 0.08;
      spring.position.y = sb; spring.scale.y = Math.max(0.02, st - sb);
      water.scale.y = Math.max(0.01, (yb - 0.12) * q.fill + 0.001);
      for (const f of fan) f.points.position.set(0, yb + L + 0.07, 0);
      sUp.points.position.y = 0; sUp.points.scale.y = (yb + L) / 2.0;
      const d = theta - last; last = theta;
      if (Math.abs(d) < 180) {
        const f = Math.max(0, d) / 40;
        sIn.advance(f * q.inflow); sUp.advance(f * q.spray); fan.forEach((x) => x.advance(f * q.spray)); sOut.advance(f * (q.drain ?? 0));
      }
      sIn.mat.opacity = clamp01(q.inflow * 3) * 0.95 * (q.bar > 0.05 ? 1 : 0);
      sUp.mat.opacity = clamp01(q.spray * 3) * 0.9;
      fan.forEach((x) => { x.mat.opacity = clamp01(q.spray * 3) * 0.95; });
      sOut.mat.opacity = clamp01((q.drain ?? 0) * 3) * 0.9;
      flangeMat.color.copy(nBase).lerp(cR, ph === 0 ? 0.55 * glow : 0);
      riserMat.color.copy(rBase).lerp(ph === 2 ? cT : cR, ph === 0 ? 0.35 * glow : ph === 2 ? 0.35 * glow : 0);
      sealMat.color.copy(sBase).lerp(cS, ph === 1 ? 0.8 * glow : 0);
      nozMat.color.copy(nBase).lerp(cS, ph === 1 ? 0.55 * glow : 0);
      springMat.color.copy(sBase).lerp(cT, ph === 2 ? 0.7 * glow : 0);
      waterMat.color.copy(wBase).lerp(ph === 2 ? cT : cR, 0.25 * glow);
      s.mech.bar = q.bar; s.mech.lift = q.lift;
    }
    return {
      root,
      pose,
      setLayer(key, on) { body.visible = on; soil.visible = on; },
      callouts: [
        { n: 1, name: 'Nozzle', at: (v) => riser.localToWorld(v.set(-RS - 0.02, L + 0.04, 0.03)) },
        { n: 2, name: 'Riser', at: (v) => riser.localToWorld(v.set(RS, L * 0.55, 0.03)) },
        { n: 3, name: 'Wiper seal', at: (v) => v.set(RS + 0.03, G - 0.07, 0.03) },
        { n: 4, name: 'Spring', at: (v) => spring.localToWorld(v.set(0.15, 0.5, 0.0)) },
        { n: 5, name: 'Flange', at: (v) => riser.localToWorld(v.set(RF, 0.03, 0.03)) },
        { n: 6, name: 'Body', at: (v) => v.set(-BR, 0.45, 0.06) },
        { n: 7, name: 'Inlet pipe', at: (v) => v.set(-0.95, 0.27, 0.0) },
      ],
      readouts: [
        { label: 'Water', value: ({ s }) => `${(s.mech.bar ?? 0).toFixed(1)} bar` },
        { label: 'Push up', value: ({ s }) => ((s.mech.bar ?? 0) > 0.05 ? { text: `${Math.round(PUSH * (s.mech.bar ?? 0) / BAR)} N`, cls: 'on' } : '0 N') },
        { label: 'Spring', value: ({ s }) => `${Math.round(K * (s.mech.lift ?? 0) / POP)} N` },
        { label: 'Pop up', value: ({ s }) => `${Math.round((s.mech.lift ?? 0) * 100)} mm` },
      ],
    };
  },
};
