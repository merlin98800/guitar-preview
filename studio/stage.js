/* The 3D stage: guitar, vibrating strings, lights, particles and picking.

   Guitar space: the nut is at y = 0 and the saddle at y = -6.5 (1 unit = 10 cm).
   The headstock is +y, the soundboard faces +z, and low E is on the -x side.
   The camera stays still; moving between games moves the guitar. */
import * as THREE from '../shared/vendor/three.module.min.js';
import { COLORS, STRING_COLORS } from './music.js';

export const SCALE = 6.5;
export const HOLE_Y = -4.86;
export const fretY = n => -SCALE * (1 - 2 ** (-n / 12));
const STRING_Z = 0.14;
const stringX = (s, y) => (0.215 + 0.075 * Math.min(1, Math.max(0, -y / SCALE))) * (s * 0.4 - 1);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = (a, b) => a + Math.random() * (b - a);

/* ---------- Painted textures ---------- */
function canvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function wood(base, dark, light, lines, wobble, repeatX, repeatY) {
  const t = canvas(1024, 1024, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < lines; i++) {
      const x = rand(0, w), phase = rand(0, 7), bend = rand(0, wobble);
      g.strokeStyle = Math.random() < 0.6 ? dark : light;
      g.globalAlpha = rand(0.04, 0.3);
      g.lineWidth = rand(0.5, 2.6);
      g.beginPath();
      for (let y = 0; y <= h; y += 32) g.lineTo(x + Math.sin(y / 190 + phase) * bend, y);
      g.stroke();
    }
    g.globalAlpha = 0.035;
    g.fillStyle = light;
    for (let i = 0; i < 900; i++) g.fillRect(rand(0, w), rand(0, h), rand(10, 60), 1.2);
  });
  t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  return t;
}

function rosetteTexture() {
  return canvas(1024, 1024, (g, w) => {
    const R = w / 2, unit = R / 0.72;
    g.translate(R, R);
    const ring = (r, width, color) => {
      g.strokeStyle = color; g.lineWidth = width * unit;
      g.beginPath(); g.arc(0, 0, r * unit, 0, 7); g.stroke();
    };
    ring(0.565, 0.25, '#2b1a4f');
    const colors = ['#fff3d6', '#ff5c8a', '#ffcf33', '#4cc3ff'];
    const n = 72;
    for (let i = 0; i < n; i++) {
      g.save();
      g.rotate((i / n) * Math.PI * 2);
      for (let row = -3; row <= 3; row++) {
        for (let col = -1; col <= 1; col++) {
          g.fillStyle = colors[(Math.abs(row) + Math.abs(col) + (i % 2)) % 4];
          g.fillRect((0.565 + row * 0.018) * unit - 5, col * 11 - 5, 10, 9.5);
        }
      }
      g.restore();
    }
    [[0.452, 0.012, '#f2d9a4'], [0.478, 0.008, '#e2a24c'], [0.652, 0.008, '#e2a24c'], [0.682, 0.014, '#f2d9a4']].forEach(r => ring(...r));
  });
}

const glowTexture = () => canvas(128, 128, g => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.25, 'rgba(255,255,255,.5)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
});

const css = hex => '#' + hex.toString(16).padStart(6, '0');
const beads = new Map();
/* A glossy numbered bead, or a hollow ring for guides. */
export function beadTexture(label, color, hollow) {
  // Join as text: adding the numbers would give different beads the same key.
  const key = [label, color, !!hollow].join('/');
  if (!beads.has(key)) {
    beads.set(key, canvas(160, 160, g => {
      g.beginPath();
      g.arc(80, 80, 66, 0, 7);
      if (hollow) {
        g.fillStyle = 'rgba(20,6,24,.55)'; g.fill();
        g.setLineDash([20, 12]); g.lineWidth = 8; g.strokeStyle = css(color); g.stroke();
      } else {
        const r = g.createRadialGradient(60, 48, 6, 80, 80, 70);
        r.addColorStop(0, '#fff'); r.addColorStop(0.3, css(color)); r.addColorStop(1, css(color));
        g.fillStyle = r; g.fill();
        g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,.85)'; g.stroke();
      }
      g.fillStyle = hollow ? '#fff' : '#210a24';
      g.font = `700 ${String(label).length > 1 ? 62 : 80}px "Fredoka", sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(label, 80, 86);
    }));
  }
  return beads.get(key);
}

/* ---------- Guitar ---------- */
function bodyShape() {
  const s = new THREE.Shape();
  const half = [[0.7, -3.25, 1.4, -3.5, 1.4, -4.2], [1.4, -4.75, 1.17, -4.95, 1.17, -5.4],
    [1.17, -5.95, 1.85, -6.1, 1.85, -6.95], [1.85, -7.7, 1.15, -8.12, 0, -8.12]];
  s.moveTo(0, -3.25);
  half.forEach(b => s.bezierCurveTo(...b));
  // The same curves mirrored, in reverse.
  for (let i = 3; i >= 0; i--) {
    const b = half[i], end = i ? half[i - 1].slice(4) : [0, -3.25];
    s.bezierCurveTo(-b[2], b[3], -b[0], b[1], -end[0], end[1]);
  }
  return s;
}

function buildGuitar() {
  const root = new THREE.Group();
  // Cartoon wood: bright colours with only a few bold grain lines.
  const spruce = wood('#f7b867', '#d98b3c', '#ffd79a', 260, 3, 0.27, 0.16);
  const rosewood = wood('#8a3a22', '#5e2412', '#b0532e', 160, 26, 0.5, 0.3);
  const ebony = wood('#5a2e1a', '#43200f', '#7a4126', 40, 6, 1.6, 0.4);
  const mahogany = wood('#d9773a', '#b45a26', '#f09a5a', 50, 10, 0.8, 0.4);
  // Cel shading: three flat tones instead of a smooth fade.
  const steps = new THREE.DataTexture(new Uint8Array([110, 190, 255]), 3, 1, THREE.RedFormat);
  steps.minFilter = steps.magFilter = THREE.NearestFilter;
  steps.needsUpdate = true;
  const toon = o => new THREE.MeshToonMaterial({ gradientMap: steps, ...o });
  const M = {
    top: toon({ map: spruce }), side: toon({ map: rosewood }), neck: toon({ map: mahogany }),
    board: toon({ map: ebony }),
    bridge: toon({ map: rosewood }),
    bone: toon({ color: 0xfff7e6 }),
    metal: toon({ color: 0xe9e4f5 }),
    gold: toon({ color: 0xffcf33 }),
    pearl: toon({ color: 0xffffff, emissive: 0x554466 }),
    dark: new THREE.MeshBasicMaterial({ color: 0x3a1240 }),
    ink: new THREE.MeshBasicMaterial({ color: 0x3a1240 })
  };
  // A thick ink outline: the back faces, pushed out along their normals.
  const inkLine = new THREE.MeshBasicMaterial({ color: 0x3a1240, side: THREE.BackSide });
  inkLine.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.045;');
  };
  const add = (geo, mat, x = 0, y = 0, z = 0, parent = root) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const outlined = m => {
    const line = new THREE.Mesh(m.geometry, inkLine);
    line.raycast = () => {}; // never picked
    m.add(line);
    return m;
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const extrude = (shape, depth, bevel = 0) => new THREE.ExtrudeGeometry(shape, {
    depth, curveSegments: 48, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3
  });

  // Body
  const outline = bodyShape();
  const hole = new THREE.Path();
  hole.absarc(0, HOLE_Y, 0.43, 0, Math.PI * 2, true);
  const holed = outline.clone();
  holed.holes.push(hole);
  outlined(add(extrude(holed, 0.98), M.side, 0, 0, -0.99));
  add(new THREE.ShapeGeometry(holed, 64), M.top).castShadow = false;
  add(new THREE.CircleGeometry(0.43, 48), M.dark, 0, HOLE_Y, -0.1);
  const points = outline.getSpacedPoints(220).map(p => new THREE.Vector3(p.x, p.y, 0));
  points.pop();
  const edge = new THREE.CatmullRomCurve3(points, true);
  // Ink edges drawn round the top and back, like a cartoon.
  add(new THREE.TubeGeometry(edge, 260, 0.05, 8, true), M.ink);
  add(new THREE.TubeGeometry(edge, 260, 0.04, 6, true), M.ink, 0, 0, -0.98);
  const inner = add(new THREE.TubeGeometry(edge, 260, 0.018, 4, true), M.bone, 0, -5.8 * 0.035, 0.003);
  inner.scale.set(0.965, 0.965, 1);
  const rosette = add(new THREE.CircleGeometry(0.72, 72), toon({
    map: rosetteTexture(), transparent: true
  }), 0, HOLE_Y, 0.004);
  rosette.castShadow = false;
  rosette.geometry.dispose();
  rosette.geometry = new THREE.RingGeometry(0.43, 0.72, 72);

  // Bridge
  outlined(add(box(1.75, 0.26, 0.07), M.bridge, 0, -6.57, 0.035));
  outlined(add(box(0.78, 0.3, 0.12), M.bridge, 0, -6.6, 0.06));
  add(box(0.7, 0.035, 0.15), M.bone, 0, -SCALE, 0.08);
  add(box(0.7, 0.05, 0.13), M.bone, 0, -6.69, 0.07);

  // Neck and fingerboard
  const trapezoid = (topHalf, bottomHalf, y0, y1) => {
    const s = new THREE.Shape();
    s.moveTo(-topHalf, y0); s.lineTo(topHalf, y0); s.lineTo(bottomHalf, y1); s.lineTo(-bottomHalf, y1);
    return s;
  };
  outlined(add(extrude(trapezoid(0.23, 0.28, 0.05, -3.3), 0.14, 0.03), M.neck, 0, 0, -0.17));
  add(box(0.4, 0.5, 0.8), M.neck, 0, -3.1, -0.5);
  outlined(add(extrude(trapezoid(0.262, 0.325, 0, -4.36), 0.075), M.board, 0, 0, 0.003));
  add(box(0.525, 0.06, 0.115), M.bone, 0, 0.03, 0.06);
  for (let n = 1; n <= 19; n++) {
    const y = fretY(n);
    const fret = add(new THREE.CylinderGeometry(0.0125, 0.0125, 2 * (0.262 + 0.063 * (-y / 4.36)), 10), M.metal, 0, y, 0.082);
    fret.rotation.z = Math.PI / 2;
  }
  // Position dots are not traditional on a classical guitar, but they help students.
  [3, 5, 7, 9, 12].forEach(n => {
    const y = (fretY(n) + fretY(n - 1)) / 2;
    (n === 12 ? [-0.11, 0.11] : [0]).forEach(x => {
      add(new THREE.CircleGeometry(0.026, 24), M.pearl, x, y, 0.0795).castShadow = false;
    });
  });

  // Slotted headstock
  const head = new THREE.Group();
  head.position.set(0, 0.06, 0.02);
  head.rotation.x = -0.24;
  root.add(head);
  const hs = new THREE.Shape();
  hs.moveTo(-0.26, 0); hs.lineTo(-0.37, 0.28); hs.lineTo(-0.36, 1.72);
  hs.bezierCurveTo(-0.3, 1.78, -0.22, 1.74, -0.18, 1.82);
  hs.bezierCurveTo(-0.1, 1.96, 0.1, 1.96, 0.18, 1.82);
  hs.bezierCurveTo(0.22, 1.74, 0.3, 1.78, 0.36, 1.72);
  hs.lineTo(0.37, 0.28); hs.lineTo(0.26, 0);
  [-0.18, 0.18].forEach(x => {
    const slot = new THREE.Path();
    slot.absarc(x, 1.46, 0.06, 0, Math.PI, false);
    slot.lineTo(x - 0.06, 0.42);
    slot.absarc(x, 0.42, 0.06, Math.PI, Math.PI * 2, false);
    hs.holes.push(slot);
  });
  outlined(add(extrude(hs, 0.18, 0.012), M.side, 0, 0, -0.18, head));
  [0.56, 0.94, 1.32].forEach(y => [-1, 1].forEach(side => {
    const roller = add(new THREE.CylinderGeometry(0.042, 0.042, 0.22, 16), M.bone, side * 0.18, y, -0.07, head);
    const shaft = add(new THREE.CylinderGeometry(0.016, 0.016, 0.2, 10), M.gold, side * 0.46, y, -0.1, head);
    roller.rotation.z = shaft.rotation.z = Math.PI / 2;
    add(box(0.02, 0.2, 0.14), M.gold, side * 0.385, y, -0.09, head);
    add(new THREE.SphereGeometry(0.1, 20, 14), M.pearl, side * 0.6, y, -0.1, head).scale.set(0.55, 1, 0.75);
  }));

  // String ends between the nut and the rollers
  root.updateMatrixWorld(true);
  for (let s = 0; s < 6; s++) {
    const low = s < 3;
    const order = low ? s : 5 - s;
    const from = new THREE.Vector3(stringX(s, 0), 0.03, 0.12);
    const to = new THREE.Vector3((low ? -1 : 1) * (0.2 - order * 0.015), [0.56, 0.94, 1.32][order], -0.03).applyMatrix4(head.matrixWorld);
    const mid = from.clone().lerp(to, 0.5);
    const piece = add(new THREE.CylinderGeometry(0.007, 0.007, from.distanceTo(to), 6), low ? M.metal : M.bone, mid.x, mid.y, mid.z);
    piece.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize());
  }
  return root;
}

/* ---------- Strings ---------- */
function buildStrings(root, shared) {
  return STRING_COLORS.map((color, s) => {
    const bass = s < 3;
    const r = [0.0175, 0.0155, 0.0135, 0.0145, 0.0125, 0.011][s];
    const u = {
      uA: { value: new THREE.Vector3(stringX(s, 0), 0, 0.122) },
      uB: { value: new THREE.Vector3(stringX(s, -SCALE), -SCALE, 0.158) },
      uAmp: { value: 0 }, uEnd: { value: 1 }, uPhase: { value: 0 }, uGlow: { value: 0 },
      uSpread: shared.spread, uColor: { value: new THREE.Color(color) }
    };
    const geo = new THREE.CylinderGeometry(r, r, 1, 8, 64).translate(0, 0.5, 0);
    const mat = new THREE.MeshStandardMaterial(bass
      ? { color: 0xe8d6b4, metalness: 0.95, roughness: 0.28 }
      : { color: 0xfff2dc, metalness: 0.05, roughness: 0.2, emissive: 0x554433 });
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = 'uniform vec3 uA, uB; uniform float uAmp, uEnd, uPhase, uSpread;\n' +
        sh.vertexShader.replace('#include <begin_vertex>', `
          float q = clamp(position.y / uEnd, 0., 1.);
          vec3 transformed = mix(uB, uA, position.y) + vec3(position.x / uSpread, 0., position.z);
          transformed.x += uAmp / uSpread * (sin(3.1416 * q) * sin(uPhase) + .3 * sin(6.2832 * q) * sin(uPhase * 2.1));`);
    };
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    root.add(mesh);

    // A simple hidden copy casts the shadow.
    const shadow = new THREE.Mesh(new THREE.CylinderGeometry(r, r, SCALE, 5),
      new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    shadow.position.copy(u.uA.value).lerp(u.uB.value, 0.5);
    shadow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), u.uA.value.clone().sub(u.uB.value).normalize());
    shadow.castShadow = true;
    root.add(shadow);

    // The blurred, glowing shape of a vibrating string.
    const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(2, 1, 1, 64).translate(0, 0.5, 0), new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `uniform vec3 uA, uB; uniform float uAmp, uEnd, uSpread; varying vec2 vP;
        void main() {
          float q = clamp(position.y / uEnd, 0., 1.);
          vec3 p = mix(uB, uA, position.y);
          p.x += position.x * (uAmp * 1.25 * sin(3.1416 * q) + .028) / uSpread;
          p.z += .012;
          vP = vec2(position.x, position.y / uEnd);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
        }`,
      fragmentShader: `uniform vec3 uColor; uniform float uGlow; varying vec2 vP;
        void main() {
          if (vP.y > 1.) discard;
          float e = abs(vP.x);
          float a = (.28 + .9 * pow(e, 5.)) * (1. - smoothstep(.86, 1., e)) + .55 * exp(-e * e * 14.);
          gl_FragColor = vec4(mix(uColor, vec3(1.), .25) * a * uGlow * .75, 1.);
        }`
    }));
    ribbon.frustumCulled = false;
    ribbon.renderOrder = 3;
    root.add(ribbon);
    return { u, amp: 0, speed: 46 + s * 7 };
  });
}

/* ---------- Particles ---------- */
class Particles {
  constructor(scene, shared, max = 1400) {
    this.max = max;
    this.next = 0;
    this.items = Array.from({ length: max }, () => ({ life: 0 }));
    this.pos = new Float32Array(max * 3).fill(9999);
    this.col = new Float32Array(max * 3);
    this.size = new Float32Array(max);
    const geo = this.geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(this.size, 1));
    const points = new THREE.Points(geo, new THREE.ShaderMaterial({
      uniforms: { uMap: { value: shared.glow }, uPx: shared.px },
      transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float size; attribute vec3 color; varying vec3 vC; uniform float uPx;
        void main() { vC = color; vec4 p = modelViewMatrix * vec4(position, 1.);
          gl_PointSize = size * uPx / -p.z; gl_Position = projectionMatrix * p; }`,
      fragmentShader: `uniform sampler2D uMap; varying vec3 vC;
        void main() { gl_FragColor = vec4(vC * texture2D(uMap, gl_PointCoord).a, 1.); }`
    }));
    points.frustumCulled = false;
    points.renderOrder = 20;
    scene.add(points);
    this.tint = new THREE.Color();
  }
  emit(p, color, o = {}) {
    const i = this.next = (this.next + 1) % this.max;
    const { speed = 1, life = 0.8, size = 0.09, gravity = 0.8, spread = 0 } = o;
    const a = rand(0, Math.PI * 2), v = speed * Math.sqrt(Math.random());
    this.pos[i * 3] = p.x + rand(-spread, spread);
    this.pos[i * 3 + 1] = p.y + rand(-spread, spread);
    this.pos[i * 3 + 2] = p.z;
    this.tint.set(color);
    this.items[i] = {
      life, total: life, gravity, size: size * rand(0.5, 1.3),
      vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(0, speed * 0.6),
      r: this.tint.r, g: this.tint.g, b: this.tint.b
    };
  }
  burst(p, color, n = 30, o) {
    for (let i = 0; i < (calm ? n / 4 : n); i++) this.emit(p, color, o);
  }
  update(dt) {
    for (let i = 0; i < this.max; i++) {
      const q = this.items[i];
      if (q.life <= 0) { this.size[i] = 0; continue; }
      q.life -= dt;
      q.vy -= q.gravity * dt;
      this.pos[i * 3] += q.vx * dt;
      this.pos[i * 3 + 1] += q.vy * dt;
      this.pos[i * 3 + 2] += q.vz * dt;
      const k = Math.max(0, q.life / q.total);
      this.size[i] = q.size * (0.4 + 0.6 * k);
      this.col[i * 3] = q.r * k; this.col[i * 3 + 1] = q.g * k; this.col[i * 3 + 2] = q.b * k;
    }
    for (const name of ['position', 'color', 'size']) this.geo.attributes[name].needsUpdate = true;
  }
}

/* ---------- Stage ---------- */
export class Stage {
  constructor(canvasEl) {
    // Without graphics acceleration the games are too slow to play, so this fails
    // and main.js offers the music skills games instead.
    const renderer = this.renderer = new THREE.WebGLRenderer({
      canvas: canvasEl, antialias: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true
    });
    // Cartoon colours stay bright and saturated without film-style tone mapping.
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.canvas = canvasEl;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
    this.shared = { spread: { value: 1 }, glow: glowTexture(), px: { value: 1000 } };
    this.time = 0;
    this.energy = 0;
    this.quality = Math.min(devicePixelRatio || 1, 2);
    this.slow = 0;

    this.buildEnvironment();
    this.buildBackdrop();
    this.guitar = buildGuitar();
    this.scene.add(this.guitar);
    this.strings = buildStrings(this.guitar, this.shared);
    this.particles = new Particles(this.scene, this.shared);
    this.markers = new THREE.Group();
    this.scene.add(this.markers);
    this.markerList = [];
    this.waves = [];
    this.beams = [];
    this.buildTarget();

    this.raycaster = new THREE.Raycaster();
    this.plane = new THREE.Plane();
    this.view = { fx: 0, fy: -5, rx: 0, ry: 0, rz: 0, spread: 1, dist: 30, ox: 0, oy: 0 };
    this.poseFn = () => ({});
    this.redraw = 0; // frames left to redraw the shadows
    this.resize();
  }

  buildEnvironment() {
    // Soft boxes that only appear as reflections in the varnish.
    const env = new THREE.Scene();
    env.background = new THREE.Color(0x0c0410);
    const panel = (color, power, w, h, x, y, z) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      env.add(m);
    };
    panel(0xffe2bd, 4, 5, 1.2, -4, 6, 4);
    panel(0xff6a4c, 3, 1.4, 7, 8, 1, 2);
    panel(0x8a4bff, 3, 1.4, 7, -8, -1, 2);
    panel(0xffd0b0, 0.8, 8, 0.6, 0, -6, 5);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(env, 0.03).texture;
    pmrem.dispose();

    const key = new THREE.SpotLight(0xffd3a0, 210, 40, 0.42, 0.9, 2);
    key.position.set(-4.5, 6, 9);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.01;
    key.shadow.camera.near = 4;
    key.shadow.camera.far = 24;
    this.rim = new THREE.PointLight(0xff5f7e, 60, 22);
    this.rim.position.set(5, 2.5, 2.5);
    const violet = new THREE.PointLight(0x8f5bff, 30, 22);
    violet.position.set(-5, -4, 2);
    // Fill light, so the shaded side of the toon guitar stays colourful.
    const fill = new THREE.HemisphereLight(0xfff4e0, 0xb05a9a, 1.4);
    this.scene.add(key, key.target, this.rim, violet, fill);
  }

  buildBackdrop() {
    this.bg = { uTime: { value: 0 }, uEnergy: { value: 0 }, uAspect: { value: 1 } };
    const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: this.bg, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 1., 1.); }',
      fragmentShader: `varying vec2 v; uniform float uTime, uEnergy, uAspect;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        // A four-pointed cartoon twinkle.
        float twinkle(vec2 f, float r) {
          f = abs(f);
          return smoothstep(r, r * .8, pow(f.x, .5) + pow(f.y, .5));
        }
        void main() {
          // Worked out in sRGB colours, then converted at the end.
          vec2 p = vec2((v.x - .5) * uAspect, v.y - .5);
          vec2 d = p - vec2(uAspect * .18, .02);
          vec3 c = mix(vec3(.29, .11, .31), vec3(.52, .22, .55), v.y);  // brand plum
          // Turning sun rays behind the guitar
          float a = atan(d.y, d.x) / 6.2831853 + uTime * .006;
          float ray = step(.5, fract(a * 22.));
          c = mix(c, c + vec3(.08, .04, .07), ray * smoothstep(1.8, .1, length(d)));
          // Warm glow that grows with the music
          c = mix(c, vec3(1., .69, .6), clamp(exp(-3.2 * length(d)) * (.45 + uEnergy * .4), 0., .8));  // peach glow
          // Polka dots drifting up
          vec2 g = fract(vec2(p.x * 12., p.y * 12. - uTime * .25)) - .5;
          c += vec3(.06, .05, .08) * smoothstep(.12, .09, length(g));
          // Twinkling stars
          for (int i = 0; i < 2; i++) {
            float k = 4. + float(i) * 2.5;
            vec2 q = p * k + vec2(0., uTime * .03 * (float(i) + 1.));
            vec2 id = floor(q);
            vec2 f = fract(q) - .5 - (vec2(hash(id), hash(id + 7.)) - .5) * .5;
            float on = step(.7, hash(id + 11.)) * (.55 + .45 * sin(uTime * 2. + hash(id) * 40.));
            c = mix(c, mix(vec3(1., .85, .7), vec3(1., .6, .8), hash(id + 5.)), twinkle(f, .42 + .2 * hash(id + 3.)) * on);
          }
          c *= 1. - .25 * pow(length(v - .5) * 1.3, 3.);
          gl_FragColor = vec4(pow(clamp(c, 0., 1.), vec3(2.2)), 1.);
          #include <colorspace_fragment>
        }`
    }));
    back.frustumCulled = false;
    back.renderOrder = -10;
    this.scene.add(back);
  }

  buildTarget() {
    // The rosette lights up as the target in Strum Along.
    const ring = this.target = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.8, 72), new THREE.ShaderMaterial({
      uniforms: { uPulse: { value: 0 }, uColor: { value: new THREE.Color(COLORS.gold) } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 p; uniform float uPulse; uniform vec3 uColor;
        void main() { float d = abs(length(p) - .575);
          gl_FragColor = vec4(uColor * (exp(-d * d * 900.) * (.5 + uPulse) + exp(-d * 14.) * (.1 + uPulse * .5)), 1.); }`
    }));
    ring.position.set(0, HOLE_Y, 0.02);
    ring.visible = false;
    ring.renderOrder = 2;
    this.guitar.add(ring);
  }

  /* ---- Views ---- */
  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    this.w = w; this.h = h;
    this.renderer.setPixelRatio(this.quality);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.tan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    this.shared.px.value = h * this.quality / (2 * this.tan);
    this.bg.uAspect.value = w / h;
    this.applyPose();
  }
  /* Returns true if the view changed. */
  applyPose() {
    const next = this.poseFn();
    const changed = Object.keys(next).some(k => Math.abs(next[k] - this.view[k]) > 0.001);
    Object.assign(this.view, next);
    if (changed) this.redraw = 3;
    return changed;
  }
  distFor(width) { return width / (2 * this.tan * this.camera.aspect); }
  halfHeight() { return this.view.dist * this.tan; }

  /* The guitar never swings between views: the picture fades to the new one. */
  setPose(fn) {
    this.poseFn = () => ({ fx: 0, fy: -5, rx: 0, ry: 0, rz: 0, spread: 1, ox: 0, oy: 0, dist: 14, ...fn() });
    if (this.applyPose() && !calm) this.canvas.animate([{ opacity: 0 }, { opacity: 1 }], 350);
  }

  /* Whole-guitar view for the home page. side: leave room for text on the left. */
  poseHome() {
    this.setPose(() => (this.w > this.h * 1.05
      ? { fy: -4.75, rz: -0.62, rx: -0.12, ry: -0.34, dist: 13, ox: 13 * this.tan * this.camera.aspect * 0.4, oy: -0.15 }
      : { fy: -5.1, rz: -0.2, rx: -0.1, ry: -0.2, dist: this.distFor(4.3), ox: 0.1, oy: this.distFor(4.3) * this.tan * 0.36 }));
  }

  /* Close view of the frets, like tablature: nut on the left, high E on top.
     oy moves the neck up or down. area() instead gives the free space, in pixels
     from the top and bottom of the screen, and the neck fills it. */
  poseFrets(last, oy = 0, area = null) {
    this.lastFret = last;
    this.setPose(() => {
      const top = 0.42, bottom = fretY(last) - 0.05;
      let width = (top - bottom) * 1.04;
      // Neck height in pixels, and its middle (1 = top of the screen, -1 = bottom)
      let wanted = Math.min(Math.max(this.h * 0.4, Math.min(250, this.h * 0.56)), 400);
      let middle = oy;
      if (area) {
        const { top: above, bottom: below } = area();
        const free = Math.max(90, this.h - above - below);
        wanted = Math.min(free, 330);
        middle = 1 - (2 * above + free) / this.h;
      } else {
        // Keep every string on the screen, even on a small phone held sideways.
        const room = Math.max(0, 1 - wanted / this.h - 0.04);
        middle = Math.max(-room, Math.min(room, middle));
      }
      let spread = wanted / ((this.w / width) * 0.56);
      if (spread < 1) { width /= spread; spread = 1; }
      const dist = this.distFor(width);
      return { fy: (top + bottom) / 2, rz: Math.PI / 2, rx: -0.2, spread: Math.min(spread, 3.4), dist, oy: middle * dist * this.tan };
    });
  }

  /* Strumming view: low E on top, so a down strum is a downward swipe. */
  poseStrum() {
    this.setPose(() => {
      const wide = this.w > this.h;
      const width = wide ? Math.min(5.6, 3.1 * this.camera.aspect) : 3;
      const dist = this.distFor(width);
      return { fy: HOLE_Y, rz: -Math.PI / 2, rx: -0.42, ry: 0.06, dist, ox: -width * (wide ? 0.24 : 0.2), oy: wide ? -0.05 : 0.1 };
    });
  }

  /* ---- Picking ---- */
  ray(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    this.raycaster.setFromCamera({ x: ((clientX - r.left) / r.width) * 2 - 1, y: 1 - ((clientY - r.top) / r.height) * 2 }, this.camera);
    return this.raycaster.ray;
  }
  /* Where the pointer meets the strings, in guitar space. */
  locate(clientX, clientY) {
    const m = this.guitar.matrixWorld;
    const normal = new THREE.Vector3(0, 0, 1).transformDirection(m);
    this.plane.setFromNormalAndCoplanarPoint(normal, new THREE.Vector3(0, 0, STRING_Z).applyMatrix4(m));
    const hit = this.ray(clientX, clientY).intersectPlane(this.plane, new THREE.Vector3());
    return hit ? this.guitar.worldToLocal(hit) : null;
  }
  /* The string and fret under the pointer, or null when off the fingerboard. */
  fretAt(p, last) {
    if (!p || p.y > 0.5 || p.y < fretY(last) - 0.02) return null;
    const step = stringX(1, p.y) - stringX(0, p.y);
    const s = Math.round((p.x - stringX(0, p.y)) / step);
    if (s < 0 || s > 5) return null;
    let fret = 0;
    while (p.y < fretY(fret) && fret < last) fret++;
    return { string: s, fret };
  }
  /* Strings crossed when moving from a to b, in order. */
  crossings(a, b) {
    const out = [];
    if (!a || !b) return out;
    for (let s = 0; s < 6; s++) {
      const da = a.x - stringX(s, a.y), db = b.x - stringX(s, b.y);
      if ((da < 0) === (db < 0)) continue;
      const k = da / (da - db), y = a.y + (b.y - a.y) * k;
      if (y < 0.05 && y > -SCALE + 0.05) out.push({ string: s, k, y });
    }
    return out.sort((m, n) => m.k - n.k);
  }

  /* ---- Positions ---- */
  local(string, fret) {
    const y = fret === 0 ? 0.2 : fretY(fret - 1) * 0.38 + fretY(fret) * 0.62;
    return new THREE.Vector3(stringX(string, y), y, STRING_Z + 0.03);
  }
  toWorld(v) { return v.applyMatrix4(this.guitar.matrixWorld); }
  at(string, fret) { return this.toWorld(this.local(string, fret)); }
  holePoint(string = 2.5, y = HOLE_Y) { return this.toWorld(new THREE.Vector3(stringX(string, y), y, STRING_Z + 0.05)); }

  /* ---- Effects ---- */
  vibrate(string, fret = 0, velocity = 0.8, where = null) {
    const s = this.strings[string];
    s.amp = Math.min(0.085, 0.03 + velocity * 0.05);
    s.u.uEnd.value = 2 ** (-fret / 12);
    s.u.uGlow.value = 0.8;
    this.energy = Math.min(1, this.energy + 0.14 * velocity);
    if (where) this.particles.burst(where, STRING_COLORS[string], 7, { speed: 0.9, life: 0.7, size: 0.075 });
  }
  wave(point, color = COLORS.gold, size = 2.4) {
    if (calm) return;
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.965, 1, 96), new THREE.MeshBasicMaterial({
      color, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
    }));
    mesh.position.copy(point);
    mesh.rotation.x = this.view.rx;
    mesh.renderOrder = 15;
    this.scene.add(mesh);
    this.waves.push({ mesh, age: 0, size });
  }
  beam(a, b, color) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.05, a.distanceTo(b), 10, 1, true), new THREE.MeshBasicMaterial({
      color, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending
    }));
    mesh.position.copy(a).lerp(b, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    mesh.renderOrder = 18;
    this.scene.add(mesh);
    this.beams.push({ mesh, age: 0 });
  }
  celebrate() {
    const h = this.halfHeight(), w = h * this.camera.aspect;
    for (let i = 0; i < 6; i++) {
      this.particles.burst(new THREE.Vector3(rand(-w, w) * 0.8, rand(-0.2, 0.8) * h, 0.8), STRING_COLORS[i], 45,
        { speed: h * 1.1, life: 1.6, size: h * 0.06, gravity: h * 0.5 });
    }
    this.energy = 1;
  }
  sprite(texture, size) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
    sp.scale.setScalar(size);
    return sp;
  }
  glowSprite(color, size) {
    const sp = this.sprite(this.shared.glow, size);
    sp.material.color.set(color);
    sp.material.blending = THREE.AdditiveBlending;
    return sp;
  }

  /* list: [{ string, fret, label, color, hollow, barreTo }] */
  setMarkers(list) {
    const keep = new Set(this.markerList.map(m => m.key));
    this.markers.children.slice().forEach(o => {
      this.markers.remove(o);
      o.material.dispose();
      if (o.userData.bar) o.geometry.dispose(); // sprites share one geometry
    });
    this.markerList = list.map(m => {
      const key = [m.string, m.fret, m.label, m.color, m.hollow, m.barreTo].join();
      const item = { ...m, key, pop: keep.has(key) ? 1 : 0 };
      if (m.barreTo !== undefined) {
        item.bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 1, 6, 16), new THREE.MeshBasicMaterial({
          color: m.color, transparent: true, opacity: m.hollow ? 0.28 : 0.85, depthTest: false, depthWrite: false, toneMapped: false
        }));
        item.bar.userData.bar = true;
        item.bar.renderOrder = 8;
        this.markers.add(item.bar);
      }
      item.glow = this.glowSprite(m.color, 1);
      item.glow.renderOrder = 9;
      item.bead = this.sprite(beadTexture(m.label ?? '', m.color, !!m.hollow), 1);
      item.bead.renderOrder = 10;
      this.markers.add(item.glow, item.bead);
      return item;
    });
  }

  placeMarkers(dt) {
    const gap = 0.092 * this.view.spread;
    for (const m of this.markerList) {
      m.pop = Math.min(1, m.pop + dt * 5);
      const k = 1 + Math.sin(m.pop * Math.PI) * 0.35;
      const p = this.at(m.string, m.fret);
      const size = Math.min(gap * 1.18, 0.34) * k * Math.min(1, m.pop * 3 + 0.1);
      m.bead.position.copy(p);
      m.bead.scale.setScalar(size);
      m.glow.position.copy(p);
      m.glow.scale.setScalar(size * (2.3 + Math.sin(this.time * 4) * 0.2));
      m.glow.material.opacity = m.hollow ? 0.22 : 0.6;
      if (m.bar) {
        const q = this.at(m.barreTo, m.fret);
        const len = p.distanceTo(q), r = size * 0.36;
        m.bar.position.copy(p).lerp(q, 0.5);
        m.bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize());
        m.bar.scale.set(r * 2, len / 2, r * 2);
      }
    }
  }

  /* ---- Guitar picks for Strum Along ---- */
  makePick(type) {
    const shape = new THREE.Shape();
    shape.moveTo(0.3, 0);
    shape.bezierCurveTo(0.26, 0.1, 0.02, 0.25, -0.12, 0.26);
    shape.bezierCurveTo(-0.28, 0.24, -0.28, -0.24, -0.12, -0.26);
    shape.bezierCurveTo(0.02, -0.25, 0.26, -0.1, 0.3, 0);
    const color = { D: COLORS.coral, U: COLORS.gold, X: COLORS.violet }[type];
    const geo = this.pickGeo || (this.pickGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.03, curveSegments: 20, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 3
    }));
    const pick = new THREE.Group();
    const body = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
      color, emissive: color, emissiveIntensity: 0.18, roughness: 0.3, clearcoat: 1
    }));
    if (type === 'U') body.rotation.z = Math.PI;
    const glow = this.glowSprite(color, 1.2);
    glow.material.opacity = 0.3;
    const label = this.sprite(beadLabel(type), 0.36);
    label.position.z = 0.1;
    label.renderOrder = 7;
    glow.renderOrder = 4;
    pick.add(glow, body, label);
    pick.userData.color = color;
    this.guitar.add(pick);
    return pick;
  }
  /* Free a pick or comet. Shared textures and geometry are kept. */
  dispose(group) {
    group.removeFromParent();
    group.traverse(o => {
      if (!o.material) return;
      if (o.userData.ownMap) o.material.map.dispose();
      o.material.dispose();
    });
  }

  /* ---- Comets for Note Comets ---- */
  makeComet(draw, color, size) {
    const g = new THREE.Group();
    const glow = this.glowSprite(color, size * 2.6);
    const face = this.sprite(canvas(256, 256, ctx => {
      const r = ctx.createRadialGradient(100, 80, 10, 128, 128, 120);
      r.addColorStop(0, '#fffaf0'); r.addColorStop(0.55, '#ffe3bd'); r.addColorStop(1, css(color));
      ctx.fillStyle = r;
      ctx.beginPath(); ctx.arc(128, 128, 118, 0, 7); ctx.fill();
      ctx.lineWidth = 6; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.fillStyle = ctx.strokeStyle = '#2a0c30';
      draw(ctx);
    }), size);
    face.userData.ownMap = true;
    glow.renderOrder = 11;
    face.renderOrder = 12;
    g.add(glow, face);
    this.scene.add(g);
    return g;
  }

  /* ---- Frame ---- */
  update(dt) {
    this.time += dt;
    const v = this.view, root = this.guitar;
    root.rotation.set(v.rx, v.ry, v.rz);
    root.scale.set(v.spread, 1, 1);
    this.shared.spread.value = v.spread;
    const focus = new THREE.Vector3(v.fx * v.spread, v.fy, 0).applyEuler(root.rotation);
    root.position.set(v.ox - focus.x, v.oy - focus.y, -focus.z);
    root.updateMatrixWorld(true);

    this.camera.position.set(0, 0, v.dist);

    this.energy *= Math.exp(-dt * 1.5);
    this.bg.uTime.value = calm ? 0 : this.time % 1000;
    this.bg.uEnergy.value = this.energy;
    this.rim.intensity = 38 + this.energy * 70;
    this.target.material.uniforms.uPulse.value *= Math.exp(-dt * 6);

    for (const s of this.strings) {
      s.amp *= Math.exp(-dt * 1.7);
      s.u.uAmp.value = s.amp < 0.0012 ? 0 : s.amp;
      s.u.uPhase.value = (s.u.uPhase.value + dt * s.speed) % 6283.1853;
      s.u.uGlow.value *= Math.exp(-dt * 1.5);
    }
    this.waves = this.waves.filter(w => {
      w.age += dt * 1.5;
      w.mesh.scale.setScalar(0.2 + w.size * (1 - (1 - w.age) ** 3));
      w.mesh.material.opacity = Math.max(0, 1 - w.age) * 0.7;
      if (w.age < 1) return true;
      this.drop(w.mesh);
      return false;
    });
    this.beams = this.beams.filter(b => {
      b.age += dt * 3;
      b.mesh.material.opacity = Math.max(0, 1 - b.age);
      if (b.age < 1) return true;
      this.drop(b.mesh);
      return false;
    });
    // Dust drifting through the lights
    if (!calm && Math.random() < dt * 14) {
      const h = v.dist * this.tan;
      this.particles.emit(new THREE.Vector3(rand(-1, 1) * h * this.camera.aspect, rand(-1, 1) * h, rand(0.3, 1)), 0x8a5a3c,
        { speed: h * 0.03, life: 5, size: h * 0.018, gravity: -h * 0.01 });
    }
    this.placeMarkers(dt);
    this.particles.update(dt);

    // Shadows only need redrawing when the view changes.
    this.renderer.shadowMap.autoUpdate = this.time < 1 || this.redraw-- > 0;
    this.renderer.render(this.scene, this.camera);
    this.adapt(dt);
  }
  drop(mesh) {
    this.scene.remove(mesh);
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
  /* Lower the resolution if the device cannot keep up. */
  adapt(dt) {
    this.slow = this.slow * 0.97 + (dt > 0.028 ? 0.03 : 0);
    if (this.time > 3 && this.slow > 0.6 && this.quality > 0.8) {
      this.quality = Math.max(0.75, this.quality * 0.8);
      this.slow = 0;
      this.resize();
    }
  }
}

const labels = {};
function beadLabel(type) {
  return labels[type] || (labels[type] = canvas(128, 128, g => {
    g.strokeStyle = '#2a0c30';
    g.lineWidth = 15;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    if (type === 'X') { g.moveTo(40, 40); g.lineTo(88, 88); g.moveTo(88, 40); g.lineTo(40, 88); }
    else {
      const d = type === 'D' ? 1 : -1, y = n => 64 + n * d;
      g.moveTo(64, y(-34)); g.lineTo(64, y(34));
      g.moveTo(38, y(10)); g.lineTo(64, y(34)); g.lineTo(90, y(10));
    }
    g.stroke();
  }));
}
