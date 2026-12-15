/* Baterista 3D — Bateria Score
   Um baterista virtual (inspirado no próprio Leandro: cabelo escuro curto, barba por fazer, fones, camisa escura estampada)
   numa bateria de casco âmbar em estúdio de madeira. Toca a linha do tempo da partitura: mãos, baquetas, pés, pratos e peles
   reagem a cada nota. Câmeras inspiradas no vídeo dele: aérea, frente, mãos/condução, caixa baixa, rosto e "automático".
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
  const texShell = () => canvasTex(512, 256, (g, w, h) => {   // casco âmbar sunburst com veios
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#2a1006'); gr.addColorStop(0.22, '#7a3210'); gr.addColorStop(0.5, '#c8701f'); gr.addColorStop(0.78, '#7a3210'); gr.addColorStop(1, '#2a1006');
    g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rnd(7); g.globalAlpha = 0.12;
    for (let i = 0; i < 90; i++) { g.strokeStyle = r() < 0.5 ? '#2a1205' : '#f0a050'; g.lineWidth = 0.6 + r() * 1.6; g.beginPath(); const y = r() * h; g.moveTo(0, y);
      for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 3 + (r() - 0.5) * 2); g.stroke(); }
  });
  const texHead = () => canvasTex(256, 256, (g, w, h) => {   // pele porosa branca
    g.fillStyle = '#ece6d6'; g.fillRect(0, 0, w, h); const r = rnd(3);
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${150 + r() * 60},${140 + r() * 50},${120 + r() * 40},${r() * 0.12})`; g.fillRect(r() * w, r() * h, 2, 2); }
    const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(120,100,80,0.18)'); gr.addColorStop(0.35, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(60,50,40,0.25)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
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
  function faceDrummer(g, tilt) { const dx = 0 - g.position.x, dz = 0.18 - g.position.z; g.rotation.order = 'YXZ'; g.rotation.y = Math.atan2(dx, dz); g.rotation.x = tilt; }

  function buildKit(scene, M) {
    const THREE = T(); const P = {};
    const shellMat = new THREE.MeshStandardMaterial({ map: texShell(), roughness: 0.28, metalness: 0.15 });
    const headMat = new THREE.MeshStandardMaterial({ map: texHead(), roughness: 0.85 });
    const chrome = M.chrome, blackHead = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.6 });
    function drum(name, pos, r, d, tilt, opts = {}) {
      const g = new THREE.Group(); g.position.set(...pos); faceDrummer(g, tilt);
      const body = new THREE.Group(); g.add(body);
      const shell = cyl(r, r, d, shellMat, 48, true); shell.rotation.y = Math.PI / 2; shell.castShadow = shell.receiveShadow = true; body.add(shell);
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
      P[name] = { g, body, strike, normal, r, kind: 'drum', hit: -9, amp: 0 };
      return P[name];
    }
    function stand(x, z, h, legs = 3) {
      const g = new THREE.Group(); const tube = cyl(0.011, 0.013, h, chrome, 10); tube.position.set(x, h / 2, z); g.add(tube);
      for (let i = 0; i < legs; i++) { const a = i / legs * Math.PI * 2 + 0.5; const L = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.3, 6), chrome);
        L.position.set(x + Math.cos(a) * 0.12, 0.08, z + Math.sin(a) * 0.12); L.rotation.set(Math.sin(a) * 1.05, 0, -Math.cos(a) * 1.05); g.add(L); }
      g.traverse(o => { o.castShadow = true; }); scene.add(g); return g;
    }
    // bumbo
    const bd = new THREE.Group(); bd.position.set(0.08, 0.27, -0.62); scene.add(bd);
    const bshell = cyl(0.255, 0.255, 0.4, shellMat, 56, true); bshell.rotation.x = Math.PI / 2; bshell.castShadow = bshell.receiveShadow = true; bd.add(bshell);
    const bhead = new THREE.Mesh(new THREE.CircleGeometry(0.252, 56), headMat); bhead.position.z = 0.201; bd.add(bhead);
    const breso = new THREE.Mesh(new THREE.CircleGeometry(0.252, 56), blackHead); breso.position.z = -0.201; breso.rotation.y = Math.PI; bd.add(breso);
    [0.2, -0.2].forEach(z => { const h = new THREE.Mesh(new THREE.TorusGeometry(0.262, 0.016, 10, 64), new THREE.MeshStandardMaterial({ map: texShell(), roughness: 0.3 })); h.position.z = z; h.castShadow = true; bd.add(h); });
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
    P.pedal = { board, beater };
    // caixa, tons e surdos
    drum('snare', [-0.15, 0.62, -0.19], 0.178, 0.13, 0.1);
    stand(-0.15, -0.19, 0.55);
    drum('tom1', [-0.04, 0.86, -0.52], 0.127, 0.2, 0.42);
    drum('tom2', [0.25, 0.85, -0.49], 0.152, 0.22, 0.38);
    const ft = drum('floorTom', [0.5, 0.5, -0.1], 0.178, 0.36, 0.04);
    const ft2 = drum('floorTom2', [0.66, 0.48, 0.24], 0.2, 0.38, 0.02);
    [ft, ft2].forEach(p => { for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.3; const L = cyl(0.007, 0.007, 0.36, chrome, 6); L.position.set(p.g.position.x + Math.cos(a) * (p.r + 0.03), 0.17, p.g.position.z + Math.sin(a) * (p.r + 0.03)); scene.add(L); } });
    const tomArm = cyl(0.012, 0.012, 0.32, chrome, 8); tomArm.position.set(0.1, 0.62, -0.6); scene.add(tomArm);
    // pratos
    const cymMat = new THREE.MeshStandardMaterial({ map: texCymbal(), metalness: 0.92, roughness: 0.3, side: THREE.DoubleSide, color: 0xffffff });
    function cymbal(name, pos, r, tilt, standH, opts = {}) {
      const g = new THREE.Group(); g.position.set(...pos); faceDrummer(g, tilt); scene.add(g);
      const wob = new THREE.Group(); g.add(wob);
      const prof = []; const bell = r * 0.22; prof.push(new THREE.Vector2(0.006, 0.035 * (r / 0.25)));
      for (let i = 0; i <= 6; i++) { const a = i / 6; prof.push(new THREE.Vector2(0.006 + bell * a, (0.035 - 0.022 * Math.sin(a * Math.PI / 2)) * (r / 0.25))); }
      for (let i = 1; i <= 12; i++) { const a = i / 12; prof.push(new THREE.Vector2(bell + (r - bell) * a, 0.013 * (r / 0.25) * (1 - a) - 0.002 * a)); }
      const mesh = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), cymMat); mesh.castShadow = true; mesh.receiveShadow = true; wob.add(mesh);
      if (standH) { const s = stand(pos[0], pos[2] + 0.05, standH); P[name + '_stand'] = s; const bm = cyl(0.009, 0.009, Math.max(0.05, pos[1] - standH), chrome, 8); bm.position.set(pos[0], (pos[1] + standH) / 2, pos[2] + 0.025); scene.add(bm); }
      g.updateMatrixWorld(true);
      const sp = opts.strike || [0, 0.012, r * 0.62];
      P[name] = { g, wob, strike: g.localToWorld(V(...sp)), bell: g.localToWorld(V(0, 0.035 * (r / 0.25), 0.02)), normal: V(0, 1, 0).applyQuaternion(g.quaternion), r, kind: 'cym', hit: -9, amp: 0, ax: Math.random() * 6 };
      return P[name];
    }
    cymbal('ride', [0.6, 0.98, -0.46], 0.27, 0.22, 0.7);
    cymbal('crash', [-0.42, 1.24, -0.62], 0.205, 0.36, 0.9);
    cymbal('crash2', [0.24, 1.32, -0.84], 0.23, 0.4, 1.0, { strike: [0, 0.012, 0.21] });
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
    P.hat = { g: hh, upper, pedal: hhPedal, strike: hh.localToWorld(V(0.03, 0.9, 0.14)), normal: V(0, 1, 0), kind: 'hat', hit: -9, amp: 0, open: 0 };
    // cowbell (na haste do bumbo, perto da condução)
    const cb = new THREE.Group(); cb.position.set(0.36, 0.74, -0.66); cb.rotation.set(-0.5, -0.3, 0); scene.add(cb);
    const cbm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.13), new THREE.MeshStandardMaterial({ color: 0x2a2a2a, metalness: 0.6, roughness: 0.45 })); cbm.castShadow = true; cb.add(cbm);
    cb.updateMatrixWorld(true); P.cowbell = { g: cb, body: cb, strike: cb.localToWorld(V(0, 0.03, 0.04)), normal: V(0, 1, 0), kind: 'drum', hit: -9, amp: 0 };
    return P;
  }

  /* ---------- o baterista ---------- */
  function buildDrummer(scene, M) {
    const THREE = T(); const D = {};
    const skin = new THREE.MeshStandardMaterial({ color: 0xd99f80, roughness: 0.62 });
    const shirt = new THREE.MeshStandardMaterial({ map: texShirt(), roughness: 0.85 });
    const jeans = new THREE.MeshStandardMaterial({ map: texJeans(), roughness: 0.9 });
    const shoe = new THREE.MeshStandardMaterial({ color: 0x1b1b1d, roughness: 0.6 });
    const hair = new THREE.MeshStandardMaterial({ color: 0x0f0a07, roughness: 0.95 });
    const phone = new THREE.MeshStandardMaterial({ color: 0x0e0e10, roughness: 0.35, metalness: 0.2 });
    // banco
    const seat = cyl(0.17, 0.17, 0.08, new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.7 }), 32); seat.position.set(0, 0.5, 0.2); seat.castShadow = true; scene.add(seat);
    const sp = cyl(0.02, 0.02, 0.46, M.chrome, 10); sp.position.set(0, 0.23, 0.2); scene.add(sp);
    // tronco
    D.torso = new THREE.Group(); scene.add(D.torso);
    const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.28, 8, 20), shirt); chest.scale.set(1.22, 1, 0.78); chest.position.y = 0.3; chest.castShadow = true; D.torso.add(chest);
    const hips = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), jeans); hips.scale.set(1.05, 0.6, 0.85); hips.position.y = 0.02; hips.castShadow = true; D.torso.add(hips);
    const neck = cyl(0.052, 0.058, 0.1, skin, 16); neck.position.y = 0.6; D.torso.add(neck);
    D.headG = new THREE.Group(); D.headG.position.y = 0.62; D.torso.add(D.headG);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 32, 24), new THREE.MeshStandardMaterial({ map: texFace(), roughness: 0.6 })); head.scale.set(1.02, 1.2, 1.12); head.position.y = 0.1; head.castShadow = true; D.headG.add(head);
    const hcap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.4), hair); hcap.scale.set(1.04, 1.2, 1.14); hcap.position.y = 0.112; hcap.rotation.x = -0.22; D.headG.add(hcap);
    const hback = new THREE.Mesh(new THREE.SphereGeometry(0.108, 24, 16, Math.PI * 0.15, Math.PI * 0.7, Math.PI * 0.2, Math.PI * 0.42), hair); hback.scale.set(1.04, 1.2, 1.14); hback.position.y = 0.1; hback.rotation.y = 0; D.headG.add(hback);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), skin); nose.scale.set(0.8, 1.2, 1); nose.position.set(0, 0.09, -0.117); D.headG.add(nose);
    [-1, 1].forEach(s => { const ear = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), skin); ear.position.set(s * 0.106, 0.1, 0); D.headG.add(ear);
      const cup = cyl(0.05, 0.05, 0.035, phone, 24); cup.rotation.z = Math.PI / 2; cup.position.set(s * 0.12, 0.1, 0.005); cup.castShadow = true; D.headG.add(cup);
      const pad = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.012, 8, 20), phone); pad.rotation.y = Math.PI / 2; pad.position.set(s * 0.106, 0.1, 0.005); D.headG.add(pad); });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.011, 8, 32, Math.PI), phone); band.position.set(0, 0.1, 0.005); band.rotation.y = Math.PI / 2; band.rotation.x = 0; band.rotation.z = 0; band.rotation.set(0, Math.PI / 2, 0); D.headG.add(band);
    band.rotation.set(0, 0, 0); band.rotation.y = Math.PI / 2; band.scale.set(1.08, 1.3, 1);
    // braços (manga curta: braço com camisa, antebraço pele) e pernas
    D.armR = [limb(shirt, 0.055, 0.048), limb(skin, 0.042, 0.032)]; D.armL = [limb(shirt, 0.055, 0.048), limb(skin, 0.042, 0.032)];
    D.legR = [limb(jeans, 0.075, 0.06), limb(jeans, 0.058, 0.045)]; D.legL = [limb(jeans, 0.075, 0.06), limb(jeans, 0.058, 0.045)];
    [...D.armR, ...D.armL, ...D.legR, ...D.legL].forEach(l => scene.add(l));
    const handGeo = new THREE.SphereGeometry(0.042, 16, 12); handGeo.scale(0.85, 0.75, 1.25);
    D.handR = new THREE.Mesh(handGeo, skin); D.handL = new THREE.Mesh(handGeo, skin); D.handR.castShadow = D.handL.castShadow = true; scene.add(D.handR, D.handL);
    const stickMat = new THREE.MeshStandardMaterial({ color: 0xd9a35a, roughness: 0.45 });
    const mkStick = () => { const g = new THREE.Group(); const s = cyl(0.0058, 0.0072, 0.41, stickMat, 10); s.position.y = 0.41 / 2 - 0.09; g.add(s); const tip = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 8, 6), stickMat); tip.scale.y = 1.6; tip.position.y = 0.32; g.add(tip); g.traverse(o => { o.castShadow = true; }); scene.add(g); return g; };
    D.stickR = mkStick(); D.stickL = mkStick();
    const shoeGeo = new THREE.BoxGeometry(0.1, 0.07, 0.28); D.shoeR = new THREE.Mesh(shoeGeo, shoe); D.shoeL = new THREE.Mesh(shoeGeo, shoe); D.shoeR.castShadow = D.shoeL.castShadow = true; scene.add(D.shoeR, D.shoeL);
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
      case 'crash': return 'crash'; case 'china': return 'crash2'; case 'splash': return 'splash';
      case 'snare': case 'rimshot': case 'crossStick': case 'rhythm': return 'snare';
      case 'tom1': return 'tom1'; case 'tom2': return 'tom2'; case 'tom3': case 'floorTom': return 'floorTom'; case 'floorTom2': return 'floorTom2';
      case 'cowbell': case 'agogoHi': case 'agogoLo': return 'cowbell';
      default: return null;
    }
  }
  const FEET = { bass: 'R', hiHatPedal: 'L', cowbellFoot: 'L' };

  /* ---------- o motor ---------- */
  const st = { mounted: false };
  function mount(el, opts = {}) {
    const THREE = T(); if (!THREE) throw new Error('THREE não carregado');
    if (st.mounted) unmount();
    const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: !!opts.capture }); r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(r.domElement); r.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none';
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0d0705); scene.fog = new THREE.Fog(0x0d0705, 3.5, 8);
    const M = { chrome: new THREE.MeshStandardMaterial({ color: 0xdadde2, metalness: 1, roughness: 0.18 }), metal: new THREE.MeshStandardMaterial({ color: 0x8b8e94, metalness: 0.85, roughness: 0.35 }), dark: new THREE.MeshStandardMaterial({ color: 0x2b2b2f, metalness: 0.6, roughness: 0.45 }) };
    scene.environment = (() => { const pm = new THREE.PMREMGenerator(r); const env = new THREE.Scene(); env.background = new THREE.Color(0x2a160c);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe0b0 })); lamp.position.set(0, 3, 0); env.add(lamp);
      const l2 = lamp.clone(); l2.position.set(3, 1, -2); l2.material = new THREE.MeshBasicMaterial({ color: 0xff9a50 }); env.add(l2);
      const t = pm.fromScene(env, 0.04).texture; pm.dispose(); return t; })();
    // luz: principal quente de cima/frente, contra-luz e preenchimento fraco
    scene.add(new THREE.HemisphereLight(0xffd2a0, 0x1a0c06, 0.35));
    const key = new THREE.SpotLight(0xffd6a6, 2.4, 9, 0.75, 0.55, 1.4); key.position.set(-0.8, 3.0, -1.4); key.target.position.set(0.05, 0.7, -0.3); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0004; key.shadow.camera.near = 0.5; key.shadow.camera.far = 6; scene.add(key, key.target);
    const rim = new THREE.SpotLight(0xffb070, 1.6, 8, 0.8, 0.6, 1.4); rim.position.set(1.2, 2.6, 1.6); rim.target.position.set(0, 1, 0); scene.add(rim, rim.target);
    const fill = new THREE.PointLight(0xffc89a, 0.35, 6, 2); fill.position.set(0.3, 1.4, -1.8); scene.add(fill);
    buildRoom(scene); const P = buildKit(scene, M); const D = buildDrummer(scene, M);
    const cam = new THREE.PerspectiveCamera(40, 1, 0.03, 30);
    Object.assign(st, { mounted: true, el, r, scene, cam, P, D, hits: [], plan: null, src: null, srcKey: null, camId: opts.camera || 'auto', orbit: null, raf: 0, lastT: 0, idle0: performance.now() / 1000 });
    const ro = new ResizeObserver(resize); ro.observe(el); st.ro = ro; resize();
    // arrastar = girar a câmera em volta do baterista
    let drag = null; const cv = r.domElement;
    cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, o: st.orbit || orbitFromCam() }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) < 4 && !st.orbit) return;
      st.orbit = { yaw: drag.o.yaw - dx * 0.008, pitch: clamp(drag.o.pitch + dy * 0.006, -0.1, 1.45), dist: drag.o.dist, tgt: drag.o.tgt }; st.camId = 'livre'; if (opts.onCamera) opts.onCamera('livre'); });
    cv.addEventListener('pointerup', () => { drag = null; });
    cv.addEventListener('wheel', e => { e.preventDefault(); const o = st.orbit || orbitFromCam(); st.orbit = { ...o, dist: clamp(o.dist * (1 + e.deltaY * 0.001), 0.5, 4.5) }; st.camId = 'livre'; if (opts.onCamera) opts.onCamera('livre'); }, { passive: false });
    st.onCamera = opts.onCamera;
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
  const AUTO = [['aerea', 4.2], ['maos', 4.4], ['frente', 3.6], ['rosto', 3.2], ['caixa', 3.8], ['aerea', 3.4], ['maos', 3.8], ['frente', 4]];
  function setCamera(id) { st.camId = id; if (id !== 'livre') st.orbit = null; }
  function applyCamera(t) {
    const cam = st.cam;
    if (st.camId === 'livre' && st.orbit) { const o = st.orbit; cam.fov = 40; cam.position.set(o.tgt.x + o.dist * Math.sin(o.yaw) * Math.cos(o.pitch), o.tgt.y + o.dist * Math.sin(o.pitch), o.tgt.z + o.dist * Math.cos(o.yaw) * Math.cos(o.pitch)); cam.lookAt(o.tgt); cam.updateProjectionMatrix(); return; }
    let id = st.camId, local = t;
    if (id === 'auto' || !CAMS[id]) { const tot = AUTO.reduce((a, s) => a + s[1], 0); let x = ((t % tot) + tot) % tot; for (const [k, d] of AUTO) { if (x < d) { id = k; local = x / d; break; } x -= d; } }
    else local = (Math.sin(t * 0.25) + 1) / 2;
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
    let lastR = -9, lastL = -9, prevAlone = 'L';
    for (let i = 0; i < hits.length;) {
      let j = i; const t = hits[i].t; const grp = []; while (j < hits.length && hits[j].t - t < 0.004) grp.push(hits[j++]); i = j;
      const hand = [];
      for (const h of grp) {
        if (FEET[h.inst]) { (FEET[h.inst] === 'R' ? fR : fL).push({ t, vel: h.vel, inst: h.inst }); continue; }
        if (HATS.includes(h.inst)) hatEv.push({ t, open: h.inst === 'hiHatOpen' ? 1 : h.inst === 'hiHatHalf' ? 0.45 : 0 });
        const pc = pieceFor(h.inst); if (!pc || !P[pc]) continue;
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
        else if (t - lastR < 0.45 || t - lastL < 0.45) side = prevAlone === 'R' ? 'L' : 'R';   // notas seguidas: alterna (toque simples)
        else side = h.pt.x > 0.3 ? 'R' : (h.pc === 'crash' ? 'L' : 'R');
        prevAlone = side;
      }
      (side === 'R' ? R : L).push({ t, ...h }); if (side === 'R') lastR = t; else lastL = t;
    }
    st.plan = { R, L, fR, fL, hatEv, all: hits, end: hits.length ? hits[hits.length - 1].t + 1 : 0 };
  }

  // ponto de pegada (punho) para cada alvo: atrás e acima do ponto de toque
  function gripFor(pt, side) {
    const toD = V(0 - pt.x, 0, 0.2 - pt.z); toD.y = 0; toD.normalize();
    const g = pt.clone().add(toD.multiplyScalar(0.27)).add(V(side * 0.03, 0.17, 0)); return g;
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
    const gA = gripFor(pA, sgn), gB = gripFor(pB, sgn); const grip = gA.lerp(gB, lat).add(V(0, Math.max(0, lift) * 0.32, 0.0));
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
    ['ride', 'crash', 'crash2', 'splash'].forEach(pc => { const p = P[pc]; const [h, v] = lastHit(pc); const dt = t - h; const a = dt >= 0 && dt < 3 ? Math.exp(-dt * (pc === 'ride' ? 4 : 2.2)) * v : 0;
      p.wob.rotation.x = a * 0.11 * Math.sin(dt * 14); p.wob.rotation.z = a * 0.06 * Math.sin(dt * 11 + p.ax); p.wob.rotation.y = a * 0.3 * dt; });
    // chimbal: aberto ou fechado
    let open = 0; for (const e of plan.hatEv) { if (e.t <= t) open = e.open; else break; }
    const pedL = footAt(plan.fL, t); if (pedL > 0.5) open = 0;
    P.hat.upper.position.y = 0.885 + open * 0.022; const [hh, hv] = lastHit('hat'); const hdt = t - hh; const ha = hdt >= 0 && hdt < 1.5 ? Math.exp(-hdt * (open ? 3 : 14)) * hv : 0;
    P.hat.upper.rotation.x = ha * 0.08 * Math.sin(hdt * 20);
    // bumbo
    const pedR = footAt(plan.fR, t); P.pedal.board.rotation.x = 0.42 - pedR * 0.24; P.pedal.beater.rotation.x = 0.55 - pedR * 0.62;
    let bh = -9; for (const s of plan.fR) if (s.t <= t) bh = s.t; const bdt = t - bh; P.bass.head.scale.setScalar(1 + (bdt >= 0 && bdt < 0.2 ? Math.exp(-bdt * 25) * 0.01 : 0));
    P.hat.pedal.rotation.x = 0.36 * (1 - (open > 0 ? 0 : 1) * 0.3) - pedL * 0.18 + open * 0.15;
    // corpo: leve balanço no pulso e giro para o lado das mãos
    const hR = handAt(plan.R, t, 'R'), hL = handAt(plan.L, t, 'L');
    let bob = 0; for (const s of plan.fR) { const d = t - s.t; if (d >= 0 && d < 0.5) bob = Math.max(bob, Math.exp(-d * 8)); }
    const yaw = clamp((hR.grip.x + hL.grip.x) * 0.35, -0.25, 0.35);
    const T0 = D.torso; T0.position.set(0, 0.6 - bob * 0.006, 0.19); T0.rotation.set(-0.12 - bob * 0.02, -yaw, 0);
    D.headG.rotation.set(0.32 + bob * 0.05, yaw * 0.3 + 0.08 * Math.sin(t * 0.4), 0.03 * Math.sin(t * 0.7));
    T0.updateMatrixWorld(true);
    const shR = T0.localToWorld(V(0.19, 0.53, 0.0)), shL = T0.localToWorld(V(-0.19, 0.53, 0.0));
    [[hR, shR, D.armR, D.handR, D.stickR, 1], [hL, shL, D.armL, D.handL, D.stickL, -1]].forEach(([h, sh, arm, hand, stick, s]) => {
      const [E, Wc] = ik(sh, h.grip, 0.29, 0.27, sh.clone().add(V(s * 0.45, -0.45, 0.25)));
      place(arm[0], sh, E); place(arm[1], E, Wc);
      const dir = h.tip.clone().sub(Wc).normalize();
      hand.position.copy(Wc).add(dir.clone().multiplyScalar(0.025)); hand.quaternion.setFromUnitVectors(V(0, 0, -1), dir);
      stick.position.copy(Wc); stick.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
    });
    // pernas
    const hipR = T0.localToWorld(V(0.1, 0.0, -0.02)), hipL = T0.localToWorld(V(-0.1, 0.0, -0.02));
    const angR = 0.42 - pedR * 0.24; const heelR = V(0.14, 0.05 + pedR * 0.0, -0.05); const toeR = V(0.14, 0.04 + Math.sin(angR) * 0.25, -0.05 - Math.cos(angR) * 0.25);
    const ankR = heelR.clone().add(V(0, 0.08, -0.03)).add(V(0, pedR * 0.03, 0));
    const hpos = P.hat.pedal.getWorldPosition(V()); const angL = P.hat.pedal.rotation.x;
    const heelL = V(hpos.x, 0.05 + (open > 0 ? 0.05 : 0), hpos.z - 0.01); const toeL = V(hpos.x, 0.04 + Math.sin(angL) * 0.25, hpos.z - Math.cos(angL) * 0.25);
    const ankL = heelL.clone().add(V(0, 0.08, -0.03));
    [[hipR, ankR, D.legR, D.shoeR, heelR, toeR, 1], [hipL, ankL, D.legL, D.shoeL, heelL, toeL, -1]].forEach(([hip, ank, leg, shoe, heel, toe, s]) => {
      const [K, A] = ik(hip, ank, 0.45, 0.43, hip.clone().add(V(s * 0.1, 0.4, -1))); place(leg[0], hip, K); place(leg[1], K, A);
      shoe.position.copy(heel.clone().lerp(toe, 0.5)).add(V(0, 0.035, 0)); shoe.quaternion.setFromUnitVectors(V(0, 0, -1), toe.clone().sub(heel).normalize());
    });
  }

  function renderAt(t, camT) { if (!st.mounted) return; pose(t); applyCamera(camT == null ? t : camT); st.r.render(st.scene, st.cam); }
  function follow(fn) { st.src = fn; }
  function loop() {
    st.raf = requestAnimationFrame(loop);
    let t = null, wall = performance.now() / 1000;
    if (st.src) { const s = st.src(); if (s) { if (s.key !== st.srcKey && s.hits) { st.srcKey = s.key; setHits(typeof s.hits === 'function' ? s.hits() : s.hits); } t = s.t; } }
    if (t == null) { // parado: segura a última pose e respira
      t = st.idleT != null ? st.idleT : -5; st.camClock = (st.camClock || 0) + 1 / 60;
    } else { st.idleT = t + 3; st.camClock = t; }
    renderAt(t, st.camClock);
  }

  window.Drummer3D = { mount, unmount, setHits, follow, setCamera, renderAt, CAMS: Object.keys(CAMS), get shot() { return st.shot; }, get state() { return st; } };
})();
