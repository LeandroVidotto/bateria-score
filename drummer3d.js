/* Bateria nova do visualizador "Bateria 3D", montada para o Baterista 3D do Bateria Score.
   - Kit com medidas reais: bumbo 22", tons 10" e 12" em suporte duplo, caixa 14" com esteira, surdos 14" e 16" lado a lado,
     chimbal 14", ataques 16", 17" e 18", condução 20", splash 10", china 18" e cowbell preso no aro do bumbo.
     Aros die cast cromados nos tons e surdos, peles porosas brancas, casco tobacco sunburst, pratos martelados,
     estantes girafa com travas e borboletas.
   - Baterista em uma malha só (tronco, braços, palmas e pernas) com esqueleto, rosto esculpido e cabelo cacheado.
   - Estúdio escuro com base giratória graduada e tapete.
   Coordenadas do app: baterista sentado em (0, 0.32) olhando para -Z, direita = +X, chão em y = 0.
   API: KitNovo.studio(scene, renderer), .buildKit(scene), .buildDrummer(scene), .pose(B, o), .quality(alta) */
(function () {
  'use strict';
  let THREE, M = null, Q, UP, V, V2, C;
  const S = { hi: true };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rad = d => d * Math.PI / 180;
  function init() {
    THREE = window.THREE;
    UP = new THREE.Vector3(0, 1, 0);
    V = (x, y, z) => new THREE.Vector3(x, y, z);
    V2 = (x, y) => new THREE.Vector2(x, y);
    C = h => new THREE.Color(h).convertSRGBToLinear();
    Q = S.hi ? { r: 56, l: 72, t: 64, s: 10 } : { r: 16, l: 20, t: 18, s: 5 };
  }

  /* ---------- texturas ---------- */
  function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
  function tex(c) { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }
  function woodTex() {
    const W = 1024, H = 512, [c, g] = cnv(W, H), [b, h] = cnv(W, H);
    const gr = g.createLinearGradient(0, 0, 0, H);
    [[0, '#070606'], [.15, '#24140b'], [.35, '#8f582c'], [.5, '#be8148'], [.65, '#8f582c'], [.85, '#24140b'], [1, '#070606']].forEach(q => gr.addColorStop(q[0], q[1]));
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    h.fillStyle = '#808080'; h.fillRect(0, 0, W, H);
    for (let i = 0; i < 420; i++) {   // veio discreto sob o verniz
      const y = Math.random() * H, dark = i % 2 === 0, a = .06 + Math.random() * .1, f = (1 + (Math.random() * 5 | 0)) * Math.PI * 2 / W, amp = 1 + Math.random() * 4, ph = Math.random() * 6;
      g.strokeStyle = dark ? `rgba(18,9,4,${a})` : `rgba(235,182,122,${a * .8})`;
      h.strokeStyle = dark ? 'rgba(100,100,100,.35)' : 'rgba(156,156,156,.35)';
      g.lineWidth = h.lineWidth = .6 + Math.random() * 2;
      g.beginPath(); h.beginPath();
      for (let x = 0; x <= W; x += 16) { const yy = y + Math.sin(x * f + ph) * amp; g.lineTo(x, yy); h.lineTo(x, yy); }
      g.stroke(); h.stroke();
    }
    const map = tex(c), bump = new THREE.CanvasTexture(b);
    map.wrapS = bump.wrapS = THREE.RepeatWrapping;
    return { map, bump };
  }
  function headTex(kind) {
    const W = 512, m = W / 2, [c, g] = cnv(W, W);
    if (kind === 'front') {
      g.fillStyle = '#090a0d'; g.fillRect(0, 0, W, W);
      const sh = g.createRadialGradient(m - 90, m - 110, 10, m, m, m); sh.addColorStop(0, 'rgba(255,255,255,.07)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = sh; g.fillRect(0, 0, W, W);
      g.strokeStyle = '#232832'; g.lineWidth = 6; g.beginPath(); g.arc(m, m, m * .92, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(m + 120, m + 118, 64, 0, Math.PI * 2); g.fillStyle = '#020203'; g.fill();
      return tex(c);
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
      g.fillStyle = `rgb(${Math.min(255, 220 * k * bell) | 0},${Math.min(255, 166 * k * bell) | 0},${Math.min(255, 84 * k) | 0})`;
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
    return { map, bump };
  }
  function rugTex() {
    const W = 1024, [c, g] = cnv(W, W);
    g.fillStyle = '#15181e'; g.fillRect(0, 0, W, W);
    g.fillStyle = 'rgba(255,255,255,.035)';
    for (let y = 0; y < W; y += 4) for (let x = (y / 4 % 2) * 2; x < W; x += 4) g.fillRect(x, y, 2, 2);
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .12})`; g.fillRect(Math.random() * W, Math.random() * W, 3, 3); }
    g.strokeStyle = '#2b323e'; g.lineWidth = 18; g.strokeRect(18, 18, W - 36, W - 36);
    g.setLineDash([10, 8]); g.strokeStyle = 'rgba(160,170,185,.35)'; g.lineWidth = 2; g.strokeRect(36, 36, W - 72, W - 72);
    return tex(c);
  }
  function platTex() {
    const W = 1024, m = W / 2, [c, g] = cnv(W, W);
    const gr = g.createRadialGradient(m, m, 40, m, m, m);
    gr.addColorStop(0, '#2d343d'); gr.addColorStop(.85, '#20262d'); gr.addColorStop(1, '#171b20');
    g.fillStyle = gr; g.fillRect(0, 0, W, W);
    g.strokeStyle = 'rgba(205,214,225,.38)'; g.lineWidth = 3;
    [.93, .965].forEach(f => { g.beginPath(); g.arc(m, m, m * f, 0, Math.PI * 2); g.stroke(); });
    g.strokeStyle = 'rgba(205,214,225,.45)';
    for (let a = 0; a < 360; a += 5) {
      const r1 = m * .93, r2 = m * (a % 45 === 0 ? .885 : a % 15 === 0 ? .905 : .917), s = Math.sin(rad(a)), co = Math.cos(rad(a));
      g.lineWidth = a % 45 === 0 ? 3 : 1.5;
      g.beginPath(); g.moveTo(m + s * r1, m + co * r1); g.lineTo(m + s * r2, m + co * r2); g.stroke();
    }
    g.font = '700 38px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    [0, 90, 180, 270].forEach(a => {
      const r = m * .82;
      g.fillStyle = 'rgba(228,234,241,.85)'; g.fillText(a + '°', m + Math.sin(rad(a)) * r, m + Math.cos(rad(a)) * r);
      const a0 = rad(a + 13), a1 = rad(a + 77);
      g.strokeStyle = 'rgba(228,234,241,.4)'; g.lineWidth = 4;
      g.beginPath(); g.arc(m, m, r, Math.PI / 2 - a1, Math.PI / 2 - a0); g.stroke();
      const px = m + Math.sin(a1) * r, py = m + Math.cos(a1) * r, tx = Math.cos(a1), ty = -Math.sin(a1), nx = Math.sin(a1), ny = Math.cos(a1);
      g.fillStyle = 'rgba(228,234,241,.6)';
      g.beginPath(); g.moveTo(px + tx * 18, py + ty * 18); g.lineTo(px - tx * 6 + nx * 12, py - ty * 6 + ny * 12); g.lineTo(px - tx * 6 - nx * 12, py - ty * 6 - ny * 12); g.closePath(); g.fill();
    });
    return tex(c);
  }
  function blobTex() {
    const [c, g] = cnv(256, 256), gr = g.createRadialGradient(128, 128, 4, 128, 128, 128);
    gr.addColorStop(0, 'rgba(0,0,0,.62)'); gr.addColorStop(.55, 'rgba(0,0,0,.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }

  /* ---------- materiais ---------- */
  function materials() {
    const WOOD = woodTex(), CYM = cymMaps();
    return {
      wood: new THREE.MeshPhysicalMaterial({ map: WOOD.map, bumpMap: WOOD.bump, bumpScale: .0015, roughness: .18, metalness: .08, clearcoat: .85, clearcoatRoughness: .12 }),
      woodHoop: new THREE.MeshPhysicalMaterial({ map: WOOD.map, bumpMap: WOOD.bump, bumpScale: .0015, roughness: .18, metalness: .08, clearcoat: .85, clearcoatRoughness: .12, side: THREE.DoubleSide }),
      inner: new THREE.MeshStandardMaterial({ color: C(0xc29b72), roughness: .85, side: THREE.BackSide }),
      chrome: new THREE.MeshStandardMaterial({ color: C(0xe2e6eb), metalness: 1, roughness: .14 }),
      hoop: new THREE.MeshStandardMaterial({ color: C(0xf1f4f8), metalness: 1, roughness: .08, side: THREE.DoubleSide }),
      dark: new THREE.MeshStandardMaterial({ color: C(0x2a2e34), metalness: .75, roughness: .35 }),
      plastic: new THREE.MeshStandardMaterial({ color: C(0x15171a), metalness: .1, roughness: .5 }),
      head: new THREE.MeshStandardMaterial({ map: headTex('top'), roughness: .68, metalness: .04 }),
      reso: new THREE.MeshStandardMaterial({ map: headTex('reso'), roughness: .7, metalness: .04 }),
      front: new THREE.MeshStandardMaterial({ map: headTex('front'), roughness: .22, metalness: .14 }),
      snareBot: new THREE.MeshStandardMaterial({ map: headTex('bot'), roughness: .45, metalness: .35 }),
      bronze: new THREE.MeshStandardMaterial({ map: CYM.map, bumpMap: CYM.bump, bumpScale: .003, metalness: .9, roughness: .27, side: THREE.DoubleSide }),
      rubber: new THREE.MeshStandardMaterial({ color: C(0x101113), roughness: .9 }),
      cowbell: new THREE.MeshStandardMaterial({ color: C(0x1b1c1f), metalness: .6, roughness: .38, side: THREE.DoubleSide }),
      badge: new THREE.MeshPhysicalMaterial({ color: C(0x1d2430), metalness: .5, roughness: .3, clearcoat: 1 }),
      felt: new THREE.MeshStandardMaterial({ color: C(0x1c1c1e), roughness: 1 }),
      beater: new THREE.MeshStandardMaterial({ color: C(0xe9e6df), roughness: .9 }),
      seat: new THREE.MeshPhysicalMaterial({ color: C(0x131417), roughness: .48, clearcoat: .3, side: THREE.DoubleSide }),
      shirt: new THREE.MeshStandardMaterial({ color: C(0x17181c), roughness: .9, side: THREE.DoubleSide }),
      jeans: new THREE.MeshStandardMaterial({ color: C(0x1d2433), roughness: .86 }),
      skin: new THREE.MeshStandardMaterial({ color: C(0xd6a07f), roughness: .52, side: THREE.DoubleSide }),
      skinD: new THREE.MeshStandardMaterial({ color: C(0xb47b5f), roughness: .6 }),
      eyeW: new THREE.MeshStandardMaterial({ color: C(0xf1ede6), roughness: .15 }),
      iris: new THREE.MeshStandardMaterial({ color: C(0x3b2618), roughness: .2 }),
      pupil: new THREE.MeshStandardMaterial({ color: C(0x0a0706), roughness: .1 }),
      hair: new THREE.MeshStandardMaterial({ color: C(0x2b1f17), roughness: .9, side: THREE.DoubleSide }),
      hairV: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 }),
      face: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 }),
      nostril: new THREE.MeshStandardMaterial({ color: C(0x3a2018), roughness: .8 })
    };
  }

  /* ---------- estúdio: reflexos de painéis, luzes, chão, base giratória e tapete ---------- */
  function studio(scene, r) {
    init();
    r.toneMappingExposure = 1.16;
    scene.background = C(0x0b0e13);
    scene.fog = new THREE.FogExp2(C(0x0b0e13), .045);
    {
      const pm = new THREE.PMREMGenerator(r), es = new THREE.Scene(), pg = new THREE.PlaneGeometry(7, 7);
      es.background = new THREE.Color(0x0e1218);
      [[0xfff8eb, 0, 8, 0], [0xffd59e, -8, 3.5, -5], [0x8cc8ff, 8, 3.5, -3], [0xfef08a, 0, 4.5, 8]].forEach(([col, x, y, z]) => {
        const m = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }));
        m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m);
      });
      scene.environment = pm.fromScene(es, .035).texture;
      pm.dispose();
    }
    const ctr = V(.08, 0, -.25);
    const hemi = new THREE.HemisphereLight(C(0xe0f2fe), C(0x1c1917), .3);
    const key = new THREE.DirectionalLight(C(0xfff5e6), 1.8);
    key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -2.3, right: 2.3, top: 2.3, bottom: -2.3, near: .5, far: 15 });
    key.shadow.bias = -.0004; key.shadow.normalBias = .015; key.shadow.camera.updateProjectionMatrix();
    key.target.position.set(ctr.x, .6, ctr.z);
    const rim = new THREE.SpotLight(C(0xfbbf24), 1.6, 15, Math.PI / 4, .45);
    rim.position.set(1.4, 4.4, 3.9); rim.target.position.set(ctr.x, .8, ctr.z);
    const fill = new THREE.DirectionalLight(C(0x93c5fd), .55);
    fill.position.set(4.3, 2.8, -2.9);
    scene.add(hemi, key, key.target, rim, rim.target, fill);
    let lk = 1, la = 35;
    const place = () => {
      const a = rad(la);
      key.position.set(ctr.x - Math.sin(a) * 4, 5.2, ctr.z - Math.cos(a) * 4);
      key.intensity = 1.8 * lk; hemi.intensity = .3 * lk; rim.intensity = 1.6 * lk; fill.intensity = .55 * lk;
    };
    place();
    const objs = [];
    const floor = new THREE.Mesh(new THREE.CircleGeometry(20, 64), new THREE.MeshStandardMaterial({ color: C(0x0b0e14), roughness: .86, metalness: .08 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -.064; floor.receiveShadow = true; objs.push(floor);
    const side = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.8, .05, 96, 1, true), new THREE.MeshStandardMaterial({ color: C(0x262c34), roughness: .45, metalness: .4 }));
    side.position.set(ctr.x, -.037, ctr.z); side.receiveShadow = true; objs.push(side);
    const top = new THREE.Mesh(new THREE.CircleGeometry(1.75, 96), new THREE.MeshStandardMaterial({ map: platTex(), roughness: .55, metalness: .25 }));
    top.rotation.set(-Math.PI / 2, 0, Math.PI); top.position.set(ctr.x, -.012, ctr.z); top.receiveShadow = true; objs.push(top);
    const rug = new THREE.Mesh(new THREE.BoxGeometry(2.4, .012, 1.95), new THREE.MeshStandardMaterial({ map: rugTex(), roughness: .92, metalness: .02 }));
    rug.position.set(.05, -.006, -.29); rug.receiveShadow = true; objs.push(rug);
    const blob = new THREE.Mesh(new THREE.CircleGeometry(1.35, 64), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.position.set(.05, .0012, -.25); objs.push(blob);
    objs.forEach(o => scene.add(o));
    return { key, rim, fill, hemi, objs, setLight(k) { lk = k; place(); }, setAngle(d) { la = d; place(); } };
  }

  /* ---------- peças (medidas em metros, coordenadas do visualizador: baterista olhando para +Z, direita = -X) ---------- */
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
  function tripod(p, x, z, h, sp, angs) {
    const top = V(x, h, z), low = V(x, h * .45, z);
    angs.forEach(d => {
      const a = rad(d), foot = V(x + Math.sin(a) * sp, .016, z + Math.cos(a) * sp);
      const tg = V(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(.0075);   // perna dupla (ferragem profissional)
      rod(top.clone().add(tg), foot.clone().add(tg), .0062, M.chrome, p);
      rod(top.clone().sub(tg), foot.clone().sub(tg), .0062, M.chrome, p);
      rod(low, top.clone().lerp(foot, .6), .0062, M.chrome, p);
      box(.022, .014, .028, M.chrome, p, top.clone().lerp(foot, .6), false).rotation.y = a;
      mesh(new THREE.CylinderGeometry(.014, .018, .03, Q.s * 2), M.rubber, p).position.set(foot.x, .015, foot.z);
    });
    cyl(.021, .05, M.plastic, p, top);
    cyl(.017, .028, M.plastic, p, low);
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
    mesh(new THREE.CylinderGeometry(r, r, h, Q.r, 1, true), M.wood, body);
    mesh(new THREE.CylinderGeometry(r - .007, r - .007, h - .004, Q.r, 1, true), M.inner, body, false);
    const top = new THREE.Group(), bot = new THREE.Group();
    top.position.y = h / 2; bot.position.y = -h / 2;
    body.add(top, bot);
    const hg = new THREE.CircleGeometry(r + .001, Q.r);
    const ha = mesh(hg, o.top || M.head, top); ha.rotation.x = -Math.PI / 2; ha.position.y = .002;
    const hb = mesh(hg, o.bot || M.head, bot); hb.rotation.x = Math.PI / 2; hb.position.y = -.002;
    if (o.port) mesh(new THREE.TorusGeometry(r * .25, .0055, 8, Q.t), M.chrome, ha, false).position.set(.469 * r, -.461 * r, .003);
    if (o.wires) {
      const wg = new THREE.CylinderGeometry(.0008, .0008, r * 1.7, 5);
      for (let k = -5; k <= 5; k++) { const w = mesh(wg, M.chrome, bot, false); w.rotation.z = Math.PI / 2; w.position.set(0, -.0045, k * .0045); }
      [1, -1].forEach(s => box(.012, .003, .055, M.chrome, bot, V(s * r * .86, -.0045, 0), false));
    }
    const hp = new THREE.LatheGeometry(hoopPts(r, o.wood ? 'wood' : o.die ? 'die' : '').map(q => V2(q[0], q[1])), Q.t), hm = o.wood ? M.woodHoop : M.hoop;
    mesh(hp, hm, top);
    mesh(hp, hm, bot).rotation.x = Math.PI;
    const n = o.lugs || 8, deep = h > .3, lugH = o.wood ? .055 : deep ? .06 : Math.max(.035, h - .055), lugR = o.wood ? .0085 : .0068;
    const rows = o.wood ? [h * .3, -h * .3] : deep ? [h / 2 - .05, -(h / 2 - .05)] : [0], ro = o.wood ? r + .026 : o.die ? r + .016 : r + .0095, lr = o.wood ? r + .016 : r + .0125;
    const lg = capsule(lugR, lugH), footG = new THREE.CylinderGeometry(.0042, .0052, lr - r, 8), gasG = new THREE.CylinderGeometry(.0068, .0068, .0016, 10);
    const rodL = o.wood ? .1 : o.die ? .07 : .06, rodG = new THREE.CylinderGeometry(.0026, .0026, rodL, 6), earG = new THREE.BoxGeometry(.013, .009, .022);
    const capG = new THREE.CylinderGeometry(.0055, .0055, .007, 8), teeG = new THREE.CylinderGeometry(.003, .003, .05, 6), clawG = new THREE.BoxGeometry(.012, .034, .014);
    for (let i = 0; i < n; i++) {
      const an = (i + .5) / n * Math.PI * 2, cx = Math.cos(an), cz = Math.sin(an);
      rows.forEach(y => {
        const l = mesh(lg, M.chrome, body, false); l.position.set(cx * lr, y, cz * lr);
        [lugH / 2 - .006, -(lugH / 2 - .006)].forEach(dy => {   // pés do lug no casco, com junta de borracha
          const f = mesh(footG, M.chrome, body, false); f.position.set(cx * (r + lr) / 2, y + dy, cz * (r + lr) / 2); f.quaternion.setFromUnitVectors(UP, V(cx, 0, cz));
          const gs = mesh(gasG, M.plastic, body, false); gs.position.set(cx * (r + .001), y + dy, cz * (r + .001)); gs.quaternion.setFromUnitVectors(UP, V(cx, 0, cz));
        });
      });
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
    {
      const ba = o.badge != null ? o.badge : Math.PI / 2, bx = Math.cos(ba), bz = Math.sin(ba), nrm = V(bx, 0, bz);
      const bg = new THREE.Group(); bg.position.set(bx * (r + .0015), deep ? 0 : 0, bz * (r + .0015)); bg.quaternion.setFromUnitVectors(V(0, 0, 1), nrm); body.add(bg);
      const plate = mesh(new THREE.CylinderGeometry(.017, .017, .003, 24), M.badge, bg, false); plate.rotation.x = Math.PI / 2; plate.scale.set(1, 1, .68);
      const rim = mesh(new THREE.TorusGeometry(.017, .0016, 6, 28), M.chrome, bg, false); rim.scale.set(1, .68, 1); rim.position.z = .0015;
      const vg = new THREE.Group(), va = ba + 2 * Math.PI / n; vg.position.set(Math.cos(va) * (r + .001), h * .18, Math.sin(va) * (r + .001)); vg.quaternion.setFromUnitVectors(V(0, 0, 1), V(Math.cos(va), 0, Math.sin(va))); body.add(vg);
      mesh(new THREE.TorusGeometry(.0058, .0022, 6, 16), M.chrome, vg, false);
      mesh(new THREE.CircleGeometry(.0045, 12), M.plastic, vg, false).position.z = -.0005;
    }
    g.userData = { top, bot, body, h, r, ha, hb };
    return g;
  }
  function capsule(r, L) {   // lug arredondado (tubo com pontas em meia esfera), em pé
    const pts = [], n = 6;
    for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI / 2; pts.push(V2(Math.cos(a) * r + 1e-4, -L / 2 + r + Math.sin(a) * r)); }
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; pts.push(V2(Math.cos(a) * r + 1e-4, L / 2 - r + Math.sin(a) * r)); }
    return new THREE.LatheGeometry(pts, S.hi ? 12 : 8);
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
  function chinaGeo(R, bR, bH) {
    const p = [V2(.0065, bH), V2(bR * .9, bH), V2(bR, bH * .9), V2(bR * 1.02, bH * .2)], n = Math.max(6, Q.l / 5 | 0);
    for (let i = 1; i <= n; i++) { const t = i / n; p.push(V2(bR * 1.02 + (R * .84 - bR * 1.02) * t, bH * .2 * (1 - t) - .004 * t)); }
    for (let i = 1; i <= 4; i++) { const t = i / 4; p.push(V2(R * .84 + R * .16 * t, -.004 + .024 * t * t)); }
    return new THREE.LatheGeometry(p, Q.l);
  }
  function china(R, bR, bH) {
    const g = new THREE.Group(), w = new THREE.Group(), f = new THREE.Group();
    g.add(w); w.add(f); f.rotation.x = Math.PI;
    mesh(chinaGeo(R, bR, bH), M.bronze, f);
    cyl(.018, .012, M.felt, w, V(0, -bH + .012, 0));
    cyl(.007, .014, M.dark, w, V(0, -bH + .025, 0), false);
    box(.044, .012, .006, M.dark, w, V(0, -bH + .029, 0), false);
    g.userData.c = w;
    return g;
  }
  function wing(p, at, dir) {
    const e = at.clone().addScaledVector(dir, .03);
    rod(at, e, .0032, M.chrome, p);
    box(.032, .013, .005, M.plastic, p, e, false).rotation.y = Math.atan2(dir.x, dir.z);
  }
  function cymStand(p, b, t, angs, drop) {
    drop = drop || 0;
    const jy = t.y - .32 - drop, y1 = .34 + (jy - .34) * .45, y2 = .34 + (jy - .34) * .78, to = V(TX - b.x, 0, TZ - b.z).normalize();
    tripod(p, b.x, b.z, .34, .3, angs);
    rod(V(b.x, .34, b.z), V(b.x, y1, b.z), .0135, M.chrome, p);
    cyl(.0185, .03, M.chrome, p, V(b.x, y1, b.z)); cyl(.0165, .012, M.plastic, p, V(b.x, y1 + .021, b.z), false); wing(p, V(b.x, y1, b.z), to);
    rod(V(b.x, y1, b.z), V(b.x, y2, b.z), .011, M.chrome, p);
    cyl(.016, .026, M.chrome, p, V(b.x, y2, b.z)); cyl(.014, .01, M.plastic, p, V(b.x, y2 + .018, b.z), false); wing(p, V(b.x, y2, b.z), to);
    rod(V(b.x, y2, b.z), V(b.x, jy, b.z), .0092, M.chrome, p);
    const j = V(b.x, jy + .022, b.z), end = V(t.x, t.y - .045 - drop, t.z), dir = end.clone().sub(j).normalize();
    const side = new THREE.Vector3().crossVectors(dir, UP).normalize();
    cyl(.012, .03, M.chrome, p, V(b.x, jy + .006, b.z));
    cyl(.024, .028, M.plastic, p, j).quaternion.setFromUnitVectors(UP, side);
    wing(p, j.clone().addScaledVector(side, .014), side);
    rod(j, end, .0082, M.chrome, p);
    const back = j.clone().addScaledVector(dir, -.11), cw = j.clone().addScaledVector(dir, -.17);
    rod(j, back, .0082, M.chrome, p);
    rod(back, cw, .018, M.chrome, p);
    rod(cw, cw.clone().addScaledVector(dir, -.012), .0165, M.rubber, p);
    cyl(.014, .022, M.plastic, p, end).quaternion.setFromUnitVectors(UP, side);
    wing(p, end.clone().addScaledVector(side, .011), side);
    rod(end, V(t.x, t.y + .03 - drop, t.z), .0042, M.chrome, p);
  }

  // posições do visualizador (baterista em TZ olhando para +Z); no app: x -> -x, z -> -z - 0.64
  const KX = -.06, KR = .2795, KH = .457, KY = KR + .017, TX = 0, TZ = -.88, SHIFT = -.64;
  let SN, HAT;
  const toApp = v => V(-v.x, v.y, -v.z + SHIFT);

  function buildKit(scene) {
    init(); if (!M) M = materials();
    SN = V(.12, .635, -.47); HAT = V(.48, .885, -.33);
    const kg = new THREE.Group(); kg.rotation.y = Math.PI; kg.position.set(0, 0, SHIFT); scene.add(kg);
    const parts = [];
    const add = obj => { kg.add(obj); parts.push(obj); return obj; };

    // bumbo 22" x 18": pele de resposta preta com furo para a plateia, pele porosa para o baterista
    const kick = drum(.559, KH, { lugs: 10, wood: true, top: M.front, bot: M.head, port: true, badge: -Math.PI / 2 + .62 });
    kick.rotation.x = Math.PI / 2;
    const kickG = add(new THREE.Group()); kickG.position.set(KX, KY, 0); kickG.add(kick);
    [1, -1].forEach(s => {
      const m = V(s * KR * .9, -KR * .38, .09), f = V(s * (KR + .1), -KY + .016, .22);
      box(.03, .045, .05, M.chrome, kickG, m, false);
      rod(m, f, .0095, M.chrome, kickG);
      mesh(new THREE.CylinderGeometry(.012, .016, .025, Q.s * 2), M.rubber, kickG).position.copy(f);
    });
    box(.06, .03, .08, M.chrome, kickG, V(0, KR + .012, .04));

    // pedal do bumbo (base, colunas, eixo, came, corrente e mola); pedal e batedor que se mexem ficam fora, nas coordenadas do app
    const pd = add(new THREE.Group());
    box(.12, .008, .32, M.dark, pd, V(KX, .004, -.45));
    box(.09, .014, .07, M.dark, pd, V(KX, .015, -.585));
    [1, -1].forEach(s => rod(V(KX + s * .058, .008, -.29), V(KX + s * .058, .2, -.29), .008, M.chrome, pd));
    rod(V(KX - .07, .19, -.29), V(KX + .07, .19, -.29), .006, M.chrome, pd);
    cyl(.022, .018, M.dark, pd, V(KX + .03, .19, -.29)).rotation.z = Math.PI / 2;
    rod(V(KX + .03, .168, -.29), V(KX + .03, .07, -.318), .005, M.dark, pd);
    rod(V(KX + .075, .03, -.29), V(KX + .075, .14, -.29), .009, M.dark, pd);
    box(.04, .03, .04, M.chrome, pd, V(KX, .02, -.262));

    // suporte duplo dos tons e braço do splash
    const J = V(KX, .67, .005), hold = add(new THREE.Group());
    rod(V(KX, .59, .04), J, .0125, M.chrome, hold);
    ball(J, .024, M.plastic, hold);
    const toms = {};
    [[.254, .203, .13, .78, -.07, .1, 'tom1'], [.305, .229, -.27, .79, -.05, -.1, 'tom2']].forEach(([d, h, x, y, z, rz, name]) => {
      const t = drum(d, h, { lugs: 6, die: true, top: M.head, bot: M.reso });
      const w = add(new THREE.Group()); w.position.set(x, y, z); w.rotation.set(-.38, 0, rz); w.add(t);
      const loc = J.clone().sub(w.position).applyQuaternion(w.quaternion.clone().invert());
      const dl = V(loc.x, 0, loc.z).normalize(), bl = V(dl.x * (d / 2 + .02), -h * .12, dl.z * (d / 2 + .02));
      const br = new THREE.Group(); br.position.copy(bl); br.rotation.y = -Math.atan2(dl.z, dl.x); w.add(br);   // suporte com borracha (suspensão) e trava de memória
      box(.016, .07, .034, M.chrome, br, V(-.008, 0, 0));
      cyl(.0125, .052, M.chrome, br, V(.008, 0, 0)).rotation.x = Math.PI / 2;
      cyl(.0135, .012, M.plastic, br, V(.008, 0, .02)).rotation.x = Math.PI / 2;
      wing(br, V(.008, .012, 0), V(0, 1, 0));
      rod(J, bl.clone().applyQuaternion(w.quaternion).add(w.position), .0085, M.chrome, hold);
      toms[name] = { w, t };
    });
    const SPL = V(-.065, 1.1, .1), spl = add(cymbal(.127, .04, .016, true));
    spl.position.copy(SPL); spl.rotation.set(-.32, 0, 0);
    const sa = add(new THREE.Group()), se = V(SPL.x, SPL.y - .05, SPL.z);
    cyl(.017, .03, M.plastic, sa, V(KX, .64, .016));
    rod(V(KX, .64, .016), se, .0085, M.chrome, sa);
    ball(se, .014, M.plastic, sa);
    rod(se, V(SPL.x, SPL.y + .025, SPL.z), .0042, M.chrome, sa);

    // cowbell preso no aro do bumbo, do lado do baterista
    const cbG = add(new THREE.Group()), cl = V(KX - .29 * Math.sin(rad(18)), KY + .29 * Math.cos(rad(18)), -KH / 2 - .008);
    box(.034, .03, .03, M.chrome, cbG, cl);
    const CB = V(-.17, .68, -.33), fd = V(-.14, -.25, 1).normalize(), bellG = new THREE.Group(), bodyG = new THREE.Group();
    bellG.position.copy(CB); cbG.add(bellG); bellG.add(bodyG);
    const og = new THREE.Group(); og.quaternion.setFromUnitVectors(UP, fd); bodyG.add(og);
    const sg = new THREE.Group(); sg.scale.set(1.3, 1, .8); og.add(sg);
    mesh(new THREE.CylinderGeometry(.026, .048, .165, 4, 1, true), M.cowbell, sg).rotation.y = Math.PI / 4;
    box(.0368, .004, .0368, M.cowbell, sg, V(0, .0825, 0));
    const ce = CB.clone().addScaledVector(fd, .06).add(V(0, -.03, 0));
    box(.02, .02, .03, M.chrome, cbG, ce);
    rod(cl.clone().add(V(0, .015, 0)), ce, .0055, M.chrome, cbG);

    // caixa 14" x 5,5" com esteira e estante
    const sn = drum(.356, .14, { lugs: 10, bot: M.snareBot, wires: true });
    box(.03, .07, .022, M.chrome, sn.userData.body, V(-.07, 0, -.192), false);
    { const lv = rod(V(-.07, .028, -.205), V(-.07, -.03, -.216), .0035, M.chrome, sn.userData.body); lv.castShadow = false; cyl(.007, .012, M.plastic, sn.userData.body, V(-.07, -.034, -.217), false);
      wing(sn.userData.body, V(-.07, .038, -.194), V(0, 1, 0)); }
    box(.028, .05, .02, M.chrome, sn.userData.body, V(.07, 0, .19), false);
    const snG = add(new THREE.Group()); snG.position.copy(SN); snG.rotation.set(-.06, 0, .04); snG.add(sn);
    const ss = add(new THREE.Group()), by = SN.y - .11;
    tripod(ss, SN.x, SN.z, .2, .16, [0, 120, 200]);
    rod(V(SN.x, .19, SN.z), V(SN.x, by, SN.z), .011, M.chrome, ss);
    ball(V(SN.x, by, SN.z), .02, M.plastic, ss);
    wing(ss, V(SN.x, by, SN.z), V(1, 0, 0));
    [30, 150, 270].forEach(dg => { const a = rad(dg), e = V(SN.x + Math.sin(a) * .172, SN.y - .086, SN.z + Math.cos(a) * .172); rod(V(SN.x, by, SN.z), e, .006, M.chrome, ss); ball(e, .01, M.rubber, ss, false); });

    // surdos 14" e 16" lado a lado
    const floors = {};
    [[.356, .356, -.44, .66, -.47, 'floorTom', [60, 180, 300]], [.406, .406, -.73, .66, -.79, 'floorTom2', [0, 120, 240]]].forEach(([d, h, x, top, z, name, legs]) => {
      const t = drum(d, h, { lugs: 8, die: true, top: M.head, bot: M.reso }), r = d / 2, y = top - h / 2;
      const w = add(new THREE.Group()); w.position.set(x, y, z); w.rotation.set(-.05, 0, -.04); w.add(t);
      legs.forEach(dg => {
        const a = rad(dg), sa2 = Math.sin(a), ca = Math.cos(a), f = V(sa2 * (r + .1), -y + .016, ca * (r + .1));
        const lb = new THREE.Group(); lb.position.set(sa2 * (r + .014), h * .22, ca * (r + .014)); lb.rotation.y = a; w.add(lb);
        cyl(.016, .048, M.chrome, lb, V(0, 0, .004)); box(.028, .036, .01, M.chrome, lb, V(0, 0, -.01));
        wing(lb, V(0, .012, .016), V(0, 0, 1));
        rod(V(sa2 * (r + .03), h * .22, ca * (r + .03)), f, .0085, M.chrome, w);
        mesh(new THREE.CylinderGeometry(.012, .016, .025, Q.s * 2), M.rubber, w).position.copy(f);
      });
      floors[name] = { w, t };
    });

    // chimbal 14" com estante e embreagem
    const hh = add(new THREE.Group()); hh.position.copy(HAT); hh.rotation.set(-.03, 0, 0);
    const lo = cymbal(.178, .05, .018); lo.rotation.x = Math.PI; lo.position.y = -.012; hh.add(lo);
    const hi = cymbal(.178, .05, .018); hi.position.y = .012; hh.add(hi);
    cyl(.016, .012, M.felt, hi.userData.c, V(0, .026, 0));
    cyl(.012, .022, M.dark, hi.userData.c, V(0, .043, 0), false);
    const hs = add(new THREE.Group());
    tripod(hs, HAT.x, HAT.z, .3, .22, [0, 120, 240]);
    rod(V(HAT.x, .28, HAT.z), V(HAT.x, .62, HAT.z), .0135, M.chrome, hs);
    cyl(.019, .034, M.plastic, hs, V(HAT.x, .62, HAT.z));
    wing(hs, V(HAT.x, .62, HAT.z), V(TX - HAT.x, 0, TZ - HAT.z).normalize());
    rod(V(HAT.x, .62, HAT.z), V(HAT.x, HAT.y - .04, HAT.z), .011, M.chrome, hs);
    cyl(.026, .012, M.felt, hs, V(HAT.x, HAT.y - .036, HAT.z));
    rod(V(HAT.x, HAT.y - .04, HAT.z), V(HAT.x, HAT.y + .1, HAT.z), .004, M.chrome, hs);
    box(.09, .014, .07, M.dark, hs, V(HAT.x, .015, HAT.z - .335));
    rod(V(HAT.x, .085, HAT.z - .05), V(HAT.x, .28, HAT.z), .005, M.dark, hs);

    // pratos em estantes girafa
    const cyms = {};
    [['crash', .203, .055, .022, V(.4, 1.2, .02), [-.3, 0, .2], V(.62, 0, .26), [60, 180, 300]],
     ['crash2', .229, .06, .024, V(-.46, 1.28, .14), [-.3, 0, -.18], V(-.7, 0, .4), [60, 180, 300]],
     ['ride', .254, .075, .03, V(-.72, .98, -.26), [-.2, 0, -.14], V(-1, 0, -.06), [0, 120, 240]],
     ['crash3', .216, .057, .023, V(.84, 1.32, -.16), [-.28, 0, .3], V(1.08, 0, -.04), [60, 180, 300]],
     ['china', .229, .065, .028, V(-1.02, 1.25, -.55), [-.35, 0, -.22], V(-1.25, 0, -.85), [60, 180, 300]]
    ].forEach(([name, R, bR, bH, pos, tilt, base, angs]) => {
      const ch = name === 'china', c = add(ch ? china(R, bR, bH) : cymbal(R, bR, bH, true));
      c.position.copy(pos); c.rotation.set(tilt[0], tilt[1], tilt[2]);
      const st = add(new THREE.Group());
      cymStand(st, base, pos, angs, ch ? bH : 0);
      cyms[name] = { c, R, bH };
    });

    // banco
    const th = add(new THREE.Group());
    tripod(th, TX, TZ, .15, .3, [60, 180, 300]);
    rod(V(TX, .14, TZ), V(TX, .44, TZ), .022, M.chrome, th);
    cyl(.06, .025, M.plastic, th, V(TX, .445, TZ));
    lathe([[.001, .455], [.16, .455], [.178, .468], [.186, .49], [.182, .512], [.165, .526], [.12, .533], [.001, .535]], M.seat, th).position.set(TX, 0, TZ);

    // passa tudo para a cena (cada peça vira um objeto próprio do app) e desfaz o grupo
    kg.updateMatrixWorld(true);
    parts.forEach(o => scene.attach(o));
    scene.remove(kg);
    th.position.z += .08;   // o banco fica onde o baterista do app senta (z = 0,32)

    // pedais que se mexem, nas coordenadas do app (calcanhar na dobradiça, pedal subindo para -Z)
    const kHinge = toApp(V(KX, .03, -.565)), board = new THREE.Group(); board.position.copy(kHinge); scene.add(board);
    box(.085, .012, .25, M.dark, board, V(0, 0, -.125));
    const beater = new THREE.Group(); beater.position.copy(toApp(V(KX, .19, -.29))); scene.add(beater);
    rod(V(0, 0, 0), V(0, .165, 0), .004, M.chrome, beater);
    const bh = mesh(new THREE.CylinderGeometry(.03, .03, .045, Q.s * 2), M.beater, beater); bh.position.y = .17; bh.rotation.z = Math.PI / 2;
    const hHinge = toApp(V(HAT.x, .03, HAT.z - .33)), hatBoard = new THREE.Group(); hatBoard.position.copy(hHinge); scene.add(hatBoard);
    box(.085, .012, .28, M.dark, hatBoard, V(0, 0, -.14));
    [board, beater, hatBoard].forEach(o => o.traverse(m => { if (m.isMesh) m.castShadow = true; }));
    scene.updateMatrixWorld(true);

    // pontos de toque e normais para a animação do app
    const P = {}, Wp = o => o.getWorldPosition(V()), seatZ = .32;
    const towards = (c, n) => { const d = V(-c.x, 0, seatZ - c.z); d.addScaledVector(n, -d.dot(n)); return d.normalize(); };
    const drumP = (name, obj, dr) => {
      const u = dr.userData, top = Wp(u.top), mid = Wp(u.body), n = top.clone().sub(mid).normalize(), d = towards(top, n);
      P[name] = { g: obj, body: u.body, strike: top.clone().addScaledVector(d, u.r * .25).addScaledVector(n, .004), normal: n, r: u.r, d: u.h, kind: 'drum', hit: -9, amp: 0 };
    };
    drumP('snare', snG, sn);
    drumP('tom1', toms.tom1.w, toms.tom1.t);
    drumP('tom2', toms.tom2.w, toms.tom2.t);
    drumP('floorTom', floors.floorTom.w, floors.floorTom.t);
    drumP('floorTom2', floors.floorTom2.w, floors.floorTom2.t);
    const cymP = (name, c, R, bH) => {
      const ctr = Wp(c), n = UP.clone().applyQuaternion(c.getWorldQuaternion(new THREE.Quaternion())), d = towards(ctr, n);
      P[name] = { g: c, wob: c.userData.c, strike: ctr.clone().addScaledVector(d, R * (/crash|china/.test(name) ? .8 : .62)).addScaledVector(n, .012), bell: ctr.clone().addScaledVector(n, bH + .004).addScaledVector(d, .02), normal: n, r: R, kind: 'cym', hit: -9, amp: 0, ax: Math.random() * 6 };
    };
    Object.keys(cyms).forEach(k => cymP(k, cyms[k].c, cyms[k].R, cyms[k].bH));
    cymP('splash', spl, .127, .016);
    const hc = Wp(hh), hd = towards(hc, UP);
    P.hat = { g: hh, upper: hi, y0: hi.position.y, pedal: hatBoard, strike: hc.clone().addScaledVector(hd, .11).add(V(0, .026, 0)), normal: V(0, 1, 0), kind: 'hat', hit: -9, amp: 0, open: 0 };
    P.bass = { g: kickG, body: kickG, head: kick.userData.hb, mark: kick.userData.bot, r: KR, kind: 'bass', hit: -9, amp: 0 };
    P.pedal = { board, beater, hinge: kHinge.clone(), set(v) { board.rotation.x = .42 - v * .24; beater.rotation.x = .5 - v * .69; } };
    P.pedal.set(0);
    P.cowbell = { g: cbG, mk: bellG, body: bodyG, strike: Wp(bellG).add(V(0, .035, 0)), normal: V(0, 1, 0), kind: 'drum', hit: -9, amp: 0 };
    return P;
  }

  /* ---------- baterista: uma malha só com esqueleto ---------- */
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
    return { pos, idx };
  }
  function primDist(t, px, py, pz) {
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
  // corpo: volumes arredondados -> uma malha com camiseta, pele e jeans, e pesos de pele por osso (para dobrar nas juntas)
  function bodyMesh(T, boneIndex, chains) {
    T.forEach(t => {
      if (t.e === 0) { t.ba = t.b.clone().sub(t.a); t.l2 = Math.max(1e-9, t.ba.lengthSq()); t.cx = (t.a.x + t.b.x) / 2; t.cy = (t.a.y + t.b.y) / 2; t.cz = (t.a.z + t.b.z) / 2; t.br = Math.sqrt(t.l2) / 2 + Math.max(t.r1, t.r2); }
      else { t.cx = t.o.x; t.cy = t.o.y; t.cz = t.o.z; t.br = Math.max(t.rx, t.ry, t.rz); }
    });
    let reg = 0;
    const sdf = (px, py, pz) => {
      let d = 1e9, best = 1e9; reg = 0;
      for (let n = 0; n < T.length; n++) {
        const t = T[n], dx = px - t.cx, dy = py - t.cy, dz = pz - t.cz;
        if (Math.sqrt(dx * dx + dy * dy + dz * dz) - t.br > d + t.k) continue;
        const di = primDist(t, px, py, pz);
        if (di < best) { best = di; reg = t.reg; }
        const hh = Math.max(t.k - Math.abs(d - di), 0) / t.k;
        d = Math.min(d, di) - hh * hh * t.k * .25;
      }
      return d;
    };
    const h = S.hi ? .0095 : .017, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    T.forEach(t => { [t.cx, t.cy, t.cz].forEach((c, a) => { lo[a] = Math.min(lo[a], c - t.br - 2 * h); hi[a] = Math.max(hi[a], c + t.br + 2 * h); }); });
    const { pos, idx } = surfaceNet(sdf, lo, hi, h), nv = pos.length / 3, N = new Float32Array(pos.length), Rg = new Uint8Array(nv), e = h * .5;
    const SI = new Uint16Array(nv * 4), SW = new Float32Array(nv * 4), nb = Object.keys(boneIndex).length, acc = new Float32Array(nb), FR = new Float32Array(nv * 3);
    for (let v = 0; v < nv; v++) {
      const i = v * 3, x = pos[i], y = pos[i + 1], z = pos[i + 2];
      const gx = sdf(x + e, y, z) - sdf(x - e, y, z), gy = sdf(x, y + e, z) - sdf(x, y - e, z), gz = sdf(x, y, z + e) - sdf(x, y, z - e), l = Math.hypot(gx, gy, gz) || 1;
      N[i] = gx / l; N[i + 1] = gy / l; N[i + 2] = gz / l;
      sdf(x, y, z); Rg[v] = reg;
      // pesos: volumes perto da superfície contam, os mais próximos pesam mais (transição suave nas juntas)
      acc.fill(0); let dmin = 1e9; FR[v * 3] = FR[v * 3 + 1] = FR[v * 3 + 2] = 1e9;
      const ds = T.map(t => { const dd = primDist(t, x, y, z); if (dd < dmin) dmin = dd; if (dd < FR[v * 3 + t.reg]) FR[v * 3 + t.reg] = dd; return dd; });
      ds.forEach((dd, n) => { if (dd - dmin < .045) acc[boneIndex[T[n].bone]] += Math.exp(-(dd - dmin) / .012); });
      let top = Array.from(acc, (w, b) => [w, b]).sort((p, q) => q[0] - p[0]).slice(0, 4);
      // braços e pernas: o peso passa de um osso ao outro aos poucos ao longo do membro (cotovelo, antebraço, punho, joelho)
      for (const ch of chains || []) {
        const bi = ch.bones.map(n => boneIndex[n]); if (!bi.includes(top[0][1])) continue;
        const sv = ch.joints.map(([J, d, w]) => smoothstep(-w, w, (x - J.x) * d.x + (y - J.y) * d.y + (z - J.z) * d.z));
        const [J0, d0] = ch.joints[0]; if ((x - J0.x) * d0.x + (y - J0.y) * d0.y + (z - J0.z) * d0.z < -ch.cut) break;
        let pre = 1; top = bi.map((b, k) => { const w = pre * (k < sv.length ? 1 - sv[k] : 1); if (k < sv.length) pre *= sv[k]; return [w, b]; }).filter(p => p[0] > 1e-4);
        break;
      }
      const sum = top.reduce((s, p) => s + p[0], 0) || 1;
      top.forEach(([w, b], k) => { SI[v * 4 + k] = b; SW[v * 4 + k] = w / sum; });
    }
    // triângulos: acerta a ordem pela normal e, onde a camiseta encontra a pele ou o jeans, corta o triângulo na linha da borda
    const groups = [[], [], []], P2 = Array.from(pos), N2 = Array.from(N), SI2 = Array.from(SI), SW2 = Array.from(SW), cut = new Map();
    const mid = (a, b, ra, rb) => {
      const key = a < b ? a + ',' + b + ',' + ra + rb : b + ',' + a + ',' + rb + ra;
      if (cut.has(key)) return cut.get(key);
      const sa = FR[a * 3 + ra] - FR[a * 3 + rb], sb = FR[b * 3 + ra] - FR[b * 3 + rb], t = clamp(sa / (sa - sb), 0, 1), id = P2.length / 3;
      for (let k = 0; k < 3; k++) { P2.push(pos[a * 3 + k] + (pos[b * 3 + k] - pos[a * 3 + k]) * t); N2.push(N[a * 3 + k] + (N[b * 3 + k] - N[a * 3 + k]) * t); }
      const src = t < .5 ? a : b; for (let k = 0; k < 4; k++) { SI2.push(SI[src * 4 + k]); SW2.push(SW[src * 4 + k]); }
      cut.set(key, id); return id;
    };
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t]; let b = idx[t + 1], c = idx[t + 2];
      const ux = pos[3 * b] - pos[3 * a], uy = pos[3 * b + 1] - pos[3 * a + 1], uz = pos[3 * b + 2] - pos[3 * a + 2];
      const vx = pos[3 * c] - pos[3 * a], vy = pos[3 * c + 1] - pos[3 * a + 1], vz = pos[3 * c + 2] - pos[3 * a + 2];
      const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
      if (fx * (N[3 * a] + N[3 * b] + N[3 * c]) + fy * (N[3 * a + 1] + N[3 * b + 1] + N[3 * c + 1]) + fz * (N[3 * a + 2] + N[3 * b + 2] + N[3 * c + 2]) < 0) { const sw = b; b = c; c = sw; }
      const V3 = [a, b, c], R3 = V3.map(i => Rg[i]);
      if (R3[0] === R3[1] && R3[1] === R3[2]) { groups[R3[0]].push(a, b, c); continue; }
      const regs = [...new Set(R3)];
      if (regs.length > 2) { groups[R3[0] === R3[1] || R3[0] === R3[2] ? R3[0] : R3[1]].push(a, b, c); continue; }
      const [ra, rb] = regs, lone = R3.filter(r => r === ra).length === 1 ? ra : rb, other = lone === ra ? rb : ra, k = R3.indexOf(lone);
      const v0 = V3[k], v1 = V3[(k + 1) % 3], v2 = V3[(k + 2) % 3], p01 = mid(v0, v1, lone, other), p02 = mid(v0, v2, lone, other);
      groups[lone].push(v0, p01, p02);
      groups[other].push(p01, v1, v2, p01, v2, p02);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(N2, 3));
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI2, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW2, 4));
    geo.setIndex(groups[0].concat(groups[1], groups[2]));
    geo.addGroup(0, groups[0].length, 0);
    geo.addGroup(groups[0].length, groups[1].length, 1);
    geo.addGroup(groups[0].length + groups[1].length, groups[2].length, 2);
    return geo;
  }
  // rosto esculpido numa malha só, com proporções reais
  function faceGeo(off, beard) {
    const hs = S.hi ? 48 : 16, ga = Math.acos(-.6), g = beard
      ? new THREE.SphereGeometry(1, hs, hs / 2, 0, Math.PI, ga, Math.PI - ga)
      : new THREE.SphereGeometry(1, hs * 4 / 3 | 0, hs);
    const p = g.attributes.position, col = [], G = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2) - (((y - cy) / sy) ** 2));
    const base = C(0xd6a07f), lipC = C(0xa05c50), red = C(0xc98670), dark = C(0x5e322b), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x0 = p.getX(i), y = p.getY(i), z = p.getZ(i), low = clamp((-.15 - y) / .85, 0, 1), x = x0 * (1 - .22 * low * low);
      let dz = 0, lp = 0, rd = 0, ml = 0;
      if (z > 0) {
        const w = Math.min(1, z * 1.5), ax = Math.abs(x);
        dz += .012 * G(x, y, 0, -.45, .5, .38) + .016 * G(x, y, 0, -.86, .32, .14) + .006 * G(ax, y, .3, .27, .32, .07) - .01 * G(ax, y, .36, .12, .15, .1);
        if (y < .16) { const t = clamp((.14 - y) / .4, 0, 1); dz += (.006 + .02 * t * t) * (y < -.26 ? Math.exp(-(((y + .26) / .05) ** 2)) : 1) * Math.exp(-((x / (.06 + .08 * t)) ** 2)); }
        dz += .007 * G(ax, y, .13, -.29, .07, .05) + .004 * G(x, y, 0, -.38, .12, .05) + .006 * G(x, y, 0, -.45, .23, .04) - .004 * G(x, y, 0, -.5, .26, .018) + .007 * G(x, y, 0, -.56, .21, .045) - .004 * G(x, y, 0, -.68, .22, .05);
        dz *= w;
        lp = Math.min(1, 1.3 * Math.max(G(x, y, 0, -.45, .23, .04), G(x, y, 0, -.56, .21, .045))) * w;
        ml = .7 * G(x, y, 0, -.5, .24, .014) * w;
        rd = .3 * Math.max(G(ax, y, .5, -.15, .2, .15), G(x, y, 0, -.22, .1, .08)) * w;
      }
      const X = x * .077, Y = y * .112, Z = z * .098 + dz;
      if (off) { const k = off + .002 * Math.sin(40 * x0) * Math.sin(37 * y) * Math.sin(43 * z); p.setXYZ(i, X + x * k, Y + y * k, Z + z * k); }
      else p.setXYZ(i, X, Y, Z);
      c.copy(base).lerp(red, rd).lerp(lipC, lp).lerp(dark, ml);
      col.push(c.r, c.g, c.b);
    }
    if (!off) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }
  function hairGeo() {
    const g = new THREE.SphereGeometry(1, S.hi ? 72 : 28, S.hi ? 44 : 16, 0, Math.PI * 2, 0, Math.PI * .8), p = g.attributes.position, col = [], c = new THREE.Color();
    const dk = C(0x1a120d), lt = C(0x3d2b1f);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const wf = clamp((z - .1) / .4, 0, 1), wb = clamp((-z - .1) / .4, 0, 1), yl = wf * (.66 - .3 * x * x) + wb * -.64 + (1 - wf - wb) * .2;
      const t = clamp((y - yl) / .14, 0, 1), sm = t * t * (3 - 2 * t);
      const n = Math.sin(31 * x + 1.3) * Math.sin(29 * y + .7) * Math.sin(33 * z + 2.1) + .6 * Math.sin(57 * x + 2) * Math.sin(61 * y + 1) * Math.sin(53 * z);
      const off = -.02 + sm * (.036 + .006 * Math.max(0, y) + .006 * n);
      p.setXYZ(i, x * (.077 + off), y * (.112 + off), z * (.098 + off));
      c.copy(dk).lerp(lt, clamp(.5 + .5 * n, 0, 1) * .6);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }
  // referencial da mão do app: Y ao longo da baqueta, Z = costas da mão (girada para fora), X = Y x Z (direita) ou -(Y x Z) (esquerda)
  function handFrame(Y, sg) {
    let Z = UP.clone().addScaledVector(Y, -UP.dot(Y)); if (Z.lengthSq() < 1e-6) Z.set(0, 0, 1); Z.normalize();
    const Xr = Y.clone().cross(Z).normalize(), Xout = sg > 0 ? Xr : Xr.clone().negate();
    Z = Z.clone().multiplyScalar(Math.cos(.5)).add(Xout.clone().multiplyScalar(Math.sin(.5))).normalize();
    const X = Y.clone().cross(Z).normalize(); if (sg < 0) X.negate();
    return { X, Z };
  }

  // baqueta na linha do antebraço: o punho só dobra um pouco (para baixo em repouso, para cima quando a baqueta sobe)
  const BEND0 = rad(14), LS = .3;   // dobra do punho em repouso; da pegada até a ponta da baqueta
  function stickFrame(fa, bend, sg) {
    let u = UP.clone().addScaledVector(fa, -UP.dot(fa)); if (u.lengthSq() < 1e-6) u.set(0, 0, 1); u.normalize();
    const Y = fa.clone().multiplyScalar(Math.cos(bend)).addScaledVector(u, -Math.sin(bend)).normalize();
    const { X, Z } = handFrame(Y, sg);
    return { X, Y, Z };
  }
  const gripOf = (W, f) => W.clone().addScaledVector(f.X, -.015).addScaledVector(f.Z, -.024).addScaledVector(f.Y, .085);
  const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  function buildDrummer(scene) {
    init(); if (!M) M = materials();
    const l0 = .12, P0 = V(0, .6, .31), TYa = V(0, Math.cos(l0), -Math.sin(l0)), TFa = V(0, -Math.sin(l0), -Math.cos(l0)), WX = V(1, 0, 0), WY = V(0, 1, 0), WZ = V(0, 0, 1);
    const atz = (x, y, f) => P0.clone().addScaledVector(WX, x).addScaledVector(TYa, y).addScaledVector(TFa, f || 0);
    const T = [], defs = [], rest = {}, side = {}, legs = {}, chains = [];
    const cap = (a, b, r1, r2, k, reg, bone) => T.push({ e: 0, a, b, r1, r2, k, reg, bone });
    const ell = (o, bx, by, bz, rx, ry, rz, k, reg, bone) => T.push({ e: 1, o, bx, by, bz, rx, ry, rz, k, reg, bone });
    const bone = (name, parent, head, tail) => { defs.push([name, parent]); rest[name] = { head: head.clone(), tail: tail.clone() }; };
    // tronco, quadril e pescoço (regiões: 0 camiseta, 1 pele, 2 jeans)
    const NK = atz(0, .55);
    bone('hips', null, P0, atz(0, .1));
    bone('spine', 'hips', atz(0, .1), atz(0, .5));
    bone('head', 'spine', NK.clone().add(V(0, .05, -.01)), NK.clone().add(V(0, .2, -.04)));
    ell(V(0, .6, .315), WX, WY, WZ, .175, .1, .145, .05, 2, 'hips');
    ell(atz(0, .12, 0), WX, TYa, TFa, .135, .15, .095, .05, 0, 'spine');
    ell(atz(0, .33, .008), WX, TYa, TFa, .165, .15, .105, .05, 0, 'spine');
    ell(atz(0, .455, -.005), WX, TYa, TFa, .2, .065, .088, .05, 0, 'spine');
    cap(NK.clone().add(V(0, -.04, 0)), NK.clone().add(V(0, .095, -.018)), .058, .052, .035, 1, 'head');
    [1, -1].forEach(sg => ell(atz(sg * .08, .5, -.022), WX, TYa, TFa, .095, .045, .066, .04, 0, 'spine'));
    // braços em pose de repouso (cotovelo junto ao corpo, antebraço para a frente), mão segurando a baqueta
    const fingerGroups = {};
    ['R', 'L'].forEach(s => {
      const sg = s === 'R' ? 1 : -1, Sh = atz(sg * .172, .48), E = Sh.clone().add(V(sg * .05, -.28, -.06)), W = E.clone().add(V(-sg * .04, .03, -.245));
      const fr = stickFrame(W.clone().sub(E).normalize(), BEND0, sg), { X, Y, Z } = fr, G = gripOf(W, fr), Mf = E.clone().lerp(W, .5);
      const at3 = (a, b, c) => G.clone().addScaledVector(X, a).addScaledVector(Z, b).addScaledVector(Y, c), Pc = at3(.016, .02, -.014);
      bone('upper.' + s, 'spine', Sh, E); bone('fore.' + s, 'upper.' + s, E, Mf); bone('foreT.' + s, 'fore.' + s, Mf, W); bone('hand.' + s, 'foreT.' + s, W, Pc);
      const dE = E.clone().sub(Sh).normalize().add(W.clone().sub(E).normalize()).normalize(), dF = W.clone().sub(E).normalize(), dW = dF.clone().add(Pc.clone().sub(W).normalize()).normalize();
      chains.push({ bones: ['upper.' + s, 'fore.' + s, 'foreT.' + s, 'hand.' + s], cut: .1, joints: [[E, dE, .045], [Mf, dF, .075], [W, dW, .03]] });
      cap(Sh, Sh, .057, .057, .04, 0, 'upper.' + s);
      cap(Sh, Sh.clone().lerp(E, .48), .06, .055, .012, 0, 'upper.' + s);
      cap(Sh.clone().lerp(E, .3), E, .045, .04, .006, 1, 'upper.' + s);
      cap(E, W, .038, .027, .02, 1, 'fore.' + s);
      cap(W, Pc, .026, .022, .015, 1, 'hand.' + s);
      ell(Pc, X, Z, Y, .026, .02, .046, .015, 1, 'hand.' + s);
      ell(at3(-.006, .017, -.032), X, Z, Y, .016, .018, .027, .01, 1, 'hand.' + s);
      side[s] = { S: Sh, E, W, G, X, Y, Z };
      // dedos e polegar em volta da baqueta (presos ao osso da mão)
      const m = sg > 0 ? -1 : 1, x = Z.clone().cross(Y).normalize(), hg = new THREE.Group();
      hg.position.copy(G); hg.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, Z, Y));
      const Pp = (a, b, c) => V(a * m, b, c);
      [[.03, .0094], [.01, .0098], [-.01, .0092], [-.028, .0079]].forEach(([z, fr]) => {
        const K = Pp(.034, .016, z), Mi = Pp(.031, -.013, z + .003), Tp = Pp(.006, -.017, z + .004);
        ball(K, fr * 1.08, M.skin, hg, false); rod(K, Mi, fr, M.skin, hg, fr * .95); ball(Mi, fr * .96, M.skin, hg, false);
        rod(Mi, Tp, fr * .95, M.skin, hg, fr * .85); ball(Tp, fr * .88, M.skin, hg, false);
      });
      const t0 = Pp(-.012, .02, -.024), t1 = Pp(-.016, .014, .012), t2 = Pp(-.012, .01, .038);
      rod(t0, t1, .011, M.skin, hg, .0098); ball(t1, .0098, M.skin, hg, false);
      rod(t1, t2, .0098, M.skin, hg, .0085); ball(t2, .0088, M.skin, hg, false);
      fingerGroups[s] = hg;
    });
    // pernas
    ['R', 'L'].forEach(s => {
      const sg = s === 'R' ? 1 : -1, Hp = V(sg * .095, .615, .29), K = V(sg * .15, .53, -.12), A = V(sg * .1, .15, -.05);
      bone('thigh.' + s, 'hips', Hp, K); bone('shin.' + s, 'thigh.' + s, K, A);
      chains.push({ bones: ['thigh.' + s, 'shin.' + s], cut: .12, joints: [[K, K.clone().sub(Hp).normalize().add(A.clone().sub(K).normalize()).normalize(), .055]] });
      cap(Hp, K, .078, .058, .04, 2, 'thigh.' + s); cap(K, A, .054, .043, .02, 2, 'shin.' + s);
      legs[s] = { H: Hp, K, A };
    });
    // esqueleto
    const B = { by: {}, rest, side, legs, bones: [], obst: T.filter(t => t.bone === 'hips' || (t.bone === 'spine' && t.e === 1 && t.ry > .1) || /^thigh/.test(t.bone)) };
    B.root = new THREE.Group(); scene.add(B.root);
    defs.forEach(([name, parent]) => {
      const b = new THREE.Bone(); b.name = name;
      if (parent) { b.position.copy(rest[name].head).sub(rest[parent].head); B.by[parent].add(b); }
      else { b.position.copy(rest[name].head); B.root.add(b); }
      B.by[name] = b; B.bones.push(b);
    });
    B.root.updateMatrixWorld(true);
    const boneIndex = {}; B.bones.forEach((b, i) => { boneIndex[b.name] = i; });
    const gk = S.hi ? 'hi' : 'lo', geo = S.geo && S.geo[gk] || bodyMesh(T, boneIndex, chains);   // a malha fica guardada para a próxima vez que o 3D abrir
    (S.geo = S.geo || {})[gk] = geo;
    const body = new THREE.SkinnedMesh(geo, [M.shirt, M.skin, M.jeans]);
    body.bind(new THREE.Skeleton(B.bones), new THREE.Matrix4());
    body.frustumCulled = false; body.castShadow = body.receiveShadow = true; scene.add(body);
    B.body = body;
    // cabeça (rosto, olhos, orelhas, barba, cabelo) presa ao osso da cabeça
    const hdW = new THREE.Group(); hdW.position.copy(NK).add(V(0, .148, -.03)); hdW.rotation.y = Math.PI;
    const hd = new THREE.Group(); hd.rotation.x = .2; hdW.add(hd); scene.add(hdW);
    mesh(faceGeo(0, false), M.face, hd);
    [1, -1].forEach(s => {
      const e = V(s * .0277, .0134, .0775);
      ball(e, .0122, M.eyeW, hd, false);
      ball(e.clone().add(V(0, 0, .0095)), .0066, M.iris, hd, false);
      ball(e.clone().add(V(0, 0, .0132)), .0034, M.pupil, hd, false);
      const up = mesh(new THREE.SphereGeometry(.0132, Q.s * 2, Q.s, 0, Math.PI * 2, 0, Math.PI * .42), M.skin, hd, false); up.position.copy(e); up.rotation.x = .55;
      const dn = mesh(new THREE.SphereGeometry(.0128, Q.s * 2, Q.s, 0, Math.PI * 2, Math.PI * .74, Math.PI * .26), M.skin, hd, false); dn.position.copy(e); dn.rotation.x = -.3;
      box(.03, .0065, .01, M.hair, hd, V(s * .028, .03, .091), false).rotation.z = -s * .12;
      ball(V(s * .0085, -.0345, .107), .0032, M.nostril, hd, false).scale.set(1.3, .6, 1);
      ball(V(s * .078, -.006, -.004), .03, M.skin, hd).scale.set(.3, 1, .6);
      ball(V(s * .081, -.004, -.001), .017, M.skinD, hd, false).scale.set(.28, .72, .5);
    });
    mesh(faceGeo(.006, true), M.hair, hd, false);
    ball(V(0, -.041, .106), .02, M.hair, hd, false).scale.set(1.5, .28, .4);
    mesh(hairGeo(), M.hairV, hd);
    scene.updateMatrixWorld(true);
    B.by.head.attach(hdW);
    ['R', 'L'].forEach(s => { scene.add(fingerGroups[s]); fingerGroups[s].updateMatrixWorld(true); B.by['hand.' + s].attach(fingerGroups[s]); });
    B.objs = [B.root, body];
    return B;
  }

  /* ---------- pose: o app manda quadril, giro, cabeça, mãos (pegada e referencial) e pés ---------- */
  const qWorld = o => o.getWorldQuaternion(new THREE.Quaternion());
  function setWorldQuat(b, q) { const pq = b.parent ? qWorld(b.parent) : new THREE.Quaternion(); b.quaternion.copy(pq.invert().multiply(q)); b.updateMatrixWorld(true); }
  function frameQuat(a0, b0, a1, b1) {
    const m0 = new THREE.Matrix4(), m1 = new THREE.Matrix4();
    const A0 = a0.clone().normalize(), B0 = b0.clone().sub(A0.clone().multiplyScalar(b0.dot(A0))).normalize(), C0 = A0.clone().cross(B0);
    const A1 = a1.clone().normalize(), B1 = b1.clone().sub(A1.clone().multiplyScalar(b1.dot(A1))).normalize(), C1 = A1.clone().cross(B1);
    m0.makeBasis(A0, B0, C0); m1.makeBasis(A1, B1, C1);
    return new THREE.Quaternion().setFromRotationMatrix(m1.multiply(m0.transpose()));
  }
  const swing = (a, b) => new THREE.Quaternion().setFromUnitVectors(a.clone().normalize(), b.clone().normalize());
  function ikP(S0, W, L1, L2, pole) {
    const d = W.clone().sub(S0), D = d.length(), Dc = clamp(D, .02, L1 + L2 - 1e-3), dir = d.clone().normalize();
    const a = (L1 * L1 + Dc * Dc - L2 * L2) / (2 * Dc), hgt = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    const p = pole.clone().sub(S0); p.sub(dir.clone().multiplyScalar(p.dot(dir))); if (p.lengthSq() < 1e-8) p.set(0, -1, 0); p.normalize();
    const E = S0.clone().add(dir.clone().multiplyScalar(a)).add(p.multiplyScalar(hgt));
    const Wc = D > L1 + L2 ? S0.clone().add(dir.multiplyScalar(L1 + L2 - 1e-3)) : W.clone();
    return [E, Wc];
  }
  function bend(b, d0, n0, d1, n1) { setWorldQuat(b, n1.lengthSq() > 1e-10 && n0.lengthSq() > 1e-10 ? frameQuat(d0, n0, d1, n1) : swing(d0, d1)); }
  // folga entre o braço e o corpo (barriga, peito, quadril e coxas na pose atual); negativo = afundando
  function bodyGap(B, pts) {
    let worst = 1e9;
    for (const ob of B.obstW) for (const [p, r] of pts) {
      const q = p.clone().applyMatrix4(ob.inv).add(ob.head), d = primDist(ob.t, q.x, q.y, q.z) - r;
      if (d < worst) worst = d;
    }
    return worst;
  }
  // cotovelo: gira em volta da linha ombro-ponta até o braço não entrar no corpo, o mais perto possível do lado preferido.
  // Lv = distância do cotovelo à ponta da baqueta; q leva a direção cotovelo-ponta para a direção do antebraço
  function elbowFor(B, S0, tip, L1, Lv, L2, q, pole, s) {
    const d = tip.clone().sub(S0), D = d.length(), Dc = clamp(D, .02, L1 + Lv - 1e-3), dir = d.clone().normalize();
    const a = (L1 * L1 + Dc * Dc - Lv * Lv) / (2 * Dc), hgt = Math.sqrt(Math.max(0, L1 * L1 - a * a)), c = S0.clone().addScaledVector(dir, a);
    const tipC = D > L1 + Lv ? S0.clone().addScaledVector(dir, L1 + Lv - 1e-3) : tip;
    const p = pole.clone().sub(S0); p.addScaledVector(dir, -p.dot(dir)); if (p.lengthSq() < 1e-8) p.set(0, -1, 0); p.normalize();
    const pq = dir.clone().cross(p), prev = B.phi[s] || 0;
    let best = null;
    for (let k = -18; k <= 18; k++) {
      const ph = k * .08, E = c.clone().addScaledVector(p, Math.cos(ph) * hgt).addScaledVector(pq, Math.sin(ph) * hgt);
      const fa = tipC.clone().sub(E).normalize().applyQuaternion(q), W = E.clone().addScaledVector(fa, L2);
      const pts = [[S0.clone().lerp(E, .5), .05], [S0.clone().lerp(E, .78), .047], [E, .043], [E.clone().lerp(W, .3), .04], [E.clone().lerp(W, .6), .035], [E.clone().lerp(W, .85), .03], [W, .028]];
      const g = bodyGap(B, pts), sc = Math.max(0, .012 - g) * 120 + Math.abs(ph) * .12 + Math.abs(ph - prev) * .05;
      if (!best || sc < best.sc) best = { sc, E, ph, fa };
    }
    B.phi[s] = best.ph;
    return best;
  }
  function pose(B, o) {
    const by = B.by;
    by.hips.quaternion.setFromEuler(new THREE.Euler(-(o.lean - .12), -o.yaw, 0, 'YXZ'));
    by.hips.position.copy(o.hip);
    by.spine.quaternion.identity();
    by.head.quaternion.setFromEuler(new THREE.Euler(-(o.bob || 0) * .05, (o.head ? o.head[1] : 0) * .6, o.head ? o.head[2] : 0));
    B.root.updateMatrixWorld(true);
    // pernas primeiro: as coxas entram na conta da folga dos braços
    ['R', 'L'].forEach(s => {
      const sg = s === 'R' ? 1 : -1, f = o.feet[s], r = B.legs[s];
      const Hp = by['thigh.' + s].getWorldPosition(V());
      const [K, A] = ikP(Hp, f.ank, r.K.distanceTo(r.H), r.A.distanceTo(r.K), Hp.clone().add(V(sg * .12, .4, -1)));
      const t0 = r.K.clone().sub(r.H), s0 = r.A.clone().sub(r.K), t1 = K.clone().sub(Hp), s1 = A.clone().sub(K);
      const n0 = t0.clone().cross(s0), n1 = t1.clone().cross(s1);
      bend(by['thigh.' + s], t0, n0, t1, n1);
      bend(by['shin.' + s], s0, n0, s1, n1);
    });
    B.root.updateMatrixWorld(true);
    B.phi = B.phi || {};
    B.obstW = B.obst.map(t => ({ t, inv: by[t.bone].matrixWorld.clone().invert(), head: B.rest[t.bone].head }));
    const out = {};
    ['R', 'L'].forEach(s => {
      const sg = s === 'R' ? 1 : -1, R0 = B.side[s], h = o.hands[s];
      const S0 = by['upper.' + s].getWorldPosition(V()), L1 = R0.E.distanceTo(R0.S), L2 = R0.W.distanceTo(R0.E);
      const lift = h.lift || 0, bendA = BEND0 - clamp(lift / .2, 0, 1.3) * rad(30), pole = S0.clone().add(V(sg * .7, -.62, .3));
      // ponta da baqueta no alvo: antebraço, mão e baqueta formam quase uma linha só a partir do cotovelo
      const tipT = h.tip || h.W.clone().addScaledVector(h.Y, LS);
      let fa = tipT.clone().sub(S0).normalize(), E, Wc, fr;
      for (let it = 0; it < 3; it++) {
        fr = stickFrame(fa, bendA, sg);
        const v = gripOf(V(), fr).addScaledVector(fa, L2).addScaledVector(fr.Y, LS), q = new THREE.Quaternion().setFromUnitVectors(v.clone().normalize(), fa);
        const r = elbowFor(B, S0, tipT, L1, v.length(), L2, q, pole, s);
        E = r.E; fa = r.fa;
      }
      fr = stickFrame(fa, bendA, sg); Wc = E.clone().addScaledVector(fa, L2);
      const u0 = R0.E.clone().sub(R0.S), f0 = R0.W.clone().sub(R0.E), u1 = E.clone().sub(S0), f1 = Wc.clone().sub(E);
      const n0 = u0.clone().cross(f0), n1 = u1.clone().cross(f1);
      bend(by['upper.' + s], u0, n0, u1, n1);
      const qs = n1.lengthSq() > 1e-10 ? frameQuat(f0, n0, f1, n1) : swing(f0, f1), qf = frameQuat(f0, R0.Z, f1, fr.Z);
      setWorldQuat(by['fore.' + s], qs.clone().slerp(qf, .25));
      setWorldQuat(by['foreT.' + s], qs.clone().slerp(qf, .75));
      setWorldQuat(by['hand.' + s], frameQuat(R0.Y, R0.Z, fr.Y, fr.Z));
      const grip = by['hand.' + s].localToWorld(R0.G.clone().sub(R0.W));
      out[s] = { wristPos: Wc, elbow: E, grip, X: fr.X, Y: fr.Y, Z: fr.Z };
      const stick = o.sticks && o.sticks[s];
      if (stick) { stick.position.copy(grip).addScaledVector(fr.Y, LS - .322); stick.quaternion.setFromUnitVectors(UP, fr.Y); }
    });
    return out;
  }

  window.KitNovo = { studio, buildKit, buildDrummer, pose, quality(alta) { S.hi = alta !== false; }, gap: bodyGap };
})();
/* Baterista 3D — Bateria Score
   Bateria, baterista e estúdio do visualizador "Bateria 3D" (KitNovo, no começo deste arquivo): kit com medidas reais,
   aros die cast, pratos martelados, splash, china, 3º ataque e cowbell no aro do bumbo; baterista numa malha só com esqueleto;
   estúdio escuro com base giratória. Toca a linha do tempo da partitura: mãos, baquetas, pés, pratos e peles reagem a cada nota.
   O motor antigo (sala de madeira, kit âmbar, corpo MakeHuman) continua abaixo como reserva, caso o KitNovo falte.
   Precisa de THREE (r149) carregado antes. API: Drummer3D.mount(el), .follow(fn), .setHits(hits), .setCamera(id), .renderAt(t), .unmount() */
(function () {
  'use strict';
  const T = () => window.THREE;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const smooth = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

  /* ---------- texturas desenhadas em canvas ---------- */
  function canvasTex(w, h, draw, repeat) {
    const THREE = T(); const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    return t;
  }
  function rnd(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  const texShell = (dark = false) => canvasTex(1024, 512, (g, w, h) => {   // burst: preto em cima, nogueira com veio de raiz (burl) embaixo
    const r = rnd(dark ? 17 : 7); g.fillStyle = '#7a4a24'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) {   // nós e redemoinhos do burl
      const x = r() * w, y = r() * h, rr = 4 + r() * 22; const gr = g.createRadialGradient(x, y, 0, x, y, rr);
      const c = r() < 0.5 ? [120, 74, 38] : [70, 40, 20]; gr.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},0.55)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
      if (r() < 0.35) { g.strokeStyle = `rgba(${40 + r() * 40},${22 + r() * 20},${10},0.35)`; g.lineWidth = 0.8; g.beginPath(); g.ellipse(x, y, rr * 0.9, rr * 0.5, r() * 3, 0, 6.28); g.stroke(); }
    }
    g.globalAlpha = 0.25; for (let i = 0; i < 160; i++) { g.strokeStyle = r() < 0.5 ? '#2a1408' : '#a87040'; g.lineWidth = 0.6 + r(); g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y);
      for (let k = 0; k < 8; k++) { x += 20 + r() * 30; y += (r() - 0.5) * 24; g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1;
    const fade = g.createLinearGradient(0, 0, 0, h);   // degradê preto -> madeira
    if (dark) { fade.addColorStop(0, 'rgba(8,8,9,1)'); fade.addColorStop(1, 'rgba(8,8,9,0.92)'); }
    else { fade.addColorStop(0, 'rgba(6,5,5,1)'); fade.addColorStop(0.16, 'rgba(8,6,5,0.9)'); fade.addColorStop(0.42, 'rgba(20,12,6,0.2)'); fade.addColorStop(1, 'rgba(20,12,6,0)'); }
    g.fillStyle = fade; g.fillRect(0, 0, w, h);
  });
  const texHead = () => canvasTex(256, 256, (g, w, h) => {   // pele porosa branca
    g.fillStyle = '#ece6d6'; g.fillRect(0, 0, w, h); const r = rnd(3);
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${150 + r() * 60},${140 + r() * 50},${120 + r() * 40},${r() * 0.12})`; g.fillRect(r() * w, r() * h, 2, 2); }
    const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(120,100,80,0.18)'); gr.addColorStop(0.35, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(60,50,40,0.25)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  const texHeadBump = () => canvasTex(256, 256, (g, w, h) => {   // marcas de baqueta no centro da pele
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); const r = rnd(8);
    for (let i = 0; i < 700; i++) { const a = r() * 6.28, d = Math.abs(r() + r() - 1) * w * 0.18; g.fillStyle = `rgba(60,60,60,${0.15 + r() * 0.3})`; g.beginPath(); g.arc(w / 2 + Math.cos(a) * d, h / 2 + 18 + Math.sin(a) * d * 0.8, 1 + r() * 2.5, 0, 7); g.fill(); }
  });
  const texCymbal = () => canvasTex(64, 512, (g, w, h) => {   // sulcos de torno (ao longo do perfil)
    for (let y = 0; y < h; y++) { const k = 0.82 + 0.18 * Math.sin(y * 1.7) * Math.sin(y * 0.13); g.fillStyle = `rgb(${Math.round(205 * k)},${Math.round(160 * k)},${Math.round(78 * k)})`; g.fillRect(0, y, w, 1); }
  });
  const texWall = () => canvasTex(512, 512, (g, w, h) => {   // painéis de madeira escura
    const r = rnd(11); for (let x = 0; x < w; x += 64) { const b = 38 + r() * 16; g.fillStyle = `rgb(${b + 22},${b * 0.62},${b * 0.38})`; g.fillRect(x, 0, 64, h);
      g.globalAlpha = 0.18; for (let i = 0; i < 26; i++) { g.strokeStyle = r() < 0.5 ? '#150904' : '#7a4a28'; g.beginPath(); const xx = x + r() * 64; g.moveTo(xx, 0); g.bezierCurveTo(xx + 6, h * 0.3, xx - 6, h * 0.6, xx + 3, h); g.stroke(); }
      g.globalAlpha = 1; g.fillStyle = '#120804'; g.fillRect(x, 0, 2, h); }
  }, [3, 1]);
  const texFloor = () => canvasTex(512, 512, (g, w, h) => {
    const r = rnd(5); for (let y = 0; y < h; y += 32) { const b = 60 + r() * 25; g.fillStyle = `rgb(${b + 30},${b * 0.7},${b * 0.45})`; g.fillRect(0, y, w, 32); g.fillStyle = '#1c0f07'; g.fillRect(0, y, w, 1.5); }
  }, [4, 4]);
  const texRug = () => canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#3b1714'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7d3a24'; g.lineWidth = 14; g.strokeRect(24, 24, w - 48, h - 48);
    g.strokeStyle = '#b5874a'; g.lineWidth = 4; g.strokeRect(52, 52, w - 104, h - 104); const r = rnd(9);
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.15})`; g.fillRect(r() * w, r() * h, 2, 2); }
    g.fillStyle = '#5e2a1c'; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { g.beginPath(); g.arc(110 + i * 58, 110 + j * 58, 10, 0, 7); g.fill(); }
  });
  const texShirt = () => canvasTex(256, 256, (g, w, h) => {   // camisa escura com estampa miúda clara
    g.fillStyle = '#17181c'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(205,205,210,0.55)';
    for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? 8 : 0; x < w; x += 16) { g.save(); g.translate(x + 4, y + 4); g.rotate(0.785); g.fillRect(-2, -2, 4, 4); g.restore(); }
  }, [3, 3]);
  const texJeans = () => canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#2d3c58'; g.fillRect(0, 0, w, h); const r = rnd(2);
    for (let i = 0; i < 1600; i++) { g.fillStyle = r() < 0.5 ? 'rgba(160,180,210,0.12)' : 'rgba(10,15,30,0.2)'; g.fillRect(r() * w, r() * h, 3, 1); }
  }, [2, 4]);
  const texFace = () => canvasTex(512, 256, (g, w, h) => {   // esfera da cabeça: rosto na frente (u = 0.75 olha para -z)
    g.fillStyle = '#d9a283'; g.fillRect(0, 0, w, h);
    const cx = w * 0.75;   // centro do rosto
    const st = g.createLinearGradient(0, h * 0.58, 0, h * 0.9); st.addColorStop(0, 'rgba(70,52,45,0)'); st.addColorStop(0.35, 'rgba(70,52,45,0.45)'); st.addColorStop(1, 'rgba(60,45,40,0.55)');
    g.fillStyle = st; g.beginPath(); g.ellipse(cx, h * 0.74, w * 0.13, h * 0.2, 0, 0, 7); g.fill();          // barba por fazer
    g.fillStyle = '#2a1a14'; [-1, 1].forEach(s => { g.beginPath(); g.ellipse(cx + s * w * 0.045, h * 0.47, 7, 5, 0, 0, 7); g.fill();   // olhos
      g.fillRect(cx + s * w * 0.045 - 16, h * 0.4, 32, 6); });                                                                        // sobrancelhas
    g.fillStyle = '#b5826a'; g.beginPath(); g.ellipse(cx, h * 0.73, 22, 5, 0, 0, 7); g.fill();                                         // boca
    g.fillStyle = 'rgba(160,110,90,0.5)'; g.beginPath(); g.ellipse(cx, h * 0.6, 9, 16, 0, 0, 7); g.fill();                            // nariz
  });
  const texFrame = seed => canvasTex(256, 192, (g, w, h) => {   // quadro na parede: foto antiga abstrata em tons quentes
    const r = rnd(seed); g.fillStyle = '#1a120c'; g.fillRect(0, 0, w, h); const gr = g.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, `hsl(${25 + r() * 20},35%,${30 + r() * 20}%)`); gr.addColorStop(1, `hsl(${20 + r() * 15},30%,${12 + r() * 10}%)`); g.fillStyle = gr; g.fillRect(18, 18, w - 36, h - 36);
    for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(${200 + r() * 55},${170 + r() * 50},${120 + r() * 50},${0.15 + r() * 0.25})`; g.beginPath(); g.ellipse(30 + r() * (w - 60), 30 + r() * (h - 60), 10 + r() * 40, 10 + r() * 30, r() * 3, 0, 7); g.fill(); }
    g.strokeStyle = '#c9a25a'; g.lineWidth = 3; g.strokeRect(14, 14, w - 28, h - 28);
  });

  /* ---------- geometria auxiliar ---------- */
  const V = (x, y, z) => new (T().Vector3)(x, y, z);
  function cyl(rt, rb, h, mat, seg = 32, open = false) { return new (T().Mesh)(new (T().CylinderGeometry)(rt, rb, h, seg, 1, open), mat); }
  function limb(mat, r0, r1) {   // cilindro unitário (altura 1, de y=0 a y=1) com tampas esféricas, esticado entre dois pontos
    const THREE = T(); const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, 1, 16, 1, true), mat); c.position.y = 0.5; g.add(c);
    const s0 = new THREE.Mesh(new THREE.SphereGeometry(r0, 16, 12), mat); const s1 = new THREE.Mesh(new THREE.SphereGeometry(r1, 16, 12), mat); s1.position.y = 1; g.add(s0, s1);
    g.userData = { c, s1, r0, r1 }; g.traverse(o => { o.castShadow = true; }); return g;
  }
  const _up = () => V(0, 1, 0);
  function place(limbG, a, b) {   // estica o membro de a até b
    const THREE = T(); const d = b.clone().sub(a); const L = Math.max(1e-4, d.length());
    limbG.position.copy(a); limbG.quaternion.setFromUnitVectors(_up(), d.multiplyScalar(1 / L));
    const u = limbG.userData; u.c.scale.set(1, L, 1); u.c.position.y = L / 2; u.s1.position.y = L;
  }
  function ik(S, W, L1, L2, pole) {   // cotovelo/joelho a partir do ombro/quadril S e do punho/tornozelo W
    const d = W.clone().sub(S); let D = d.length(); const Dc = clamp(D, 0.02, L1 + L2 - 1e-3);
    const dir = d.clone().normalize(); const a = (L1 * L1 + Dc * Dc - L2 * L2) / (2 * Dc); const hgt = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    const p = pole.clone().sub(S); p.sub(dir.clone().multiplyScalar(p.dot(dir))); if (p.lengthSq() < 1e-8) p.set(0, -1, 0); p.normalize();
    const E = S.clone().add(dir.clone().multiplyScalar(a)).add(p.multiplyScalar(hgt));
    const Wc = D > L1 + L2 ? S.clone().add(dir.multiplyScalar(L1 + L2 - 1e-3)) : W.clone();
    return [E, Wc];
  }

  /* ---------- a bateria ---------- */
  const DRUMMER = V0 => V0; // marcador
  function faceDrummer(g, tilt) { const dx = 0 - g.position.x, dz = 0.3 - g.position.z; g.rotation.order = 'YXZ'; g.rotation.y = Math.atan2(dx, dz); g.rotation.x = tilt; }

  function buildKit(scene, M) {
    const THREE = T(); const P = {};
    const shellMat = new THREE.MeshPhysicalMaterial({ map: texShell(), roughness: 0.35, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.06 });   // verniz
    const headMat = new THREE.MeshStandardMaterial({ map: texHead(), roughness: 0.78, bumpMap: texHeadBump(), bumpScale: 0.0015 });
    const chrome = M.chrome, blackHead = new THREE.MeshStandardMaterial({ color: 0x101011, roughness: 0.45 });
    const snareMat = new THREE.MeshPhysicalMaterial({ map: texShell(true), roughness: 0.3, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 });
    function drum(name, pos, r, d, tilt, opts = {}) {
      const g = new THREE.Group(); g.position.set(...pos); faceDrummer(g, tilt);
      const body = new THREE.Group(); g.add(body);
      const shell = cyl(r, r, d, opts.shell || shellMat, 48, true); shell.rotation.y = Math.PI / 2; shell.castShadow = shell.receiveShadow = true; body.add(shell);
      const top = new THREE.Mesh(new THREE.CircleGeometry(r * 0.985, 48), headMat); top.rotation.x = -Math.PI / 2; top.position.y = d / 2 + 0.004; top.receiveShadow = true; body.add(top);
      const bot = new THREE.Mesh(new THREE.CircleGeometry(r * 0.985, 48), opts.reso || headMat); bot.rotation.x = Math.PI / 2; bot.position.y = -d / 2 - 0.004; body.add(bot);
      [d / 2, -d / 2].forEach(y => { const h = new THREE.Mesh(new THREE.TorusGeometry(r + 0.004, 0.006, 8, 56), chrome); h.rotation.x = Math.PI / 2; h.position.y = y; h.castShadow = true; body.add(h); });
      const nl = Math.max(6, Math.round(r * 50)); for (let i = 0; i < nl; i++) {   // canoas
        const a = (i / nl) * Math.PI * 2; const lug = new THREE.Mesh(new THREE.BoxGeometry(0.012, Math.min(0.06, d * 0.45), 0.016), chrome);
        lug.position.set(Math.cos(a) * (r + 0.008), 0, Math.sin(a) * (r + 0.008)); lug.rotation.y = -a; body.add(lug);
        const rod = cyl(0.0025, 0.0025, d * 0.9, chrome, 6); rod.position.set(Math.cos(a) * (r + 0.012), 0, Math.sin(a) * (r + 0.012)); body.add(rod);
      }
      scene.add(g); g.updateMatrixWorld(true);
      const strike = g.localToWorld(V(0, d / 2 + 0.004, r * 0.25)); const normal = V(0, 1, 0).applyQuaternion(g.quaternion);
      P[name] = { g, body, strike, normal, r, d, kind: 'drum', hit: -9, amp: 0 };
      return P[name];
    }
    function stand(x, z, h, legs = 3) {
      const g = new THREE.Group(); const tube = cyl(0.011, 0.013, h, chrome, 10); tube.position.set(x, h / 2, z); g.add(tube);
      for (let i = 0; i < legs; i++) { const a = i / legs * Math.PI * 2 + 0.5; const ca = Math.cos(a), sa = Math.sin(a);
        [-0.012, 0.012].forEach(o => { const L = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.34, 6), chrome); L.position.set(x + ca * 0.14 - sa * o, 0.1, z + sa * 0.14 + ca * o); L.rotation.set(sa * 1.0, 0, -ca * 1.0); g.add(L); });   // pernas de reforço duplo
        const foot = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8 })); foot.scale.set(1, 0.6, 1.6); foot.position.set(x + ca * 0.27, 0.01, z + sa * 0.27); foot.rotation.y = -a; g.add(foot);
        const br = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.16, 6), chrome); br.position.set(x + ca * 0.07, 0.17, z + sa * 0.07); br.rotation.set(sa * 1.2, 0, -ca * 1.2); g.add(br); }
      const clamp1 = cyl(0.018, 0.018, 0.03, M.dark, 12); clamp1.position.set(x, 0.3, z); g.add(clamp1);
      g.traverse(o => { o.castShadow = true; }); scene.add(g); return g;
    }
    // bumbo
    const bd = new THREE.Group(); bd.position.set(0.08, 0.27, -0.62); scene.add(bd);
    const bshell = cyl(0.255, 0.255, 0.4, shellMat, 56, true); bshell.rotation.x = Math.PI / 2; bshell.castShadow = bshell.receiveShadow = true; bd.add(bshell);
    const bhead = new THREE.Mesh(new THREE.CircleGeometry(0.252, 56), headMat); bhead.position.z = 0.201; bd.add(bhead);
    const breso = new THREE.Mesh(new THREE.CircleGeometry(0.252, 56), blackHead); breso.position.z = -0.201; breso.rotation.y = Math.PI; bd.add(breso);
    const port = new THREE.Mesh(new THREE.CircleGeometry(0.05, 32), new THREE.MeshBasicMaterial({ color: 0x020202 })); port.position.set(-0.11, -0.1, -0.203); port.rotation.y = Math.PI; bd.add(port);   // furo da pele de resposta
    const portRing = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.004, 8, 32), chrome); portRing.position.copy(port.position); bd.add(portRing);
    [0.2, -0.2].forEach(z => { const h = new THREE.Mesh(new THREE.TorusGeometry(0.262, 0.016, 10, 64), new THREE.MeshPhysicalMaterial({ color: 0x0b0b0c, roughness: 0.25, clearcoat: 1 })); h.position.z = z; h.castShadow = true; bd.add(h);
      const inl = new THREE.Mesh(new THREE.TorusGeometry(0.262, 0.004, 6, 64), chrome); inl.position.z = z; inl.scale.setScalar(1.055); bd.add(inl); });
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; [0.12, -0.12].forEach(z => { const lug = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.08), chrome); lug.position.set(Math.cos(a) * 0.262, Math.sin(a) * 0.262, z); bd.add(lug); }); }
    [-1, 1].forEach(s => { const sp = cyl(0.008, 0.008, 0.36, chrome, 8); sp.position.set(s * 0.27, -0.12, -0.5 + 0.62); sp.rotation.z = s * 0.7; bd.add(sp); });
    P.bass = { g: bd, body: bd, head: bhead, kind: 'bass', hit: -9, amp: 0 };
    // pedal do bumbo
    const ped = new THREE.Group(); scene.add(ped);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.012, 0.34), M.dark); base.position.set(0.14, 0.006, -0.2); ped.add(base);
    const post = cyl(0.01, 0.01, 0.24, M.dark, 8); post.position.set(0.14, 0.12, -0.38); ped.add(post);
    const board = new THREE.Group(); board.position.set(0.14, 0.03, -0.03); ped.add(board);
    const bplate = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.012, 0.27), M.metal); bplate.position.z = -0.135; board.add(bplate);
    const beater = new THREE.Group(); beater.position.set(0.14, 0.235, -0.38); ped.add(beater);
    const shaft = cyl(0.0045, 0.0045, 0.2, chrome, 8); shaft.position.y = 0.1; beater.add(shaft);
    const felt = cyl(0.03, 0.03, 0.045, new THREE.MeshStandardMaterial({ color: 0xe8e4da, roughness: 0.95 }), 20); felt.rotation.z = Math.PI / 2; felt.position.y = 0.19; beater.add(felt);
    ped.traverse(o => { o.castShadow = true; });
    const slave = new THREE.Group(); scene.add(slave);
    const sb = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.012, 0.27), M.metal); sb.position.set(-0.24, 0.055, -0.15); sb.rotation.x = 0.36; slave.add(sb);
    const sbase = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.012, 0.3), M.dark); sbase.position.set(-0.24, 0.006, -0.17); slave.add(sbase);
    const shaftD = cyl(0.007, 0.007, 0.3, chrome, 8); shaftD.rotation.z = Math.PI / 2; shaftD.position.set(-0.09, 0.2, -0.3); slave.add(shaftD);
    const beater2 = new THREE.Group(); beater2.position.set(0.04, 0.235, -0.38); slave.add(beater2); const sh2 = cyl(0.0045, 0.0045, 0.2, chrome, 8); sh2.position.y = 0.1; beater2.add(sh2);
    const f2 = cyl(0.03, 0.03, 0.045, new THREE.MeshStandardMaterial({ color: 0xe8e4da, roughness: 0.95 }), 20); f2.rotation.z = Math.PI / 2; f2.position.y = 0.19; beater2.add(f2); beater2.rotation.x = 0.55;
    slave.traverse(o => { o.castShadow = true; });
    P.pedal = { board, beater };
    // caixa, tons e surdos
    drum('snare', [-0.15, 0.62, -0.19], 0.178, 0.14, 0.1, { shell: snareMat });
    stand(-0.15, -0.19, 0.55);
    drum('tom1', [-0.04, 0.86, -0.52], 0.127, 0.2, 0.42);
    drum('tom2', [0.25, 0.85, -0.49], 0.152, 0.22, 0.38);
    const ft = drum('floorTom', [0.5, 0.5, -0.1], 0.178, 0.36, 0.04);
    const ft2 = drum('floorTom2', [0.66, 0.48, 0.24], 0.2, 0.38, 0.02);
    [ft, ft2].forEach(p => { for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.3; const L = cyl(0.007, 0.007, 0.36, chrome, 6); L.position.set(p.g.position.x + Math.cos(a) * (p.r + 0.03), 0.17, p.g.position.z + Math.sin(a) * (p.r + 0.03)); scene.add(L); } });
    const tomArm = cyl(0.012, 0.012, 0.32, chrome, 8); tomArm.position.set(0.1, 0.62, -0.6); scene.add(tomArm);
    // pratos
    const cymTex = texCymbal(); const cymMat = new THREE.MeshPhysicalMaterial({ map: cymTex, bumpMap: cymTex, bumpScale: 0.0008, metalness: 1, roughness: 0.24, side: THREE.DoubleSide, color: 0xfff1d6, clearcoat: 0.25, clearcoatRoughness: 0.2 });
    function cymbal(name, pos, r, tilt, standH, opts = {}) {
      const g = new THREE.Group(); g.position.set(...pos); faceDrummer(g, tilt); scene.add(g);
      const wob = new THREE.Group(); g.add(wob);
      const prof = []; const bell = r * 0.22; prof.push(new THREE.Vector2(0.006, 0.035 * (r / 0.25)));
      for (let i = 0; i <= 6; i++) { const a = i / 6; prof.push(new THREE.Vector2(0.006 + bell * a, (0.035 - 0.022 * Math.sin(a * Math.PI / 2)) * (r / 0.25))); }
      for (let i = 1; i <= 12; i++) { const a = i / 12; prof.push(new THREE.Vector2(bell + (r - bell) * a, 0.013 * (r / 0.25) * (1 - a) - 0.002 * a)); }
      let mat = cymMat;
      if (opts.holes) { mat = cymMat.clone(); mat.alphaMap = canvasTex(512, 256, (gg, w, h) => { gg.fillStyle = '#fff'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#000';
        for (let k = 0; k < 6; k++) { gg.beginPath(); gg.ellipse((k + 0.5) / 6 * w, h * 0.42, w * 0.022, h * 0.1, 0, 0, 7); gg.fill(); } }); mat.alphaTest = 0.5; mat.alphaMap.encoding = THREE.LinearEncoding; }
      const mesh = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), mat); mesh.castShadow = true; mesh.receiveShadow = true; wob.add(mesh);
      if (standH) {   // estante girafa: o pé fica para fora e um braço inclinado leva até o prato
        const out = V(pos[0] - 0.05, 0, pos[2] - 0.3).normalize(); const sx = pos[0] + out.x * 0.26, sz = pos[2] + out.z * 0.26; const top = pos[1] - 0.24;
        const s = stand(sx, sz, top); P[name + '_stand'] = s; const a0 = V(sx, top, sz), a1 = V(pos[0], pos[1] - 0.05, pos[2]);
        const arm = cyl(0.009, 0.009, a0.distanceTo(a1), chrome, 8); arm.position.copy(a0.clone().add(a1).multiplyScalar(0.5)); arm.quaternion.setFromUnitVectors(V(0, 1, 0), a1.clone().sub(a0).normalize()); arm.castShadow = true; scene.add(arm);
        const tilt = cyl(0.016, 0.016, 0.035, M.dark, 12); tilt.position.copy(a0); scene.add(tilt); const nut = cyl(0.012, 0.012, 0.02, M.dark, 10); nut.position.set(pos[0], pos[1] + 0.04 * (r / 0.25), pos[2]); scene.add(nut);
        const felt = cyl(0.018, 0.018, 0.012, new THREE.MeshStandardMaterial({ color: 0x6b1a1a, roughness: 0.9 }), 12); felt.position.set(pos[0], pos[1] + 0.025 * (r / 0.25) + 0.012, pos[2]); scene.add(felt); }
      g.updateMatrixWorld(true);
      const sp = opts.strike || [0, 0.012, r * 0.62];
      P[name] = { g, wob, strike: g.localToWorld(V(...sp)), bell: g.localToWorld(V(0, 0.035 * (r / 0.25), 0.02)), normal: V(0, 1, 0).applyQuaternion(g.quaternion), r, kind: 'cym', hit: -9, amp: 0, ax: Math.random() * 6 };
      return P[name];
    }
    cymbal('ride', [0.6, 0.98, -0.46], 0.27, 0.22, 0.7);
    cymbal('crash', [-0.42, 1.24, -0.62], 0.205, 0.36, 0.9);
    cymbal('crash2', [0.24, 1.32, -0.84], 0.23, 0.4, 1.0, { strike: [0, 0.012, 0.21], holes: true });
    cymbal('splash', [-0.02, 1.13, -0.8], 0.127, 0.35, 0.95, { strike: [0, 0.012, 0.11] });
    // chimbal (prato de cima sobe/desce)
    const hh = new THREE.Group(); hh.position.set(-0.46, 0.0, -0.17); scene.add(hh);
    const hhStand = cyl(0.012, 0.014, 0.86, chrome, 10); hhStand.position.y = 0.43; hh.add(hhStand);
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.9; const L = cyl(0.007, 0.007, 0.32, chrome, 6); L.position.set(Math.cos(a) * 0.13, 0.1, Math.sin(a) * 0.13); L.rotation.set(Math.sin(a) * 1.0, 0, -Math.cos(a) * 1.0); hh.add(L); }
    const hhPedal = new THREE.Group(); hhPedal.position.set(0.04, 0.03, 0.15); hh.add(hhPedal);
    const hp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.012, 0.26), M.metal); hp.position.z = -0.13; hhPedal.add(hp);
    const prof = []; for (let i = 0; i <= 14; i++) { const a = i / 14; const r = 0.006 + 0.174 * a; prof.push(new THREE.Vector2(r, a < 0.25 ? 0.02 - 0.06 * a : 0.006 * (1 - a))); }
    const lower = new THREE.Mesh(new THREE.LatheGeometry(prof, 56), cymMat); lower.position.y = 0.86; lower.rotation.x = Math.PI; lower.position.y = 0.87; hh.add(lower);
    const upper = new THREE.Group(); upper.position.y = 0.885; hh.add(upper); const um = new THREE.Mesh(new THREE.LatheGeometry(prof, 56), cymMat); upper.add(um);
    const rodH = cyl(0.004, 0.004, 0.2, chrome, 6); rodH.position.y = 0.1; upper.add(rodH); hh.traverse(o => { o.castShadow = true; });
    hh.updateMatrixWorld(true);
    P.hat = { g: hh, upper, pedal: hhPedal, strike: hh.localToWorld(V(0.04, 0.9, 0.08)), normal: V(0, 1, 0), kind: 'hat', hit: -9, amp: 0, open: 0 };
    // cowbell (na haste do bumbo, perto da condução)
    const cb = new THREE.Group(); cb.position.set(0.36, 0.74, -0.66); cb.rotation.set(-0.5, -0.3, 0); scene.add(cb);
    const cbm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.13), new THREE.MeshStandardMaterial({ color: 0x2a2a2a, metalness: 0.6, roughness: 0.45 })); cbm.castShadow = true; cb.add(cbm);
    cb.updateMatrixWorld(true); P.cowbell = { g: cb, body: cb, strike: cb.localToWorld(V(0, 0.03, 0.04)), normal: V(0, 1, 0), kind: 'drum', hit: -9, amp: 0 };
    return P;
  }

  /* ---------- o baterista (corpo detalhado) ---------- */
  function lathe(mat, prof, seg = 24, open = false) {   // membro com forma (perfil [t, raio], t de 0 a 1 ao longo do comprimento)
    const THREE = T(); const pts = prof.map(([t, r]) => new THREE.Vector2(r, t));
    if (!open) { pts.unshift(new THREE.Vector2(0.0001, prof[0][0] - 0.0001)); pts.push(new THREE.Vector2(0.0001, prof[prof.length - 1][0] + 0.0001)); }
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, seg), mat); m.castShadow = true; m.userData.lathe = true; return m;
  }
  function placeL(m, a, b, frac = 1) {   // estica um membro (lathe) de a até b; frac = parte do comprimento (manga)
    const d = b.clone().sub(a); const L = Math.max(1e-4, d.length()); m.position.copy(a); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.multiplyScalar(1 / L)); m.scale.set(1, L * frac, 1);
  }
  const sph = (mat, r, sx = 1, sy = 1, sz = 1, seg = 20) => { const m = new (T().Mesh)(new (T().SphereGeometry)(r, seg, Math.max(8, seg * 0.7 | 0)), mat); m.scale.set(sx, sy, sz); m.castShadow = true; return m; };
  function seg2(group, mat, a, b, r0, r1) {   // pedaço de dedo: cilindro afinando entre dois pontos + articulação
    const THREE = T(); const d = b.clone().sub(a); const L = d.length();
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, L, 12, 1, true), mat); c.position.copy(a.clone().add(b).multiplyScalar(0.5)); c.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    const j = sph(mat, r0, 1, 1, 1, 12); j.position.copy(a); group.add(c, j); c.castShadow = true; return c;
  }
  const J = (deg, r, y) => V(Math.cos(deg * Math.PI / 180) * r, y, Math.sin(deg * Math.PI / 180) * r);

  // mão direita segurando a baqueta (empunhadura paralela, "americana"): origem no fulcro, +Y = baqueta para a ponta,
  // +Z = costas da mão, +X = lado do dedo mínimo. A esquerda usa a mesma mão espelhada.
  const HAND = {
    wrist: [0.006, -0.105, 0.03],
    fingers: [   // nós (juntas) de cada dedo: falange proximal, média, distal e ponta; raio de cada parte
      { k: J(62, 0.031, 0.008), p: J(0, 0.0225, 0.016), d: J(-70, 0.019, 0.02), t: J(-122, 0.0172, 0.021), r: [0.0098, 0.0091, 0.0084, 0.0076] },
      { k: J(66, 0.033, -0.009), p: J(2, 0.0245, -0.007), d: J(-68, 0.0195, -0.005), t: J(-120, 0.0175, -0.004), r: [0.0102, 0.0095, 0.0087, 0.0079] },
      { k: J(70, 0.032, -0.028), p: J(6, 0.0235, -0.027), d: J(-62, 0.019, -0.026), t: J(-112, 0.017, -0.026), r: [0.0095, 0.0089, 0.0082, 0.0074] },
      { k: J(74, 0.029, -0.046), p: J(12, 0.0215, -0.046), d: J(-52, 0.0175, -0.046), t: J(-98, 0.016, -0.046), r: [0.0086, 0.008, 0.0074, 0.0067] }
    ],
    thumb: [V(-0.02, -0.07, 0.026), V(-0.027, -0.038, 0.017), V(-0.02, -0.008, 0.012), V(-0.0152, 0.017, 0.0095)], thumbR: [0.013, 0.0115, 0.0106, 0.0096]
  };
  function buildHand(skin, nail) {
    const THREE = T(); const g = new THREE.Group(); g.matrixAutoUpdate = false;
    const palm = sph(skin, 1, 0.037, 0.058, 0.017, 28); palm.position.set(0.012, -0.042, 0.031); palm.rotation.x = -0.12; g.add(palm);
    const back = sph(skin, 1, 0.03, 0.042, 0.009, 24); back.position.set(0.016, -0.03, 0.038); g.add(back);         // dorso da mão (volume dos metacarpos)
    const thenar = sph(skin, 1, 0.017, 0.03, 0.015, 20); thenar.position.set(-0.017, -0.055, 0.021); g.add(thenar);  // músculo do polegar
    const heel = sph(skin, 1, 0.02, 0.026, 0.016, 18); heel.position.set(0.03, -0.075, 0.02); g.add(heel);           // base do lado do mínimo
    const wristBall = sph(skin, 1, 0.028, 0.022, 0.02, 18); wristBall.position.set(...HAND.wrist); g.add(wristBall);
    HAND.fingers.forEach(f => {
      const kn = sph(skin, f.r[0] * 1.15, 1, 1, 1, 14); kn.position.copy(f.k); g.add(kn);
      seg2(g, skin, f.k, f.p, f.r[0], f.r[1]); seg2(g, skin, f.p, f.d, f.r[1], f.r[2]); seg2(g, skin, f.d, f.t, f.r[2], f.r[3]);
      const tip = sph(skin, f.r[3], 1, 1, 1, 12); tip.position.copy(f.t); g.add(tip);
      // unha: no lado de fora da ponta (direção radial a partir da baqueta)
      const out = V(f.t.x, 0, f.t.z).normalize(); const n = sph(nail, 0.0062, 1, 0.55, 1.25, 10); n.position.copy(f.t).add(out.clone().multiplyScalar(f.r[3] * 0.72)).add(V(0, -0.003, 0));
      n.quaternion.setFromUnitVectors(V(0, 1, 0), out); g.add(n);
    });
    const th = HAND.thumb, tr = HAND.thumbR;
    for (let i = 0; i < 3; i++) seg2(g, skin, th[i], th[i + 1], tr[i], tr[i + 1]);
    const tt = sph(skin, tr[3], 1, 1.1, 1, 12); tt.position.copy(th[3]); g.add(tt);
    const tn = sph(nail, 0.0068, 1.05, 0.5, 1.35, 10); tn.position.copy(th[3]).add(V(-0.006, -0.004, 0.0065)); tn.quaternion.setFromUnitVectors(V(0, 1, 0), V(-0.6, 0, 0.8).normalize()); g.add(tn);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return g;
  }

  // cabeça: esfera esculpida (maxilar, queixo, maçãs do rosto, testa, órbitas), olhos, nariz, boca, sobrancelhas, barba por fazer, cabelo curto
  function sculptHead(geo, R, grow = 0) {
    const p = geo.attributes.position; const v = V(0, 0, 0);
    for (let i = 0; i < p.count; i++) {
      v.set(p.getX(i), p.getY(i), p.getZ(i)).normalize(); let { x, y, z } = v; const front = Math.max(0, -z);
      const g = (cx, cy, cz, s) => Math.exp(-((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) / s);
      let k = 1;
      k -= 0.06 * (g(0.36, 0.1, -0.92, 0.02) + g(-0.36, 0.1, -0.92, 0.02));            // órbitas dos olhos
      k += 0.035 * front * Math.exp(-((y - 0.27) ** 2) / 0.006) * Math.max(0, 1 - Math.abs(x) * 1.6);   // arco das sobrancelhas
      k += 0.03 * (g(0.6, -0.05, -0.75, 0.05) + g(-0.6, -0.05, -0.75, 0.05));            // maçãs do rosto
      k -= 0.04 * (g(0.55, -0.35, -0.7, 0.06) + g(-0.55, -0.35, -0.7, 0.06));            // bochechas abaixo das maçãs
      let sx = 0.82, sy = 1.13, sz = 0.98;
      const low = clamp(-y, 0, 1);
      x *= 1 - 0.2 * low * low * (0.4 + 0.6 * front);                                      // maxilar estreitando
      if (y < -0.55 && front > 0.4) z -= 0.05 * front * (low - 0.55);                     // queixo um pouco à frente
      if (z > 0) z *= 1.06;                                                               // nuca arredondada
      if (y > 0.15 && front > 0.5) z *= 0.97;                                             // testa
      p.setXYZ(i, x * sx * R * k * (1 + grow), y * sy * R * k * (1 + grow), z * sz * R * k * (1 + grow));
    }
    geo.computeVertexNormals(); return geo;
  }
  const texSkinFace = () => canvasTex(1024, 512, (g, w, h) => {   // tom de pele com variação, rosado nas bochechas, barba por fazer no maxilar
    g.fillStyle = '#d29a7c'; g.fillRect(0, 0, w, h); const r = rnd(21); const cx = w * 0.75;
    const blush = (x, y, rx, ry, c) => { const gr = g.createRadialGradient(x, y, 1, x, y, rx); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.scale(1, ry / rx); g.fillStyle = gr; g.beginPath(); g.arc(x, y * rx / ry, rx, 0, 7); g.fill(); g.restore(); };
    blush(cx - w * 0.07, h * 0.56, 70, 50, 'rgba(205,110,95,0.35)'); blush(cx + w * 0.07, h * 0.56, 70, 50, 'rgba(205,110,95,0.35)');
    // barba: buço, queixo e maxilar até as orelhas
    g.save(); g.beginPath(); g.moveTo(cx - w * 0.17, h * 0.5); g.quadraticCurveTo(cx - w * 0.12, h * 0.64, cx - w * 0.06, h * 0.63); g.quadraticCurveTo(cx, h * 0.6, cx + w * 0.06, h * 0.63);
    g.quadraticCurveTo(cx + w * 0.12, h * 0.64, cx + w * 0.17, h * 0.5); g.lineTo(cx + w * 0.17, h * 0.95); g.lineTo(cx - w * 0.17, h * 0.95); g.closePath(); g.clip();
    for (let i = 0; i < 26000; i++) { const x = cx + (r() - 0.5) * w * 0.36, y = h * (0.5 + r() * 0.45); g.fillStyle = `rgba(${40 + r() * 30},${28 + r() * 20},${22 + r() * 15},${0.25 + r() * 0.35})`; g.fillRect(x, y, 1.3, 1.3); }
    g.restore();
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${120 + r() * 60},${70 + r() * 40},${55 + r() * 30},${r() * 0.08})`; g.fillRect(r() * w, r() * h, 2, 2); }   // poros
    g.fillStyle = 'rgba(150,80,70,0.35)'; g.beginPath(); g.ellipse(cx, h * 0.64, 22, 5, 0, 0, 7); g.fill();   // marca entre os lábios
  });
  const texHair = () => canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#120c08'; g.fillRect(0, 0, w, h); const r = rnd(33);
    for (let i = 0; i < 9000; i++) { const x = r() * w, y = r() * h; g.strokeStyle = `rgba(${50 + r() * 40},${35 + r() * 25},${25 + r() * 15},${0.3 + r() * 0.4})`; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y + 3 + r() * 5); g.stroke(); }
  });
  function buildHead(skin, M) {
    const THREE = T(); const g = new THREE.Group(); const R = 0.104;
    const faceMat = new THREE.MeshStandardMaterial({ map: texSkinFace(), roughness: 0.55 });
    const head = new THREE.Mesh(sculptHead(new THREE.SphereGeometry(1, 72, 54), R), faceMat); head.castShadow = true; g.add(head);
    // cabelo: mesma forma, um pouco maior, só onde o cabelo nasce (topo, laterais acima das orelhas, nuca)
    const hg = sculptHead(new THREE.SphereGeometry(1, 72, 54), R, 0.045); const pos = hg.attributes.position; const keep = [];
    const inHair = i => { const x = pos.getX(i) / R, y = pos.getY(i) / R, z = pos.getZ(i) / R; const front = z < 0 ? -z : 0;
      if (front > 0.55) return y > 0.62 - 0.12 * Math.abs(x);           // linha do cabelo na testa
      if (Math.abs(x) > 0.55 && z < 0.4) return y > 0.28;                // laterais (costeleta curta)
      return y > (z > 0.3 ? -0.55 : 0.1); };                             // nuca
    const idx = hg.index.array; for (let i = 0; i < idx.length; i += 3) if (inHair(idx[i]) && inHair(idx[i + 1]) && inHair(idx[i + 2])) keep.push(idx[i], idx[i + 1], idx[i + 2]);
    hg.setIndex(keep); const hair = new THREE.Mesh(hg, new THREE.MeshStandardMaterial({ map: texHair(), roughness: 0.92, color: 0xffffff })); hair.castShadow = true; g.add(hair);
    // olhos
    const white = new THREE.MeshStandardMaterial({ color: 0xece6e0, roughness: 0.25 }), iris = new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.3 }), pupil = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.2 });
    const hairMat = hair.material;
    [-1, 1].forEach(s => {
      const eg = new THREE.Group(); eg.position.set(s * 0.032, 0.012, -0.08); g.add(eg);
      eg.add(sph(white, 0.0118, 1, 1, 1, 18));
      const ir = sph(iris, 0.0062, 1, 1, 0.45, 14); ir.position.set(0, -0.002, -0.0113); eg.add(ir);
      const pu = sph(pupil, 0.0028, 1, 1, 0.4, 10); pu.position.set(0, -0.002, -0.0128); eg.add(pu);
      const lid = new THREE.Mesh(new THREE.SphereGeometry(0.0138, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), skin); lid.rotation.x = -0.55; eg.add(lid);   // pálpebra de cima (olhar para baixo, para a bateria)
      const low = new THREE.Mesh(new THREE.SphereGeometry(0.0134, 18, 8, 0, Math.PI * 2, Math.PI * 0.78, Math.PI * 0.22), skin); low.rotation.x = -0.3; eg.add(low);
      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0042, 0.026, 4, 8), hairMat); brow.rotation.z = Math.PI / 2 + s * 0.12; brow.position.set(s * 0.034, 0.031, -0.091); brow.scale.set(1, 1, 0.7); g.add(brow);
    });
    // nariz: ponte, ponta e asas
    const bridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.03, 4, 10), skin); bridge.position.set(0, -0.004, -0.096); bridge.rotation.x = -0.42; g.add(bridge);
    const tip = sph(skin, 0.0135, 1, 0.9, 1, 16); tip.position.set(0, -0.022, -0.106); g.add(tip);
    [-1, 1].forEach(s => { const w = sph(skin, 0.0088, 1, 0.8, 1, 12); w.position.set(s * 0.0125, -0.026, -0.099); g.add(w); });
    // boca
    const lipMat = new THREE.MeshStandardMaterial({ color: 0xb06b5e, roughness: 0.5 });
    const up = new THREE.Mesh(new THREE.CapsuleGeometry(0.0048, 0.028, 4, 10), lipMat); up.rotation.z = Math.PI / 2; up.position.set(0, -0.046, -0.092); up.scale.set(1, 1, 0.7); g.add(up);
    const lo = new THREE.Mesh(new THREE.CapsuleGeometry(0.0058, 0.024, 4, 10), lipMat); lo.rotation.z = Math.PI / 2; lo.position.set(0, -0.056, -0.0895); lo.scale.set(1, 1, 0.75); g.add(lo);
    // orelhas (por baixo dos fones) e fones de ouvido fechados
    const phone = new THREE.MeshStandardMaterial({ color: 0x101012, roughness: 0.35, metalness: 0.25 }), cushion = new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.8 });
    [-1, 1].forEach(s => {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.05, 0.03, 32), phone); cup.rotation.z = Math.PI / 2; cup.position.set(s * 0.104, 0.0, 0.006); g.add(cup);
      const pad = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.012, 10, 28), cushion); pad.rotation.y = Math.PI / 2; pad.position.set(s * 0.09, 0.0, 0.006); g.add(pad);
      const yoke = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.004, 6, 24, Math.PI), M.chrome); yoke.rotation.set(0, Math.PI / 2, 0); yoke.position.set(s * 0.112, 0.0, 0.006); g.add(yoke);
    });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.0095, 10, 40, Math.PI), phone); band.scale.set(0.93, 1.17, 1); band.position.z = 0.006; g.add(band);
    const bpGeo = new THREE.TorusGeometry(0.111, 0.011, 8, 30, Math.PI * 0.5); bpGeo.rotateZ(Math.PI / 4); const bandPad = new THREE.Mesh(bpGeo, cushion); bandPad.scale.set(0.93, 1.17, 1.4); bandPad.position.z = 0.006; g.add(bandPad);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return g;
  }

  function buildShoe(upperMat, soleMat, lace) {   // tênis: origem no calcanhar, +Z = para a ponta, +Y = para cima
    const THREE = T(); const g = new THREE.Group(); g.matrixAutoUpdate = false;
    const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.19, 6, 18), soleMat); sole.rotation.x = Math.PI / 2; sole.scale.set(1.0, 1, 0.3); sole.position.set(0, 0.012, 0.13); g.add(sole);
    const body = sph(upperMat, 1, 0.046, 0.05, 0.12, 26); body.position.set(0, 0.052, 0.12); g.add(body);
    const heelC = sph(upperMat, 1, 0.044, 0.056, 0.05, 20); heelC.position.set(0, 0.058, 0.045); g.add(heelC);
    const toe = sph(upperMat, 1, 0.043, 0.032, 0.06, 20); toe.position.set(0, 0.035, 0.205); g.add(toe);
    const toeCap = sph(soleMat, 1, 0.044, 0.02, 0.04, 16); toeCap.position.set(0, 0.022, 0.235); g.add(toeCap);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.009, 8, 20), upperMat); collar.rotation.x = Math.PI / 2 - 0.25; collar.position.set(0, 0.1, 0.06); g.add(collar);
    for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.004, 0.008), lace); l.position.set(0, 0.098 - i * 0.009, 0.09 + i * 0.022); l.rotation.x = 0.4; g.add(l); }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return g;
  }

  function buildDrummer(scene, M) {
    const THREE = T(); const D = {};
    const skin = new THREE.MeshStandardMaterial({ color: 0xc48a6c, roughness: 0.55 });
    const nail = new THREE.MeshStandardMaterial({ color: 0xe8bfae, roughness: 0.3 });
    const shirt = new THREE.MeshStandardMaterial({ map: texShirt(), roughness: 0.85 });
    const jeans = new THREE.MeshStandardMaterial({ map: texJeans(), roughness: 0.9 });
    // banco
    const seat = cyl(0.17, 0.17, 0.08, new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.7 }), 32); seat.position.set(0, 0.5, 0.32); seat.castShadow = true; scene.add(seat);
    const sp = cyl(0.02, 0.02, 0.46, M.chrome, 10); sp.position.set(0, 0.23, 0.32); scene.add(sp); D.seat = [seat, sp];
    // tronco: peito, ombros (deltoides), cintura e quadril
    D.torso = new THREE.Group(); scene.add(D.torso);
    const chest = lathe(shirt, [[0, 0.12], [0.2, 0.125], [0.55, 0.155], [0.8, 0.17], [0.93, 0.15], [1, 0.09]], 32); chest.scale.set(1.28, 0.52, 0.8); chest.position.y = 0.06; D.torso.add(chest);
    const waist = sph(jeans, 1, 0.16, 0.09, 0.13, 24); waist.position.y = 0.03; D.torso.add(waist);
    [-1, 1].forEach(s => { const sh = sph(shirt, 0.066, 1, 1, 1, 20); sh.position.set(s * 0.2, 0.52, 0.0); D.torso.add(sh); });
    const neck = lathe(skin, [[0, 0.06], [0.5, 0.05], [1, 0.048]], 20); neck.position.y = 0.55; neck.scale.set(1, 0.1, 1); D.torso.add(neck);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 8, 24), shirt); collar.rotation.x = Math.PI / 2; collar.position.y = 0.57; D.torso.add(collar);
    D.headG = new THREE.Group(); D.headG.position.y = 0.6; D.torso.add(D.headG);
    const head = buildHead(skin, M); head.position.y = 0.1; D.headG.add(head);
    // braços: manga curta, bíceps, cotovelo e antebraço bem definidos
    const mkArm = () => ({ upper: lathe(skin, [[0, 0.05], [0.3, 0.054], [0.62, 0.05], [1, 0.039]]), sleeve: lathe(shirt, [[0, 0.064], [1, 0.059]], 24, true), elbow: sph(skin, 0.039, 1, 1, 1, 16),
      fore: lathe(skin, [[0, 0.04], [0.2, 0.046], [0.55, 0.037], [1, 0.027]]) });
    D.armR = mkArm(); D.armL = mkArm(); [D.armR, D.armL].forEach(a => { a.sleeve.material.side = THREE.DoubleSide; scene.add(a.upper, a.sleeve, a.elbow, a.fore); });
    D.handR = buildHand(skin, nail); D.handL = buildHand(skin, nail); scene.add(D.handR, D.handL);
    // pernas: coxa, joelho e canela (jeans), tênis
    const mkLeg = () => ({ thigh: lathe(jeans, [[0, 0.085], [0.25, 0.086], [0.7, 0.07], [1, 0.06]]), knee: sph(jeans, 0.062, 1, 1, 1, 18), shin: lathe(jeans, [[0, 0.06], [0.3, 0.063], [0.8, 0.054], [1, 0.056]]) });
    D.legR = mkLeg(); D.legL = mkLeg(); [D.legR, D.legL].forEach(l => scene.add(l.thigh, l.knee, l.shin));
    const upperMat = new THREE.MeshStandardMaterial({ color: 0x26272b, roughness: 0.75 }), soleMat = new THREE.MeshStandardMaterial({ color: 0xefeee9, roughness: 0.6 }), lace = new THREE.MeshStandardMaterial({ color: 0xdedcd5, roughness: 0.8 });
    D.shoeR = buildShoe(upperMat, soleMat, lace); D.shoeL = buildShoe(upperMat, soleMat, lace); scene.add(D.shoeR, D.shoeL);
    const stickMat = new THREE.MeshStandardMaterial({ color: 0xd9a35a, roughness: 0.45 });
    const mkStick = () => { const g = new THREE.Group(); const s = lathe(stickMat, [[-0.09, 0.0072], [0.2, 0.0072], [0.29, 0.0052], [0.315, 0.0035]], 14); g.add(s);
      const tip = sph(stickMat, 0.0062, 1, 1.5, 1, 10); tip.position.y = 0.322; g.add(tip); g.traverse(o => { o.castShadow = true; }); scene.add(g); return g; };
    D.stickR = mkStick(); D.stickL = mkStick();
    D.torso.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return D;
  }

  /* ---------- estúdio ---------- */
  function buildRoom(scene) {
    const THREE = T();
    const wallMat = new THREE.MeshStandardMaterial({ map: texWall(), roughness: 0.75 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshStandardMaterial({ map: texFloor(), roughness: 0.6 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.1), new THREE.MeshStandardMaterial({ map: texRug(), roughness: 0.95 })); rug.rotation.x = -Math.PI / 2; rug.position.set(0.1, 0.003, -0.25); rug.receiveShadow = true; scene.add(rug);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.2), wallMat); back.position.set(0, 1.6, 1.9); back.rotation.y = Math.PI; scene.add(back);
    const front = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.2), wallMat); front.position.set(0, 1.6, -3.4); scene.add(front);
    const left = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.2), wallMat); left.position.set(-2.6, 1.6, -0.8); left.rotation.y = Math.PI / 2; scene.add(left);
    const right = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.2), wallMat); right.position.set(2.6, 1.6, -0.8); right.rotation.y = -Math.PI / 2; scene.add(right);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshStandardMaterial({ color: 0x120a06, roughness: 1 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = 3.1; scene.add(ceil);
    // quadros nas paredes (atrás do baterista e na frente)
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x100a06, roughness: 0.5 });
    [[-0.9, 1.75, 1.88, Math.PI, 11], [0.0, 1.9, 1.88, Math.PI, 12], [0.9, 1.7, 1.88, Math.PI, 13], [-1.2, 1.8, -3.38, 0, 14], [0.4, 1.95, -3.38, 0, 15], [1.5, 1.7, -3.38, 0, 16], [-2.58, 1.8, -1.6, Math.PI / 2, 17], [2.58, 1.8, -0.5, -Math.PI / 2, 18]].forEach(([x, y, z, ry, s]) => {
      const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; const f = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.48, 0.03), frameMat); g.add(f);
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.4), new THREE.MeshStandardMaterial({ map: texFrame(s), roughness: 0.4 })); pic.position.z = 0.017; g.add(pic); scene.add(g); });
    // luminárias quentes (globos) ao fundo
    const glow = new THREE.MeshBasicMaterial({ color: 0xffc27a });
    [[-1.8, 2.35, -3.1], [1.9, 2.3, -3.1], [-2.3, 2.3, 1.6], [2.2, 2.3, 1.5]].forEach(p => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), glow); b.position.set(...p); scene.add(b);
      const l = new THREE.PointLight(0xffa860, 0.5, 3.2, 2); l.position.set(...p); scene.add(l); });
    // microfones nos tons (detalhe do vídeo)
    const micMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.4, metalness: 0.4 });
    [[-0.2, 0.95, -0.72], [0.36, 0.98, -0.72], [0.75, 0.75, -0.3]].forEach(p => { const m = cyl(0.016, 0.02, 0.12, micMat, 12); m.position.set(...p); m.rotation.x = 0.9; m.castShadow = true; scene.add(m); });
  }

  /* ---------- mapeamento das notas ---------- */
  const HATS = ['hiHat', 'hiHatOpen', 'hiHatHalf'];
  function pieceFor(inst) {
    switch (inst) {
      case 'hiHat': case 'hiHatOpen': case 'hiHatHalf': return 'hat';
      case 'ride': case 'rideBell': return 'ride';
      case 'crash': return 'crash'; case 'china': return st.P && st.P.china ? 'china' : 'crash2'; case 'splash': return 'splash';
      case 'snare': case 'rimshot': case 'crossStick': case 'rhythm': return 'snare';
      case 'tom1': return 'tom1'; case 'tom2': return 'tom2'; case 'tom3': case 'floorTom': return 'floorTom'; case 'floorTom2': return 'floorTom2';
      case 'cowbell': case 'agogoHi': case 'agogoLo': return 'cowbell';
      default: return null;
    }
  }
  const FEET = { bass: 'R', hiHatPedal: 'L', cowbellFoot: 'L' };

  /* ---------- baterista realista: malha humana MakeHuman (CC0) com esqueleto, posada pelo mesmo motor ---------- */
  const BASE = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/[^/]*$/, '') : '';
  const qWorld = (o, q) => o.getWorldQuaternion(q || new (T().Quaternion)());
  function setWorldQuat(bone, Q) {   // rotação no mundo -> rotação local (relativa ao pai)
    const pq = bone.parent ? qWorld(bone.parent) : new (T().Quaternion)();
    bone.quaternion.copy(pq.invert().multiply(Q)); bone.updateMatrixWorld(true);
  }
  function frameQuat(a0, b0, a1, b1) {   // rotação que leva o par de eixos (a0, b0) para (a1, b1)
    const THREE = T(); const m0 = new THREE.Matrix4(), m1 = new THREE.Matrix4();
    const A0 = a0.clone().normalize(), B0 = b0.clone().sub(A0.clone().multiplyScalar(b0.dot(A0))).normalize(), C0 = A0.clone().cross(B0);
    const A1 = a1.clone().normalize(), B1 = b1.clone().sub(A1.clone().multiplyScalar(b1.dot(A1))).normalize(), C1 = A1.clone().cross(B1);
    m0.makeBasis(A0, B0, C0); m1.makeBasis(A1, B1, C1);
    return new THREE.Quaternion().setFromRotationMatrix(m1.multiply(m0.transpose()));
  }
  const swing = (a, b) => new (T().Quaternion)().setFromUnitVectors(a.clone().normalize(), b.clone().normalize());

  async function loadHuman() {
    const meta = await fetch(BASE + 'human.json').then(r => r.json());   // a malha vem dentro do JSON (base64)
    const raw = atob(meta.bin); const u8 = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) u8[i] = raw.charCodeAt(i); delete meta.bin;
    return { meta, buf: u8.buffer };
  }
  function buildHuman(scene, data) {
    const THREE = T(); const { meta, buf } = data;
    const A = name => { const m = meta[name]; if (!m) return null; const C = { float32: Float32Array, uint16: Uint16Array, uint32: Uint32Array, uint8: Uint8Array }[m.t]; return new C(buf, m.off, m.n); };
    const H = { bones: [], by: {}, rest: {} };
    meta.bones.forEach((b, i) => {
      const bone = new THREE.Bone(); bone.name = b.name; const h = V(...b.head);
      if (b.parent >= 0) { bone.position.copy(h.clone().sub(V(...meta.bones[b.parent].head))); H.bones[b.parent].add(bone); }
      else bone.position.copy(h);
      H.bones.push(bone); H.by[b.name] = bone; H.rest[b.name] = { head: h, tail: V(...b.tail) };
    });
    H.root = new THREE.Group(); meta.bones.forEach((b, i) => { if (b.parent < 0) H.root.add(H.bones[i]); }); scene.add(H.root);
    H.root.updateMatrixWorld(true); const skel = new THREE.Skeleton(H.bones); H.skel = skel;
    const mk = (pre, mat, opts = {}) => {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(A(pre + 'pos'), 3)); g.setIndex(new THREE.BufferAttribute(A(pre + 'idx'), 1));
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(Array.from(A(pre + 'ski')), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(A(pre + 'skw')).map(v => v / 255), 4));
      const uv = A(pre + 'uv'); if (uv) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); const c = A(pre + 'col'); if (c) g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      g.computeVertexNormals(); const m = new THREE.SkinnedMesh(g, mat); m.bind(skel, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; scene.add(m); return m;
    };
    const skinMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.52, metalness: 0, sheen: 0.12, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xffc9b0), clearcoat: 0.05 });
    const shirtTex = texShirt(); shirtTex.repeat.set(26, 26);
    const jeansTex = texJeans(); jeansTex.repeat.set(10, 10);
    // pele, camisa, jeans e cabelo num só material: a divisa entre eles é suave (pesos por vértice), sem serrilhado
    const faceTex = new THREE.DataTexture(new Uint8Array([200, 150, 120, 255]), 1, 1); faceTex.needsUpdate = true;   // (foto do rosto desligada)
    const hairTex = texHair(); H.U = { shirt: { value: shirtTex }, jeans: { value: jeansTex } }; H.tex = { shirt: shirtTex, jeans: jeansTex }; [shirtTex, jeansTex, hairTex].forEach(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; });
    skinMat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { shirtMap: H.U.shirt, jeansMap: H.U.jeans, hairMap: { value: hairTex }, faceMap: { value: faceTex } });
      sh.vertexShader = 'attribute vec3 cloth;\nattribute vec2 puv;\nattribute float pw;\nvarying vec3 vCloth;\nvarying vec2 vUv2, vPuv;\nvarying float vPw;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCloth = cloth; vUv2 = uv; vPuv = puv; vPw = pw;');
      sh.fragmentShader = 'uniform sampler2D shirtMap, jeansMap, hairMap, faceMap;\nvarying vec3 vCloth;\nvarying vec2 vUv2, vPuv;\nvarying float vPw;\nfloat clothW;\n' + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          float sw = smoothstep(0.4, 0.6, vCloth.x), jw = smoothstep(0.4, 0.6, vCloth.y), hw = smoothstep(0.3, 0.7, vCloth.z);
          vec3 sc = pow(texture2D(shirtMap, vUv2 * 26.0).rgb, vec3(2.2)), jc = pow(texture2D(jeansMap, vUv2 * 10.0).rgb, vec3(2.2)) * 3.4, hc = texture2D(hairMap, vUv2 * vec2(18.0, 9.0)).rgb;
          diffuseColor.rgb = mix(diffuseColor.rgb, sc, sw); diffuseColor.rgb = mix(diffuseColor.rgb, jc, jw); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * (0.5 + 3.0 * hc.r), hw * 0.7);
          vec3 fc = pow(texture2D(faceMap, vPuv).rgb, vec3(2.2)); diffuseColor.rgb = mix(diffuseColor.rgb, fc * 0.92, smoothstep(0.0, 1.0, vPw) * (1.0 - hw));
          clothW = max(max(sw, jw), hw);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.9, clothW);');
    };
    skinMat.customProgramCacheKey = () => 'cloth2';
    const body = mk('body.', skinMat); body.geometry.setAttribute('cloth', new THREE.BufferAttribute(A('body.cloth'), 3));
    body.geometry.setAttribute('puv', new THREE.BufferAttribute(A('body.puv'), 2)); body.geometry.setAttribute('pw', new THREE.BufferAttribute(A('body.pw'), 1));
    // cabelo cacheado: cachos (hélices) espalhados em camadas sobre o couro cabeludo, presos ao osso da cabeça
    { const pts = A('hair.pts'), nrm = A('hair.nrm'); const hb0 = H.rest.head.head; const n = pts.length / 3;
      class Helix extends THREE.Curve { getPoint(t, o = new THREE.Vector3()) { const a = t * Math.PI * 2 * 2.4; return o.set(Math.cos(a) * 0.0058, t * 0.024 - 0.012, Math.sin(a) * 0.0058); } }
      const geo = new THREE.TubeGeometry(new Helix(), 16, 0.00115, 3, false);
      const N = Math.min(2600, n * 4); const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.0 }), N);
      const rr = rnd(99); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), nn = new THREE.Vector3(), c = new THREE.Color();
      for (let i = 0; i < N; i++) {
        const k = Math.floor(rr() * n); p.set(pts[3 * k], pts[3 * k + 1], pts[3 * k + 2]); nn.set(nrm[3 * k], nrm[3 * k + 1], nrm[3 * k + 2]).normalize();
        const top = clamp((p.y - hb0.y) / 0.16, 0, 1); const d = 0.002 + Math.pow(rr(), 0.8) * (0.012 + 0.02 * top); p.addScaledVector(nn, d).sub(hb0);
        q.setFromEuler(new THREE.Euler(rr() * 6.28, rr() * 6.28, rr() * 6.28)); const s = 0.75 + rr() * 0.9; sc.set(s, s * (0.8 + rr() * 0.6), s);
        m4.compose(p, q, sc); im.setMatrixAt(i, m4);
        const g = rr(); c.setRGB(0.012 + g * 0.014, 0.009 + g * 0.01, 0.007 + g * 0.007); if (rr() < 0.05) c.setRGB(0.07, 0.066, 0.062); im.setColorAt(i, c);
      }
      im.castShadow = true; im.frustumCulled = false; H.by.head.add(im); H.curls = im; }
    H.meshes = [body];
    // olhos: esclera, íris castanho-escura com pupila e córnea brilhante, filhos do osso da cabeça (olhando para a bateria)
    { const hb = H.rest.head.head; const er = meta.eyes.r * 0.98;
      const scl = new THREE.MeshPhysicalMaterial({ color: 0xe9e2da, roughness: 0.35 }), iri = new THREE.MeshStandardMaterial({ color: 0x2a1609, roughness: 0.4 }), pup = new THREE.MeshBasicMaterial({ color: 0x020202 });
      const cor = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0, clearcoat: 1, metalness: 0 });
      H.eyes = meta.eyes.centers.map(c => { const g = new THREE.Group(); g.position.set(c[0] - hb.x, c[1] - hb.y, c[2] - hb.z);
        g.add(new THREE.Mesh(new THREE.SphereGeometry(er, 24, 16), scl));
        const ir = new THREE.Mesh(new THREE.SphereGeometry(er * 0.38, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), iri); ir.rotation.x = -Math.PI / 2; ir.position.z = -er * 0.93; g.add(ir);
        const pu = new THREE.Mesh(new THREE.CircleGeometry(er * 0.15, 16), pup); pu.position.z = -er * 1.0 - 0.0006; pu.rotation.y = Math.PI; g.add(pu);
        const co = new THREE.Mesh(new THREE.SphereGeometry(er * 1.03, 20, 14), cor); g.add(co);
        g.rotation.x = -0.32; H.by.head.add(g); return g; }); }
    // referências de repouso da mão (empunhadura) e do pé
    H.side = {};
    ['R', 'L'].forEach(s => {
      const r = n => H.rest[n + '.' + s]; const wr = r('wrist').head; const k2 = r('finger2-1').head, k5 = r('finger5-1').head, k3 = r('finger3-1').head;
      const h0 = k3.clone().sub(wr).normalize(); let l0 = k5.clone().sub(k2); l0.sub(h0.clone().multiplyScalar(l0.dot(h0))).normalize();
      let b0 = h0.clone().cross(l0).normalize(); if (Math.sign(b0.x) !== Math.sign(wr.x)) b0.negate();   // costas da mão: para fora do corpo
      H.side[s] = { h0, l0, b0 };
    });
    gripFingers(H); H.foot = { heel: V(...meta.heel), len: meta.footLen, wid: meta.footWid };
    return H;
  }
  // dedos fechados em volta da baqueta, polegar deitado ao longo dela (calculado uma vez, com a mão na posição de repouso)
  function gripFingers(H) {
    const THREE = T();
    ['R', 'L'].forEach(s => {
      const S = H.side[s]; const curl = { 2: [38, 62, 40], 3: [48, 72, 45], 4: [55, 78, 48], 5: [62, 82, 50] };
      // sinal: a ponta deve ir para o lado da palma (-b0)
      const test = H.by['finger3-1.' + s]; test.quaternion.setFromAxisAngle(S.l0, 0.5); H.root.updateMatrixWorld(true);
      const tip = H.by['finger3-3.' + s].getWorldPosition(V()); test.quaternion.identity(); H.root.updateMatrixWorld(true);
      const tip0 = H.by['finger3-3.' + s].getWorldPosition(V()); const sg = tip.clone().sub(tip0).dot(S.b0) < 0 ? 1 : -1;
      for (let f = 2; f <= 5; f++) for (let k = 1; k <= 3; k++) H.by[`finger${f}-${k}.${s}`].quaternion.setFromAxisAngle(S.l0, sg * curl[f][k - 1] * Math.PI / 180);
      H.root.updateMatrixWorld(true);
      // centro do punho fechado: entre as juntas dos dedos e as falanges dobradas
      const C = V(); for (let f = 2; f <= 5; f++) { C.add(H.by[`finger${f}-1.${s}`].getWorldPosition(V())).add(H.by[`finger${f}-3.${s}`].getWorldPosition(V())); } C.multiplyScalar(1 / 8);
      C.add(S.b0.clone().multiplyScalar(-0.004));
      const s0 = S.h0.clone().multiplyScalar(Math.cos(0.7)).add(S.l0.clone().multiplyScalar(-Math.sin(0.7))).normalize();   // baqueta cruzando a palma na diagonal
      S.C = C; S.s0 = s0; S.wristOff = C.clone().sub(H.rest['wrist.' + s].head);
      // polegar ao longo da baqueta, do lado do indicador
      const t1 = H.by['finger1-1.' + s]; const thumbHead = t1.getWorldPosition(V());
      let side = thumbHead.clone().sub(C); side.sub(s0.clone().multiplyScalar(side.dot(s0))).normalize();
      side.lerp(S.b0, 0.35).normalize();
      const pts = [C.clone().add(s0.clone().multiplyScalar(0.0)).add(side.clone().multiplyScalar(0.022)), C.clone().add(s0.clone().multiplyScalar(0.03)).add(side.clone().multiplyScalar(0.018)), C.clone().add(s0.clone().multiplyScalar(0.055)).add(side.clone().multiplyScalar(0.016))];
      ['finger1-1', 'finger1-2', 'finger1-3'].forEach((n, i) => {
        const b = H.by[n + '.' + s]; const rr = H.rest[n + '.' + s]; const head = b.getWorldPosition(V());
        setWorldQuat(b, swing(rr.tail.clone().sub(rr.head), pts[i].clone().sub(head)).multiply(new THREE.Quaternion()));
        H.root.updateMatrixWorld(true);
      });
      S.restWrist = qWorld(H.by['wrist.' + s]).clone();
    });
  }
  function poseHuman(H, o) {   // o: { hip, yaw, lean, bob, head, hands: {R: {grip, tip, Z}, L: ...}, feet: {R: {heel, F, U}, L: ...} }
    const THREE = T(); const by = H.by, rest = H.rest;
    // tronco: rotação e posição do quadril
    const rq = new THREE.Quaternion().setFromEuler(new THREE.Euler(-o.lean, -o.yaw, 0, 'YXZ'));
    const hipC = rest['upperleg01.R'].head.clone().add(rest['upperleg01.L'].head).multiplyScalar(0.5);
    by.root.quaternion.copy(rq); by.root.position.copy(o.hip.clone().sub(hipC.clone().sub(rest.root.head).applyQuaternion(rq)));
    by.spine01.quaternion.setFromEuler(new THREE.Euler(-0.05, 0, 0)); by.neck02.quaternion.setFromEuler(new THREE.Euler(-0.12 - o.bob * 0.04, o.head[1] * 0.5, 0));
    by.head.quaternion.setFromEuler(new THREE.Euler(-0.22 - o.bob * 0.05, o.head[1] * 0.5, o.head[2]));
    ['R', 'L'].forEach(s => { by['clavicle.' + s].quaternion.identity(); by['shoulder01.' + s].quaternion.identity(); });
    H.root.updateMatrixWorld(true);
    // braços: a mão é colocada pela baqueta; ombro -> cotovelo -> punho por cinemática inversa
    ['R', 'L'].forEach(s => {
      const S = H.side[s], h = o.hands[s]; const sg = s === 'R' ? 1 : -1;
      const Rh = frameQuat(S.s0, S.b0, h.Y, h.Z);
      const Cw = h.grip.clone().sub(h.Y.clone().multiplyScalar(0.022));
      const wrist = Cw.clone().sub(S.wristOff.clone().applyQuaternion(Rh));
      const sh = by['upperarm01.' + s].getWorldPosition(V());
      const L1 = rest['lowerarm01.' + s].head.distanceTo(rest['upperarm01.' + s].head), L2 = rest['wrist.' + s].head.distanceTo(rest['lowerarm01.' + s].head);
      const [E, Wc] = ik(sh, wrist, L1, L2, sh.clone().add(V(sg * 0.75, -0.62, 0.3)));
      const du = rest['lowerarm01.' + s].head.clone().sub(rest['upperarm01.' + s].head);
      const qu = swing(du, E.clone().sub(sh)); setWorldQuat(by['upperarm01.' + s], qu); setWorldQuat(by['upperarm02.' + s], qu);
      const df = rest['wrist.' + s].head.clone().sub(rest['lowerarm01.' + s].head);
      const fullF = frameQuat(df, S.b0, Wc.clone().sub(E), h.Z); const swF = swing(df, Wc.clone().sub(E));
      setWorldQuat(by['lowerarm01.' + s], swF.clone().slerp(fullF, 0.45)); setWorldQuat(by['lowerarm02.' + s], fullF);
      setWorldQuat(by['wrist.' + s], Rh.clone().multiply(S.restWrist));
      o.hands[s].wristPos = Wc; o.hands[s].elbow = E;
    });
    // pernas e pés
    ['R', 'L'].forEach(s => {
      const f = o.feet[s]; const sg = s === 'R' ? 1 : -1;
      const ff = rest['foot.' + s]; const toe = rest['toe1-1.' + s] ? rest['toe1-1.' + s].head : ff.tail;
      const f0 = toe.clone().sub(ff.head); f0.y = 0; f0.normalize();
      const Rf = frameQuat(f0, V(0, 1, 0), f.F, f.U);
      const heelRest = V(H.foot.heel.x * (s === 'R' ? 1 : -1), H.foot.heel.y, H.foot.heel.z);
      const ank = f.heel.clone().sub(heelRest.clone().sub(ff.head).applyQuaternion(Rf));
      const hip = by['upperleg01.' + s].getWorldPosition(V());
      const L1 = rest['lowerleg01.' + s].head.distanceTo(rest['upperleg01.' + s].head), L2 = ff.head.distanceTo(rest['lowerleg01.' + s].head);
      const [K, A] = ik(hip, ank, L1, L2, hip.clone().add(V(sg * 0.12, 0.4, -1)));
      const dt = rest['lowerleg01.' + s].head.clone().sub(rest['upperleg01.' + s].head); const qt = swing(dt, K.clone().sub(hip));
      setWorldQuat(by['upperleg01.' + s], qt); setWorldQuat(by['upperleg02.' + s], qt);
      const ds = ff.head.clone().sub(rest['lowerleg01.' + s].head); const qs = swing(ds, A.clone().sub(K));
      setWorldQuat(by['lowerleg01.' + s], qs); setWorldQuat(by['lowerleg02.' + s], qs);
      setWorldQuat(by['foot.' + s], Rf);
    });
  }

  /* ---------- destaques: a peça tocada acende na cor da mão (direita laranja, esquerda azul, pé verde) ---------- */
  const HANDCOL = { R: 0xff6a1f, L: 0x2aa0ff, F: 0x3ee07a };
  const CYMS = ['ride', 'crash', 'crash2', 'crash3', 'china', 'splash'];
  function buildMarks(scene, P) {
    const THREE = T(); const out = {};
    const mat = () => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
    ['snare', 'tom1', 'tom2', 'floorTom', 'floorTom2'].forEach(k => { const p = P[k]; const m = new THREE.Mesh(new THREE.RingGeometry(p.r * 0.8, p.r * 1.02, 56), mat()); m.rotation.x = -Math.PI / 2; m.position.y = p.d / 2 + 0.008; p.body.add(m); out[k] = m; });
    CYMS.filter(k => P[k]).forEach(k => { const p = P[k]; const m = new THREE.Mesh(new THREE.RingGeometry(p.r * 0.5, p.r * 1.0, 56), mat()); m.rotation.x = -Math.PI / 2; m.position.y = 0.02 * (p.r / 0.25); p.wob.add(m); out[k] = m; });
    { const m = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.18, 48), mat()); m.rotation.x = -Math.PI / 2; m.position.y = 0.012; P.hat.upper.add(m); out.hat = m; }
    if (P.bass.mark) { const m = new THREE.Mesh(new THREE.RingGeometry(P.bass.r * 0.68, P.bass.r * 1.0, 56), mat()); m.rotation.x = Math.PI / 2; m.position.y = -0.01; P.bass.mark.add(m); out.bass = m; }
    else { const m = new THREE.Mesh(new THREE.RingGeometry(0.19, 0.262, 56), mat()); m.position.z = 0.212; P.bass.g.add(m); out.bass = m; }
    { const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.14), mat()); (P.cowbell.mk || P.cowbell.g).add(m); out.cowbell = m; }
    out.bands = ['R', 'L'].map(s => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 8, 28), new THREE.MeshStandardMaterial({ color: HANDCOL[s], emissive: HANDCOL[s], emissiveIntensity: 0.6, roughness: 0.5 })); m.visible = false; scene.add(m); return m; });
    return out;
  }
  function updateMarks(t, hands) {
    const mk = st.marks, by = (st.plan && st.plan.byPiece) || {};
    for (const k in mk) {
      if (k === 'bands') continue; const m = mk[k]; const list = by[k]; let op = 0;
      if (st.colors && list) { let lo = 0, hi = list.length - 1, i = -1; while (lo <= hi) { const md = (lo + hi) >> 1; if (list[md].t <= t) { i = md; lo = md + 1; } else hi = md - 1; }
        if (i >= 0) { const dt = t - list[i].t; if (dt < 0.6) { op = 0.9 * Math.exp(-dt * 7); m.material.color.setHex(HANDCOL[list[i].side]); } } }
      m.material.opacity = op; m.visible = op > 0.01;
    }
    ['R', 'L'].forEach((s, i) => { const b = mk.bands[i]; const h = hands && hands[s];
      if (!st.colors || !h || !h.wristPos || !h.elbow || b.userData.hide) { b.visible = false; return; }
      const dir = h.wristPos.clone().sub(h.elbow).normalize(); b.visible = true; b.position.copy(h.wristPos).sub(dir.clone().multiplyScalar(0.045)); b.quaternion.setFromUnitVectors(V(0, 0, 1), dir); b.scale.set(1.05, 0.85, 1); });
  }
  function setOptions(o) {
    if ('colors' in o) st.colors = !!o.colors;
    if ('quality' in o && st.mounted) { const hi = o.quality !== 'leve'; st.r.setPixelRatio(hi ? Math.min(2, window.devicePixelRatio || 1) : 1); const n = hi ? 2048 : 1024;
      if (st.key.shadow.mapSize.x !== n) { st.key.shadow.mapSize.set(n, n); if (st.key.shadow.map) { st.key.shadow.map.dispose(); st.key.shadow.map = null; } } resize(); }
  }

  /* ---------- Estúdio 360°: visualizador com plataforma giratória, vistas, explodir, wireframe, peças e luz ---------- */
  const texTee = () => canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#8d9096'; g.fillRect(0, 0, w, h); const r = rnd(4); for (let i = 0; i < 2500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)'; g.fillRect(r() * w, r() * h, 1, 2); } });
  function buildStage() {
    const THREE = T(); const g = new THREE.Group();
    const grid = new THREE.GridHelper(14, 56, 0x3a414b, 0x262c33); grid.position.y = -0.002; g.add(grid);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.95 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.004; floor.receiveShadow = true; g.add(floor);
    const plat = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.8, 0.05, 96), new THREE.MeshStandardMaterial({ color: 0x1d2127, roughness: 0.8, metalness: 0.2 })); plat.position.set(0.05, -0.026, -0.2); plat.receiveShadow = true; g.add(plat);
    const lineM = new THREE.MeshBasicMaterial({ color: 0x8e98a6, transparent: true, opacity: 0.55 });
    [1.45, 1.72].forEach(rad => { const ring = new THREE.Mesh(new THREE.RingGeometry(rad - 0.006, rad + 0.006, 128), lineM); ring.rotation.x = -Math.PI / 2; ring.position.set(0.05, 0.001, -0.2); g.add(ring); });
    for (let k = 0; k < 4; k++) {   // setas da rotação
      const a0 = k * Math.PI / 2 + 0.25, cone = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.09, 12), lineM); const rr = 1.585;
      cone.position.set(0.05 + Math.cos(a0) * rr, 0.02, -0.2 + Math.sin(a0) * rr); cone.rotation.set(Math.PI / 2, 0, 0); cone.rotation.z = -a0; cone.rotation.order = 'YXZ'; cone.rotation.y = -a0; g.add(cone);
      const arc = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.005, 6, 48, 1.0), lineM); arc.rotation.x = Math.PI / 2; arc.rotation.z = a0 - 1.0; arc.position.set(0.05, 0.002, -0.2); g.add(arc);
    }
    g.visible = false; st.scene.add(g); return g;
  }
  const PIECES = { snare: ['snare'], bass: ['bass', 'cowbell'], rack: ['tom1', 'tom2'], floor: ['floorTom', 'floorTom2'], cymbals: ['ride', 'crash', 'crash2', 'crash3', 'china', 'splash', 'hat'] };
  function pieceGroups(k) { return (PIECES[k] || []).map(n => st.P[n] && st.P[n].g).filter(Boolean); }
  function hardware() { const own = new Set(Object.values(st.P).map(p => p && p.g).filter(Boolean)); return st.kitObjs.filter(o => !own.has(o)); }
  function drummerObjs() { const D = st.D; const a = [D.stickR, D.stickL, D.shoeR, D.shoeL]; if (st.B) return a.concat(st.B.objs); if (st.H) a.push(...st.H.meshes, ...st.H.root.children); else a.push(D.torso, D.handR, D.handL); return a; }
  function applyVis() {
    const ex = st.explode > 0.02, pv = k => st.parts[k] !== false;
    Object.keys(PIECES).forEach(k => pieceGroups(k).forEach(g => { g.visible = pv(k); }));
    hardware().forEach(o => { o.visible = pv('hardware') && !ex; });
    drummerObjs().forEach(o => { if (o) o.visible = pv('drummer') && !ex; });
    if (st.H && st.H.curls) st.H.curls.visible = st.look !== 'foto' && pv('drummer') && !ex;
    st.marks.bands.forEach(b => { b.userData.hide = ex || !pv('drummer'); });
  }
  function setViewer(on) {
    if (st.studio) { st.viewer = !!on; if (st.viewer && !st.orbit) setView(0, 14, 3.3); return; }
    const THREE = T(); st.viewer = !!on; if (!st.stage) st.stage = buildStage();
    st.stage.visible = st.viewer; st.roomObjs.forEach(o => { o.visible = !st.viewer; });
    st.scene.background = new THREE.Color(st.viewer ? 0x1b1f25 : 0x0d0705); st.scene.fog = st.viewer ? new THREE.Fog(0x1b1f25, 6, 16) : new THREE.Fog(0x0d0705, 3.5, 8);
    st.rim.color.setHex(st.viewer ? 0xcfe0ff : 0xffb070);
    if (!st.envWarm) st.envWarm = st.scene.environment;
    if (st.viewer && !st.envNeutral) { const pm = new THREE.PMREMGenerator(st.r); const env = new THREE.Scene(); env.background = new THREE.Color(0x202328);
      [[0, 3, -1, 3, 1.5], [-3, 1.6, 0, 1, 2], [3, 1.8, -1, 1, 2]].forEach(([x, y, z, w, h]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0xf2f5fa, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 1, 0); env.add(m); });
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshBasicMaterial({ color: 0x111317 })); fl.rotation.x = -Math.PI / 2; env.add(fl);
      st.envNeutral = pm.fromScene(env, 0.04).texture; pm.dispose(); }
    st.scene.environment = st.viewer ? st.envNeutral : st.envWarm; st.key.color.setHex(st.viewer ? 0xfff6ec : 0xffd6a6);
    if (st.viewer && !st.orbit) setView(0, 14, 3.3);
  }
  function setView(deg, pitchDeg = 14, dist) {   // 0 = frente, 90 = perfil esquerdo, 180 = atrás (vista do baterista), 270 = perfil direito
    const o = st.orbit || orbitFromCam(); st.orbit = { yaw: Math.PI + deg * Math.PI / 180, pitch: pitchDeg * Math.PI / 180, dist: dist || (st.viewer ? 3.3 : o.dist), tgt: V(0.05, 0.75, -0.2) }; st.camId = 'livre';
  }
  function getView() { const o = st.orbit; if (!o) return null; let d = (o.yaw - Math.PI) * 180 / Math.PI; d = ((d % 360) + 360) % 360; return { deg: d, pitch: o.pitch * 180 / Math.PI, dist: o.dist }; }
  function setSpin(radPerSec) { st.spin = radPerSec; if (radPerSec && !st.orbit) setView(0); }
  function setExplode(k) {
    st.explode = clamp(k, 0, 1); const P = st.P;
    Object.keys(PIECES).forEach(key => PIECES[key].forEach(n => { const p = P[n]; if (!p || !p.g) return; if (!p.base) p.base = p.g.position.clone();
      const d = V(p.base.x - 0.05, 0, p.base.z + 0.25); if (d.lengthSq() < 1e-4) d.set(0, 0, -1); d.normalize();
      p.g.position.copy(p.base).add(d.multiplyScalar(0.75 * st.explode)).add(V(0, (key === 'cymbals' ? 0.45 : 0.18) * st.explode, 0)); }));
    applyVis();
  }
  function setWire(on) { st.scene.traverse(o => { if (o.isMesh && (!st.stage || !isChild(o, st.stage)) && !(st.roomObjs || []).some(g => isChild(o, g))) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.wireframe = !!on; }); }); }
  function isChild(o, g) { while (o) { if (o === g) return true; o = o.parent; } return false; }
  function setLight(k) { if (st.studio) { st.studio.setLight(k); return; } st.key.intensity = 2.4 * k; st.rim.intensity = 1.6 * k; }
  function setPart(name, on) { st.parts[name] = !!on; applyVis(); }
  function setLook(look) {   // 'foto': camiseta cinza lisa, cabelo curto (sem cachos); 'leandro': camisa escura estampada, cabelo cacheado
    st.look = look; if (st.B) { applyVis(); return; } const H = st.H; if (!H) return;
    if (!H.tex.tee) { H.tex.tee = texTee(); H.tex.tee.wrapS = H.tex.tee.wrapT = T().RepeatWrapping; H.tex.tee.repeat.set(26, 26); }
    H.U.shirt.value = look === 'foto' ? H.tex.tee : H.tex.shirt; applyVis();
  }

  /* ---------- o motor ---------- */
  const st = { mounted: false };
  function mount(el, opts = {}) {
    const THREE = T(); if (!THREE) throw new Error('THREE não carregado');
    if (st.mounted) unmount();
    const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: !!opts.capture }); r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(r.domElement); r.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none';
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0d0705); scene.fog = new THREE.Fog(0x0d0705, 3.5, 8);
    const M = { chrome: new THREE.MeshStandardMaterial({ color: 0xe6e8ec, metalness: 1, roughness: 0.1 }), metal: new THREE.MeshStandardMaterial({ color: 0x8b8e94, metalness: 0.85, roughness: 0.35 }), dark: new THREE.MeshStandardMaterial({ color: 0x2b2b2f, metalness: 0.6, roughness: 0.45 }) };
    const NK = window.KitNovo; let key, rim, roomObjs, P, kitObjs, studio = null, B = null;
    if (NK) {   // estúdio, bateria e baterista do visualizador Bateria 3D
      studio = NK.studio(scene, r); key = studio.key; rim = studio.rim; roomObjs = studio.objs;
      const c1 = scene.children.length; P = NK.buildKit(scene); kitObjs = scene.children.slice(c1);
    } else {
      scene.environment = (() => { const pm = new THREE.PMREMGenerator(r); const env = new THREE.Scene(); env.background = new THREE.Color(0x1a0d07);
        const room = new THREE.Mesh(new THREE.BoxGeometry(9, 3.4, 8), new THREE.MeshBasicMaterial({ map: texWall(), side: THREE.BackSide, color: 0x8a6a55 })); room.position.y = 1.5; env.add(room);
        const soft = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshBasicMaterial({ color: 0xfff0d8, side: THREE.DoubleSide })); soft.position.set(-0.6, 3.1, -1); soft.rotation.x = Math.PI / 2; env.add(soft);
        [[-1.8, 2.3, -3], [1.9, 2.3, -3], [-2.2, 2.3, 1.6], [2.2, 2.3, 1.5]].forEach(p => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffb070 })); l.position.set(...p); env.add(l); });
        const fl = new THREE.Mesh(new THREE.PlaneGeometry(9, 8), new THREE.MeshBasicMaterial({ color: 0x3a1c0e })); fl.rotation.x = -Math.PI / 2; fl.position.y = -0.2; env.add(fl);
        const t = pm.fromScene(env, 0.04).texture; pm.dispose(); return t; })();
      // luz: principal quente de cima/frente, contra-luz e preenchimento fraco
      scene.add(new THREE.HemisphereLight(0xffd2a0, 0x1a0c06, 0.35));
      key = new THREE.SpotLight(0xffd6a6, 2.4, 9, 0.75, 0.55, 1.4); key.position.set(-0.8, 3.0, -1.4); key.target.position.set(0.05, 0.7, -0.3); key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.camera.near = 0.5; key.shadow.camera.far = 6; scene.add(key, key.target);
      rim = new THREE.SpotLight(0xffb070, 1.6, 8, 0.8, 0.6, 1.4); rim.position.set(1.2, 2.6, 1.6); rim.target.position.set(0, 1, 0); scene.add(rim, rim.target);
      const fill = new THREE.PointLight(0xffc89a, 0.35, 6, 2); fill.position.set(0.3, 1.4, -1.8); scene.add(fill);
      const c0 = scene.children.length; buildRoom(scene); roomObjs = scene.children.slice(c0); const c1 = scene.children.length; P = buildKit(scene, M); kitObjs = scene.children.slice(c1);
    }
    const D = buildDrummer(scene, M);
    if (NK) { D.seat.forEach(o => { o.visible = false; }); [D.torso, D.handR, D.handL, ...Object.values(D.armR), ...Object.values(D.armL), ...Object.values(D.legR), ...Object.values(D.legL)].forEach(o => { o.visible = false; }); B = NK.buildDrummer(scene); }
    const marks = buildMarks(scene, P);
    const cam = new THREE.PerspectiveCamera(40, 1, 0.03, 30);
    Object.assign(st, { mounted: true, marks, key, rim, roomObjs, kitObjs, M, B, studio, viewer: false, stage: null, spin: 0, dragMode: 'orbit', explode: 0, look: 'leandro', parts: {}, colors: opts.colors !== false, H: null, Hhid: false, el, r, scene, cam, P, D, hits: [], plan: null, src: null, srcKey: null, camId: opts.camera || 'auto', orbit: null, raf: 0, lastT: 0, idle0: performance.now() / 1000 });
    const ro = new ResizeObserver(resize); ro.observe(el); st.ro = ro; resize();
    // arrastar = girar a câmera em volta do baterista
    let drag = null; const cv = r.domElement;
    cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, o: st.orbit || orbitFromCam(), mode: e.button === 2 || e.shiftKey ? 'pan' : st.dragMode }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) < 4 && !st.orbit) return;
      const o = drag.o;
      if (drag.mode === 'pan') { const k = o.dist * 0.0016; const right = V(Math.cos(o.yaw), 0, -Math.sin(o.yaw)); st.orbit = { ...o, tgt: o.tgt.clone().add(right.multiplyScalar(-dx * k)).add(V(0, dy * k, 0)) }; }
      else if (drag.mode === 'zoom') st.orbit = { ...o, dist: clamp(o.dist * (1 + dy * 0.004), 0.5, 6) };
      else st.orbit = { yaw: o.yaw - dx * 0.008, pitch: clamp(o.pitch + dy * 0.006, -0.1, 1.55), dist: o.dist, tgt: o.tgt };
      st.camId = 'livre'; if (opts.onCamera) opts.onCamera('livre'); });
    cv.addEventListener('pointerup', () => { drag = null; });
    cv.addEventListener('wheel', e => { e.preventDefault(); const o = st.orbit || orbitFromCam(); st.orbit = { ...o, dist: clamp(o.dist * (1 + e.deltaY * 0.001), 0.5, 6) }; st.camId = 'livre'; if (opts.onCamera) opts.onCamera('livre'); }, { passive: false });
    st.onCamera = opts.onCamera;
    if (opts.human !== false && !B) loadHuman().then(d => { if (st.mounted && st.scene === scene) { st.H = buildHuman(scene, d); setLook(st.look); if (opts.onHuman) opts.onHuman(); } }).catch(e => console.warn('humano 3D', e));
    if (!opts.manual) loop();
    return st;
  }
  function orbitFromCam() { const tgt = V(0.05, 0.85, -0.2); const d = st.cam.position.clone().sub(tgt); const dist = d.length(); return { yaw: Math.atan2(d.x, d.z), pitch: Math.asin(clamp(d.y / dist, -1, 1)), dist, tgt }; }
  function resize() { if (!st.mounted) return; const w = st.el.clientWidth || 640, h = st.el.clientHeight || 360; st.r.setSize(w, h, false); st.cam.aspect = w / h; st.cam.updateProjectionMatrix(); }
  function unmount() { if (!st.mounted) return; cancelAnimationFrame(st.raf); st.ro && st.ro.disconnect(); st.r.dispose(); st.r.domElement.remove(); st.mounted = false; }

  // planos de câmera inspirados no vídeo
  const CAMS = {
    aerea:  { pos: [-0.38, 2.15, 0.62], tgt: [0.1, 0.62, -0.4], fov: 52, drift: [0.06, 0, 0] },
    frente: { pos: [-0.42, 1.12, -2.4], tgt: [0.02, 1.0, -0.1], fov: 36, drift: [0.12, 0, 0] },
    maos:   { pos: [1.08, 1.12, -0.82], tgt: [0.18, 0.86, -0.2], fov: 34, drift: [0, 0.03, 0.08] },
    caixa:  { pos: [-0.78, 0.92, -0.62], tgt: [-0.12, 0.7, -0.14], fov: 38, drift: [0, 0.02, 0.08] },
    rosto:  { pos: [1.05, 1.36, -0.62], tgt: [0.02, 1.3, 0.12], fov: 24, drift: [0.06, 0.01, 0] }
  };
  const AUTO = [['aerea', 4.2], ['maos', 4.4], ['pegada', 3.6], ['frente', 3.6], ['rosto', 3.2], ['caixa', 3.8], ['pegadaE', 3.4], ['aerea', 3.4], ['maos', 3.8], ['frente', 4]];
  function setCamera(id) { st.camId = id; if (id !== 'livre') st.orbit = null; }
  function applyCamera(t) {
    const cam = st.cam;
    if (st.camId === 'livre' && st.orbit) { const o = st.orbit; cam.fov = cam.aspect < 1 ? 55 : 40; cam.position.set(o.tgt.x + o.dist * Math.sin(o.yaw) * Math.cos(o.pitch), o.tgt.y + o.dist * Math.sin(o.pitch), o.tgt.z + o.dist * Math.cos(o.yaw) * Math.cos(o.pitch)); cam.lookAt(o.tgt); cam.updateProjectionMatrix(); return; }
    let id = st.camId, local = t;
    if (id === 'auto' || (!CAMS[id] && id !== 'pegada' && id !== 'pegadaE')) { const tot = AUTO.reduce((a, s) => a + s[1], 0); let x = ((t % tot) + tot) % tot; for (const [k, d] of AUTO) { if (x < d) { id = k; local = x / d; break; } x -= d; } }
    else local = (Math.sin(t * 0.25) + 1) / 2;
    if ((id === 'pegada' || id === 'pegadaE') && st.hands) {   // câmera colada na mão, de fora e um pouco de cima: mostra a empunhadura
      const h = st.hands[id === 'pegada' ? 'R' : 'L']; const X = h.X.clone().multiplyScalar(id === 'pegada' ? 1 : -1);
      const rad = h.W.clone().sub(V(0, 0, 0.31)); rad.y = 0; rad.normalize();
      const kz = st.cam.aspect >= 1 ? 1 : 1.7; const want = h.W.clone().add(rad.multiplyScalar(0.3 * kz)).add(V(0, 0.17 * kz, 0)).add(h.X.clone().multiplyScalar(0.05));
      const look = h.W.clone().add(h.Y.clone().multiplyScalar(0.03)).add(h.Z.clone().multiplyScalar(-0.01));
      if (!st.pg || st.pgId !== id) { st.pg = { p: want.clone(), l: look.clone() }; st.pgId = id; }
      st.pg.p.lerp(want, 0.18); st.pg.l.lerp(look, 0.3);
      cam.fov = cam.aspect >= 1 ? 34 : 50; cam.position.copy(st.pg.p); cam.lookAt(st.pg.l); cam.updateProjectionMatrix(); st.shot = id; return;
    }
    const c = CAMS[id]; const k = (st.camId === 'auto' ? local : local) - 0.5;
    const hf = 2 * Math.atan(Math.tan(c.fov * Math.PI / 360) * 16 / 9); cam.fov = Math.min(78, 2 * Math.atan(Math.tan(hf / 2) / Math.max(0.3, cam.aspect)) * 180 / Math.PI);
    if (cam.aspect >= 16 / 9) cam.fov = c.fov;
    cam.position.set(c.pos[0] + c.drift[0] * k, c.pos[1] + c.drift[1] * k, c.pos[2] + c.drift[2] * k); cam.lookAt(...c.tgt); cam.updateProjectionMatrix();
    st.shot = id;
  }

  /* plano de movimentos a partir das notas: cada mão e cada pé ganha sua lista de golpes */
  function setHits(hits) {
    const P = st.P; hits = (hits || []).filter(h => h && isFinite(h.t)).sort((a, b) => a.t - b.t);
    const R = [], L = [], fR = [], fL = [], hatEv = [];
    let lastR = -9, lastL = -9, prevAlone = 'L', crashN = -1, crashT = -9;
    const CRASHES = ['crash', 'crash2', 'crash3'].filter(k => P[k]);
    for (let i = 0; i < hits.length;) {
      let j = i; const t = hits[i].t; const grp = []; while (j < hits.length && hits[j].t - t < 0.004) grp.push(hits[j++]); i = j;
      const hand = [];
      for (const h of grp) {
        if (FEET[h.inst]) { (FEET[h.inst] === 'R' ? fR : fL).push({ t, vel: h.vel, inst: h.inst }); continue; }
        if (HATS.includes(h.inst)) hatEv.push({ t, open: h.inst === 'hiHatOpen' ? 1 : h.inst === 'hiHatHalf' ? 0.45 : 0 });
        let pc = pieceFor(h.inst); if (!pc || !P[pc]) continue;
        if (pc === 'crash' && CRASHES.length > 1) {   // ataques se revezam entre os pratos; com a direita no chimbal/condução, só os da esquerda
          const busy = grp.some(x => HATS.includes(x.inst) || pieceFor(x.inst) === 'ride') || hits.some(x => Math.abs(x.t - t) < 0.3 && x.t !== t && (HATS.includes(x.inst) || pieceFor(x.inst) === 'ride'));
          const pool = busy ? CRASHES.filter(k => P[k].strike.x < 0) : CRASHES;
          if (t - crashT > 0.35) crashN++; crashT = t; pc = pool[crashN % pool.length];
        }
        const pt = (h.inst === 'rideBell' ? P.ride.bell : P[pc].strike);
        hand.push({ ...h, pc, pt });
      }
      if (!hand.length) continue;
      if (hand.length > 2) { hand.sort((a, b) => (HATS.includes(b.inst) || b.pc === 'ride' ? 1 : 0) - (HATS.includes(a.inst) || a.pc === 'ride' ? 1 : 0)); hand.length = 2; }
      if (hand.length === 2) {
        let [a, b] = hand; const cymA = HATS.includes(a.inst) || a.pc === 'ride', cymB = HATS.includes(b.inst) || b.pc === 'ride';
        let rr, ll; if (cymA && !cymB) { rr = a; ll = b; } else if (cymB && !cymA) { rr = b; ll = a; } else if (a.pt.x >= b.pt.x) { rr = a; ll = b; } else { rr = b; ll = a; }
        R.push({ t, ...rr }); L.push({ t, ...ll }); lastR = lastL = t; continue;
      }
      const h = hand[0]; let side;
      if (h.stk === 'R' || h.stk === 'L') side = h.stk;
      else if (HATS.includes(h.inst) || h.pc === 'ride' || h.pc === 'cowbell') side = 'R';
      else {
        const rBusy = R.some(x => Math.abs(x.t - t) < 0.3 && (HATS.includes(x.inst) || x.pc === 'ride')) || hits.some(x => Math.abs(x.t - t) < 0.3 && x.t !== t && (HATS.includes(x.inst) || pieceFor(x.inst) === 'ride'));
        if (rBusy) side = 'L';
        else if (/^crash/.test(h.pc)) side = h.pt.x > 0 ? 'R' : 'L';
        else if (t - lastR < 0.45 || t - lastL < 0.45) side = prevAlone === 'R' ? 'L' : 'R';   // notas seguidas: alterna (toque simples)
        else side = h.pt.x > 0.3 ? 'R' : (h.pc === 'crash' || h.pc === 'crash3' ? 'L' : 'R');
        prevAlone = side;
      }
      (side === 'R' ? R : L).push({ t, ...h }); if (side === 'R') lastR = t; else lastL = t;
    }
    const byPiece = {}; const addP = (pc, t, side) => { (byPiece[pc] = byPiece[pc] || []).push({ t, side }); };
    R.forEach(x => addP(x.pc, x.t, 'R')); L.forEach(x => addP(x.pc, x.t, 'L')); fR.forEach(x => addP('bass', x.t, 'F')); fL.forEach(x => { if (x.inst === 'hiHatPedal') addP('hat', x.t, 'F'); });
    Object.values(byPiece).forEach(a => a.sort((p, q) => p.t - q.t));
    st.plan = { R, L, fR, fL, hatEv, byPiece, all: hits, end: hits.length ? hits[hits.length - 1].t + 1 : 0 };
  }

  // ponto de pegada (punho) para cada alvo: atrás e acima do ponto de toque
  function gripFor(pt, side) {
    const toD = V(0 - pt.x, 0, 0.31 - pt.z); toD.y = 0; toD.normalize();
    const g = pt.clone().add(toD.multiplyScalar(0.295)).add(V(side * 0.03, 0.11, 0)); return g;
  }
  const REST = { R: () => V(0.06, 0.82, -0.12), L: () => V(-0.2, 0.8, -0.08) };
  function handAt(list, t, side) {
    const sgn = side === 'R' ? 1 : -1;
    // golpe anterior e seguinte
    let i = -1; let lo = 0, hi = list.length - 1; while (lo <= hi) { const m = (lo + hi) >> 1; if (list[m].t <= t) { i = m; lo = m + 1; } else hi = m - 1; }
    const prev = i >= 0 ? list[i] : null, next = i + 1 < list.length ? list[i + 1] : null;
    const restTip = side === 'R' ? (st.P.hat && false ? null : V(-0.08, 0.76, -0.22)) : V(-0.2, 0.75, -0.16);
    const tipOf = s => s ? s.pt : null;
    const heightFor = (s, gap) => { if (!s) return 0.12; const v = s.vel || 0.75; const base = v < 0.3 ? 0.035 : v > 1 ? 0.26 : 0.15; return clamp(Math.min(base, gap * 0.85 + 0.02), 0.025, 0.3); };
    if (!(prev && next && next.t - prev.t < 1.4)) {   // golpe isolado: sai do descanso, volta ao descanso, sem saltos
      const rTip = side === 'R' ? V(0.0, 0.76, -0.2) : V(-0.17, 0.75, -0.14), rLift = 0.07 + 0.01 * Math.sin(t * 2);
      const tip = rTip.clone().add(V(0, rLift, 0)), grip = gripFor(rTip, sgn).add(V(0, rLift * 0.25, 0));
      const nOf = s => (s.pc && st.P[s.pc] && st.P[s.pc].normal) || V(0, 1, 0);
      const mixIn = (s, l, w) => { if (w <= 0) return; const tp = s.pt.clone().add(nOf(s).multiplyScalar(l)), gp = gripFor(s.pt, sgn).add(V(0, l * 0.25, 0)); tip.lerp(tp, w); grip.lerp(gp, w); };
      if (prev && t - prev.t < 1) { const ua = (t - prev.t) / 0.5; mixIn(prev, heightFor(prev, 0.5) * Math.sin(Math.min(1, ua / 0.38) * Math.PI / 2), 1 - smooth((t - prev.t - 0.35) / 0.65)); }
      if (next && next.t - t < 0.9) { const ub = 1 - (next.t - t) / 0.9, Hn = heightFor(next, 0.9); mixIn(next, Hn * (ub < 0.6 ? smooth(ub / 0.6) : 1 - Math.pow((ub - 0.6) / 0.4, 2)), smooth((t - (next.t - 0.9)) / 0.45)); }
      return { tip, grip, lift: tip.y - rTip.y };
    }
    let A, B, ta, tb, Ha, Hb;
    if (prev && next && next.t - prev.t < 1.4) { A = prev; B = next; ta = prev.t; tb = next.t; }
    else if (next && (!prev || t > prev.t + 0.5) && next.t - t < 0.9) { A = null; B = next; ta = next.t - 0.9; tb = next.t; }
    else if (prev && t - prev.t < 0.5) { A = prev; B = null; ta = prev.t; tb = prev.t + 0.5; }
    else { A = null; B = null; ta = 0; tb = 1; }
    const gap = tb - ta; const u = clamp((t - ta) / Math.max(1e-3, gap), 0, 1);
    const pA = A ? tipOf(A) : (B ? tipOf(B).clone().add(V(0, 0.0, 0.04)) : (side === 'R' ? V(0.0, 0.76, -0.2) : V(-0.17, 0.75, -0.14)));
    const pB = B ? tipOf(B) : pA.clone();
    Ha = A ? heightFor(A, gap) : 0.06; Hb = B ? heightFor(B, gap) : 0.05;
    const lat = smooth(clamp(u * 1.35, 0, 1));
    const tip = pA.clone().lerp(pB, lat);
    // perfil do golpe: rebote rápido para cima e queda acelerando até a próxima nota
    let lift; const peak = 0.38;
    if (!A && !B) lift = 0.07 + 0.01 * Math.sin(t * 2);
    else if (!B) lift = Ha * Math.sin(Math.min(1, u / peak) * Math.PI / 2) * (u > peak ? 1 - 0.4 * smooth((u - peak) / (1 - peak)) : 1);
    else if (!A) lift = Hb * (u < 0.6 ? smooth(u / 0.6) : 1 - Math.pow((u - 0.6) / 0.4, 2));
    else lift = u < peak ? (Ha + (Hb - Ha) * u) * Math.sin(u / peak * Math.PI / 2) : (Ha + (Hb - Ha) * u) * (1 - Math.pow((u - peak) / (1 - peak), 2));
    const nrm = (B || A) ? ((B || A).pc && st.P[(B || A).pc] && st.P[(B || A).pc].normal) || V(0, 1, 0) : V(0, 1, 0);
    tip.add(nrm.clone().multiplyScalar(Math.max(0, lift)));
    const gA = gripFor(pA, sgn), gB = gripFor(pB, sgn); const grip = gA.lerp(gB, lat).add(V(0, Math.max(0, lift) * 0.25, 0.0));
    return { tip, grip, lift };
  }
  function footAt(list, t, rest, hitA) {   // ângulo do pedal: 0 = solto, 1 = batendo
    let i = -1; for (let k = list.length - 1; k >= 0; k--) if (list[k].t <= t) { i = k; break; }
    const prev = i >= 0 ? list[i] : null, next = list[i + 1] || null;
    let v = 0;
    if (next && next.t - t < 0.22) { const u = 1 - (next.t - t) / 0.22; v = Math.max(v, u * u); }
    if (prev && t - prev.t < 0.25) { const u = (t - prev.t) / 0.25; v = Math.max(v, 1 - smooth(u)); }
    return v;
  }

  function pose(t) {
    const { P, D } = st; const plan = st.plan || { R: [], L: [], fR: [], fL: [], hatEv: [], all: [] };
    // reação das peças: decaimento desde o último golpe
    for (const k in P) { if (P[k] && P[k].kind) { P[k].amp = 0; } }
    const lastHit = (pc) => { let best = -9, vel = 0; for (const s of [...plan.R, ...plan.L]) if (s.pc === pc && s.t <= t && s.t > best) { best = s.t; vel = s.vel || 0.75; } return [best, vel]; };
    ['snare', 'tom1', 'tom2', 'floorTom', 'floorTom2', 'cowbell'].forEach(pc => { const p = P[pc]; if (!p) return; const [h, v] = lastHit(pc); const dt = t - h; const a = dt >= 0 && dt < 0.25 ? Math.exp(-dt * 30) * v : 0; p.body.position.y = -a * 0.006; p.body.scale.set(1 + a * 0.01, 1, 1 + a * 0.01); });
    CYMS.forEach(pc => { const p = P[pc]; if (!p) return; const [h, v] = lastHit(pc); const dt = t - h; const a = dt >= 0 && dt < 3 ? Math.exp(-dt * (pc === 'ride' ? 4 : 2.2)) * v : 0;
      p.wob.rotation.x = a * 0.11 * Math.sin(dt * 14); p.wob.rotation.z = a * 0.06 * Math.sin(dt * 11 + p.ax); p.wob.rotation.y = a * 0.3 * dt; });
    // chimbal: aberto ou fechado
    let open = 0; for (const e of plan.hatEv) { if (e.t <= t) open = e.open; else break; }
    const pedL = footAt(plan.fL, t); if (pedL > 0.5) open = 0;
    P.hat.upper.position.y = (P.hat.y0 != null ? P.hat.y0 : 0.885) + open * 0.022; const [hh, hv] = lastHit('hat'); const hdt = t - hh; const ha = hdt >= 0 && hdt < 1.5 ? Math.exp(-hdt * (open ? 3 : 14)) * hv : 0;
    P.hat.upper.rotation.x = ha * 0.08 * Math.sin(hdt * 20);
    // bumbo
    const pedR = footAt(plan.fR, t); if (P.pedal.set) P.pedal.set(pedR); else { P.pedal.board.rotation.x = 0.42 - pedR * 0.24; P.pedal.beater.rotation.x = 0.55 - pedR * 0.62; }
    let bh = -9; for (const s of plan.fR) if (s.t <= t) bh = s.t; const bdt = t - bh; P.bass.head.scale.setScalar(1 + (bdt >= 0 && bdt < 0.2 ? Math.exp(-bdt * 25) * 0.01 : 0));
    P.hat.pedal.rotation.x = 0.36 * (1 - (open > 0 ? 0 : 1) * 0.3) - pedL * 0.18 + open * 0.15;
    // corpo: leve balanço no pulso e giro para o lado das mãos
    const hR = handAt(plan.R, t, 'R'), hL = handAt(plan.L, t, 'L');
    let bob = 0; for (const s of plan.fR) { const d = t - s.t; if (d >= 0 && d < 0.5) bob = Math.max(bob, Math.exp(-d * 8)); }
    const yaw = clamp((hR.grip.x + hL.grip.x) * 0.35, -0.25, 0.35);
    const T0 = D.torso; T0.position.set(0, 0.6 - bob * 0.006, 0.31); T0.rotation.set(-0.12 - bob * 0.02, -yaw, 0);
    D.headG.rotation.set(0.32 + bob * 0.05, yaw * 0.3 + 0.08 * Math.sin(t * 0.4), 0.03 * Math.sin(t * 0.7));
    T0.updateMatrixWorld(true);
    const shR = T0.localToWorld(V(0.205, 0.52, 0.0)), shL = T0.localToWorld(V(-0.205, 0.52, 0.0));
    st.hands = {};
    [[hR, shR, D.armR, D.handR, D.stickR, 1, 'R'], [hL, shL, D.armL, D.handL, D.stickL, -1, 'L']].forEach(([h, sh, arm, hand, stick, s, k]) => {
      // referencial da mão: Y ao longo da baqueta, Z = costas da mão (para cima, girada para fora: empunhadura americana)
      const Y = h.tip.clone().sub(h.grip).normalize(); const up = V(0, 1, 0);
      let Z = up.clone().sub(Y.clone().multiplyScalar(up.dot(Y))); if (Z.lengthSq() < 1e-6) Z.set(0, 0, 1); Z.normalize();
      const Xr = Y.clone().cross(Z).normalize(); const Xout = s > 0 ? Xr : Xr.clone().negate();
      const roll = 0.5; Z = Z.clone().multiplyScalar(Math.cos(roll)).add(Xout.clone().multiplyScalar(Math.sin(roll))).normalize();
      const X = s > 0 ? Y.clone().cross(Z).normalize() : Y.clone().cross(Z).normalize().negate();
      hand.matrix.makeBasis(X, Y, Z).setPosition(h.grip); hand.matrixWorldNeedsUpdate = true;
      const wl = HAND.wrist; const wrist = h.grip.clone().add(X.clone().multiplyScalar(wl[0])).add(Y.clone().multiplyScalar(wl[1])).add(Z.clone().multiplyScalar(wl[2]));
      // cotovelo bem aberto, longe do tronco
      const [E, Wc] = ik(sh, wrist, 0.29, 0.255, sh.clone().add(V(s * 0.7, -0.62, 0.3)));
      placeL(arm.upper, sh, E); placeL(arm.sleeve, sh.clone().add(E.clone().sub(sh).multiplyScalar(-0.04)), E, 0.52); arm.elbow.position.copy(E); placeL(arm.fore, E, Wc);
      stick.position.copy(h.grip); stick.quaternion.setFromUnitVectors(V(0, 1, 0), Y);
      st.hands[k] = { W: h.grip.clone(), X, Y, Z };
    });
    // pernas: pé direito com o calcanhar levantado no pedal do bumbo, pé esquerdo no pedal do chimbal
    const hipR = T0.localToWorld(V(0.1, 0.0, -0.03)), hipL = T0.localToWorld(V(-0.1, 0.0, -0.03));
    const foot = (hinge, ang, heelUp, s) => {
      const bd = V(0, Math.sin(ang), -Math.cos(ang)); const nb = V(0, Math.cos(ang), Math.sin(ang));
      const ball = hinge.clone().add(bd.clone().multiplyScalar(0.19)).add(nb.clone().multiplyScalar(0.012));
      const phi = ang + heelUp; const F = V(0, Math.sin(phi), -Math.cos(phi)); const U = V(0, Math.cos(phi), Math.sin(phi));
      const heel = ball.clone().sub(F.clone().multiplyScalar(0.175)); const ank = heel.clone().add(F.clone().multiplyScalar(0.055)).add(U.clone().multiplyScalar(0.085));
      return { heel, F, U, ank };
    };
    const hingeR = P.pedal.hinge ? P.pedal.hinge.clone() : V(0.14, 0.03, -0.03), hingeL = P.hat.pedal.getWorldPosition(V());
    const fR = foot(hingeR, 0.42 - pedR * 0.24, 0.32 - pedR * 0.12, 1), fL = foot(hingeL, P.hat.pedal.rotation.x, open > 0 ? 0.28 : 0.04, -1);
    [[hipR, fR, D.legR, D.shoeR, 1], [hipL, fL, D.legL, D.shoeL, -1]].forEach(([hip, f, leg, shoe, s]) => {
      const [K, A] = ik(hip, f.ank, 0.45, 0.43, hip.clone().add(V(s * 0.12, 0.4, -1)));
      placeL(leg.thigh, hip, K); leg.knee.position.copy(K); placeL(leg.shin, K, A);
      const side = f.U.clone().cross(f.F).normalize(); shoe.matrix.makeBasis(side, f.U, f.F).setPosition(f.heel); shoe.matrixWorldNeedsUpdate = true;
    });
    if (st.H) {
      const hs = st.hands; const hd = D.headG.rotation;
      poseHuman(st.H, { hip: T0.position.clone(), yaw, lean: 0.14 + bob * 0.02, bob, head: [hd.x, hd.y, hd.z],
        hands: st.hp = { R: { grip: hs.R.W, Y: hs.R.Y, Z: hs.R.Z }, L: { grip: hs.L.W, Y: hs.L.Y, Z: hs.L.Z } }, feet: { R: fR, L: fL } });
      ['R', 'L'].forEach(sd => {   // tênis presos ao osso do pé do corpo humano
        const fb = st.H.by['foot.' + sd]; fb.updateMatrixWorld(true); const hr = st.H.rest['foot.' + sd].head; const hl = V(st.H.foot.heel.x * (sd === 'R' ? 1 : -1), st.H.foot.heel.y, st.H.foot.heel.z);
        const m = new (T().Matrix4)().makeBasis(V(-1, 0, 0), V(0, 1, 0), V(0, 0, -1)).setPosition(hl.sub(hr)); const shoe = sd === 'R' ? D.shoeR : D.shoeL;
        shoe.matrix.multiplyMatrices(fb.matrixWorld, m); shoe.matrixWorldNeedsUpdate = true; });
      if (!st.Hhid) { st.Hhid = true; [D.torso, D.handR, D.handL, ...Object.values(D.armR), ...Object.values(D.armL), ...Object.values(D.legR), ...Object.values(D.legL)].forEach(o => { o.visible = false; });
        const k = st.H.foot.len / 0.245, w = st.H.foot.wid / 0.085; [D.shoeR, D.shoeL].forEach(sh => sh.children.forEach(c => { c.position.multiply(V(w, 1, k)); c.scale.multiply(V(w, 1.1, k)); })); }
    }
    if (st.B) {   // baterista de uma malha só: o mesmo plano de mãos e pés dobra o esqueleto dele
      const hs = st.hands, hd = D.headG.rotation;
      st.hp = window.KitNovo.pose(st.B, { hip: T0.position.clone(), yaw, lean: 0.14 + bob * 0.02, bob, head: [hd.x, hd.y, hd.z],
        hands: { R: { W: hs.R.W, Y: hs.R.Y, Z: hs.R.Z, tip: hR.tip, lift: hR.lift }, L: { W: hs.L.W, Y: hs.L.Y, Z: hs.L.Z, tip: hL.tip, lift: hL.lift } }, feet: { R: fR, L: fL }, sticks: { R: D.stickR, L: D.stickL } });
      ['R', 'L'].forEach(k => { const o = st.hp[k]; st.hands[k] = { W: o.grip, X: o.X, Y: o.Y, Z: o.Z }; });   // câmera da pegada segue a mão de verdade
    }
    updateMarks(t, (st.H || st.B) ? st.hp : null);
  }

  function renderAt(t, camT) { if (!st.mounted) return; pose(t); applyCamera(camT == null ? t : camT); st.r.render(st.scene, st.cam); }
  function follow(fn) { st.src = fn; }
  function loop() {
    st.raf = requestAnimationFrame(loop);
    let t = null, wall = performance.now() / 1000;
    if (st.src) { const s = st.src(); if (s) { if (s.key !== st.srcKey && s.hits) { st.srcKey = s.key; setHits(typeof s.hits === 'function' ? s.hits() : s.hits); } t = s.t; } }
    const now = performance.now() / 1000; const dt = Math.min(0.1, now - (st.lastWall || now)); st.lastWall = now;
    if (st.spin && st.orbit && st.camId === 'livre') st.orbit.yaw += st.spin * dt;
    if (t == null) { // parado: segura a última pose e respira
      t = st.idleT != null ? st.idleT : -5; st.camClock = (st.camClock || 0) + 1 / 60;
    } else { st.idleT = t + 3; st.camClock = t; }
    renderAt(t, st.camClock);
  }

  window.Drummer3D = { mount, unmount, setHits, follow, setCamera, setOptions, renderAt, setViewer, setView, getView, setSpin, setExplode, setWire, setLight, setPart, setLook, setDragMode: m => { st.dragMode = m; }, CAMS: Object.keys(CAMS), get shot() { return st.shot; }, get state() { return st; } };
})();
