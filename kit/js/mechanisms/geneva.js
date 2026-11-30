/* =========================================================================
   GENEVA DRIVE: the 4-slot intermittent mechanism inside a film projector.
   A steadily turning drive wheel carries a pin that catches a slotted wheel
   (the "Maltese cross"), turns it exactly a quarter turn, then lets go while
   a round locking disc holds it dead still for the other three quarters.
   Everything comes from one driver angle, theta (drive wheel degrees).
   ========================================================================= */
import { HUES, D2R, mod, clamp01, smooth } from '../kit.js';

// ---------- constants + closed-form kinematics ----------
const SLOTS = 4;
const A = 1.0;                                  // drive pin radius
const C = A / Math.sin(Math.PI / SLOTS);        // centre distance (a / sin(pi/n)) = 1.414: pin enters slots tangentially
const RL = 0.6;                                 // locking disc radius
const PIN_R = 0.075, SLOT_W = 0.088;            // pin radius, slot half-width
const T = 0.16;                                 // plate thickness (z)
const PITCH = 0.62;                             // film frame pitch (one frame per quarter turn)
// ?portrait (9:16 shorts): the drive sits above the wheel instead of beside it, same mechanism turned 90 degrees
const PORTRAIT = new URLSearchParams(location.search).has('portrait');
const FILM_POS = PORTRAIT ? [1.75, -C] : [C + 1.75, 0];   // film strip centre
const GATE_SLOT = 3;                            // the film cell that sits in the gate when locked
const FIRST = 12;                               // frame number in the gate at theta = 0

/** Geneva wheel rotation in degrees (negative = clockwise), unbounded, from theta alone. */
function wheelDeg(theta) {
  const k = Math.floor(theta / 360), phi = mod(theta, 360);
  if (phi >= 90) return -90 * (k + 1);                     // locked: dwell for 270 degrees
  const al = (phi - 45) * D2R;                             // pin angle from the line of centres
  const s = mod(Math.atan2(A * Math.sin(al), A * Math.cos(al) - C) / D2R, 360);   // direction of the engaged slot
  return -90 * k + (s - 225);                              // 0 at entry, -90 at exit
}
/** Wheel speed as a multiple of the drive speed (0 while locked, peak a/(c-a) = 2.41). */
const speedRatio = (phi) => Math.abs(wheelDeg(phi + 0.25) - wheelDeg(phi - 0.25)) / 0.5;
/** Film travel in frames (fractional while the wheel moves). */
const filmFrames = (theta) => -wheelDeg(theta) / 90;
/** Light through the gate: the shutter opens only once the wheel is locked. */
const lightOn = (phi) => smooth(96, 104, phi) * (1 - smooth(350, 358, phi));

export default {
  id: 'geneva',
  meta: {
    pageTitle: 'How a Geneva Drive Works',
    fig: 'Fig. 04',
    caption: 'Geneva drive · 4-slot intermittent motion · projector pull-down',
    title: 'How a projector <em>holds each frame still</em>',
    lede: 'The motor turns smoothly, but every picture must stop dead in the gate. A pin and a slotted wheel turn steady rotation into a quarter turn, then a lock.',
    titleBlock: { title: 'Geneva drive', dwg: 'GNV-04-024' },
    alt: 'Interactive 3D Geneva drive moving a film strip one frame at a time',
    layout: 'figure',
  },
  cycle: 360,
  start: 300,
  phases: [
    { name: 'Pin catches the slot', nick: 'catch', list: 'Catch', short: 'CATCH', key: 'Pin drags wheel', color: HUES.blue,
      text: 'The drive pin slides into an open slot and drags the cross round with it. The cut-out in the lock disc now faces the wheel, so the arms have room to swing past. The wheel speeds up from a standstill as the pin goes deeper.' },
    { name: 'Pin lets go', nick: 'release', list: 'Release', short: 'RELEASE', key: 'Wheel slows', color: HUES.red,
      text: 'Past halfway the pin slides back out of the slot and the wheel slows to a gentle stop, exactly a quarter turn further on. The film has been pulled down one frame.' },
    { name: 'Locked and shown', nick: 'hold', list: 'Hold', short: 'HOLD', key: 'Locked, light on', color: HUES.ochre,
      text: 'The pin swings round the back while the round lock disc sits in the wheel\'s curved cut, so the wheel cannot turn at all. For three quarters of every turn the frame stands still in the gate and the shutter lets the light through.' },
  ],
  bounds: () => [0, 45, 90],          // physics: engagement lasts 2 x (90 - 180/n) = 90 degrees of the drive for n = 4
  instances: { count: 1, label: 'Drive', short: 'Drive', offset: [0] },
  driver: {
    inputLabel: 'Frame rate',
    inputHint: 'One drive turn pulls down one frame. Cinema runs at 24.',
    input: 0.15,
    target: (x) => 1 + 23 * x,
    inputFormat: (x) => `${(1 + 23 * x).toFixed(1)} fps`,
    inertia: 2,
    degPerSec: (fps) => fps * 360,
  },
  speeds: [48, 12, 1],
  speed: 12,
  gauge: { max: 24, red: 24.5, minor: 1, major: 4, label: 'Frames/s', unit: 'fps', value: (s) => s.rate, readout: (v) => v.toFixed(1) },
  plot: { label: 'Wheel speed vs drive angle', x: (phi) => phi / 360, y: (phi) => speedRatio(phi), yUnit: '× drive', xTicks: ['0°', 'drive angle', '360°'], yMin: 2.8 },
  chart: { label: 'Cycle chart', note: 'Drag to scrub through one turn: a quarter of it moves the film, the rest holds it.', markers: [{ at: 45, kind: 'tick' }] },
  layers: [{ key: 'plate', label: 'Frame plate', on: true }, { key: 'film', label: 'Film', on: true }],
  view: PORTRAIT
    ? { target: [0.55, -0.85, 0], dir: [1.6, 2.4, 6.2], radius: 2.3, radiusFigure: 2.3, radiusCompact: 2.05, minDist: 5, maxDist: 30,
        box: [[-1.15, -2.95, -0.55], [2.35, 1.2, 1.4]] }
    : { target: [1.25, 0, 0], dir: [1.6, 2.4, 6.2], radius: 2.75, radiusFigure: 2.55, radiusCompact: 3.2, minDist: 5, maxDist: 30,
        box: [[-1.15, -1.9, -0.55], [C + 2.35, 1.9, 1.4]] },
  compactCallouts: [2, 3, 4, 7],

  build(kit, { state }) {
    const { THREE, part, ghost, M, scene, markLine, toon } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const mechG = new THREE.Group();                  // drive + wheel + plate; turned 90 degrees for portrait
    if (PORTRAIT) mechG.rotation.z = -Math.PI / 2;
    root.add(mechG);
    const zCyl = (r, len, seg = 40) => new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2);
    const extrude = (shape, depth = T) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 24 }).translate(0, 0, -depth / 2);

    // ---- Geneva wheel outline: rim, 4 radial slots, 4 concave locking cuts ----
    const RC = RL + 0.02;                                         // concave cut radius (lock disc + clearance)
    const rimR = (t) => {                                         // outer radius along angle t: rim or concave cut
      let r = A;
      for (let j = 0; j < SLOTS; j++) {
        const d = t - j * Math.PI / 2, disc = RC * RC - C * C * Math.sin(d) ** 2;
        if (disc >= 0 && Math.cos(d) > 0) r = Math.min(r, C * Math.cos(d) - Math.sqrt(disc));
      }
      return r;
    };
    const wheelShape = new THREE.Shape();
    const half = Math.asin(SLOT_W / A), r0 = C - A - 0.02;
    let first = true;
    const pt = (x, y) => { if (first) { wheelShape.moveTo(x, y); first = false; } else wheelShape.lineTo(x, y); };
    for (let j = 0; j < SLOTS; j++) {
      const d = Math.PI / 4 + j * Math.PI / 2;                    // slot direction
      const dn = d + Math.PI / 2;
      const ux = Math.cos(d), uy = Math.sin(d), nx = Math.cos(dn), ny = Math.sin(dn);
      const rIn = Math.sqrt(A * A - SLOT_W * SLOT_W);
      pt(ux * rIn - nx * SLOT_W, uy * rIn - ny * SLOT_W);         // slot mouth, trailing side
      pt(ux * r0 - nx * SLOT_W, uy * r0 - ny * SLOT_W);           // down to the bottom
      for (let k = 1; k < 12; k++) {                              // round bottom
        const a = dn + Math.PI + (k / 12) * Math.PI;
        pt(ux * r0 + Math.cos(a) * SLOT_W, uy * r0 + Math.sin(a) * SLOT_W);
      }
      pt(ux * r0 + nx * SLOT_W, uy * r0 + ny * SLOT_W);
      pt(ux * rIn + nx * SLOT_W, uy * rIn + ny * SLOT_W);         // back out, leading side
      const t0 = d + half, t1 = d + Math.PI / 2 - half;           // rim + concave cut up to the next slot
      for (let k = 0; k <= 48; k++) { const t = t0 + (t1 - t0) * k / 48, r = rimR(t); pt(Math.cos(t) * r, Math.sin(t) * r); }
    }
    wheelShape.holes.push(new THREE.Path().absarc(0, 0, 0.09, 0, Math.PI * 2, true));

    const wheel = new THREE.Group();
    wheel.position.set(C, 0, 0);
    mechG.add(wheel);
    wheel.add(part(extrude(wheelShape), M.alloy));
    const wMark = markLine(0.22, 0.12); wMark.rotation.z = Math.PI; wMark.position.z = T / 2 + 0.005; wheel.add(wMark);

    // ---- drive: arm + pin behind, locking disc with crescent cut in the wheel plane ----
    const drive = new THREE.Group();
    mechG.add(drive);
    const armShape = new THREE.Shape();
    armShape.absarc(0, 0, 0.32, Math.PI / 2, Math.PI * 1.5, false);
    armShape.lineTo(A, -0.13); armShape.absarc(A, 0, 0.13, -Math.PI / 2, Math.PI / 2, false); armShape.lineTo(0, 0.32);
    const arm = part(extrude(armShape, 0.08), M.steel);
    arm.position.z = -0.2;
    drive.add(arm);
    const pin = part(zCyl(PIN_R, 0.34, 24), M.dark);
    pin.position.set(A, 0, -0.07);
    drive.add(pin);

    const RCR = A + 0.03;                                         // crescent radius: wheel tips swing through it
    const lockShape = new THREE.Shape();
    for (let k = 0; k <= 160; k++) {
      const t = (k / 160) * Math.PI * 2;
      let r = RL;
      const disc = RCR * RCR - C * C * Math.sin(t) ** 2;
      if (disc >= 0 && Math.cos(t) > 0) r = Math.min(r, C * Math.cos(t) - Math.sqrt(disc));
      k === 0 ? lockShape.moveTo(Math.cos(t) * r, Math.sin(t) * r) : lockShape.lineTo(Math.cos(t) * r, Math.sin(t) * r);
    }
    lockShape.holes.push(new THREE.Path().absarc(0, 0, 0.09, 0, Math.PI * 2, true));
    const lock = part(extrude(lockShape), M.valve);
    drive.add(lock);
    const dMark = markLine(0.2, 0.14); dMark.rotation.z = Math.PI / 2; dMark.position.z = T / 2 + 0.005; drive.add(dMark);

    // shafts and the frame plate (ghosted)
    const shaftD = part(zCyl(0.085, 0.75, 24), M.steel); shaftD.position.z = -0.2; mechG.add(shaftD);
    const shaftW = part(zCyl(0.085, 0.75, 24), M.steel); shaftW.position.set(C, 0, -0.2); mechG.add(shaftW);
    const plate = ghost(new THREE.BoxGeometry(C + 2.3, 2.5, 0.1));
    plate.position.set(C / 2, 0, -0.55);
    mechG.add(plate);

    // ---- film strip: 7 cells scrolling down, redrawn when a new frame number arrives ----
    const film = new THREE.Group();
    film.position.set(FILM_POS[0], FILM_POS[1], 0);
    root.add(film);
    const CW = 0.72;
    const cells = [];
    for (let k = 0; k < 7; k++) {
      const cv = document.createElement('canvas'); cv.width = 232; cv.height = 200;
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(CW, PITCH), mat);
      film.add(mesh);
      cells.push({ cv, tex, mat, mesh, n: null });
    }
    const drawCell = (c, n) => {
      const x = c.cv.getContext('2d'), W = c.cv.width, H = c.cv.height;
      x.clearRect(0, 0, W, H);
      x.fillStyle = '#e9eef5'; x.fillRect(0, 0, W, H);
      x.fillStyle = '#8f98a7';
      for (const px of [10, W - 26]) for (const py of [24, 112]) { x.beginPath(); x.roundRect(px, py, 16, 26, 4); x.fill(); }
      x.strokeStyle = '#161b26'; x.lineWidth = 3; x.strokeRect(38, 14, W - 76, H - 28);
      x.fillStyle = '#ffffff'; x.fillRect(40, 16, W - 80, H - 32);
      // a bouncing ball, eight frames per bounce: the frames make a tiny animation
      const hgt = Math.abs(Math.sin((n * Math.PI) / 8));
      const by = H - 44 - hgt * (H - 92);
      x.strokeStyle = 'rgba(22,27,38,.35)'; x.lineWidth = 2; x.beginPath(); x.moveTo(52, H - 28); x.lineTo(W - 52, H - 28); x.stroke();
      x.fillStyle = '#e5482f'; x.beginPath(); x.arc(W / 2, by, 16, 0, Math.PI * 2); x.fill();
      x.strokeStyle = '#161b26'; x.lineWidth = 2.5; x.stroke();
      x.fillStyle = '#4a5263'; x.font = '500 20px Geist Mono, monospace'; x.textAlign = 'left';
      x.fillText(String(n).padStart(3, '0'), 48, 38);
      c.tex.needsUpdate = true;
    };
    const gate = ghost(new THREE.BoxGeometry(CW + 0.12, PITCH + 0.06, 0.14));
    film.add(gate);
    const beamMat = toon(HUES.ochre, { transparent: true, opacity: 0, depthWrite: false, polygonOffset: false });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.3, 1.3, 4, 1, true).rotateY(Math.PI / 4).rotateX(Math.PI / 2), beamMat);
    beam.position.z = 0.72;
    film.add(beam);

    let lastF = null;
    function pose(theta) {
      const phi = mod(theta, 360);
      drive.rotation.z = (theta - 45) * D2R;
      wheel.rotation.z = wheelDeg(theta) * D2R;

      const f = filmFrames(theta);
      const G = Math.floor(f + 1e-9), m = (f - G) * PITCH;
      cells.forEach((c, k) => {
        const y = (GATE_SLOT - k) * PITCH - m;
        c.mesh.position.y = y;
        c.mat.opacity = clamp01((2.05 - Math.abs(y)) / 0.55);
        const n = G + (GATE_SLOT - k) + FIRST;
        if (c.n !== n) { c.n = n; drawCell(c, n); }
      });
      if (G !== lastF) lastF = G;
      beamMat.opacity = 0.42 * lightOn(phi);
      state.mech.frame = G + FIRST;
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'plate') plate.visible = on; if (key === 'film') film.visible = on; },
      callouts: [
        { n: 1, name: 'Drive crank', at: (v) => arm.localToWorld(v.set(0.78, 0, 0.04)) },
        { n: 2, name: 'Drive pin', at: (v) => pin.localToWorld(v.set(0, 0, 0.17)) },
        { n: 3, name: 'Locking disc', at: (v) => lock.localToWorld(v.set(-RL * 0.8, 0, T / 2)) },
        { n: 4, name: 'Geneva wheel', at: (v) => mechG.localToWorld(v.set(C + 0.18, 0.86, T / 2)) },
        { n: 5, name: 'Slot', at: (v) => wheel.localToWorld(v.set(Math.cos(Math.PI * 0.25 + Math.PI / 2) * 0.62, Math.sin(Math.PI * 0.25 + Math.PI / 2) * 0.62, T / 2)) },
        { n: 6, name: 'Locking cut', at: (v) => mechG.localToWorld(v.set(RL + 0.02, -0.32, T / 2)) },
        { n: 7, name: 'Film', at: (v) => film.localToWorld(v.set(-0.25, 1.3, 0.01)) },
        { n: 8, name: 'Gate and light', at: (v) => film.localToWorld(v.set(0.36, 0.2, 0.3)) },
        { n: 9, name: 'Frame plate', at: (v) => mechG.localToWorld(v.set(-0.9, -1.15, -0.5)) },
      ],
      readouts: [
        { label: 'Drive angle', value: ({ phi }) => `${Math.round(phi)}°` },
        { label: 'Wheel speed', value: ({ phi }) => { const r = speedRatio(phi); return r < 0.005 ? 'locked' : { text: `${r.toFixed(2)}× drive`, cls: 'on' }; } },
        { label: 'Frame in gate', value: ({ s }) => `#${String(s.mech.frame ?? FIRST).padStart(3, '0')}` },
        { label: 'Shutter', value: ({ phi }) => (lightOn(phi) > 0.5 ? { text: 'open', cls: 'hot' } : 'closed') },
      ],
    };
  },
};
