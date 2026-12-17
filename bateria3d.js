/* Bateria 3D do Bateria Score
   Kit acústico em medidas reais e um baterista articulado que toca a partitura aberta no app, junto com o som:
   mesmos tempos, acentos, notas fantasma, dinâmicas, mãos (D/E), flam e drag, chimbal fechado, meio aberto e aberto
   (o pé abre e fecha), pé do chimbal e bumbo com o calcanhar levantado. Golpes com antebraço e punho (técnica Moeller).
   Foco numa peça só, com a câmera nas mãos, e o nome Leandro Vidotto na pele frontal do bumbo.
   Precisa de three.min.js (r149) já carregado. Uso: Bateria3D.open(cfg), Bateria3D.close(), Bateria3D.isOpen().
   cfg: {host, btn, player, play(), stop(), preview(inst, vel), loops(), dyn} */
(function () {
'use strict';
let api = null;
window.Bateria3D = {
  isOpen: () => !!(api && api.isOpen()),
  open(cfg) { if (!api) api = boot(cfg); api.show(); },
  close() { if (api) api.hide(); },
  // filmagem para o vídeo MP4: Bateria3D.film(cfg, {tl, focus, cut}) -> {frame(tau, shot, u), shapes, where(inst), dispose()}
  film(cfg, o) { if (!api) api = boot(cfg); return api.film(o); },
  focusList(cfg) { if (!api) api = boot(cfg); return api.focusList(); },
  focusKey(cfg) { if (!api) api = boot(cfg); return api.focusKey(); },
  get _t() { return api && api._t; }
};

function boot(cfg) {
const THREE = window.THREE;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rad = d => d * Math.PI / 180;
const S = {hi: true, turn: 0, ex: 0, spin: false, vis: {}};

/* ---------- painel: barra de controles e área 3D, no topo da partitura ---------- */
const css = `
@font-face{font-family:'LV Titulo';src:url('fonts/texgyreadventor-bold.otf') format('opentype');font-weight:700;font-display:swap}
#b3Panel{position:sticky;top:0;z-index:7;background:#11151a;color:#e4e9ef;border-bottom:1px solid #000;font-family:inherit}
#b3Panel[hidden]{display:none}
#b3Panel .b3bar{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:6px 8px}
#b3Panel button,#b3Panel select{min-height:36px;border-radius:9px;border:1px solid #3a434e;background:#1f252d;color:#e9eef3;font-weight:600;font-size:14px;line-height:1;font-family:inherit;padding:0 10px}
#b3Panel #b3Focus{flex:1;min-width:0}
#b3Panel select{padding:0 6px;max-width:100%}
#b3Panel button[aria-pressed=true]{background:#3d4957;border-color:#8696aa}
#b3Panel #b3Play{background:#1f8f4e;border-color:#2fb067;color:#fff;min-width:96px}
#b3Panel #b3Play[aria-pressed=true]{background:#7a2e2e;border-color:#b85454}
#b3Panel .b3row{display:flex;gap:6px;width:100%;align-items:center}
#b3Panel .b3row select{flex:1;min-width:0}
#b3Panel .b3vp{position:relative;height:clamp(190px,32vh,520px);background:radial-gradient(120% 90% at 50% 38%,#2b333c 0%,#1b2027 55%,#0f1216 100%)}
#b3Panel canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab}
#b3Panel .b3load{position:absolute;inset:0;display:grid;place-items:center;color:#a9b4c0;font-size:15px;text-align:center;padding:16px}
#b3Panel .b3load[hidden]{display:none}
#b3Panel .b3hint{position:absolute;left:10px;right:10px;bottom:6px;margin:0;font-size:12px;color:#9aa6b3;text-shadow:0 1px 3px #000;pointer-events:none}
#b3Panel .b3toast{position:absolute;left:50%;top:10px;transform:translateX(-50%);padding:6px 12px;border-radius:16px;background:rgba(15,18,22,.88);border:1px solid #3a434e;font-size:14px;font-weight:700;opacity:0;transition:opacity .2s;pointer-events:none}
#b3Panel .b3toast.on{opacity:1}
#b3Panel.full{position:fixed;inset:0;z-index:90;display:flex;flex-direction:column;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}
#b3Panel.full .b3vp{flex:1;height:auto}
@media (min-width:760px){#b3Panel .b3row{display:contents}#b3Panel .b3vp{height:clamp(260px,46vh,560px)}}
@media (prefers-reduced-motion:reduce){#b3Panel *{transition:none!important}}`;
const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
const panel = document.createElement('section');
panel.id = 'b3Panel'; panel.hidden = true; panel.setAttribute('aria-label', 'Bateria 3D');
panel.innerHTML = `<div class="b3bar"><button id="b3Play" aria-pressed="false">▶ Tocar</button><select id="b3Focus" aria-label="Foco"></select><button id="b3Full" aria-pressed="false" aria-label="Tela cheia">⤢</button><button id="b3Close" aria-label="Fechar a bateria 3D">✕</button>
<div class="b3row"><select id="b3View" aria-label="Câmera"></select><button id="b3Spin" aria-pressed="false" aria-label="Girar 360°">⟳ 360°</button></div></div>
<div class="b3vp"><canvas id="b3Cv" aria-label="Bateria em 3D. Arraste para girar, use a pinça para aproximar e toque numa peça para ouvir."></canvas><div class="b3load" id="b3Load">Montando a bateria e o baterista…</div><div class="b3toast" id="b3Toast" role="status"></div><p class="b3hint">Arraste para girar · pinça para zoom · toque numa peça para ouvir</p></div>`;
cfg.host.insertBefore(panel, cfg.host.firstChild);
const E = id => panel.querySelector('#' + id);
const cv = E('b3Cv'), vp = panel.querySelector('.b3vp');

/* ---------- cena ---------- */
const C = h => new THREE.Color(h).convertSRGBToLinear();
// preserveDrawingBuffer: o vídeo MP4 copia os quadros do 3D para a cena 2D; no Safari, sem isso, a cópia pode sair vazia
const renderer = new THREE.WebGLRenderer({canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.16;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setClearColor(0x000000, 0);

const scene = new THREE.Scene();
scene.background = C(0x0b0e13);
scene.fog = new THREE.FogExp2(C(0x0b0e13), .045);
const camera = new THREE.PerspectiveCamera(32, 1, .05, 80);
const HOME = new THREE.Vector3(0, .74, 0);
const controls = {target: HOME.clone()};
let dirty = 2;
const poke = () => { dirty = 2; };
const tmp = new THREE.Vector3(), sph = new THREE.Spherical(), UP = new THREE.Vector3(0, 1, 0);
const V = (x, y, z) => new THREE.Vector3(x, y, z), V2 = (x, y) => new THREE.Vector2(x, y);
function getS() { sph.setFromVector3(tmp.subVectors(camera.position, controls.target)); return {r: sph.radius, ph: sph.phi, th: sph.theta}; }
function setS(r, ph, th) {
  sph.set(clamp(r, .6, 9), clamp(ph, .02, 1.56), th);
  camera.position.copy(controls.target).add(tmp.setFromSpherical(sph));
  camera.lookAt(controls.target);
  poke();
}
/* ---------- reflexos de estúdio: painéis de luz quente, fria e de recorte ---------- */
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c) { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }
{
  const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(), pg = new THREE.PlaneGeometry(4.2, 5.2);
  es.background = new THREE.Color(0x090b0e);
  [[0xfff8eb, 0, 8, 0], [0xffd59e, 8, 3.5, 5], [0x8cc8ff, -8, 3.5, 3], [0xfef08a, 0, 4.5, -8]].forEach(([col, x, y, z]) => {
    const m = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({color: col, side: THREE.DoubleSide}));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m);
  });
  scene.environment = pm.fromScene(es, .035).texture;
  pm.dispose();
}

/* ---------- luzes ---------- */
const hemi = new THREE.HemisphereLight(C(0xe0f2fe), C(0x1c1917), .3);
const key = new THREE.DirectionalLight(C(0xfff5e6), 1.8);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, {left: -2.2, right: 2.2, top: 2.2, bottom: -2.2, near: .5, far: 15});
key.shadow.bias = -.0004;
key.shadow.normalBias = .015;
key.shadow.camera.updateProjectionMatrix();
key.target.position.set(0, .6, 0);
const rim = new THREE.SpotLight(C(0xfbbf24), 1.6, 15, Math.PI / 4, .45);
rim.position.set(-1.4, 4.4, -4.2);
rim.target.position.set(0, .8, 0);
const fill = new THREE.DirectionalLight(C(0x93c5fd), .55);
fill.position.set(-4.2, 2.8, 2.6);
scene.add(hemi, key, key.target, rim, rim.target, fill);
let lightK = 1, lightA = 35;
function placeKey() {
  const a = rad(lightA);
  key.position.set(Math.sin(a) * 4, 5.2, Math.cos(a) * 4);
  key.intensity = 1.8 * lightK; hemi.intensity = .3 * lightK; rim.intensity = 1.6 * lightK; fill.intensity = .55 * lightK;
  poke();
}
placeKey();

/* ---------- texturas ---------- */
function woodTex() {
  // folheado de madeira com figura flameada que corre em volta do casco, tom castanho, e degradê preto forte
  // nas duas bordas (black burst), com verniz brilhante por cima, como a bateria das imagens.
  // Ruído periódico na horizontal: a textura dá a volta no casco sem emenda
  const W = 1024, H = 384, [c, g] = cnv(W, H), [b, h] = cnv(W, H), im = g.createImageData(W, H), bm = h.createImageData(W, H);
  const P = new Uint8Array(512); for (let i = 0; i < 256; i++) P[i] = i;
  let sd = 9; const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 255; i > 0; i--) { const j = (rr() * (i + 1)) | 0, t = P[i]; P[i] = P[j]; P[j] = t; }
  for (let i = 0; i < 256; i++) P[i + 256] = P[i];
  const hs = (i, j) => P[P[i & 255] + (j & 255)] / 255;
  const vn = (x, y, per) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const x0 = ((xi % per) + per) % per, x1 = (x0 + 1) % per, a = hs(x0, yi), bb = hs(x1, yi), cc = hs(x0, yi + 1), d = hs(x1, yi + 1);
    return a + (bb - a) * u + (cc - a) * v + (a - bb - cc + d) * u * v;
  };
  const fbm = (x, y, per) => { let s = 0, a = .5, f = 1; for (let o = 0; o < 4; o++) { s += a * vn(x * f, y * f, per * f); a *= .5; f *= 2; } return s; };
  const NX = 5, NY = 2, TAU = Math.PI * 2;
  for (let y = 0; y < H; y++) {
    const fy = y / H, e = Math.min(fy, 1 - fy), q = Math.min(1, Math.max(0, (e - .02) / .3)), burst = Math.pow(q * q * (3 - 2 * q), 1.35);
    for (let x = 0; x < W; x++) {
      const px = x / W * NX, py = fy * NY, qx = fbm(px, py, NX), qy = fbm(px + 5, py + 1.7, NX);
      const w = fbm(px + 1.8 * qx, py + 1.8 * qy, NX), ww = fbm(px * 3 + 7, py * 3, NX * 3);
      const fig = .5 + .5 * Math.sin((fy * 7 + w * 3.6 + qx * 1.2) * TAU), fine = .5 + .5 * Math.sin((fy * 46 + w * 12 + ww * 5) * TAU);
      let k = .42 + .16 * fig + .07 * fine + .75 * (w - .5) + .28 * (ww - .5);
      k = Math.max(0, Math.min(1, k));
      const r = 50 + 136 * k, gg = 32 + 96 * k, bl = 20 + 62 * k;
      const o = (y * W + x) * 4;
      im.data[o] = 8 + (r - 8) * burst; im.data[o + 1] = 6 + (gg - 6) * burst; im.data[o + 2] = 5 + (bl - 5) * burst; im.data[o + 3] = 255;
      const bv = 128 + (fig - .5) * 36 + (fine - .5) * 22; bm.data[o] = bm.data[o + 1] = bm.data[o + 2] = bv; bm.data[o + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0); h.putImageData(bm, 0, 0);
  const map = tex(c), bump = new THREE.CanvasTexture(b);
  map.wrapS = bump.wrapS = THREE.RepeatWrapping;
  return {map, bump};
}
// piso de estúdio: tacos de madeira escura
function plankTex() {
  const W = 1024, [c, g] = cnv(W, W), n = 12, pw = W / n;
  g.fillStyle = '#120c08'; g.fillRect(0, 0, W, W);
  for (let i = 0; i < n; i++) {
    let y = -Math.random() * 600;
    while (y < W) {
      const L = 320 + Math.random() * 480, t = Math.random();
      g.fillStyle = `rgb(${44 + t * 22 | 0},${29 + t * 15 | 0},${20 + t * 10 | 0})`;
      g.fillRect(i * pw + 1.5, y + 1.5, pw - 3, L - 3);
      for (let k = 0; k < 9; k++) {
        const gx = i * pw + 4 + Math.random() * (pw - 8);
        g.strokeStyle = `rgba(${Math.random() < .5 ? '10,6,3' : '120,82,52'},${.12 + Math.random() * .18})`; g.lineWidth = .7 + Math.random() * 1.4;
        g.beginPath(); g.moveTo(gx, y + 2); for (let yy = y; yy < y + L; yy += 24) g.lineTo(gx + Math.sin(yy * .02 + k) * 2.5, yy); g.stroke();
      }
      y += L;
    }
  }
  const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// parede de estúdio: painéis acústicos quadrados de tecido preto, ripas verticais de carvalho e sanca com LED quente no alto
function wallTex() {
  const W = 2048, H = 640, [c, g] = cnv(W, H), [e, ge] = cnv(W, H), mx = W / 7, my = H / 4.6, yy = m => H - m * my;
  g.fillStyle = '#0c0d10'; g.fillRect(0, 0, W, H); ge.fillStyle = '#000'; ge.fillRect(0, 0, W, H);
  g.fillStyle = '#050506'; g.fillRect(0, yy(.1), W, .1 * my);
  const tiles = (x0, x1) => {
    const n = Math.max(1, Math.round((x1 - x0) / mx / .64)), tw = (x1 - x0) / n, gx = .022 * mx, gy = .022 * my;
    for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) {
      const x = x0 + i * tw + gx / 2, y = yy(.24 + (j + 1) * .64 - .02), w = tw - gx, hh = .62 * my - gy;
      g.fillStyle = '#030304'; g.fillRect(x - 2, y - 2, w + 4, hh + 4);
      const t = .88 + Math.random() * .2;
      g.fillStyle = `rgb(${23 * t | 0},${24 * t | 0},${28 * t | 0})`; g.fillRect(x, y, w, hh);
      const sh = g.createLinearGradient(0, y, 0, y + hh); sh.addColorStop(0, 'rgba(255,255,255,.06)'); sh.addColorStop(.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.18)');
      g.fillStyle = sh; g.fillRect(x, y, w, hh);
      for (let k = 0; k < 220; k++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * .045})`; g.fillRect(x + Math.random() * (w - 2), y + Math.random() * (hh - 2), 2, 2); }
    }
  };
  const slats = (x0, x1) => {
    g.fillStyle = '#050403'; g.fillRect(x0, yy(4.06), x1 - x0, 3.92 * my);
    const step = .044 * mx, sw = .03 * mx;
    for (let x = x0 + (step - sw) / 2; x + sw <= x1; x += step) {
      const t = Math.random(), gr = g.createLinearGradient(x, 0, x + sw, 0);
      gr.addColorStop(0, `rgb(${184 + t * 26 | 0},${124 + t * 20 | 0},${70 + t * 14 | 0})`); gr.addColorStop(1, `rgb(${132 + t * 22 | 0},${86 + t * 16 | 0},${44 + t * 10 | 0})`);
      g.fillStyle = gr; g.fillRect(x, yy(4.02), sw, 3.86 * my);
      for (let k = 0; k < 3; k++) { g.fillStyle = `rgba(70,40,18,${.15 + Math.random() * .15})`; g.fillRect(x + Math.random() * sw, yy(4.02), 1, 3.86 * my); }
    }
  };
  slats(0, .8 * mx); tiles(.8 * mx, 3.4 * mx); slats(3.4 * mx, 4.2 * mx); tiles(4.2 * mx, 7 * mx);
  // sanca: faixa escura no alto e fita de LED que lava a parede de cima para baixo
  const ly = yy(4.38);
  g.fillStyle = '#060607'; g.fillRect(0, 0, W, ly);
  const glow = g.createLinearGradient(0, ly, 0, ly + 1.1 * my);
  glow.addColorStop(0, 'rgba(255,176,96,.34)'); glow.addColorStop(.35, 'rgba(255,160,80,.12)'); glow.addColorStop(1, 'rgba(255,160,80,0)');
  g.fillStyle = glow; g.fillRect(0, ly, W, 1.1 * my);
  g.fillStyle = '#ffd9a6'; g.fillRect(0, ly - 3, W, 6);
  ge.fillStyle = '#ffb764'; ge.fillRect(0, ly - 3, W, 6);
  const eg = ge.createLinearGradient(0, ly, 0, ly + .5 * my); eg.addColorStop(0, 'rgba(255,150,70,.35)'); eg.addColorStop(1, 'rgba(255,150,70,0)');
  ge.fillStyle = eg; ge.fillRect(0, ly, W, .5 * my);
  const m = tex(c), em = tex(e); m.wrapS = em.wrapS = THREE.RepeatWrapping; m.repeat.set(2, 1); em.repeat.set(2, 1);
  return {m, em};
}
function oldWoodTex() {
  const W = 1024, H = 512, [c, g] = cnv(W, H), [b, h] = cnv(W, H);
  const gr = g.createLinearGradient(0, 0, 0, H);
  [[0, '#070606'], [.15, '#24140b'], [.35, '#8f582c'], [.5, '#be8148'], [.65, '#8f582c'], [.85, '#24140b'], [1, '#070606']].forEach(q => gr.addColorStop(q[0], q[1]));
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  h.fillStyle = '#808080'; h.fillRect(0, 0, W, H);
  for (let i = 0; i < 520; i++) {
    const y = Math.random() * H, dark = i % 2 === 0, a = .12 + Math.random() * .18, f = (1 + (Math.random() * 5 | 0)) * Math.PI * 2 / W, amp = 1 + Math.random() * 4, ph = Math.random() * 6;
    g.strokeStyle = dark ? `rgba(18,9,4,${a})` : `rgba(235,182,122,${a * .8})`;
    h.strokeStyle = dark ? 'rgba(100,100,100,.35)' : 'rgba(156,156,156,.35)';
    g.lineWidth = h.lineWidth = .6 + Math.random() * 2;
    g.beginPath(); h.beginPath();
    for (let x = 0; x <= W; x += 16) { const yy = y + Math.sin(x * f + ph) * amp; g.lineTo(x, yy); h.lineTo(x, yy); }
    g.stroke(); h.stroke();
  }
  const map = tex(c), bump = new THREE.CanvasTexture(b);
  map.wrapS = bump.wrapS = THREE.RepeatWrapping;
  return {map, bump};
}
function rugTex() {
  const W = 1024, [c, g] = cnv(W, W);
  g.fillStyle = '#18191c'; g.fillRect(0, 0, W, W);
  g.fillStyle = 'rgba(255,255,255,.035)';
  for (let y = 0; y < W; y += 4) for (let x = (y / 4 % 2) * 2; x < W; x += 4) g.fillRect(x, y, 2, 2);
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .12})`; g.fillRect(Math.random() * W, Math.random() * W, 3, 3); }
  g.strokeStyle = '#26282c'; g.lineWidth = 18; g.strokeRect(18, 18, W - 36, W - 36);
  g.setLineDash([10, 8]); g.strokeStyle = 'rgba(160,170,185,.35)'; g.lineWidth = 2; g.strokeRect(36, 36, W - 72, W - 72);
  return tex(c);
}
// pele frontal do bumbo: preta, com o nome Leandro Vidotto grande em duas linhas, filete no meio
// e o furo de ar embaixo à direita, com anel branco
function drawFront(c) {
  const g = c.getContext('2d'), W = c.width, m = W / 2, k = W / 512;
  g.fillStyle = '#08090b'; g.fillRect(0, 0, W, W);
  const sh = g.createRadialGradient(m - 90 * k, m - 110 * k, 10 * k, m, m, m); sh.addColorStop(0, 'rgba(255,255,255,.07)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sh; g.fillRect(0, 0, W, W);
  g.strokeStyle = '#1b1e24'; g.lineWidth = 6 * k; g.beginPath(); g.arc(m, m, m * .93, 0, Math.PI * 2); g.stroke();
  const px = m + 100 * k, py = m + 140 * k, pr = 52 * k, ins = g.createRadialGradient(px - 16 * k, py - 20 * k, 4 * k, px, py, pr);
  ins.addColorStop(0, '#7a4e2c'); ins.addColorStop(.6, '#3b2414'); ins.addColorStop(1, '#0d0805');
  g.fillStyle = ins; g.beginPath(); g.arc(px, py, pr, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#eeeae1'; g.lineWidth = 8 * k; g.beginPath(); g.arc(px, py, pr, 0, Math.PI * 2); g.stroke();
  const font = s => `700 ${s}px "LV Titulo", "Avenir Next", "Futura", "Century Gothic", "DejaVu Sans", sans-serif`;
  const width = (txt, s) => { g.font = font(s); return [...txt].reduce((a, ch) => a + g.measureText(ch).width, 0) + s * .1 * (txt.length - 1); };
  const target = 336 * k, s = Math.min(80 * k, Math.max(40 * k, 100 * target / Math.max(width('LEANDRO', 100), width('VIDOTTO', 100))));
  const word = (txt, y) => {
    g.font = font(s);
    let x = m - width(txt, s) / 2;
    [...txt].forEach(ch => { g.fillText(ch, x, y); x += g.measureText(ch).width + s * .1; });
  };
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.fillStyle = '#f2eee6'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 2 * k;
  word('LEANDRO', m - 18 * k); word('VIDOTTO', m + 74 * k);
  g.shadowBlur = 0;
  const lw = Math.max(width('LEANDRO', s), width('VIDOTTO', s)) * 1.02;
  g.fillRect(m - lw / 2, m + 7 * k, lw, 3.2 * k);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * .025})`; g.fillRect(Math.random() * W, Math.random() * W, 1.5 * k, 1.5 * k); }
}
let frontC = null;
function headTex(kind) {
  const W = 512, m = W / 2, [c, g] = cnv(W, W);
  if (kind === 'front') {
    frontC = cnv(1024, 1024)[0];
    drawFront(frontC);
    return tex(frontC);
  }
  const gr = g.createRadialGradient(m, m, 10, m, m, m);
  if (kind === 'bot') { gr.addColorStop(0, '#d7dade'); gr.addColorStop(.9, '#c3c7cc'); gr.addColorStop(1, '#9fa5ac'); }
  else { gr.addColorStop(0, '#f1efe9'); gr.addColorStop(.86, '#e8e4da'); gr.addColorStop(.94, '#cbc3b4'); gr.addColorStop(1, '#b5ac9b'); }
  g.fillStyle = gr; g.fillRect(0, 0, W, W);
  for (let i = 0; i < 6500; i++) { g.fillStyle = Math.random() > .5 ? 'rgba(0,0,0,.035)' : 'rgba(255,255,255,.28)'; g.fillRect(Math.random() * W, Math.random() * W, 1.5, 1.5); }
  if (kind === 'top') {
    const w = g.createRadialGradient(m + 10, m + 14, 6, m + 10, m + 14, 125); w.addColorStop(0, 'rgba(115,110,102,.3)'); w.addColorStop(1, 'rgba(115,110,102,0)');
    g.fillStyle = w; g.beginPath(); g.arc(m + 10, m + 14, 125, 0, Math.PI * 2); g.fill();
  }
  if (kind === 'bot') {
    for (let x = m - 90; x <= m + 90; x += 9) { g.strokeStyle = '#eef1f4'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 70); g.lineTo(x, W - 70); g.stroke(); }
    g.fillStyle = '#8d949c'; g.fillRect(m - 96, 50, 192, 22); g.fillRect(m - 96, W - 72, 192, 22);
  }
  return tex(c);
}
// pratos martelados: torneado fino em anéis e marcas de martelo, em cor e em relevo
function cymMaps() {
  const W = 1024, H = 512, vb = .34, R = .22, bR = .06, [c, g] = cnv(W, H), [b, h] = cnv(W, H);
  for (let y = 0; y < H; y++) {
    const v = 1 - y / H, k = (.9 + Math.random() * .1) * (y % 3 === 0 ? .88 : 1), bell = v < vb ? 1.06 : 1;
    g.fillStyle = `rgb(${Math.min(255, 198 * k * bell) | 0},${Math.min(255, 145 * k * bell) | 0},${Math.min(255, 86 * k) | 0})`;
    g.fillRect(0, y, W, 1);
    const hv = y % 3 === 0 ? 122 : y % 3 === 1 ? 132 : 128;
    h.fillStyle = `rgb(${hv},${hv},${hv})`; h.fillRect(0, y, W, 1);
  }
  const rAt = v => v < vb ? .0065 + (bR - .0065) * v / vb : bR * 1.06 + (R - bR * 1.06) * (v - vb) / (1 - vb);
  const dimple = (u, v, s) => {
    const w = s / (2 * Math.PI * Math.max(.015, rAt(v))) * W, hh = (v < vb ? s / bR * vb : s / (R - bR) * (1 - vb)) * H;
    const x = u * W, y = (1 - v) * H, dark = Math.random() < .5, a = .1 + Math.random() * .14;
    [x - W, x, x + W].forEach(cx => {
      if (cx + w < 0 || cx - w > W) return;
      h.save(); h.translate(cx, y); h.scale(w / 2, hh / 2);
      const gb = h.createRadialGradient(0, 0, 0, 0, 0, 1);
      gb.addColorStop(0, 'rgba(30,30,30,.8)'); gb.addColorStop(.7, 'rgba(105,105,105,.35)'); gb.addColorStop(1, 'rgba(128,128,128,0)');
      h.fillStyle = gb; h.beginPath(); h.arc(0, 0, 1, 0, Math.PI * 2); h.fill(); h.restore();
      g.save(); g.translate(cx, y); g.scale(w / 2, hh / 2);
      const col = dark ? '70,40,12' : '255,232,176', gc = g.createRadialGradient(-.3, -.3, 0, 0, 0, 1);
      gc.addColorStop(0, `rgba(${col},${a})`); gc.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gc; g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill(); g.restore();
    });
  };
  for (let i = 0; i < 1200; i++) dimple(Math.random(), vb + .02 + Math.random() * (.95 - vb), .011 + Math.random() * .009);
  for (let i = 0; i < 160; i++) dimple(Math.random(), .07 + Math.random() * (vb - .1), .006 + Math.random() * .004);
  const map = tex(c), bump = new THREE.CanvasTexture(b);
  map.wrapS = bump.wrapS = THREE.RepeatWrapping;
  return {map, bump};
}
const CYM = cymMaps();
let platT = null;
// tapete redondo: tecido grafite com borda debruada e costura clara (o mesmo no app e no vídeo)
function roundRug() {
  const W = 1024, m = W / 2, [c, g] = cnv(W, W);
  g.fillStyle = '#25272b'; g.fillRect(0, 0, W, W);
  for (let y = 0; y < W; y += 3) for (let x = (y / 3 % 2) * 1.5; x < W; x += 3) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * .05})`; g.fillRect(x, y, 2, 2); }
  const sh = g.createRadialGradient(m, m, 40, m, m, m); sh.addColorStop(0, 'rgba(255,255,255,.04)'); sh.addColorStop(1, 'rgba(0,0,0,.12)');
  g.fillStyle = sh; g.fillRect(0, 0, W, W);
  g.strokeStyle = '#18191c'; g.lineWidth = m * .075; g.beginPath(); g.arc(m, m, m * .962, 0, Math.PI * 2); g.stroke();
  g.setLineDash([16, 10]); g.strokeStyle = 'rgba(214,216,221,.6)'; g.lineWidth = 3.5;
  g.beginPath(); g.arc(m, m, m * .9, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
  return c;
}
function drawPlat() {
  const c = roundRug();
  if (!platT) platT = tex(c);
  else { platT.image = c; platT.needsUpdate = true; poke(); }
}
drawPlat();
// o vídeo usa o mesmo tapete liso da tela
function stageTex() { return platT; }
function blobTex() {
  const [c, g] = cnv(256, 256), gr = g.createRadialGradient(128, 128, 4, 128, 128, 128);
  gr.addColorStop(0, 'rgba(0,0,0,.62)'); gr.addColorStop(.55, 'rgba(0,0,0,.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

/* ---------- materiais ---------- */
const WOOD = woodTex();
const M = {
  wood: new THREE.MeshPhysicalMaterial({map: WOOD.map, bumpMap: WOOD.bump, bumpScale: .0015, roughness: .18, metalness: .08, clearcoat: .85, clearcoatRoughness: .12}),
  woodHoop: new THREE.MeshPhysicalMaterial({map: WOOD.map, bumpMap: WOOD.bump, bumpScale: .0015, roughness: .18, metalness: .08, clearcoat: .85, clearcoatRoughness: .12, side: THREE.DoubleSide}),
  inner: new THREE.MeshStandardMaterial({color: C(0xc29b72), roughness: .85, side: THREE.BackSide}),
  chrome: new THREE.MeshStandardMaterial({color: C(0xe2e6eb), metalness: 1, roughness: .14}),
  hoop: new THREE.MeshStandardMaterial({color: C(0xf1f4f8), metalness: 1, roughness: .08, side: THREE.DoubleSide}),
  dark: new THREE.MeshStandardMaterial({color: C(0x2a2e34), metalness: .75, roughness: .35}),
  plastic: new THREE.MeshStandardMaterial({color: C(0x15171a), metalness: .1, roughness: .5}),
  head: new THREE.MeshStandardMaterial({map: headTex('top'), roughness: .68, metalness: .04}),
  front: new THREE.MeshStandardMaterial({map: headTex('front'), roughness: .22, metalness: .14}),
  reso: new THREE.MeshStandardMaterial({map: headTex('reso'), roughness: .7, metalness: .04}),
  clear: new THREE.MeshPhysicalMaterial({color: C(0xe0f2fe), transparent: true, opacity: .44, roughness: .14, metalness: .04, clearcoat: .5, side: THREE.DoubleSide}),
  // pele transparente dos tons (deixa ver a madeira de dentro) e casco preto da caixa
  clearHead: new THREE.MeshPhysicalMaterial({color: C(0xf3ead8), transparent: true, opacity: .3, roughness: .3, metalness: 0, clearcoat: .7, side: THREE.DoubleSide, depthWrite: false}),
  black: new THREE.MeshPhysicalMaterial({color: C(0x0c0d0f), metalness: .35, roughness: .22, clearcoat: 1, clearcoatRoughness: .08}),
  micBody: new THREE.MeshStandardMaterial({color: C(0x1a1b1e), metalness: .7, roughness: .3}),
  grille: new THREE.MeshStandardMaterial({color: C(0xb9bec6), metalness: .9, roughness: .45}),
  snareBot: new THREE.MeshStandardMaterial({map: headTex('bot'), roughness: .45, metalness: .35}),
  bronze: new THREE.MeshStandardMaterial({map: CYM.map, bumpMap: CYM.bump, bumpScale: .003, metalness: .68, roughness: .3, emissive: C(0xffffff), emissiveMap: CYM.map, emissiveIntensity: .16, side: THREE.DoubleSide}),
  rubber: new THREE.MeshStandardMaterial({color: C(0x101113), roughness: .9}),
  cowbell: new THREE.MeshStandardMaterial({color: C(0x1b1c1f), metalness: .6, roughness: .38, side: THREE.DoubleSide}),
  felt: new THREE.MeshStandardMaterial({color: C(0x1c1c1e), roughness: 1}),
  beater: new THREE.MeshStandardMaterial({color: C(0xe9e6df), roughness: .9}),
  seat: new THREE.MeshPhysicalMaterial({color: C(0x131417), roughness: .48, clearcoat: .3, side: THREE.DoubleSide}),
  shirt: new THREE.MeshStandardMaterial({color: C(0x17181c), roughness: .9, side: THREE.DoubleSide}),
  jeans: new THREE.MeshStandardMaterial({color: C(0x1d2433), roughness: .86}),
  skin: new THREE.MeshStandardMaterial({color: C(0xc98561), roughness: .52, side: THREE.DoubleSide}),
  skinD: new THREE.MeshStandardMaterial({color: C(0xb8765c), roughness: .6}),
  lip: new THREE.MeshStandardMaterial({color: C(0xa9645a), roughness: .45}),
  eyeW: new THREE.MeshStandardMaterial({color: C(0xf1ede6), roughness: .15}),
  iris: new THREE.MeshStandardMaterial({color: C(0x3b2618), roughness: .2}),
  pupil: new THREE.MeshStandardMaterial({color: C(0x0a0706), roughness: .1}),
  hair: new THREE.MeshStandardMaterial({color: C(0x1b1512), roughness: .88, side: THREE.DoubleSide}),
  hairV: new THREE.MeshStandardMaterial({vertexColors: true, roughness: .92}),
  face: new THREE.MeshStandardMaterial({vertexColors: true, roughness: .5}),
  nostril: new THREE.MeshStandardMaterial({color: C(0x3a2018), roughness: .8}),
  eye: new THREE.MeshStandardMaterial({color: C(0x1d1612), roughness: .25}),
  shoe: new THREE.MeshStandardMaterial({vertexColors: true, roughness: .78}),
  body: new THREE.MeshStandardMaterial({vertexColors: true, roughness: .9, metalness: 0}),
  bodySkin: new THREE.MeshStandardMaterial({vertexColors: true, roughness: .7, metalness: 0}),
  nail: new THREE.MeshStandardMaterial({color: C(0xe0b9a8), roughness: .28}),
  sole: new THREE.MeshStandardMaterial({color: C(0xd9d6cf), roughness: .8}),
  stick: new THREE.MeshStandardMaterial({color: C(0xd2b083), roughness: .42}),
  ring: new THREE.MeshStandardMaterial({color: C(0xefebe3), roughness: .35, metalness: .05}),
  alu: new THREE.MeshStandardMaterial({color: C(0xbfc4ca), metalness: .9, roughness: .34}),
  brow: new THREE.MeshStandardMaterial({color: C(0x2b1b11), roughness: .85}),
  badgeIn: new THREE.MeshStandardMaterial({color: C(0x2a2620), metalness: .5, roughness: .35})
};
const PM = {
  top: new THREE.MeshStandardMaterial({map: platT, roughness: .94, metalness: 0}),
  side: new THREE.MeshStandardMaterial({color: C(0x18191c), roughness: .9, metalness: 0})
};

/* ---------- base giratória e piso ---------- */
const PLANK = plankTex(); PLANK.repeat.set(10, 10);
const floor = new THREE.Mesh(new THREE.CircleGeometry(20, 64), new THREE.MeshStandardMaterial({map: PLANK, color: C(0x93796a), roughness: .64, metalness: .05}));
floor.rotation.x = -Math.PI / 2; floor.position.y = -.002; floor.receiveShadow = true;
scene.add(floor);
// estúdio em volta da bateria: quatro paredes com painéis acústicos pretos, ripas de carvalho e sanca de LED quente
// (só a face de dentro aparece: com a câmera fora da sala, a parede some e não tapa a bateria)
{
  const WT = wallTex(), wm = new THREE.MeshStandardMaterial({map: WT.m, emissiveMap: WT.em, emissive: C(0xffffff), emissiveIntensity: .9, roughness: .82, metalness: .02});
  const wg = new THREE.PlaneGeometry(14, 4.6);
  [[0, -7, 0], [7, 0, -Math.PI / 2], [0, 7, Math.PI], [-7, 0, Math.PI / 2]].forEach(([x, z, ry]) => {
    const w = new THREE.Mesh(wg, wm); w.position.set(x, 2.3, z); w.rotation.y = ry; w.receiveShadow = true; scene.add(w);
  });
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({color: C(0x0a0a0c), roughness: .92}));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = 4.6; scene.add(ceil);
}
const turn = new THREE.Group();
scene.add(turn);
{
  const side = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.8, .05, 96, 1, true), PM.side);
  side.position.y = .025; side.receiveShadow = true;
  const top = new THREE.Mesh(new THREE.CircleGeometry(1.75, 96), PM.top);
  top.rotation.x = -Math.PI / 2; top.position.y = .05; top.receiveShadow = true;
  const blob = new THREE.Mesh(new THREE.CircleGeometry(1.35, 64), new THREE.MeshBasicMaterial({map: blobTex(), transparent: true, depthWrite: false}));
  blob.rotation.x = -Math.PI / 2; blob.position.set(.15, .0632, -.05);
  const rug = new THREE.Mesh(new THREE.BoxGeometry(2.4, .012, 1.95), new THREE.MeshStandardMaterial({map: rugTex(), roughness: .92, metalness: .02}));
  rug.position.set(.15, .056, -.05); rug.receiveShadow = true;
  turn.add(side, top, rug, blob);
}
if (document.fonts && document.fonts.load) document.fonts.load('700 38px "LV Rotulo"').then(drawPlat).catch(() => {});
if (document.fonts && document.fonts.load) document.fonts.load('700 54px "LV Titulo"').then(() => { if (!frontC) return; drawFront(frontC); M.front.map.needsUpdate = true; poke(); }).catch(() => {});
/* ---------- peças: medidas reais em metros ---------- */
let Q, kit = null;
const PARTS = [];
function mesh(geo, mat, parent, shadow) { const m = new THREE.Mesh(geo, mat); m.castShadow = shadow !== false; m.receiveShadow = true; parent.add(m); return m; }
function rod(a, b, r1, mat, parent, r2, seg) {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length();
  const m = mesh(new THREE.CylinderGeometry(r2 == null ? r1 : r2, r1, len, seg || Q.s, 1), mat, parent, r1 > .0065);
  m.position.copy(a).addScaledVector(d, .5);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
  return m;
}
function ball(p, r, mat, parent, shadow) { const m = mesh(new THREE.SphereGeometry(r, Q.s * 2, Q.s), mat, parent, shadow); m.position.copy(p); return m; }
function cyl(r, h, mat, parent, p, shadow) { const m = mesh(new THREE.CylinderGeometry(r, r, h, Q.s * 2), mat, parent, shadow); m.position.copy(p); return m; }
function box(w, h, d, mat, parent, p, shadow) { const m = mesh(new THREE.BoxGeometry(w, h, d), mat, parent, shadow); m.position.copy(p); return m; }
function lathe(pts, mat, parent, seg) { return mesh(new THREE.LatheGeometry(pts.map(q => V2(q[0], q[1])), seg || Q.r), mat, parent); }
// cotovelo ou joelho a partir do ombro (quadril), da mão (tornozelo) e de uma direção de dobra
function ik(A, B, lu, lf, pole) {
  const d = B.clone().sub(A), L = Math.min(d.length(), lu + lf - .001), dn = d.normalize();
  const a = (lu * lu - lf * lf + L * L) / (2 * L), h = Math.sqrt(Math.max(0, lu * lu - a * a));
  const pd = pole.clone().addScaledVector(dn, -pole.dot(dn)).normalize();
  return A.clone().addScaledVector(dn, a).addScaledVector(pd, h);
}
// tripé de ferragem pesada (double braced): cada perna e cada escora são dois tubos paralelos unidos por pontes,
// colares cromados e pés de borracha, como nas fotos
function tripod(p, x, z, h, sp, angs) {
  const top = V(x, h, z), low = V(x, h * .42, z);
  angs.forEach(d => {
    const a = rad(d), ca = Math.cos(a), sa = Math.sin(a), foot = V(x + sa * sp, .022, z + ca * sp), sd = V(ca, 0, -sa).multiplyScalar(.0105);
    const mid = top.clone().lerp(foot, .58);
    [1, -1].forEach(s => {
      rod(top.clone().addScaledVector(sd, s * .75), foot.clone().addScaledVector(sd, s), .0056, M.chrome, p);
      rod(low.clone().addScaledVector(sd, s * .75), mid.clone().addScaledVector(sd, s * 1.02), .0046, M.chrome, p);
    });
    [.3, .82].forEach(t => { const q = top.clone().lerp(foot, t); rod(q.clone().addScaledVector(sd, -1), q.clone().addScaledVector(sd, 1), .0034, M.chrome, p); });
    rod(mid.clone().addScaledVector(sd, -1.25), mid.clone().addScaledVector(sd, 1.25), .0052, M.chrome, p);
    mesh(new THREE.CylinderGeometry(.013, .017, .036, Q.s * 2), M.rubber, p).position.set(foot.x, .018, foot.z);
  });
  cyl(.0235, .048, M.chrome, p, top);
  cyl(.0185, .032, M.chrome, p, low);
  cyl(.02, .006, M.plastic, p, top.clone().add(V(0, .027, 0)), false);
}
function hoopPts(r, kind) {
  if (kind === 'wood') return [[r + .001, -.018], [r + .013, -.018], [r + .016, -.014], [r + .016, .013], [r + .013, .016], [r + .001, .016], [r + .001, -.018]];
  if (kind === 'die') return [[r + .002, -.012], [r + .0085, -.012], [r + .0095, -.004], [r + .0095, .013], [r + .0088, .0175], [r + .0068, .0205], [r + .0042, .0205], [r + .0025, .0175], [r + .002, .012], [r + .002, -.012]];
  return [[r + .002, -.012], [r + .0065, -.012], [r + .0065, .01], [r + .012, .013], [r + .012, .017], [r + .002, .017], [r + .002, -.012]];
}
// tambor com eixo em y: casco, peles, aros, canoas e tirantes
function drum(d, h, o) {
  o = o || {};
  const r = d / 2, g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  mesh(new THREE.CylinderGeometry(r, r, h, Q.r, 1, true), o.shell || M.wood, body);
  mesh(new THREE.CylinderGeometry(r - .007, r - .007, h - .004, Q.r, 1, true), M.inner, body, false);
  const top = new THREE.Group(), bot = new THREE.Group();
  top.position.y = h / 2; bot.position.y = -h / 2;
  body.add(top, bot);
  const hg = new THREE.CircleGeometry(r + .001, Q.r);
  const tm = o.top || M.head, bm = o.bot || M.head;
  const ha = mesh(hg, tm, top, !tm.transparent); ha.rotation.x = -Math.PI / 2; ha.position.y = .002;
  const hb = mesh(hg, bm, bot, !bm.transparent); hb.rotation.x = Math.PI / 2; hb.position.y = -.002;
  if (o.port) mesh(new THREE.TorusGeometry(r * .203, .0065, 8, Q.t), M.ring, ha, false).position.set(.39 * r, -.547 * r, .003);
  if (o.wires) {
    const wg = new THREE.CylinderGeometry(.0008, .0008, r * 1.7, 5);
    for (let k = -5; k <= 5; k++) { const w = mesh(wg, M.chrome, bot, false); w.rotation.z = Math.PI / 2; w.position.set(0, -.0045, k * .0045); }
    [1, -1].forEach(s => box(.012, .003, .055, M.chrome, bot, V(s * r * .86, -.0045, 0), false));
  }
  const hp = new THREE.LatheGeometry(hoopPts(r, o.wood ? 'wood' : o.die ? 'die' : '').map(q => V2(q[0], q[1])), Q.t), hm = o.wood ? M.woodHoop : M.hoop;
  mesh(hp, hm, top);
  mesh(hp, hm, bot).rotation.x = Math.PI;
  const n = o.lugs || 8, lugH = o.wood ? .05 : .034, lg = new THREE.SphereGeometry(1, Q.s * 2, Q.s);
  const rows = o.wood ? [h * .3, -h * .3] : [h / 2 - .031, -(h / 2 - .031)], ro = o.wood ? r + .026 : o.die ? r + .016 : r + .0095, lr = r + .004;
  const rodL = o.wood ? .1 : o.die ? .07 : .06, rodG = new THREE.CylinderGeometry(.0026, .0026, rodL, 6), earG = new THREE.BoxGeometry(.013, .009, .022);
  const capG = new THREE.CylinderGeometry(.0055, .0055, .007, 8), teeG = new THREE.CylinderGeometry(.003, .003, .05, 6), clawG = new THREE.BoxGeometry(.012, .034, .014);
  for (let i = 0; i < n; i++) {
    const an = (i + .5) / n * Math.PI * 2, cx = Math.cos(an), cz = Math.sin(an);
    rows.forEach(y => { const l = mesh(lg, M.chrome, body, false); l.position.set(cx * lr, y, cz * lr); l.rotation.y = -an; l.scale.set(.0105, lugH / 2, .0085); });
    [[top, 1], [bot, -1]].forEach(([grp, s]) => {
      const rd = mesh(rodG, M.chrome, grp, false); rd.position.set(cx * ro, s * ((o.die ? .012 : .023) - rodL / 2), cz * ro);
      if (o.die) {
        const ear = mesh(earG, M.hoop, grp, false); ear.position.set(cx * (r + .0145), s * .004, cz * (r + .0145)); ear.rotation.y = -an;
        mesh(capG, M.chrome, grp, false).position.set(cx * ro, s * .012, cz * ro);
        return;
      }
      if (o.wood) {
        const t = mesh(teeG, M.chrome, grp, false); t.position.set(cx * ro, s * .024, cz * ro); t.rotation.set(0, Math.PI / 2 - an, Math.PI / 2);
        const cl = mesh(clawG, M.chrome, grp, false); cl.position.set(cx * (r + .019), 0, cz * (r + .019)); cl.rotation.y = -an;
      } else if (S.hi) {
        mesh(capG, M.chrome, grp, false).position.set(cx * ro, s * .0205, cz * ro);
      }
    });
  }
  g.userData = {top, bot, body, h, r, n};
  return g;
}
// plaqueta no casco, sem marca: moldura cromada e fundo escuro, entre duas canoas, virada para dir (no espaço do tambor)
function badge(t, dir, y) {
  const u = t.userData, st = Math.PI * 2 / u.n, a = Math.PI / 2 - Math.round((Math.PI / 2 - Math.atan2(dir.x, dir.z)) / st) * st;
  const b = new THREE.Group(); b.position.set(Math.sin(a) * (u.r + .0012), y || 0, Math.cos(a) * (u.r + .0012)); b.rotation.y = a;
  mesh(new THREE.BoxGeometry(.038, .019, .0024), M.chrome, b, false);
  mesh(new THREE.BoxGeometry(.032, .013, .0032), M.badgeIn, b, false);
  mesh(new THREE.BoxGeometry(.018, .0016, .0038), M.chrome, b, false);
  u.body.add(b);
}
const inLocal = (w, d) => d.clone().applyQuaternion(w.quaternion.clone().invert());
// junta as malhas filhas diretas de cada grupo que usam o mesmo material numa malha só (menos chamadas de desenho);
// grupos que se movem (pele, prato, pedal, batedor) continuam separados, cada um com a sua malha juntada
function mergeStatic(root) {
  const groups = [];
  root.traverse(o => { if (!o.isMesh && !o.isBone && o.children.length) groups.push(o); });
  const v = new THREE.Vector3();
  groups.forEach(g => {
    const by = new Map();
    g.children.forEach(m => {
      if (!m.isMesh || m.isSkinnedMesh || m.children.length || !m.geometry.index) return;
      if (!by.has(m.material)) by.set(m.material, []);
      by.get(m.material).push(m);
    });
    by.forEach(list => {
      if (list.length < 2) return;
      const hasUv = list.every(m => m.geometry.attributes.uv), pos = [], nor = [], uv = [], idx = [];
      let base = 0, sh = false;
      list.forEach(m => {
        m.updateMatrix();
        const geo = m.geometry, mx = m.matrix, e = mx.elements, P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, I = geo.index;
        // normais: inversa transposta da parte 3x3 da matriz (cofatores), vale também para peças achatadas
        const a00 = e[0], a01 = e[4], a02 = e[8], a10 = e[1], a11 = e[5], a12 = e[9], a20 = e[2], a21 = e[6], a22 = e[10];
        const C = [a11 * a22 - a12 * a21, a12 * a20 - a10 * a22, a10 * a21 - a11 * a20, a02 * a21 - a01 * a22, a00 * a22 - a02 * a20, a01 * a20 - a00 * a21, a01 * a12 - a02 * a11, a02 * a10 - a00 * a12, a00 * a11 - a01 * a10];
        for (let i = 0; i < P.count; i++) {
          v.set(P.getX(i), P.getY(i), P.getZ(i)).applyMatrix4(mx); pos.push(v.x, v.y, v.z);
          const nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i);
          v.set(C[0] * nx + C[1] * ny + C[2] * nz, C[3] * nx + C[4] * ny + C[5] * nz, C[6] * nx + C[7] * ny + C[8] * nz).normalize(); nor.push(v.x, v.y, v.z);
          if (hasUv) uv.push(U.getX(i), U.getY(i));
        }
        for (let i = 0; i < I.count; i++) idx.push(I.getX(i) + base);
        base += P.count; sh = sh || m.castShadow;
        g.remove(m);
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      if (hasUv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      const mm = new THREE.Mesh(geo, list[0].material);
      mm.castShadow = sh; mm.receiveShadow = true; mm.userData.pk = list[0].userData.pk;
      g.add(mm);
    });
  });
}
function cymGeo(R, bR, bH) {
  const p = [V2(.0065, bH)], n = Math.max(5, Q.l / 6 | 0), m = n * 2, y0 = bH * .19;
  for (let i = 1; i <= n; i++) { const t = i / n; p.push(V2(.0065 + (bR - .0065) * t, bH * (1 - .62 * t * t))); }
  for (let i = 0; i <= m; i++) { const t = i / m; p.push(V2(bR * 1.06 + (R - bR * 1.06) * t, y0 * Math.pow(1 - t, 1.25) - .003 * t * t)); }
  return new THREE.LatheGeometry(p, Q.l);
}
function cymbal(R, bR, bH, nut) {
  const g = new THREE.Group(), w = new THREE.Group();
  g.add(w);
  mesh(cymGeo(R, bR, bH), M.bronze, w);
  if (nut) {
    cyl(.018, .012, M.felt, w, V(0, bH + .007, 0));
    cyl(.016, .01, M.felt, w, V(0, bH - .01, 0), false);
    cyl(.0052, .03, M.plastic, w, V(0, bH, 0), false);
    cyl(.007, .014, M.dark, w, V(0, bH + .02, 0), false);
    box(.044, .012, .006, M.dark, w, V(0, bH + .024, 0), false);
  }
  g.userData.c = w;
  return g;
}
// parafuso de aperto em T, cromado: haste curta saindo do encaixe e a alça
function wing(p, at, dir) {
  const e = at.clone().addScaledVector(dir, .026);
  rod(at, e, .0034, M.chrome, p);
  const s = new THREE.Vector3().crossVectors(dir, UP);
  if (s.lengthSq() < 1e-6) s.set(1, 0, 0);
  s.normalize();
  rod(e.clone().addScaledVector(s, -.016), e.clone().addScaledVector(s, .016), .0036, M.chrome, p);
  [-1, 1].forEach(k => ball(e.clone().addScaledVector(s, k * .016), .0047, M.chrome, p, false));
}
// estante girafa: tripé duplo, três tubos com braçadeiras cromadas, travas de memória e parafusos em T,
// articulação dentada cromada, braço com contrapeso e inclinador cromado, como nas fotos
function cymStand(p, b, t, angs, drop) {
  drop = drop || 0;
  const jy = t.y - .32 - drop, y1 = .36 + (jy - .36) * .45, y2 = .36 + (jy - .36) * .78, to = V(TX - b.x, 0, TZ - b.z).normalize();
  tripod(p, b.x, b.z, .36, .32, angs);
  const clampAt = (y, r) => {
    cyl(r + .0065, .036, M.chrome, p, V(b.x, y, b.z));
    cyl(r + .004, .007, M.plastic, p, V(b.x, y + .021, b.z), false);
    cyl(r + .0075, .011, M.chrome, p, V(b.x, y - .03, b.z));
    wing(p, V(b.x, y, b.z), to);
  };
  rod(V(b.x, .36, b.z), V(b.x, y1, b.z), .0145, M.chrome, p);
  clampAt(y1, .0125);
  rod(V(b.x, y1, b.z), V(b.x, y2, b.z), .0118, M.chrome, p);
  clampAt(y2, .0102);
  rod(V(b.x, y2, b.z), V(b.x, jy, b.z), .0094, M.chrome, p);
  const j = V(b.x, jy + .024, b.z), end = V(t.x, t.y - .045 - drop, t.z), dir = end.clone().sub(j).normalize();
  const side = new THREE.Vector3().crossVectors(dir, UP).normalize();
  cyl(.0135, .03, M.chrome, p, V(b.x, jy + .004, b.z));
  [-1, 1].forEach(k => {
    const d = cyl(.026, .013, M.chrome, p, j.clone().addScaledVector(side, k * .0075));
    d.quaternion.setFromUnitVectors(UP, side);
  });
  wing(p, j.clone().addScaledVector(side, .014), side);
  rod(j, end, .0084, M.chrome, p);
  const back = j.clone().addScaledVector(dir, -.11), cw = j.clone().addScaledVector(dir, -.17);
  rod(j, back, .0084, M.chrome, p);
  rod(back, cw, .019, M.chrome, p);
  rod(cw, cw.clone().addScaledVector(dir, -.012), .017, M.rubber, p);
  [-1, 1].forEach(k => {
    const d = cyl(.016, .01, M.chrome, p, end.clone().addScaledVector(side, k * .0055));
    d.quaternion.setFromUnitVectors(UP, side);
  });
  wing(p, end.clone().addScaledVector(side, .011), side);
  rod(end, V(t.x, t.y + .03 - drop, t.z), .0043, M.chrome, p);
}
// china: cúpula cilíndrica e borda virada; montado de cabeça para baixo
function chinaGeo(R, bR, bH) {
  const p = [V2(.0065, bH), V2(bR * .9, bH), V2(bR, bH * .9), V2(bR * 1.02, bH * .2)], n = Math.max(6, Q.l / 5 | 0);
  for (let i = 1; i <= n; i++) { const t = i / n; p.push(V2(bR * 1.02 + (R * .84 - bR * 1.02) * t, bH * .2 * (1 - t) - .004 * t)); }
  for (let i = 1; i <= 4; i++) { const t = i / 4; p.push(V2(R * .84 + R * .16 * t, -.004 + .024 * t * t)); }
  return new THREE.LatheGeometry(p, Q.l);
}
// furos no prato de efeito: máscara de transparência no mapa da peça (u em volta, v do centro à borda)
function fxMat(R, bR) {
  const n = Math.max(6, Q.l / 5 | 0), P = 8 + n, t = (.6 * R - 1.02 * bR) / (.84 * R - 1.02 * bR), v = (3 + t * n) / (P - 1);
  const W = 1024, H = 256, [c, g] = cnv(W, H), hr = .029;
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#000';
  const du = hr / (2 * Math.PI * .6 * R), dv = hr / ((.84 * R - 1.02 * bR) / n) / (P - 1);
  for (let k = 0; k < 8; k++) { g.beginPath(); g.ellipse((k + .5) / 8 * W, (1 - v) * H, du * W, dv * H, 0, 0, Math.PI * 2); g.fill(); }
  const m = M.bronze.clone(); m.alphaMap = new THREE.CanvasTexture(c); m.alphaTest = .5; return m;
}
function china(R, bR, bH) {
  const g = new THREE.Group(), w = new THREE.Group(), f = new THREE.Group();
  g.add(w); w.add(f); f.rotation.x = Math.PI;
  mesh(chinaGeo(R, bR, bH), fxMat(R, bR), f);
  cyl(.018, .012, M.felt, w, V(0, -bH + .012, 0));
  cyl(.007, .014, M.dark, w, V(0, -bH + .025, 0), false);
  box(.044, .012, .006, M.dark, w, V(0, -bH + .029, 0), false);
  g.userData.c = w;
  return g;
}

// posições (metros) de uma bateria para destro, vista de quem está sentado
const KX = -.06, KR = .2795, KH = .457, KY = KR + .017;
const SN = V(.12, .635, -.47), HAT = V(.48, .885, -.33), TX = 0, TZ = -1;

// malha única a partir de volumes arredondados unidos com transição suave (surface nets)
function surfaceNet(sdf, lo, hi, h) {
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1;
  const F = new Float32Array(nx * ny * nz), I = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[I(i, j, k)] = sdf(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const Vx = new Int32Array(nx * ny * nz).fill(-1), pos = [], cv = new Float32Array(8);
  const EG = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mask = 0;
    for (let c = 0; c < 8; c++) { const v = F[I(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2 & 1))]; cv[c] = v; if (v < 0) mask |= 1 << c; }
    if (mask === 0 || mask === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of EG) {
      if ((cv[a] < 0) === (cv[b] < 0)) continue;
      const t = cv[a] / (cv[a] - cv[b]);
      sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; sz += (a >> 2 & 1) + ((b >> 2 & 1) - (a >> 2 & 1)) * t; n++;
    }
    Vx[I(i, j, k)] = pos.length / 3;
    pos.push(lo[0] + (i + sx / n) * h, lo[1] + (j + sy / n) * h, lo[2] + (k + sz / n) * h);
  }
  const idx = [], quad = (a, b, c, d) => { if (a >= 0 && b >= 0 && c >= 0 && d >= 0) idx.push(a, b, c, a, c, d); };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const sg = F[I(i, j, k)] < 0;
    if (j > 0 && k > 0 && sg !== (F[I(i + 1, j, k)] < 0)) quad(Vx[I(i, j - 1, k - 1)], Vx[I(i, j, k - 1)], Vx[I(i, j, k)], Vx[I(i, j - 1, k)]);
    if (i > 0 && k > 0 && sg !== (F[I(i, j + 1, k)] < 0)) quad(Vx[I(i - 1, j, k - 1)], Vx[I(i, j, k - 1)], Vx[I(i, j, k)], Vx[I(i - 1, j, k)]);
    if (i > 0 && j > 0 && sg !== (F[I(i, j, k + 1)] < 0)) quad(Vx[I(i - 1, j - 1, k)], Vx[I(i, j - 1, k)], Vx[I(i, j, k)], Vx[I(i - 1, j, k)]);
  }
  return {pos, idx};
}
// volumes do corpo: cápsula (e 0, de a até b, raios r1 e r2) ou elipsoide (e 1, centro o, eixos bx by bz, raios rx ry rz)
function prepV(t) {
  if (t.e === 0) { t.ba = t.b.clone().sub(t.a); t.l2 = Math.max(1e-9, t.ba.lengthSq()); t.cx = (t.a.x + t.b.x) / 2; t.cy = (t.a.y + t.b.y) / 2; t.cz = (t.a.z + t.b.z) / 2; t.br = Math.sqrt(t.l2) / 2 + Math.max(t.r1, t.r2); }
  else { t.cx = t.o.x; t.cy = t.o.y; t.cz = t.o.z; t.br = Math.max(t.rx, t.ry, t.rz); }
}
function distV(t, px, py, pz) {
  if (t.e === 0) {
    const ax = px - t.a.x, ay = py - t.a.y, az = pz - t.a.z, ba = t.ba, sp = Math.min(1, Math.max(0, (ax * ba.x + ay * ba.y + az * ba.z) / t.l2));
    const qx = ax - ba.x * sp, qy = ay - ba.y * sp, qz = az - ba.z * sp;
    return Math.sqrt(qx * qx + qy * qy + qz * qz) - (t.r1 + (t.r2 - t.r1) * sp);
  }
  const qx = px - t.o.x, qy = py - t.o.y, qz = pz - t.o.z;
  const lx = (qx * t.bx.x + qy * t.bx.y + qz * t.bx.z) / t.rx, ly = (qx * t.by.x + qy * t.by.y + qz * t.by.z) / t.ry, lz = (qx * t.bz.x + qy * t.bz.y + qz * t.bz.z) / t.rz;
  const k0 = Math.sqrt(lx * lx + ly * ly + lz * lz), k1 = Math.sqrt((lx / t.rx) ** 2 + (ly / t.ry) ** 2 + (lz / t.rz) ** 2);
  return k1 < 1e-9 ? -Math.min(t.rx, t.ry, t.rz) : k0 * (k0 - 1) / k1;
}
// ossos: 0 quadril, 1 tronco, 2 cabeça, 3–5 braço, antebraço e mão esquerdos, 6–8 direitos, 9–11 coxa, canela e pé esquerdos, 12–14 direitos
const NEI = [[1, 9, 12], [0, 2, 3, 6], [1], [1, 4], [3, 5], [4], [1, 7], [6, 8], [7], [0, 10], [9, 11], [10], [0, 13], [12, 14], [13]];
// malha única de volumes unidos com transição suave (surface nets), com cor por região
// e, se houver ossos, pesos de pele que misturam só ossos vizinhos (ombro, cotovelo, punho, joelho)
function sdfMesh(T, h, cols, nb, tint, bias, split) {
  T.forEach(prepV);
  const sdf = (px, py, pz) => {
    let d = 1e9;
    for (let n = 0; n < T.length; n++) {
      const t = T[n], dx = px - t.cx, dy = py - t.cy, dz = pz - t.cz;
      if (Math.sqrt(dx * dx + dy * dy + dz * dz) - t.br > d + t.k) continue;
      const di = distV(t, px, py, pz), hh = Math.max(t.k - Math.abs(d - di), 0) / t.k;
      d = Math.min(d, di) - hh * hh * t.k * .25;
    }
    return d;
  };
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  T.forEach(t => { [t.cx, t.cy, t.cz].forEach((c, a) => { lo[a] = Math.min(lo[a], c - t.br - 2 * h); hi[a] = Math.max(hi[a], c + t.br + 2 * h); }); });
  const {pos, idx} = surfaceNet(sdf, lo, hi, h), nv = pos.length / 3, e = h * .5;
  const N = new Float32Array(pos.length), CO = new Float32Array(pos.length);
  const SI = nb ? new Uint16Array(nv * 4) : null, SW = nb ? new Float32Array(nv * 4) : null;
  const rd = new Float64Array(cols.length), bd = nb ? new Float64Array(nb) : null, cand = [], SP = split != null ? new Float32Array(nv) : null;
  for (let v = 0; v < nv; v++) {
    const i = v * 3, x = pos[i], y = pos[i + 1], z = pos[i + 2];
    const gx = sdf(x + e, y, z) - sdf(x - e, y, z), gy = sdf(x, y + e, z) - sdf(x, y - e, z), gz = sdf(x, y, z + e) - sdf(x, y, z - e), l = Math.hypot(gx, gy, gz) || 1;
    N[i] = gx / l; N[i + 1] = gy / l; N[i + 2] = gz / l;
    rd.fill(1e9); if (bd) bd.fill(1e9);
    for (let n = 0; n < T.length; n++) { const t = T[n], di = distV(t, x, y, z), dr = di + (bias ? bias[t.reg] : 0); if (dr < rd[t.reg]) rd[t.reg] = dr; if (bd && di < bd[t.bn]) bd[t.bn] = di; }
    // pesos lineares numa faixa de uma célula: a divisa entre camiseta, pele e jeans fica lisa, sem degraus
    let m = 1e9; for (let r = 0; r < rd.length; r++) m = Math.min(m, rd[r]);
    let ws = 0, cr = 0, cg = 0, cb = 0;
    for (let r = 0; r < rd.length; r++) { const w = Math.max(0, 1 - (rd[r] - m) / (h * 1.25)); ws += w; cr += w * cols[r].r; cg += w * cols[r].g; cb += w * cols[r].b; }
    CO[i] = cr / ws; CO[i + 1] = cg / ws; CO[i + 2] = cb / ws;
    if (SP) SP[v] = Math.max(0, 1 - (rd[split] - m) / (h * 1.25)) / ws;
    if (tint) tint(x, y, z, CO, i, rd);
    if (bd) {
      let b0 = 0; for (let b = 1; b < nb; b++) if (bd[b] < bd[b0]) b0 = b;
      cand.length = 0;
      [b0, ...NEI[b0]].forEach(b => { const w = Math.exp(-(bd[b] - bd[b0]) / .014); if (w > .015) cand.push([b, w]); });
      cand.sort((p, q) => q[1] - p[1]);
      const k = Math.min(4, cand.length); let s = 0;
      for (let j = 0; j < k; j++) s += cand[j][1];
      for (let j = 0; j < 4; j++) { SI[v * 4 + j] = j < k ? cand[j][0] : 0; SW[v * 4 + j] = j < k ? cand[j][1] / s : 0; }
    }
  }
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2];
    const ux = pos[3 * b] - pos[3 * a], uy = pos[3 * b + 1] - pos[3 * a + 1], uz = pos[3 * b + 2] - pos[3 * a + 2];
    const vx = pos[3 * c] - pos[3 * a], vy = pos[3 * c + 1] - pos[3 * a + 1], vz = pos[3 * c + 2] - pos[3 * a + 2];
    const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
    if (fx * (N[3 * a] + N[3 * b] + N[3 * c]) + fy * (N[3 * a + 1] + N[3 * b + 1] + N[3 * c + 1]) + fz * (N[3 * a + 2] + N[3 * b + 2] + N[3 * c + 2]) < 0) { idx[t + 1] = c; idx[t + 2] = b; }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(CO, 3));
  if (nb) { geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); }
  if (SP) {
    // dois grupos: tecido (fosco) e pele (acetinada), separados pela região de cada triângulo
    const A = [], B = [];
    for (let t = 0; t < idx.length; t += 3) (SP[idx[t]] + SP[idx[t + 1]] + SP[idx[t + 2]] > 1.5 ? B : A).push(idx[t], idx[t + 1], idx[t + 2]);
    geo.setIndex(A.concat(B)); geo.addGroup(0, A.length, 0); geo.addGroup(A.length, B.length, 1);
  } else geo.setIndex(idx);
  return geo;
}

// rosto esculpido numa malha só, com proporções reais: olhos no meio da cabeça, órbitas sob o arco
// das sobrancelhas, nariz que alarga do dorso para a ponta, lábios, vinco e queixo, mandíbula afinando.
// Sobrancelhas e barba por fazer pintadas na própria pele, sem peças coladas.
function faceGeo() {
  const hs = S.hi ? 56 : 18, g = new THREE.SphereGeometry(1, hs * 4 / 3 | 0, hs);
  const p = g.attributes.position, col = [], G = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2) - (((y - cy) / sy) ** 2));
  const L = h => new THREE.Color(h).convertSRGBToLinear();
  const base = L(0xca8763), lipC = L(0xa95a4f), red = L(0xc4705a), dark = L(0x5e3328), brow = L(0x2e1e14), stub = L(0xa07c68), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x0 = p.getX(i), y = p.getY(i), z = p.getZ(i), low = clamp((-.15 - y) / .85, 0, 1), x = x0 * (1 - .28 * low * low);
    let dz = 0, lp = 0, rd = 0, ml = 0, br = 0, st = 0;
    if (z > 0) {
      const w = Math.min(1, z * 1.5), ax = Math.abs(x);
      dz += .011 * G(x, y, 0, -.45, .5, .38) + .014 * G(x, y, 0, -.86, .3, .13) + .007 * G(ax, y, .3, .27, .3, .065) - .011 * G(ax, y, .34, .11, .14, .09) + .004 * G(ax, y, .55, -.1, .18, .16);
      if (y < .16) { const t = clamp((.14 - y) / .4, 0, 1); dz += (.0045 + .0095 * t * t) * (y < -.26 ? Math.exp(-(((y + .26) / .05) ** 2)) : 1) * Math.exp(-((x / (.055 + .075 * t)) ** 2)); }
      dz += .006 * G(ax, y, .12, -.29, .065, .045) + .0035 * G(x, y, 0, -.38, .11, .045) + .0055 * G(x, y, 0, -.45, .22, .038) - .0035 * G(x, y, 0, -.5, .25, .016) + .0065 * G(x, y, 0, -.56, .2, .045) - .004 * G(x, y, 0, -.68, .21, .05);
      dz *= w;
      lp = Math.min(1, 1.2 * Math.max(G(x, y, 0, -.45, .22, .036), G(x, y, 0, -.56, .2, .042))) * w;
      ml = .55 * G(x, y - .06 * (x / .2) * (x / .2), 0, -.5, .21, .013) * w;
      rd = .26 * Math.max(G(ax, y, .5, -.15, .2, .15), G(x, y, 0, -.22, .09, .08)) * w;
      br = G(ax, y, .3, .282, .18, .046) * w * clamp((ax - .07) / .06, 0, 1);
      st = .12 * w * clamp((-.3 - y) / .18, 0, 1) * (1 - .8 * lp) + .08 * w * G(x, y, 0, -.42, .28, .05) * (1 - lp);
    }
    if (z <= .2 && y < -.05) st = Math.max(st, .1 * clamp((-.2 - y) / .3, 0, 1) * clamp((z + .5) / .5, 0, 1));
    const X = x * .076, Y = y * .11, Z = z * .097 + dz;
    p.setXYZ(i, X, Y, Z);
    c.copy(base).lerp(red, rd).lerp(stub, st).lerp(lipC, lp).lerp(dark, ml).lerp(brow, br);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
// cabelo curto e penteado de lado: um volume só, com linha do cabelo na testa e nas têmporas
function hairGeo() {
  const g = new THREE.SphereGeometry(1, S.hi ? 72 : 28, S.hi ? 44 : 16, 0, Math.PI * 2, 0, Math.PI * .78), p = g.attributes.position, col = [], c = new THREE.Color();
  const dk = new THREE.Color(0x2c1d13).convertSRGBToLinear(), lt = new THREE.Color(0x5f4130).convertSRGBToLinear();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const wf = clamp((z - .1) / .4, 0, 1), wb = clamp((-z - .05) / .45, 0, 1), yl = wf * (.5 - .26 * x * x) + wb * -.5 + (1 - wf - wb) * .2;
    const t = clamp((y - yl) / .07, 0, 1), sm = t * t * (3 - 2 * t);
    const stripe = Math.sin(70 * (x * .8 + z * .2) + 6 * y) * .5 + .5, n = Math.sin(23 * x + 1.3) * Math.sin(19 * y + .7) * Math.sin(21 * z + 2.1);
    const off = -.01 + sm * (.012 + .024 * Math.max(0, y) * Math.max(0, y) + sm * sm * .002 * n + .006 * clamp(x + .2, 0, 1) * Math.max(0, y));
    p.setXYZ(i, x * (.076 + off), y * (.11 + off), z * (.097 + off));
    c.copy(dk).lerp(lt, clamp(.35 + .45 * n + .15 * stripe, 0, 1) * .75);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/* ---------- baterista: esqueleto, pose e técnica ---------- */
// medidas de um homem de 1,78 m sentado: braço, antebraço, punho até o fulcro, baqueta à frente e atrás do fulcro, coxa e canela
const BD = {lean: .1, Lu: .3, Lf: .265, Lh: .07, Ls: .29, Lb: .118, Lt: .44, Lc: .43};
const SPB = V(TX, .7, TZ + .01);                                         // base da coluna, pivô do tronco
const TOR = {sh: [V(.176, .405, -.01), V(-.176, .405, -.01)], neck: V(0, .49, .025)};
const PELV = V(TX, .62, TZ + .02), HIPS = [V(TX + .094, .625, TZ + .03), V(TX - .094, .625, TZ + .03)];   // [esquerdo, direito]
const Y_ = V(0, 1, 0), X_ = V(1, 0, 0), Z_ = V(0, 0, 1);
const qAx = (a, r) => new THREE.Quaternion().setFromAxisAngle(a, r);
function frameM(o, y, zr) {
  const Yv = y.clone().normalize(), Zv = zr.clone().addScaledVector(Yv, -zr.dot(Yv)).normalize(), Xv = new THREE.Vector3().crossVectors(Yv, Zv);
  return new THREE.Matrix4().makeBasis(Xv, Yv, Zv).setPosition(o);
}
// braço: ombro, cotovelo, punho e mão a partir do ponto em que a ponta da baqueta toca a peça.
// O golpe soma o antebraço (flexão do cotovelo, levando o punho para cima) e o punho (extensão),
// com o ombro abrindo um pouco nos golpes grandes, como na técnica Moeller.
// cotovelo solto perto do tronco; quando a mão cruza para o outro lado (direita no chimbal), ele abre para a frente
function elbowAt(Sh, W0, m) {
  // o cotovelo cai para trás e um pouco para fora, e acompanha o punho; quando a mão cruza o corpo, ele vai para a frente
  const cr = clamp(((Sh.x - W0.x) * m - .06) / .2, 0, 1);
  return ik(Sh, W0, BD.Lu, BD.Lf, V((.25 + .35 * cr) * m, -1, -.45 + .6 * cr));
}
function armPose(side, Sh, c, lf, lw, fwd) {
  const m = side ? -1 : 1;
  const qs = qAx(fwd, m * .3 * lf);
  const W0 = Sh.clone().add(c.P.clone().addScaledVector(c.d0, -BD.Ls).addScaledVector(c.h0, -BD.Lh).sub(Sh).applyQuaternion(qs));
  const E = elbowAt(Sh, W0, m);
  let ne = new THREE.Vector3().crossVectors(W0.clone().sub(E), Sh.clone().sub(E));
  ne = ne.lengthSq() > 1e-10 ? ne.normalize() : V(m, 0, 0);
  const W = E.clone().add(W0.clone().sub(E).applyAxisAngle(ne, lf));
  const d = c.d0.clone().applyQuaternion(qs).applyAxisAngle(ne, lf), hd = c.h0.clone().applyQuaternion(qs).applyAxisAngle(ne, lf);
  const aw = new THREE.Vector3().crossVectors(d, Y_).normalize();
  d.applyAxisAngle(aw, lw); hd.applyAxisAngle(aw, lw * .92);
  const H = W.clone().addScaledVector(hd, BD.Lh);
  const u = Y_.clone().addScaledVector(d, -Y_.dot(d)).normalize().applyAxisAngle(d, -m * (c.roll != null ? c.roll : .2));
  const x = new THREE.Vector3().crossVectors(u, d);
  return {S: Sh, E, W, H, f: d, u, x, ne, tip: H.clone().addScaledVector(d, BD.Ls)};
}
// pedais: plataforma com pivô no calcanhar; ângulo negativo levanta a ponta
// o pedal do chimbal gira em volta da haste, com o calcanhar virado para o banco (pé esquerdo mais para a direita)
const HY = .32, hatHeel = (r, y) => V(HAT.x - r * Math.sin(HY), y, HAT.z - r * Math.cos(HY));
const PED = {k: {o: V(KX, .028, -.562)}, h: {o: hatHeel(.325, .026)}};
const boardDir = a => V(0, -Math.sin(a), Math.cos(a)), boardUp = a => V(0, Math.cos(a), Math.sin(a));
const hatDir = a => boardDir(a).applyAxisAngle(Y_, HY), hatUp = a => boardUp(a).applyAxisAngle(Y_, HY);
// pé direito no bumbo: calcanhar levantado (heel-up, a bola do pé na plataforma e a perna dá o peso) ou apoiado
// (heel-down, o pé inteiro na plataforma e só o tornozelo trabalha); no slide a bola do pé escorrega para a frente
// na plataforma entre as duas notas. Pé esquerdo no chimbal com o calcanhar apoiado
function footPose(side, a, gam, onFloor, up, hd, bo) {
  const o = onFloor ? (side ? V(KX, 0, -.562) : hatHeel(.325, 0)) : (side ? PED.k.o : PED.h.o);
  if (onFloor) a = 0;
  const bd = side ? boardDir : hatDir, bu = side ? boardUp : hatUp;
  const s = bd(a + gam), n = bu(a + gam);
  let A;
  if (side) {
    const B = o.clone().addScaledVector(boardDir(a), .165 + (bo || 0)).addScaledVector(boardUp(a), .009 + (up || 0)); A = B.addScaledVector(s, -.14).addScaledVector(n, .082);
    if (hd > 0) {   // calcanhar apoiado: o pé deita na plataforma, com o calcanhar no pivô
      const sd = boardDir(a - .02), nd = boardUp(a - .02);
      const Ad = o.clone().addScaledVector(boardDir(a), .012).addScaledVector(boardUp(a), .009).addScaledVector(sd, .05).addScaledVector(nd, .082);
      return {A: A.lerp(Ad, hd), f: s.lerp(sd, hd).normalize(), u: n.lerp(nd, hd).normalize()};
    }
  }
  else { const Hh = o.clone().addScaledVector(hatDir(a), .012).addScaledVector(hatUp(a), .009); A = Hh.addScaledVector(s, .05).addScaledVector(n, .082); }
  return {A, f: s, u: n};
}
function solvePose(st) {
  const qc = qAx(Y_, st.yaw).multiply(qAx(X_, BD.lean + st.pitch));
  const tp = p => p.clone().applyQuaternion(qc).add(SPB), fwd = Z_.clone().applyQuaternion(qc);
  const Mx = [];
  Mx[0] = new THREE.Matrix4().makeTranslation(PELV.x, PELV.y, PELV.z);
  Mx[1] = new THREE.Matrix4().makeRotationFromQuaternion(qc).setPosition(SPB);
  const qh = qc.clone().multiply(qAx(Y_, st.hy)).multiply(qAx(X_, .03 + st.hp));
  Mx[2] = new THREE.Matrix4().makeRotationFromQuaternion(qh).setPosition(tp(TOR.neck));
  const arms = [0, 1].map(s => {
    const A = st.arm[s], a = armPose(s, tp(TOR.sh[s]), A.c, A.lf, A.lw, fwd), b = 3 + s * 3;
    Mx[b] = frameM(a.S, a.E.clone().sub(a.S), a.ne);
    Mx[b + 1] = frameM(a.E, a.W.clone().sub(a.E), a.ne.clone().multiplyScalar(.5).add(a.u));
    Mx[b + 2] = new THREE.Matrix4().makeBasis(a.x, a.u, a.f).setPosition(a.H);
    return a;
  });
  const feet = [footPose(0, st.ah, st.gl, st.floorH, 0), footPose(1, st.ak, st.gr, st.floorK, st.kup, st.khd || 0, st.kbo || 0)];
  const legs = [0, 1].map(s => {
    const F = feet[s], hip = HIPS[s], K = ik(hip, F.A, BD.Lt, BD.Lc, s ? V(-.2, .45, 1) : V(.1, 1, .4)), b = 9 + s * 3;
    const kn = new THREE.Vector3().crossVectors(K.clone().sub(hip), F.A.clone().sub(K)).normalize();
    Mx[b] = frameM(hip, K.clone().sub(hip), Z_.clone().addScaledVector(kn, 0));
    Mx[b + 1] = frameM(K, F.A.clone().sub(K), F.f);
    Mx[b + 2] = new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(F.u, F.f), F.u, F.f).setPosition(F.A);
    return {hip, K, A: F.A, f: F.f, u: F.u};
  });
  return {Mx, arms, legs, qc, tp};
}
// dedos e polegar em volta da baqueta, no espaço da mão (x para fora, y dorso, z ao longo da baqueta)
function fingers(hg, m) {
  const Pp = (a, b, c) => V(a * m, b, c);
  [[.03, .0092], [.01, .0096], [-.01, .009], [-.028, .0077]].forEach(([z, fr], k) => {
    const K = Pp(.033, .016, z), Mi = Pp(.03, -.012, z + .003), Tp = Pp(.007, -.017, z + .004);
    ball(K, fr * 1.08, M.skin, hg, false);
    rod(K, Mi, fr, M.skin, hg, fr * .95);
    ball(Mi, fr * .96, M.skin, hg, false);
    rod(Mi, Tp, fr * .95, M.skin, hg, fr * .85);
    ball(Tp, fr * .88, M.skin, hg, false);
    const nail = ball(Tp.clone().add(V(.003 * m, -.0035, .0035)), fr * .62, M.nail, hg, false); nail.scale.set(.6, .45, 1);
  });
  const t0 = Pp(-.012, .02, -.024), t1 = Pp(-.016, .014, .012), t2 = Pp(-.012, .01, .038);
  rod(t0, t1, .0108, M.skin, hg, .0096); ball(t1, .0096, M.skin, hg, false);
  rod(t1, t2, .0096, M.skin, hg, .0083); ball(t2, .0086, M.skin, hg, false);
}
// baqueta 5A de nogueira: corpo, ombro afinando e ponta oval
function stickGeo() {
  const pts = [[0, -BD.Lb], [.0068, -BD.Lb + .002], [.0072, -BD.Lb + .006], [.0073, .17], [.0062, .22], [.0042, .262], [.0028, .276], [.0042, .282], [.0046, .287], [.0036, .292], [0, .2935]];
  const g = new THREE.LatheGeometry(pts.map(q => V2(q[0], q[1])), Q.s * 2);
  g.rotateX(Math.PI / 2);
  return g;
}
// tênis: cabedal, biqueira e solado claro, no espaço do pé (origem no tornozelo, z para a ponta, y para cima)
let SHOE = null, STICK = null;
function shoeGeo() {
  const T = [], E1 = (o, rx, ry, rz, k, reg) => T.push({e: 1, o, bx: X_, by: Y_, bz: Z_, rx, ry, rz, k, reg, bn: 0});
  const C1 = (a, b, r1, r2, k, reg) => T.push({e: 0, a, b, r1, r2, k, reg, bn: 0});
  C1(V(0, -.045, -.02), V(0, -.05, .14), .046, .042, .02, 0);
  E1(V(0, -.05, .16), .047, .033, .062, .02, 0);
  E1(V(0, -.035, .03), .042, .045, .06, .02, 0);
  C1(V(0, .0, -.01), V(0, -.03, .02), .045, .046, .015, 0);
  E1(V(0, -.075, .065), .052, .014, .15, .008, 1);
  E1(V(0, -.072, -.03), .044, .014, .06, .008, 1);
  return sdfMesh(T, S.hi ? .0055 : .011, [new THREE.Color(0x2c2f34).convertSRGBToLinear(), new THREE.Color(0xd8d4cb).convertSRGBToLinear()], 0, (x, y, z, CO, i) => {
    if (y > -.04 && y < -.005 && z > .01 && z < .13 && Math.abs(x) < .02) { const k = (Math.sin(z * 260) > .3 ? .55 : .35); CO[i] = CO[i + 1] = CO[i + 2] = k; }
  });
}
let RIG = null, DECOR = null;
function drummer(st) {
  const g = new THREE.Group(), T = [];
  const P0 = solvePose(st), Mx = P0.Mx, tp = P0.tp;
  const cap = (a, b, r1, r2, k, reg, bn) => T.push({e: 0, a, b, r1, r2, k, reg, bn});
  const ell = (o, bx, by, bz, rx, ry, rz, k, reg, bn) => T.push({e: 1, o, bx, by, bz, rx, ry, rz, k, reg, bn});
  // elipsoide com eixo y dado e x o mais perto possível de xr
  const ellY = (o, y, xr, rx, ry, rz, k, reg, bn) => { const by = y.clone().normalize(), bx = xr.clone().addScaledVector(by, -xr.dot(by)).normalize(); ell(o, bx, by, new THREE.Vector3().crossVectors(bx, by), rx, ry, rz, k, reg, bn); };
  const qc = P0.qc, TXa = X_.clone().applyQuaternion(qc), TYa = Y_.clone().applyQuaternion(qc), TZa = Z_.clone().applyQuaternion(qc);
  const tor = (x, y, z, rx, ry, rz, k, reg) => ell(tp(V(x, y, z)), TXa, TYa, TZa, rx, ry, rz, k, reg === undefined ? 0 : reg, 1);
  // regiões: 0 camiseta, 1 pele, 2 jeans. Quadril e coxas no banco
  ell(V(TX, .6, TZ + .005), X_, Y_, Z_, .172, .085, .14, .05, 2, 0);
  ell(V(TX, .655, TZ - .045), X_, Y_, Z_, .15, .07, .1, .04, 2, 0);
  // tronco: cintura, abdômen, peito, peitorais, costas, trapézio e ombros (camiseta)
  tor(0, .03, .005, .158, .075, .118, .05, 2);
  tor(0, .1, .012, .152, .1, .112, .05);
  tor(0, .22, .02, .163, .12, .113, .05);
  tor(0, .32, .016, .17, .1, .108, .05);
  [1, -1].forEach(s => tor(s * .072, .315, .07, .072, .058, .04, .03));
  tor(0, .37, -.03, .16, .07, .09, .05);
  [1, -1].forEach(s => tor(s * .1, .425, -.012, .083, .029, .054, .04));
  // pescoço: base no tronco, alto na cabeça
  cap(tp(V(0, .43, .005)), tp(TOR.neck), .055, .051, .025, 1, 1);
  cap(tp(TOR.neck), tp(TOR.neck).add(V(0, .06, .03).applyQuaternion(qc)), .05, .047, .02, 1, 2);
  // braços: deltoide e manga da camiseta, bíceps e tríceps, antebraço, punho e palma
  P0.arms.forEach((a, s) => {
    const b = 3 + s * 3, m = s ? -1 : 1, ua = a.E.clone().sub(a.S).normalize(), fa = a.W.clone().sub(a.E).normalize();
    const at = (t) => a.S.clone().lerp(a.E, t), af = (t) => a.E.clone().lerp(a.W, t);
    ellY(a.S.clone().addScaledVector(ua, .02).add(TXa.clone().multiplyScalar(m * .008)), ua, TXa, .059, .067, .059, .03, 0, b);
    cap(a.S.clone().addScaledVector(ua, .04), at(.55), .063, .06, .02, 0, b);
    cap(at(.08), a.E, .053, .044, .01, 1, b);
    ellY(at(.5).addScaledVector(TZa, .012), ua, TXa, .046, .088, .049, .02, 1, b);
    ellY(af(.22), fa, a.ne, .048, .082, .044, .02, 1, b + 1);
    cap(a.E.clone().addScaledVector(fa, -.01), a.W, .044, .03, .015, 1, b + 1);
    const at3 = (p, q, r) => a.H.clone().addScaledVector(a.x, p * m).addScaledVector(a.u, q).addScaledVector(a.f, r), Pc = at3(.016, .02, -.014);
    cap(a.W, Pc, .026, .022, .015, 1, b + 2);
    ell(Pc, a.x, a.u, a.f, .027, .02, .046, .015, 1, b + 2);
    ell(at3(-.006, .017, -.032), a.x, a.u, a.f, .016, .018, .027, .01, 1, b + 2);
  });
  // pernas: coxa e joelho, canela e panturrilha, todas no jeans
  P0.legs.forEach((l, s) => {
    const b = 9 + s * 3, th = l.K.clone().sub(l.hip).normalize(), sh = l.A.clone().sub(l.K).normalize();
    cap(l.hip, l.K, .082, .056, .03, 2, b);
    ellY(l.hip.clone().lerp(l.K, .4).add(V(0, .015, 0)), th, X_, .07, .15, .06, .03, 2, b);
    ellY(l.K.clone().addScaledVector(th, -.01), th, X_, .055, .05, .055, .02, 2, b + 1);
    cap(l.K, l.A, .054, .043, .02, 2, b + 1);
    ellY(l.K.clone().lerp(l.A, .3).addScaledVector(Z_, -.018), sh, X_, .052, .1, .05, .02, 2, b + 1);
  });
  const L = h => new THREE.Color(h).convertSRGBToLinear();
  const geo = sdfMesh(T, S.hi ? .0078 : .016, [L(0x3b3e44), L(0xc8845f), L(0x1f2748)], 15, (x, y, z, CO, i, rd) => {
    // jeans com leve desbotado nas coxas e camiseta mais clara nos ombros
    if (rd[2] < rd[0] && rd[2] < rd[1]) { const k = 1 + .18 * clamp((y - .55) / .08, 0, 1) * clamp((z + .7) / .25, 0, 1); CO[i] *= k; CO[i + 1] *= k; CO[i + 2] *= k * 1.04; }
  }, [0, .007, .002], 1);
  const bones = Mx.map(mx => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; b.matrix.copy(mx); g.add(b); return b; });
  const body = new THREE.SkinnedMesh(geo, [M.body, M.bodySkin]);
  body.castShadow = body.receiveShadow = true; body.frustumCulled = false;
  g.add(body);
  g.updateMatrixWorld(true);
  body.bind(new THREE.Skeleton(bones));
  // cabeça presa ao osso da cabeça: rosto, olhos, orelhas e cabelo
  const hd = new THREE.Group(); hd.position.set(0, .1, .03); hd.scale.setScalar(1.12); bones[2].add(hd);
  const fg = faceGeo(), fp = fg.attributes.position;
  mesh(fg, M.face, hd);
  const surfZ = (x, y) => { let z = 0; for (let i = 0; i < fp.count; i++) if (Math.abs(fp.getX(i) - x) < .004 && Math.abs(fp.getY(i) - y) < .004) z = Math.max(z, fp.getZ(i)); return z; };
  [1, -1].forEach(s => {
    const e = V(s * .029, .0132, .0738);
    ball(e, .0128, M.eyeW, hd, false);
    ball(e.clone().add(V(0, 0, .0094)), .0084, M.iris, hd, false).scale.set(1, 1, .45);
    ball(e.clone().add(V(0, 0, .012)), .0036, M.pupil, hd, false).scale.set(1, 1, .4);
    const up = mesh(new THREE.SphereGeometry(.0137, Q.s * 2, Q.s, 0, Math.PI * 2, 0, Math.PI * .3), M.skin, hd, false); up.position.copy(e); up.rotation.x = .2;
    const dn = mesh(new THREE.SphereGeometry(.0135, Q.s * 2, Q.s, 0, Math.PI * 2, Math.PI * .74, Math.PI * .26), M.skin, hd, false); dn.position.copy(e); dn.rotation.x = -.12;
    ball(V(s * .0082, -.0338, .1045), .003, M.nostril, hd, false).scale.set(1.3, .55, 1);
    [[.017, .0318, .06], [.029, .0332, .02], [.04, .0312, -.16]].forEach(([bx, by, rz]) => {
      const b = ball(V(s * bx, by, surfZ(s * bx, by) + .0009), 1, M.brow, hd, false); b.scale.set(.0098, .0021, .003); b.rotation.set(0, s * (.12 + bx * 7), s * rz);
    });
    // linha dos cílios na borda da pálpebra de cima
    const ls = mesh(new THREE.SphereGeometry(.0139, Q.s * 3, Q.s, 0, Math.PI * 2, Math.PI * .28, Math.PI * .045), M.brow, hd, false); ls.position.copy(e); ls.rotation.x = .2;
    const ear = ball(V(s * .077, -.006, -.006), .029, M.skin, hd); ear.scale.set(.28, 1, .6); ear.rotation.y = s * .25;
    ball(V(s * .0805, -.004, -.004), .016, M.skinD, hd, false).scale.set(.26, .7, .48);
  });
  mesh(hairGeo(), M.hairV, hd);
  // mãos: dedos e baqueta presos ao osso da mão
  [5, 8].forEach((b, s) => {
    fingers(bones[b], s ? -1 : 1);
    mesh(STICK, M.stick, bones[b]);
  });
  // pés: tênis presos ao osso do pé
  [11, 14].forEach(b => mesh(SHOE, M.shoe, bones[b]));
  RIG = {g, bones, body, P: P0};
  return g;
}
// pontos de toque de cada peça para cada mão [esquerda, direita]: ponta da baqueta, direção da baqueta e da mão
let CT = {};
const PART = {};
function contacts() {
  kit.updateMatrixWorld(true);
  const inv = kit.matrixWorld.clone().invert(), out = {}, qc0 = qAx(X_, BD.lean);
  const loc = o => new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
  // a baqueta aponta para a peça a partir do peito, aberta em V: a esquerda cruza para a direita e vice-versa
  // o punho e o antebraço seguem a baqueta: ela sai da mão quase na linha do antebraço, só um pouco virada para dentro
  // (dev), e a mão fica no meio do caminho entre o antebraço e a baqueta. Acha a posição por aproximações.
  const DEV = .5;
  const mk = (P, n, s, alpha, roll, yv, dev) => {
    const m = s ? -1 : 1, base = TOR.sh[s].clone().applyQuaternion(qc0).add(SPB);
    const stick = ah => {
      const A = ah.dot(n), B = n.y;
      const beta = clamp(Math.acos(clamp(-Math.sin(alpha) / Math.hypot(A, B), -1, 1)) - Math.atan2(B, A), -.5, .9);
      return ah.clone().multiplyScalar(Math.cos(beta)).addScaledVector(Y_, -Math.sin(beta)).normalize();
    };
    let ah = V(P.x - base.x, 0, P.z - base.z).normalize().applyAxisAngle(Y_, -m * yv[s]), d0 = stick(ah), h0 = d0.clone();
    for (let it = 0; it < 12; it++) {
      const W0 = P.clone().addScaledVector(d0, -BD.Ls).addScaledVector(h0, -BD.Lh), E = elbowAt(base, W0, m);
      const fa = W0.clone().sub(E).normalize(), fh = V(fa.x, 0, fa.z).normalize().applyAxisAngle(Y_, -m * dev);
      ah.lerp(fh, .6).normalize();
      d0 = stick(ah);
      h0 = fa.clone().lerp(d0, .45).normalize();
    }
    return {P, d0, h0, roll};
  };
  PARTS.forEach(p => {
    let C, n, R;
    if (p.kind === 'drum' && p.key !== 'bumbo') { const m = loc(p.drum.userData.top); C = V(0, 0, 0).applyMatrix4(m); n = V(0, 1, 0).transformDirection(m); R = p.drum.userData.r; }
    else if (p.kind === 'cym' || p.kind === 'hat') { const m = loc(p.c); C = V(0, 0, 0).applyMatrix4(m); n = V(0, 1, 0).transformDirection(m); R = p.R; }
    else if (p.kind === 'bell') { C = V(0, 0, 0).applyMatrix4(loc(p.c)).add(V(0, .04, 0)); n = Y_.clone(); R = .05; }
    else return;
    const toD = V(TX - C.x, 0, TZ - C.z).projectOnPlane(n).normalize(), lat = X_.clone().projectOnPlane(n).normalize();
    const at = (s, r, l, up) => C.clone().addScaledVector(toD, r).addScaledVector(lat, (s ? -1 : 1) * l).addScaledVector(n, up);
    const fl = p.key.startsWith('surdo');
    // aro (cross-stick): a mão esquerda deita a baqueta sobre a pele, a ponta de trás apoiada perto da borda,
    // e o corpo da baqueta bate no aro do lado oposto (por volta de 1 a 2 horas, na visão do baterista)
    if (p.key === 'caixa') out.cross = [0, 1].map(s => {
      const m = s ? -1 : 1, dir = lat.clone().multiplyScalar(-m * .55).addScaledVector(toD, -.85).normalize();
      const P = C.clone().addScaledVector(dir, R + .08).addScaledVector(n, .021), d0 = dir.clone().addScaledVector(n, .035).normalize();
      const h0 = d0.clone().applyAxisAngle(n, m * .3);
      return {P, d0, h0, roll: .12};
    });
    if (p.key === 'conducao') out.cupula = [0, 1].map(s => mk(at(s, R * .12, 0, .03), n, s, .2, .25, [.2, .35], .3));
    if (p.kind === 'bell') { out[p.key] = [0, 1].map(s => mk(C.clone(), n, s, .15, .25, [.2, .1], .3)); return; }
    out[p.key] = [0, 1].map(s => p.kind === 'drum' ? mk(at(s, -R * .06, .034, .003), n, s, .26, .15, fl ? [.42, .42] : [.6, .15], fl ? .3 : DEV)
      : p.kind === 'hat' ? mk(at(s, R * .58, 0, .013), n, s, .16, .3, [.5, -.05], .3)
      : mk(at(s, R * (p.key === 'conducao' ? .55 : .86), 0, .009), n, s, p.key === 'conducao' ? .14 : .06, .25, p.key === 'conducao' ? [.2, .35] : [.2, .15], .3));
  });
  return out;
}
// mãos em repouso: esquerda na caixa, direita no chimbal (ou na caixa, se o chimbal não estiver à vista)
function homes() {
  const hat = PART.chimbal && PART.chimbal.obj.visible && CT.chimbal, sn = PART.caixa && PART.caixa.obj.visible;
  return [CT.caixa ? CT.caixa[0] : null, hat ? CT.chimbal[1] : CT.caixa ? CT.caixa[1] : null];
}
function yawOf(st) {
  const cx = (st.arm[0].c.P.x + st.arm[1].c.P.x) / 2, cz = (st.arm[0].c.P.z + st.arm[1].c.P.z) / 2;
  return clamp(.5 * Math.atan2(cx - .17, cz - TZ), -.3, .32);
}
function restSt(h) {
  h = h || homes();
  const st = {yaw: 0, pitch: 0, hy: 0, hp: 0, arm: [{c: h[0], lf: .03, lw: .3}, {c: h[1], lf: .03, lw: .3}], ak: -.16, gr: .42, kup: 0, khd: 0, kbo: 0, ah: -.05, gl: 0,
    floorK: !!(PART.pedal && !PART.pedal.obj.visible), floorH: !!(PART['estante-chimbal'] && !PART['estante-chimbal'].obj.visible)};
  st.yaw = yawOf(st); st.hy = .35 * st.yaw;
  return st;
}
// aplica a pose: ossos, plataformas dos pedais, batedor do bumbo e abertura do chimbal
function poseRig(st) {
  if (!RIG) return;
  const P = solvePose(st);
  P.Mx.forEach((mx, i) => { const b = RIG.bones[i]; b.matrix.copy(mx); b.matrixWorldNeedsUpdate = true; });
  if (RIG.kb) RIG.kb.rotation.x = st.ak;
  if (RIG.hb) RIG.hb.rotation.x = st.ah;
  if (RIG.beater) RIG.beater.rotation.x = -.35 + .62 * clamp((st.ak + .16) / .13, 0, 1);
  const hh = PART.chimbal;
  if (hh) hh.hiG.position.y = hh.hy + .021 * clamp((-.05 - st.ah) / .14, 0, 1);
}
let FOCUS_SET = null;
function build() {
  if (kit) { turn.remove(kit); kit.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  PARTS.length = 0;
  Q = S.hi ? {r: 56, l: 72, t: 64, s: 10} : {r: 16, l: 20, t: 18, s: 5};
  STICK = stickGeo(); SHOE = shoeGeo();
  kit = new THREE.Group();
  kit.position.set(.2, .062, .3);
  turn.add(kit);
  const add = (key, name, cat, obj, ex, snd, kind, extra) => {
    const p = Object.assign({key, name, cat, obj, home: obj.position.clone(), ex: V(ex[0], ex[1], ex[2]), snd, kind, hit: 0, age: 0}, extra || {});
    p.i = PARTS.push(p) - 1;
    PART[key] = p;
    kit.add(obj);
    obj.traverse(o => { o.userData.pk = p.i; });
    return p;
  };

  // Bumbo 22" x 18", deitado, pele de resposta para a plateia
  const kick = drum(.559, KH, {lugs: 10, wood: true, top: M.front, bot: M.head, port: true});
  kick.rotation.x = Math.PI / 2;
  const kickG = new THREE.Group(); kickG.position.set(KX, KY, 0); kickG.add(kick);
  [1, -1].forEach(s => {
    const m = V(s * KR * .9, -KR * .38, .09), f = V(s * (KR + .1), -KY + .016, .22);
    box(.03, .045, .05, M.chrome, kickG, m, false);
    rod(m, f, .0095, M.chrome, kickG);
    mesh(new THREE.CylinderGeometry(.012, .016, .025, Q.s * 2), M.rubber, kickG).position.copy(f);
  });
  box(.06, .03, .08, M.chrome, kickG, V(0, KR + .012, .04));
  badge(kick, V(0, 0, -1), KH * .12);
  const kickP = add('bumbo', 'Bumbo 22"', 'bumbo', kickG, [0, 0, .6], 'kick', 'drum', {drum: kick});

  // Pedal do bumbo
  const pd = new THREE.Group();
  box(.12, .008, .32, M.dark, pd, V(KX, .004, -.45));
  box(.09, .014, .07, M.dark, pd, V(KX, .015, -.585));
  // plataforma com pivô no calcanhar: afunda quando o pé toca
  const kb = new THREE.Group(); kb.position.copy(PED.k.o); kb.rotation.x = -.16; pd.add(kb);
  box(.085, .012, .25, M.alu, kb, V(0, .006, .125));
  box(.07, .003, .09, M.rubber, kb, V(0, .0135, .17), false);
  [1, -1].forEach(s => rod(V(KX + s * .058, .008, -.29), V(KX + s * .058, .2, -.29), .008, M.chrome, pd));
  rod(V(KX - .07, .19, -.29), V(KX + .07, .19, -.29), .006, M.chrome, pd);
  cyl(.022, .018, M.dark, pd, V(KX + .03, .19, -.29)).rotation.z = Math.PI / 2;
  rod(V(KX + .03, .168, -.29), V(KX + .03, .07, -.318), .005, M.dark, pd);
  rod(V(KX + .075, .03, -.29), V(KX + .075, .14, -.29), .009, M.dark, pd);
  box(.04, .03, .04, M.chrome, pd, V(KX, .02, -.262));
  const bt = new THREE.Group(); bt.position.set(KX, .19, -.29); bt.rotation.x = -.35; pd.add(bt);
  rod(V(0, 0, 0), V(0, .165, 0), .004, M.chrome, bt);
  const bh = mesh(new THREE.CylinderGeometry(.03, .03, .045, Q.s * 2), M.beater, bt); bh.position.y = .17; bh.rotation.z = Math.PI / 2;
  add('pedal', 'Pedal do bumbo', 'ferragens', pd, [0, 0, -.25]);
  kickP.beater = bt;

  // Tons 10" x 8" e 12" x 9", inclinados para o baterista, presos no suporte duplo
  const J = V(KX, .67, .005), hold = new THREE.Group();
  box(.064, .012, .1, M.chrome, hold, V(KX, .58, .035));
  rod(V(KX, .584, .035), J, .0165, M.chrome, hold);
  cyl(.022, .012, M.chrome, hold, V(KX, .612, .025));
  box(.07, .052, .052, M.chrome, hold, J);
  wing(hold, J.clone().add(V(0, 0, .027)), V(0, 0, 1));
  [[.254, .203, .13, .78, -.07, .1, 'tom1', 'Tom 10"', [.25, .45, .2]], [.305, .229, -.27, .79, -.05, -.1, 'tom2', 'Tom 12"', [-.25, .45, .2]]].forEach(([d, h, x, y, z, rz, snd, name, ex]) => {
    const t = drum(d, h, {lugs: 6, die: true, top: M.head, bot: M.reso});
    const w = new THREE.Group(); w.position.set(x, y, z); w.rotation.set(-.38, 0, rz); w.add(t); badge(t, inLocal(w, V(0, 0, 1)));
    const loc = J.clone().sub(w.position).applyQuaternion(w.quaternion.clone().invert());
    const dl = V(loc.x, 0, loc.z).normalize(), bl = V(dl.x * (d / 2 + .02), -h * .12, dl.z * (d / 2 + .02));
    box(.034, .05, .03, M.chrome, w, bl).rotation.y = -Math.atan2(dl.z, dl.x);
    const bw = bl.clone().applyQuaternion(w.quaternion).add(w.position), ad = bw.clone().sub(J).normalize();
    rod(J, bw, .0095, M.chrome, hold);
    [[.055, .021, .05], [bw.distanceTo(J) - .03, .017, .036]].forEach(([k, rr, ll]) => {
      const hc = mesh(new THREE.CylinderGeometry(rr, rr, ll, Q.s * 2), M.chrome, hold); hc.position.copy(J).addScaledVector(ad, k); hc.quaternion.setFromUnitVectors(UP, ad);
      wing(hold, hc.position.clone().add(V(0, rr, 0)), UP);
    });
    add(snd, name, 'tons', w, ex, snd, 'drum', {drum: t});
  });
  add('suporte', 'Suporte dos tons', 'ferragens', hold, [0, .25, .3]);

  // Splash 10" num braço preso ao suporte dos tons
  const SPL = V(-.065, 1.1, .1), spl = cymbal(.127, .04, .016, true);
  spl.position.copy(SPL); spl.rotation.set(-.32, 0, 0);
  add('splash', 'Splash 10"', 'pratos', spl, [0, .45, .3], 'splash', 'cym', {c: spl.userData.c, R: .127});
  const sa = new THREE.Group(), se = V(SPL.x, SPL.y - .05, SPL.z);
  cyl(.019, .03, M.chrome, sa, V(KX, .64, .016)); wing(sa, V(KX, .64, .036), V(0, 0, 1));
  rod(V(KX, .64, .016), se, .0085, M.chrome, sa);
  ball(se, .016, M.chrome, sa); wing(sa, se.clone().add(V(.016, 0, 0)), V(1, 0, 0));
  rod(se, V(SPL.x, SPL.y + .025, SPL.z), .0042, M.chrome, sa);
  add('splash-estante', 'Braço do splash', 'ferragens', sa, [0, .25, .3]);

  // Cowbell preso no aro do bumbo, do lado do baterista
  const cbG = new THREE.Group(), cl = V(KX - .29 * Math.sin(rad(18)), KY + .29 * Math.cos(rad(18)), -KH / 2 - .008);
  box(.034, .03, .03, M.chrome, cbG, cl);
  const CB = V(-.17, .68, -.33), fd = V(-.14, -.25, 1).normalize(), bellG = new THREE.Group();
  bellG.position.copy(CB); cbG.add(bellG);
  const og = new THREE.Group(); og.quaternion.setFromUnitVectors(UP, fd); bellG.add(og);
  const sg = new THREE.Group(); sg.scale.set(1.3, 1, .8); og.add(sg);
  mesh(new THREE.CylinderGeometry(.026, .048, .165, 4, 1, true), M.cowbell, sg).rotation.y = Math.PI / 4;
  box(.0368, .004, .0368, M.cowbell, sg, V(0, .0825, 0));
  const ce = CB.clone().addScaledVector(fd, .06).add(V(0, -.03, 0));
  box(.02, .02, .03, M.chrome, cbG, ce);
  rod(cl.clone().add(V(0, .015, 0)), ce, .0055, M.chrome, cbG);
  add('cowbell', 'Cowbell', 'cowbell', cbG, [-.15, .3, -.2], 'cowbell', 'bell', {c: bellG});

  // Caixa 14" x 5,5" com esteira por baixo
  const sn = drum(.356, .14, {lugs: 10, bot: M.snareBot, wires: true});
  box(.03, .07, .022, M.chrome, sn.userData.body, V(-.07, 0, -.192), false);
  box(.028, .05, .02, M.chrome, sn.userData.body, V(.07, 0, .19), false);
  const snG = new THREE.Group(); snG.position.copy(SN); snG.rotation.set(-.06, 0, .04); snG.add(sn); badge(sn, inLocal(snG, V(-.4, 0, -1)));
  add('caixa', 'Caixa 14"', 'caixa', snG, [.3, .25, -.15], 'snare', 'drum', {drum: sn});
  const ss = new THREE.Group(), by = SN.y - .11;
  tripod(ss, SN.x, SN.z, .2, .16, [0, 120, 200]);
  rod(V(SN.x, .19, SN.z), V(SN.x, by, SN.z), .011, M.chrome, ss);
  ball(V(SN.x, by, SN.z), .022, M.chrome, ss);
  wing(ss, V(SN.x, by, SN.z), V(1, 0, 0));
  [30, 150, 270].forEach(dg => { const a = rad(dg), e = V(SN.x + Math.sin(a) * .172, SN.y - .086, SN.z + Math.cos(a) * .172); rod(V(SN.x, by, SN.z), e, .006, M.chrome, ss); ball(e, .01, M.rubber, ss, false); });
  add('estante-caixa', 'Estante da caixa', 'ferragens', ss, [.3, 0, -.15]);

  // Surdos 14" x 14" e 16" x 16" com pés
  [[.356, .356, -.44, .66, -.47, 'surdo1', 'Surdo 14"', [-.35, .15, -.3], [60, 180, 300]], [.406, .406, -.73, .66, -.79, 'surdo2', 'Surdo 16"', [-.5, .15, -.35], [0, 120, 240]]].forEach(([d, h, x, top, z, snd, name, ex, legs]) => {
    const t = drum(d, h, {lugs: 8, die: true, top: M.head, bot: M.reso}), r = d / 2, y = top - h / 2;
    const w = new THREE.Group(); w.position.set(x, y, z); w.rotation.set(-.05, 0, -.04); w.add(t); badge(t, inLocal(w, V(0, 0, 1)), h * .1);
    legs.forEach(dg => {
      const a = rad(dg), sa = Math.sin(a), ca = Math.cos(a), f = V(sa * (r + .1), -y + .016, ca * (r + .1));
      box(.03, .05, .032, M.chrome, w, V(sa * (r + .014), h * .22, ca * (r + .014))).rotation.y = a; wing(w, V(sa * (r + .03), h * .22 + .012, ca * (r + .03)), V(sa, 0, ca));
      rod(V(sa * (r + .03), h * .22, ca * (r + .03)), f, .0098, M.chrome, w);
      mesh(new THREE.CylinderGeometry(.012, .016, .025, Q.s * 2), M.rubber, w).position.copy(f);
    });
    add(snd, name, 'surdos', w, ex, snd, 'drum', {drum: t});
  });

  // Chimbal 14" com estante, embreagem e pedal
  const hh = new THREE.Group(); hh.position.copy(HAT); hh.rotation.set(-.03, 0, 0);
  const lo = cymbal(.178, .05, .018); lo.rotation.x = Math.PI; lo.position.y = -.012; hh.add(lo);
  const hi = cymbal(.178, .05, .018); hi.position.y = .012; hh.add(hi);
  cyl(.016, .012, M.felt, hi.userData.c, V(0, .026, 0));
  cyl(.012, .022, M.dark, hi.userData.c, V(0, .043, 0), false);
  add('chimbal', 'Chimbal 14"', 'pratos', hh, [.35, .35, 0], 'hat', 'hat', {c: hi.userData.c, hiG: hi, hy: .012, R: .178});
  const hs = new THREE.Group();
  tripod(hs, HAT.x, HAT.z, .3, .22, [0, 120, 240]);
  rod(V(HAT.x, .28, HAT.z), V(HAT.x, .62, HAT.z), .0135, M.chrome, hs);
  cyl(.02, .036, M.chrome, hs, V(HAT.x, .62, HAT.z)); cyl(.021, .011, M.chrome, hs, V(HAT.x, .592, HAT.z));
  wing(hs, V(HAT.x, .62, HAT.z), V(TX - HAT.x, 0, TZ - HAT.z).normalize());
  rod(V(HAT.x, .62, HAT.z), V(HAT.x, HAT.y - .04, HAT.z), .011, M.chrome, hs);
  cyl(.026, .012, M.felt, hs, V(HAT.x, HAT.y - .036, HAT.z));
  rod(V(HAT.x, HAT.y - .04, HAT.z), V(HAT.x, HAT.y + .1, HAT.z), .004, M.chrome, hs);
  const hb = new THREE.Group(); hb.position.copy(PED.h.o); hb.rotation.order = 'YXZ'; hb.rotation.y = HY; hb.rotation.x = -.05; hs.add(hb);
  box(.085, .012, .28, M.alu, hb, V(0, .006, .14));
  box(.07, .003, .1, M.rubber, hb, V(0, .0135, .2), false);
  box(.09, .014, .07, M.dark, hs, hatHeel(.335, .015)).rotation.y = HY;
  rod(hatHeel(.05, .085), V(HAT.x, .28, HAT.z), .005, M.dark, hs);
  add('estante-chimbal', 'Estante do chimbal', 'ferragens', hs, [.35, 0, 0]);

  // Pratos de ataque e de condução em estantes girafa
  [['ataque1', 'Ataque 16"', .203, .055, .022, V(.4, 1.2, .02), [-.3, 0, .2], 'crash', V(.62, 0, .26), [60, 180, 300], [.3, .35, .3]],
   ['ataque2', 'Ataque 18"', .229, .06, .024, V(-.46, 1.28, .14), [-.3, 0, -.18], 'crash2', V(-.7, 0, .4), [60, 180, 300], [-.3, .35, .3]],
   ['conducao', 'Condução 20"', .254, .075, .03, V(-.72, .98, -.26), [-.2, 0, -.14], 'ride', V(-1, 0, -.06), [0, 120, 240], [-.4, .35, -.1]],
   ['ataque3', 'Ataque 17"', .216, .057, .023, V(.84, 1.32, -.16), [-.28, 0, .3], 'crash3', V(1.08, 0, -.04), [60, 180, 300], [.4, .35, 0]],
   ['china', 'China 18"', .229, .065, .028, V(-1.02, 1.25, -.55), [-.35, 0, -.22], 'china', V(-1.25, 0, -.85), [60, 180, 300], [-.35, .4, -.2]]
  ].forEach(([k, name, R, bR, bH, pos, tilt, snd, base, angs, ex]) => {
    const ch = k === 'china', c = ch ? china(R, bR, bH) : cymbal(R, bR, bH, true);
    c.position.copy(pos); c.rotation.set(tilt[0], tilt[1], tilt[2]);
    add(k, name, 'pratos', c, ex, snd, 'cym', {c: c.userData.c, R});
    const st = new THREE.Group();
    cymStand(st, base, pos, angs, ch ? bH : 0);
    add(k + '-estante', 'Estante', 'ferragens', st, [ex[0], 0, ex[2]]);
  });

  DECOR = new THREE.Group(); kit.add(DECOR);

  // Banco com assento acolchoado
  const th = new THREE.Group();
  tripod(th, TX, TZ, .15, .3, [60, 180, 300]);
  rod(V(TX, .14, TZ), V(TX, .44, TZ), .022, M.chrome, th);
  cyl(.06, .025, M.plastic, th, V(TX, .445, TZ));
  lathe([[.001, .455], [.16, .455], [.178, .468], [.186, .49], [.182, .512], [.165, .526], [.12, .533], [.001, .535]], M.seat, th).position.set(TX, 0, TZ);
  add('banco', 'Banco', 'ferragens', th, [0, 0, -.45]);

  // baterista: pontos de toque das peças, pose de repouso e esqueleto
  CT = contacts();
  add('baterista', 'Baterista', 'baterista', drummer(restSt([CT.caixa[0], CT.chimbal[1]])), [0, 0, -.45]);
  Object.assign(RIG, {kb, hb, beater: bt});
  PARTS.forEach(p => { if (p.key !== 'baterista') mergeStatic(p.obj); });

  applyVis();
}
function hits(dt) {
  let on = false;
  PARTS.forEach(p => {
    if (!p.hit) return;
    on = true;
    p.age += dt;
    if (p.kind === 'drum') {
      p.hit *= Math.exp(-dt * 10);
      p.drum.userData.body.scale.setScalar(1 + .04 * p.hit);
      if (p.beater && !LIVE.bl) p.beater.rotation.x = -.35 + .62 * p.hit;
    } else if (p.kind === 'cym') {
      p.hit *= Math.exp(-dt * 1.6);
      p.c.rotation.x = .14 * p.hit * Math.sin(p.age * 20);
      p.c.rotation.z = .07 * p.hit * Math.cos(p.age * 15);
    } else if (p.kind === 'bell') {
      p.hit *= Math.exp(-dt * 7);
      p.c.rotation.x = .1 * p.hit * Math.sin(p.age * 38);
    } else if (p.kind === 'hat') {
      p.hit *= Math.exp(-dt * 8);
      if (!LIVE.bl) p.hiG.position.y = p.hy - .012 * Math.min(1, p.hit * 1.6);
      p.c.rotation.x = .05 * p.hit * Math.sin(p.age * 30);
    }
    if (p.hit < .003) {
      p.hit = 0;
      if (p.kind === 'drum') { p.drum.userData.body.scale.setScalar(1); if (p.beater && !LIVE.bl) p.beater.rotation.x = -.35; }
      else if (p.kind === 'cym' || p.kind === 'bell') p.c.rotation.set(0, 0, 0);
      else if (p.kind === 'hat') { if (!LIVE.bl) p.hiG.position.y = p.hy; p.c.rotation.set(0, 0, 0); }
    }
  });
  return on;
}
function applyVis() {
  PARTS.forEach(p => { p.obj.visible = FOCUS_SET ? FOCUS_SET.has(p.key) : true; });
  if (DECOR) DECOR.visible = !FOCUS_SET;
  if (RIG) poseRig(restSt());
  poke();
}

/* ---------- toque nas peças: o som vem dos timbres gravados do app ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function seen(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }
function pick(x, y) {
  if (!kit) return null;
  const b = cv.getBoundingClientRect();
  ndc.set((x - b.left) / b.width * 2 - 1, -(y - b.top) / b.height * 2 + 1);
  ray.setFromCamera(ndc, camera);
  for (const h of ray.intersectObject(kit, true)) {
    if (!seen(h.object)) continue;
    const p = PARTS[h.object.userData.pk];
    if (p && p.snd) return p;
  }
  return null;
}
let toastT = 0;
function toast(t) {
  const el = E('b3Toast');
  el.textContent = t; el.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 900);
}
const SNDI = {bumbo: 'bass', caixa: 'snare', tom1: 'tom1', tom2: 'tom2', surdo1: 'floorTom', surdo2: 'floorTom2', chimbal: 'hiHat', conducao: 'ride',
  ataque1: 'crash', ataque2: 'crash', ataque3: 'crash', splash: 'splash', china: 'china', cowbell: 'cowbell'};
function strike(p) {
  p.hit = 1; p.age = 0;
  if (cfg.preview && SNDI[p.key]) { try { cfg.preview(SNDI[p.key]); } catch (e) {} }
  toast(p.name); poke();
}

/* ---------- câmera: arrastar gira, pinça e roda aproximam ---------- */
const ptr = new Map();
let down = null, pinch = 0, lastTap = 0;
const pdist = () => { const a = [...ptr.values()]; return a.length < 2 ? 0 : Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); };
cv.addEventListener('pointerdown', e => {
  try { cv.setPointerCapture(e.pointerId); } catch (er) {}
  ptr.set(e.pointerId, {x: e.clientX, y: e.clientY});
  tween = null;
  down = ptr.size === 1 ? {id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: false} : null;
  if (ptr.size === 2) pinch = pdist();
});
cv.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (ptr.size === 1) {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) down.moved = true;
    if (!down || down.moved) { const s = getS(); setS(s.r, s.ph - dy * .008, s.th - dx * .008); markView(''); }
  } else if (ptr.size === 2) { const d = pdist(); if (pinch && d) { const s = getS(); setS(s.r * pinch / d, s.ph, s.th); markView(''); } pinch = d; }
});
const release = e => {
  ptr.delete(e.pointerId); pinch = 0;
  if (e.type === 'pointerup' && down && down.id === e.pointerId && !down.moved && performance.now() - down.t < 450) {
    const now = performance.now();
    if (now - lastTap < 320) { lastTap = 0; goView('home'); }
    else { lastTap = now; const p = pick(e.clientX, e.clientY); if (p) strike(p); }
  }
  down = null;
};
cv.addEventListener('pointerup', release);
cv.addEventListener('pointercancel', release);
cv.addEventListener('wheel', e => { e.preventDefault(); tween = null; const s = getS(); setS(s.r * Math.exp(e.deltaY * .0012), s.ph, s.th); markView(''); }, {passive: false});

// [guinada em graus, ângulo polar, distância]
const VIEWS = {home: [-32, 1.2, 4.4], front: [0, 1.42, 4.2], q: [-45, 1.18, 4.2], left: [90, 1.4, 4], right: [-90, 1.4, 4], top: [0, .02, 4.6], rear: [180, 1.02, 3]};
const VIEW_NAMES = [['', 'Câmera livre'], ['home', 'Vista inicial'], ['front', 'De frente'], ['q', 'Perspectiva 3/4'], ['left', 'Lado esquerdo'], ['right', 'Lado direito'], ['top', 'De cima'], ['rear', 'Visão do baterista'], ['hands', 'Perto das mãos']];
let tween = null;
function markView(k) { const s = E('b3View'); if (s.value !== k) s.value = k; }
function flyTo(r, ph, th, tg, d) {
  const s = getS();
  let dth = th - s.th; dth = Math.atan2(Math.sin(dth), Math.cos(dth));
  tween = {t: 0, d: d || .9, a: {r: s.r, ph: s.ph, th: s.th, tg: controls.target.clone()}, b: {r, ph, th: s.th + dth, tg: tg.clone()}};
}
function goView(k) {
  if (k === 'hands') { focusCam(true); markView('hands'); return; }
  const v = VIEWS[k]; if (!v) return;
  setSpin(false);
  flyTo(v[2] * (camera.aspect < .9 ? 1.25 : 1), v[1], rad(v[0] + S.turn), HOME);
  markView(k);
}
function stepTween(dt) {
  if (!tween) return;
  tween.t = Math.min(1, tween.t + dt / tween.d);
  const t = tween.t, e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, A = tween.a, B = tween.b;
  controls.target.lerpVectors(A.tg, B.tg, e);
  setS(A.r + (B.r - A.r) * e, A.ph + (B.ph - A.ph) * e, A.th + (B.th - A.th) * e);
  if (t >= 1) tween = null;
}
function setSpin(on) { S.spin = on; E('b3Spin').setAttribute('aria-pressed', on); poke(); }

/* ---------- foco numa peça: só o baterista e ela, com a câmera nas mãos ---------- */
const FOCUS = [
  {k: 'kit', n: 'Bateria completa'},
  {k: 'caixa', n: 'Só a caixa (mãos)', parts: ['caixa', 'estante-caixa'], cam: [16, .88, .95]},
  {k: 'chimbal', n: 'Só o chimbal (mão e pé)', parts: ['chimbal', 'estante-chimbal'], cam: [40, 1.12, 1.6]},
  {k: 'caixa-chimbal', n: 'Caixa e chimbal', parts: ['caixa', 'estante-caixa', 'chimbal', 'estante-chimbal'], cam: [24, .98, 1.25]},
  {k: 'bumbo', n: 'Só o bumbo (pé)', parts: ['bumbo', 'pedal'], cam: [72, 1.3, 1.75], foot: 1},
  {k: 'pes', n: 'Bumbo e chimbal (pés)', parts: ['bumbo', 'pedal', 'chimbal', 'estante-chimbal'], cam: [50, 1.32, 1.9], foot: 1},
  {k: 'conducao', n: 'Só a condução', parts: ['conducao', 'conducao-estante'], cam: [-28, 1, 1.75]},
  {k: 'tons', n: 'Só os tons', parts: ['tom1', 'tom2', 'suporte', 'bumbo', 'pedal'], cam: [8, 1.02, 1.8]},
  {k: 'surdos', n: 'Só os surdos', parts: ['surdo1', 'surdo2'], cam: [-42, 1, 1.8]}
];
let FOCUS_K = 'kit';
try { const f = localStorage.getItem('bs-b3-foco'); if (FOCUS.some(x => x.k === f)) FOCUS_K = f; } catch (e) {}
function setFocus(k, fly) {
  FOCUS_K = k;
  try { localStorage.setItem('bs-b3-foco', k); } catch (e) {}
  const f = FOCUS.find(x => x.k === k);
  FOCUS_SET = f && f.parts ? new Set([...f.parts, 'banco', 'baterista']) : null;
  if (kit) applyVis();
  LIVE.tl = null;
  if (fly) { if (f && f.cam) focusCam(); else goView('home'); }
}
function focusCam(hands) {
  if (!kit) return;
  const f = FOCUS.find(x => x.k === FOCUS_K) || FOCUS[0], cam = hands || !f.cam ? [18, .9, 1.15] : f.cam;
  const keys = hands || !f.parts ? ['caixa', 'chimbal'] : f.parts.filter(k => CT[k]);
  const P = V(0, 0, 0);
  if (f.foot && !hands) P.copy(PED.k.o).add(V(0, .2, -.06));
  else { keys.forEach(k => P.add(CT[k][0].P).add(CT[k][1].P)); P.multiplyScalar(1 / (keys.length * 2)).add(V(0, .1, -.14)); }
  kit.updateMatrixWorld(true);
  setSpin(false);
  flyTo(cam[2] * (camera.aspect < .9 ? 1.3 : 1), cam[1], rad(cam[0] + S.turn), kit.localToWorld(P), 1.1);
  markView(hands ? 'hands' : '');
}

/* ---------- partitura -> membros: o baterista acompanha o tocador do app ---------- */
const LIVE = {bl: 0, last: null, tl: null, ev: null, lastTau: null, on: null};
const ease = q => q <= 0 ? 0 : q >= 1 ? 1 : q * (2 - q), smooth = q => q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q);
const PIECE = {hiHat: 'chimbal', hiHatOpen: 'chimbal', hiHatHalf: 'chimbal', ride: 'conducao', rideBell: 'cupula', crash: 'ataque1', splash: 'splash', china: 'china',
  cowbell: 'cowbell', agogoHi: 'cowbell', agogoLo: 'cowbell', tom1: 'tom1', tom2: 'tom2', tom3: 'tom2', snare: 'caixa', rimshot: 'caixa', crossStick: 'cross', rhythm: 'caixa',
  floorTom: 'surdo1', floorTom2: 'surdo2'};
const isCym = k => k === 'chimbal' || k === 'conducao' || k === 'cupula' || k === 'ataque1' || k === 'splash' || k === 'china' || k === 'cowbell';
const partOf = key => key === 'cupula' ? 'conducao' : key === 'cross' ? 'caixa' : key;
const shown = key => { const k = partOf(key); return !!(PART[k] && PART[k].obj.visible && CT[key]); };
function compileTl(tl, loops) {
  const groups = new Map(), whole = tl.whole || 2, beat = whole / 4, dm = cfg.dyn || {};
  let dyn = .9;
  for (const it of tl.items) {
    const e = it.e; if (!e) continue;
    if (e.dyn && dm[e.dyn]) dyn = dm[e.dyn];
    if (!e.notes || !e.notes.length) continue;
    const acc = !!e.accent && e.accent !== 'none';
    for (const n of e.notes) {
      if (it.skip && it.skip.includes(n.inst)) continue;
      const key = Math.round(it.t * 1000);
      let g = groups.get(key); if (!g) groups.set(key, g = {t: it.t, h: [], f: []});
      const vel = n.ghost ? .2 : (acc ? 1.12 : .75) * dyn;
      if (n.inst === 'bass' || n.inst === 'hiHatPedal' || n.inst === 'cowbellFoot') g.f.push({inst: n.inst, vel, dyn, acc: acc && !n.ghost, ghost: !!n.ghost});
      else if (PIECE[n.inst]) g.h.push({inst: n.inst, key: PIECE[n.inst], vel, ghost: !!n.ghost, acc, dyn, stk: e.sticking, orn: e.ornament, d: it.d || beat});
    }
  }
  const G = [...groups.values()].sort((a, b) => a.t - b.t);
  // as mãos são escolhidas como no kit inteiro (mesmo com o foco numa peça): a direita no prato, a esquerda na caixa
  const ost = G.filter(g => g.h.some(n => isCym(n.key) && CT[n.key])).length >= Math.max(1, G.length) * .3;
  const hands = [[], []], kick = [], hat = [], fx = [], hatShown = !!(PART['estante-chimbal'] && PART['estante-chimbal'].obj.visible);
  let lastT = -9, lastH = 0;
  G.forEach(g => {
    g.f.forEach(n => {
      if (n.inst === 'bass') { if (shown('bumbo') || (PART.bumbo && PART.bumbo.obj.visible)) { kick.push({t: g.t, v: n.vel, dyn: n.ghost ? .5 : n.dyn, acc: n.acc, ghost: n.ghost}); fx.push({t: g.t, key: 'bumbo', v: n.vel}); } }
      else if (hatShown) { hat.push({t: g.t, lv: 0, p: 1}); fx.push({t: g.t, key: 'chimbal', v: .35}); }
    });
    const hs = g.h.filter(n => CT[n.key]).sort((a, b) => (shown(b.key) ? 1 : 0) - (shown(a.key) ? 1 : 0)).slice(0, 2);
    if (!hs.some(n => shown(n.key))) return;
    let asg;
    if (hs.length === 2) {
      hs.sort((a, b) => (isCym(a.key) ? 0 : 1) - (isCym(b.key) ? 0 : 1) || CT[a.key][1].P.x - CT[b.key][1].P.x);
      asg = [[hs[0], 1], [hs[1], 0]];
    } else {
      const n = hs[0];
      const s = n.stk === 'R' ? 1 : n.stk === 'L' ? 0 : n.key === 'cross' ? 0 : isCym(n.key) ? 1 : ost ? 0 : g.t - lastT <= beat * .6 ? 1 - lastH : 1;
      asg = [[n, s]]; lastT = g.t; lastH = s;
    }
    asg.filter(([n]) => shown(n.key)).forEach(([n, s]) => {
      // alturas do método: acento parte do alto (golpe para baixo), nota normal de altura média,
      // toque (tap) a 5 a 8 cm da pele quando há acentos por perto, fantasma rente à pele; no aro, só o punho
      const k = n.ghost ? 'g' : n.acc ? 'a' : 'n';
      const th = n.key === 'cross' ? (n.acc ? .26 : .2) : k === 'g' ? .17 : k === 'a' ? clamp(.75 + .25 * n.dyn, .8, 1.1) : clamp(.25 + .35 * n.dyn, .3, .7);
      hands[s].push({t: g.t, key: n.key, th, k, dyn: n.dyn});
      fx.push({t: g.t, key: partOf(n.key), v: n.vel});
      if (n.key === 'chimbal') hat.push({t: g.t, lv: n.inst === 'hiHatOpen' ? 1 : n.inst === 'hiHatHalf' ? .45 : 0});
      // flam e drag: notas de enfeite da outra mão, rente à pele, logo antes
      if (n.orn === 'flam') hands[1 - s].push({t: g.t - .032, key: n.key, th: .12});
      if (n.orn === 'drag') { hands[1 - s].push({t: g.t - .075, key: n.key, th: .12}); hands[1 - s].push({t: g.t - .04, key: n.key, th: .1}); }
      // rufo e tremolo: golpes alternados durante a nota
      if (n.orn === 'buzz' || (n.orn || '').startsWith('trem')) {
        const step = n.orn === 'buzz' ? .09 : Math.max(.07, beat / Math.pow(2, +n.orn.slice(4) || 1));
        for (let x = step, k = 1; x < n.d - .02; x += step, k++) hands[k % 2 ? 1 - s : s].push({t: g.t + x, key: n.key, th: n.orn === 'buzz' ? .14 : .3});
      }
    });
  });
  [hands[0], hands[1], kick, hat, fx].forEach(a => a.sort((x, y) => x.t - y.t));
  // golpes do método (Lesson 7): perto de um acento da mesma mão, a nota sem acento vira toque (tap);
  // assim o acento termina baixo (down stroke) e a nota antes dele sobe (up stroke)
  hands.forEach(a => {
    const at = a.filter(n => n.k === 'a').map(n => n.t);
    if (!at.length) return;
    let j = 0;
    a.forEach(n => {
      while (j < at.length && at[j] < n.t - 2 * beat - 1e-6) j++;
      if (n.k === 'n' && n.key !== 'cross' && j < at.length && at[j] <= n.t + 2 * beat + 1e-6) n.th = clamp(.12 + .12 * n.dyn, .18, .28);
    });
  });
  // pé direito: calcanhar apoiado (heel-down) no som baixo (mp ou menos, sem acento), calcanhar levantado (heel-up)
  // no normal e no forte; duas notas rápidas seguidas no bumbo saem de um movimento só da perna, com slide
  kick.forEach((k, i) => {
    let sum = 0, nn = 0;
    for (let j = i; j >= 0 && kick[j].t >= k.t - 2 * beat; j--) { sum += kick[j].dyn || .95; nn++; }
    for (let j = i + 1; j < kick.length && kick[j].t <= k.t + 2 * beat; j++) { sum += kick[j].dyn || .95; nn++; }
    k.hd = !k.acc && (k.ghost || sum / nn <= .8) ? 1 : 0;
  });
  kick.forEach((k, i) => { const nx = kick[i + 1]; if (nx && !k.sl2 && nx.t - k.t < Math.min(.2, beat * .55) && (!k.hd || !nx.hd)) { k.sl = 1; nx.sl2 = 1; k.hd = nx.hd = 0; } });
  // em repetição, as primeiras notas do próximo giro (e as últimas do anterior) deixam a volta contínua
  if (loops) {
    const st = tl.start || 0, per = tl.total - st;
    if (per > .2) [hands[0], hands[1], kick, hat].forEach(a => {
      const nx = a.filter(n => n.t >= st - 1e-6).slice(0, 4).map(n => Object.assign({}, n, {t: n.t + per}));
      const pv = st < 1e-6 ? a.slice(-4).map(n => Object.assign({}, n, {t: n.t - per})) : [];
      a.unshift(...pv); a.push(...nx);
    });
  }
  return {hands, kick, hat, fx, beat};
}
// nota anterior e próxima; antes da primeira e depois da última, uma nota imaginária afastada (mão em repouso)
function around(ev, tau) {
  const n = ev.length;
  let i = -1;
  for (let k = 0; k < n; k++) { if (ev[k].t <= tau + 1e-7) i = k; else break; }
  const pr = i < 0 ? Object.assign({}, ev[0], {t: ev[0].t - 2, virt: 1}) : ev[i];
  const nx = i + 1 < n ? ev[i + 1] : Object.assign({}, ev[n - 1], {t: ev[n - 1].t + 2, virt: 1});
  return {pr, nx, gap: nx.t - pr.t, x: tau - pr.t};
}
// abertura do chimbal (0 fechado, 1 aberto): o pé abre antes da nota aberta e fecha na fechada seguinte; o pé do chimbal levanta e bate
function hatOpen(ev, tau) {
  if (!ev.length) return 0;
  const {pr, nx, gap, x} = around(ev, tau), pl = pr.virt ? 0 : pr.lv || 0, nl = nx.virt ? 0 : nx.lv || 0;
  if (pl > 0) {
    if (nl > 0) return pl + (nl - pl) * smooth((x - (gap - .08)) / .07);
    const dc = Math.min(.06, gap * .4);
    return x < gap - dc ? pl : pl * clamp((gap - x) / dc, 0, 1);
  }
  if (nl > 0) { const d = Math.min(.09, gap * .45); return nl * clamp((x - (gap - d)) / (d * .7), 0, 1); }
  if (nx.p && !nx.virt) { const d = Math.min(.2, gap * .7), y = x - (gap - d); if (y < 0) return 0; const q = y / d; return .62 * (q < .55 ? Math.sin(q / .55 * Math.PI / 2) : Math.max(0, (1 - q) / .45)); }
  return 0;
}
// pé direito: a perna sobe (calcanhar no ar) e desce na nota; a plataforma afunda e o batedor vai à pele
function kickState(ev, tau) {
  if (!ev.length) return {pf: 0, lift: 0, hd: 0, bo: 0};
  const {pr, nx, gap, x} = around(ev, tau), dd = Math.min(.085, gap * .45), du = Math.min(.13, gap * .45);
  let pf = x < du && !pr.virt ? 1 - ease(x / du) : 0;
  if (x > gap - dd && !nx.virt) pf = Math.max(pf, ((x - (gap - dd)) / dd) ** 2);
  const pk = nx.virt ? 0 : nx.v >= 1 ? 1 : .7;
  const lift = pk * Math.min(ease((x - du * .6) / Math.max(.05, Math.min(gap * .3, .25))), ease((gap - x) / dd));
  // calcanhar apoiado ou levantado: muda devagar entre as notas
  const ph = pr.virt ? nx.hd || 0 : pr.hd || 0, nh = nx.virt ? ph : nx.hd || 0, hd = ph + (nh - ph) * smooth((x - gap * .2) / (gap * .6));
  // slide: a bola do pé sai do meio da plataforma na 1ª nota e escorrega uns 4 cm para a frente até a 2ª; depois volta
  const bo = pr.sl && !pr.virt ? -.02 + .045 * smooth(x / Math.max(.02, gap * .9)) : pr.sl2 && !pr.virt ? .025 - .025 * smooth(x / Math.min(gap, .3)) : nx.sl && !nx.virt ? -.02 * smooth((x - (gap - Math.min(gap, .3))) / Math.min(gap, .3)) : 0;
  return {pf, lift: Math.max(0, lift), hd, bo};
}
// menor distância entre dois segmentos (baquetas)
function segDist(p1, q1, p2, q2) {
  const d1 = q1.clone().sub(p1), d2 = q2.clone().sub(p2), r = p1.clone().sub(p2), a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(r), c = d1.dot(r), b = d1.dot(d2), den = a * e - b * b;
  let s = den > 1e-9 ? clamp((b * f - c * e) / den, 0, 1) : 0, t = (b * s + f) / e;
  if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); }
  return p1.clone().addScaledVector(d1, s).distanceTo(p2.clone().addScaledVector(d2, t));
}
const lerpC = (a, b, t) => t <= 0 ? a : t >= 1 ? b : {P: a.P.clone().lerp(b.P, t), d0: a.d0.clone().lerp(b.d0, t).normalize(), h0: a.h0.clone().lerp(b.h0, t).normalize(), roll: a.roll + (b.roll - a.roll) * t};
// mão: a altura da baqueta antes de cada nota prepara a próxima (acento alto, toque baixo, fantasma rente à pele).
// O antebraço sobe e desce antes do punho (chicote); entre peças a mão viaja com a baqueta no alto
function armState(list, s, tau, home, gapHat) {
  const cfgC = nt => { const c = (CT[nt.key] || CT.caixa)[s]; return nt.key === 'chimbal' && gapHat ? {P: c.P.clone().add(V(0, gapHat, 0)), d0: c.d0, h0: c.h0, roll: c.roll} : c; };
  if (!list.length) return {c: home, lf: .03, lw: .28, w: 0};
  const {pr, nx, gap, x} = around(list, tau), cP = cfgC(pr), cN = cfgC(nx);
  // o antebraço acompanha a baqueta em todo golpe (um pouco no toque, bastante no acento: Moeller, o cotovelo puxa o chicote)
  const Th = Math.min(nx.th, .12 + 4.2 * gap), lfP = Math.max(0, Th - .4) * .65 + .1 * Th, lwP = Th - lfP;
  const lag = Math.min(.05, gap * .12), r = Math.min(gap * .42, .2 + .1 * Th), fd = Math.min(gap * .45, .11 + .06 * Th);
  const lf = lfP * Math.min(ease(x / r), ease((gap - lag - x) / fd));
  // up stroke do Moeller: o antebraço sobe primeiro e a ponta da baqueta fica para trás, depois estala para cima
  const wh = Th > .6 && !nx.virt ? .22 * (Th - .5) * Math.sin(Math.PI * clamp((x - r * .15) / (r * 1.2), 0, 1)) : 0;
  const lw = lwP * Math.min(ease((x - lag) / r), ease((gap - x) / fd)) - wh;
  const mv = smooth((x - gap * .12) / (gap * .55)), dist = cP.P.distanceTo(cN.P), ex = dist > .04 ? Math.min(.45, dist * 1.3) * Math.sin(Math.PI * mv) : 0;
  const dP = pr.virt ? 9 : x, dN = nx.virt ? 9 : gap - x;
  const w = Math.max(1 - smooth((dP - .35) / .5), 1 - smooth((dN - .5) / .6));
  return {c: lerpC(cP, cN, mv), lf: lf + ex * .35, lw: lw + ex * .65, w};
}
function playState(tau, ev) {
  const oa = hatOpen(ev.hat, tau), k = kickState(ev.kick, tau), h = homes(), st = restSt(h);
  st.arm = [0, 1].map(s => {
    const a = armState(ev.hands[s], s, tau, h[s], .021 * oa), r = st.arm[s], w = smooth(a.w);
    return w >= 1 ? a : {c: lerpC(r.c, a.c, w), lf: r.lf + (a.lf - r.lf) * w, lw: r.lw + (a.lw - r.lw) * w};
  });
  st.ak = -.16 + .13 * k.pf; st.gr = (1 - k.hd) * (.42 + .2 * k.lift); st.kup = (1 - k.hd) * .022 * k.lift; st.khd = k.hd; st.kbo = k.bo;
  st.ah = -.05 - .14 * oa;
  st.yaw = yawOf(st);
  // com a direita cruzada no chimbal, a baqueta esquerda sobe por baixo dela: baixa a esquerda se as duas se encostarem
  {
    const P = solvePose(st), L = P.arms[0], R = P.arms[1];
    const d = segDist(L.H.clone().addScaledVector(L.f, -BD.Lb), L.tip, R.H.clone().addScaledVector(R.f, -BD.Lb), R.tip);
    if (d < .12) { const kk = clamp(.35 + .65 * d / .12, .35, 1); st.arm[0].lw *= kk; st.arm[0].lf *= kk; }
  }
  const beat = ev.beat || .5, ph = ((tau % beat) + beat) % beat / beat, nod = (1 - Math.cos(2 * Math.PI * ph)) / 2;
  st.hy = .35 * st.yaw; st.hp = .03 * nod; st.pitch = .012 * nod;
  return st;
}
function mixSt(a, b, t) {
  if (t >= 1) return b;
  const o = Object.assign({}, b), l = (p, q) => p + (q - p) * t;
  ['yaw', 'pitch', 'hy', 'hp', 'ak', 'gr', 'kup', 'khd', 'kbo', 'ah', 'gl'].forEach(k => { o[k] = l(a[k] || 0, b[k] || 0); });
  o.arm = [0, 1].map(s => ({c: lerpC(a.arm[s].c, b.arm[s].c, t), lf: l(a.arm[s].lf, b.arm[s].lf), lw: l(a.arm[s].lw, b.arm[s].lw)}));
  return o;
}
// batidas que a pose acabou de passar: tambor vibra, prato balança (o som é o do app)
function flashHits(a, b, ev) {
  for (const n of ev.fx) {
    if (n.t <= a) continue;
    if (n.t > b) break;
    const p = PART[n.key]; if (!p) continue;
    p.hit = Math.max(p.hit, clamp(n.v, .2, 1.2)); p.age = 0;
  }
}
function syncPlay(on) {
  if (LIVE.on === on) return;
  LIVE.on = on;
  const b = E('b3Play'); b.setAttribute('aria-pressed', on); b.textContent = on ? '■ Parar' : '▶ Tocar';
}
function animate(dt) {
  const P = cfg.player, on = !!(P && P.playing && P.bus && P.tl && P.ctx);
  syncPlay(!!(P && P.playing));
  if (on && P.tl !== LIVE.tl) { LIVE.tl = P.tl; LIVE.ev = compileTl(P.tl, !!(cfg.loops && cfg.loops())); LIVE.lastTau = null; }
  if (!on && LIVE.bl === 0) return false;
  LIVE.bl = clamp(LIVE.bl + (on ? dt / .25 : -dt / .35), 0, 1);
  const rest = restSt();
  if (on && LIVE.ev) {
    const ac = P.ctx, tau = ac.currentTime - P.t0 - (ac.outputLatency || ac.baseLatency || 0);
    if (LIVE.lastTau != null && tau > LIVE.lastTau) flashHits(LIVE.lastTau, tau, LIVE.ev);
    LIVE.lastTau = tau;
    LIVE.last = playState(tau, LIVE.ev);
  }
  if (RIG) poseRig(mixSt(rest, LIVE.last || rest, smooth(LIVE.bl)));
  return true;
}

/* ---------- controles do painel ---------- */
{
  const fs = E('b3Focus');
  FOCUS.forEach(f => { const o = document.createElement('option'); o.value = f.k; o.textContent = f.n; fs.appendChild(o); });
  fs.value = FOCUS_K;
  fs.onchange = () => setFocus(fs.value, true);
  const vs = E('b3View');
  VIEW_NAMES.forEach(([k, n]) => { const o = document.createElement('option'); o.value = k; o.textContent = n; if (!k) o.hidden = true; vs.appendChild(o); });
  vs.value = 'home';
  vs.onchange = () => { if (vs.value) goView(vs.value); };
  E('b3Play').onclick = () => { if (cfg.player.playing) cfg.stop(); else cfg.play(); };
  E('b3Spin').onclick = () => setSpin(!S.spin);
  E('b3Full').onclick = () => { const on = panel.classList.toggle('full'); E('b3Full').setAttribute('aria-pressed', on); size(); };
  E('b3Close').onclick = () => hide();
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && panel.classList.contains('full')) { panel.classList.remove('full'); E('b3Full').setAttribute('aria-pressed', 'false'); size(); } });
}

/* ---------- tamanho e laço (só redesenha quando algo muda ou toca) ---------- */
function size() {
  if (FILM) return;
  const w = vp.clientWidth, h = vp.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  poke();
}
new ResizeObserver(size).observe(vp);
const clock = new THREE.Clock();
let raf = 0, lastTurn = -1, built = false, camReady = false;
function frame() {
  raf = 0;
  if (panel.hidden) return;
  raf = requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), .05);
  if (FILM) return;   // o vídeo MP4 está usando o renderizador
  if (S.spin) S.turn = (S.turn + dt * 30) % 360;
  if (S.turn !== lastTurn) { lastTurn = S.turn; turn.rotation.y = rad(S.turn); dirty = 2; }
  if (hits(dt)) dirty = 2;
  if (animate(dt)) dirty = 2;
  stepTween(dt);
  if (!dirty) return;
  dirty--;
  renderer.render(scene, camera);
}
function show() {
  panel.hidden = false;
  if (cfg.btn) { cfg.btn.classList.add('on'); cfg.btn.setAttribute('aria-pressed', 'true'); }
  size();
  if (!built) {
    built = true;
    E('b3Load').hidden = false;
    // monta depois de a mensagem aparecer: o corpo do baterista leva um instante para ser esculpido
    setTimeout(() => {
      try {
        if (!kit) build();
        camReady = true;
        setFocus(FOCUS_K, false);
        setS(camera.aspect < .9 ? 5.5 : 4.4, VIEWS.home[1], rad(VIEWS.home[0]));
        if (FOCUS_K !== 'kit') focusCam();
        E('b3Load').hidden = true;
      } catch (err) { E('b3Load').textContent = 'Não foi possível montar a bateria 3D neste aparelho.'; }
      poke();
    }, 60);
  } else if (!camReady && kit) {
    camReady = true;
    setFocus(FOCUS_K, false);
    setS(camera.aspect < .9 ? 5.5 : 4.4, VIEWS.home[1], rad(VIEWS.home[0]));
    if (FOCUS_K !== 'kit') focusCam();
  }
  clock.getDelta();
  if (!raf) raf = requestAnimationFrame(frame);
  poke();
}
function hide() {
  panel.hidden = true;
  panel.classList.remove('full'); E('b3Full').setAttribute('aria-pressed', 'false');
  if (cfg.btn) { cfg.btn.classList.remove('on'); cfg.btn.setAttribute('aria-pressed', 'false'); cfg.btn.focus && cfg.btn.focus(); }
  if (raf) { cancelAnimationFrame(raf); raf = 0; }
}

/* ---------- filmagem: quadros do baterista 3D para o vídeo MP4 do app ----------
   Usa o mesmo renderizador (o painel fica parado enquanto filma). Num quadro de (w + tw) x h:
   à esquerda a câmera que troca no tempo, à direita a vista de cima (faixa ty..ty+th), com o contorno
   de cada peça visto de cima para o vídeo acender as notas com a cor da mão. */
let FILM = null;
// [ângulo em graus (0 = de frente), inclinação, distância, alvo, deriva lenta em graus]
const SHOT = {
  frente: [0, 1.32, 3.7, 'home', 7], direita: [-38, 1.2, 3.5, 'home', 9], esquerda: [44, 1.22, 3.3, 'home', -9],
  alto: [4, .72, 3.8, 'home', 5], costas: [180, 1.04, 2.8, 'home', 8], costasD: [-150, .9, 2.2, 'home', -6], tres4: [-32, 1.2, 4, 'home', 0],
  maos: [150, .62, 1.35, 'hands', 8], maosE: [100, .8, 1.5, 'hands', -6], maosD: [-80, .8, 1.5, 'hands', 6], maosF: [20, .42, 1.75, 'hands', -6],
  pes: [50, 1.32, 1.9, 'feet', 6]
};
const WH3 = Object.assign({}, PIECE, {crossStick: 'caixa', bass: 'bumbo', hiHatPedal: 'pedal-chimbal'});
function shotList(mode, f, feet) {
  if (f.parts) {
    const c = f.cam, T = f.foot ? 'feet' : 'focus';
    if (mode === 'fixed') return [[c[0], c[1], c[2], T, 4]];
    if (f.foot) return [[c[0], c[1], c[2], T, 6], [95, 1.38, 1.7, T, 6], [-95, 1.38, 1.7, T, -6], [150, 1.0, 1.6, T, 5]];
    return [[c[0], c[1], c[2], T, 6], [c[0] - 34, c[1] + .05, c[2] * 1.1, T, -6], [c[0] + 28, c[1] - .1, c[2] * 1.05, T, 6], [c[0] + 4, c[1] - .3, c[2] * 1.25, T, 4]];
  }
  if (mode === 'fixed') return [SHOT.tres4];
  if (mode === 'front') return [SHOT.frente, SHOT.direita, SHOT.esquerda, SHOT.alto];
  if (mode === 'hands') return [SHOT.maos, SHOT.maosF, SHOT.maosE, SHOT.maosD];
  return [SHOT.frente, SHOT.maos, SHOT.direita, SHOT.esquerda, SHOT.maosF, SHOT.alto, SHOT.costasD, SHOT.maosD, SHOT.costas].concat(feet ? [SHOT.pes] : []);
}
function shotTarget(kind, f) {
  if (kind === 'home') return HOME.clone();
  const P = V(0, 0, 0);
  if (kind === 'feet') P.copy(PED.k.o).add(V(.12, .2, -.06));
  else {
    const keys = kind === 'focus' && f.parts ? f.parts.filter(k => CT[k]) : ['caixa', 'chimbal'];
    keys.forEach(k => P.add(CT[k][0].P).add(CT[k][1].P));
    P.multiplyScalar(1 / Math.max(1, keys.length * 2)).add(V(0, .1, -.14));
  }
  return kit.localToWorld(P);
}
function hull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
function topCam(A) {
  const box = new THREE.Box3(), b = new THREE.Box3();
  PARTS.forEach(p => { if (p.obj.visible && p.key !== 'baterista' && p.key !== 'banco') { b.setFromObject(p.obj); if (!b.isEmpty()) box.union(b); } });
  if (box.isEmpty()) box.setFromObject(kit);
  const c = box.getCenter(V(0, 0, 0)), ex = (box.max.x - box.min.x) / 2 * 1.06 + .03, ez = (box.max.z - box.min.z) / 2 * 1.06 + .03;
  const hw = Math.max(ex, ez * A), hh = hw / A;
  const cam = new THREE.OrthographicCamera(-hw, hw, hh, -hh, .1, 20);
  cam.up.set(0, 0, 1); cam.position.set(c.x, box.max.y + 2.5, c.z); cam.lookAt(c.x, 0, c.z);
  cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  return cam;
}
// contorno das peças na vista de cima, em pixels da faixa de cima
function topShapes(cam, W, H) {
  const out = {}, prj = v => { const q = v.clone().project(cam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
  const ring = (o, r, n) => { const pts = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; pts.push(prj(V(Math.cos(a) * r, 0, Math.sin(a) * r).applyMatrix4(o.matrixWorld))); } return pts; };
  const boxPts = o => { const b = new THREE.Box3().setFromObject(o), pts = []; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) pts.push(prj(V(x, y, z))); return pts; };
  const put = (key, kind, pts) => {
    const h = hull(pts); if (h.length < 3) return;
    let A = 0, cx = 0, cy = 0;
    for (let i = 0; i < h.length; i++) { const [x0, y0] = h[i], [x1, y1] = h[(i + 1) % h.length], c = x0 * y1 - x1 * y0; A += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c; }
    A /= 2; if (Math.abs(A) < 1) return;
    out[key] = {pts: h, x: cx / (6 * A), y: cy / (6 * A), r: Math.sqrt(Math.abs(A) / Math.PI), kind};
  };
  PARTS.forEach(p => {
    if (!p.obj.visible) return;
    if (p.key === 'bumbo') put('bumbo', 'shell', boxPts(p.drum));
    else if (p.kind === 'drum') put(p.key, 'drum', ring(p.drum.userData.top, p.drum.userData.r, 36));
    else if (p.kind === 'cym' || p.kind === 'hat') { put(p.key, 'cym', ring(p.c, p.R, 40)); if (p.key === 'conducao') put('cupula', 'bell', ring(p.c, .062, 20)); }
    else if (p.kind === 'bell') put(p.key, 'bell', boxPts(p.c));
  });
  if (RIG && RIG.kb && PART.pedal && PART.pedal.obj.visible) put('pedal', 'pedal', boxPts(RIG.kb));
  if (RIG && RIG.hb && PART['estante-chimbal'] && PART['estante-chimbal'].obj.visible) put('pedal-chimbal', 'pedal', boxPts(RIG.hb));
  return out;
}
function quiet() { PARTS.forEach(p => { if (p.hit) p.hit = .001; }); hits(0); }
function film(o) {
  if (FILM) FILM.dispose();
  if (!kit) { built = true; build(); E('b3Load').hidden = true; }
  const f = FOCUS.find(x => x.k === o.focus) || FOCUS.find(x => x.k === FOCUS_K) || FOCUS[0];
  const W1 = o.w || 800, H1 = o.h || 450, W2 = o.tw || 480, H2 = o.th || 300, TY = o.ty || 40;
  FILM = {};
  FOCUS_SET = f.parts ? new Set([...f.parts, 'banco', 'baterista']) : null;
  PARTS.forEach(p => { p.obj.visible = FOCUS_SET ? FOCUS_SET.has(p.key) : true; });
  if (DECOR) DECOR.visible = !FOCUS_SET;
  turn.rotation.y = 0;
  PM.top.map = stageTex();
  quiet();
  if (RIG) poseRig(restSt());
  scene.updateMatrixWorld(true);
  renderer.setPixelRatio(1);
  renderer.setSize(W1 + W2, H1, false);
  const camM = new THREE.PerspectiveCamera(30, W1 / H1, .05, 60), camT = topCam(W2 / H2);
  const ev = compileTl(o.tl, false), shapes = topShapes(camT, W2, H2);
  const shots = o.specs || shotList(o.cut, f, ev.kick.length > 0 || ev.hat.some(h => h.p)), tgts = {};
  let last = null;
  const F = FILM = {
    canvas: renderer.domElement, shapes, shots: shots.length, focus: f.k, focusName: f.n,
    where(inst) { const k = WH3[inst]; return k && shapes[k] ? k : null; },
    frame(tau, k, u) {
      if (FILM !== F) return null;
      if (last == null || tau < last - 1e-6 || tau - last > .5) quiet();
      else if (tau > last) { flashHits(last, tau, ev); hits(Math.min(.1, tau - last)); }
      last = tau;
      poseRig(playState(tau, ev));
      const sp = shots[((k || 0) % shots.length + shots.length) % shots.length], T = tgts[sp[3]] || (tgts[sp[3]] = shotTarget(sp[3], f));
      const q = clamp(u || 0, 0, 1), th = rad(sp[0] + sp[4] * (q - .5)), r = sp[2] * (1.03 - .06 * q), ph = sp[1];
      camM.position.set(T.x + r * Math.sin(ph) * Math.sin(th), T.y + r * Math.cos(ph), T.z + r * Math.sin(ph) * Math.cos(th));
      camM.lookAt(T);
      renderer.setScissorTest(true);
      renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
      renderer.setViewport(0, 0, W1, H1); renderer.setScissor(0, 0, W1, H1); renderer.render(scene, camM);
      const dv = DECOR && DECOR.visible; if (DECOR) DECOR.visible = false;   // na vista de cima os microfones tapariam as peças
      renderer.setViewport(W1, H1 - TY - H2, W2, H2); renderer.setScissor(W1, H1 - TY - H2, W2, H2); renderer.render(scene, camT);
      if (DECOR) DECOR.visible = dv;
      return renderer.domElement;
    },
    dispose() {
      if (FILM !== F) return;
      FILM = null;
      renderer.setScissorTest(false); renderer.shadowMap.autoUpdate = true;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      turn.rotation.y = rad(S.turn); lastTurn = -1;
      PM.top.map = platT;
      quiet();
      setFocus(FOCUS_K, false);
      LIVE.last = null; LIVE.lastTau = null;
      size(); poke();
    }
  };
  return F;
}
return {show, hide, film, focusList: () => FOCUS.map(f => ({k: f.k, n: f.n})), focusKey: () => FOCUS_K, isOpen: () => !panel.hidden, _t: {get CT() { return CT; }, get RIG() { return RIG; }, get LIVE() { return LIVE; }, solvePose, playState, restSt, setS, goView, focusCam, setFocus, compileTl, PART, camera, controls, poke}};
}
})();
