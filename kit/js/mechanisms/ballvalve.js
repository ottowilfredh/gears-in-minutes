/* =========================================================================
   BALL VALVE: a ball with a hole through it, held between two seats in a
   pipe. A quarter turn of the handle turns the hole across the pipe.
   Pipe along X, stem along Y. Ball angle a (deg): 0 = hole along the pipe
   (open), 90 = hole across the pipe (shut). The handle points along the
   hole, so it shows at a glance whether the valve is open.
   Cycle 360: 0..120 open, 120..240 the quarter turn, 240..360 shut (and a
   quick turn back to open at the very end so the loop closes).
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const RP = 0.26, RB = 0.46, RH = 0.2, L = 1.7;             // pipe radius, ball radius, hole radius, half pipe length
const C = { open: HUES.blue, turn: HUES.ochre, shut: HUES.red };
const angleOf = (phi) => {
  const p = mod(phi, 360);
  if (p < 120) return 0;
  if (p < 240) return 90 * smooth(135, 225, p);
  return 90 * (1 - smooth(332, 358, p));
};
// open flow area of a hole turned by a, as a fraction (overlap of the hole with the pipe, rough but monotone)
const flowOf = (a) => clamp01(1 - a / 75) ** 1.4;

export default {
  id: 'ballvalve',
  meta: {
    pageTitle: 'How a Ball Valve Works',
    fig: 'Fig. 30',
    caption: 'Quarter turn ball valve · ball with bore · two seats · stem and lever',
    title: 'How a quarter turn <em>shuts the water off</em>',
    lede: 'Inside the valve is a ball with a hole through it. Turn the handle a quarter turn and the hole turns across the pipe.',
    titleBlock: { title: 'Ball valve', dwg: 'VLV-30-360' },
    alt: 'Interactive 3D ball valve with ball, seats, stem and handle',
    layout: 'figure',
  },
  cycle: 360,
  start: 268.3,
  phases: [
    { name: 'Open', nick: 'open', list: 'Open', short: 'OPEN', key: 'Hole along the pipe', color: C.open,
      text: 'The hole through the ball lines up with the pipe, and it is as wide as the pipe, so water flows straight through as if the valve were not there.' },
    { name: 'Quarter turn', nick: 'turn', list: 'Turn', short: 'QUARTER TURN', key: 'Handle turns 90 degrees', color: C.turn,
      text: 'The handle turns the stem, and the stem turns the ball. As the hole swings across, the opening narrows and the flow dies away.' },
    { name: 'Shut', nick: 'shut', list: 'Shut', short: 'SHUT', key: 'Solid ball against the seats', color: C.shut,
      text: 'After a quarter turn the hole points across the pipe. The solid side of the ball presses on two soft seats, and the water pressure pushes it even tighter.' },
  ],
  bounds: () => [0, 120, 240],
  instances: { count: 1, label: 'Valve', short: 'Valve', offset: [0] },
  driver: {
    inputLabel: 'Speed',
    inputHint: 'How often the valve is opened and shut.',
    input: 0.12,
    target: (x) => 6 + 54 * x,
    inputFormat: (x) => `${(6 + 54 * x).toFixed(0)} per min`,
    inertia: 2,
    degPerSec: (r) => (r / 60) * 360,
  },
  speeds: [6, 2, 1],
  speed: 6,
  gauge: { max: 60, red: 61, minor: 2, major: 10, label: 'Per min', unit: '/min', value: (s) => s.rate, readout: (v) => v.toFixed(0) },
  plot: { label: 'Flow vs cycle', x: (phi) => phi / 360, y: (phi) => 100 * flowOf(angleOf(phi)), yUnit: '% flow', xTicks: ['open', 'cycle', 'open'], yMin: 100 },
  chart: { label: 'Cycle chart', note: 'Most of the flow is gone in the first half of the turn.', markers: [] },
  layers: [{ key: 'body', label: 'Body', on: true }, { key: 'water', label: 'Water', on: true }],
  view: PORTRAIT
    ? { target: [0, 0.25, 0], dir: [2.2, 1.6, 5.0], radius: 1.2, radiusFigure: 1.2, radiusCompact: 1.2, minDist: 3, maxDist: 30,
        box: [[-1.2, -0.6, -0.5], [1.2, 1.35, 0.5]] }
    : { target: [0, 0.25, 0], dir: [2.2, 1.6, 5.0], radius: 1.9, radiusFigure: 1.9, radiusCompact: 2.0, minDist: 3, maxDist: 30,
        box: [[-1.7, -0.6, -0.5], [1.7, 1.35, 0.5]] },
  compactCallouts: [1, 2, 3, 4, 5],

  build(kit, { state }) {
    const { THREE, part, ghost, ghostRings, M, scene, stream, toon } = kit;
    const root = new THREE.Group(); scene.add(root);
    const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
    const xCylG = (r, len, seg = 40, open = false) => new THREE.CylinderGeometry(r, r, len, seg, 1, open).rotateZ(Math.PI / 2);

    // ---- pipe and body ----
    const body = new THREE.Group(); root.add(body);
    for (const s of [-1, 1]) {
      const pipe = new THREE.Mesh(xCylG(RP + 0.03, L - 0.55, 40, true).translate(s * (L + 0.55) / 2, 0, 0), M.glass); body.add(pipe);
      body.add(ghostRings(new THREE.LineCurve3(V(s * 0.6, 0), V(s * L, 0)), RP + 0.03, 3));
      const nut = part(new THREE.CylinderGeometry(RP + 0.09, RP + 0.09, 0.14, 6).rotateZ(Math.PI / 2).translate(s * 0.62, 0, 0), M.steel); body.add(nut);
    }
    const shell = ghost(new THREE.SphereGeometry(RB + 0.12, 40, 24)); body.add(shell);
    const neck = ghost(new THREE.CylinderGeometry(0.13, 0.15, 0.42, 24).translate(0, RB + 0.18, 0)); body.add(neck);

    // ---- seats (PTFE rings) ----
    const seatMat = toon('#f3f0e6');
    const seats = [];
    for (const s of [-1, 1]) {
      const g = new THREE.TorusGeometry(RH + 0.07, 0.045, 10, 40).rotateY(Math.PI / 2).translate(s * (Math.sqrt(RB * RB - (RH + 0.07) ** 2) + 0.01), 0, 0);
      const m = part(g, seatMat); root.add(m); seats.push(m);
    }

    // ---- ball with a bore: a lathe around its own axis, then laid along X ----
    const prof = [];
    const y0 = Math.sqrt(RB * RB - RH * RH);
    prof.push(new THREE.Vector2(RH, -y0));
    for (let k = 0; k <= 40; k++) { const a = -Math.asin(y0 / RB) + (2 * Math.asin(y0 / RB) * k) / 40; prof.push(new THREE.Vector2(RB * Math.cos(a), RB * Math.sin(a))); }
    prof.push(new THREE.Vector2(RH, y0));
    prof.push(new THREE.Vector2(RH, -y0));
    const ballGeo = new THREE.LatheGeometry(prof, 48).rotateZ(Math.PI / 2);   // bore along X
    const ballMat = toon('#dfe5ee');
    const ball = new THREE.Group(); root.add(ball);
    ball.add(part(ballGeo, ballMat));
    const slot = part(new THREE.BoxGeometry(0.06, 0.06, 0.2).translate(0, RB - 0.01, 0), M.dark); ball.add(slot);

    // ---- stem and handle (rotate about Y with the ball) ----
    const stem = new THREE.Group(); root.add(stem);
    stem.add(part(new THREE.CylinderGeometry(0.06, 0.06, 0.62, 20).translate(0, RB + 0.3, 0), M.valve));
    stem.add(part(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 6).translate(0, RB + 0.58, 0), M.steel));
    const handleMat = toon(HUES.red);
    const hs = new THREE.Shape(); hs.moveTo(-0.08, -0.07); hs.lineTo(1.05, -0.05); hs.lineTo(1.05, 0.05); hs.lineTo(-0.08, 0.07); hs.closePath();
    const handle = part(new THREE.ExtrudeGeometry(hs, { depth: 0.05, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, RB + 0.66, 0), handleMat);
    stem.add(handle);
    stem.add(part(new THREE.BoxGeometry(0.4, 0.05, 0.16).translate(0.95, RB + 0.66, 0), toon(HUES.red)));

    // ---- water ----
    const water = new THREE.Group(); root.add(water);
    const wMat = toon(HUES.blue, { transparent: true, opacity: 0.16, depthWrite: false });
    const wL = new THREE.Mesh(xCylG(RP - 0.01, L - 0.5).translate(-(L + 0.5) / 2, 0, 0), wMat); water.add(wL);
    const wR = new THREE.Mesh(xCylG(RP - 0.01, L - 0.5).translate((L + 0.5) / 2, 0, 0), wMat); water.add(wR);
    const lanes = [];
    for (const [y, z] of [[0, 0.1], [0.11, 0.05], [-0.11, 0.05], [0, -0.1]]) lanes.push(stream([V(-L, y, z), V(-0.4, y, z), V(0.4, y, z), V(L, y, z)], C.open, { count: 22, size: 6, parent: water }));
    const stuck = stream([V(-L, 0.05, 0.1), V(-0.6, 0.05, 0.1), V(-RB + 0.02, 0.05, 0.1)], C.shut, { count: 10, size: 6, parent: water });

    const base = new THREE.Color('#dfe5ee'), cO = new THREE.Color(C.open), cT = new THREE.Color(C.turn), cS = new THREE.Color(C.shut), seatBase = new THREE.Color('#f3f0e6');
    let last = state.theta;
    function pose(theta) {
      const phi = mod(theta, 360), a = angleOf(phi), f = flowOf(a), ph = phi < 120 ? 0 : phi < 240 ? 1 : 2;
      ball.rotation.y = a * D2R; stem.rotation.y = a * D2R;
      const d = theta - last; last = theta;
      if (Math.abs(d) < 180) { const st = Math.max(0, d) / 100; lanes.forEach((l) => l.advance(st * 1.2 * f)); stuck.advance(0); }
      lanes.forEach((l) => (l.mat.opacity = 0.95 * clamp01(f * 1.5)));
      stuck.mat.opacity = 0.9 * clamp01((a - 70) / 20);
      wR.material.opacity = 0.16;
      const lp = phi - ph * 120, on = smooth(0, 15, lp) * (1 - smooth(105, 120, lp));
      ballMat.color.copy(base).lerp(ph === 0 ? cO : ph === 1 ? cT : cS, 0.45 * on);
      seatMat.color.copy(seatBase).lerp(cS, ph === 2 ? 0.6 * on : 0);
      state.mech.a = a; state.mech.f = f;
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'body') body.visible = on; if (key === 'water') water.visible = on; },
      callouts: [
        { n: 1, name: 'Handle', at: (v) => handle.localToWorld(v.set(0.8, 0, 0)) },
        { n: 2, name: 'Stem', at: (v) => v.set(0.06, RB + 0.3, 0.05) },
        { n: 3, name: 'Ball', at: (v) => ball.localToWorld(v.set(0, -RB * 0.75, RB * 0.6)) },
        { n: 4, name: 'Hole (bore)', at: (v) => ball.localToWorld(v.set(RB * 0.85, 0, 0)) },
        { n: 5, name: 'Seat', at: (v) => seats[0].localToWorld(v.set(-Math.sqrt(RB * RB - (RH + 0.07) ** 2), -RH - 0.07, 0.05)) },
        { n: 6, name: 'Pipe', at: (v) => v.set(-1.3, RP + 0.03, 0.05) },
      ],
      readouts: [
        { label: 'Handle', value: ({ s }) => `${Math.round(s.mech.a ?? 0)} deg` },
        { label: 'Flow', value: ({ s }) => { const f = s.mech.f ?? 1; return { text: `${Math.round(100 * f)}%`, cls: f > 0.5 ? 'on' : f < 0.02 ? 'hot' : '' }; } },
        { label: 'Valve', value: ({ s }) => ((s.mech.a ?? 0) < 1 ? { text: 'open', cls: 'on' } : (s.mech.a ?? 0) > 89 ? { text: 'shut', cls: 'hot' } : 'turning') },
        { label: 'Turn to shut', value: () => 'quarter turn' },
      ],
    };
  },
};
