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
    const sp = cyl(0.02, 0.02, 0.46, M.chrome, 10); sp.position.set(0, 0.23, 0.32); scene.add(sp);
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
      case 'crash': return 'crash'; case 'china': return 'crash2'; case 'splash': return 'splash';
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
  function buildMarks(scene, P) {
    const THREE = T(); const out = {};
    const mat = () => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
    ['snare', 'tom1', 'tom2', 'floorTom', 'floorTom2'].forEach(k => { const p = P[k]; const m = new THREE.Mesh(new THREE.RingGeometry(p.r * 0.8, p.r * 1.02, 56), mat()); m.rotation.x = -Math.PI / 2; m.position.y = p.d / 2 + 0.008; p.body.add(m); out[k] = m; });
    ['ride', 'crash', 'crash2', 'splash'].forEach(k => { const p = P[k]; const m = new THREE.Mesh(new THREE.RingGeometry(p.r * 0.5, p.r * 1.0, 56), mat()); m.rotation.x = -Math.PI / 2; m.position.y = 0.02 * (p.r / 0.25); p.wob.add(m); out[k] = m; });
    { const m = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.18, 48), mat()); m.rotation.x = -Math.PI / 2; m.position.y = 0.012; P.hat.upper.add(m); out.hat = m; }
    { const m = new THREE.Mesh(new THREE.RingGeometry(0.19, 0.262, 56), mat()); m.position.z = 0.212; P.bass.g.add(m); out.bass = m; }
    { const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.14), mat()); P.cowbell.g.add(m); out.cowbell = m; }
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
  const PIECES = { snare: ['snare'], bass: ['bass'], rack: ['tom1', 'tom2'], floor: ['floorTom', 'floorTom2'], cymbals: ['ride', 'crash', 'crash2', 'splash', 'hat'] };
  function pieceGroups(k) { return (PIECES[k] || []).map(n => st.P[n] && st.P[n].g).filter(Boolean); }
  function hardware() { const own = new Set(Object.values(st.P).map(p => p && p.g).filter(Boolean)); return st.kitObjs.filter(o => !own.has(o)); }
  function drummerObjs() { const D = st.D; const a = [D.stickR, D.stickL, D.shoeR, D.shoeL]; if (st.H) a.push(...st.H.meshes, ...st.H.root.children); else a.push(D.torso, D.handR, D.handL); return a; }
  function applyVis() {
    const ex = st.explode > 0.02, pv = k => st.parts[k] !== false;
    Object.keys(PIECES).forEach(k => pieceGroups(k).forEach(g => { g.visible = pv(k); }));
    hardware().forEach(o => { o.visible = pv('hardware') && !ex; });
    drummerObjs().forEach(o => { if (o) o.visible = pv('drummer') && !ex; });
    if (st.H && st.H.curls) st.H.curls.visible = st.look !== 'foto' && pv('drummer') && !ex;
    st.marks.bands.forEach(b => { b.userData.hide = ex || !pv('drummer'); });
  }
  function setViewer(on) {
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
  function setWire(on) { st.scene.traverse(o => { if (o.isMesh && (!st.stage || !isChild(o, st.stage))) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.wireframe = !!on; }); }); }
  function isChild(o, g) { while (o) { if (o === g) return true; o = o.parent; } return false; }
  function setLight(k) { st.key.intensity = 2.4 * k; st.rim.intensity = 1.6 * k; }
  function setPart(name, on) { st.parts[name] = !!on; applyVis(); }
  function setLook(look) {   // 'foto': camiseta cinza lisa, cabelo curto (sem cachos); 'leandro': camisa escura estampada, cabelo cacheado
    st.look = look; const H = st.H; if (!H) return;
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
    scene.environment = (() => { const pm = new THREE.PMREMGenerator(r); const env = new THREE.Scene(); env.background = new THREE.Color(0x1a0d07);
      const room = new THREE.Mesh(new THREE.BoxGeometry(9, 3.4, 8), new THREE.MeshBasicMaterial({ map: texWall(), side: THREE.BackSide, color: 0x8a6a55 })); room.position.y = 1.5; env.add(room);
      const soft = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshBasicMaterial({ color: 0xfff0d8, side: THREE.DoubleSide })); soft.position.set(-0.6, 3.1, -1); soft.rotation.x = Math.PI / 2; env.add(soft);
      [[-1.8, 2.3, -3], [1.9, 2.3, -3], [-2.2, 2.3, 1.6], [2.2, 2.3, 1.5]].forEach(p => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffb070 })); l.position.set(...p); env.add(l); });
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(9, 8), new THREE.MeshBasicMaterial({ color: 0x3a1c0e })); fl.rotation.x = -Math.PI / 2; fl.position.y = -0.2; env.add(fl);
      const t = pm.fromScene(env, 0.04).texture; pm.dispose(); return t; })();
    // luz: principal quente de cima/frente, contra-luz e preenchimento fraco
    scene.add(new THREE.HemisphereLight(0xffd2a0, 0x1a0c06, 0.35));
    const key = new THREE.SpotLight(0xffd6a6, 2.4, 9, 0.75, 0.55, 1.4); key.position.set(-0.8, 3.0, -1.4); key.target.position.set(0.05, 0.7, -0.3); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.camera.near = 0.5; key.shadow.camera.far = 6; scene.add(key, key.target);
    const rim = new THREE.SpotLight(0xffb070, 1.6, 8, 0.8, 0.6, 1.4); rim.position.set(1.2, 2.6, 1.6); rim.target.position.set(0, 1, 0); scene.add(rim, rim.target);
    const fill = new THREE.PointLight(0xffc89a, 0.35, 6, 2); fill.position.set(0.3, 1.4, -1.8); scene.add(fill);
    const c0 = scene.children.length; buildRoom(scene); const roomObjs = scene.children.slice(c0); const c1 = scene.children.length; const P = buildKit(scene, M); const kitObjs = scene.children.slice(c1);
    const D = buildDrummer(scene, M); const marks = buildMarks(scene, P);
    const cam = new THREE.PerspectiveCamera(40, 1, 0.03, 30);
    Object.assign(st, { mounted: true, marks, key, rim, roomObjs, kitObjs, M, viewer: false, stage: null, spin: 0, dragMode: 'orbit', explode: 0, look: 'leandro', parts: {}, colors: opts.colors !== false, H: null, Hhid: false, el, r, scene, cam, P, D, hits: [], plan: null, src: null, srcKey: null, camId: opts.camera || 'auto', orbit: null, raf: 0, lastT: 0, idle0: performance.now() / 1000 });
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
    if (opts.human !== false) loadHuman().then(d => { if (st.mounted && st.scene === scene) { st.H = buildHuman(scene, d); setLook(st.look); if (opts.onHuman) opts.onHuman(); } }).catch(e => console.warn('humano 3D', e));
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
    const hingeR = V(0.14, 0.03, -0.03), hingeL = P.hat.pedal.getWorldPosition(V());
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
    updateMarks(t, st.H ? st.hp : null);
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
