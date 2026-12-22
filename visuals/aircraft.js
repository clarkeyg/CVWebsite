// A four-engine military transport, modelled from simple lofts. plane.html?view=...&w=&h=
import * as THREE from 'three';
const P = new URLSearchParams(location.search), num = (k, d) => +(P.get(k) ?? d);
const W = num('w', 1600), H = num('h', 900), night = P.get('mood') === 'night';
const V = THREE.Vector3, lerp = THREE.MathUtils.lerp;

// Loft: rings of points along x, joined into a skin.
const loft = (rings, closed = true) => {
  const n = rings[0].length, pos = [], uv = [], idx = [];
  rings.forEach((r, i) => r.forEach((p, j) => { pos.push(p.x, p.y, p.z); uv.push(i / (rings.length - 1), j / (n - 1)); }));
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  { const N = g.attributes.normal; let dot = 0; rings.forEach((r, i) => { const c = r.reduce((a, b) => a.add(b), new V()).divideScalar(n); r.forEach((q, j) => { dot += (q.x - c.x) * N.getX(i * n + j) + (q.y - c.y) * N.getY(i * n + j) + (q.z - c.z) * N.getZ(i * n + j); }); }); if (dot < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); } }
  // Weld the seam's normals so no line shows where the ring closes.
  if (closed) { const N = g.attributes.normal; for (let i = 0; i < rings.length; i++) { const a = i * n, b = a + n - 1, v = new V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } }
  return g;
};
// Smooth interpolation through [x, ...values] stations.
const curve = (tbl, x) => {
  let i = 0; while (i < tbl.length - 2 && x > tbl[i + 1][0]) i++;
  const a = tbl[Math.max(i - 1, 0)], b = tbl[i], c = tbl[i + 1], d = tbl[Math.min(i + 2, tbl.length - 1)], h = c[0] - b[0], t = THREE.MathUtils.clamp((x - b[0]) / h, 0, 1);
  return b.slice(1).map((_, k) => { k++; const m0 = i ? (c[k] - a[k]) / (c[0] - a[0]) : (c[k] - b[k]) / h, m1 = i < tbl.length - 2 ? (d[k] - b[k]) / (d[0] - b[0]) : (c[k] - b[k]) / h; const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * c[k] + (t3 - t2) * h * m1; });
};
const body = (tbl, N = 140, M = 72) => {
  const L = tbl[tbl.length - 1][0], rings = [];
  for (let i = 0; i <= N; i++) { const u = i / N, x = L * (u < .12 ? .12 * Math.pow(u / .12, 2) : u); const [cy, rw, up, dn, sq] = curve(tbl, x); const r = [];
    for (let j = 0; j <= M; j++) { const a = j / M * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), s = Math.sin(a), e = 2 / sq; r.push(new V(x, cy + Math.sign(s) * Math.pow(Math.abs(s), e) * (s > 0 ? up : dn), Math.sign(c) * Math.pow(Math.abs(c), e) * rw)); } rings.push(r); }
  return loft(rings);
};
// Aerofoil section between two stations: [root/tip offset, chord, thickness]
const foil = (K = 40) => { const p = []; for (let i = 0; i <= K; i++) { const a = i / K * Math.PI * 2, x = (1 + Math.cos(a)) / 2, yt = 5 * (0.2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1036 * x ** 4); p.push([x, (a < Math.PI ? 1 : -1) * yt + .03 * Math.sin(Math.PI * x)]); } return p; };
const wing = (st, up = false) => { const F = foil(), rings = []; const S = 10; for (let i = 0; i < st.length - 1; i++) for (let k = 0; k <= S; k++) { if (i && !k) continue; const t = k / S, a = st[i], b = st[i + 1], q = a.map((v, m) => lerp(v, b[m], t)); const [span, x, y, chord, th] = q; rings.push(F.map(([fx, fy]) => up ? new V(x + fx * chord, span, y + fy * chord * th) : new V(x + fx * chord, y + fy * chord * th, span))); } 
  const g = loft(rings); return g; };

const scene = new THREE.Scene();
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); renderer.setSize(W, H); renderer.setPixelRatio(1); renderer.setClearColor(0, 0);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = num('expo', .9); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; document.body.appendChild(renderer.domElement);

// Faint panel lines and slight wear, so the skin does not read as plastic.
const skin = (rx, ry) => { const c = document.createElement('canvas'); c.width = c.height = 2048; const x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, 2048, 2048); let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${R() > .5 ? '255,255,255' : '0,0,0'},${R() * .05})`; x.fillRect(R() * 2048, R() * 2048, 60 + R() * 260, 40 + R() * 200); }
  x.strokeStyle = 'rgba(0,0,0,.30)'; x.lineWidth = 1.3; for (let i = 0; i <= rx; i++) { x.beginPath(); x.moveTo(i * 2048 / rx, 0); x.lineTo(i * 2048 / rx, 2048); x.stroke(); } for (let j = 0; j <= ry; j++) { x.beginPath(); for (let i = 0; i < rx; i++) { const o = (i % 2) * .5; x.moveTo(i * 2048 / rx, (j + o) * 2048 / ry); x.lineTo((i + 1) * 2048 / rx, (j + o) * 2048 / ry); } x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; t.colorSpace = THREE.SRGBColorSpace; return t; };
const grey = (rx, ry, col = 0xb4bcc6) => { const t = skin(rx, ry); return new THREE.MeshPhysicalMaterial({ color: col, map: t, roughness: .46, metalness: .22, bumpMap: t, bumpScale: .6, clearcoat: .12, clearcoatRoughness: .5, side: THREE.DoubleSide }); };
const dark = new THREE.MeshPhysicalMaterial({ color: 0x0b0e13, roughness: .12, metalness: .2, clearcoat: 1 }), black = new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: .55, metalness: .3 });

const plane = new THREE.Group(); const add = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; plane.add(o); return o; };
// x runs nose to tail; stations: x, centre height, half width, height above, height below, squareness
const FUS = [[0, -1.05, .02, .02, .02, 2], [.5, -.98, .92, .72, .78, 2], [1.5, -.72, 1.75, 1.45, 1.42, 2.05], [3, -.38, 2.36, 2.22, 1.98, 2.1], [5, -.1, 2.72, 2.72, 2.36, 2.15], [7.5, 0, 2.82, 2.82, 2.6, 2.2], [12, 0, 2.82, 2.86, 2.66, 2.25], [22, 0, 2.82, 2.86, 2.66, 2.25], [26, .1, 2.8, 2.78, 2.5, 2.2], [31, .75, 2.42, 2.18, 1.98, 2.1], [36, 1.55, 1.62, 1.42, 1.3, 2.05], [40, 2.12, .82, .82, .74, 2], [42.6, 2.4, .2, .24, .22, 2]];
add(body(FUS), grey(34, 14));
// Wing box fairing on top, and the landing gear fairings along the lower sides
add(body([[0, 0, .05, .05, .05, 2.2], [1.2, 0, 1.5, .5, .5, 2.4], [4, .1, 2.2, .82, .6, 2.6], [8, .1, 2.2, .8, .6, 2.6], [11, 0, 1.3, .45, .4, 2.4], [13, -.05, .05, .05, .05, 2.2]], 70, 48), grey(10, 6)).position.set(11.2, 2.72, 0);
for (const s of [1, -1]) add(body([[0, 0, .05, .05, .05, 2.2], [1.5, 0, .8, .8, .75, 2.4], [4, 0, 1.12, 1.15, 1.0, 2.6], [9, 0, 1.12, 1.15, 1.0, 2.6], [12, .1, .7, .7, .6, 2.4], [14.5, .3, .05, .05, .05, 2.2]], 70, 48), grey(12, 5)).position.set(11.5, -1.75, s * 2.35);
// Main wing: span, x, y, chord, thickness. Slight droop towards the tips.
const WNG = [[0, 13.2, 3.28, 7.1, .15], [2.6, 13.35, 3.3, 7.0, .15], [9, 15.1, 3.02, 5.35, .135], [20.4, 18.35, 2.35, 2.75, .115], [21.1, 18.95, 2.32, 1.7, .10], [21.35, 19.6, 2.32, .55, .08]];
for (const s of [1, -1]) add(wing(WNG.map((r) => [r[0] * s, ...r.slice(1)])), grey(18, 6, 0xaab3bd));
// Fin, then the tailplane mounted on top of it
add(wing([[2.2, 32.2, 0, 9.4, .11], [3.4, 33.6, 0, 7.6, .115], [10.6, 38.2, 0, 5.2, .10], [11.1, 38.6, 0, 4.6, .06]], true), grey(9, 8, 0xaab3bd));
for (const s of [1, -1]) add(wing([[0, 38.1, 10.75, 5.0, .10], [.8 * s, 38.3, 10.78, 4.8, .10], [8.6 * s, 42.2, 10.6, 2.2, .09], [9.0 * s, 42.8, 10.6, 1.0, .07]]), grey(9, 5, 0xaab3bd));
add(body([[0, 0, .03, .03, .03, 2], [1.4, 0, .42, .42, .42, 2], [4.5, 0, .42, .42, .42, 2], [6.6, 0, .03, .03, .03, 2]], 40, 32), grey(6, 4)).position.set(37.2, 10.75, 0);
// Refuelling probe, cockpit glass
const probe = new THREE.CatmullRomCurve3([new V(4.7, 2.5, 0), new V(3.9, 2.82, 0), new V(2.4, 2.62, 0), new V(.9, 2.12, 0)]); add(new THREE.TubeGeometry(probe, 30, .065, 12), black);
{ const at = (x, ang) => { const [cy, rw, up, dn, sq] = curve(FUS, x), c = Math.cos(ang), s = Math.sin(ang), e = 2 / sq; return new V(x, cy + Math.sign(s) * Math.pow(Math.abs(s), e) * (s > 0 ? up : dn), Math.sign(c) * Math.pow(Math.abs(c), e) * rw); };
  const pane = (x0, x1, a0, a1, skew) => { const p = [], id = [], K = 8; for (let i = 0; i <= K; i++) for (let j = 0; j <= K; j++) { const a = lerp(a0, a1, j / K), x = lerp(x0, x1, i / K) + skew * (j / K), v = at(x, a), v2 = at(x, a).sub(new V(x, curve(FUS, x)[0], 0)).normalize(); p.push(v.x - .02, v.y + v2.y * .035, v.z + v2.z * .035); } for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) { const q = i * (K + 1) + j; id.push(q, q + 1, q + K + 1, q + 1, q + K + 2, q + K + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals(); const m = add(g, dark); m.material.side = THREE.DoubleSide; };
  const D = Math.PI / 180; for (const m of [0, 1]) { const A = (d) => (m ? 180 - d : d) * D; pane(2.15, 2.75, A(70), A(88.5), .12); pane(2.3, 2.95, A(47), A(67.5), .1); pane(2.7, 3.7, A(33), A(45), .15); pane(3.9, 4.75, A(33), A(44), .1); pane(1.9, 2.5, A(30), A(42), .15); } }
// Engines: slim nacelles with eight curved blades, blurred as if turning
const blade = () => { const p = [], id = [], N = 16, r0 = .42, r1 = 2.67; for (let i = 0; i <= N; i++) { const t = i / N, r = lerp(r0, r1, t), sweep = .15 * Math.sin(t * Math.PI * .9) - .62 * t * t, ch = .20 + .36 * Math.sin(Math.min(1, t * 1.15) * Math.PI * .72) - .30 * t ** 6, tw = lerp(1.05, .32, t); for (const e of [-.5, .5]) { const a = sweep / r * 1.1 + e * ch * Math.cos(tw) / r; p.push(e * ch * Math.sin(tw), Math.cos(a) * r, Math.sin(a) * r); } } for (let i = 0; i < N; i++) { const q = i * 2; id.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals(); return g; };
const BG = blade(), blurN = 9;
for (const [z, x, y, dir] of [[5.75, 9.6, 2.45, 1], [11.05, 11.3, 2.2, -1], [-5.75, 9.6, 2.45, -1], [-11.05, 11.3, 2.2, 1]]) {
  add(body([[0, 0, .5, .5, .5, 2], [.4, -.08, .62, .62, .82, 2.2], [1.5, -.12, .74, .74, .98, 2.3], [4.5, .0, .76, .76, .86, 2.3], [8.5, .18, .5, .5, .46, 2.2], [10.6, .28, .1, .1, .1, 2]], 70, 44), grey(10, 6, 0xa7b0ba)).position.set(x, y - .35, z);
  const sp = add(body([[0, 0, .02, .02, .02, 2], [.35, 0, .28, .28, .28, 2], [1.1, 0, .5, .5, .5, 2]], 30, 32), black); sp.position.set(x - 1.05, y - .35, z);
  const intake = add(new THREE.SphereGeometry(.34, 24, 16), black); intake.scale.set(.5, .55, 1.15); intake.position.set(x + .28, y - 1.08, z);
  for (let b = 0; b < 8; b++) for (let k = 0; k < blurN; k++) { const m = new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: .5, side: THREE.DoubleSide, transparent: true, opacity: .95 / blurN * (1 - .55 * k / blurN) * 1.5, depthWrite: false }); const o = new THREE.Mesh(BG, m); o.position.set(x - .55, y - .35, z); o.scale.z = dir; o.rotation.x = b * Math.PI / 4 + z + dir * k * .035; plane.add(o); }
  const disc = new THREE.Mesh(new THREE.RingGeometry(.5, 2.67, 64), new THREE.MeshBasicMaterial({ color: night ? 0x0a0e18 : 0x3a4250, transparent: true, opacity: .07, side: THREE.DoubleSide, depthWrite: false })); disc.rotation.y = Math.PI / 2; disc.position.set(x - .55, y - .35, z); plane.add(disc);
}
// Navigation lights
const lamp = (x, y, z, col, s) => { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), g = q.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.08, col); g.addColorStop(.3, col.replace(',1)', ',.25)')); g.addColorStop(1, col.replace(',1)', ',0)')); q.fillStyle = g; q.fillRect(0, 0, 128, 128); const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.NormalBlending })); m.scale.setScalar(s); m.position.set(x, y, z); plane.add(m); };
if (P.get('lamps') !== '0') { const s = num('lamp', 2); lamp(19.2, 2.35, 21.4, 'rgba(70,255,150,1)', s); lamp(19.2, 2.35, -21.4, 'rgba(255,70,50,1)', s); lamp(44, 10.8, 0, 'rgba(255,255,255,1)', s * .8); }

plane.position.set(-21, 0, 0); const rig = new THREE.Group(); rig.add(plane); scene.add(rig);
rig.rotation.set(num('roll', 0), num('yaw', 0), num('nose', 0), 'YZX');

// Light: the same low sun and sky as the cloud renders.
const az = num('az', .5), el = num('el', .12), sd = new V(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
const sun = new THREE.DirectionalLight(night ? 0x9fb8ff : 0xffb066, num('sun', night ? 1.6 : 6)); sun.position.copy(sd).multiplyScalar(80); sun.castShadow = true; const fill = new THREE.HemisphereLight(num('mood2', 0) ? 0x9fb8e8 : 0xb9cdea, night ? 0x141a2c : 0xd9b9a0, num('fill', night ? .5 : 1.5)); scene.add(fill); sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 200 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06; scene.add(sun);
const go = () => { const d = num('d', 78), ca = num('ca', 0), ce = num('ce', .1); const cam = new THREE.PerspectiveCamera(num('fov', 30), W / H, 1, 500); cam.position.set(Math.sin(ca) * Math.cos(ce) * d, Math.sin(ce) * d, Math.cos(ca) * Math.cos(ce) * d); cam.lookAt(num('tx', 0), num('ty', 2), 0); renderer.render(scene, cam); document.title = 'ok'; };
new THREE.TextureLoader().load(P.get('env') || 'env-dawn.webp', (t) => { t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(t).texture; scene.environmentIntensity = num('envi', 1.15); go(); }, undefined, () => { scene.add(new THREE.HemisphereLight(0x8fb0e0, 0x504048, 2)); go(); });
