'use strict';
/* ===== Земли Легенд — графика: мир, модели, эффекты (Three.js r128) ===== */
const GFX = (function () {
  const T = THREE;
  { const sh = T.Color.prototype.setHex; T.Color.prototype.setHex = function (h) { sh.call(this, h); return this.convertSRGBToLinear(); }; }   // все цвета задаются как на экране
  const QS = { low: { pr: 1, sh: 0, seg: 110, parts: 500, grass: 0, far: 125, env: 0, post: 0, blob: 1 }, med: { pr: 1.5, sh: 1024, seg: 150, parts: 1000, grass: 2400, far: 190, env: 1, post: 0, blob: 1 }, high: { pr: 2, sh: 2048, seg: 190, parts: 1800, grass: 4600, far: 230, env: 1, post: 1, blob: 2 } };
  let renderer, scene, camera, sun, hemi, skyMat, sky, stars, Q, qn = 'med', lampMat, winMat, lampLights = [], clouds = [], waterMesh, shake = 0;
  const camPos = new T.Vector3(0, 18, 14), camLook = new T.Vector3();
  const GEO = {}, MAT = {};
  function geo(k) {
    if (GEO[k]) return GEO[k]; let g;
    switch (k) {
      case 'sph': g = new T.SphereGeometry(1, 18, 14); break;
      case 'sphl': g = new T.SphereGeometry(1, 9, 7); break;
      case 'hsphl': g = new T.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2); break;
      case 'cyl8': g = new T.CylinderGeometry(1, 1, 1, 8); break;
      case 'hsph': g = new T.SphereGeometry(1, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2); break;
      case 'box': g = new T.BoxGeometry(1, 1, 1); break;
      case 'cyl': g = new T.CylinderGeometry(1, 1, 1, 14); break;
      case 'cyl6': g = new T.CylinderGeometry(1, 1, 1, 6); break;
      case 'cylT': g = new T.CylinderGeometry(0.72, 1, 1, 14); break;
      case 'cylV': g = new T.CylinderGeometry(1, 0.78, 1, 14); break;
      case 'limb': g = new T.CylinderGeometry(1, 0.78, 1, 10); break;
      case 'torso': g = new T.LatheGeometry([[0.1, -0.08], [0.165, -0.02], [0.185, 0.06], [0.172, 0.17], [0.16, 0.26], [0.185, 0.38], [0.212, 0.5], [0.205, 0.58], [0.15, 0.65], [0.075, 0.7], [0.001, 0.71]].map(p => new T.Vector2(p[0], p[1])), 18); break;
      case 'skirt': g = new T.LatheGeometry([[0.168, 0.02], [0.19, -0.2], [0.225, -0.55], [0.27, -1]].map(p => new T.Vector2(p[0], p[1])), 18); break;
      case 'cone': g = new T.ConeGeometry(1, 1, 12); break;
      case 'cone6': g = new T.ConeGeometry(1, 1, 6); break;
      case 'cone4': g = new T.ConeGeometry(1, 1, 4); g.rotateY(Math.PI / 4); break;
      case 'ico': g = new T.IcosahedronGeometry(1, 0); break;
      case 'ico1': g = new T.IcosahedronGeometry(1, 1); break;
      case 'tor': g = new T.TorusGeometry(1, 0.1, 6, 20); break;
      case 'arc': g = new T.TorusGeometry(1, 0.06, 5, 14, Math.PI); break;
      case 'disc': g = new T.CircleGeometry(1, 28); g.rotateX(-Math.PI / 2); break;
      case 'ring': g = new T.RingGeometry(0.86, 1, 40); g.rotateX(-Math.PI / 2); break;
      case 'tri': g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 1, 0.6, 0, 1.1, -0.5, 0, 0, 0, 0, 1.1, -0.5, 0, 0.45, -0.75, 0], 3)); g.computeVertexNormals(); break;
    }
    return (GEO[k] = g);
  }
  function mat(c, o) {
    o = o || {}; const k = c + '|' + (o.e || 0) + '|' + (o.ei || 0) + '|' + (o.r == null ? 0.7 : o.r) + '|' + (o.m || 0) + '|' + (o.f ? 1 : 0) + '|' + (o.o == null ? 1 : o.o) + '|' + (o.ds ? 1 : 0);
    if (MAT[k]) return MAT[k];
    const m = std({ color: c, roughness: o.r == null ? 0.7 : o.r, metalness: (o.m || 0) * (Q.env ? 1 : 0.4), flatShading: !!o.f });
    if (o.e) { m.emissive = new T.Color(o.e); m.emissiveIntensity = o.ei == null ? 1 : o.ei; }
    if (o.o != null && o.o < 1) { m.transparent = true; m.opacity = o.o; m.depthWrite = false; }
    if (o.ds) m.side = T.DoubleSide;
    return (MAT[k] = m);
  }
  function shade(c, f) { const k = new T.Color(c); k.multiplyScalar(f); return k.getHex(); }
  function geo_(n) { return geo(n); }
  function P(par, g, m, sx, sy, sz, x, y, z, rx, ry, rz) {
    const o = new T.Mesh(geo(g), m); o.scale.set(sx, sy, sz); o.position.set(x || 0, y || 0, z || 0);
    if (rx || ry || rz) o.rotation.set(rx || 0, ry || 0, rz || 0); o.castShadow = true; par.add(o); return o;
  }
  function G(par, x, y, z) { const g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); par.add(g); return g; }
  function tex(w, h, fn, lin) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.encoding = lin ? T.LinearEncoding : T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; return t; }

  /* ================= сцена ================= */
  const STD = [], uTime = { value: 0 }; let post = null, grass = null, waterN = null, envI = -1;
  function std(o) { const m = new T['MeshStandardMaterial'](o); STD.push(m); return m; }
  // бесшовный шум для текстур
  function pn(x, y, P) { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), h = (a, b) => hash2(((a % P) + P) % P + 17, ((b % P) + P) % P + 31); return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v); }
  function fbm(x, y, P) { return pn(x * P, y * P, P) * 0.5 + pn(x * P * 2, y * P * 2, P * 2) * 0.3 + pn(x * P * 4, y * P * 4, P * 4) * 0.2; }
  function grayTex(n, P, lo, hi, extra) { return tex(n, n, (c, w) => { const im = c.createImageData(w, w); for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const g = clamp(lo + (hi - lo) * fbm(i / w, j / w, P), 0, 1) * 255, o = (j * w + i) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = g; im.data[o + 3] = 255; } c.putImageData(im, 0, 0); if (extra) extra(c, w); }, true); }
  function normTex(n, P, str) { return tex(n, n, (c, w) => { const H = new Float32Array(w * w); for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) H[j * w + i] = fbm(i / w, j / w, P); const im = c.createImageData(w, w), g = (i, j) => H[((j + w) % w) * w + ((i + w) % w)]; for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { let dx = (g(i + 1, j) - g(i - 1, j)) * str, dy = (g(i, j + 1) - g(i, j - 1)) * str; const l = Math.hypot(dx, dy, 1), o = (j * w + i) * 4; im.data[o] = (-dx / l * 0.5 + 0.5) * 255; im.data[o + 1] = (-dy / l * 0.5 + 0.5) * 255; im.data[o + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[o + 3] = 255; } c.putImageData(im, 0, 0); }, true); }
  const strokes = (n, len, wd, vert) => (c, w) => { const r = mkRng(n * 7 + len); for (let i = 0; i < n; i++) { const x = r() * w, y = r() * w, a = vert ? Math.PI / 2 + (r() - 0.5) * 0.25 : r() * 6.283, l = len * (0.5 + r()), v = r() < 0.5 ? 255 : 0; c.strokeStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (0.1 + r() * 0.22) + ')'; c.lineWidth = wd * (0.5 + r()); for (const ox of [-w, 0, w]) for (const oy of [-w, 0, w]) { c.beginPath(); c.moveTo(x + ox, y + oy); c.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); c.stroke(); } } };
  // цвет после тонмаппинга (ACES, как в three) — чтобы туман совпадал с небом
  function disp(c, out) {
    const k = renderer.toneMappingExposure / 0.6, r = c.r * k, g = c.g * k, b = c.b * k, f = v => Math.max(0, (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081));
    const a = f(0.59719 * r + 0.35458 * g + 0.04823 * b), d = f(0.076 * r + 0.90834 * g + 0.13383 * b), e = f(0.0284 * r + 0.01566 * g + 0.83777 * b);
    const s = v => { v = clamp(v, 0, 1); return v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055; };
    return out.setRGB(s(1.60475 * a - 0.53108 * d - 0.07367 * e), s(-0.10208 * a + 1.10813 * d - 0.00605 * e), s(-0.00327 * a - 0.07276 * d + 1.07602 * e));
  }
  function init(canvas, quality) {
    qn = QS[quality] ? quality : 'med'; Q = QS[qn];
    renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, Q.pr));
    renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
    renderer.shadowMap.enabled = !!Q.sh; renderer.shadowMap.type = T.PCFSoftShadowMap;
    scene = new T.Scene(); scene.fog = new T.Fog(0xbfe3ff, 40, Q.far);
    camera = new T.PerspectiveCamera(48, 1, 0.5, 900);
    hemi = new T.HemisphereLight(0xdfefff, 0x6a7a4a, 0.4); scene.add(hemi);
    sun = new T.DirectionalLight(0xfff2d8, 1); scene.add(sun); scene.add(sun.target);
    if (Q.sh) { sun.castShadow = true; sun.shadow.mapSize.set(Q.sh, Q.sh); const c = sun.shadow.camera; c.left = c.bottom = -38; c.right = c.top = 38; c.near = 5; c.far = 170; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06; }
    if (Q.env) buildEnv();
    buildSky(); const n0 = scene.children.length; buildTerrain(); buildGrass(); buildProps(); buildVillage(); buildOutposts(); buildLandmarks(); buildGates(); buildRooms();
    for (const c of scene.children.slice(n0)) if (!c.isInstancedMesh && !c.isPoints && !c.isLight && c.frustumCulled !== false && (c.isMesh || c.isGroup || c.isSprite)) regStaticAuto(c);
    mergeStatics();
    buildFx(); buildPedestal();
    if (Q.post) buildPost();
    resize(); window.addEventListener('resize', resize);
  }
  function resize() { const w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (post) { const s = renderer.getDrawingBufferSize(new T.Vector2()); post.rt.setSize(s.x, s.y); } }
  // карта окружения: мягкий свет неба и отражения на металле и воде
  function buildEnv() {
    const es = new T.Scene(), g = new T.SphereGeometry(50, 32, 20), p = g.attributes.position, col = new Float32Array(p.count * 3), top = new T.Color(0x2f74d0), hor = new T.Color(0xd8ecff), gr = new T.Color(0x56683e), c = new T.Color();
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 50; if (y >= 0) c.copy(hor).lerp(top, Math.pow(y, 0.5)); else c.copy(hor).lerp(gr, Math.min(1, -y * 4)); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new T.BufferAttribute(col, 3)); es.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    const sm = new T.MeshBasicMaterial(); sm.color.setRGB(40, 36, 28); const s = new T.Mesh(new T.SphereGeometry(3.2, 12, 8), sm); s.position.set(22, 38, 18); es.add(s);
    const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, 0.03).texture; pm.dispose(); g.dispose();
  }
  function buildPost() {
    const gl = renderer.getContext(); if (!renderer.capabilities.isWebGL2 || !gl.getExtension('EXT_color_buffer_float')) return;
    const s = renderer.getDrawingBufferSize(new T.Vector2());
    const rt = new T.WebGLMultisampleRenderTarget(s.x, s.y, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true }); rt.samples = 4;
    const m = new T.ShaderMaterial({ uniforms: { t: { value: rt.texture }, ex: { value: renderer.toneMappingExposure } }, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: 'uniform sampler2D t;uniform float ex;varying vec2 vU;vec3 fit(vec3 v){return (v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081);}\nvoid main(){vec3 c=texture2D(t,vU).rgb;vec3 b=(texture2D(t,vU,2.5).rgb+texture2D(t,vU,4.).rgb+texture2D(t,vU,5.5).rgb)/3.;c+=max(b-.95,0.)*.5;c=mix(c,b,.025);c*=ex/.6;c=clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*fit(mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c),0.,1.);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,1.22);c=(c-.5)*1.08+.5;c*=1.-.42*pow(length(vU-.5)*1.3,2.6);gl_FragColor=vec4(c,1.);}' });
    const ps = new T.Scene(), q = new T.Mesh(new T.PlaneGeometry(2, 2), m); q.frustumCulled = false; ps.add(q); post = { rt, ps, cam: new T.Camera() };
  }
  function render() { cull();
    if (post) { renderer.setRenderTarget(post.rt); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(post.ps, post.cam); } else renderer.render(scene, camera); }

  /* ---- небо, день и ночь ---- */
  function buildSky() {
    skyMat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new T.Color(0x3f8fe6) }, hor: { value: new T.Color(0xbfe3ff) }, sunDir: { value: new T.Vector3(0, 1, 0) }, sunCol: { value: new T.Color(0xfff2c0) } },
      vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform vec3 top,hor,sunDir,sunCol;varying vec3 vP;\nvoid main(){vec3 d=normalize(vP);float h=clamp(d.y,0.,1.);vec3 c=mix(hor,top,pow(h,.5));float s=max(dot(d,sunDir),0.);c+=sunCol*(pow(s,500.)*6.+pow(s,40.)*.5+pow(s,6.)*.14);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' });
    sky = new T.Mesh(new T.SphereGeometry(700, 24, 14), skyMat); sky.frustumCulled = false; scene.add(sky);
    const n = 500, p = new Float32Array(n * 3), r = mkRng(5);
    for (let i = 0; i < n; i++) { const a = r() * 6.283, e = Math.acos(r() * 0.95), R = 650; p[i * 3] = Math.cos(a) * Math.sin(e) * R; p[i * 3 + 1] = Math.cos(e) * R; p[i * 3 + 2] = Math.sin(a) * Math.sin(e) * R; }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(p, 3));
    stars = new T.Points(sg, new T.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); stars.frustumCulled = false; scene.add(stars);
    const cm = new T.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, fog: false, depthWrite: false, emissive: 0xffffff, emissiveIntensity: 0.35 });
    for (let i = 0; i < 18; i++) { const c = new T.Group(); for (let k = 0; k < 6; k++) { const m = new T.Mesh(geo('sph'), cm); m.scale.set(10 + r() * 12, 4.5 + r() * 3.5, 8 + r() * 7); m.position.set((r() - 0.5) * 30, (r() - 0.5) * 3, (r() - 0.5) * 14); c.add(m); } c.position.set((r() - 0.5) * 760, 100 + r() * 45, (r() - 0.5) * 760); c.userData.sp = 1.5 + r() * 2; scene.add(c); clouds.push(c); }
    clouds.mat = cm;
  }
  const C1 = new T.Color(), C2 = new T.Color(), C3 = new T.Color();
  const BTINT = [null, 0x9fc8a0, 0xf2d8a0, 0xeaf4ff, 0x6a3a34, 0xffc4dc, 0x5a3f8a, 0x2a8a80, 0xbcd8ff, 0x6a1a48, 0x2a2a52, 0xe8c890, 0x1a6a7a];
  let dayF = 1;
  let todFix = null;
  function envPhase() { if (todFix != null) return todFix; const p = (Date.now() / 1000 % 600) / 600; return p < 0.72 ? Math.PI * p / 0.72 : Math.PI + Math.PI * (p - 0.72) / 0.28; }
  function updateEnv(dt, px, pz, time) {
    const ang = envPhase(), sh = Math.sin(ang);
    for (const o of SPIN) { if (o.userData.ay) o.rotation.y += dt * o.userData.sp; else o.rotation.z += dt * o.userData.sp; }
    dayF = sstep(-0.1, 0.22, sh); const dusk = clamp(1 - Math.abs(sh) / 0.3, 0, 1) * 0.7;
    C1.setHex(0x060a22).lerp(C2.setHex(0x2f7fe0), dayF).lerp(C2.setHex(0x4a4a90), dusk * 0.6);
    skyMat.uniforms.top.value.copy(C1);
    C1.setHex(0x16224a).lerp(C2.setHex(0xc4e4ff), dayF).lerp(C2.setHex(0xff9a5a), dusk);
    const w = biomeW(px, pz); let far = Q.far;
    const w6 = (w[6] || 0) + (w[9] || 0) + (w[10] || 0) + ((w[7] || 0) + (w[12] || 0)) * 0.7, w5 = w[5] || 0, dkb = w[6] || w[7] || w[9] || w[10] || w[12];
    for (let i = 1; i < w.length; i++) if (w[i] > 0.02) { C3.setHex(BTINT[i]).multiplyScalar(i === 6 || i === 7 || i === 9 || i === 10 || i === 12 ? 0.75 : 0.3 + 0.7 * dayF); C1.lerp(C3, w[i] * (i === 6 || i === 7 || i === 9 || i === 10 || i === 12 ? 0.85 : 0.5)); }
    far *= 1 - 0.3 * w[4] - 0.16 * w[1] - 0.3 * w6;
    skyMat.uniforms.hor.value.copy(C1); if (post) scene.fog.color.copy(C1); else disp(C1, scene.fog.color); scene.fog.far = far * 1.15; scene.fog.near = far * 0.42;
    const sy = Math.max(0.3, Math.abs(sh)), sx = Math.cos(ang) * 0.8;
    skyMat.uniforms.sunDir.value.set(sx, sh > -0.05 ? sh : -sh, 0.45).normalize();
    skyMat.uniforms.sunCol.value.setHex(sh > -0.05 ? 0xfff0b8 : 0xb8c8ff).multiplyScalar(sh > -0.05 ? 1 : 0.5);
    sun.color.setHex(0x9fb0ff).lerp(C2.setHex(0xfff0d4), dayF).lerp(C2.setHex(0xffa050), dusk * 0.6); sun.intensity = (0.62 + 0.66 * Math.max(dayF, 0.6 * w6)) * (1 - 0.15 * w6); if (w6) sun.color.lerp(C2.setHex(w[7] ? 0x9affe0 : w[9] ? 0xff9ac8 : w[10] ? 0xe0e4ff : w[12] ? 0x9af0e8 : 0xb49aff), 0.55); if (w5) sun.color.lerp(C2.setHex(0xffd8e8), 0.25 * dayF);
    hemi.intensity = ((Q.env ? 0.3 : 0.7) - 0.06 * dayF) * (1 + 0.5 * w6); hemi.color.setHex(0x8f9fe0).lerp(C2.setHex(0xe6f2ff), dayF); if (w6) hemi.color.lerp(C2.setHex(w[7] ? 0x7ae8d0 : w[9] ? 0xe88ab0 : w[10] ? 0xc0c4e8 : w[12] ? 0x7ad8e0 : 0xa88ae8), 0.5);
    sun.position.set(px + sx * 50, sy * 70, pz + 32); sun.target.position.set(px, 0, pz);
    stars.material.opacity = (1 - dayF) * 0.9; stars.position.set(px, 0, pz); sky.position.set(px, 0, pz);
    clouds.mat.color.setHex(0x3a4468).lerp(C2.setHex(0xffffff), dayF).lerp(C2.setHex(0xffb890), dusk * 0.7); clouds.mat.emissive.copy(clouds.mat.color);
    for (const c of clouds) { c.position.x += c.userData.sp * dt; if (c.position.x > 400) c.position.x = -400; }
    const nf = 1 - dayF; lampMat.emissiveIntensity = 0.3 + nf * 2.4; winMat.emissiveIntensity = nf * 1.8;
    for (const l of lampLights) l.intensity = nf * 1.6;
    const ei = 0.34 + 0.4 * dayF; if (Math.abs(ei - envI) > 0.02) { envI = ei; for (const m of STD) m.envMapIntensity = ei * (m.userData.ek || 1); }
    uTime.value = time; if (waterN) { waterN.offset.set(time * 0.012, time * 0.008); waterMesh.position.y = WL + Math.sin(time * 0.8) * 0.05; }
    updGrass(px, pz);
  }

  /* ---- земля ---- */
  function buildTerrain() {
    const S = (WR + 40) * 2, N = Q.seg, g = new T.PlaneGeometry(S, S, N, N); g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position, col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), h = terrainH(x, z), d = Math.hypot(x, z); pos.setY(i, h);
      const w = biomeW(x, z); let r = 0, gg = 0, b = 0;
      for (let k = 0; k < 5; k++) { r += BIOMES[k].col[0] * w[k]; gg += BIOMES[k].col[1] * w[k]; b += BIOMES[k].col[2] * w[k]; }
      const n = 0.86 + vnoise(x * 0.35, z * 0.35) * 0.16 + vnoise(x * 0.05 + 40, z * 0.05) * 0.16;
      r *= n; gg *= n; b *= n;
      const dry = vnoise(x * 0.028 + 70, z * 0.028 + 9); if (dry > 0.6 && w[0] + w[1] > 0.4) { const t = (dry - 0.6) * 1.2 * (w[0] + w[1]); r = lerp(r, 0.52, t); gg = lerp(gg, 0.55, t); b = lerp(b, 0.24, t); }
      if (w[4] > 0.3) { const l = vnoise(x * 0.09 + 5, z * 0.09 + 1); if (l > 0.66) { const t = (l - 0.66) * 2.4 * w[4]; r += t * 0.5; gg += t * 0.1; } }
      if (w[2] > 0.3) { const du = Math.sin(x * 0.16 + z * 0.1 + vnoise(x * 0.03, z * 0.03) * 6) * 0.05 * w[2]; r += du; gg += du; b += du * 0.5; }
      const road = d < 78 ? Math.max(sstep(2.6, 1.2, Math.abs(x)), sstep(2.6, 1.2, Math.abs(z))) * sstep(78, 60, d) : 0;
      let plaza = sstep(VR - 6, VR - 12, d); for (let k = 1; k < VILLAGES.length; k++) { const v = VILLAGES[k], dv = Math.hypot(x - v.x, z - v.z); if (dv < v.r + 2) plaza = Math.max(plaza, sstep(v.r + 1, v.r - 6, dv)); } const dirt = Math.max(road, plaza * 0.9);
      if (dirt > 0) { const t = dirt * 0.85, q = 0.9 + vnoise(x * 1.3, z * 1.3) * 0.2; r = lerp(r, 0.56 * q, t); gg = lerp(gg, 0.46 * q, t); b = lerp(b, 0.33 * q, t); }
      const ld = Math.hypot(x - LAKE.x, z - LAKE.z); if (ld < LAKE.r * 1.9) { const t = sstep(WL + 1.6, WL + 0.2, h); r = lerp(r, 0.72, t); gg = lerp(gg, 0.66, t); b = lerp(b, 0.46, t); }
      if (d > WR - 26) { const t = sstep(WR - 26, WR - 6, d); r = lerp(r, 0.42, t); gg = lerp(gg, 0.42, t); b = lerp(b, 0.47, t); if (h > 26) { r = gg = b = 0.86; } }
      col[i * 3] = Math.pow(clamp(r, 0, 1), 2.2); col[i * 3 + 1] = Math.pow(clamp(gg, 0, 1), 2.2); col[i * 3 + 2] = Math.pow(clamp(b, 0, 1), 2.2);
    }
    g.setAttribute('color', new T.BufferAttribute(col, 3)); g.computeVertexNormals();
    const det = grayTex(256, 6, 0.66, 1.08, strokes(700, 9, 1.6)), nm = normTex(256, 6, 5.5); det.repeat.set(S / 8, S / 8); nm.repeat.set(S / 8, S / 8); det.anisotropy = nm.anisotropy = 4;
    const tm = std({ vertexColors: true, roughness: 0.94, metalness: 0, map: det, normalMap: Q.env ? nm : null, normalScale: new T.Vector2(0.85, 0.85) }); tm.userData.ek = 0.55;
    const m = new T.Mesh(g, tm); m.receiveShadow = true; scene.add(m);
    const WCOL = { 11: { p: [0.62, 0.44, 0.2, 0.7], r: [0.5, 0.46, 0.42], e: [0.2, 0.14, 0.1] }, 12: { p: [0.86, 0.78, 0.56, 0.65], r: [0.72, 0.66, 0.5], e: [0.03, 0.12, 0.2] }, 10: { p: [0.3, 0.16, 0.42, 0.7], r: [0.42, 0.4, 0.5], e: [0.03, 0.03, 0.08] }, 5: { p: [0.86, 0.6, 0.7, 0.6], r: [0.62, 0.54, 0.42], e: [0.5, 0.46, 0.5] }, 6: { p: [0.5, 0.2, 0.6, 1], r: [0.46, 0.42, 0.5], e: [0.24, 0.2, 0.3] }, 7: { p: [0.2, 0.62, 0.5, 0.8], r: [0.36, 0.4, 0.36], e: [0.12, 0.22, 0.24] }, 8: { p: [0.86, 0.74, 0.42, 0.6], r: [0.74, 0.66, 0.46], e: [0.36, 0.5, 0.8] }, 9: { p: [0.5, 0.1, 0.28, 0.6], r: [0.4, 0.3, 0.38], e: [0.14, 0.06, 0.12] } };
    for (const W of WORLDS) { if (!W.b) continue;
      const S2 = (W.R + 30) * 2, N2 = Math.round(N * 0.72), g2 = new T.PlaneGeometry(S2, S2, N2, N2); g2.rotateX(-Math.PI / 2); g2.translate(W.cx, 0, W.cz);
      const p2 = g2.attributes.position, c2 = new Float32Array(p2.count * 3), base = BIOMES[W.b].col;
      for (let i = 0; i < p2.count; i++) {
        const x = p2.getX(i), z = p2.getZ(i), lx = x - W.cx, lz = z - W.cz, h = terrainH(x, z), d = Math.hypot(lx, lz); p2.setY(i, h);
        const n = 0.84 + vnoise(x * 0.35, z * 0.35) * 0.18 + vnoise(x * 0.05 + 40, z * 0.05) * 0.18; let r = base[0] * n, gg = base[1] * n, b = base[2] * n;
        const pt = vnoise(x * 0.03 + 9, z * 0.03 + 3);
        { const pc = WCOL[W.b].p; if (pt > 0.56) { const t = Math.min(1, (pt - 0.56) * 3) * pc[3]; r = lerp(r, pc[0], t); gg = lerp(gg, pc[1], t); b = lerp(b, pc[2], t); } else if (pt < 0.3 && W.b !== 5 && W.b !== 8) { r *= 0.82; gg *= 0.82; b *= 0.86; } }
        const road = Math.max(sstep(3, 1.4, Math.abs(lx)) * (lz > -2 && lz < 34 ? 1 : 0), sstep(15, 9, d));
        if (road > 0) { const t = road * 0.85, q = 0.9 + vnoise(x * 1.3, z * 1.3) * 0.2, dc = WCOL[W.b].r; r = lerp(r, dc[0] * q, t); gg = lerp(gg, dc[1] * q, t); b = lerp(b, dc[2] * q, t); }
        if (d > W.R - 26) { const t = sstep(W.R - 26, W.R - 6, d), rc = WCOL[W.b].e; r = lerp(r, rc[0], t); gg = lerp(gg, rc[1], t); b = lerp(b, rc[2], t); if (h > 26 && W.b === 5) { r = gg = b = 0.9; } }
        c2[i * 3] = Math.pow(clamp(r, 0, 1), 2.2); c2[i * 3 + 1] = Math.pow(clamp(gg, 0, 1), 2.2); c2[i * 3 + 2] = Math.pow(clamp(b, 0, 1), 2.2);
      }
      g2.setAttribute('color', new T.BufferAttribute(c2, 3)); g2.computeVertexNormals(); const m2 = new T.Mesh(g2, tm); m2.receiveShadow = true; scene.add(m2);
    }
    waterN = normTex(256, 5, 7); waterN.repeat.set(7, 7);
    const wm = std({ color: 0x1c6e96, roughness: 0.07, metalness: 0.6, transparent: true, opacity: 0.84, normalMap: waterN, normalScale: new T.Vector2(0.4, 0.4) }); wm.userData.ek = 1.5;
    waterMesh = new T.Mesh(new T.CircleGeometry(LAKE.r * 2, 48).rotateX(-Math.PI / 2), wm); waterMesh.position.set(LAKE.x, WL, LAKE.z); waterMesh.receiveShadow = true; scene.add(waterMesh);
  }
  /* ---- трава на ветру вокруг игрока ---- */
  const GL = 54; let gx = 1e9, gz = 1e9;
  function buildGrass() {
    if (!Q.grass) return; const N = Q.grass, pos = [], col = [], nor = [], idx = []; let vi = 0;
    for (let b = 0; b < 4; b++) {
      const a = b * 1.9 + 0.4, ca = Math.cos(a), sa = Math.sin(a), ox = Math.cos(b * 2.4) * 0.13, oz = Math.sin(b * 2.4) * 0.13, h = 0.42 + (b % 3) * 0.16, wd = 0.06;
      for (let s = 0; s < 4; s++) { const t = s / 3, ww = wd * (1 - t * 0.9), y = h * t, bd = 0.22 * t * t; for (const sd of [-1, 1]) { pos.push(ox + ca * ww * sd - sa * bd, y, oz + sa * ww * sd + ca * bd); const c = 0.5 + 0.6 * t; col.push(c, c, c * 0.92); nor.push(0, 1, 0); } if (s < 3) idx.push(vi, vi + 1, vi + 2, vi + 1, vi + 3, vi + 2, vi, vi + 2, vi + 1, vi + 1, vi + 2, vi + 3); vi += 2; }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
    const m = std({ vertexColors: true, roughness: 1, metalness: 0 }); m.userData.ek = 0.3;
    m.onBeforeCompile = s => { s.uniforms.uT = uTime; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat gw=sin(uT*1.7+instanceMatrix[3].x*.31+instanceMatrix[3].z*.23)+.45*sin(uT*3.4+instanceMatrix[3].z*.9);transformed.x+=gw*.2*position.y*position.y;transformed.z+=gw*.1*position.y*position.y;\n#endif'); };
    const im = new T.InstancedMesh(g, m, N); im.frustumCulled = false; im.receiveShadow = true; im.castShadow = false; im.renderOrder = 3; scene.add(im);
    const r = mkRng(99), ox = new Float32Array(N), oz = new Float32Array(N), hh = new Float32Array(N), rr = new Float32Array(N);
    for (let i = 0; i < N; i++) { ox[i] = r() * GL; oz[i] = r() * GL; hh[i] = r(); rr[i] = r() * 6.283; im.setColorAt(i, _c.setRGB(1, 1, 1)); }
    grass = { im, N, ox, oz, hh, rr, cm: new T.Color(0x4f9030), cf: new T.Color(0x2f6626), cd: new T.Color(0x8f9040), c5: new T.Color(0x7fb04a), c6: new T.Color(0x5a4a8a), c7: new T.Color(0x2ac8a8), c8: new T.Color(0xe8e4b0) };
  }
  function updGrass(px, pz) {
    if (!grass || Math.hypot(px - gx, pz - gz) < 1.4) return; gx = px; gz = pz; const G_ = grass, im = G_.im, H = GL / 2;
    for (let i = 0; i < G_.N; i++) {
      let dx = (G_.ox[i] - px) % GL; if (dx < -H) dx += GL; else if (dx >= H) dx -= GL; let dz = (G_.oz[i] - pz) % GL; if (dz < -H) dz += GL; else if (dz >= H) dz -= GL;
      const x = px + dx, z = pz + dz, w = biomeW(x, z), ow = x < -500 ? worldAt(x, z) : null, d0 = ow ? Math.hypot(x - ow.cx, z - ow.cz) : Math.hypot(x, z), dens = w[0] + w[1] * 0.8 + w[3] * 0.05 + (w[5] || 0) * 0.9 + (w[6] || 0) * 0.3 + (w[7] || 0) * 0.7 + (w[8] || 0) * 0.25; let s = 0;
      if (ow ? (G_.hh[i] < dens && d0 > 15 && d0 < ow.R - 30 && !(Math.abs(x - ow.cx) < 3 && z > ow.cz && z < ow.cz + 34)) : G_.hh[i] < dens && d0 > VR - 7 && d0 < WR - 30 && !(d0 > 100 && villageAt(x, z, -2)) && !(d0 < 76 && (Math.abs(x) < 2.5 || Math.abs(z) < 2.5)) && !isWater(x, z, 0.4)) s = (0.75 + G_.hh[i] * 0.9) * sstep(H, H - 9, Math.max(Math.abs(dx), Math.abs(dz)));
      if (s > 0 && (landmarkAt(x, z, -1.5) || (ow && Math.hypot(x - ow.cx, z - ow.cz - 30) < 6.5))) s = 0;
      if (s <= 0) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); continue; }
      _v.set(x, terrainH(x, z) - 0.02, z); _e.set(0, G_.rr[i], 0); _q.setFromEuler(_e); _s.set(s, s * (0.8 + w[0] * 0.5), s); _m4.compose(_v, _q, _s); im.setMatrixAt(i, _m4);
      const dry = vnoise(x * 0.028 + 70, z * 0.028 + 9), f = 0.82 + (i % 7) * 0.05; _c.copy(G_.cm).lerp(G_.cf, clamp(w[1] * 1.3, 0, 1)).lerp(G_.cd, clamp((dry - 0.55) * 2, 0, 0.8)); if (w[5]) _c.lerp(G_.c5, 0.55 + (i % 5) * 0.08); else if (w[6]) _c.lerp(G_.c6, 0.9); else if (w[7]) _c.lerp(G_.c7, 0.9); else if (w[8]) _c.lerp(G_.c8, 0.9); _c.multiplyScalar(f); im.setColorAt(i, _c);
    }
    im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
  }

  /* ---- деревья, камни и прочее (инстансы) ---- */
  const _m4 = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _v = new T.Vector3(), _s = new T.Vector3(), _c = new T.Color();
  // Экземпляры (деревья, камни, грибы…) лежат в ячейках ICELL×ICELL метров. В буфер видеокарты попадают
  // только ячейки, которые видит камера: иначе каждый кадр рисовались бы все девять миров сразу.
  const ILOW = { sph: 'sphl', hsph: 'hsphl', cyl: 'cyl8' };
  const ICELL = 28, INST = [], ICELLS = new Map(), STAT = [];
  function inst(list, g, m, part, colFn, cast) {
    if (!list.length) return;
    // мелкие повторяющиеся детали берут упрощённые формы: вблизи разницы не видно, а треугольников в разы меньше
    if (typeof g === 'string') { const mx = Math.max(part.sx, part.sy, part.sz) * (part.k || 1); g = (g === 'sph' || g === 'sphl') && mx <= 0.14 ? 'ico' : (g === 'sph' || g === 'sphl') && mx <= 0.35 ? 'ico1' : ILOW[g] || g; }
    const n = list.length, im = new T.InstancedMesh(typeof g === 'string' ? geo(g) : g, m, n), by = new Map();
    for (let i = 0; i < n; i++) { const o = list[i], k = (Math.floor(o.x / ICELL) + 4096) * 8192 + Math.floor(o.z / ICELL) + 4096; let a = by.get(k); if (!a) by.set(k, a = []); a.push(i); }
    const cells = new Map();
    for (const [k, ids] of by) {
      const a = new Float32Array(ids.length * 16), c = colFn ? new Float32Array(ids.length * 3) : null; let sy = 0;
      for (let j = 0; j < ids.length; j++) {
        const i = ids[j], o = list[i], sc = o.s * (part.k || 1), cr = Math.cos(o.r), sr = Math.sin(o.r), ox = (part.x || 0) * o.s, oz = (part.z || 0) * o.s;
        _v.set(o.x + ox * cr + oz * sr, o.y + (part.y || 0) * o.s, o.z - ox * sr + oz * cr);
        _e.set(part.rx || 0, o.r + (part.ry || 0), part.rz || 0, 'YXZ'); _q.setFromEuler(_e); _s.set(part.sx * sc, part.sy * sc, part.sz * sc);
        _m4.compose(_v, _q, _s); _m4.toArray(a, j * 16); sy += o.y;
        if (colFn) { colFn(_c, o, i); c[j * 3] = _c.r; c[j * 3 + 1] = _c.g; c[j * 3 + 2] = _c.b; }
      }
      cells.set(k, { a, c, n: ids.length });
      let G0 = ICELLS.get(k); if (!G0) ICELLS.set(k, G0 = { x: (Math.floor(k / 8192) - 4096 + 0.5) * ICELL, z: (k % 8192 - 4096 + 0.5) * ICELL, y: 0, n: 0 }); G0.y = (G0.y * G0.n + sy) / (G0.n + ids.length); G0.n += ids.length;
    }
    im.instanceMatrix.setUsage(T.DynamicDrawUsage); if (colFn) { im.instanceColor = new T.BufferAttribute(new Float32Array(n * 3), 3); im.instanceColor.setUsage(T.DynamicDrawUsage); }
    im.userData.cells = cells; im.count = 0; im.visible = false; im.frustumCulled = false;
    im.castShadow = cast !== false; im.receiveShadow = true; scene.add(im); INST.push(im); return im;
  }
  // Постройки, логова, врата и жители дальних мест убираются из сцены, пока игрок далеко от них.
  function regStatic(o, x, z, r) { o.userData.st = 1; STAT.push({ o, x, z, r, on: true }); }
  function regStaticAuto(o) { _bx.setFromObject(o); if (_bx.isEmpty()) { regStatic(o, o.position.x, o.position.z, 8); return; } _bx.getBoundingSphere(_sp); regStatic(o, _sp.center.x, _sp.center.z, Math.min(400, _sp.radius)); }
  const _bx = new T.Box3(), _sp = new T.Sphere(), _fr = new T.Frustum(), _pm = new T.Matrix4(), _fw = new T.Vector3(), cullS = { x: 1e9, y: 0, z: 1e9, fx: 0, fy: 0, fz: 0, zoom: 0, vis: [] };
  function cull(force) {
    camera.updateMatrixWorld(); camera.getWorldDirection(_fw); const cp = camera.position;
    if (!force && Math.abs(cp.x - cullS.x) < 5 && Math.abs(cp.z - cullS.z) < 5 && Math.abs(cp.y - cullS.y) < 4 && _fw.x * cullS.fx + _fw.y * cullS.fy + _fw.z * cullS.fz > 0.996) return;
    cullS.x = cp.x; cullS.y = cp.y; cullS.z = cp.z; cullS.fx = _fw.x; cullS.fy = _fw.y; cullS.fz = _fw.z;
    const far = scene.fog.far + 6;
    for (const st of STAT) { const dx = st.x - cp.x, dz = st.z - cp.z, lim = far + st.r + 24, want = dx * dx + dz * dz < lim * lim; if (want !== st.on) { st.on = want; if (want) scene.add(st.o); else scene.remove(st.o); } }
    _fr.setFromProjectionMatrix(_pm.multiplyMatrices(camera.projectionMatrix, _m4.copy(camera.matrixWorld).invert()));
    const vis = cullS.vis; vis.length = 0; const rad = ICELL * 0.71 + 24, lim2 = (far + rad) * (far + rad);
    for (const [k, c] of ICELLS) { const dx = c.x - cp.x, dz = c.z - cp.z; if (dx * dx + dz * dz > lim2) continue; _sp.center.set(c.x, c.y + 3, c.z); _sp.radius = rad; if (_fr.intersectsSphere(_sp)) vis.push(k); }
    for (const im of INST) {
      const cells = im.userData.cells, ma = im.instanceMatrix.array, ca = im.instanceColor ? im.instanceColor.array : null; let off = 0;
      for (let i = 0; i < vis.length; i++) { const c = cells.get(vis[i]); if (!c) continue; ma.set(c.a, off * 16); if (ca) ca.set(c.c, off * 3); off += c.n; }
      if (!off) { if (im.count) { im.count = 0; im.visible = false; } continue; }
      im.count = off; im.visible = true; im.instanceMatrix.updateRange.offset = 0; im.instanceMatrix.updateRange.count = off * 16; im.instanceMatrix.needsUpdate = true;
      if (ca) { im.instanceColor.updateRange.offset = 0; im.instanceColor.updateRange.count = off * 3; im.instanceColor.needsUpdate = true; }
    }
  }
  function vary(base, amt) { const b = new T.Color(base); return (c, o) => { const f = 1 - amt + hash2(o.x * 7, o.z * 7) * amt * 2; c.copy(b).multiplyScalar(f); }; }
  // «мягкий» ком листвы: шар с неровностями и плавным светом
  function blobGeo(det, amp, flat) {
    const g = new T.IcosahedronGeometry(1, det), p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + amp * (Math.sin(x * 3.1 + 1) * Math.sin(y * 2.7 + 2) * Math.sin(z * 3.3 + 0.5) + 0.5 * Math.sin(x * 6.3 + z * 5.1 + y * 4.4)); p.setXYZ(i, x * k, y * k * (y < 0 ? 0.8 : 1), z * k); const l = Math.hypot(x, y, z); n.setXYZ(i, x / l, y / l, z / l); }
    if (flat) g.computeVertexNormals(); return g;
  }
  function buildProps() {
    const { P: L } = genProps(), W = 0xffffff, hi = Q.blob > 1;
    const barkT = grayTex(128, 4, 0.55, 1.05, strokes(260, 34, 2.2, true)), leafT = grayTex(256, 8, 0.5, 1.12, (c, w) => { const r = mkRng(41); for (let i = 0; i < 1500; i++) { const x = r() * w, y = r() * w, v = r() < 0.55 ? 255 : 20; c.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (0.1 + r() * 0.2) + ')'; c.beginPath(); c.ellipse(x, y, 3 + r() * 5, 1.5 + r() * 2.5, r() * 3.14, 0, 7); c.fill(); } }), needT = grayTex(128, 6, 0.5, 1.1, strokes(500, 16, 1.3, true)), stoneT = grayTex(128, 5, 0.6, 1.1, strokes(120, 20, 1.2));
    leafT.repeat.set(2, 2); needT.repeat.set(3, 2); barkT.repeat.set(2, 2);
    const bark = std({ color: 0x6a4a30, roughness: 0.95, map: barkT }), leaf = std({ color: W, roughness: 0.82, map: leafT }), need = std({ color: W, roughness: 0.85, map: needT }); bark.userData.ek = leaf.userData.ek = need.userData.ek = 0.6;
    const blob = blobGeo(hi ? 2 : 1, 0.16), blobS = blobGeo(1, 0.14), trunk = new T.CylinderGeometry(0.55, 1, 1, 8), coneS = new T.ConeGeometry(1, 1, hi ? 14 : 9, 2), rockG = blobGeo(1, 0.2, true);
    { const p = coneS.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.2) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.12 * Math.sin(a * 7); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); p.setY(i, p.getY(i) - 0.06 * Math.sin(a * 7)); } coneS.computeVertexNormals(); }
    inst(L.oak, trunk, bark, { sx: 0.36, sy: 2.4, sz: 0.36, y: 1.2 });
    inst(L.oak, blob, leaf, { sx: 1.75, sy: 1.45, sz: 1.75, y: 3.1 }, vary(0x4f9a3a, 0.14));
    inst(L.oak, blob, leaf, { sx: 1.2, sy: 1.0, sz: 1.2, y: 2.7, x: 1.0, z: 0.35, ry: 1 }, vary(0x437f33, 0.14));
    inst(L.oak, blob, leaf, { sx: 1.25, sy: 1.05, sz: 1.25, y: 2.8, x: -0.85, z: -0.5, ry: 2 }, vary(0x578f3c, 0.14));
    inst(L.oak, blob, leaf, { sx: 1.15, sy: 1.0, sz: 1.15, y: 4.0, x: 0.15, z: 0.1, ry: 3 }, vary(0x6aae48, 0.14));
    for (const [ls, cols] of [[L.pine, [0x2a5f36, 0x2f6a3a, 0x357a42, 0x3f8a4a, 0x4a9a54]], [L.snowpine, [0x4f7f74, 0x8fb4b0, 0xd0e2e8, 0xeef6fa, 0xffffff]]]) {
      inst(ls, trunk, bark, { sx: 0.3, sy: 2.0, sz: 0.3, y: 1.0 });
      [[1.75, 1.7, 1.75], [1.45, 1.6, 2.6], [1.15, 1.5, 3.4], [0.85, 1.4, 4.2], [0.52, 1.3, 5.0]].forEach((t, k) => inst(ls, coneS, need, { sx: t[0], sy: t[1], sz: t[0], y: t[2], ry: k * 0.7 }, vary(cols[k], 0.1)));
    }
    const sbark = std({ color: 0x4a3430, roughness: 0.95, map: barkT });
    inst(L.sakura, trunk, sbark, { sx: 0.3, sy: 2.2, sz: 0.3, y: 1.1, rz: 0.08 }); inst(L.sakura, trunk, sbark, { sx: 0.14, sy: 1.5, sz: 0.14, y: 2.4, x: 0.6, rz: -0.8 }); inst(L.sakura, trunk, sbark, { sx: 0.13, sy: 1.4, sz: 0.13, y: 2.5, x: -0.55, z: 0.2, rz: 0.85 });
    inst(L.sakura, blob, leaf, { sx: 1.7, sy: 1.15, sz: 1.7, y: 3.2 }, vary(0xffb7d5, 0.08)); inst(L.sakura, blob, leaf, { sx: 1.25, sy: 0.9, sz: 1.25, y: 2.9, x: 1.25, z: 0.3, ry: 1 }, vary(0xf8a0c8, 0.08));
    inst(L.sakura, blob, leaf, { sx: 1.3, sy: 0.9, sz: 1.3, y: 3.0, x: -1.15, z: -0.45, ry: 2 }, vary(0xffd0e4, 0.07)); inst(L.sakura, blob, leaf, { sx: 1.05, sy: 0.85, sz: 1.05, y: 3.95, x: 0.1, z: 0.15, ry: 3 }, vary(0xffe0ee, 0.06));
    const bam = std({ color: 0x6aa84a, roughness: 0.6, map: needT });
    for (const [bx, bz, bh] of [[0, 0, 6.2], [0.45, 0.3, 5.2], [-0.35, 0.4, 5.7], [0.15, -0.45, 4.6]]) { inst(L.bamboo, 'cyl', bam, { sx: 0.09, sy: bh, sz: 0.09, y: bh / 2, x: bx, z: bz }, vary(0x6aa84a, 0.12)); inst(L.bamboo, blobS, leaf, { sx: 0.7, sy: 0.5, sz: 0.7, y: bh - 0.2, x: bx, z: bz }, vary(0x5a9a3a, 0.12)); }
    const lst = std({ color: 0x9a9a94, roughness: 0.95, map: stoneT });
    inst(L.lantern, 'cyl6', lst, { sx: 0.2, sy: 1.1, sz: 0.2, y: 0.55 }); inst(L.lantern, 'box', lst, { sx: 0.6, sy: 0.12, sz: 0.6, y: 1.15 }); inst(L.lantern, 'box', lampMat || mat(0xffe9a8, { e: 0xffb84a, ei: 1.5 }), { sx: 0.34, sy: 0.34, sz: 0.34, y: 1.4 }, null, false); inst(L.lantern, 'cone4', lst, { sx: 0.5, sy: 0.3, sz: 0.5, y: 1.72, ry: 0.785 });
    const gst = std({ color: 0x5a5866, roughness: 0.95, map: stoneT });
    inst(L.grave, 'box', gst, { sx: 0.7, sy: 1.0, sz: 0.16, y: 0.5, rx: -0.08 }); inst(L.grave, 'cyl', gst, { sx: 0.35, sy: 0.16, sz: 0.35, y: 1.0, rx: Math.PI / 2 - 0.08 }); inst(L.grave, 'box', std({ color: 0x2a2630, roughness: 1 }), { sx: 0.9, sy: 0.12, sz: 1.5, y: 0.04, z: 0.8 }, null, false);
    const gcap = mat(0x4ad0c0, { e: 0x2ad0b0, ei: 1.5, r: 0.4 }), gcap2 = mat(0xb06aff, { e: 0x8a3ae0, ei: 1.4, r: 0.4 }), gstem = std({ color: 0xd8e8e0, roughness: 0.8 });
    const gA = L.gshroom.filter((o, i) => i % 2 === 0), gB = L.gshroom.filter((o, i) => i % 2 === 1);
    for (const [ls, cm] of [[gA, gcap], [gB, gcap2]]) { inst(ls, 'cyl', gstem, { sx: 0.22, sy: 2.8, sz: 0.22, y: 1.4 }); inst(ls, 'hsph', cm, { sx: 1.5, sy: 0.9, sz: 1.5, y: 2.7 }); inst(ls, 'cyl', gstem, { sx: 0.12, sy: 1.3, sz: 0.12, y: 0.65, x: 0.9, z: 0.3 }); inst(ls, 'hsph', cm, { sx: 0.7, sy: 0.45, sz: 0.7, y: 1.3, x: 0.9, z: 0.3 }); }
    const marb = std({ color: 0xf2efe6, roughness: 0.5, map: stoneT });
    inst(L.column, 'cyl', marb, { sx: 0.4, sy: 3.6, sz: 0.4, y: 1.8 }); inst(L.column, 'box', marb, { sx: 1.1, sy: 0.3, sz: 1.1, y: 0.15 }); inst(L.column, 'box', marb, { sx: 1.0, sy: 0.3, sz: 1.0, y: 3.75 }); inst(L.column, 'cyl', mat(0xffd24a, { m: 0.8, r: 0.3 }), { sx: 0.43, sy: 0.14, sz: 0.43, y: 3.5 });
    const cl = std({ color: 0xffffff, roughness: 1, emissive: new T.Color(0x8a9ab8), emissiveIntensity: 0.25 });
    inst(L.cloud, blobS, cl, { sx: 1.5, sy: 0.7, sz: 1.3, y: 0.35 }, null, false); inst(L.cloud, blobS, cl, { sx: 1.0, sy: 0.55, sz: 0.9, y: 0.4, x: 1.2, z: 0.3, ry: 1 }, null, false); inst(L.cloud, blobS, cl, { sx: 0.8, sy: 0.45, sz: 0.8, y: 0.3, x: -1.1, z: -0.3, ry: 2 }, null, false);
    const thn = mat(0x1a0a14, { r: 0.7, f: 1 }), tgl = mat(0xff2a6a, { e: 0xff2a6a, ei: 2.2 });
    inst(L.thorn, 'cone6', thn, { sx: 0.34, sy: 3.4, sz: 0.34, y: 1.7, rz: 0.12 }); inst(L.thorn, 'cone6', thn, { sx: 0.24, sy: 2.2, sz: 0.24, y: 1.0, x: 0.6, rz: -0.5 }); inst(L.thorn, 'cone6', thn, { sx: 0.2, sy: 1.8, sz: 0.2, y: 0.8, x: -0.5, z: 0.3, rz: 0.6 }); inst(L.thorn, 'ico', tgl, { sx: 0.14, sy: 0.14, sz: 0.14, y: 3.3, x: -0.4 }, null, false);
    const oA = L.orb.filter(o => biomeAt(o.x, o.z) === 7), oB = L.orb.filter(o => biomeAt(o.x, o.z) === 9), oC = L.orb.filter(o => biomeAt(o.x, o.z) === 10), oD = L.orb.filter(o => biomeAt(o.x, o.z) === 12);
    { const bub = std({ color: 0xcfffff, roughness: 0.05, transparent: true, opacity: 0.45, depthWrite: false, emissive: new T.Color(0x4ad0e0), emissiveIntensity: 0.5 }); inst(oD, 'sph', bub, { sx: 0.3, sy: 0.3, sz: 0.3, y: 1.6 }, null, false); inst(oD, 'sph', bub, { sx: 0.18, sy: 0.18, sz: 0.18, y: 2.5, x: 0.4, z: 0.2 }, null, false); inst(oD, 'sph', bub, { sx: 0.12, sy: 0.12, sz: 0.12, y: 3.2, x: -0.3 }, null, false); }
    { const br = mat(0xc8923a, { m: 0.8, r: 0.35 }), cu = mat(0x9a5a2a, { m: 0.7, r: 0.45 }); inst(L.gear, 'cyl', br, { sx: 1.5, sy: 0.3, sz: 1.5, y: 1.6, rx: 1.5708, ry: 0.5 }); inst(L.gear, 'cyl', cu, { sx: 0.5, sy: 0.42, sz: 0.5, y: 1.6, rx: 1.5708, ry: 0.5 }); for (let i = 0; i < 8; i++) { const a = i * 0.7854; inst(L.gear, 'box', br, { sx: 0.42, sy: 0.5, sz: 0.3, y: 1.6 + Math.sin(a) * 1.6, x: Math.cos(a) * 1.6 * 0.878, z: -Math.cos(a) * 1.6 * 0.479, ry: 0.5 }); } inst(L.gear, 'cyl', cu, { sx: 0.9, sy: 0.22, sz: 0.9, y: 0.7, x: 1.4, z: 0.9, rx: 1.5708, ry: -0.4 }); inst(L.gear, 'cyl6', cu, { sx: 0.14, sy: 3.2, sz: 0.14, y: 1.6, x: -1.2, z: -0.6 }); inst(L.gear, 'sph', mat(0xffd27a, { e: 0xffa040, ei: 1.8 }), { sx: 0.22, sy: 0.22, sz: 0.22, y: 3.3, x: -1.2, z: -0.6 }, null, false); }
    { const cA = L.coral.filter((o, i) => i % 3 === 0), cB = L.coral.filter((o, i) => i % 3 === 1), cC = L.coral.filter((o, i) => i % 3 === 2); for (const [ls, cm] of [[cA, mat(0xff6a8a, { e: 0xff3a6a, ei: 0.5, r: 0.6 })], [cB, mat(0xffa04a, { e: 0xff7a1a, ei: 0.5, r: 0.6 })], [cC, mat(0x7dffe0, { e: 0x2ad0b0, ei: 0.8, r: 0.5 })]]) { inst(ls, 'cyl6', cm, { sx: 0.2, sy: 2.2, sz: 0.2, y: 1.1 }); inst(ls, 'cyl6', cm, { sx: 0.15, sy: 1.5, sz: 0.15, y: 1.9, x: 0.5, rz: -0.8 }); inst(ls, 'cyl6', cm, { sx: 0.15, sy: 1.3, sz: 0.15, y: 1.5, x: -0.45, rz: 0.9 }); inst(ls, 'cyl6', cm, { sx: 0.12, sy: 1.0, sz: 0.12, y: 2.5, z: 0.35, rx: 0.8 }); inst(ls, 'sph', cm, { sx: 0.24, sy: 0.24, sz: 0.24, y: 2.3 }); inst(ls, 'sph', cm, { sx: 0.2, sy: 0.2, sz: 0.2, y: 2.5, x: 1.05 }); inst(ls, 'sph', cm, { sx: 0.2, sy: 0.2, sz: 0.2, y: 2.0, x: -0.95 }); } }
    inst(oC, 'ico', mat(0xffffff, { e: 0x9fd8ff, ei: 2.6 }), { sx: 0.2, sy: 0.2, sz: 0.2, y: 2.4 }, null, false); inst(oC, 'ico', mat(0xffe08a, { e: 0xffe08a, ei: 2.2 }), { sx: 0.1, sy: 0.1, sz: 0.1, y: 3.3, x: 0.7, z: 0.4 }, null, false);
    inst(oA, 'sph', mat(0xd8ff8a, { e: 0x9aff6a, ei: 2.4 }), { sx: 0.16, sy: 0.16, sz: 0.16, y: 1.6 }, null, false); inst(oB, 'sph', tgl, { sx: 0.3, sy: 0.3, sz: 0.3, y: 2.2 }, null, false); inst(oB, 'sph', mat(0x14101c), { sx: 0.14, sy: 0.14, sz: 0.1, y: 2.2, z: 0.24 }, null, false);
    const cac = std({ color: 0x4f9a4a, roughness: 0.7, map: needT });
    inst(L.cactus, 'cyl', cac, { sx: 0.32, sy: 2.2, sz: 0.32, y: 1.1 }); inst(L.cactus, 'sph', cac, { sx: 0.32, sy: 0.32, sz: 0.32, y: 2.2 });
    inst(L.cactus, 'cyl', cac, { sx: 0.2, sy: 0.9, sz: 0.2, y: 1.5, x: 0.62 }); inst(L.cactus, 'sph', cac, { sx: 0.2, sy: 0.2, sz: 0.2, y: 1.95, x: 0.62 }); inst(L.cactus, 'cyl', cac, { sx: 0.2, sy: 0.6, sz: 0.2, y: 1.15, x: 0.42, rz: Math.PI / 2 });
    inst(L.cactus, 'cyl', cac, { sx: 0.18, sy: 0.7, sz: 0.18, y: 1.2, x: -0.55 }); inst(L.cactus, 'sph', cac, { sx: 0.18, sy: 0.18, sz: 0.18, y: 1.55, x: -0.55 }); inst(L.cactus, 'cyl', cac, { sx: 0.18, sy: 0.5, sz: 0.18, y: 0.92, x: -0.38, rz: Math.PI / 2 });
    inst(L.palm, trunk, std({ color: 0x9a7a4a, roughness: 0.9, map: barkT }), { sx: 0.2, sy: 3.6, sz: 0.2, y: 1.8, rz: 0.1 });
    const pl = std({ color: 0x4fa84a, roughness: 0.7, map: needT, side: T.DoubleSide });
    for (let k = 0; k < 7; k++) inst(L.palm, 'sph', pl, { sx: 1.7, sy: 0.07, sz: 0.34, y: 3.45 - (k % 2) * 0.25, x: -0.18, ry: k * 0.9, rz: (k % 2 ? 0.45 : 0.2) }, null);
    inst(L.palm, 'sph', std({ color: 0x6a4a2a, roughness: 0.8 }), { sx: 0.22, sy: 0.22, sz: 0.22, y: 3.45, x: -0.3 }, null);
    const dw = std({ color: 0x3a3034, roughness: 1, map: barkT });
    inst(L.dead, trunk, dw, { sx: 0.22, sy: 2.4, sz: 0.22, y: 1.2 }); inst(L.dead, trunk, dw, { sx: 0.09, sy: 1.3, sz: 0.09, y: 2.0, x: 0.42, rz: -0.9 }); inst(L.dead, trunk, dw, { sx: 0.08, sy: 1.0, sz: 0.08, y: 1.6, x: -0.34, rz: 1.0 }); inst(L.dead, trunk, dw, { sx: 0.06, sy: 0.8, sz: 0.06, y: 2.5, x: 0.1, z: 0.3, rx: 0.8 });
    const rk = std({ color: W, roughness: 0.95, map: stoneT, flatShading: true }); rk.userData.ek = 0.6;
    const rkc = (c, o) => { const b = biomeAt(o.x, o.z); c.setHex([0x8a8f88, 0x6a7468, 0xc4a070, 0xb8cad8, 0x3a3238, 0x9a9a9c, 0x3a3644, 0x3a5a58, 0xe8e4dc, 0x2a1420, 0x6a6478, 0x8a6a4a, 0x4a7a80][b]).multiplyScalar(0.8 + hash2(o.x * 3, o.z * 3) * 0.4); };
    inst(L.rock, rockG, rk, { sx: 1.05, sy: 0.8, sz: 0.95, y: 0.3 }, rkc); inst(L.rock, rockG, rk, { sx: 0.55, sy: 0.42, sz: 0.5, y: 0.14, x: 0.95, z: 0.3, ry: 2 }, rkc); inst(L.rock, rockG, rk, { sx: 0.34, sy: 0.26, sz: 0.36, y: 0.08, x: -0.7, z: 0.75, ry: 4 }, rkc);
    const cs = L.crystal.filter(o => biomeAt(o.x, o.z) === 3), ca = L.crystal.filter(o => { const b = biomeAt(o.x, o.z); return b !== 3 && b < 6; }), cv = L.crystal.filter(o => biomeAt(o.x, o.z) === 6), cg = L.crystal.filter(o => biomeAt(o.x, o.z) === 8), cr9 = L.crystal.filter(o => biomeAt(o.x, o.z) === 9), c10 = L.crystal.filter(o => biomeAt(o.x, o.z) === 10);
    for (const [ls, m] of [[cs, mat(0x9fe8ff, { e: 0x3fb0ff, ei: 1.6, r: 0.1, f: 1, m: 0.3 })], [ca, mat(0xff7a4a, { e: 0xff3a10, ei: 2, r: 0.15, f: 1 })], [cv, mat(0xb04aff, { e: 0x8a2ae0, ei: 2.2, r: 0.15, f: 1 })], [cg, mat(0xffe9a0, { e: 0xffc84a, ei: 1.8, r: 0.15, f: 1 })], [cr9, mat(0xff2a6a, { e: 0xd01a4a, ei: 2.2, r: 0.15, f: 1 })], [c10, mat(0x8ad8ff, { e: 0x6a8aff, ei: 2.4, r: 0.1, f: 1 })]]) {
      inst(ls, 'cone6', m, { sx: 0.34, sy: 1.8, sz: 0.34, y: 0.8 }); inst(ls, 'cone6', m, { sx: 0.22, sy: 1.1, sz: 0.22, y: 0.5, x: 0.4, rz: -0.4 }); inst(ls, 'cone6', m, { sx: 0.2, sy: 0.9, sz: 0.2, y: 0.4, x: -0.36, z: 0.2, rz: 0.45 });
    }
    inst(L.bush, blobS, leaf, { sx: 0.9, sy: 0.62, sz: 0.9, y: 0.42 }, vary(0x3f8a34, 0.18)); inst(L.bush, blobS, leaf, { sx: 0.55, sy: 0.45, sz: 0.55, y: 0.36, x: 0.7, ry: 2 }, vary(0x58a844, 0.18)); inst(L.bush, blobS, leaf, { sx: 0.5, sy: 0.4, sz: 0.5, y: 0.3, x: -0.55, z: 0.4, ry: 4 }, vary(0x4a9a3c, 0.18));
    const fc = [0xff6a8a, 0xffd24a, 0xffffff, 0xb07aff, 0xff9a3a], fm = std({ color: W, roughness: 0.6 });
    for (let k = 0; k < 4; k++) { const fx = Math.cos(k * 1.7) * 0.55, fz = Math.sin(k * 1.7) * 0.55; inst(L.flower, 'sphl', fm, { sx: 0.12, sy: 0.07, sz: 0.12, y: 0.42, x: fx, z: fz }, (c, o, i) => c.setHex(fc[(i + k * 2) % 5]), false); inst(L.flower, 'sphl', mat(0xffe06a), { sx: 0.05, sy: 0.06, sz: 0.05, y: 0.44, x: fx, z: fz }, null, false); inst(L.flower, 'cyl6', mat(0x3f8a34), { sx: 0.018, sy: 0.4, sz: 0.018, y: 0.2, x: fx, z: fz }, null, false); }
    inst(L.shroom, 'cyl6', mat(0xf2ead8), { sx: 0.09, sy: 0.34, sz: 0.09, y: 0.17 }, null, false); inst(L.shroom, 'hsph', std({ color: 0xd8402c, roughness: 0.35 }), { sx: 0.32, sy: 0.22, sz: 0.32, y: 0.3 }, (c, o, i) => c.setHex(i % 3 ? 0xffffff : 0xffc86a), false);
    if (!Q.grass) for (let k = 0; k < 3; k++) inst(L.grass, 'cone4', mat(W, { r: 0.9 }), { sx: 0.1, sy: 0.55, sz: 0.1, y: 0.25, x: Math.cos(k * 2.2) * 0.28, z: Math.sin(k * 2.2) * 0.28, rz: (k - 1) * 0.25 }, vary(k === 1 ? 0x6ab84a : 0x4f9a3a, 0.2), false);
    const lm = new T.MeshBasicMaterial({ color: 0xff7a1a }); lm.color.multiplyScalar(Q.post ? 2.2 : 1.25);
    const lv = inst(L.lava, 'disc', lm, { sx: 1.7, sy: 1, sz: 1.3, y: 0.08 }, null, false); if (lv) lv.receiveShadow = false;
    inst(L.lava, 'tor', mat(0x1c1618, { r: 1, f: 1 }), { sx: 1.75, sy: 1.35, sz: 2.6, y: 0.08, rx: Math.PI / 2 }, null, false);
  }

  /* ---- деревня ---- */
  function buildVillage() {
    lampMat = std({ color: 0xffe9a8, emissive: 0xffb84a, emissiveIntensity: 0.3 });
    winMat = std({ color: 0x33405c, emissive: 0xffb050, emissiveIntensity: 0, roughness: 0.15, metalness: 0.4 });
    const v = new T.Group(); scene.add(v);
    const stoneT = grayTex(128, 5, 0.6, 1.1, strokes(160, 16, 1.2)), plankT = grayTex(128, 3, 0.62, 1.08, (c, w) => { strokes(240, 40, 1.4, true)(c, w); c.fillStyle = 'rgba(0,0,0,.5)'; for (let i = 0; i < 6; i++) c.fillRect(i * w / 6, 0, 2, w); }), plastT = grayTex(128, 4, 0.8, 1.05, strokes(60, 26, 1));
    const roofT = tex(128, 128, (c, w) => { c.fillStyle = '#d0d0d0'; c.fillRect(0, 0, w, w); for (let j = 0; j < 8; j++) for (let i = -1; i < 9; i++) { const x = i * 16 + (j % 2) * 8, y = j * 16, g = c.createLinearGradient(0, y, 0, y + 16); g.addColorStop(0, '#f4f4f4'); g.addColorStop(1, '#6a6a6a'); c.fillStyle = g; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 16, y); c.lineTo(x + 16, y + 9); c.arc(x + 8, y + 9, 8, 0, Math.PI); c.closePath(); c.fill(); c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 1; c.stroke(); } }, true); roofT.repeat.set(6, 3);
    const stone = std({ color: 0x9a9a9a, roughness: 0.92, map: stoneT }), wood = std({ color: 0x8a5e3a, roughness: 0.9, map: plankT }), dark = std({ color: 0x4f3622, roughness: 0.9, map: plankT });
    const ct = tex(256, 256, (c, w, h) => { c.fillStyle = '#6f685c'; c.fillRect(0, 0, w, h); const r = mkRng(3); for (let i = 0; i < 300; i++) { const x = r() * w, y = r() * h, s = 9 + r() * 13; c.fillStyle = ['#a39a88', '#978d7a', '#b0a694', '#857c6c'][i % 4]; c.beginPath(); c.ellipse(x, y, s, s * 0.8, r() * 3, 0, 7); c.fill(); c.strokeStyle = 'rgba(30,26,20,.5)'; c.lineWidth = 2.5; c.stroke(); } });
    ct.repeat.set(3, 3);
    const pz = new T.Mesh(new T.CircleGeometry(8.5, 40).rotateX(-Math.PI / 2), std({ map: ct, roughness: 0.9, normalMap: Q.env ? normTex(128, 10, 9) : null })); pz.material.normalMap && pz.material.normalMap.repeat.set(3, 3); pz.position.y = 0.04; pz.receiveShadow = true; v.add(pz);
    // фонтан
    P(v, 'cyl', stone, 2.7, 0.55, 2.7, 0, 0.27, 0); const fw = std({ color: 0x2a86b8, roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.88, normalMap: waterN, normalScale: new T.Vector2(0.3, 0.3) }); fw.userData.ek = 1.5; P(v, 'cyl', fw, 2.3, 0.1, 2.3, 0, 0.52, 0);
    P(v, 'cyl', stone, 0.4, 1.7, 0.4, 0, 0.85, 0); P(v, 'cyl', stone, 1.1, 0.22, 1.1, 0, 1.7, 0); P(v, 'sph', mat(0x9fe0ff, { e: 0x4ab4e8, ei: 1.4, r: 0.1 }), 0.32, 0.32, 0.32, 0, 2.15, 0);
    // дома
    const wallC = [0xf2e6c8, 0xe8d0a8, 0xd8c8b0, 0xf0dcc0], roofC = [0xb8402c, 0x2f6aa8, 0x8a4a2a, 0x3f8a5a];
    const walls = wallC.map(c => std({ color: c, roughness: 0.95, map: plastT })), roofs = roofC.map(c => std({ color: c, roughness: 0.75, map: roofT }));
    const flw = [0xff6a8a, 0xffd24a, 0xb07aff, 0xffffff];
    for (const h of HOUSES) {
      const g = G(v, h.x, terrainH(h.x, h.z), h.z); g.rotation.y = h.rot;
      P(g, 'box', stone, h.w + 0.3, 0.5, h.d + 0.3, 0, 0.25, 0); P(g, 'box', walls[h.c], h.w, h.h, h.d, 0, h.h / 2 + 0.2, 0); P(g, 'cone4', roofs[h.c], h.w * 0.9, h.h * 0.9, h.d * 0.9, 0, h.h + 0.2 + h.h * 0.44, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) P(g, 'box', dark, 0.24, h.h, 0.24, sx * h.w / 2, h.h / 2 + 0.2, sz * h.d / 2);
      P(g, 'box', dark, h.w + 0.12, 0.2, h.d + 0.12, 0, h.h * 0.56, 0); P(g, 'box', dark, h.w + 0.12, 0.2, h.d + 0.12, 0, h.h + 0.12, 0);
      P(g, 'box', wood, 1.0, 1.75, 0.12, 0, 1.05, h.d / 2 + 0.04); P(g, 'box', dark, 1.2, 0.14, 0.16, 0, 1.98, h.d / 2 + 0.05); P(g, 'sph', mat(0xffd24a, { m: 0.85, r: 0.25 }), 0.07, 0.07, 0.07, 0.3, 1.05, h.d / 2 + 0.12); P(g, 'box', stone, 1.3, 0.16, 0.5, 0, 0.3, h.d / 2 + 0.3);
      for (const sx of [-1, 1]) { const wx = sx * h.w * 0.3, wy = h.h * 0.56 + 0.68; P(g, 'box', winMat, 0.8, 0.8, 0.1, wx, wy, h.d / 2 + 0.03); P(g, 'box', dark, 0.06, 0.8, 0.13, wx, wy, h.d / 2 + 0.04); P(g, 'box', dark, 0.8, 0.06, 0.13, wx, wy, h.d / 2 + 0.04); P(g, 'box', wood, 0.96, 0.22, 0.26, wx, wy - 0.5, h.d / 2 + 0.14); for (let k = 0; k < 3; k++) P(g, 'sphl', mat(flw[(k + h.c) % 4]), 0.1, 0.1, 0.1, wx - 0.28 + k * 0.28, wy - 0.34, h.d / 2 + 0.16); }
      P(g, 'box', winMat, 0.1, 0.8, 0.8, h.w / 2 + 0.03, h.h * 0.5 + 0.2, 0); P(g, 'box', dark, 0.13, 0.8, 0.06, h.w / 2 + 0.04, h.h * 0.5 + 0.2, 0);
      P(g, 'box', stone, 0.6, 1.4, 0.6, h.w * 0.25, h.h + 0.2 + h.h * 0.5, -h.d * 0.15);
      if (h.t !== 'home') { P(g, 'box', dark, 0.12, 0.12, 1.3, 1.25, h.h * 0.56 + 1.25, h.d / 2 + 0.6); const sg = sprite(tex(128, 128, (c) => { c.fillStyle = '#5a3a1e'; c.beginPath(); c.arc(64, 64, 60, 0, 7); c.fill(); c.fillStyle = '#f4e4b8'; c.beginPath(); c.arc(64, 64, 50, 0, 7); c.fill(); c.font = '64px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(h.t === 'tavern' ? '🍖' : '👕', 64, 68); }), 1.5, 1.5); sg.position.set(1.25, h.h * 0.56 + 0.45, h.d / 2 + 1.1); g.add(sg); for (const sx of [-1, 1]) { P(g, 'cyl6', dark, 0.07, 2.6, 0.07, sx * 1.6, 1.3, h.d / 2 + 1.5); P(g, 'sph', lampMat, 0.18, 0.22, 0.18, sx * 1.6, 2.7, h.d / 2 + 1.5).castShadow = false; } P(g, 'box', std({ color: h.t === 'tavern' ? 0xc0392b : 0x7a3ab0, roughness: 0.9 }), 3.2, 0.1, 1.5, 0, h.h * 0.56 + 0.3, h.d / 2 + 0.75, 0.25); }
    }
    // колодцы, скамейки, грядки, второй круг фонарей
    for (const [wx, wz] of [[10.5, 23.5], [-23.5, -10.5]]) { const w = G(v, wx, 0, wz); P(w, 'cyl', stone, 1.0, 0.9, 1.0, 0, 0.45, 0); P(w, 'cyl', mat(0x2a6a9a, { r: 0.1 }), 0.8, 0.06, 0.8, 0, 0.86, 0); for (const sx of [-1, 1]) P(w, 'cyl6', dark, 0.08, 2.2, 0.08, sx * 0.9, 1.1, 0); P(w, 'cone4', roofs[2], 1.5, 0.8, 1.5, 0, 2.6, 0, 0, 0.785, 0); P(w, 'cyl6', wood, 0.07, 1.7, 0.07, 0, 2.0, 0, 0, 0, Math.PI / 2); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.39, x = Math.cos(a) * 12.6, z = Math.sin(a) * 12.6, b = G(v, x, 0, z); b.rotation.y = -a + Math.PI / 2; P(b, 'box', wood, 1.7, 0.1, 0.5, 0, 0.5, 0); P(b, 'box', wood, 1.7, 0.5, 0.08, 0, 0.8, -0.24); for (const sx of [-1, 1]) P(b, 'box', dark, 0.1, 0.5, 0.5, sx * 0.75, 0.25, 0); }
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + 0.31; if (Math.abs(Math.cos(a)) < 0.2 || Math.abs(Math.sin(a)) < 0.2) continue; const x = Math.cos(a) * 23.2, z = Math.sin(a) * 23.2, y = terrainH(x, z); P(v, 'cyl6', mat(0x2a2a30, { m: 0.8, r: 0.4 }), 0.08, 3, 0.08, x, y + 1.5, z); P(v, 'cone4', mat(0x2a2a30, { m: 0.8, r: 0.4 }), 0.34, 0.22, 0.34, x, y + 3.1, z); P(v, 'sph', lampMat, 0.2, 0.26, 0.2, x, y + 2.82, z).castShadow = false; }
    const soil = mat(0x5a3f26, { r: 1 }), leaf = mat(0x4f9a3a, { r: 0.9, f: 1 }), pump = mat(0xe07a1a, { r: 0.8 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + 0.13; if (Math.abs(Math.cos(a)) < 0.25 || Math.abs(Math.sin(a)) < 0.25) continue; const x = Math.cos(a) * 33.2, z = Math.sin(a) * 33.2, gd = G(v, x, terrainH(x, z), z); gd.rotation.y = -a; for (let k = -1; k <= 1; k++) { P(gd, 'box', soil, 2.6, 0.16, 0.5, 0, 0.08, k * 0.8).castShadow = false; for (let j = -2; j <= 2; j++) P(gd, (i + k) % 3 ? 'ico' : 'sph', (i + k) % 3 ? leaf : pump, 0.2, (i + k) % 3 ? 0.26 : 0.18, 0.2, j * 0.55, 0.26, k * 0.8); } for (const sx of [-1, 1]) P(gd, 'box', wood, 0.08, 0.5, 2.6, sx * 1.5, 0.3, 0); }
    // фонари
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.52, x = Math.cos(a) * 9.6, z = Math.sin(a) * 9.6; P(v, 'cyl6', mat(0x2a2a30, { m: 0.8, r: 0.4 }), 0.08, 3, 0.08, x, 1.5, z); P(v, 'cone4', mat(0x2a2a30, { m: 0.8, r: 0.4 }), 0.34, 0.22, 0.34, x, 3.1, z); P(v, 'sph', lampMat, 0.2, 0.26, 0.2, x, 2.82, z).castShadow = false; if (Q.post && i % 2 === 0) { const l = new T.PointLight(0xffb060, 0, 22, 2); l.position.set(x * 0.8, 3.2, z * 0.8); scene.add(l); lampLights.push(l); } }
    // лавки торговцев
    const aw = (c1, c2) => tex(64, 64, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? c1 : c2; c.fillRect(i * 8, 0, 8, h); } });
    const stall = (x, z, rot, c1, c2) => { const g = G(v, x, 0, z); g.rotation.y = rot; P(g, 'box', wood, 2.6, 0.9, 1.0, 0, 0.45, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) P(g, 'cyl6', dark, 0.07, 2.4, 0.07, sx * 1.25, 1.2, sz * 0.55); P(g, 'box', std({ map: aw(c1, c2), roughness: 0.9 }), 3.0, 0.1, 1.6, 0, 2.5, 0.1, 0.22); return g; };
    const iron = mat(0x2a2a30, { m: 0.85, r: 0.35 });
    const s1 = stall(-11.5, -6.5, 0.9, '#c0392b', '#f4ead8'); P(s1, 'box', iron, 0.7, 0.3, 0.35, -0.6, 1.05, 0); P(s1, 'box', iron, 0.3, 0.28, 0.3, -0.6, 0.76 + 0.2, 0); P(s1, 'box', mat(0xd8e0e8, { m: 0.9, r: 0.2 }), 0.08, 0.9, 0.03, 0.5, 1.3, 0, 0, 0, 0.5); P(s1, 'sph', mat(0xff6a1a, { e: 0xff4a00, ei: 2.5 }), 0.3, 0.14, 0.3, 0.9, 0.98, 0.1);
    const s2 = stall(11.5, -6.5, -0.9, '#7a3ab0', '#f4ead8'); [[0xff4a6a, -0.8], [0x4ad0ff, -0.3], [0x7be06a, 0.2], [0xffd24a, 0.7]].forEach(([c, x]) => { P(s2, 'sph', mat(c, { e: c, ei: 0.9, r: 0.08, o: 0.9 }), 0.16, 0.2, 0.16, x, 1.1, 0.1); P(s2, 'cyl6', mat(0xd8c8a8), 0.05, 0.12, 0.05, x, 1.32, 0.1); });
    const s3 = stall(16, 10.5, -2.2, '#2f8a4a', '#f4ead8'); [[0xe8452c, -0.9], [0xffd24a, -0.45], [0x7be06a, 0], [0xe07a1a, 0.45], [0xb04aff, 0.9]].forEach(([c, x]) => { for (let k = 0; k < 3; k++) P(s3, 'sph', mat(c, { r: 0.5 }), 0.13, 0.13, 0.13, x + (k - 1) * 0.12, 1.02 + (k === 1 ? 0.14 : 0), 0.1 + (k - 1) * 0.1); });
    const s4 = stall(-16, 10.5, 2.2, '#2e5bd6', '#f4ead8'); [[0xc0392b, -0.8], [0x2f8a4a, -0.2], [0xd8b040, 0.4], [0x6a2a8a, 0.9]].forEach(([c, x]) => P(s4, 'cyl', mat(c, { r: 0.9 }), 0.16, 0.9, 0.16, x, 1.06, 0.05, Math.PI / 2, 0, 0.3));
    // тренировочный круг наставника и доска стража
    const tr = new T.Mesh(geo('ring'), new T.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.5, depthWrite: false })); tr.scale.setScalar(2.2); tr.position.set(0, 0.08, 13.4); v.add(tr);
    P(v, 'cyl6', wood, 0.1, 2.0, 0.1, 0, 1.0, 14.6); P(v, 'box', mat(0xc9b08a), 0.5, 0.9, 0.34, 0, 1.4, 14.6); P(v, 'sph', mat(0xc9b08a), 0.24, 0.24, 0.24, 0, 2.1, 14.6);
    const bd = G(v, 2.6, 0, -12.8); for (const sx of [-1, 1]) P(bd, 'cyl6', dark, 0.08, 2.2, 0.08, sx * 0.9, 1.1, 0); P(bd, 'box', wood, 2.0, 1.2, 0.1, 0, 1.5, 0); P(bd, 'box', mat(0xf4ead8), 0.5, 0.6, 0.02, -0.5, 1.5, 0.07); P(bd, 'box', mat(0xf4ead8), 0.5, 0.5, 0.02, 0.3, 1.6, 0.07, 0, 0, 0.1);
    // ворота на дорогах
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, x = Math.cos(a) * (VR + 1), z = Math.sin(a) * (VR + 1), g = G(v, x, terrainH(x, z), z); g.rotation.y = -a; for (const s of [-1, 1]) { P(g, 'cyl6', wood, 0.22, 4, 0.22, 0, 2, s * 2.6); P(g, 'box', stone, 0.7, 0.6, 0.7, 0, 0.3, s * 2.6); } P(g, 'box', wood, 0.3, 0.3, 5.8, 0, 4, 0); P(g, 'box', mat([0xc0392b, 0x2e6ad6, 0xeaf4ff, 0x5a2a2a][i], { ds: 1 }), 0.05, 1.3, 0.9, 0, 3.2, 0); }
    // заборчик
    for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; if (Math.abs(Math.cos(a)) > 0.985 || Math.abs(Math.sin(a)) > 0.985) continue; const x = Math.cos(a) * (VR + 1), z = Math.sin(a) * (VR + 1), y = terrainH(x, z); P(v, 'cyl6', wood, 0.07, 1.0, 0.07, x, y + 0.5, z); for (const hy of [0.45, 0.8]) { const b = P(v, 'box', wood, 0.06, 0.08, (VR + 1) * 6.283 / 40, x, y + hy, z); b.rotation.y = -a; } }
    v.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
  }
  function buildPedestal() {
    const g = G(scene, 0, 500, 0), pm = std({ color: 0x3a3a55, roughness: 0.35, metalness: 0.5, fog: false }); P(g, 'cyl', pm, 2.2, 0.4, 2.2, 0, -0.2, 0).receiveShadow = true;
    const r = new T.Mesh(geo('ring'), new T.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.9, fog: false })); r.material.color.multiplyScalar(1.6); r.scale.setScalar(2.1); r.position.y = 0.02; g.add(r);
  }

  /* ================= герои ================= */
  function weapon(par, kind, tier, wcol) {
    if (kind === 'bare') return null;
    const tc = wcol != null ? wcol : tierCol(tier), blade = mat(tc, { m: 0.85, r: 0.25, e: tc, ei: tier > 3 ? 0.35 : 0.05 }), wd = mat(0x6a4a2a), gold = mat(0xd8b040, { m: 0.85, r: 0.3 }), orb = mat(tc, { e: tc, ei: 1.1, r: 0.2 });
    const g = G(par, 0, par.userData.wy != null ? par.userData.wy : -0.62, 0.04); g.rotation.x = -1.25;
    switch (kind) {
      case 'sword': P(g, 'box', blade, 0.11, 1.0, 0.035, 0, 0.62, 0); P(g, 'cone4', blade, 0.078, 0.2, 0.025, 0, 1.22, 0); P(g, 'box', gold, 0.36, 0.07, 0.09, 0, 0.1, 0); P(g, 'cyl6', wd, 0.04, 0.24, 0.04, 0, -0.04, 0); break;
      case 'katana': P(g, 'box', blade, 0.07, 1.2, 0.03, 0, 0.7, 0); P(g, 'cyl', gold, 0.1, 0.03, 0.1, 0, 0.1, 0); P(g, 'cyl6', mat(0x1e2230), 0.04, 0.3, 0.04, 0, -0.06, 0); break;
      case 'dagger': P(g, 'box', blade, 0.09, 0.5, 0.03, 0, 0.36, 0); P(g, 'cone4', blade, 0.064, 0.16, 0.022, 0, 0.69, 0); P(g, 'box', gold, 0.24, 0.05, 0.07, 0, 0.1, 0); P(g, 'cyl6', wd, 0.035, 0.2, 0.035, 0, 0, 0); break;
      case 'axe': P(g, 'cyl6', wd, 0.05, 1.5, 0.05, 0, 0.5, 0); P(g, 'cyl', blade, 0.42, 0.06, 0.42, 0.18, 1.08, 0, Math.PI / 2); P(g, 'cyl', blade, 0.3, 0.06, 0.3, -0.16, 1.08, 0, Math.PI / 2); P(g, 'box', gold, 0.14, 0.2, 0.1, 0, 1.08, 0); break;
      case 'hammer': P(g, 'cyl6', wd, 0.055, 1.2, 0.055, 0, 0.4, 0); P(g, 'box', blade, 0.62, 0.36, 0.36, 0, 1.05, 0); P(g, 'box', gold, 0.66, 0.1, 0.4, 0, 1.05, 0); break;
      case 'spear': g.rotation.x = -0.5; P(g, 'cyl6', wd, 0.04, 2.5, 0.04, 0, 0.7, 0); P(g, 'cone4', blade, 0.1, 0.5, 0.035, 0, 2.18, 0); P(g, 'cyl', gold, 0.07, 0.08, 0.07, 0, 1.9, 0); break;
      case 'pistol': P(g, 'box', wd, 0.08, 0.26, 0.1, 0, 0.02, 0); P(g, 'cyl6', blade, 0.045, 0.5, 0.045, 0, 0.32, 0.03); P(g, 'cyl', gold, 0.06, 0.05, 0.06, 0, 0.56, 0.03); break;
      case 'staff': g.rotation.x = -0.35; P(g, 'cyl6', wd, 0.045, 2.0, 0.045, 0, 0.6, 0); P(g, 'sph', orb, 0.17, 0.17, 0.17, 0, 1.72, 0).castShadow = false; P(g, 'tor', gold, 0.2, 0.2, 0.2, 0, 1.72, 0, Math.PI / 2); break;
      case 'wand': P(g, 'cyl6', mat(0xf4ead8), 0.03, 0.6, 0.03, 0, 0.3, 0); P(g, 'ico', orb, 0.13, 0.13, 0.13, 0, 0.68, 0).castShadow = false; break;
      case 'scythe': g.rotation.x = -0.35; P(g, 'cyl6', mat(0x2a2030), 0.045, 2.2, 0.045, 0, 0.6, 0); P(g, 'arc', blade, 0.7, 0.7, 2.6, 0.0, 1.0, 0.68, 0, Math.PI / 2, 0); break;
      case 'bow': { const b = P(g, 'arc', wd, 0.75, 0.75, 1.2, 0, 0.3, 0.1, 0, Math.PI / 2, Math.PI / 2); b.material = mat(tc, { r: 0.6, e: tc, ei: tier > 3 ? 0.3 : 0 }); P(g, 'cyl6', mat(0xf4f4f4), 0.01, 1.5, 0.01, 0, 0.3, 0.1); break; }
      default: P(g, 'sph', mat(tc, { e: tc, ei: 0.9, r: 0.3, o: 0.55 }), 0.085, 0.085, 0.085, 0, 0.0, 0).castShadow = false;
    }
    return g;
  }
  // слить неподвижные детали одной группы в один меш на материал — меньше отрисовок
  const _nm = new T.Matrix3(), _pp = new T.Vector3();
  function optimize(root) {
    const groups = []; root.traverse(o => { if (o.isGroup || o.isBone) groups.push(o); });
    for (const gp of groups) {
      const by = new Map();
      for (const c of gp.children) if (c.isMesh && !c.isSkinnedMesh && !c.children.length && !c.userData.keep && !Array.isArray(c.material) && !c.material.transparent && c.scale.x * c.scale.y * c.scale.z > 0) { let a = by.get(c.material); if (!a) by.set(c.material, a = []); a.push(c); }
      for (const [m, list] of by) {
        if (list.length < 2) continue; let n = 0, o = 0, cast = false; const parts = [];
        for (const c of list) { c.updateMatrix(); const g0 = c.geometry.index ? (c.geometry._ni || (c.geometry._ni = c.geometry.toNonIndexed())) : c.geometry; parts.push([c, g0]); n += g0.attributes.position.count; }
        const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
        for (const [c, g0] of parts) { const p = g0.attributes.position, nn = g0.attributes.normal; _nm.getNormalMatrix(c.matrix); for (let i = 0; i < p.count; i++) { _pp.fromBufferAttribute(p, i).applyMatrix4(c.matrix); pos[o] = _pp.x; pos[o + 1] = _pp.y; pos[o + 2] = _pp.z; _pp.fromBufferAttribute(nn, i).applyMatrix3(_nm).normalize(); nor[o] = _pp.x; nor[o + 1] = _pp.y; nor[o + 2] = _pp.z; o += 3; } cast = cast || c.castShadow; gp.remove(c); }
        const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(pos, 3)); bg.setAttribute('normal', new T.BufferAttribute(nor, 3)); const mm = new T.Mesh(bg, m); mm.castShadow = cast; mm.userData.own = 1; gp.add(mm);
      }
    }
  }
  // Все неподвижные детали построек одного участка 64×64 м с одинаковым материалом сливаются в одну сетку:
  // деревня из сотен мелких деталей рисуется несколькими десятками вызовов вместо нескольких сотен.
  function mergeStatics() {
    const cl = new Map();
    for (const st of STAT) { if (!st.o.isGroup) continue; const k = Math.floor(st.x / 64) + ',' + Math.floor(st.z / 64); let a = cl.get(k); if (!a) cl.set(k, a = []); a.push(st.o); }
    const _w = new T.Matrix4();
    for (const roots of cl.values()) {
      const by = new Map();
      for (const root of roots) {
        root.updateMatrixWorld(true); const refs = new Set(); root.traverse(n => { for (const key in n.userData) { const v = n.userData[key]; if (v && v.isObject3D) refs.add(v); } });
        const walk = n => {
          if (n !== root && (refs.has(n) || n.userData.sp != null || n.userData.keep || SPIN.indexOf(n) >= 0 || n.isSkinnedMesh || n.isSprite || n.isLight || n.isBone || n.isInstancedMesh || n.isPoints || !n.visible)) return;
          if (n.isMesh && !n.children.length && !Array.isArray(n.material) && !n.material.transparent && !n.material.vertexColors && n.material.side !== T.DoubleSide && n.geometry.attributes.position && n.geometry.attributes.normal && Math.abs(n.matrixWorld.determinant()) > 1e-9) {
            const key = n.material.uuid + (n.castShadow ? 'c' : '') + (n.receiveShadow ? 'r' : ''); let e = by.get(key); if (!e) by.set(key, e = { m: n.material, cast: n.castShadow, recv: n.receiveShadow, parts: [] }); e.parts.push(n); return;
          }
          for (const c of n.children.slice()) walk(c);
        };
        walk(root);
      }
      let cg = null;
      for (const e of by.values()) {
        if (e.parts.length < 2) continue; let n = 0; const gs = [], uvs = !!e.m.map;
        for (const c of e.parts) { const g0 = c.geometry.index ? (c.geometry._ni || (c.geometry._ni = c.geometry.toNonIndexed())) : c.geometry; gs.push(g0); n += g0.attributes.position.count; }
        const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = uvs ? new Float32Array(n * 2) : null; let o = 0, u = 0;
        for (let k = 0; k < gs.length; k++) { const c = e.parts[k], g0 = gs[k], p = g0.attributes.position, nn = g0.attributes.normal, tu = g0.attributes.uv; _w.copy(c.matrixWorld); _nm.getNormalMatrix(_w);
          for (let i = 0; i < p.count; i++) { _pp.fromBufferAttribute(p, i).applyMatrix4(_w); pos[o] = _pp.x; pos[o + 1] = _pp.y; pos[o + 2] = _pp.z; _pp.fromBufferAttribute(nn, i).applyMatrix3(_nm).normalize(); nor[o] = _pp.x; nor[o + 1] = _pp.y; nor[o + 2] = _pp.z; o += 3; if (uv) { uv[u] = tu ? tu.getX(i) : 0; uv[u + 1] = tu ? tu.getY(i) : 0; u += 2; } }
          if (c.parent) c.parent.remove(c); if (c.userData.own) c.geometry.dispose(); }
        const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(pos, 3)); bg.setAttribute('normal', new T.BufferAttribute(nor, 3)); if (uv) bg.setAttribute('uv', new T.BufferAttribute(uv, 2));
        const mm = new T.Mesh(bg, e.m); mm.castShadow = e.cast; mm.receiveShadow = e.recv; mm.userData.own = 1; mm.matrixAutoUpdate = false; if (!cg) { cg = new T.Group(); cg.matrixAutoUpdate = false; } cg.add(mm);
      }
      if (cg) { scene.add(cg); regStaticAuto(cg); }
    }
  }
  /* ================= герои из моделей Блендера (js/models.js) ================= */
  const MD = (typeof window !== 'undefined' && window.ADV_MODELS) || null; let MDB = null, HMAT = null; const HGEO = {};
  function mdInit() {
    if (MDB) return; const s = atob(MD.bin), n = s.length, u = new Uint8Array(n); for (let i = 0; i < n; i++) u[i] = s.charCodeAt(i);
    MDB = { dv: new DataView(u.buffer), io: MD.vlen, co: MD.vlen + MD.ilen }; MD.bin = null;
  }
  function heroMats() {
    if (HMAT) return HMAT;
    return (HMAT = [std({ vertexColors: true, roughness: 0.74, metalness: 0, skinning: true }), std({ vertexColors: true, roughness: 0.34, metalness: Q.env ? 0.85 : 0.35, skinning: true }), new T.MeshBasicMaterial({ vertexColors: true, skinning: true })]);
  }
  // какие детали надеты: [имя, слот цвета, металл?, деталь головы?]
  function outfit(L) {
    const bt = L.fem ? 'f' : 'm', o = [], cv = MD.cov; let worn = 0;
    const B = (n, sl, m) => { o.push([n + '_' + bt, sl, m, 0]); const k = cv.indexOf(n); if (k >= 0) worn |= 1 << k; }, H = (n, sl) => o.push([n, sl, null, 1]);
    if (L.rocky) { o.push(['rock_body_m', null, null, 0], ['shards_m', null, null, 0]); H('rock_head'); H('glow_eyes'); return { bt: 'm', o, worn: 0, nobody: 1 }; }
    if (L.nude) B('belly');
    else if (L.metal) { B('cuirass'); B('pauldrons'); B('pants'); B('boots', 9, 1); B('bracers', 13, 1); B('gloves', 9, 1); B('skirt', 13, 1); B('belt'); B('buckle'); }
    else if (L.robe) { B('shirt_l'); B('robe'); B('hem'); B('belt'); B('buckle'); B('boots'); B('pants', 1); }
    else if (L.bare) { B('pants'); B('boots'); B('bracers'); B('belt'); B('buckle'); B('loin'); }
    else { B('shirt_s'); B('pants'); B('boots'); B('bracers'); B('belt'); B('buckle'); B('skirt'); }
    if (L.scarf) B('scarf'); if (L.collar) B('collar'); if (L.leafy) B('pauldrons', 26, 0);
    const hk = L.snout ? 'drg' : L.ears === 'cat' ? 'cat' : L.ears === 'goblin' ? 'gob' : L.tusks ? 'orc' : L.skull ? 'skull' : L.fem ? 'f' : 'm', hat = L.hat;
    H('head_' + hk);
    if (hk === 'm' || hk === 'f' || hk === 'orc') {
      const e = hk === 'f' ? 'f' : 'm';
      if (L.eyes) H('glow_eyes'); else { H('eyes_' + e); H('iris_' + e); H('lids_' + e); }
      if (!L.mask) H(hk === 'f' ? 'lips_f' : 'lips'); if (hk === 'f') H('lash');
      if (hat !== 'helmet') H(hk === 'f' ? 'brows_f' : 'brows');
    } else if (hk === 'gob') { if (L.eyes) H('glow_eyes'); else { H('eyes_gob'); H('iris_gob'); H('lids_gob'); } H('brows'); }
    else if (hk === 'cat') { H('eyes_cat'); H('iris_cat'); H('nose_cat'); H('muzzle'); }
    else if (hk === 'drg') H('glow_eyes');
    else if (hk === 'skull') { H('glow_eyes'); H('teeth'); }
    if (L.tusks) H('tusks'); if (L.ears === 'elf') H('ear_elf');
    if (L.hood) H('hood');
    else if (hat === 'helmet') { H('helmet'); H('crest'); if (L.fem) H('hair_long'); }
    else if (hat === 'horned') { H('horned'); H('helm_horns'); }
    else {
      if (L.mask) H('mask');
      if (L.mohawk) H('mohawk');
      else if (!L.bald && (hk === 'm' || hk === 'f' || L.longhair)) H(L.longhair ? 'hair_long' : L.slick ? 'hair_slick' : 'hair_short');
      if (hat === 'wizard') { H('wizard'); H('hatband'); }
      if (hat === 'crown') H('crown');
      if (hat === 'tricorn') { H('tricorn'); H('skullbadge'); }
      if (hat === 'feathers') { H('headband'); H('feathers'); }
    }
    if (L.beard) H(L.bigbeard ? 'bigbeard' : 'beard');
    if (L.horns) H(L.wings === 'bat' && !L.hover ? 'horns_big' : 'horns'); if (L.antlers) H('antlers');
    if (L.neon) for (const it of o) if (/^(bracers|belt|buckle|hem|scarf|collar|crest|hatband|headband|skullbadge|crown|horns|horns_big|antlers|helm_horns|brows|brows_f)(_[mf])?$/.test(it[0])) { it[1] = 27; it[2] = 2; }
    return { bt, o, worn, nobody: 0 };
  }
  const _hc = new T.Color();
  function lin(hex, k) { _hc.setHex(hex); k = k == null ? 1 : k; return [_hc.r * k, _hc.g * k, _hc.b * k]; }
  function palette(L) {
    const sk = lin(L.skin), red = lin(0xa03030), ey = lin(L.eyes || 0xffd24a, 1.7);
    return [sk, lin(L.body), lin(L.body, 0.5), lin(0x3a2a20), lin(L.acc), lin(L.hair), lin(0xf4f0ea), lin(L.iris || 0x2a1c14, L.iris ? 0.55 : 1), [sk[0] * 0.72 + red[0] * 0.28, sk[1] * 0.72 + red[1] * 0.28, sk[2] * 0.72 + red[2] * 0.28],
      lin(L.body), lin(0xd8b040), lin(0x2a201a), lin(0xf4ead8), lin(L.acc), ey, lin(L.belly || 0xffffff), lin(L.mohawk || 0), lin(L.beard || 0), lin(L.hood || L.mask || 0), lin(L.horns > 1 ? L.horns : 0x8a6a4a),
      lin(0xbfe6ff), lin(0x1a1a22), lin(L.acc), lin(L.body, 0.72), lin(L.scarf || 0), lin(L.cape || 0x8a1420), lin(0x4f9a3a), lin(L.neon || 0xffffff, 1.25)];
  }
  function heroGeo(L) {
    const key = JSON.stringify(L); if (HGEO[key]) return HGEO[key];
    mdInit(); const of = outfit(L), W = L.w || 1, WZ = 1 + (W - 1) * 0.5, hs = (L.head || 1) * 1.16, hj = MD.J[of.bt][3], pal = palette(L), dv = MDB.dv, k = 1 / MD.s;
    const list = of.nobody ? [] : [['body_' + of.bt, null, null, 0]]; for (const it of of.o) if (MD.parts[it[0]]) list.push(it);
    let nv = 0; for (const it of list) nv += MD.parts[it[0]][1];
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), tri = [[], [], []]; let vo = 0;
    for (const it of list) {
      const p = MD.parts[it[0]], c = pal[it[1] != null ? it[1] : p[4]] || pal[0], grp = it[2] === 2 || (p[5] & 2) ? 2 : (it[2] != null ? it[2] : (p[5] & 1)), hd = it[3];
      for (let i = 0; i < p[1]; i++) {
        const b = p[0] + i * 16, o3 = (vo + i) * 3, o4 = (vo + i) * 4; let x = dv.getInt16(b, true) * k, y = dv.getInt16(b + 2, true) * k, z = dv.getInt16(b + 4, true) * k, nx = dv.getInt8(b + 6), ny = dv.getInt8(b + 7), nz = dv.getInt8(b + 8);
        if (hd) { x = (x - hj[0]) * hs + hj[0] * W; y = (y - hj[1]) * hs + hj[1]; z = (z - hj[2]) * hs + hj[2] * WZ; } else { x *= W; z *= WZ; nx /= W; nz /= WZ; }
        const nl = 1 / (Math.hypot(nx, ny, nz) || 1); pos[o3] = x; pos[o3 + 1] = y; pos[o3 + 2] = z; nor[o3] = nx * nl; nor[o3 + 1] = ny * nl; nor[o3 + 2] = nz * nl; col[o3] = c[0]; col[o3 + 1] = c[1]; col[o3 + 2] = c[2];
        const w0 = dv.getUint8(b + 13), w1 = dv.getUint8(b + 14); si[o4] = dv.getUint8(b + 10); si[o4 + 1] = dv.getUint8(b + 11); si[o4 + 2] = dv.getUint8(b + 12); sw[o4] = w0 / 255; sw[o4 + 1] = w1 / 255; sw[o4 + 2] = (255 - w0 - w1) / 255;
      }
      const io = MDB.io + p[2], co = p[6] >= 0 && of.worn ? MDB.co + p[6] : -1, t = tri[grp];
      for (let f = 0; f < p[3]; f++) { if (co >= 0 && (dv.getUint8(co + f) & of.worn)) continue; t.push(vo + dv.getUint16(io + f * 6, true), vo + dv.getUint16(io + f * 6 + 2, true), vo + dv.getUint16(io + f * 6 + 4, true)); }
      vo += p[1];
    }
    const g = new T.BufferGeometry(), all = tri[0].concat(tri[1], tri[2]);
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
    g.setIndex(nv > 65535 ? new T.Uint32BufferAttribute(all, 1) : new T.Uint16BufferAttribute(all, 1));
    let st = 0; for (let m = 0; m < 3; m++) { if (tri[m].length) g.addGroup(st, tri[m].length, m); st += tri[m].length; }
    g.boundingSphere = new T.Sphere(new T.Vector3(0, 1.05, 0), 1.7); g.userData.bt = of.bt; g.userData.tris = all.length / 3;
    return (HGEO[key] = g);
  }
  const _Z = new T.Vector3(0, 0, 1); let CAPE = null;
  function capeGeo() {
    if (CAPE) return CAPE; const g = new T.PlaneGeometry(1, 1, 8, 7), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), t = 0.5 - p.getY(i), w = 0.42 + 0.26 * t; p.setXYZ(i, x * w, -t * 1.02, x * x * 1.5 * (1 - t * 0.55) - t * 0.06 + Math.sin(x * 15) * 0.022 * t); }
    g.computeVertexNormals(); return (CAPE = g);
  }
  function mkHeroB(L, tier) {
    const g = new T.Group(), body = G(g), H = L.h || 1, W = L.w || 1, WZ = 1 + (W - 1) * 0.5, geo = heroGeo(L), J = MD.J[geo.userData.bt], N = MD.bones.length, bn = {}, bones = [];
    const u = g.userData = { kind: 'hero', legs: [], knees: [], arms: [], elbows: [], hands: [], feet: [], wings: [], hover: L.hover || 0, H, robe: !!L.robe, skinned: 1 };
    const wp = i => new T.Vector3(J[i][0] * W, J[i][1], J[i][2] * WZ);
    for (let i = 0; i < N; i++) { const b = new T.Bone(); b.name = MD.bones[i]; bones.push(b); bn[b.name] = b; const pi = MD.parent[i]; if (pi < 0) { b.position.copy(wp(i)); body.add(b); } else { b.position.copy(wp(i)).sub(wp(pi)); bones[pi].add(b); } }
    // оси костей рук направляем вдоль руки: местная −Y смотрит от плеча к локтю
    for (const sd of ['L', 'R']) { const ua = bn['uarm' + sd], fa = bn['farm' + sd], hn = bn['hand' + sd], th = Math.atan2(fa.position.x, -fa.position.y); ua.rotation.z = th; fa.position.applyAxisAngle(_Z, -th); hn.position.applyAxisAngle(_Z, -th); hn.userData.wy = -0.075; }
    g.updateMatrixWorld(true);
    const mesh = new T.SkinnedMesh(geo, heroMats()); mesh.castShadow = true; body.add(mesh); mesh.bind(new T.Skeleton(bones)); u.mesh = mesh;
    bn.uarmL.rotation.z = -0.1; bn.uarmR.rotation.z = 0.1;
    u.legs = [bn.thighL, bn.thighR]; u.knees = [bn.shinL, bn.shinR]; u.feet = [bn.footL, bn.footR]; u.arms = [bn.uarmL, bn.uarmR]; u.elbows = [bn.farmL, bn.farmR]; u.hands = [bn.handL, bn.handR]; u.tor = bn.spine; u.chest = bn.chest; u.head = bn.head;
    const ca = mat(L.acc, { r: 0.55, m: L.metal ? 0.6 : 0 }), gold = mat(0xd8b040, { m: 0.85, r: 0.3 }), skin = mat(L.skin, { r: 0.6 });
    if (L.shield) { const sd = G(bn.farmL, -0.075, -0.13, 0.03); P(sd, 'cyl', mat(L.acc, { m: 0.6, r: 0.35 }), 0.3, 0.05, 0.3, 0, 0, 0, 0, 0, Math.PI / 2); P(sd, 'cyl', gold, 0.1, 0.07, 0.1, -0.01, 0, 0, 0, 0, Math.PI / 2); P(sd, 'tor', gold, 0.3, 0.3, 0.3, -0.01, 0, 0, 0, Math.PI / 2, 0); }
    u.wp = weapon(bn.handR, L.weapon, L.wcol != null ? 8 : tier || 0, L.wcol); if (L.weapon === 'none') weapon(bn.handL, 'none', tier || 0);
    if (L.cape) { const cp = G(bn.chest, 0, 0.27, -0.14 * WZ), cm = new T.Mesh(capeGeo(), mat(L.cape, { ds: 1, r: 0.9 })); cm.scale.set(W, 1, 1); cm.castShadow = true; cm.userData.keep = 1; cp.add(cm); cp.rotation.x = 0.1; u.cape = cp; }
    if (L.wings) {
      const wb = G(bn.chest, 0, 0.1, -0.13 * WZ);
      for (const sx of [-1, 1]) {
        const w = G(wb, sx * 0.1, 0, 0); w.userData.sx = sx;
        if (L.wings === 'fairy') { const m = mat(0xbff0ff, { e: 0x8fe0ff, ei: 0.7, o: 0.62, ds: 1, r: 0.2 }); P(w, 'sph', m, 0.55, 0.9, 0.03, sx * 0.5, 0.42, 0, 0, 0, -sx * 0.5).castShadow = false; P(w, 'sph', m, 0.36, 0.6, 0.03, sx * 0.38, -0.3, 0, 0, 0, sx * 0.5).castShadow = false; }
        else if (L.wingc) { const m = mat(L.wingc, { r: 0.75 }), m2 = mat(shade(L.wingc, 0.82), { r: 0.75 }); P(w, 'sph', m2, 0.34, 0.11, 0.05, sx * 0.3, 0.42, 0, 0, 0, sx * 0.55); for (let k = 0; k < 7; k++) P(w, 'sph', k % 2 ? m : m2, 0.46 - k * 0.035, 0.085, 0.022, sx * (0.52 - k * 0.035), 0.5 - k * 0.15, -0.012 * k, 0, 0, sx * (0.35 - k * 0.27)); }
        else { const big = L.wings === 'dragon' ? 1.25 : 0.9, m = mat(L.wingc || (L.wings === 'dragon' ? shade(L.body, 0.8) : 0x3a1418), { ds: 1, r: 0.8 }), t = new T.Mesh(geo_('tri'), m); t.scale.set(sx * big, big, 1); t.position.set(0, 0.1, 0); t.castShadow = true; w.add(t); }
        u.wings.push(w);
      }
    }
    if (L.snakes) { const sm = mat(0x3aa04a, { r: 0.55 }), sm2 = mat(0x226a34, { r: 0.55 }), se = mat(0xffe04a, { e: 0xffe04a, ei: 2.5 }); for (let k = 0; k < 12; k++) { const a = k * 2.4, el = 0.15 + (k % 4) * 0.3, cx = Math.cos(a) * Math.cos(el), cz = Math.sin(a) * Math.cos(el) - 0.03, mt = k % 2 ? sm : sm2; let q = G(bn.head, cx * 0.1, 0.17 + Math.sin(el) * 0.1, cz * 0.1); q.rotation.set(cz * 1.25, 0, -cx * 1.25); for (let j = 0; j < 3; j++) { P(q, 'cyl6', mt, 0.042 - j * 0.006, 0.13, 0.042 - j * 0.006, 0, 0.065, 0); const n2 = G(q, 0, 0.125, 0); n2.rotation.set((j % 2 ? -0.7 : 0.7) * (k % 3 ? 1 : -1), 0, (k % 2 ? 0.5 : -0.5)); q = n2; } P(q, 'sph', mt, 0.05, 0.036, 0.066, 0, 0.03, 0.02); for (const sx of [-1, 1]) P(q, 'sph', se, 0.013, 0.013, 0.013, sx * 0.028, 0.05, 0.06).castShadow = false; } }
    if (L.tail) { const tl = G(bn.hips, 0, -0.03, -0.11 * WZ); if (L.tail === 2) { P(tl, 'cone', skin, 0.16, 1.0, 0.16, 0, -0.1, -0.46, -1.9); } else if (L.tail === 3) { P(tl, 'cyl6', skin, 0.05, 0.6, 0.05, 0, 0.05, -0.3, -1.1); P(tl, 'cyl6', skin, 0.05, 0.45, 0.05, 0, 0.36, -0.58, -0.3); } else { P(tl, 'cyl6', skin, 0.03, 0.7, 0.03, 0, 0.0, -0.34, -1.3); P(tl, 'cone4', skin, 0.09, 0.2, 0.05, 0, 0.14, -0.72, -1.3); } u.tail = tl; }
    if (L.neon) { const nc = new T.Color(L.neon), hs = nc.getHSL({ h: 0, s: 0, l: 0 }); nc.setHSL(hs.h, 1, 0.56); const nm = new T.MeshBasicMaterial({ color: nc, toneMapped: false }), rk = L.rocky ? 1.5 : 1, R = (b, r, y, t) => { const m = new T.Mesh(geo_('cyl'), nm); m.scale.set(r * W * rk, t || 0.022, r * WZ * rk); m.position.y = y; b.add(m); };
      for (const sd of ['L', 'R']) { R(bn['uarm' + sd], 0.074, -0.1); R(bn['farm' + sd], 0.062, -0.07); R(bn['farm' + sd], 0.058, -0.16); R(bn['thigh' + sd], 0.108, -0.14); R(bn['thigh' + sd], 0.1, -0.24); R(bn['shin' + sd], 0.082, -0.1); R(bn['shin' + sd], 0.074, -0.24); }
      R(bn.spine, 0.19, 0.03, 0.028); for (const sx of [-1, 1]) { const m = new T.Mesh(geo_('box'), nm); m.scale.set(0.028, 0.3, 0.02); m.position.set(sx * 0.075 * W, 0.08, (L.fem ? 0.135 : 0.125) * WZ * rk); m.rotation.z = sx * 0.42; bn.chest.add(m); const m2 = new T.Mesh(geo_('box'), nm); m2.scale.set(0.026, 0.34, 0.02); m2.position.set(sx * 0.07 * W, 0.04, -0.125 * WZ * rk); m2.rotation.z = -sx * 0.3; bn.chest.add(m2); } }
    g.scale.setScalar(H * 1.08); optimize(g);
    if (!Q.sh) { const s = new T.Mesh(geo_('disc'), new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.28, depthWrite: false })); s.scale.set(0.45 * W, 1, 0.45 * W); s.position.y = 0.05; g.add(s); }
    return g;
  }
  let STONE = null;
  function stone(m, on) {
    const u = m && m.userData; if (!u) return; u.stone = !!on; if (!u.mesh) return;
    if (on) { if (!u.mat0) u.mat0 = u.mesh.material; if (!STONE) { const a = std({ color: 0x8e8e88, roughness: 1, metalness: 0, skinning: true }); STONE = [a, a, a]; } u.mesh.material = STONE; }
    else if (u.mat0) { u.mesh.material = u.mat0; u.mat0 = null; }
  }
  function mkHero(L, tier) { return MD ? mkHeroB(L, tier) : mkHeroP(L, tier); }
  function mkHeroP(L, tier) {
    const g = new T.Group(), body = G(g), H = L.h || 1, W = L.w || 1, hs = L.head || 1, u = g.userData = { kind: 'hero', legs: [], knees: [], arms: [], elbows: [], hands: [], wings: [], hover: L.hover || 0, H, robe: !!L.robe };
    const fl = !!L.rocky, skin = mat(L.skin, { f: fl, r: fl ? 1 : 0.6 }), cb = mat(L.body, { m: L.metal ? 0.85 : 0, r: L.metal ? 0.32 : (fl ? 1 : 0.8), f: fl }), cbd = L.robe ? mat(L.body, { r: 0.8, ds: 1 }) : cb, ca = mat(L.acc, { r: 0.55, m: L.metal ? 0.6 : 0 }), hair = mat(L.hair, { r: 0.8 }), drk = mat(0x2a201a, { r: 0.7 }), gold = mat(0xd8b040, { m: 0.85, r: 0.3 });
    const pants = L.rocky ? cb : mat(shade(L.body, 0.5), { r: 0.85 }), boot = L.rocky ? cb : mat(L.metal ? shade(L.body, 0.75) : 0x3a2a20, { r: 0.55, m: L.metal ? 0.7 : 0 });
    // ноги: бедро → колено → голень с сапогом
    for (const sx of [-1, 1]) {
      const th = G(body, sx * 0.11 * W, 0.9, 0); P(th, 'sph', pants, 0.1 * W, 0.1, 0.105 * W); P(th, 'limb', pants, 0.098 * W, 0.44, 0.105 * W, 0, -0.22, 0);
      const kn = G(th, 0, -0.44, 0); P(kn, 'sph', pants, 0.08 * W, 0.08, 0.085 * W); P(kn, 'limb', boot, 0.084 * W, 0.4, 0.09 * W, 0, -0.2, 0); P(kn, 'sph', boot, 0.092 * W, 0.065, 0.165, 0, -0.41, 0.055); if (!L.rocky) P(kn, 'cyl', ca, 0.094 * W, 0.045, 0.1 * W, 0, -0.05, 0);
      u.legs.push(th); u.knees.push(kn);
    }
    // корпус, пояс, одежда
    const tor = G(body, 0, 0.86, 0); u.tor = tor;
    P(tor, 'torso', cb, W, 1, 0.76 + (W - 1) * 0.5); P(tor, 'cyl', skin, 0.062, 0.13, 0.062, 0, 0.76, 0);
    P(tor, 'cyl', drk, 0.2 * W, 0.07, 0.16 * W, 0, 0.11, 0); P(tor, 'box', gold, 0.07, 0.07, 0.03, 0, 0.11, 0.16 * W);
    if (L.robe) { P(tor, 'skirt', cbd, 1.22 * W, 0.84, 1.08 * W, 0, 0.1, 0); P(tor, 'cyl', ca, 0.34 * W, 0.05, 0.3 * W, 0, -0.7, 0); P(tor, 'box', ca, 0.07, 0.42, 0.02, 0, 0.36, 0.165); }
    else if (!L.rocky) P(tor, 'skirt', mat(L.metal ? L.acc : shade(L.body, 0.82), { r: 0.75, ds: 1, m: L.metal ? 0.5 : 0 }), 1.04 * W, 0.3, 0.88 * W, 0, 0.09, 0);
    if (L.belly) P(tor, 'sph', mat(L.belly), 0.15 * W, 0.2, 0.09, 0, 0.3, 0.11);
    if (L.metal) { for (const sx of [-1, 1]) P(tor, 'sph', ca, 0.115, 0.085, 0.12, sx * 0.25 * W, 0.61, 0); P(tor, 'box', ca, 0.12, 0.16, 0.03, 0, 0.42, 0.155); P(tor, 'cyl', ca, 0.1, 0.05, 0.09, 0, 0.7, 0); }
    else if (!L.rocky) { P(tor, 'cone', ca, 0.075, 0.17, 0.03, 0, 0.55, 0.14, Math.PI); P(tor, 'cyl', ca, 0.085, 0.04, 0.08, 0, 0.7, 0); }
    if (L.rocky) { for (const sx of [-1, 1]) P(tor, 'ico', cb, 0.2, 0.17, 0.2, sx * 0.3 * W, 0.6, 0); P(tor, 'ico', ca, 0.1, 0.07, 0.1, 0.12, 0.66, -0.12); P(tor, 'ico', ca, 0.08, 0.05, 0.08, -0.2, 0.45, 0.15); }
    if (L.leafy) for (let k = 0; k < 4; k++) P(tor, 'ico', mat(0x4f9a3a, { f: 1 }), 0.11, 0.08, 0.11, Math.cos(k * 1.6) * 0.24, 0.63, Math.sin(k * 1.6) * 0.16);
    if (L.collar) for (const sx of [-1, 1]) P(tor, 'cone4', mat(L.cape || 0x8a1420), 0.1, 0.26, 0.06, sx * 0.14, 0.8, -0.08, 0, 0, sx * -0.3);
    if (L.scarf) { P(tor, 'cyl', mat(L.scarf), 0.11, 0.09, 0.1, 0, 0.73, 0); P(tor, 'box', mat(L.scarf), 0.08, 0.4, 0.03, 0.1, 0.5, -0.17, 0.3); }
    if (L.bald) P(tor, 'tor', mat(L.acc), 0.13, 0.13, 0.3, 0, 0.7, 0, Math.PI / 2);
    if (L.cape) { const cp = G(tor, 0, 0.68, -0.15 * W); P(cp, 'box', mat(L.cape, { ds: 1, r: 0.9 }), 0.46 * W, 0.98, 0.03, 0, -0.49, 0); cp.rotation.x = 0.12; u.cape = cp; }
    // руки: плечо → локоть → предплечье с наручем → кисть
    for (const sx of [-1, 1]) {
      const sh = G(body, sx * (0.215 * W + 0.03), 1.42, 0); P(sh, 'sph', cb, 0.08 * W, 0.08, 0.08 * W); P(sh, 'limb', L.bare ? skin : cb, 0.066 * W, 0.3, 0.066 * W, 0, -0.15, 0);
      const el = G(sh, 0, -0.3, 0); P(el, 'sph', L.bare ? skin : cb, 0.055 * W, 0.055, 0.055 * W); P(el, 'limb', L.rocky ? cb : skin, 0.054 * W, 0.26, 0.054 * W, 0, -0.13, 0); if (!L.rocky) P(el, 'cyl', ca, 0.059 * W, 0.11, 0.059 * W, 0, -0.17, 0);
      const hn = G(el, 0, -0.29, 0); P(hn, 'sph', L.rocky ? cb : skin, 0.062 * W, 0.07, 0.056 * W); hn.userData.wy = 0;
      sh.rotation.z = sx * 0.1; u.arms.push(sh); u.elbows.push(el); u.hands.push(hn);
    }
    if (L.shield) { const sd = G(u.elbows[0], -0.07, -0.14, 0.05); P(sd, 'cyl', mat(L.acc, { m: 0.6, r: 0.35 }), 0.3, 0.05, 0.3, 0, 0, 0, 0, 0, Math.PI / 2); P(sd, 'cyl', gold, 0.1, 0.07, 0.1, -0.01, 0, 0, 0, 0, Math.PI / 2); P(sd, 'tor', gold, 0.3, 0.3, 0.3, -0.01, 0, 0, 0, Math.PI / 2, 0); }
    u.wp = weapon(u.hands[1], L.weapon, tier || 0);
    if (L.weapon === 'none') weapon(u.hands[0], 'none', tier || 0);
    // голова
    const hd = G(body, 0, 1.86, 0); hd.scale.setScalar(0.66); u.head = hd; const hr = 0.34 * hs;
    if (!L.rocky && !L.mask && !L.snout) { if (L.hat !== 'helmet' && !L.hood) for (const sx of [-1, 1]) P(hd, 'box', hair, hr * 0.3, hr * 0.06, hr * 0.08, sx * hr * 0.4, hr * 0.36, hr * 0.86, 0, 0, sx * -0.14); P(hd, 'sph', mat(shade(L.skin, 0.82)), hr * 0.1, hr * 0.1, hr * 0.1, 0, -hr * 0.1, hr * 0.94); P(hd, 'box', mat(0x8a3a34), hr * 0.24, hr * 0.045, hr * 0.04, 0, -hr * 0.44, hr * 0.86); if (!L.ears) for (const sx of [-1, 1]) P(hd, 'sph', skin, hr * 0.1, hr * 0.17, hr * 0.12, sx * hr * 0.96, 0, 0); }
    P(hd, L.rocky ? 'ico1' : 'sph', skin, hr, hr * 0.96, hr * 0.95, 0, 0, 0);
    const eyeW = mat(L.eyes || 0xffffff, L.eyes ? { e: L.eyes, ei: 1 } : { r: 0.3 }), eyeB = mat(0x1a1420, { r: 0.3 });
    for (const sx of [-1, 1]) { P(hd, 'sph', eyeW, hr * 0.22, hr * 0.26, hr * 0.12, sx * hr * 0.4, hr * 0.08, hr * 0.84).castShadow = false; if (!L.eyes) P(hd, 'sph', eyeB, hr * 0.12, hr * 0.15, hr * 0.08, sx * hr * 0.4, hr * 0.06, hr * 0.93).castShadow = false; }
    if (L.snout) { P(hd, 'sph', skin, hr * 0.62, hr * 0.46, hr * 0.7, 0, -hr * 0.2, hr * 0.74); for (const sx of [-1, 1]) P(hd, 'sph', eyeB, 0.03, 0.03, 0.03, sx * 0.08, -hr * 0.08, hr * 1.38); }
    if (L.nose) P(hd, 'cone', skin, 0.07, 0.3, 0.07, 0, -0.04, hr + 0.1, Math.PI / 2);
    if (L.whiskers) { P(hd, 'sph', mat(L.belly || 0xffffff), hr * 0.42, hr * 0.3, hr * 0.3, 0, -hr * 0.3, hr * 0.78); P(hd, 'sph', mat(0xff8a9a), 0.045, 0.035, 0.03, 0, -hr * 0.18, hr * 1.05); }
    if (L.tusks) for (const sx of [-1, 1]) P(hd, 'cone', mat(0xf4ead8), 0.045, 0.18, 0.045, sx * 0.14, -hr * 0.5, hr * 0.78);
    if (L.mask) P(hd, 'hsph', mat(L.mask), hr * 1.04, hr * 1.02, hr * 1.04, 0, hr * 0.0, 0, Math.PI);
    if (!L.rocky && !L.snout && !L.hood && !L.bald && L.hat !== 'helmet') {
      P(hd, 'hsph', hair, hr * 1.06, hr * 1.04, hr * 1.06, 0, hr * 0.06, -hr * 0.04, -0.25);
      if (L.longhair) P(hd, 'sph', hair, hr * 0.92, hr * 1.25, hr * 0.5, 0, -hr * 0.5, -hr * 0.62);
      if (L.slick) P(hd, 'cone', hair, hr * 0.3, hr * 0.5, hr * 0.2, 0, hr * 0.62, hr * 0.72, Math.PI);
    }
    if (L.mohawk) P(hd, 'box', mat(L.mohawk), 0.09, hr * 0.7, hr * 1.7, 0, hr * 0.95, -hr * 0.1);
    if (L.ears === 'elf') for (const sx of [-1, 1]) P(hd, 'cone', skin, 0.07, 0.34, 0.05, sx * hr * 1.05, hr * 0.2, 0, 0, 0, -sx * 1.0);
    if (L.ears === 'goblin') for (const sx of [-1, 1]) P(hd, 'cone', skin, 0.1, 0.5, 0.05, sx * hr * 1.2, hr * 0.1, 0, 0, 0, -sx * 1.35);
    if (L.ears === 'cat') for (const sx of [-1, 1]) { P(hd, 'cone4', skin, 0.14, 0.26, 0.09, sx * hr * 0.58, hr * 0.98, 0); P(hd, 'cone4', mat(0xffb0b8), 0.07, 0.15, 0.05, sx * hr * 0.58, hr * 0.96, 0.04); }
    if (L.horns) for (const sx of [-1, 1]) P(hd, 'cone', mat(L.horns, { r: 0.4 }), 0.075, 0.36, 0.075, sx * hr * 0.6, hr * 1.02, 0, 0, 0, -sx * 0.45);
    if (L.antlers) for (const sx of [-1, 1]) { P(hd, 'cyl6', mat(0x8a6a4a), 0.035, 0.5, 0.035, sx * hr * 0.7, hr * 1.2, 0, 0, 0, -sx * 0.5); P(hd, 'cyl6', mat(0x8a6a4a), 0.03, 0.26, 0.03, sx * hr * 1.05, hr * 1.42, 0, 0, 0, sx * 0.5); }
    if (L.beard) P(hd, 'cone', mat(L.beard), hr * (L.bigbeard ? 0.86 : 0.6), hr * (L.bigbeard ? 1.7 : 1.3), hr * 0.5, 0, -hr * (L.bigbeard ? 1.0 : 0.9), hr * 0.52, Math.PI);
    if (L.hat === 'helmet') { P(hd, 'hsph', mat(L.body, { m: 0.85, r: 0.35 }), hr * 1.1, hr * 1.1, hr * 1.1, 0, hr * 0.02, 0); P(hd, 'box', ca, 0.07, hr * 0.6, hr * 1.6, 0, hr * 1.12, -hr * 0.1); P(hd, 'box', mat(L.body, { m: 0.85, r: 0.35 }), 0.07, hr * 0.7, 0.05, 0, -hr * 0.05, hr * 1.02); }
    if (L.hat === 'wizard') { P(hd, 'cyl', cb, hr * 1.7, 0.05, hr * 1.7, 0, hr * 0.6, 0); P(hd, 'cone', cb, hr * 0.98, hr * 2.4, hr * 0.98, 0, hr * 1.78, -0.03, -0.14); P(hd, 'cyl', ca, hr * 1.0, 0.09, hr * 1.0, 0, hr * 0.7, 0); }
    if (L.hat === 'crown') { P(hd, 'cyl', mat(0xbfe6ff, { e: 0x6ac8ff, ei: 0.5, r: 0.2 }), hr * 0.72, 0.12, hr * 0.72, 0, hr * 0.92, 0); for (let k = 0; k < 5; k++) P(hd, 'cone4', mat(0xbfe6ff, { e: 0x6ac8ff, ei: 0.6, r: 0.2 }), 0.06, 0.24, 0.06, Math.cos(k * 1.256) * hr * 0.66, hr * 1.08, Math.sin(k * 1.256) * hr * 0.66); }
    if (L.hat === 'horned') { P(hd, 'hsph', mat(0x9aa0a8, { m: 0.85, r: 0.35 }), hr * 1.1, hr * 1.0, hr * 1.1, 0, hr * 0.1, 0); for (const sx of [-1, 1]) P(hd, 'cone', mat(0xf4ead8), 0.08, 0.4, 0.08, sx * hr * 1.0, hr * 0.9, 0, 0, 0, -sx * 0.9); }
    if (L.hat === 'tricorn') { P(hd, 'cyl', mat(0x1a1a22), hr * 1.5, 0.06, hr * 1.5, 0, hr * 0.62, 0); P(hd, 'hsph', mat(0x1a1a22), hr * 0.95, hr * 0.7, hr * 0.95, 0, hr * 0.6, 0); P(hd, 'cyl', ca, hr * 0.97, 0.07, hr * 0.97, 0, hr * 0.7, 0); P(hd, 'sph', mat(0xf4f4f4), 0.07, 0.07, 0.03, 0, hr * 0.95, hr * 0.9); }
    if (L.hat === 'feathers') { P(hd, 'cyl', ca, hr * 1.02, 0.1, hr * 1.02, 0, hr * 0.5, 0); [0xe8452c, 0xffd24a, 0x4ad0c0, 0xffffff, 0xe8452c].forEach((c, k) => P(hd, 'cone4', mat(c), 0.07, 0.5, 0.03, (k - 2) * 0.13, hr * 1.05 + 0.1 - Math.abs(k - 2) * 0.05, -hr * 0.55, -0.35, 0, -(k - 2) * 0.22)); }
    if (L.hood) { P(hd, 'hsph', mat(L.hood, { r: 0.9 }), hr * 1.16, hr * 1.18, hr * 1.16, 0, hr * 0.0, -hr * 0.06, -0.2); P(hd, 'sph', mat(L.hood, { r: 0.9 }), hr * 1.0, hr * 0.9, hr * 0.6, 0, -hr * 0.3, -hr * 0.6); }
    // крылья и хвост
    if (L.wings) {
      const wb = G(body, 0, 1.4, -0.15);
      for (const sx of [-1, 1]) {
        const w = G(wb, sx * 0.1, 0, 0); w.userData.sx = sx;
        if (L.wings === 'fairy') { const m = mat(0xbff0ff, { e: 0x8fe0ff, ei: 0.7, o: 0.62, ds: 1, r: 0.2 }); P(w, 'sph', m, 0.55, 0.9, 0.03, sx * 0.5, 0.42, 0, 0, 0, -sx * 0.5).castShadow = false; P(w, 'sph', m, 0.36, 0.6, 0.03, sx * 0.38, -0.3, 0, 0, 0, sx * 0.5).castShadow = false; }
        else { const big = L.wings === 'dragon' ? 1.25 : 0.9, m = mat(L.wingc || (L.wings === 'dragon' ? shade(L.body, 0.8) : 0x3a1418), { ds: 1, r: 0.8 }), t = new T.Mesh(geo('tri'), m); t.scale.set(sx * big, big, 1); t.position.set(0, 0.1, 0); t.castShadow = true; w.add(t); }
        u.wings.push(w);
      }
    }
    if (L.tail) { const tl = G(body, 0, 0.95, -0.13); if (L.tail === 2) { P(tl, 'cone', skin, 0.2, 1.0, 0.2, 0, -0.1, -0.46, -1.9); } else if (L.tail === 3) { P(tl, 'cyl6', skin, 0.055, 0.6, 0.055, 0, 0.05, -0.3, -1.1); P(tl, 'cyl6', skin, 0.055, 0.45, 0.055, 0, 0.36, -0.58, -0.3); } else { P(tl, 'cyl6', skin, 0.035, 0.7, 0.035, 0, 0.0, -0.34, -1.3); P(tl, 'cone4', skin, 0.1, 0.2, 0.05, 0, 0.14, -0.72, -1.3); } u.tail = tl; }
    g.scale.setScalar(H * 1.08);
    // тень-блин для слабых устройств
    optimize(g);
    if (!Q.sh) { const s = new T.Mesh(geo('disc'), new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.28, depthWrite: false })); s.scale.set(0.45 * W, 1, 0.45 * W); s.position.y = 0.05; g.add(s); }
    return g;
  }
  // a: {t время, mv 0..1, atk 0..1 или -1, cast 0..1 или -1, dead, hit 0..1}
  function animHero(m, a) {
    const u = m.userData, t = a.t, b = m.children[0], mv = a.mv, ph = t * 10.5, sn = Math.sin(ph), cs = Math.cos(ph), amp = u.robe ? 0.4 : 0.85;
    if (a.dead) { m.rotation.x = lerp(m.rotation.x, -Math.PI / 2, 0.16); b.position.y = lerp(b.position.y, 0.12, 0.2); u.arms[0].rotation.x = u.arms[1].rotation.x = -0.4; return; }
    m.rotation.x = 0; const br = Math.sin(t * 2.1);
    let lL = -sn * amp * mv, lR = sn * amp * mv, kL = (0.12 + Math.max(0, cs)) * mv * (u.robe ? 0.5 : 1.05), kR = (0.12 + Math.max(0, -cs)) * mv * (u.robe ? 0.5 : 1.05);
    let aL = sn * 0.75 * mv + br * 0.03, aR = -sn * 0.75 * mv - br * 0.03, eL = -0.22 - 0.75 * mv, eR = -0.22 - 0.75 * mv, tw = sn * 0.12 * mv, lean = 0.16 * mv, up = 0;
    if (a.atk >= 0) {
      const k = a.atk, w = k < 0.32 ? k / 0.32 : 1, s = k < 0.32 ? 0 : Math.min(1, (k - 0.32) / 0.26), r = k > 0.62 ? (k - 0.62) / 0.38 : 0, e = s * s * (3 - 2 * s);
      aR = lerp(lerp(aR, -2.75, w), -0.55, e); aR = lerp(aR, -0.2, r); eR = lerp(lerp(-0.3, -1.35, w), -0.12, e); eR = lerp(eR, -0.4, r);
      tw = lerp(lerp(0, 0.55, w), -0.6, e) * (1 - r); lean += 0.18 * e * (1 - r); aL = lerp(aL, 0.5, w * (1 - r)); if (mv < 0.2) { lL = -0.35 * e * (1 - r); lR = 0.25 * e * (1 - r); }
    }
    if (a.cast >= 0) { const k = Math.sin(Math.min(1, a.cast) * Math.PI); aL = lerp(aL, -2.5, k); aR = lerp(aR, -2.5, k); eL = eR = lerp(eL, -0.35, k); up = 0.1 * k; lean -= 0.12 * k; }
    if (a.hit > 0) { lean -= 0.3 * a.hit; tw += 0.25 * a.hit; }
    if (u.hover) { lL = 0.25 + br * 0.1; lR = 0.08 - br * 0.1; kL = 0.7; kR = 0.5; }
    u.legs[0].rotation.x = lL; u.legs[1].rotation.x = lR; u.knees[0].rotation.x = kL; u.knees[1].rotation.x = kR;
    if (u.feet && u.feet.length) { u.feet[0].rotation.x = -kL * 0.45 - lL * 0.3; u.feet[1].rotation.x = -kR * 0.45 - lR * 0.3; }
    u.arms[0].rotation.x = aL; u.arms[1].rotation.x = aR; u.elbows[0].rotation.x = eL; u.elbows[1].rotation.x = eR;
    u.tor.rotation.y = tw; u.tor.scale.y = 1 + br * 0.012; if (u.head) { u.head.rotation.y = -tw * 0.6 + Math.sin(t * 0.9) * 0.08; u.head.rotation.x = a.cast >= 0 ? -0.2 * Math.sin(Math.min(1, a.cast) * Math.PI) : 0; }
    b.position.y = up + (u.hover ? u.hover + Math.sin(t * 3) * 0.12 : -Math.abs(sn) * 0.05 * mv); b.rotation.x = lean;
    for (const w of u.wings) w.rotation.y = w.userData.sx * (0.35 + Math.sin(t * (u.hover ? 22 : 5)) * 0.45);
    if (u.tail) u.tail.rotation.y = Math.sin(t * 4) * 0.4;
    if (u.cape) u.cape.rotation.x = 0.12 + mv * 0.6 + Math.sin(t * 6) * 0.06 * mv + br * 0.02;
  }

  /* ================= помещения: таверны, ателье, дома ================= */
  function buildRooms() {
    const WALL = { tavern: 0xd8b888, tailor: 0xd8c0e0, home: 0xe8dcc0, tower: 0x56567a }, FLOOR = { tavern: 0x7a5232, tailor: 0x8a6a4a, home: 0x86603c, tower: 0x3c3650 };
    const wood = mat(0x6a4526, { r: 0.85 }), dark = mat(0x3e2a18, { r: 0.9 }), stone = mat(0x8a8a8a, { r: 0.95, f: 1 }), fire = mat(0xffb02a, { e: 0xff6a10, ei: 3 }), cloth = [0xc0392b, 0x2e5bd6, 0x2f8a4a, 0xd8b040, 0x6a2a8a, 0xf0ead8], win = std({ color: 0xffe0a0, emissive: 0xffb050, emissiveIntensity: 0.9, roughness: 0.3 }), base = mat(0x1a1612, { r: 1 });
    for (const R of ROOMS) {
      const g = G(scene, R.x, 0, R.z), w = R.w, d = R.d, wl = mat(WALL[R.t], { r: 0.95 }), H = 3.4, nc = [];
      const N = (m) => { m.castShadow = false; return m; };
      const bs = new T.Mesh(geo('disc'), base); bs.scale.set(w * 1.6, 1, w * 1.6); bs.position.y = -0.2; bs.userData.keep = 1; g.add(bs);
      const fl = P(g, 'box', mat(FLOOR[R.t], { r: 0.9 }), w, 0.2, d + 1.2, 0, -0.1, 0.6); fl.castShadow = false; fl.receiveShadow = true; fl.userData.keep = 1;
      for (let i = 0; i < w; i += 1.2) N(P(g, 'box', dark, 0.04, 0.02, d + 1.2, -w / 2 + i + 0.6, 0.012, 0.6));
      N(P(g, 'box', wl, w + 0.6, H, 0.3, 0, H / 2, -d / 2 - 0.15)); for (const sx of [-1, 1]) { N(P(g, 'box', wl, 0.3, H, d + 0.3, sx * (w / 2 + 0.15), H / 2, 0)); N(P(g, 'box', dark, 0.36, H + 0.1, 0.36, sx * (w / 2 + 0.15), H / 2, d / 2 + 0.2)); N(P(g, 'box', dark, 0.36, H + 0.1, 0.36, sx * (w / 2 + 0.15), H / 2, -d / 2 - 0.15)); }
      N(P(g, 'box', dark, w + 0.7, 0.3, 0.36, 0, H, -d / 2 - 0.15)); N(P(g, 'box', dark, w + 0.7, 0.22, 0.34, 0, 1.0, -d / 2 - 0.1));
      for (const sx of [-1, 1]) { N(P(g, 'box', win, 1.3, 1.2, 0.08, sx * w * 0.32, 2.2, -d / 2 + 0.02)); N(P(g, 'box', dark, 1.5, 0.1, 0.12, sx * w * 0.32, 2.2, -d / 2 + 0.04)); N(P(g, 'box', dark, 0.1, 1.3, 0.12, sx * w * 0.32, 2.2, -d / 2 + 0.04)); }
      N(P(g, 'box', mat(0x8a3a2a, { r: 1 }), 1.8, 0.03, 1.0, 0, 0.02, d / 2 + 0.3));
      for (const f of roomFurn(R)) {
        const k = f[0], q = G(g, f[1], 0, f[2]); q.rotation.y = f[4] || 0;
        if (k === 'counter') { const cw = R.t === 'tavern' ? 7 : 4; P(q, 'box', wood, cw, 1.05, 0.8, 0, 0.52, 0); P(q, 'box', dark, cw + 0.2, 0.1, 1.0, 0, 1.1, 0); if (R.t === 'tavern') { for (let i = -2; i <= 2; i++) P(q, 'cyl', mat(0xc9a03a, { m: 0.6, r: 0.4 }), 0.1, 0.22, 0.1, i * 1.2 + 0.3, 1.26, 0.1); P(q, 'sph', mat(0xd8a050, { r: 0.8 }), 0.3, 0.2, 0.22, -2.6, 1.3, 0); P(q, 'cyl', mat(0xf4ead8), 0.32, 0.04, 0.32, 2.7, 1.17, 0); P(q, 'sph', mat(0xa0522d, { r: 0.7 }), 0.22, 0.14, 0.18, 2.7, 1.28, 0); } else { P(q, 'box', mat(cloth[0], { r: 0.95 }), 0.9, 0.12, 0.6, -1.1, 1.2, 0); P(q, 'box', mat(cloth[1], { r: 0.95 }), 0.9, 0.12, 0.6, 0.1, 1.2, 0); P(q, 'cyl', mat(0xd8d8e0, { m: 0.8, r: 0.3 }), 0.03, 0.5, 0.03, 1.3, 1.18, 0, 0, 0, 1.3); } }
        else if (k === 'shelf') { P(q, 'box', dark, 6.5, 0.1, 0.4, 0, 1.6, 0); P(q, 'box', dark, 6.5, 0.1, 0.4, 0, 2.3, 0); for (let i = 0; i < 11; i++) { const c = [0x7be06a, 0xc0392b, 0xd8b040, 0x4ad0ff, 0x8a5a2a][i % 5]; P(q, 'cyl', mat(c, { r: 0.15, o: 0.9 }), 0.09, 0.3, 0.09, -2.9 + i * 0.58, 1.8 + (i % 2) * 0.7, 0).castShadow = false; } for (let i = 0; i < 3; i++) P(q, 'cyl', wood, 0.3, 0.5, 0.3, -2.2 + i * 2.2, 2.6 + 0.25, 0, 0, 0, Math.PI / 2); }
        else if (k === 'shelf2') { P(q, 'box', dark, 2.4, 0.1, 0.36, 0, 1.7, 0); for (let i = 0; i < 4; i++) P(q, 'box', mat(cloth[i], { r: 0.9 }), 0.14, 0.4, 0.28, -0.8 + i * 0.22, 1.95, 0, 0, 0, i === 3 ? 0.3 : 0); P(q, 'sph', mat(0xb06a3a, { r: 0.6 }), 0.18, 0.22, 0.18, 0.7, 1.95, 0); }
        else if (k === 'table') { P(q, 'cyl', wood, 0.85, 0.1, 0.85, 0, 0.85, 0); P(q, 'cyl6', dark, 0.12, 0.85, 0.12, 0, 0.42, 0); P(q, 'cyl', dark, 0.4, 0.06, 0.4, 0, 0.03, 0); for (let i = 0; i < 3; i++) { const a = i * 2.09 + f[1]; P(q, 'cyl', wood, 0.26, 0.5, 0.26, Math.cos(a) * 1.3, 0.25, Math.sin(a) * 1.3); } P(q, 'cyl', mat(0xc9a03a, { m: 0.6, r: 0.4 }), 0.09, 0.2, 0.09, 0.3, 1.0, 0.1); P(q, 'cyl', mat(0xf4ead8), 0.24, 0.03, 0.24, -0.25, 0.92, -0.15); P(q, 'cyl', mat(0xf4ead8), 0.05, 0.22, 0.05, 0, 1.0, -0.4); P(q, 'cone', fire, 0.05, 0.14, 0.05, 0, 1.18, -0.4).castShadow = false; }
        else if (k === 'fire') { P(q, 'box', stone, 2.2, 2.0, 0.9, 0, 1.0, 0); P(q, 'box', stone, 1.4, 1.6, 0.7, 0, 2.7, 0); P(q, 'box', mat(0x14100c), 1.4, 1.1, 0.3, 0, 0.6, 0.35); P(q, 'cone6', fire, 0.4, 0.9, 0.3, 0, 0.5, 0.42).castShadow = false; P(q, 'cone6', mat(0xffe06a, { e: 0xffb02a, ei: 3 }), 0.22, 0.6, 0.2, 0.15, 0.4, 0.46).castShadow = false; for (const sx of [-1, 1]) P(q, 'cyl6', wood, 0.1, 0.9, 0.1, sx * 0.2, 0.12, 0.45, 0, 0, Math.PI / 2 + sx * 0.3); }
        else if (k === 'barrel') { P(q, 'cyl', wood, 0.55, 1.1, 0.55, 0, 0.55, 0); for (const y of [0.25, 0.85]) P(q, 'cyl', mat(0x3a3a40, { m: 0.8, r: 0.4 }), 0.57, 0.07, 0.57, 0, y, 0); }
        else if (k === 'rug') { N(P(q, 'box', mat(R.t === 'tavern' ? 0x8a2a2a : R.t === 'tailor' ? 0x6a2a8a : 0x2a5a8a, { r: 1 }), R.t === 'tavern' ? 5 : 3.4, 0.03, 2.2, 0, 0.02, 0)); N(P(q, 'box', mat(0xd8b040, { r: 1 }), R.t === 'tavern' ? 4.6 : 3.0, 0.035, 1.8, 0, 0.02, 0)); N(P(q, 'box', mat(R.t === 'tavern' ? 0x8a2a2a : R.t === 'tailor' ? 0x6a2a8a : 0x2a5a8a, { r: 1 }), R.t === 'tavern' ? 4.3 : 2.7, 0.04, 1.5, 0, 0.02, 0)); }
        else if (k === 'manq') { const c = cloth[(Math.round(f[1] * 3) + R.id) % 6 & 7] || cloth[0]; P(q, 'cyl6', dark, 0.05, 1.0, 0.05, 0, 0.5, 0); P(q, 'cyl', dark, 0.3, 0.05, 0.3, 0, 0.03, 0); P(q, 'cyl', mat(c, { r: 0.9 }), 0.3, 0.75, 0.2, 0, 1.3, 0); P(q, 'cone', mat(c, { r: 0.9 }), 0.42, 0.7, 0.3, 0, 0.9, 0); P(q, 'sph', mat(0xe8d8c0), 0.14, 0.17, 0.14, 0, 1.86, 0); for (const sx of [-1, 1]) P(q, 'cyl', mat(c, { r: 0.9 }), 0.08, 0.6, 0.08, sx * 0.36, 1.35, 0, 0, 0, sx * 0.25); }
        else if (k === 'cloth') { P(q, 'box', dark, 3.0, 2.4, 0.5, 0, 1.2, 0); for (let i = 0; i < 12; i++) P(q, 'cyl', mat(cloth[i % 6], { r: 0.95 }), 0.14, 0.44, 0.14, -1.2 + (i % 6) * 0.48, 0.9 + Math.floor(i / 6) * 0.9, 0.1, Math.PI / 2); }
        else if (k === 'mirror') { P(q, 'box', mat(0xd8b040, { m: 0.8, r: 0.3 }), 1.3, 2.3, 0.1, 0, 1.4, 0); N(P(q, 'box', std({ color: 0xcfe4ff, roughness: 0.05, metalness: 0.95 }), 1.1, 2.1, 0.06, 0, 1.4, 0.05)); }
        else if (k === 'bed') { P(q, 'box', wood, 1.5, 0.45, 2.3, 0, 0.3, 0); P(q, 'box', mat(0xf4ead8, { r: 1 }), 1.4, 0.2, 2.2, 0, 0.6, 0); P(q, 'box', mat(cloth[R.id % 6], { r: 1 }), 1.42, 0.22, 1.4, 0, 0.62, 0.4); P(q, 'box', mat(0xffffff, { r: 1 }), 0.9, 0.16, 0.5, 0, 0.76, -0.8); P(q, 'box', dark, 1.6, 1.1, 0.14, 0, 0.6, -1.2); }
        else if (k === 'ped') { const sm = mat(0x6a6a88, { r: 0.9, f: 1 }), gw = mat(0x4ad0ff, { e: 0x4ad0ff, ei: 2.4 }); P(q, 'cyl', sm, 0.9, 0.3, 0.9, 0, 0.15, 0); P(q, 'cyl6', sm, 0.4, 1.0, 0.4, 0, 0.8, 0); P(q, 'box', sm, 1.1, 0.14, 0.9, 0, 1.37, 0, -0.3); P(q, 'box', mat(0x2a1a4a, { r: 0.7 }), 0.86, 0.12, 0.62, 0, 1.5, 0.02, -0.3); N(P(q, 'box', mat(0xf4ead8, { e: 0x9fe8ff, ei: 0.8 }), 0.8, 0.06, 0.56, 0, 1.57, 0.04, -0.3)); N(P(q, 'ico', gw, 0.14, 0.2, 0.14, 0, 2.4, 0)); for (const sx of [-1, 1]) { P(q, 'cyl6', dark, 0.06, 1.9, 0.06, sx * 1.6, 0.95, 0.2); N(P(q, 'cone6', gw, 0.12, 0.3, 0.12, sx * 1.6, 2.05, 0.2)); } }
        else if (k === 'bookc') { P(q, 'box', dark, 3.4, 2.9, 0.5, 0, 1.45, 0); for (let r2 = 0; r2 < 3; r2++) for (let i = 0; i < 9; i++) P(q, 'box', mat([0x8a2a2a, 0x2a4a8a, 0x2a6a3a, 0xd8b040, 0x5a2a7a][(i + r2 * 2) % 5], { r: 0.9 }), 0.22, 0.6 - (i % 3) * 0.08, 0.3, -1.3 + i * 0.32, 0.55 + r2 * 0.9, 0.16); }
        else if (k === 'globe') { P(q, 'cyl6', dark, 0.08, 1.1, 0.08, 0, 0.55, 0); P(q, 'cyl', dark, 0.4, 0.06, 0.4, 0, 0.03, 0); N(P(q, 'sph', mat(0x2a6ad8, { e: 0x4ad0ff, ei: 0.9, r: 0.3 }), 0.5, 0.5, 0.5, 0, 1.6, 0)); P(q, 'tor', mat(0xd8b040, { m: 0.8, r: 0.3 }), 0.62, 0.62, 0.4, 0, 1.6, 0, 0.5, 0, 0.3); }
        else if (k === 'cauld') { P(q, 'sph', mat(0x1a1a20, { m: 0.6, r: 0.5 }), 0.7, 0.55, 0.7, 0, 0.6, 0); N(P(q, 'cyl', mat(0xb04aff, { e: 0xb04aff, ei: 2 }), 0.56, 0.04, 0.56, 0, 0.98, 0)); for (let i = 0; i < 3; i++) P(q, 'cyl6', dark, 0.06, 0.4, 0.06, Math.cos(i * 2.09) * 0.5, 0.2, Math.sin(i * 2.09) * 0.5); }
        else if (k === 'ward') { P(q, 'box', wood, 1.5, 2.5, 0.7, 0, 1.25, 0); P(q, 'box', dark, 0.04, 2.3, 0.02, 0, 1.25, 0.36); for (const sx of [-1, 1]) P(q, 'sph', mat(0xd8b040, { m: 0.8, r: 0.3 }), 0.05, 0.05, 0.05, sx * 0.12, 1.3, 0.38); }
      }
      optimize(g);
    }
  }
  /* ================= врата между мирами ================= */
  function buildGates() {
    for (const gt of GATES) {
      const g = G(scene, gt.x, terrainH(gt.x, gt.z), gt.z), gb = gt.w || gt.back, sak = gb === 5, c = [0, 0, 0, 0, 0, 0xff8fc0, 0x9a4aff, 0x2ad0b0, 0xffe08a, 0xff2a6a, 0x8ad8ff, 0xffa040, 0x4af0e0][gb];
      const st = new T.Mesh(geo('disc'), mat([0, 0, 0, 0, 0, 0xc8c2b4, 0x545068, 0x3a5a58, 0xe8e4dc, 0x3a2030, 0x6a6480, 0x7a6a58, 0x4a8a8a][gb], { r: 0.95 })); st.scale.set(6.5, 1, 6.5); st.position.y = 0.07; st.receiveShadow = true; st.userData.keep = 1; g.add(st);
      if (sak) { const red = mat(0xb02a22, { r: 0.75 }), blk = mat(0x1a1a20, { r: 0.7 }); for (const sx of [-1, 1]) { P(g, 'cyl', red, 0.4, 7.4, 0.4, sx * 3.2, 3.7, 0); P(g, 'cyl', blk, 0.5, 0.7, 0.5, sx * 3.2, 0.35, 0); } P(g, 'box', red, 8.2, 0.5, 0.7, 0, 6.0, 0); P(g, 'box', red, 9.8, 0.6, 0.8, 0, 7.4, 0); P(g, 'box', blk, 10.4, 0.3, 1.0, 0, 7.85, 0); P(g, 'box', red, 0.5, 1.1, 0.5, 0, 6.7, 0); }
      else { const bk = mat([0, 0, 0, 0, 0, 0, 0x4a4660, 0x3a5a58, 0xf2efe6, 0x2a1420, 0xb8b0d0, 0xb8863a, 0xe8d8b8][gb], { r: 0.85, f: gb !== 8 }); for (const sx of [-1, 1]) { P(g, 'box', bk, 1.3, 8, 1.3, sx * 3.2, 4, 0); P(g, 'cone4', bk, 1.0, 3, 1.0, sx * 3.2, 9.5, 0, 0, 0.785, 0); P(g, 'cone6', mat(c, { e: c, ei: 2.4 }), 0.3, 0.9, 0.3, sx * 3.2, 11.3, 0).castShadow = false; } P(g, 'box', bk, 7.6, 1.2, 1.3, 0, 7.6, 0); P(g, 'cone4', bk, 1.3, 2.4, 1.0, 0, 9.4, 0, 0, 0.785, 0); }
      const pm = new T.Mesh(new T.CircleGeometry(1, 28), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(1.5), transparent: true, opacity: 0.8, side: T.DoubleSide, depthWrite: false })); pm.scale.set(2.7, sak ? 2.9 : 3.5, 1); pm.position.set(0, sak ? 2.9 : 3.6, 0); pm.userData.keep = 1; g.add(pm);
      const arms = G(g, 0, sak ? 2.9 : 3.6, 0.1); arms.userData.sp = 0.9; for (let i = 0; i < 4; i++) { const a = i * 1.571; P(arms, 'box', mat(0xffffff, { e: 0xffffff, ei: 2 }), 0.18, 2.0, 0.04, Math.cos(a) * 1.1, Math.sin(a) * 1.1, 0, 0, 0, a + 0.9).castShadow = false; } SPIN.push(arms);
      optimize(g);
    }
  }
  /* ================= особые места: логова боссов ================= */
  const SPIN = [];
  function buildLandmarks() {
    const em = (c, i) => mat(c, { e: c, ei: i || 2 }), rock = mat(0x6a6a70, { r: 0.95, f: 1 }), wood = mat(0x5a3f26, { r: 0.9 }), dark = mat(0x3a3644, { r: 0.8, f: 1 });
    const ring = (g, n, r, fn, off) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + (off || 0); fn(Math.cos(a) * r, Math.sin(a) * r, a, i); } };
    for (const L of LANDMARKS) {
      const g = G(scene, L.x, terrainH(L.x, L.z), L.z), R = L.r;
      if (L.id === 'glade') {
        const cap = mat(0xc0392b, { r: 0.6 }), st = mat(0xf0e8d8, { r: 0.8 }), goo = std({ color: 0x4fd04a, roughness: 0.1, transparent: true, opacity: 0.7, depthWrite: false });
        ring(g, 9, R - 2, (x, z, a, i) => { const h = 1.6 + (i % 3) * 0.9; P(g, 'cyl', st, 0.28 + (i % 2) * 0.1, h, 0.28 + (i % 2) * 0.1, x, h / 2, z); P(g, 'hsph', i % 2 ? cap : mat(0x8a4ab0, { r: 0.6 }), 1.1 + (i % 3) * 0.35, 0.7, 1.1 + (i % 3) * 0.35, x, h, z); for (let k = 0; k < 4; k++) P(g, 'sph', st, 0.12, 0.06, 0.12, x + Math.cos(k * 1.6 + i) * 0.6, h + 0.48, z + Math.sin(k * 1.6 + i) * 0.6).castShadow = false; });
        for (let i = 0; i < 7; i++) { const a = i * 2.4, d = 2 + (i % 4) * 2.4, m = new T.Mesh(geo('disc'), goo); m.scale.set(1.4 + (i % 3) * 0.7, 1, 1.1 + (i % 2) * 0.8); m.position.set(Math.cos(a) * d, 0.07, Math.sin(a) * d); m.userData.keep = 1; g.add(m); }
        ring(g, 5, R * 0.55, (x, z, a, i) => P(g, 'ico1', rock, 0.7, 0.5, 0.7, x, 0.25, z, i, i * 2, 0), 0.6);
      } else if (L.id === 'camp') {
        ring(g, 34, R - 1, (x, z, a, i) => { if (Math.abs(a - 1.57) < 0.3) return; const h = 3 + (i % 3) * 0.4; P(g, 'cyl6', wood, 0.3, h, 0.3, x, h / 2, z); P(g, 'cone6', wood, 0.3, 0.7, 0.3, x, h + 0.35, z); });
        const tent = (x, z, c, ry) => { const t = G(g, x, 0, z); t.rotation.y = ry; P(t, 'cone4', mat(c, { r: 0.9, f: 1 }), 2.6, 3.0, 2.6, 0, 1.5, 0, 0, 0.785, 0); P(t, 'box', dark, 0.9, 1.5, 0.1, 0, 0.75, 1.72, -0.5); P(t, 'cyl6', wood, 0.06, 3.6, 0.06, 0, 1.8, 0); };
        tent(-7, -6, 0x8a3a2a, 0.6); tent(7, -6, 0x6a5a3a, -0.6); tent(0, -10.5, 0x4a3a5a, 0);
        ring(g, 8, 1.1, (x, z) => P(g, 'ico1', rock, 0.34, 0.26, 0.34, x, 0.13, z)); P(g, 'cone6', em(0xffb02a, 3), 0.55, 1.4, 0.55, 0, 0.75, 0).castShadow = false; P(g, 'cone6', em(0xff5a10, 3), 0.8, 0.9, 0.8, 0, 0.45, 0).castShadow = false;
        for (const sx of [-1, 1]) { P(g, 'cyl6', wood, 0.09, 5.2, 0.09, sx * 4.2, 2.6, R - 1.4); P(g, 'box', mat(0xa02020, { r: 0.9, ds: 1 }), 1.3, 1.9, 0.05, sx * 4.2 - sx * 0.7, 4.1, R - 1.4); P(g, 'ico', mat(0xf4ead8), 0.24, 0.26, 0.24, sx * 4.2, 5.35, R - 1.4); }
        for (let i = 0; i < 5; i++) P(g, 'cyl', wood, 0.55, 0.9, 0.55, -4 + i * 1.3, 0.45, 6 + (i % 2) * 1.1);
      } else if (L.id === 'pyramid') {
        const sand = mat(0xd8b878, { r: 0.95 }), sand2 = mat(0xb89454, { r: 0.95 }), gold = mat(0xffd24a, { m: 0.85, r: 0.3 });
        for (let i = 0; i < 7; i++) { const w = 17 - i * 2.3; P(g, 'box', i % 2 ? sand2 : sand, w, 2.2, w, 0, 1.1 + i * 2.2, -24); } P(g, 'cone4', gold, 1.9, 2.4, 1.9, 0, 16.6, -24, 0, 0.785, 0);
        P(g, 'box', dark, 3.0, 4.2, 0.6, 0, 2.1, -15.3); P(g, 'box', sand2, 4.2, 0.7, 1.2, 0, 4.5, -15.4); for (const sx of [-1, 1]) P(g, 'box', sand2, 0.7, 4.4, 1.2, sx * 1.9, 2.2, -15.4);
        const fl = new T.Mesh(geo('disc'), mat(0xc8a868, { r: 1 })); fl.scale.set(R - 2, 1, R - 2); fl.position.y = 0.06; fl.receiveShadow = true; fl.userData.keep = 1; g.add(fl);
        ring(g, 6, R - 3, (x, z, a, i) => { if (z < -R * 0.6) return; P(g, 'box', sand, 0.95, 6.5, 0.95, x, 3.25, z, 0, a, 0); P(g, 'cone4', gold, 0.72, 1.2, 0.72, x, 7.1, z, 0, a + 0.785, 0); }, 0.52);
        for (const sx of [-1, 1]) { P(g, 'cyl', sand2, 0.6, 1.1, 0.6, sx * 3.6, 0.55, -12); P(g, 'cone6', em(0x3affc0, 3), 0.4, 1.1, 0.4, sx * 3.6, 1.6, -12).castShadow = false; }
      } else if (L.id === 'citadel') {
        const ice = std({ color: 0xbfe8ff, roughness: 0.12, metalness: 0.1, emissive: new T.Color(0x3a7ad8), emissiveIntensity: 0.35, flatShading: true }), snow = mat(0xeef6ff, { r: 0.9 });
        const fl = new T.Mesh(geo('disc'), std({ color: 0xa8d8f8, roughness: 0.08, metalness: 0.2 })); fl.scale.set(R - 2, 1, R - 2); fl.position.y = 0.07; fl.userData.keep = 1; g.add(fl);
        ring(g, 14, R - 1.5, (x, z, a, i) => { if (Math.abs(a - 1.57) < 0.35) return; const h = 4 + (i % 4) * 2.2; P(g, 'cone6', ice, 1.0 + (i % 3) * 0.3, h, 1.0 + (i % 3) * 0.3, x, h / 2, z, (i % 3 - 1) * 0.12, a, (i % 2 - 0.5) * 0.2); P(g, 'cone6', ice, 0.5, h * 0.55, 0.5, x * 0.9 + 1, h * 0.27, z * 0.9 - 1, 0.2, a, -0.25); });
        P(g, 'box', ice, 5, 1.2, 4, 0, 0.6, -9); P(g, 'box', ice, 2.4, 4.2, 0.9, 0, 3.2, -10.4); for (const sx of [-1, 1]) { P(g, 'cone6', ice, 0.7, 6.5, 0.7, sx * 2.7, 3.25, -10.4); P(g, 'cone6', ice, 0.5, 9, 0.5, sx * 5.2, 4.5, -11.5, 0, 0, sx * -0.12); }
        for (let i = 0; i < 6; i++) P(g, 'sph', snow, 1.6, 0.6, 1.4, Math.cos(i * 1.1) * (R - 4), 0.2, Math.sin(i * 1.1) * (R - 4)).castShadow = false;
      } else if (L.id === 'altar') {
        const lava = em(0xff4a10, 2.6), fl = new T.Mesh(geo('disc'), mat(0x4a3838, { r: 0.95 })); fl.scale.set(R - 2, 1, R - 2); fl.position.y = 0.06; fl.userData.keep = 1; g.add(fl);
        ring(g, 8, R - 3, (x, z, a, i) => { P(g, 'box', dark, 1.3, 7 + (i % 2) * 2, 1.3, x, 3.5 + (i % 2), z, 0, a, (i % 2 - 0.5) * 0.1); P(g, 'box', lava, 0.3, 2.4, 0.08, x - Math.cos(a) * 0.68, 3.2, z - Math.sin(a) * 0.68, 0, -a + 1.57, 0).castShadow = false; P(g, 'cone4', dark, 0.95, 1.6, 0.95, x, 7.8 + (i % 2) * 2, z, 0, a + 0.785, 0); });
        P(g, 'box', dark, 5.4, 0.6, 3.4, 0, 0.3, -6); P(g, 'box', dark, 4.2, 1.1, 2.4, 0, 1.15, -6); P(g, 'box', lava, 3.6, 0.1, 1.8, 0, 1.74, -6).castShadow = false;
        ring(g, 5, 5.5, (x, z, a) => P(g, 'box', lava, 0.22, 0.06, R * 0.9, x * 0.5, 0.1, z * 0.5, 0, -a + 1.57, 0).castShadow = false, 0.3);
        for (const sx of [-1, 1]) { P(g, 'cyl6', dark, 0.4, 2.2, 0.4, sx * 3.6, 1.1, -6); P(g, 'cone6', em(0xff7a20, 3), 0.42, 1.2, 0.42, sx * 3.6, 2.8, -6).castShadow = false; for (let k = 0; k < 4; k++) P(g, 'ico', mat(0xe9e4d2), 0.26, 0.24, 0.26, sx * (6 + (k % 2) * 0.5), 0.14 + (k > 1 ? 0.36 : 0), -2 + (k % 2) * 0.45); }
      } else if (L.id === 'rift' && !L.leg) {
        const vio = em(0xb04aff, 2.4), fl = new T.Mesh(geo('disc'), mat(0x3a2c58, { r: 0.9 })); fl.scale.set(R - 1, 1, R - 1); fl.position.y = 0.06; fl.userData.keep = 1; g.add(fl);
        const pt = G(g, 0, 6.2, -11); pt.userData.keep = 1; P(pt, 'tor', dark, 5.6, 5.6, 7, 0, 0, 0); const sw = new T.Mesh(geo('disc'), new T.MeshBasicMaterial({ color: new T.Color(0x7a2ae0).multiplyScalar(1.8), transparent: true, opacity: 0.85, side: T.DoubleSide, depthWrite: false })); sw.rotation.x = Math.PI / 2; sw.scale.set(5.1, 1, 5.1); sw.userData.keep = 1; pt.add(sw);
        const arms = G(pt, 0, 0, 0.12); arms.userData.sp = 0.7; for (let i = 0; i < 5; i++) { const a = i * 1.257; P(arms, 'box', vio, 0.34, 4.4, 0.05, Math.cos(a) * 2.2, Math.sin(a) * 2.2, 0, 0, 0, a + 0.9).castShadow = false; } P(arms, 'sph', em(0xffffff, 3), 0.7, 0.7, 0.2, 0, 0, 0).castShadow = false; SPIN.push(arms);
        ring(g, 10, R - 2.5, (x, z, a, i) => { if (z < -R * 0.45) return; const h = 2.5 + (i % 3) * 1.6; P(g, 'cone6', i % 2 ? vio : dark, 0.7, h, 0.7, x, h / 2, z, (i % 3 - 1) * 0.22, a, (i % 2 - 0.5) * 0.4).castShadow = i % 2 === 0; });
        ring(g, 7, 8, (x, z, a, i) => P(g, 'ico1', dark, 0.9 + (i % 3) * 0.4, 0.7, 0.9, x, 5 + (i % 4) * 1.7, z - 6, i, i * 2, i * 3), 0.4);
        ring(g, 6, 6, (x, z, a) => P(g, 'box', vio, 0.2, 0.06, R * 0.8, x * 0.5, 0.11, z * 0.5, 0, -a + 1.57, 0).castShadow = false, 0.2);
      }
      else if (L.id === 'shrine' || L.id === 'grove' || L.id === 'pagoda' || L.id === 'crypt' || L.id === 'swamp' || L.id === 'castle') {
        const red = mat(0xb02a22, { r: 0.75 }), blk = mat(0x1a1a20, { r: 0.7 }), sto = mat(0xa8a8a4, { r: 0.95, f: 1 }), wht = mat(0xf2ead8, { r: 0.9 }), rf = mat(0x2a3a4a, { r: 0.7, f: 1 }), lan = em(0xffd89a, 2.2), vio = em(0xb04aff, 2.4), grn = em(0x7be06a, 2.2), bld = em(0xff2a3a, 1.8);
        const disc = (c, r, y) => { const fl = new T.Mesh(geo('disc'), mat(c, { r: 0.95 })); fl.scale.set(r, 1, r); fl.position.y = y || 0.06; fl.receiveShadow = true; fl.userData.keep = 1; g.add(fl); };
        const torii = (x, z, k, ry) => { const t = G(g, x, 0, z); t.rotation.y = ry || 0; for (const sx of [-1, 1]) { P(t, 'cyl', red, 0.26 * k, 5 * k, 0.26 * k, sx * 2.4 * k, 2.5 * k, 0); P(t, 'cyl', blk, 0.32 * k, 0.5 * k, 0.32 * k, sx * 2.4 * k, 0.25 * k, 0); } P(t, 'box', red, 6.2 * k, 0.36 * k, 0.5 * k, 0, 4.1 * k, 0); P(t, 'box', red, 7.4 * k, 0.42 * k, 0.6 * k, 0, 5.1 * k, 0); P(t, 'box', blk, 7.9 * k, 0.22 * k, 0.8 * k, 0, 5.42 * k, 0); P(t, 'box', red, 0.4 * k, 0.9 * k, 0.4 * k, 0, 4.6 * k, 0); };
        const lant = (x, z) => { P(g, 'cyl6', sto, 0.22, 1.2, 0.22, x, 0.6, z); P(g, 'box', sto, 0.7, 0.14, 0.7, x, 1.25, z); P(g, 'box', lan, 0.4, 0.4, 0.4, x, 1.52, z).castShadow = false; P(g, 'cone4', sto, 0.6, 0.36, 0.6, x, 1.9, z, 0, 0.785, 0); };
        if (L.id === 'shrine') {
          disc(0xc8c2b4, R - 2); for (let i = 0; i < 3; i++) torii(0, R - 3 - i * 5.4, 0.6); for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) lant(sx * 4.4, R - 5 - i * 4.6);
          const b = G(g, 0, 0, -9); P(b, 'box', sto, 9, 1, 6.5, 0, 0.5, 0); P(b, 'box', wht, 7, 2.8, 4.6, 0, 2.4, 0); P(b, 'cone4', rf, 6.6, 2.0, 5.0, 0, 4.8, 0, 0, 0.785, 0); P(b, 'box', wht, 3.6, 1.4, 2.6, 0, 6.2, 0); P(b, 'cone4', rf, 3.8, 1.6, 3.0, 0, 7.6, 0, 0, 0.785, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) P(b, 'cyl', red, 0.22, 2.8, 0.22, sx * 3.6, 2.4, sz * 2.4); P(b, 'box', blk, 1.8, 2.2, 0.2, 0, 2.1, 2.35); P(b, 'box', red, 5, 0.3, 1.6, 0, 1.15, 3.6);
          for (const sx of [-1, 1]) { const f = G(g, sx * 4.2, 0, -3.5); P(f, 'box', sto, 1.3, 0.9, 1.3, 0, 0.45, 0); P(f, 'sph', wht, 0.5, 0.75, 0.45, 0, 1.6, 0); P(f, 'sph', wht, 0.34, 0.34, 0.4, 0, 2.5, 0.12); for (const ex of [-1, 1]) P(f, 'cone4', wht, 0.12, 0.34, 0.08, ex * 0.2, 2.95, 0.05); P(f, 'cone', wht, 0.14, 0.9, 0.14, 0, 1.5, -0.6, -2.2); P(f, 'box', red, 0.6, 0.12, 0.3, 0, 2.2, 0.3); }
          ring(g, 7, R - 3, (x, z, a) => { if (z > R * 0.4) return; P(g, 'cyl', mat(0x4a3430), 0.3, 2.4, 0.3, x, 1.2, z); P(g, 'ico1', mat(0xffb7d5, { r: 0.9 }), 2.0, 1.4, 2.0, x, 3.6, z).castShadow = true; P(g, 'ico1', mat(0xffd0e4, { r: 0.9 }), 1.3, 1.0, 1.3, x + 1, 4.4, z + 0.4); }, 0.3);
        } else if (L.id === 'grove') {
          disc(0x6a5a3a, R - 3); const bam = mat(0x6aa84a, { r: 0.6 }), bl = mat(0x5a9a3a, { r: 0.9, f: 1 });
          ring(g, 54, R - 1.5, (x, z, a, i) => { if (Math.abs(a - 1.57) < 0.3) return; const h = 7 + (i % 5) * 1.1, o = (i % 3) * 0.9; P(g, 'cyl', bam, 0.13, h, 0.13, x * (1 - o * 0.04), h / 2, z * (1 - o * 0.04), (i % 3 - 1) * 0.05, 0, (i % 2 - 0.5) * 0.08); if (i % 2) P(g, 'ico', bl, 1.0, 0.7, 1.0, x * (1 - o * 0.04), h - 0.4, z * (1 - o * 0.04)).castShadow = false; });
          for (let i = 0; i < 3; i++) { const d2 = G(g, -6 + i * 6, 0, -9 + Math.abs(i - 1) * 1.5); P(d2, 'cyl', red, 1.1, 1.3, 1.1, 0, 1.4, 0, Math.PI / 2 - 0.25); P(d2, 'cyl', wht, 1.0, 0.06, 1.0, 0, 1.56, 0.66, Math.PI / 2 - 0.25); for (const sx of [-1, 1]) P(d2, 'box', blk, 0.2, 1.6, 0.2, sx * 1.0, 0.8, 0); }
          for (const sx of [-1, 1]) { P(g, 'cyl6', mat(0x4a3220), 0.1, 6, 0.1, sx * 5, 3, R - 4); P(g, 'box', mat(0xb02a22, { ds: 1 }), 1.2, 3, 0.05, sx * 5 + 0.7, 4.2, R - 4); lant(sx * 3, 4); }
          ring(g, 6, 9, (x, z, a, i) => P(g, 'ico1', sto, 1.0 + (i % 2) * 0.5, 0.8, 1.0, x, 0.35, z, i, i * 2, 0), 0.9);
        } else if (L.id === 'pagoda') {
          disc(0xb8b0a0, R - 2); const b = G(g, 0, 0, -13); P(b, 'box', sto, 12, 1.2, 10, 0, 0.6, 0);
          for (let i = 0; i < 5; i++) { const w2 = 8.4 - i * 1.4, y = 1.2 + i * 3.1; P(b, 'box', i % 2 ? red : wht, w2, 2.2, w2 * 0.8, 0, y + 1.1, 0); P(b, 'cone4', rf, w2 * 1.05, 1.2, w2 * 0.86, 0, y + 2.75, 0, 0, 0.785, 0); for (const sx of [-1, 1]) P(b, 'box', lan, 0.5, 0.7, 0.08, sx * w2 * 0.25, y + 1.2, w2 * 0.4 + 0.03).castShadow = false; } P(b, 'cyl6', mat(0xd8b040, { m: 0.8, r: 0.3 }), 0.1, 2.6, 0.1, 0, 18.2, 0); P(b, 'box', blk, 2.2, 2.0, 0.2, 0, 2.2, 3.4);
          ring(g, 22, R - 1, (x, z, a, i) => { if (Math.abs(a - 1.57) < 0.42 || z < -R * 0.55) return; P(g, 'box', wht, 4.4, 2.6, 0.7, x, 1.3, z, 0, -a + 1.57, 0); P(g, 'box', rf, 4.6, 0.4, 1.2, x, 2.8, z, 0, -a + 1.57, 0); });
          torii(0, R - 1.5, 1.15); for (const sx of [-1, 1]) { lant(sx * 5, 7); lant(sx * 5, 0); for (let k = 0; k < 2; k++) { P(g, 'cyl6', mat(0x4a3220), 0.09, 5, 0.09, sx * (7 + k * 2.4), 2.5, -4); P(g, 'box', mat(k ? 0x1a1a22 : 0xb02a22, { ds: 1 }), 1.0, 3.2, 0.05, sx * (7 + k * 2.4) + 0.6, 3.3, -4); } }
        } else if (L.id === 'crypt') {
          disc(0x5e5a72, R - 2); const bone = mat(0xe9e4d2, { r: 0.8 }), gs = mat(0x5a5866, { r: 0.95, f: 1 });
          ring(g, 16, R - 3, (x, z, a, i) => { if (Math.abs(a - 1.57) < 0.3) return; P(g, 'box', gs, 0.9, 1.3 + (i % 3) * 0.3, 0.2, x, 0.7, z, -0.08, -a + 1.57, (i % 2 - 0.5) * 0.2); P(g, 'box', mat(0x2a2630), 1.1, 0.14, 1.8, x * 0.9, 0.06, z * 0.9, 0, -a + 1.57, 0); });
          const b = G(g, 0, 0, -10); P(b, 'box', gs, 8, 0.8, 6, 0, 0.4, 0); P(b, 'box', gs, 6, 3.4, 4.2, 0, 2.5, 0); P(b, 'cone4', mat(0x2a2836, { f: 1 }), 5.4, 2.2, 4.0, 0, 5.3, 0, 0, 0.785, 0); for (const sx of [-1, 1]) for (const k of [0, 1]) P(b, 'cyl', gs, 0.3, 3.4, 0.3, sx * (1.4 + k * 1.5), 2.5, 2.5); P(b, 'box', mat(0x0a0810), 1.6, 2.4, 0.2, 0, 2.0, 2.15); P(b, 'box', grn, 0.5, 0.5, 0.06, 0, 4.2, 2.14).castShadow = false;
          for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.4, d2 = 4 + (i % 4) * 2.2, x = Math.cos(a) * d2, z = Math.sin(a) * d2 * 0.8 + 2; P(g, 'ico', bone, 0.3, 0.26, 0.3, x, 0.18, z); P(g, 'cyl6', bone, 0.06, 0.9, 0.06, x + 0.5, 0.08, z + 0.2, 0, i, Math.PI / 2); if (i % 3 === 0) P(g, 'cone', bone, 0.1, 1.6, 0.1, x - 0.4, 0.5, z - 0.5, 0, 0, 0.9); }
          for (const sx of [-1, 1]) { P(g, 'cyl6', gs, 0.3, 2.4, 0.3, sx * 4.4, 1.2, -5.5); P(g, 'cone6', grn, 0.34, 1.0, 0.34, sx * 4.4, 2.9, -5.5).castShadow = false; }
        } else if (L.id === 'swamp') {
          disc(0x4a3640, R - 2); const dw = mat(0x3a2c30, { r: 1 });
          for (let i = 0; i < 9; i++) { const a = i * 0.72, d2 = 3 + (i % 4) * 3.1, m = new T.Mesh(geo('disc'), std({ color: 0x8a0a1a, roughness: 0.06, metalness: 0.3, transparent: true, opacity: 0.82, depthWrite: false, emissive: new T.Color(0x3a0008), emissiveIntensity: 1 })); m.scale.set(2.2 + (i % 3) * 1.2, 1, 1.6 + (i % 2) * 1.4); m.position.set(Math.cos(a) * d2, 0.09, Math.sin(a) * d2); m.userData.keep = 1; g.add(m); }
          ring(g, 11, R - 2.5, (x, z, a, i) => { if (Math.abs(a - 1.57) < 0.3) return; const h = 4 + (i % 3) * 1.5; P(g, 'cyl', dw, 0.3, h, 0.42, x, h / 2, z, (i % 3 - 1) * 0.16, 0, (i % 2 - 0.5) * 0.3); P(g, 'cyl', dw, 0.12, h * 0.6, 0.16, x + 0.9, h * 0.8, z, 0, 0, -0.9); P(g, 'cyl', dw, 0.1, h * 0.5, 0.14, x - 0.8, h * 0.75, z + 0.3, 0.3, 0, 1.0); });
          for (const sx of [-1, 1]) { P(g, 'box', rock, 1.2, 5, 1.2, sx * 3.4, 2.5, -9); P(g, 'cone6', bld, 0.3, 0.8, 0.3, sx * 6, 1.6, -3).castShadow = false; P(g, 'cyl6', rock, 0.3, 1.2, 0.3, sx * 6, 0.6, -3); } P(g, 'box', rock, 8, 1.1, 1.3, 0, 5.4, -9); P(g, 'box', rock, 4, 0.6, 3, 0, 0.3, -9.6); P(g, 'box', mat(0x5a0a1a, { r: 0.6 }), 1.6, 2.6, 0.9, 0, 1.9, -9.9); P(g, 'box', mat(0xd8b040, { m: 0.8, r: 0.3 }), 1.8, 0.3, 1.0, 0, 3.3, -9.9);
          ring(g, 5, 7, (x, z, a, i) => P(g, 'sph', bld, 0.22, 0.22, 0.22, x, 2.4 + (i % 3) * 0.8, z).castShadow = false, 0.5);
        } else {
          disc(0x545068, R - 2); const bk = mat(0x4a4660, { r: 0.85, f: 1 }), bk2 = mat(0x2e2a40, { r: 0.8, f: 1 });
          const b = G(g, 0, 0, -15); P(b, 'box', bk, 26, 9, 3, 0, 4.5, 0); for (let i = -6; i <= 6; i++) P(b, 'box', bk, 1.2, 1.2, 3.2, i * 2, 9.6, 0); for (const sx of [-1, 1]) { P(b, 'cyl', bk, 2.6, 16, 2.6, sx * 12, 8, 0.5); P(b, 'cone', bk2, 3.2, 6, 3.2, sx * 12, 19, 0.5); P(b, 'cyl', bk, 1.6, 12, 1.6, sx * 5.5, 6, 1.2); P(b, 'cone', bk2, 2.0, 4.4, 2.0, sx * 5.5, 14.2, 1.2); for (let k = 0; k < 3; k++) P(b, 'box', vio, 0.5, 1.2, 0.1, sx * 12, 5 + k * 3.4, 3.1).castShadow = false; P(b, 'box', vio, 0.5, 1.0, 0.1, sx * 5.5, 8, 2.82).castShadow = false; }
          P(b, 'box', bk, 6, 14, 5, 0, 7, -1); P(b, 'cone4', bk2, 5, 7, 4.4, 0, 17.5, -1, 0, 0.785, 0); P(b, 'box', mat(0x0a0810), 3.4, 5, 0.3, 0, 2.5, 1.6); P(b, 'box', vio, 1.2, 1.8, 0.1, 0, 10, 1.55).castShadow = false;
          P(g, 'box', bk, 6, 0.5, 5, 0, 0.25, -9.5); P(g, 'box', bk, 4.4, 0.5, 3.4, 0, 0.75, -10); P(g, 'box', bk2, 2.0, 4.2, 0.6, 0, 3.1, -11.2); P(g, 'box', mat(0x5a1a8a, { r: 0.6 }), 1.6, 1.0, 1.4, 0, 1.5, -10.4); for (const sx of [-1, 1]) P(g, 'cone4', bk2, 0.36, 1.6, 0.36, sx * 0.9, 5.9, -11.2);
          ring(g, 10, R - 2.5, (x, z, a, i) => { if (z < -R * 0.4 || Math.abs(a - 1.57) < 0.3) return; P(g, 'box', bk, 1.3, 6 + (i % 2) * 2, 1.3, x, 3 + (i % 2), z, 0, a, 0); P(g, 'cone6', vio, 0.36, 1.0, 0.36, x, 6.8 + (i % 2) * 2, z).castShadow = false; });
          ring(g, 6, 7, (x, z, a) => P(g, 'box', vio, 0.2, 0.06, R * 0.8, x * 0.5, 0.1, z * 0.5, 0, -a + 1.57, 0).castShadow = false, 0.2);
        }
      }
      else if (L.gen) {
        const TH = { sporepit: [0x2a5a58, 0x4ad0c0, 0x8a4ab0, 'hsph', 'pool'], serpent: [0x24484a, 0xd8ff8a, 0x1a6a5a, 'cone6', 'pool'], elder: [0x2a4a48, 0x7dffb0, 0x6a4a8a, 'hsph', 'tree'], aviary: [0xc8c0a4, 0xffd24a, 0xb89a5a, 'cyl', 'nest'], stormspire: [0xa8b0c8, 0x9fe8ff, 0x7a8ab8, 'cone6', 'spire'], sanctum: [0xcfc8b4, 0xffd24a, 0xf2efe6, 'cyl', 'altar'], nightthrone: [0x4a2038, 0xff2a6a, 0x3a1830, 'cone6', 'throne'], hellgate: [0x3a2420, 0xff5a1a, 0x1e1416, 'cone6', 'hgate'], wtower: [0x3e3e5e, 0x4ad0ff, 0x4a4a72, 'cone6', 'tower'], coven: [0x2a3a2c, 0x7be06a, 0x3a2a4a, 'hsph', 'cauldron'], gorgon: [0xc8c2ae, 0xd8ff5a, 0xe8e4d8, 'cyl', 'statues'], observ: [0x7a7488, 0xffe08a, 0xd8d4e8, 'cyl', 'scope'], crater: [0x5a5868, 0x4ad0ff, 0x8a8698, 'cone6', 'comet'], eclipse: [0x6a6058, 0xffb040, 0x2a2420, 'cone6', 'sun'], worldend: [0x6a6080, 0xb08aff, 0x9a8ac8, 'cone6', 'rift'], workshop: [0x6a5a48, 0xffd24a, 0xb8863a, 'cyl', 'scope'], boiler: [0x5a4a40, 0xff6a1a, 0x8a5a2a, 'cyl', 'cauldron'], gearthrone: [0x6a5a4a, 0x4ad0ff, 0xc8923a, 'cone6', 'throne'], coremech: [0x5a5048, 0x4ad0ff, 0xb8863a, 'cyl', 'sun'], krakenpit: [0x2a5a64, 0xff8fd8, 0x6a2a5a, 'cone6', 'pool'], sirenreef: [0x3a6a6a, 0x7dffe0, 0xff6a8a, 'hsph', 'tree'], seathrone: [0xc8c0a0, 0xffd24a, 0xe8e0c8, 'cyl', 'altar'], abyss: [0x1e3a48, 0x7dffb0, 0x16303c, 'cone6', 'rift'] }[L.id];
        const fl = new T.Mesh(geo('disc'), mat(TH[0], { r: 0.95 })); fl.scale.set(R - 1.5, 1, R - 1.5); fl.position.y = 0.06; fl.receiveShadow = true; fl.userData.keep = 1; g.add(fl);
        const pm = mat(TH[2], { r: 0.85, f: TH[3] !== 'cyl' }), gl = em(TH[1], 2.4), shp = TH[3];
        ring(g, 12, R - 2.5, (x, z, a, i) => { if (Math.abs(a - 1.57) < 0.32 || (L.id === 'sanctum' && Math.abs(a + 1.57) < 0.5)) return; const h = 5 + (i % 3) * 2.2;
          if (shp === 'hsph') { P(g, 'cyl', mat(0xd8e8e0, { r: 0.8 }), 0.4, h, 0.4, x, h / 2, z); P(g, 'hsph', i % 2 ? gl : pm, 2.2 + (i % 3) * 0.5, 1.3, 2.2 + (i % 3) * 0.5, x, h - 0.2, z).castShadow = i % 2 === 0; }
          else if (shp === 'cyl') { P(g, 'cyl', pm, 0.7, h + 2, 0.7, x, (h + 2) / 2, z); P(g, 'box', pm, 1.9, 0.5, 1.9, x, h + 2.2, z); P(g, 'ico', gl, 0.5, 0.5, 0.5, x, h + 3.1, z).castShadow = false; }
          else { P(g, 'cone6', pm, 1.2, h + 2, 1.2, x, (h + 2) / 2, z, (i % 3 - 1) * 0.12, a, (i % 2 - 0.5) * 0.25); P(g, 'ico', gl, 0.34, 0.34, 0.34, x, h + 2.3, z).castShadow = false; } });
        { const gl2 = new T.MeshBasicMaterial({ color: new T.Color(TH[1]).multiplyScalar(0.8), transparent: true, opacity: 0.5, depthWrite: false }); for (const rr of [R * 0.34, R * 0.62]) { const t = new T.Mesh(new T.RingGeometry(rr - 0.14, rr + 0.14, 48), gl2); t.rotation.x = -Math.PI / 2; t.position.y = 0.1; t.userData.keep = 1; g.add(t); } }
        const ct = TH[4];
        if (ct === 'pool') { for (let i = 0; i < 7; i++) { const m = new T.Mesh(geo('disc'), std({ color: TH[1], roughness: 0.08, transparent: true, opacity: 0.6, depthWrite: false, emissive: new T.Color(TH[1]), emissiveIntensity: 0.6 })); m.scale.set(2 + (i % 3), 1, 1.6 + (i % 2) * 1.3); m.position.set(Math.cos(i * 0.9) * (3 + (i % 4) * 2.6), 0.09, Math.sin(i * 0.9) * (3 + (i % 4) * 2.6)); m.userData.keep = 1; g.add(m); } }
        else if (ct === 'tree') { P(g, 'cyl', mat(0xd8e8e0, { r: 0.8 }), 1.6, 12, 2.2, 0, 6, -11); P(g, 'hsph', gl, 9, 4.5, 9, 0, 11, -11).castShadow = false; P(g, 'hsph', pm, 9.6, 4.9, 9.6, 0, 11.2, -11); for (let i = 0; i < 6; i++) P(g, 'sph', gl, 0.5, 0.5, 0.5, Math.cos(i) * 7, 9.4, -11 + Math.sin(i) * 7).castShadow = false; }
        else if (ct === 'nest') { ring(g, 26, 6.5, (x, z, a, i) => P(g, 'cyl6', mat(0x8a6a3a, { r: 1 }), 0.3, 5.5, 0.3, x, 0.7 + (i % 3) * 0.3, z - 9, 0.2, a, 1.35)); for (let i = 0; i < 3; i++) P(g, 'sph', mat(0xfff4d8, { r: 0.5 }), 1.0, 1.35, 1.0, -1.6 + i * 1.6, 1.4, -9 + (i % 2) * 0.8); }
        else if (ct === 'spire') { for (let i = 0; i < 5; i++) P(g, 'cyl', pm, 3.4 - i * 0.6, 5, 3.4 - i * 0.6, 0, 2.5 + i * 5, -13); P(g, 'cone', pm, 1.4, 6, 1.4, 0, 28, -13); P(g, 'sph', gl, 1.3, 1.3, 1.3, 0, 32, -13).castShadow = false; for (let i = 0; i < 4; i++) P(g, 'box', gl, 0.14, 9, 0.14, Math.cos(i * 1.57) * 3, 12, -13 + Math.sin(i * 1.57) * 3, 0, 0, (i % 2 - 0.5) * 0.5).castShadow = false; }
        else if (ct === 'altar') { for (let i = 0; i < 3; i++) P(g, 'box', pm, 10 - i * 2, 0.5, 6 - i * 1.2, 0, 0.25 + i * 0.5, -5); for (const sx of [-1, 1]) { P(g, 'cyl', pm, 0.5, 6, 0.5, sx * 4.2, 3, -3); P(g, 'sph', gl, 0.6, 0.6, 0.6, sx * 4.2, 6.5, -3).castShadow = false; } }
        else if (ct === 'scope') { const st = mat(0x7a7ab0, { r: 0.8, f: 1 }), gd = mat(0xd8b040, { m: 0.8, r: 0.3 }); P(g, 'cyl', st, 5, 5, 5, 0, 2.5, -11); P(g, 'hsph', mat(0x3a3a8a, { r: 0.4, m: 0.4 }), 5, 4.4, 5, 0, 5, -11); const sc = G(g, 0, 7.4, -9.6); sc.rotation.x = -0.9; P(sc, 'cyl', gd, 0.7, 6, 0.7, 0, 3, 0); P(sc, 'cyl', gd, 0.95, 0.5, 0.95, 0, 6, 0); P(sc, 'sph', gl, 0.6, 0.2, 0.6, 0, 6.3, 0).castShadow = false; P(g, 'box', mat(0x2a1a12, { r: 0.9 }), 1.6, 2.6, 0.3, 0, 1.3, -6.05); const orb = G(g, 0, 12, -11); orb.userData.sp = 0.3; orb.userData.ay = 1; for (let i = 0; i < 7; i++) P(orb, 'sph', i % 2 ? gl : mat(0x8ad8ff, { e: 0x8ad8ff, ei: 2 }), 0.3 + (i % 3) * 0.14, 0.3 + (i % 3) * 0.14, 0.3 + (i % 3) * 0.14, Math.cos(i * 0.9) * (5 + i * 0.6), Math.sin(i * 1.7) * 1.6, Math.sin(i * 0.9) * (5 + i * 0.6)).castShadow = false; SPIN.push(orb); }
        else if (ct === 'comet') { const rk = mat(0x3a4a9a, { r: 0.6, f: 1 }); P(g, 'ico', rk, 4.2, 3.6, 4.2, 1.5, 2.2, -10, 0.4, 0.6, 0.2); P(g, 'ico', mat(0x8ad8ff, { e: 0x4ad0ff, ei: 1.8, r: 0.2, f: 1 }), 2.4, 2.2, 2.4, -0.6, 3.6, -9.2, 0.2, 1.1, 0.5).castShadow = false; for (let i = 0; i < 7; i++) P(g, 'cone6', mat(0x8ad8ff, { e: 0x4ad0ff, ei: 2.2, r: 0.15, f: 1 }), 0.5, 2.4 + (i % 3) * 1.3, 0.5, -6 + i * 2.2, 1.2, -8 + Math.sin(i * 2.3) * 3, (i % 3 - 1) * 0.4, 0, (i % 2 - 0.5) * 0.8).castShadow = false; const tl = G(g, 4, 6, -12); tl.rotation.z = -0.7; for (let i = 0; i < 4; i++) P(tl, 'cone', mat(0x9fd8ff, { e: 0x9fd8ff, ei: 1.6, o: 0.5 - i * 0.1, ds: 1 }), 1.6 - i * 0.3, 9 + i * 3, 1.6 - i * 0.3, 0, 5 + i * 2.5, 0).castShadow = false; }
        else if (ct === 'sun') { const sn = G(g, 0, 11, -13); const dk = new T.Mesh(new T.CircleGeometry(1, 40), new T.MeshBasicMaterial({ color: 0x04040c })); dk.scale.set(5.2, 5.2, 1); dk.userData.keep = 1; sn.add(dk); const co = new T.Mesh(new T.RingGeometry(5.2, 6.6, 48), new T.MeshBasicMaterial({ color: 0xffb040, transparent: true, opacity: 0.9, side: T.DoubleSide, toneMapped: false })); co.position.z = -0.05; co.userData.keep = 1; sn.add(co); const ry = G(sn, 0, 0, -0.1); ry.userData.sp = 0.15; for (let i = 0; i < 12; i++) { const a = i * 0.5236; P(ry, 'cone', mat(0xffd27a, { e: 0xffb040, ei: 2.2 }), 0.4, 3 + (i % 2) * 2, 0.4, Math.cos(a) * 8, Math.sin(a) * 8, 0, 0, 0, a - 1.5708).castShadow = false; } SPIN.push(ry); for (const sx of [-1, 1]) P(g, 'cone6', pm, 1.6, 9, 1.6, sx * 8, 4.5, -12, 0, 0, sx * -0.1); }
        else if (ct === 'rift') { const rf = G(g, 0, 9, -15); const m1 = new T.Mesh(new T.CircleGeometry(1, 40), new T.MeshBasicMaterial({ color: 0x06061a, side: T.DoubleSide })); m1.scale.set(6, 8.5, 1); m1.userData.keep = 1; rf.add(m1); const m2 = new T.Mesh(new T.RingGeometry(0.96, 1.12, 48), new T.MeshBasicMaterial({ color: 0xb08aff, side: T.DoubleSide, toneMapped: false })); m2.scale.set(6, 8.5, 1); m2.position.z = 0.05; m2.userData.keep = 1; rf.add(m2); const sw = G(rf, 0, 0, 0.1); sw.userData.sp = 0.5; for (let i = 0; i < 16; i++) { const a = i * 0.3927, d = 1 + (i % 4) * 1.1; P(sw, 'ico', mat(0xffffff, { e: i % 3 ? 0xb08aff : 0x8ad8ff, ei: 2.4 }), 0.14, 0.14, 0.14, Math.cos(a) * d, Math.sin(a) * d * 1.4, 0).castShadow = false; } SPIN.push(sw); for (let i = 0; i < 8; i++) { const sx = i % 2 ? 1 : -1, k = Math.floor(i / 2); P(g, 'box', pm, 2.2 - k * 0.3, 0.7, 2.2 - k * 0.3, sx * (8 + k * 1.2), 2 + k * 2.6 + Math.sin(i) * 0.8, -13 + k * 1.5, 0.2 * i, i, 0.15 * i); P(g, 'ico', gl, 0.3, 0.3, 0.3, sx * (8 + k * 1.2), 3.2 + k * 2.6, -13 + k * 1.5).castShadow = false; } }
        else if (ct === 'hgate') { for (const sx of [-1, 1]) { P(g, 'box', pm, 2, 11, 2, sx * 4.4, 5.5, -12); P(g, 'cone4', pm, 1.7, 4, 1.7, sx * 4.4, 13, -12, 0, 0.785, 0); P(g, 'ico', gl, 0.5, 0.5, 0.5, sx * 4.4, 15.4, -12).castShadow = false; } P(g, 'box', pm, 11, 2, 2, 0, 11, -12); const pt = new T.Mesh(new T.CircleGeometry(1, 24), new T.MeshBasicMaterial({ color: 0xff5a1a, transparent: true, opacity: 0.85, side: T.DoubleSide, depthWrite: false })); pt.scale.set(3.4, 5, 1); pt.position.set(0, 5, -12); pt.userData.keep = 1; g.add(pt); for (let i = 0; i < 6; i++) { const m = new T.Mesh(geo('disc'), mat(0xff6a1a, { e: 0xff4a10, ei: 1.6, r: 0.3 })); m.scale.set(1.6 + (i % 3) * 0.8, 1, 1.2 + (i % 2)); m.position.set(Math.cos(i * 1.05 + 0.4) * (9 + (i % 3) * 2.2), 0.09, Math.sin(i * 1.05 + 0.4) * (8 + (i % 2) * 3)); m.userData.keep = 1; g.add(m); } for (let i = 0; i < 5; i++) P(g, 'cyl6', mat(0x2a2a30, { m: 0.7, r: 0.4 }), 0.12, 5, 0.12, -4 + i * 2, 2.5, -11.2); }
        else if (ct === 'tower') { const st = mat(0x9a9ab8, { r: 0.9, f: 1 }), rf = mat(0x2a4ac8, { r: 0.7 }), wn = em(0x4ad0ff, 2.2); P(g, 'cyl', st, 3.9, 1.2, 3.9, 0, 0.6, -11); P(g, 'cyl', st, 3.2, 17, 3.2, 0, 8.5, -11); P(g, 'cyl', st, 3.9, 1.4, 3.9, 0, 17.4, -11); for (let i = 0; i < 10; i++) P(g, 'box', st, 0.9, 1.1, 0.9, Math.cos(i * 0.628) * 3.6, 18.6, -11 + Math.sin(i * 0.628) * 3.6); P(g, 'cone', rf, 3.3, 7, 3.3, 0, 21.6, -11); P(g, 'sph', wn, 0.6, 0.6, 0.6, 0, 25.6, -11).castShadow = false; for (let k = 0; k < 4; k++) P(g, 'box', wn, 0.7, 1.3, 0.1, Math.sin(k * 0.5 - 0.75) * 3.2, 6 + k * 3, -11 + Math.cos(k * 0.5 - 0.75) * 3.2, 0, k * 0.5 - 0.75, 0).castShadow = false; P(g, 'box', mat(0x2a1a12, { r: 0.9 }), 1.7, 2.8, 0.3, 0, 1.4, -7.75); P(g, 'box', st, 2.3, 0.4, 0.6, 0, 3.0, -7.75); for (const sx of [-1, 1]) { P(g, 'box', st, 0.4, 3, 0.6, sx * 1.05, 1.5, -7.75); P(g, 'cyl6', mat(0x2a2a30, { m: 0.7, r: 0.4 }), 0.08, 2.6, 0.08, sx * 2.6, 1.3, -6.4); P(g, 'ico', wn, 0.26, 0.26, 0.26, sx * 2.6, 2.9, -6.4).castShadow = false; } const orb = G(g, 0, 12, -11); orb.userData.sp = 0.5; orb.userData.ay = 1; for (let i = 0; i < 5; i++) P(orb, 'ico', wn, 0.34, 0.5, 0.34, Math.cos(i * 1.257) * 5.2, Math.sin(i * 2) * 2, Math.sin(i * 1.257) * 5.2).castShadow = false; SPIN.push(orb); }
        else if (ct === 'cauldron') { const ir = mat(0x1a1a20, { m: 0.6, r: 0.5 }); P(g, 'sph', ir, 2.6, 2.0, 2.6, 0, 1.9, -9); P(g, 'tor', ir, 2.3, 2.3, 1.6, 0, 3.2, -9, Math.PI / 2, 0, 0); const br = new T.Mesh(geo('disc'), em(0x7be06a, 2.2)); br.scale.set(2.2, 1, 2.2); br.position.set(0, 3.25, -9); br.userData.keep = 1; g.add(br); for (let i = 0; i < 3; i++) P(g, 'cyl6', ir, 0.2, 1.2, 0.2, Math.cos(i * 2.09) * 1.8, 0.5, -9 + Math.sin(i * 2.09) * 1.8); for (let i = 0; i < 4; i++) P(g, 'cone6', mat(0xff8a2a, { e: 0xff5a10, ei: 2.4 }), 0.4, 0.9, 0.4, Math.cos(i * 1.57) * 1.2, 0.45, -9 + Math.sin(i * 1.57) * 1.2).castShadow = false; for (const hx of [-9, 9]) { const hw = mat(0x3a2a22, { r: 0.95 }); P(g, 'cyl6', hw, 2.2, 3, 2.2, hx, 1.5, -10, 0, 0, hx * 0.008); P(g, 'cone6', mat(0x2a3a2a, { r: 1 }), 3.1, 4.6, 3.1, hx * 1.02, 5.2, -10, 0, 0, hx * 0.016); P(g, 'box', em(0xffb050, 1.6), 0.6, 0.7, 0.1, hx, 1.7, -7.85).castShadow = false; } for (let i = 0; i < 5; i++) { P(g, 'cyl6', mat(0x3a2a22, { r: 1 }), 0.07, 2.6, 0.07, -6 + i * 3, 1.3, 7 + (i % 2) * 2, 0, 0, (i % 2 - 0.5) * 0.3); P(g, 'sph', mat(0xe8e0d0, { r: 0.8 }), 0.22, 0.26, 0.24, -6 + i * 3 - (i % 2 - 0.5) * 0.8, 2.7, 7 + (i % 2) * 2); } }
        else if (ct === 'statues') { const sg = mat(0x9a9a94, { r: 1 }); for (let i = 0; i < 3; i++) P(g, 'box', pm, 14 - i * 2, 0.45, 5 - i, 0, 0.22 + i * 0.45, -11.5); for (let i = 0; i < 5; i++) P(g, 'cyl', pm, 0.55, 7, 0.55, -5 + i * 2.5, 4.8, -12.5); P(g, 'box', pm, 13, 0.9, 2.2, 0, 8.8, -12.5); P(g, 'cone4', pm, 9.2, 2.6, 1.6, 0, 10.5, -12.5, 0, 0.785, 0).scale.set(9.2, 2.6, 1.6); for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.5, d = 6 + (i % 3) * 3.2, q = G(g, Math.cos(a) * d, 0, Math.sin(a) * d * 0.8 + 1); q.rotation.y = i * 1.9; q.rotation.z = i % 4 === 3 ? 0.5 : 0; P(q, 'cyl', sg, 0.3, 1.0, 0.24, 0, 1.45, 0); P(q, 'sph', sg, 0.2, 0.22, 0.2, 0, 2.15, 0); for (const sx of [-1, 1]) { P(q, 'cyl6', sg, 0.11, 0.95, 0.11, sx * 0.14, 0.48, 0); P(q, 'cyl6', sg, 0.08, 0.75, 0.08, sx * 0.38, 1.6 + (i % 2 && sx > 0 ? 0.45 : 0), 0.1, i % 2 && sx > 0 ? -2.2 : -0.5, 0, sx * 0.3); } if (i % 3 === 0) P(q, 'box', sg, 0.06, 1.1, 0.12, 0.42, 1.5, 0.5, 1.2); } }
        else { P(g, 'box', pm, 9, 1, 7, 0, 0.5, -12); P(g, 'box', pm, 6, 1, 5, 0, 1.5, -12.5); P(g, 'box', pm, 3.4, 9, 1, 0, 6.5, -14); for (const sx of [-1, 1]) { P(g, 'cone6', pm, 0.8, 7, 0.8, sx * 2.4, 12.5, -14); P(g, 'cone6', pm, 1.4, 14, 1.4, sx * 7, 7, -13, 0, 0, sx * -0.15); P(g, 'sph', gl, 0.5, 0.5, 0.5, sx * 7, 14.6, -13).castShadow = false; } P(g, 'box', mat(0x5a0a2a, { r: 0.6 }), 2.4, 1.2, 2, 0, 2.6, -12.6); const eye = G(g, 0, 16, -14); P(eye, 'sph', gl, 2.2, 2.2, 0.6, 0, 0, 0).castShadow = false; P(eye, 'sph', mat(0x0a0408), 0.8, 1.6, 0.4, 0, 0, 0.45).castShadow = false; }
      }
      else if (L.leg) {
        const col = { titan: [0x8a6a3a, 0xffb02a, 0x6a5a48], hydra: [0x1a5a4a, 0x7dffb0, 0x2a4a44], lich: [0x2a2040, 0x7be06a, 0x3a3050] }[L.id], st = mat(col[0], { r: 0.9, f: 1 }), gl = em(col[1], 2.6), fl = new T.Mesh(geo('disc'), mat(col[2], { r: 0.95 })); fl.scale.set(R - 1, 1, R - 1); fl.position.y = 0.06; fl.userData.keep = 1; g.add(fl);
        ring(g, 12, R - 2, (x, z, a, i) => { if (Math.abs(a - 1.57) < 0.3) return; const h = 7 + (i % 3) * 3; P(g, L.id === 'hydra' ? 'cone6' : 'box', st, 1.6, h, 1.6, x, h / 2, z, (i % 3 - 1) * 0.08, a, (i % 2 - 0.5) * 0.14); P(g, 'ico', gl, 0.5, 0.6, 0.5, x, h + 0.7, z).castShadow = false; });
        ring(g, 6, R * 0.5, (x, z, a) => P(g, 'box', gl, 0.24, 0.06, R * 0.7, x * 0.5, 0.1, z * 0.5, 0, -a + 1.57, 0).castShadow = false, 0.5);
        if (L.id === 'lich') { P(g, 'box', dark, 6, 0.8, 5, 0, 0.4, -9); P(g, 'box', dark, 3, 1.4, 2.4, 0, 1.4, -9.6); P(g, 'box', dark, 3, 5, 0.7, 0, 3.4, -11); for (const sx of [-1, 1]) { P(g, 'cone4', dark, 0.5, 2.4, 0.5, sx * 1.3, 6.8, -11); P(g, 'cone6', gl, 0.4, 1.2, 0.4, sx * 3.6, 1.6, -8).castShadow = false; } }
        else if (L.id === 'titan') { for (let i = 0; i < 9; i++) P(g, 'ico1', st, 1.6 + (i % 3) * 0.8, 1.2 + (i % 2), 1.6, Math.cos(i * 0.7 + 3.6) * (R - 5), 0.6, Math.sin(i * 0.7 + 3.6) * (R - 5), i, i * 2, 0); }
        else { for (let i = 0; i < 6; i++) { const m = new T.Mesh(geo('disc'), std({ color: 0x1a8a6a, roughness: 0.08, transparent: true, opacity: 0.75, depthWrite: false })); m.scale.set(2.4 + (i % 3), 1, 1.8 + (i % 2) * 1.2); m.position.set(Math.cos(i * 1.05) * (R - 7), 0.09, Math.sin(i * 1.05) * (R - 7)); m.userData.keep = 1; g.add(m); } }
      }
      optimize(g);
    }
  }
  /* ================= монстры ================= */
  const MLOOK = {
    bandit: { skin: 0x6fa04a, body: 0x5a3f2a, acc: 0x2a2a2a, hair: 0x1a1a1a, h: 0.9, head: 1.1, ears: 'goblin', hood: 0x3a2a22, weapon: 'dagger', nose: 1 },
    skel: { skin: 0xe9e4d2, body: 0xd8d2c0, acc: 0x8a8272, hair: 0xe9e4d2, w: 0.8, weapon: 'sword', eyes: 0x3affc0, skull: 1, bald: 1, bare: 1 },
    ataman: { skin: 0x6fa04a, body: 0x4a2a1a, acc: 0xc0392b, hair: 0x1a1a1a, w: 1.2, ears: 'goblin', mohawk: 0xc0392b, weapon: 'axe', tusks: 1, cape: 0x2a1a1a, nose: 1 },
    pharaoh: { skin: 0xe9e4d2, body: 0xd8b040, acc: 0x2a6ad6, hair: 0xe9e4d2, w: 0.92, hood: 0xd8b040, weapon: 'staff', eyes: 0x3affc0, metal: 1, cape: 0x2a6ad6 },
    mummy: { skin: 0xd8c8a0, body: 0xcab890, acc: 0x8a7a5a, hair: 0xd8c8a0, bald: 1, eyes: 0xffd24a, weapon: 'bare', shirtl: 1 },
    cultist: { skin: 0xc8c0d0, body: 0x2a1a3a, acc: 0xb04aff, hair: 0x101014, hood: 0x1a1026, robe: 1, weapon: 'staff', eyes: 0xb04aff },
    knightd: { skin: 0xc8c0c0, body: 0x2a2a36, acc: 0x8a1420, hair: 0x101014, hat: 'helmet', metal: 1, weapon: 'sword', shield: 1, cape: 0x1a1a22, w: 1.1 },
    lich: { skin: 0xd8e4d0, body: 0x3a2a5a, acc: 0x7be06a, hair: 0xd8e4d0, skull: 1, bald: 1, hat: 'crown', robe: 1, weapon: 'staff', eyes: 0x7be06a, cape: 0x1a1026, hover: 0.3 },
    samurai: { skin: 0xc8d0d8, body: 0x8a1c1c, acc: 0xd8b040, hair: 0x101014, metal: 1, hat: 'horned', weapon: 'katana', eyes: 0x9fe8ff },
    shogun: { skin: 0xb8c0d0, body: 0x1a1a22, acc: 0xc0392b, hair: 0x101014, metal: 1, hat: 'horned', weapon: 'katana', cape: 0xa02020, eyes: 0xff3a2a, w: 1.12 },
    ghoul: { skin: 0x8aa890, body: 0x3a3a34, acc: 0x2a2a26, hair: 0x1a1a1a, bald: 1, bare: 1, weapon: 'bare', eyes: 0xff3a2a, w: 0.95 },
    vampq: { skin: 0xe8e0e8, body: 0x5a0a1a, acc: 0xd8b040, hair: 0x101014, fem: 1, longhair: 1, robe: 1, wings: 'bat', hover: 0.45, weapon: 'wand', collar: 1, cape: 0x2a0a12, iris: 0xff3a55, hat: 'crown' },
    darkking: { skin: 0x9a90a8, body: 0x14141c, acc: 0xb04aff, hair: 0x101014, metal: 1, hat: 'crown', cape: 0x2a1040, weapon: 'sword', shield: 0, eyes: 0xb04aff, w: 1.18 },
    myco: { skin: 0x7ac8a0, body: 0x3a5a58, acc: 0x7dffb0, hair: 0x8a4ab0, hood: 0x8a4ab0, robe: 1, weapon: 'staff', eyes: 0x7dffb0 },
    harpy: { skin: 0xf0d8c0, body: 0xf4ead8, acc: 0xd8b040, hair: 0xd8b040, fem: 1, longhair: 1, bare: 1, wings: 'dragon', wingc: 0xf4ead8, weapon: 'bare', hover: 0.5 },
    skyknight: { skin: 0xf0d8c0, body: 0xf4f0e0, acc: 0xd8b040, hair: 0xd8b040, metal: 1, hat: 'helmet', weapon: 'spear', wings: 'dragon', wingc: 0xffffff, cape: 0xd8b040 },
    clocksol: { skin: 0xc89a4a, body: 0x8a5a2a, acc: 0xffd24a, hair: 0x5a3a1a, metal: 1, hat: 'helmet', weapon: 'spear', shield: 1, eyes: 0xff3a2a, bald: 1 },
    clockmaker: { skin: 0xe8d0b0, body: 0x4a2a1a, acc: 0xffd24a, hair: 0xd8d8e0, robe: 1, hat: 'tricorn', beard: 0xd8d8e0, bigbeard: 1, weapon: 'staff', eyes: 0xffd24a, neon: 0xffd24a, cape: 0x2a1a10, hover: 0.4, w: 1.05 },
    gearqueen: { skin: 0xe8c890, body: 0xb8862a, acc: 0x4ad0ff, hair: 0xffd24a, fem: 1, metal: 1, hat: 'crown', longhair: 1, weapon: 'staff', eyes: 0x4ad0ff, neon: 0x4ad0ff, cape: 0x5a3a1a, hover: 0.4 },
    siren: { skin: 0x8ae0d0, body: 0x1a7a8a, acc: 0xff8fd8, hair: 0x2ad0b0, fem: 1, longhair: 1, robe: 1, weapon: 'wand', eyes: 0xff8fd8, hover: 0.5 },
    sirenqueen: { skin: 0x8ae0d0, body: 0x6a2a8a, acc: 0xff8fd8, hair: 0xff8fd8, fem: 1, longhair: 1, robe: 1, hat: 'crown', weapon: 'staff', eyes: 0xff8fd8, neon: 0xff8fd8, cape: 0x2a1a4a, hover: 0.5, w: 1.05 },
    seaking: { skin: 0x7ac8d8, body: 0x1a5a7a, acc: 0xffd24a, hair: 0xe8f4f8, metal: 1, hat: 'crown', beard: 0xe8f4f8, bigbeard: 1, weapon: 'spear', eyes: 0xffd24a, neon: 0xffd24a, cape: 0x0e3a52, w: 1.2 },
    voidwalker: { skin: 0x2a2a4a, body: 0x0e0e2a, acc: 0xb08aff, hair: 0x0a0a1a, hood: 0x0a0a22, robe: 1, weapon: 'scythe', eyes: 0xb08aff, neon: 0xb08aff },
    astralkn: { skin: 0xc8d0f0, body: 0x2a2a6a, acc: 0xffe08a, hair: 0xf4f0ff, metal: 1, hat: 'helmet', weapon: 'spear', shield: 1, eyes: 0xffe08a, neon: 0xffe08a, cape: 0x1a1a4a },
    astromancer: { skin: 0xd8d0e8, body: 0x1a1a5a, acc: 0xffe08a, hair: 0xf4f0ff, robe: 1, hat: 'wizard', beard: 0xf4f0ff, bigbeard: 1, weapon: 'staff', eyes: 0xffe08a, neon: 0xffe08a, cape: 0x10103a, hover: 0.5, w: 1.1 },
    mirror: { skin: 0x3a3440, body: 0x14141c, acc: 0xff2a6a, hair: 0x101014, metal: 1, hat: 'helmet', weapon: 'sword', eyes: 0xff2a6a, neon: 0xff2a6a, cape: 0x14141c },
    stormlord: { skin: 0xc8d8f0, body: 0x3a5ad8, acc: 0x9fe8ff, hair: 0xf4fbff, robe: 1, hat: 'crown', beard: 0xf4fbff, bigbeard: 1, weapon: 'staff', eyes: 0x9fe8ff, hover: 0.5, cape: 0x1e2a6a },
    seraph: { skin: 0xf6e8d0, body: 0xf4f0e0, acc: 0xffd24a, hair: 0xffe08a, metal: 1, hat: 'crown', longhair: 1, weapon: 'sword', shield: 1, wings: 'dragon', wingc: 0xfff8e0, eyes: 0xffe08a, cape: 0xffd24a, hover: 0.4, w: 1.1 },
    nightlord: { skin: 0x3a2a3a, body: 0x0e0c14, acc: 0xff2a6a, hair: 0x0a0a0e, metal: 1, hat: 'crown', horns: 0x1a0a14, wings: 'bat', wingc: 0x2a0a1a, tail: 1, weapon: 'scythe', eyes: 0xff2a6a, neon: 0xff2a6a, cape: 0x1a0a14, hover: 0.5, w: 1.2 },
    gorgon: { skin: 0x8ac87a, body: 0x2a5a3a, acc: 0xd8b040, hair: 0x2a7a3a, fem: 1, bald: 1, snakes: 1, robe: 1, weapon: 'bow', eyes: 0xd8ff5a, iris: 0xd8ff5a, cape: 0x1a3a2a },
    witchq: { skin: 0xb8e0a8, body: 0x2a1a3a, acc: 0x7be06a, hair: 0x1a1a22, fem: 1, longhair: 1, robe: 1, hat: 'wizard', weapon: 'staff', eyes: 0x7be06a, cape: 0x1a1026, hover: 0.4, neon: 0x7be06a },
    warlock: { skin: 0xc8c0d0, body: 0x101a3a, acc: 0x4ad0ff, hair: 0xd8d8e0, hood: 0x0a1026, robe: 1, beard: 0xd8d8e0, bigbeard: 1, weapon: 'staff', eyes: 0x4ad0ff, cape: 0x0a1026, hover: 0.5, neon: 0x4ad0ff, w: 1.1 },
    acolyte: { skin: 0xc8c0d0, body: 0x1a2a4a, acc: 0x4ad0ff, hair: 0x101014, hood: 0x101a30, robe: 1, weapon: 'staff', eyes: 0x4ad0ff },
    witch: { skin: 0xcfe4ff, body: 0x3a4ab8, acc: 0xbfe8ff, hair: 0xf4fbff, hat: 'crown', robe: 1, fem: 1, longhair: 1, weapon: 'staff', iris: 0x6ad8ff, hover: 0.45 },
    demon: { skin: 0xb0202a, body: 0x2a1014, acc: 0xffa030, hair: 0x1a0808, h: 1.1, w: 1.1, horns: 0x1a0808, wings: 'bat', tail: 1, weapon: 'sword', eyes: 0xffd24a }
  };
  function mkMob(kind, KO) {
    const K = KO || MOBS[kind], g = new T.Group(), s = K.s || 1, c1 = mat(K.c1, { r: 0.75 }), c2 = mat(K.c2, { r: 0.75 }), eye = mat(0xffffff, { r: 0.3 }), pup = mat(0x14101a), red = mat(0xff3a2a, { e: 0xff2a10, ei: 1 });
    const u = g.userData = { kind: K.b, legs: [], arms: [], wings: [] }; let b;
    if (K.b === 'human') { const m = mkHero(MLOOK[K.look], kind === 'demon' ? 9 : 2); m.scale.multiplyScalar(s); m.userData.mobHuman = 1; m.userData.kind = 'human'; return m; }
    b = G(g); u.body = b;
    if (K.b === 'blob') {
      const jm = std({ color: K.c1, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.86 });
      P(b, 'sph', jm, 0.75, 0.6, 0.75, 0, 0.55, 0); P(b, 'sph', mat(K.c2, { o: 0.9 }), 0.4, 0.3, 0.4, 0, 0.42, 0).castShadow = false;
      for (const sx of [-1, 1]) { P(b, 'sph', eye, 0.14, 0.17, 0.1, sx * 0.25, 0.72, 0.6).castShadow = false; P(b, 'sph', pup, 0.07, 0.09, 0.06, sx * 0.25, 0.7, 0.68).castShadow = false; }
      P(b, 'sph', mat(0xffffff, { o: 0.7 }), 0.12, 0.07, 0.1, -0.25, 1.0, 0.25).castShadow = false;
      if (K.crown) { const gd = mat(0xffd24a, { m: 0.85, r: 0.25 }); P(b, 'cyl', gd, 0.34, 0.12, 0.34, 0, 1.14, 0); for (let k = 0; k < 5; k++) P(b, 'cone4', gd, 0.08, 0.26, 0.08, Math.cos(k * 1.256) * 0.3, 1.3, Math.sin(k * 1.256) * 0.3); P(b, 'sph', mat(0xff3a5a, { e: 0xff2a4a, ei: 1.5 }), 0.07, 0.07, 0.07, 0, 1.16, 0.34); }
    } else if (K.b === 'quad') {
      const boar = kind === 'boar';
      P(b, 'sph', c1, boar ? 0.56 : 0.44, boar ? 0.52 : 0.42, 0.9, 0, 0.82, 0);
      for (const ho of (K.heads === 3 ? [[0, 0.12, 0, 0.1], [-0.42, 0, -0.55, 0], [0.42, 0, 0.55, 0]] : [[0, 0, 0, 0]])) { const hd = G(b, ho[0], (boar ? 0.86 : 1.02) + ho[1], 0.86 - Math.abs(ho[0]) * 0.3 + ho[3]); hd.rotation.y = ho[2]; if (!ho[0]) u.head = hd;
      P(hd, 'sph', c1, 0.36, 0.34, 0.38, 0, 0, 0); P(hd, boar ? 'cyl' : 'cone', c2, boar ? 0.17 : 0.16, 0.36, boar ? 0.17 : 0.16, 0, -0.08, 0.38, Math.PI / 2); P(hd, 'sph', pup, 0.06, 0.06, 0.06, 0, -0.06, 0.58);
      for (const sx of [-1, 1]) { P(hd, 'cone4', c2, 0.1, 0.26, 0.07, sx * 0.2, 0.34, -0.06); P(hd, 'sph', kind === 'icewolf' ? mat(0x6ad8ff, { e: 0x3ab8ff, ei: 1 }) : eye, 0.06, 0.07, 0.04, sx * 0.17, 0.08, 0.31).castShadow = false; P(hd, 'sph', pup, 0.035, 0.04, 0.03, sx * 0.17, 0.08, 0.345).castShadow = false; if (boar) P(hd, 'cone', mat(0xf4ead8), 0.04, 0.2, 0.04, sx * 0.16, -0.1, 0.42, -0.4); if (K.heads === 3) P(hd, 'cone', mat(0xf4ead8), 0.03, 0.14, 0.03, sx * 0.09, -0.2, 0.46, Math.PI); } }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = G(b, sx * 0.26, 0.62, sz * 0.5); P(l, 'cyl6', c2, 0.09, 0.62, 0.09, 0, -0.31, 0); u.legs.push(l); }
      const tl = G(b, 0, 0.98, -0.82); P(tl, boar ? 'cyl6' : 'cone', c2, boar ? 0.03 : 0.12, boar ? 0.3 : 0.7, boar ? 0.03 : 0.12, 0, 0.1, -0.24, -2.0); u.tail = tl;
      if (!boar) P(b, 'sph', c2, 0.3, 0.2, 0.7, 0, 1.1, -0.05);
    } else if (K.b === 'bug') {
      P(b, 'sph', c1, 0.5, 0.32, 0.56, 0, 0.5, 0.2); P(b, 'sph', K.tail ? c1 : c2, 0.6, 0.44, 0.7, 0, 0.6, -0.72);
      for (let k = 0; k < 4; k++) P(b, 'sph', red, 0.06, 0.06, 0.05, (k < 2 ? -1 : 1) * (0.12 + (k % 2) * 0.16), 0.62 + (k % 2) * 0.03, 0.66).castShadow = false;
      for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) { const l = G(b, sx * 0.3, 0.52, 0.34 - k * 0.3); l.rotation.y = sx * (0.5 - k * 0.32); P(l, 'cyl6', c2, 0.04, 0.8, 0.04, sx * 0.34, 0.12, 0, 0, 0, sx * 1.05); P(l, 'cyl6', c2, 0.035, 0.74, 0.035, sx * 0.82, -0.1, 0, 0, 0, sx * -0.42); l.userData.sx = sx; l.userData.k = k; u.legs.push(l); }
      if (K.tail) { const tl = G(b, 0, 0.7, -1.2); P(tl, 'sph', c1, 0.2, 0.2, 0.26, 0, 0.26, -0.14); P(tl, 'sph', c1, 0.17, 0.17, 0.22, 0, 0.66, -0.1); P(tl, 'sph', c1, 0.15, 0.15, 0.2, 0, 1.0, 0.14); P(tl, 'cone', red, 0.1, 0.36, 0.1, 0, 1.12, 0.46, 1.3); u.tail = tl; for (const sx of [-1, 1]) { const a = G(b, sx * 0.44, 0.5, 0.6); P(a, 'cyl6', c1, 0.07, 0.6, 0.07, sx * 0.1, 0, 0.26, Math.PI / 2, 0, 0); P(a, 'sph', c2, 0.2, 0.14, 0.26, sx * 0.12, 0, 0.66); u.arms.push(a); } }
      else for (const sx of [-1, 1]) P(b, 'cone', mat(0xf4ead8), 0.05, 0.26, 0.05, sx * 0.14, 0.38, 0.76, 2.4);
    } else if (K.b === 'float') {
      u.hover = 1.3;
      if (kind === 'hornet') { P(b, 'sph', c1, 0.34, 0.34, 0.5, 0, 0, 0); P(b, 'cyl', c2, 0.345, 0.12, 0.345, 0, 0, -0.06, Math.PI / 2); P(b, 'cyl', c2, 0.3, 0.1, 0.3, 0, 0, -0.3, Math.PI / 2); P(b, 'sph', c1, 0.26, 0.26, 0.26, 0, 0.04, 0.52); P(b, 'cone', c2, 0.07, 0.34, 0.07, 0, -0.04, -0.66, -Math.PI / 2); for (const sx of [-1, 1]) { P(b, 'sph', pup, 0.09, 0.11, 0.07, sx * 0.13, 0.08, 0.72); const w = G(b, sx * 0.1, 0.3, 0); P(w, 'sph', mat(0xdff4ff, { o: 0.5, ds: 1 }), 0.5, 0.03, 0.22, sx * 0.5, 0, 0).castShadow = false; w.userData.sx = sx; w.userData.flat = 1; u.wings.push(w); } }
      else if (kind === 'imp') { P(b, 'sph', c1, 0.34, 0.4, 0.3, 0, 0, 0); const hd = G(b, 0, 0.56, 0.04); P(hd, 'sph', c1, 0.3, 0.28, 0.28, 0, 0, 0); for (const sx of [-1, 1]) { P(hd, 'cone', c2, 0.06, 0.26, 0.06, sx * 0.16, 0.3, 0, 0, 0, -sx * 0.4); P(hd, 'sph', mat(0xffe04a, { e: 0xffc020, ei: 1 }), 0.06, 0.07, 0.04, sx * 0.12, 0.02, 0.25).castShadow = false; const w = G(b, sx * 0.1, 0.2, -0.2); const t = new T.Mesh(geo('tri'), mat(K.c2, { ds: 1 })); t.scale.set(sx * 0.8, 0.8, 1); w.add(t); w.userData.sx = sx; u.wings.push(w); const a = G(b, sx * 0.36, 0.14, 0); P(a, 'cyl6', c1, 0.06, 0.4, 0.06, 0, -0.2, 0); u.arms.push(a); } P(b, 'cone', c1, 0.2, 0.5, 0.2, 0, -0.5, 0, Math.PI); }
      else { const gm = std({ color: K.c1, emissive: K.c2, emissiveIntensity: 0.7, transparent: true, opacity: 0.8, roughness: 0.3 }); P(b, 'cone', gm, 0.5, 1.4, 0.5, 0, -0.3, 0, Math.PI).castShadow = false; P(b, 'sph', gm, 0.42, 0.42, 0.42, 0, 0.5, 0); for (const sx of [-1, 1]) { P(b, 'sph', mat(0xffffff, { e: 0xffffff, ei: 1 }), 0.08, 0.1, 0.05, sx * 0.15, 0.56, 0.36).castShadow = false; const a = G(b, sx * 0.46, 0.2, 0); P(a, 'sph', gm, 0.14, 0.3, 0.14, 0, -0.2, 0).castShadow = false; u.arms.push(a); } P(b, 'tor', mat(K.c2, { e: K.c2, ei: 0.8 }), 0.6, 0.6, 0.6, 0, 0.0, 0, Math.PI / 2).castShadow = false; }
    } else if (K.b === 'brute') {
      const fm = (c, o) => mat(c, Object.assign({ f: kind !== 'yeti', r: 0.9 }, o || {})), b1 = fm(K.c1), b2 = fm(K.c2, K.glow ? { e: K.c2, ei: 1 } : null);
      P(b, kind === 'yeti' ? 'sph' : 'ico1', b1, 0.72, 0.8, 0.6, 0, 1.4, 0); P(b, kind === 'yeti' ? 'sph' : 'ico1', b1, 0.6, 0.5, 0.52, 0, 0.82, 0);
      const hd = G(b, 0, 2.2, 0.12); u.head = hd; P(hd, kind === 'yeti' ? 'sph' : 'ico1', b1, 0.36, 0.34, 0.34, 0, 0, 0);
      for (const sx of [-1, 1]) { P(hd, 'sph', K.glow || kind === 'ent' ? mat(0xffe06a, { e: 0xffc020, ei: 1.2 }) : pup, 0.06, 0.07, 0.05, sx * 0.14, 0.02, 0.3).castShadow = false; const a = G(b, sx * 0.86, 1.86, 0); P(a, kind === 'yeti' ? 'sph' : 'ico1', b1, 0.26, 0.6, 0.26, 0, -0.5, 0); P(a, kind === 'yeti' ? 'sph' : 'ico', b2, 0.3, 0.3, 0.3, 0, -1.14, 0); u.arms.push(a); const l = G(b, sx * 0.32, 0.6, 0); P(l, 'cyl6', b1, 0.2, 0.6, 0.2, 0, -0.3, 0); P(l, 'box', b2, 0.36, 0.16, 0.5, 0, -0.56, 0.06); u.legs.push(l); }
      if (kind === 'yeti') { P(hd, 'sph', b2, 0.24, 0.2, 0.1, 0, -0.04, 0.28); for (const sx of [-1, 1]) P(hd, 'cone', b1, 0.07, 0.2, 0.07, sx * 0.26, 0.3, 0); P(b, 'sph', b2, 0.46, 0.5, 0.2, 0, 1.3, 0.46); }
      if (kind === 'lavag') for (let k = 0; k < 7; k++) P(b, 'ico', b2, 0.12, 0.2, 0.1, Math.cos(k * 2.4) * 0.5, 0.9 + (k % 4) * 0.3, Math.sin(k * 2.4) * 0.45).castShadow = false;
      if (kind === 'ent') { for (let k = 0; k < 6; k++) P(b, 'ico1', mat(k % 2 ? 0x4f9a3a : 0x3f8a34, { f: 1 }), 0.46, 0.4, 0.46, Math.cos(k * 1.05) * 0.56, 2.3 + (k % 2) * 0.3, Math.sin(k * 1.05) * 0.5 - 0.1); P(b, 'ico1', mat(0x58a844, { f: 1 }), 0.5, 0.44, 0.5, 0, 2.86, -0.1); }
      if (kind === 'icegiant') { for (const sx of [-1, 1]) { P(b, 'cone6', b2, 0.22, 0.9, 0.22, sx * 0.76, 2.36, -0.1, 0, 0, -sx * 0.5).castShadow = false; P(hd, 'cone6', b2, 0.09, 0.4, 0.09, sx * 0.24, 0.36, 0, 0, 0, -sx * 0.4); } P(b, 'cone6', b2, 0.2, 0.7, 0.2, 0, 2.3, -0.5, -0.6); }
    } else if (K.b === 'dragon') {
      const sc = mat(K.c1, { r: 0.6, f: 1 }), gl = mat(K.c2, { e: K.c2, ei: 0.9 });
      P(b, 'sph', sc, 0.6, 0.55, 1.1, 0, 1.0, 0); P(b, 'sph', gl, 0.46, 0.3, 0.9, 0, 0.74, 0.05).castShadow = false;
      const nk = G(b, 0, 1.3, 0.9); P(nk, 'cyl6', sc, 0.26, 0.9, 0.26, 0, 0.3, 0.2, 0.7); const hd = G(nk, 0, 0.72, 0.5); u.head = hd;
      P(hd, 'box', sc, 0.44, 0.36, 0.5, 0, 0, 0); P(hd, 'box', sc, 0.34, 0.2, 0.5, 0, -0.04, 0.46); P(hd, 'box', sc, 0.3, 0.1, 0.44, 0, -0.2, 0.4);
      for (const sx of [-1, 1]) { P(hd, 'cone', mat(0xf2e08a), 0.07, 0.44, 0.07, sx * 0.17, 0.3, -0.2, -0.6); P(hd, 'sph', gl, 0.06, 0.06, 0.05, sx * 0.2, 0.08, 0.2).castShadow = false; const w = G(b, sx * 0.4, 1.4, 0.1); const t = new T.Mesh(geo('tri'), mat(shade(K.c1, 0.7), { ds: 1 })); t.scale.set(sx * 2.2, 2.0, 1); t.castShadow = true; w.add(t); w.userData.sx = sx; u.wings.push(w); }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = G(b, sx * 0.44, 0.7, sz * 0.6); P(l, 'cyl6', sc, 0.15, 0.7, 0.15, 0, -0.35, 0); P(l, 'box', sc, 0.26, 0.12, 0.36, 0, -0.66, 0.08); u.legs.push(l); }
      const tl = G(b, 0, 0.96, -1.0); P(tl, 'cone6', sc, 0.3, 1.8, 0.3, 0, 0, -0.86, -Math.PI / 2 - 0.1); u.tail = tl;
      for (let k = 0; k < 5; k++) P(b, 'cone4', gl, 0.07, 0.24, 0.07, 0, 1.56 - Math.abs(k - 2) * 0.06, -0.7 + k * 0.34).castShadow = false;
    }
    g.scale.setScalar(s); optimize(g);
    if (!Q.sh) { const sd = new T.Mesh(geo('disc'), new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.28, depthWrite: false })); sd.scale.set(0.8, 1, 0.8); sd.position.y = 0.06; g.add(sd); }
    return g;
  }
  function animMob(m, a) {
    const u = m.userData, t = a.t;
    if (u.kind === 'human' || u.kind === 'hero') return animHero(m, a);
    const b = u.body, sw = Math.sin(t * 10) * a.mv;
    if (a.dead) { m.rotation.z = lerp(m.rotation.z, Math.PI / 2, 0.2); return; } m.rotation.z = 0;
    const ak = a.atk >= 0 ? Math.sin(Math.min(1, a.atk) * Math.PI) : 0;
    if (u.kind === 'blob') { const k = Math.abs(Math.sin(t * (2.5 + a.mv * 3))); b.scale.set(1 + (1 - k) * 0.14, 0.82 + k * 0.3 + ak * 0.3, 1 + (1 - k) * 0.14); b.position.y = k * 0.3 * (0.3 + a.mv); b.position.z = ak * 0.5; }
    else if (u.kind === 'quad') { u.legs.forEach((l, i) => l.rotation.x = (i % 3 === 0 ? 1 : -1) * sw * 0.8); b.position.y = Math.abs(sw) * 0.06; b.position.z = ak * 0.5; if (u.head) u.head.rotation.x = -ak * 0.6 + Math.sin(t * 2) * 0.05; if (u.tail) u.tail.rotation.y = Math.sin(t * 6) * 0.4; }
    else if (u.kind === 'bug') { u.legs.forEach(l => l.rotation.z = Math.sin(t * 16 + l.userData.k * 1.6) * 0.22 * (0.2 + a.mv) * l.userData.sx); b.position.z = ak * 0.5; if (u.tail) u.tail.rotation.x = Math.sin(t * 3) * 0.08 + ak * 0.9; u.arms.forEach((ar, i) => ar.rotation.y = (i ? -1 : 1) * (Math.sin(t * 4) * 0.15 + ak * 0.5)); }
    else if (u.kind === 'float') { b.position.y = u.hover + Math.sin(t * 2.6) * 0.18; b.position.z = ak * 0.4; b.rotation.x = a.mv * 0.2; for (const w of u.wings) { if (w.userData.flat) w.rotation.z = w.userData.sx * Math.sin(t * 50) * 0.5; else w.rotation.y = w.userData.sx * (0.3 + Math.sin(t * 14) * 0.5); } u.arms.forEach(ar => ar.rotation.x = -ak * 1.8 + Math.sin(t * 3) * 0.1); }
    else if (u.kind === 'brute') { u.legs[0].rotation.x = sw * 0.6; u.legs[1].rotation.x = -sw * 0.6; u.arms[0].rotation.x = -sw * 0.5 - ak * 2.4; u.arms[1].rotation.x = sw * 0.5 - ak * 2.4; b.position.y = Math.abs(sw) * 0.08; b.rotation.x = ak * 0.3; }
    else if (u.kind === 'dragon') { u.legs.forEach((l, i) => l.rotation.x = (i % 3 === 0 ? 1 : -1) * sw * 0.6); for (const w of u.wings) w.rotation.y = w.userData.sx * (0.2 + Math.sin(t * 3) * 0.3); if (u.head) u.head.rotation.x = -ak * 0.7 + Math.sin(t * 1.5) * 0.06; if (u.tail) u.tail.rotation.y = Math.sin(t * 2) * 0.35; b.position.z = ak * 0.6; }
  }
  const NLOOK = {
    cook: { skin: 0xe8b890, body: 0xf4f0e8, acc: 0xc0392b, hair: 0x5a3a20, w: 1.25, beard: 0x5a3a20, weapon: 'bare', bald: 1 },
    tailor: { skin: 0xf6d6b8, body: 0xb04a8a, acc: 0xffd24a, hair: 0x8a4a2a, fem: 1, longhair: 1, weapon: 'bare', robe: 1 },
    wspirit: { skin: 0x8ad8ff, body: 0x1a3a7a, acc: 0x4ad0ff, hair: 0xcfeaff, hood: 0x12306a, robe: 1, beard: 0xcfeaff, bigbeard: 1, weapon: 'staff', eyes: 0xffffff, neon: 0x4ad0ff, hover: 0.4 },
    v0: { skin: 0xf0c8a0, body: 0x4a7ab0, acc: 0xc9a03a, hair: 0x5a3a20, weapon: 'bare' },
    v1: { skin: 0xf6d6b8, body: 0xc04a5a, acc: 0xf4ead8, hair: 0xe0b860, fem: 1, longhair: 1, weapon: 'bare', robe: 1 },
    v2: { skin: 0xd8a070, body: 0x6a8a3a, acc: 0x8a5a2a, hair: 0x1a1410, beard: 0x1a1410, weapon: 'bare', w: 1.12 },
    v3: { skin: 0xf0c8a0, body: 0x8a5a3a, acc: 0xd8b040, hair: 0xc0c0c8, beard: 0xc0c0c8, bigbeard: 1, weapon: 'bare', h: 0.95 },
    v4: { skin: 0xe8c0a0, body: 0x3a8a8a, acc: 0xffffff, hair: 0x8a3a1a, fem: 1, longhair: 1, weapon: 'bare' },
    v5: { skin: 0xb8784a, body: 0xd8a030, acc: 0x7a3a1a, hair: 0x1a1410, weapon: 'bare', hat: 'feathers' },
    v6: { skin: 0xf6d6b8, body: 0x7a5ab0, acc: 0xffd24a, hair: 0x2a1a10, fem: 1, weapon: 'bare', hood: 0x5a3a8a },
    v7: { skin: 0xe8b890, body: 0x5a5a62, acc: 0xc0392b, hair: 0x3a2a20, weapon: 'bare', hat: 'tricorn', h: 0.9, head: 1.1 },
    smith: { skin: 0xe8b890, body: 0x8a4a2a, acc: 0x3a3a40, hair: 0x3a2a20, w: 1.2, beard: 0x3a2a20, bigbeard: 1, weapon: 'hammer' },
    alch: { skin: 0xf6d6b8, body: 0x7a3ab0, acc: 0xffd24a, hair: 0xc0392b, hat: 'wizard', robe: 1, weapon: 'wand', longhair: 1, fem: 1 },
    mentor: { skin: 0xe8c8a0, body: 0xf0ead8, acc: 0xc0392b, hair: 0xf4f4f4, beard: 0xf4f4f4, bigbeard: 1, robe: 1, weapon: 'staff' },
    trade: { skin: 0xd8a070, body: 0x2f7a6a, acc: 0xffd24a, hair: 0x1a1410, w: 1.25, hat: 'tricorn', beard: 0x1a1410, weapon: 'none', robe: 1 },
    beast: { skin: 0xe8c0a0, body: 0x6a8a3a, acc: 0x8a5a2a, hair: 0x8a4a1a, hood: 0x4a6a2a, weapon: 'staff', longhair: 1, leafy: 1, fem: 1 },
    mage: { skin: 0xf6dcc8, body: 0x3a2a8a, acc: 0x9fe8ff, hair: 0xd8c8ff, hat: 'wizard', robe: 1, weapon: 'wand', longhair: 1, fem: 1 },
    guard: { skin: 0xf0c8a0, body: 0x9aa0a8, acc: 0xc0392b, hair: 0x3a2a20, hat: 'helmet', metal: 1, weapon: 'sword', shield: 1, cape: 0xc0392b }
  };
  function mkKwami(K) {
    const g = new T.Group(), b = G(g), c = K.col, base = mat(shade(c, 0.55), { r: 0.5 }), lite = mat(c, { e: c, ei: 1.3, r: 0.3 }), wht = mat(0xffffff, { r: 0.3 }), drk = mat(0x14101a, { r: 0.3 });
    P(b, 'sph', base, 0.3, 0.27, 0.28, 0, 0.34, 0); P(b, 'sph', base, 0.17, 0.2, 0.15, 0, 0.02, 0); P(b, 'sph', lite, 0.1, 0.12, 0.06, 0, 0.02, 0.11).castShadow = false;
    for (const sx of [-1, 1]) { P(b, 'sph', wht, 0.1, 0.12, 0.05, sx * 0.12, 0.36, 0.24).castShadow = false; P(b, 'sph', drk, 0.055, 0.075, 0.03, sx * 0.12, 0.35, 0.275).castShadow = false; P(b, 'sph', base, 0.05, 0.1, 0.05, sx * 0.19, 0.04, 0.02, 0, 0, sx * 0.6); P(b, 'sph', base, 0.055, 0.07, 0.08, sx * 0.08, -0.17, 0.03); }
    P(b, 'sph', lite, 0.05, 0.02, 0.02, 0, 0.26, 0.27).castShadow = false; P(b, 'cone', lite, 0.06, 0.3, 0.06, 0, -0.05, -0.2, -2.2).castShadow = false;
    const f = K.f;
    if (f === 'ear') for (const sx of [-1, 1]) P(b, 'cone4', base, 0.1, 0.28, 0.05, sx * 0.18, 0.66, 0, 0, 0, -sx * 0.3);
    else if (f === 'horn') for (const sx of [-1, 1]) P(b, 'cone', lite, 0.05, 0.22, 0.05, sx * 0.16, 0.62, 0.02, 0, 0, -sx * 0.5).castShadow = false;
    else if (f === 'flame') { P(b, 'cone', lite, 0.12, 0.34, 0.12, 0, 0.72, 0).castShadow = false; P(b, 'cone', lite, 0.07, 0.2, 0.07, 0.1, 0.64, 0, 0, 0, -0.5).castShadow = false; }
    else if (f === 'leaf') { P(b, 'sph', lite, 0.05, 0.2, 0.1, 0, 0.72, 0, 0.4).castShadow = false; P(b, 'sph', lite, 0.04, 0.14, 0.08, 0.06, 0.66, -0.05, -0.5, 0, -0.6).castShadow = false; }
    else if (f === 'ice') for (let k = 0; k < 3; k++) P(b, 'cone6', lite, 0.05, 0.24 - Math.abs(k - 1) * 0.06, 0.05, (k - 1) * 0.12, 0.68, 0, 0, 0, -(k - 1) * 0.4).castShadow = false;
    else if (f === 'star') P(b, 'ico', lite, 0.1, 0.1, 0.1, 0, 0.74, 0).castShadow = false;
    if (f === 'wing' || f === 'star' || f === 'flame') for (const sx of [-1, 1]) P(b, 'sph', mat(c, { e: c, ei: 0.9, o: 0.7, ds: 1 }), 0.2, 0.26, 0.02, sx * 0.24, 0.16, -0.12, 0, 0, -sx * 0.6).castShadow = false;
    b.scale.setScalar(0.55); optimize(g); g.userData.body = b; return g;
  }
  function mkVillager(i) { return mkHero(NLOOK['v' + (i % 8)], 0); }
  function mkDoor(icon, out) { const g = new T.Group(), r = new T.Mesh(geo('ring'), new T.MeshBasicMaterial({ color: out ? 0x9fe8ff : 0xffe06a, transparent: true, opacity: 0.6, depthWrite: false })); r.scale.setScalar(0.9); r.position.y = 0.09; g.add(r); const sp = sprite(tex(96, 96, (c) => { c.font = '64px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(icon, 48, 52); }), 0.95, 0.95); sp.position.y = out ? 1.5 : 3.3; g.add(sp); g.userData.icon = sp; g.userData.ring = r; return g; }
  function mkNpc(look, icon) { const m = mkHero(NLOOK[look] || NLOOK.v0, 4); const s = sprite(tex(96, 96, (c) => { c.font = '64px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(icon, 48, 52); }), 0.9, 0.9); s.position.y = 3.9; m.add(s); m.userData.icon = s; return m; }

  // силуэт героя, когда его закрывают деревья и дома
  function ghost(m, hex) {
    const gm = new T.MeshBasicMaterial({ color: hex, depthFunc: T.GreaterDepth, depthWrite: false, fog: false }), list = [];
    m.traverse(o => { if (o.isMesh && !(o.material.length ? 0 : o.material.transparent)) list.push(o); });
    let gs = null;
    for (const o of list) { o.renderOrder = 2; let g; if (o.isSkinnedMesh) { gs = gs || new T.MeshBasicMaterial({ color: hex, depthFunc: T.GreaterDepth, depthWrite: false, fog: false, skinning: true }); g = new T.SkinnedMesh(o.geometry, gs); g.bind(o.skeleton, o.bindMatrix); } else g = new T.Mesh(o.geometry, gm); g.renderOrder = 1; o.add(g); }
  }
  function mkChest() {
    const g = new T.Group(), wd = mat(0x7a4a22, { r: 0.8 }), gd = mat(0xffd24a, { m: 0.85, r: 0.3 });
    P(g, 'box', wd, 1.1, 0.6, 0.75, 0, 0.3, 0); P(g, 'box', gd, 1.16, 0.1, 0.8, 0, 0.56, 0); for (const sx of [-1, 1]) P(g, 'box', gd, 0.1, 0.62, 0.8, sx * 0.4, 0.3, 0);
    const lid = G(g, 0, 0.6, -0.37); P(lid, 'cyl', wd, 0.375, 1.1, 0.375, 0, 0, 0.37, 0, 0, Math.PI / 2).scale.y = 1.1; for (const sx of [-1, 1]) P(lid, 'cyl', gd, 0.39, 0.1, 0.39, sx * 0.4, 0, 0.37, 0, 0, Math.PI / 2); P(lid, 'box', gd, 0.16, 0.2, 0.06, 0, 0.0, 0.76);
    const glow = P(g, 'sph', mat(0xffe06a, { e: 0xffd24a, ei: 2.5 }), 0.3, 0.16, 0.2, 0, 0.62, 0); glow.castShadow = false; g.userData = { lid, glow }; return g;
  }
  function mkWaystone() {
    const g = new T.Group(), st = mat(0x6a6a78, { r: 0.9, f: 1 }), cr = mat(0x9fe8ff, { e: 0x4ac8ff, ei: 2.2, r: 0.1, f: 1 });
    P(g, 'cyl6', st, 0.9, 0.3, 0.9, 0, 0.15, 0); P(g, 'cyl6', st, 0.42, 1.6, 0.42, 0, 1.0, 0); const c = P(g, 'ico', cr, 0.34, 0.6, 0.34, 0, 2.5, 0); c.castShadow = false;
    const r = new T.Mesh(geo('ring'), new T.MeshBasicMaterial({ color: 0x4ac8ff, transparent: true, opacity: 0.7, depthWrite: false })); r.scale.setScalar(1.3); r.position.y = 0.34; g.add(r); g.userData = { cr: c, ring: r }; return g;
  }
  // малые деревни в каждой земле
  function buildOutposts() {
    const pal = [null, { w: 0x7a5a3a, r: 0x3f6a34, t: 0x4a3220 }, { w: 0xe8d8b0, r: 0xc0582a, t: 0x8a6a4a }, { w: 0x5a4030, r: 0xeef4f8, t: 0x3a2a20 }, { w: 0x4a4448, r: 0x7a2a1a, t: 0x241c1e }, { w: 0xf2ead8, r: 0x8a2a2a, t: 0x4a2a22 }, { w: 0x6a6480, r: 0x3a2e58, t: 0x2a2438 }, { w: 0xd8e8e0, r: 0x2aa890, t: 0x2a4a48 }, { w: 0xf6f2e6, r: 0xd8b040, t: 0xb8a070 }, { w: 0x4a3044, r: 0x8a1a3a, t: 0x1a0a14 }, { w: 0xd8d4e8, r: 0x6ac8ff, t: 0x4a4466 }, { w: 0xb88a4a, r: 0x7a3a1a, t: 0x4a3a2a }, { w: 0xf0e4c8, r: 0x2ac8c0, t: 0xe08a6a }];
    const stone = mat(0x8a8a8a, { r: 0.95, f: 1 }), flame = mat(0xffb02a, { e: 0xff6a10, ei: 3 }), lamp = lampMat;
    for (const h of OHOUSES) {
      const c = pal[h.b], g = G(scene, h.x, terrainH(h.x, h.z), h.z), wall = mat(c.w, { r: 0.95 }), roof = mat(c.r, { r: 0.8, f: 1 }), trim = mat(c.t, { r: 0.9 }); g.rotation.y = h.rot;
      if (h.t === 'tavern') { const sg = sprite(tex(128, 128, (cx) => { cx.fillStyle = '#5a3a1e'; cx.beginPath(); cx.arc(64, 64, 60, 0, 7); cx.fill(); cx.fillStyle = '#f4e4b8'; cx.beginPath(); cx.arc(64, 64, 50, 0, 7); cx.fill(); cx.font = '64px serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('🍖', 64, 68); }), 1.4, 1.4); sg.position.set(1.3, 2.9, h.d / 2 + 0.9); g.add(sg); }
      if (h.b === 2) { P(g, 'cone6', wall, h.w * 0.62, h.h * 1.5, h.w * 0.62, 0, h.h * 0.75, 0); P(g, 'cone6', roof, h.w * 0.4, h.h * 0.7, h.w * 0.4, 0, h.h * 1.3, 0); P(g, 'box', trim, 0.9, 1.5, 0.1, 0, 0.75, h.w * 0.44, -0.42); P(g, 'cyl6', trim, 0.05, 0.9, 0.05, 0, h.h * 1.8, 0); }
      else if (h.b === 5) { P(g, 'box', stone, h.w + 0.6, 0.5, h.d + 0.6, 0, 0.25, 0); P(g, 'box', wall, h.w, h.h, h.d, 0, h.h / 2 + 0.4, 0); P(g, 'cone4', roof, h.w * 1.05, h.h * 0.55, h.d * 1.05, 0, h.h + 0.4 + h.h * 0.26, 0, 0, 0.785, 0); P(g, 'box', wall, h.w * 0.55, h.h * 0.5, h.d * 0.55, 0, h.h * 1.45 + 0.4, 0); P(g, 'cone4', roof, h.w * 0.62, h.h * 0.5, h.d * 0.62, 0, h.h * 1.95 + 0.4, 0, 0, 0.785, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) P(g, 'cyl6', mat(0xa02020, { r: 0.8 }), 0.14, h.h, 0.14, sx * (h.w / 2 + 0.1), h.h / 2 + 0.4, sz * (h.d / 2 + 0.1)); P(g, 'box', trim, 1.0, 1.6, 0.12, 0, 1.2, h.d / 2 + 0.04); P(g, 'box', winMat, 0.7, 0.7, 0.1, h.w * 0.3, h.h * 0.62, h.d / 2 + 0.03); P(g, 'box', winMat, 0.7, 0.7, 0.1, -h.w * 0.3, h.h * 0.62, h.d / 2 + 0.03); }
      else if (h.b === 7) { P(g, 'cyl', wall, h.w * 0.42, h.h * 1.5, h.w * 0.42, 0, h.h * 0.75, 0); P(g, 'hsph', mat(c.r, { e: c.r, ei: 0.9, r: 0.4 }), h.w * 0.85, h.h * 0.9, h.w * 0.85, 0, h.h * 1.4, 0); for (let k = 0; k < 5; k++) P(g, 'sph', mat(0xf2fff8, { e: 0x7dffb0, ei: 1.2 }), 0.22, 0.12, 0.22, Math.cos(k * 1.3) * h.w * 0.5, h.h * 1.4 + 0.75 * h.h * 0.6, Math.sin(k * 1.3) * h.w * 0.5).castShadow = false; P(g, 'box', trim, 0.95, 1.6, 0.12, 0, 0.9, h.w * 0.42); P(g, 'sph', winMat, 0.36, 0.36, 0.08, h.w * 0.24, h.h * 0.9, h.w * 0.37); }
      else if (h.b === 8) { P(g, 'box', stone, h.w + 0.8, 0.5, h.d + 0.8, 0, 0.25, 0); P(g, 'box', wall, h.w * 0.8, h.h, h.d * 0.8, 0, h.h / 2 + 0.5, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) P(g, 'cyl', wall, 0.2, h.h + 0.2, 0.2, sx * h.w * 0.46, h.h / 2 + 0.5, sz * h.d * 0.46); P(g, 'box', wall, h.w + 0.3, 0.3, h.d + 0.3, 0, h.h + 0.75, 0); P(g, 'cone4', roof, h.w * 0.8, h.h * 0.5, h.d * 0.8, 0, h.h + 0.9 + h.h * 0.25, 0, 0, 0.785, 0); P(g, 'box', trim, 1.0, 1.6, 0.12, 0, 1.3, h.d * 0.4 + 0.04); P(g, 'box', winMat, 0.6, 0.8, 0.1, h.w * 0.24, h.h * 0.62 + 0.3, h.d * 0.4 + 0.03); }
      else if (h.b === 11) { const br = mat(0xd8a83a, { m: 0.8, r: 0.35 }); P(g, 'box', stone, h.w + 0.3, 0.4, h.d + 0.3, 0, 0.2, 0); P(g, 'box', wall, h.w, h.h, h.d, 0, h.h / 2 + 0.2, 0); P(g, 'cyl', roof, h.d * 0.5, h.w + 0.3, h.d * 0.5, 0, h.h + 0.2, 0, 0, 0, 1.5708); P(g, 'cyl', br, 0.3, h.h * 0.9, 0.3, h.w * 0.32, h.h + 0.9, -h.d * 0.2); P(g, 'cyl', br, 0.9, 0.18, 0.9, -h.w * 0.22, h.h * 0.72, h.d / 2 + 0.06, 1.5708, 0, 0); P(g, 'sph', winMat, 0.36, 0.36, 0.08, -h.w * 0.22, h.h * 0.72, h.d / 2 + 0.16).castShadow = false; P(g, 'box', trim, 1.0, 1.7, 0.12, h.w * 0.2, 1.05, h.d / 2 + 0.04); }
      else if (h.b === 12) { P(g, 'cyl', stone, h.w * 0.56, 0.4, h.w * 0.56, 0, 0.2, 0); P(g, 'sph', wall, h.w * 0.5, h.h * 0.95, h.w * 0.5, 0, h.h * 0.7, 0); for (let k = 0; k < 6; k++) P(g, 'cone6', roof, 0.3, h.h * 0.8, 0.3, Math.cos(k * 1.047) * h.w * 0.3, h.h * 1.5, Math.sin(k * 1.047) * h.w * 0.3, Math.sin(k * 1.047) * 0.5, 0, -Math.cos(k * 1.047) * 0.5); P(g, 'sph', mat(0xffffff, { e: 0xcfffff, ei: 1.2, r: 0.2 }), 0.3, 0.3, 0.3, 0, h.h * 1.75, 0).castShadow = false; P(g, 'box', trim, 0.95, 1.6, 0.12, 0, 1.0, h.w * 0.47); for (const sx of [-1, 1]) P(g, 'sph', winMat, 0.3, 0.3, 0.08, sx * h.w * 0.27, h.h * 0.9, h.w * 0.4).castShadow = false; }
      else if (h.b === 10) { P(g, 'cyl', stone, h.w * 0.56, 0.4, h.w * 0.56, 0, 0.2, 0); P(g, 'cyl', wall, h.w * 0.44, h.h * 1.2, h.w * 0.44, 0, h.h * 0.6 + 0.2, 0); P(g, 'hsph', mat(c.r, { e: c.r, ei: 0.7, r: 0.3 }), h.w * 0.5, h.h * 0.7, h.w * 0.5, 0, h.h * 1.2 + 0.2, 0); P(g, 'ico', mat(0xffe08a, { e: 0xffe08a, ei: 2.2 }), 0.22, 0.3, 0.22, 0, h.h * 1.9 + 0.5, 0).castShadow = false; P(g, 'box', trim, 0.95, 1.7, 0.12, 0, 1.05, h.w * 0.44); for (const sx of [-1, 1]) P(g, 'sph', winMat, 0.3, 0.42, 0.08, sx * h.w * 0.25, h.h * 0.75, h.w * 0.39).castShadow = false; }
      else if (h.b === 9) { P(g, 'box', stone, h.w + 0.3, 0.4, h.d + 0.3, 0, 0.2, 0); P(g, 'box', wall, h.w, h.h, h.d, 0, h.h / 2 + 0.2, 0, 0, 0, 0.04); P(g, 'cone4', roof, h.w * 0.9, h.h * 1.3, h.d * 0.9, 0.2, h.h + 0.2 + h.h * 0.62, 0, 0, 0.785, 0.1); P(g, 'box', trim, 1.0, 1.7, 0.12, 0, 1.05, h.d / 2 + 0.04); for (const sx of [-1, 1]) P(g, 'sph', mat(0xff2a6a, { e: 0xff2a6a, ei: 1.8 }), 0.3, 0.3, 0.06, sx * h.w * 0.28, h.h * 0.7, h.d / 2 + 0.04).castShadow = false; }
      else if (h.b === 6) { P(g, 'box', stone, h.w + 0.3, 0.4, h.d + 0.3, 0, 0.2, 0); P(g, 'box', wall, h.w, h.h * 1.2, h.d, 0, h.h * 0.6 + 0.2, 0); P(g, 'cone4', roof, h.w * 0.8, h.h * 1.9, h.d * 0.8, 0, h.h * 1.2 + 0.2 + h.h * 0.95, 0, 0, 0.785, 0); for (const sx of [-1, 1]) P(g, 'cone4', roof, 0.5, 2.2, 0.5, sx * h.w * 0.42, h.h * 1.2 + 1.2, h.d * 0.3, 0, 0.785, 0); P(g, 'box', trim, 1.0, 1.8, 0.12, 0, 1.1, h.d / 2 + 0.04); P(g, 'box', mat(0xb04aff, { e: 0x8a2ae0, ei: 1.6 }), 0.5, 0.9, 0.1, h.w * 0.3, h.h * 0.75, h.d / 2 + 0.03); P(g, 'box', mat(0xb04aff, { e: 0x8a2ae0, ei: 1.6 }), 0.5, 0.9, 0.1, -h.w * 0.3, h.h * 0.75, h.d / 2 + 0.03); }
      else { P(g, 'box', stone, h.w + 0.3, 0.4, h.d + 0.3, 0, 0.2, 0); P(g, 'box', wall, h.w, h.h, h.d, 0, h.h / 2 + 0.2, 0); P(g, 'cone4', roof, h.w * 0.92, h.h * 0.95, h.d * 0.92, 0, h.h + 0.2 + h.h * 0.46, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) P(g, 'box', trim, 0.24, h.h, 0.24, sx * h.w / 2, h.h / 2 + 0.2, sz * h.d / 2); P(g, 'box', trim, 0.95, 1.6, 0.12, 0, 1.0, h.d / 2 + 0.04); P(g, 'box', winMat, 0.7, 0.7, 0.1, h.w * 0.3, h.h * 0.62, h.d / 2 + 0.03); if (h.b === 4) P(g, 'box', flame, 0.5, 0.5, 0.1, -h.w * 0.3, h.h * 0.55, h.d / 2 + 0.04); P(g, 'box', stone, 0.55, 1.2, 0.55, h.w * 0.25, h.h + 0.2 + h.h * 0.5, -h.d * 0.15); }
      g.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
    }
    for (const v of VILLAGES) {
      if (!v.b) continue; const y = terrainH(v.x, v.z), g = G(scene, v.x, y, v.z);
      for (let k = 0; k < 8; k++) P(g, 'ico', stone, 0.22, 0.16, 0.22, Math.cos(k * 0.785) * 0.75, 0.1, Math.sin(k * 0.785) * 0.75);
      for (let k = 0; k < 3; k++) P(g, 'cyl6', mat(0x4a3220), 0.07, 0.9, 0.07, 0, 0.2, 0, 1.2, k * 2.1, 0); P(g, 'cone6', flame, 0.3, 0.9, 0.3, 0, 0.6, 0).castShadow = false; P(g, 'cone6', mat(0xffe88a, { e: 0xffd24a, ei: 3 }), 0.16, 0.5, 0.16, 0, 0.5, 0).castShadow = false;
      for (const a of [1.57, 3.6, 5.8]) { const x = Math.cos(a) * 11.5, z = Math.sin(a) * 11.5; P(g, 'cyl6', mat(0x2a2a30, { m: 0.8, r: 0.4 }), 0.07, 2.6, 0.07, x, 1.3, z); P(g, 'sph', lamp, 0.2, 0.26, 0.2, x, 2.7, z).castShadow = false; }
      const tx = 6.3, tz = 2.2; P(g, 'box', mat(0x8a5e3a), 0.8, 0.8, 0.8, tx, 0.4, tz, 0, 0.3); P(g, 'box', mat(0x7a4e2a), 0.6, 0.6, 0.6, tx + 0.2, 1.1, tz + 0.1, 0, 0.8); P(g, 'cyl', mat(0x6a4a2a), 0.36, 0.9, 0.36, tx - 1.0, 0.45, tz + 0.6);
      P(g, 'box', mat(0x2a2a30, { m: 0.85, r: 0.35 }), 0.7, 0.3, 0.35, -6.2, 0.75, 2.4); P(g, 'cyl6', mat(0x5a4030), 0.3, 0.6, 0.3, -6.2, 0.3, 2.4);
      const pole = P(g, 'cyl6', mat(0x5a4030), 0.09, 5, 0.09, 0, 2.5, -7.5); P(g, 'box', mat([0, 0x3f8a4a, 0xe8a02a, 0x8fd0ff, 0xc0392b, 0xff8fc0, 0x6a2ae0, 0x2ad0b0, 0xffd24a, 0xff2a6a, 0x8ad8ff, 0xffa040, 0x2ad0c0][v.b], { ds: 1 }), 1.3, 0.8, 0.04, 0.7, 4.4, -7.5);
    }
  }

  /* ================= подписи ================= */
  function sprite(t, w, h) { const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); s.scale.set(w, h, 1); return s; }
  function mkTag(name, color) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const t = new T.CanvasTexture(c), s = sprite(t, 3.6, 0.9); t.encoding = T.sRGBEncoding;
    s.userData = { c, t, name, color: color || '#fff', hp: -1 }; setTag(s, name, 1); return s;
  }
  function setTag(s, name, hp, color) {
    const u = s.userData, nb = hp < 0; hp = nb ? -1 : Math.round(clamp(hp, 0, 1) * 50) / 50; if (u.hp === hp && u.name === name && (!color || color === u.color)) return;
    u.hp = hp; u.name = name; if (color) u.color = color; const x = u.c.getContext('2d'); x.clearRect(0, 0, 256, 64);
    x.font = '700 24px system-ui,sans-serif'; { const tw = x.measureText(name).width; if (tw > 246) x.font = '700 ' + Math.max(13, Math.floor(24 * 246 / tw)) + 'px system-ui,sans-serif'; } x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 5; x.strokeStyle = 'rgba(0,0,0,.75)'; x.strokeText(name, 128, 20); x.fillStyle = u.color; x.fillText(name, 128, 20);
    if (nb) { u.t.needsUpdate = true; return; } x.fillStyle = 'rgba(0,0,0,.7)'; x.fillRect(48, 40, 160, 14); x.fillStyle = hp > 0.5 ? '#4ade80' : hp > 0.25 ? '#facc15' : '#f43f5e'; x.fillRect(50, 42, 156 * hp, 10); u.t.needsUpdate = true;
  }

  /* ================= эффекты ================= */
  let pGeo, pPos, pCol, pSize, pN = 0, pMax = 0, pts; const pv = [];
  const fxList = [];
  function buildFx() {
    pMax = Q.parts; pPos = new Float32Array(pMax * 3); pCol = new Float32Array(pMax * 4); pSize = new Float32Array(pMax);
    pGeo = new T.BufferGeometry(); pGeo.setAttribute('position', new T.BufferAttribute(pPos, 3)); pGeo.setAttribute('col', new T.BufferAttribute(pCol, 4)); pGeo.setAttribute('size', new T.BufferAttribute(pSize, 1));
    pts = new T.Points(pGeo, new T.ShaderMaterial({ transparent: true, depthWrite: false,
      vertexShader: 'attribute float size;attribute vec4 col;varying vec4 vC;void main(){vC=col;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*(' + (620 * Math.min(window.devicePixelRatio || 1, Q.pr)).toFixed(1) + '/-mv.z);gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'varying vec4 vC;\nvoid main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;float a=smoothstep(.5,.12,d);vec3 c=pow(vC.rgb,vec3(2.2));gl_FragColor=vec4(mix(c,vec3(1.),smoothstep(.2,.0,d)*.6)*1.5,vC.a*a);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' }));
    pts.frustumCulled = false; scene.add(pts);
    for (let i = 0; i < pMax; i++) pv.push({ on: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, g: 0, s: 1, r: 1, gr: 1, b: 1 });
  }
  let pCur = 0;
  function part(x, y, z, vx, vy, vz, hex, size, life, grav) {
    const p = pv[pCur]; pCur = (pCur + 1) % pMax; p.on = 1; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.life = p.max = life; p.g = grav || 0; p.s = size; p.r = (hex >> 16 & 255) / 255; p.gr = (hex >> 8 & 255) / 255; p.b = (hex & 255) / 255;
  }
  function burst(x, y, z, hex, n, sp, size, life, grav) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, e = Math.random() * Math.PI - Math.PI / 2, s = sp * (0.4 + Math.random() * 0.6); part(x, y, z, Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s + sp * 0.3, Math.sin(a) * Math.cos(e) * s, hex, (size || 0.5) * (0.6 + Math.random() * 0.7), (life || 0.6) * (0.6 + Math.random() * 0.6), grav == null ? 6 : grav); } }
  function ringBurst(x, y, z, hex, n, rad) { for (let i = 0; i < n; i++) { const a = i / n * 6.283, s = rad * 2.2; part(x, y, z, Math.cos(a) * s, 0.6, Math.sin(a) * s, hex, 0.55, 0.45, 0); } }
  function fxMesh(g, color, op, add) { const m = new T.Mesh(geo(g), new T.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide, blending: add ? T.AdditiveBlending : T.NormalBlending })); scene.add(m); return m; }
  function ring(x, z, rad, hex, dur, fill) { const y = terrainH(x, z) + 0.14; const m = fxMesh('ring', hex, 0.95); m.position.set(x, y, z); let f = null; if (fill) { f = fxMesh('disc', hex, 0.25); f.position.set(x, y - 0.02, z); f.scale.setScalar(rad); } fxList.push({ t: 0, d: dur, up(k) { const s = fill ? rad : rad * (0.25 + 0.75 * Math.min(1, k * 1.6)); m.scale.setScalar(s); m.material.opacity = fill ? 0.5 + 0.5 * Math.sin(k * 30) : 0.95 * (1 - k); if (f) f.material.opacity = 0.12 + k * 0.3; }, end() { kill(m); if (f) kill(f); } }); }
  function slash(x, y, z, rot, rg, arc, hex) { const g = new T.RingGeometry(rg * 0.55, rg, 18, 1, Math.PI / 2 - arc, arc * 2); g.rotateX(-Math.PI / 2); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.85, depthWrite: false, side: T.DoubleSide })); m.position.set(x, y, z); m.rotation.y = rot + Math.PI; scene.add(m); fxList.push({ t: 0, d: 0.22, up(k) { m.material.opacity = 0.85 * (1 - k); m.scale.setScalar(0.8 + k * 0.3); }, end() { scene.remove(m); g.dispose(); m.material.dispose(); } }); }
  function pillar(x, y, z, hex, h, dur) { const m = fxMesh('cyl', hex, 0.6, true); m.position.set(x, y + (h || 8) / 2, z); fxList.push({ t: 0, d: dur || 1, up(k) { const w = 1.1 * (1 - k) + 0.1; m.scale.set(w, h || 8, w); m.material.opacity = 0.6 * (1 - k); }, end() { kill(m); } }); }
  function meteor(x, z, rad, hex, dur) { const y0 = terrainH(x, z); const m = fxMesh('ico1', hex, 1); m.scale.setScalar(rad * 0.3); fxList.push({ t: 0, d: dur, up(k) { m.position.set(x + (1 - k) * 6, y0 + (1 - k) * 22, z - (1 - k) * 3); m.rotation.x += 0.3; part(m.position.x, m.position.y, m.position.z, 0, 1, 0, hex, 1.1, 0.4, 0); }, end() { kill(m); } }); }
  function kill(m) { scene.remove(m); m.material.dispose(); }
  function mkProj(el, opts) {
    const hex = opts.hex || EL[el] || 0xffffff, g = new T.Group(), r = (opts.rad || 0.6) * 0.5;
    if (opts.arrow) { const a = new T.Mesh(geo('cyl6'), new T.MeshBasicMaterial({ color: 0xf4ead8 })); a.scale.set(0.035, 1.2, 0.035); a.rotation.x = Math.PI / 2; g.add(a); const h = new T.Mesh(geo('cone4'), new T.MeshBasicMaterial({ color: hex })); h.scale.set(0.09, 0.26, 0.09); h.rotation.x = Math.PI / 2; h.position.z = 0.66; g.add(h); }
    else { const c = new T.Mesh(geo('sphl'), new T.MeshBasicMaterial({ color: 0xffffff })); c.scale.setScalar(r * 0.6); g.add(c); const o = new T.Mesh(geo('sphl'), new T.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.55, depthWrite: false })); o.scale.setScalar(r * 1.25); g.add(o); }
    g.userData.hex = hex; scene.add(g); return g;
  }
  function rmProj(g) { scene.remove(g); g.traverse(o => { if (o.isMesh) o.material.dispose(); }); }
  function updateFx(dt) {
    for (let i = fxList.length - 1; i >= 0; i--) { const f = fxList[i]; f.t += dt; if (f.t >= f.d) { f.end(); fxList.splice(i, 1); } else f.up(f.t / f.d); }
    for (let i = 0; i < pMax; i++) {
      const p = pv[i]; if (!p.on) { pCol[i * 4 + 3] = 0; continue; }
      p.life -= dt; if (p.life <= 0) { p.on = 0; pCol[i * 4 + 3] = 0; pSize[i] = 0; continue; }
      p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const k = p.life / p.max;
      pPos[i * 3] = p.x; pPos[i * 3 + 1] = p.y; pPos[i * 3 + 2] = p.z; pCol[i * 4] = p.r; pCol[i * 4 + 1] = p.gr; pCol[i * 4 + 2] = p.b; pCol[i * 4 + 3] = Math.min(1, k * 2); pSize[i] = p.s * (0.5 + k * 0.5);
    }
    pGeo.attributes.position.needsUpdate = true; pGeo.attributes.col.needsUpdate = true; pGeo.attributes.size.needsUpdate = true;
  }
  // ночные светлячки и искры биомов вокруг игрока
  let ambT = 0;
  function ambient(dt, px, py, pz) {
    ambT -= dt; if (ambT > 0) return; ambT = 0.12; const b = biomeAt(px, pz), a = Math.random() * 6.283, d = 4 + Math.random() * 16, x = px + Math.cos(a) * d, z = pz + Math.sin(a) * d, y = terrainH(x, z);
    if (b === 5) { part(x, y + 7 + Math.random() * 3, z, 0.9, -1.3, 0.4, Math.random() < 0.5 ? 0xffb7d5 : 0xffd8e8, 0.2, 4.6, 0); if (Math.random() < 0.5) part(px + (Math.random() - 0.5) * 18, y + 8, pz + (Math.random() - 0.5) * 14, 0.9, -1.3, 0.4, 0xffc4dc, 0.18, 4.6, 0); }
    else if (b === 7) part(x, y + 0.3, z, (Math.random() - 0.5) * 0.5, 0.7, (Math.random() - 0.5) * 0.5, Math.random() < 0.5 ? 0x7dffb0 : 0x4ad0ff, 0.24, 3.4, 0);
    else if (b === 8) part(x, y + 6 + Math.random() * 3, z, 0.5, -0.9, 0.2, Math.random() < 0.5 ? 0xfff0b8 : 0xffffff, 0.2, 4.4, 0);
    else if (b === 11) part(x, y + 0.5, z, (Math.random() - 0.5) * 0.4, 1.6, (Math.random() - 0.5) * 0.4, 0xe8e0d0, 0.5, 2.6, 0);
    else if (b === 12) part(x, y + 0.3, z, (Math.random() - 0.5) * 0.3, 1.9, (Math.random() - 0.5) * 0.3, Math.random() < 0.7 ? 0xcfffff : 0x7dffe0, 0.2, 3.6, 0);
    else if (b === 10) { part(x, y + 1 + Math.random() * 7, z, 0, 0.12, 0, Math.random() < 0.7 ? 0xffffff : 0xffe08a, 0.16, 3.6, 0); if (Math.random() < 0.18) part(x, y + 12, z, 7, -6, 2, 0x9fd8ff, 0.3, 1.6, 0); }
    else if (b === 9) part(x, y + 0.4, z, (Math.random() - 0.5) * 1.2, 1.3, (Math.random() - 0.5) * 1.2, Math.random() < 0.6 ? 0xff2a6a : 0x8a2ae0, 0.24, 2.8, 0);
    else if (b === 6) part(x, y + 0.3, z, (Math.random() - 0.5) * 0.4, 0.9, 0, Math.random() < 0.5 ? 0xb04aff : 0x7be06a, 0.22, 3, 0);
    else if (b === 3) part(x, y + 8, z, 0.6, -2.2, 0.3, 0xffffff, 0.22, 3.4, 0);
    else if (b === 4) part(x, y + 0.2, z, 0, 1.6, 0, 0xff7a2a, 0.24, 2.2, -0.4);
    else if (dayF < 0.5 && b < 2) part(x, y + 0.6 + Math.random() * 1.5, z, (Math.random() - 0.5) * 0.5, 0.15, (Math.random() - 0.5) * 0.5, 0xd8ff6a, 0.26, 2.6, 0);
    else if (b === 2 && Math.random() < 0.4) part(x, y + 0.3, z, 2.2, 0.3, 0.6, 0xf2d8a0, 0.2, 1.6, 0);
  }

  /* ================= камера ================= */
  const tmp = new T.Vector3();
  let camZ = 1;
  function zoom(k, abs) { camZ = abs ? k : clamp(camZ * k, 0.5, 1.25); cullS.x = 1e9; return camZ; }
  function cam(x, y, z, dt, snap) {
    const port = camera.aspect < 1, dist = (port ? 22 : 15.5) * camZ, k = snap ? 1 : Math.min(1, dt * 6);
    tmp.set(x, y + dist * 0.76, z + dist * 0.72); camPos.lerp(tmp, k); tmp.set(x, y + 1.2, z - 1.6); camLook.lerp(tmp, k);
    camera.position.copy(camPos);
    if (shake > 0) { camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; shake = Math.max(0, shake - dt * 2.5); }
    camera.lookAt(camLook);
  }
  function camOrbit(cx, cy, cz, rad, h, ang) { camera.position.set(cx + Math.cos(ang) * rad, cy + h, cz + Math.sin(ang) * rad); camPos.copy(camera.position); camLook.set(cx, cy + 1.1, cz); camera.lookAt(camLook); }
  function camFix(px, py, pz, lx, ly, lz) { camera.position.set(px, py, pz); camPos.copy(camera.position); camLook.set(lx, ly, lz); camera.lookAt(camLook); }
  function toScreen(x, y, z) { tmp.set(x, y, z).project(camera); return { x: (tmp.x * 0.5 + 0.5) * window.innerWidth, y: (-tmp.y * 0.5 + 0.5) * window.innerHeight, ok: tmp.z < 1 }; }
  const ray = new T.Raycaster(), pl = new T.Plane(new T.Vector3(0, 1, 0), 0), hit = new T.Vector3();
  function pickGround(sx, sy, y) { ray.setFromCamera({ x: sx / window.innerWidth * 2 - 1, y: -(sy / window.innerHeight) * 2 + 1 }, camera); pl.constant = -y; return ray.ray.intersectPlane(pl, hit) ? { x: hit.x, z: hit.z } : null; }
  function mapImage(n, W) {
    const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n);
    if (W && W.b) { const col = BIOMES[W.b].col; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const lx = (i / n * 2 - 1) * W.R, lz = (j / n * 2 - 1) * W.R, d = Math.hypot(lx, lz), o = (j * n + i) * 4; if (d > W.R - 14) { im.data[o + 3] = 0; continue; } const k = 0.8 + vnoise((W.cx + lx) * 0.03 + 9, (W.cz + lz) * 0.03 + 3) * 0.7; let r = col[0] * k * 1.25, g = col[1] * k * 1.25, b = col[2] * k * 1.35; if (W.b === 5 && k > 1.2) { r = 0.9; g = 0.62; b = 0.74; } if (d < 15 || (Math.abs(lx) < 3 && lz > 0 && lz < 34)) { r = 0.75; g = 0.62; b = 0.46; } im.data[o] = Math.min(255, r * 255); im.data[o + 1] = Math.min(255, g * 255); im.data[o + 2] = Math.min(255, b * 255); im.data[o + 3] = 235; } x.putImageData(im, 0, 0); return c; }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const wx = (i / n * 2 - 1) * WR, wz = (j / n * 2 - 1) * WR, d = Math.hypot(wx, wz), o = (j * n + i) * 4;
      if (d > MOVE_R + 8) { im.data[o + 3] = 0; continue; }
      const w = biomeW(wx, wz); let r = 0, g = 0, b = 0; for (let k = 0; k < 5; k++) { r += BIOMES[k].col[0] * w[k]; g += BIOMES[k].col[1] * w[k]; b += BIOMES[k].col[2] * w[k]; }
      if (isWater(wx, wz)) { r = 0.23; g = 0.63; b = 0.85; } if (d < VR) { r = 0.75; g = 0.62; b = 0.42; }
      im.data[o] = r * 255; im.data[o + 1] = g * 255; im.data[o + 2] = b * 255; im.data[o + 3] = 235;
    }
    x.putImageData(im, 0, 0); return c;
  }
  function dispose(o) { if (o.userData.st) { const i = STAT.findIndex(q => q.o === o); if (i >= 0) STAT.splice(i, 1); o.userData.st = 0; }
    o.traverse(m => { if (m.isSprite && m.material.map) { m.material.map.dispose(); m.material.dispose(); } else if (m.isSkinnedMesh) { if (m.skeleton && m.skeleton.boneTexture) m.skeleton.boneTexture.dispose(); } else if (m.isMesh && m.userData.own) m.geometry.dispose(); }); if (o.parent) o.parent.remove(o); }
  return { init, resize, zoom, mkDoor, mkVillager, mkKwami, stone, camFix, updateEnv, updateFx, ambient, cam, camOrbit, toScreen, pickGround, mapImage, mkHero, animHero, mkMob, animMob, mkNpc, mkChest, mkWaystone, ghost, mkTag, setTag, mkProj, rmProj, burst, ringBurst, ring, slash, pillar, meteor, part, dispose,
    scale: k => { renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, Q.pr) * k); resize(); },
    add: (o, st) => { scene.add(o); if (st) regStatic(o, o.position.x, o.position.z, st === true || st === 1 ? 8 : st); }, render, cull, get stat() { let on = 0; for (const q of STAT) if (q.on) on++; return { st: STAT.length, on, cells: ICELLS.size, vis: cullS.vis.length }; }, shake: v => { shake = Math.max(shake, v); }, get dayF() { return dayF; }, get q() { return qn; }, get scene() { return scene; }, get info() { return renderer.info; }, setTod: v => { todFix = v; } };
})();
