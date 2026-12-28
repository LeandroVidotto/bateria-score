// Bateria Score — funciona sem internet depois da primeira abertura.
// Ao publicar uma versão nova, mude o número abaixo.
const CACHE = 'bateria-score-v107';
const FILES = ['./index.html', './manifest.json', './lame.min.js',
  './kit-estudio.json', './kit-estudio.mp3', './kit-perc.json', './kit-perc.mp3', './kit-pratos.json', './kit-pratos.mp3',
  './icon-192.png', './icon-512.png', './apple-touch-icon.png',
  './metodo-vinnie.js', './three.min.js', './bateria3d.js', './gltfloader.js', './fonts/texgyreadventor-bold.otf'];   // Bateria 3D abre sem internet
// Modelos 3D (grandes): baixados à parte, para uma falha neles não cancelar a atualização do app.
// Ao mudar um modelo, troque o NOME do arquivo (aqui e no bateria3d.js): assim nenhum cache entrega a cópia velha.
const BIG = ['./leandro.glb', './bateria-v101.glb', './kit-burst-v106.glb', './pedal-v107.glb'];

self.addEventListener('install', e => {
  // cache: 'reload' busca da rede de verdade (sem a cópia antiga do navegador)
  // a página e o bateria3d.js já entram na versão do GitHub (mais nova que a do servidor do app, se ele estiver atrasado)
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))
    .then(() => Promise.all(Object.keys(FRESH).map(f => fetch(GH + f + '?m=' + Date.now(), { mode: 'cors', cache: 'no-store' })
      .then(async r => { if (r.ok) await c.put('./' + f, new Response(await r.arrayBuffer(), { status: 200, headers: { 'Content-Type': FRESH[f] } })); }).catch(() => {})))))
    .then(async () => {
      // o modelo que não mudou é aproveitado do cache anterior; o novo é baixado agora ou, se falhar, ao abrir a Bateria 3D
      const c = await caches.open(CACHE);
      await Promise.all(BIG.map(async f => { try { const h = await caches.match(f); if (h) await c.put(f, h); else await c.add(new Request(f, {cache: 'reload'})); } catch (e) {} }));
    })
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))   // apaga as versões antigas (e os vídeos do baterista antigo)
    .then(() => self.clients.claim()));
});

// Página e código que muda a cada versão (index.html, bateria3d.js): buscados direto do GitHub, que entrega a versão
// nova poucos minutos depois de publicada (o servidor do app às vezes demora horas para trocar a cópia);
// se o GitHub não responder, o servidor do app; sem internet, a cópia guardada.
// Demais arquivos (sons, ícones, bibliotecas): cache primeiro; o que for baixado depois (outro timbre) fica guardado.
// A conferência de versão (sw.js) nunca passa pelo cache.
const GH = 'https://raw.githubusercontent.com/LeandroVidotto/bateria-score/main/';
const FRESH = { 'index.html': 'text/html; charset=utf-8', 'bateria3d.js': 'text/javascript; charset=utf-8' };
async function fresh(file, req, url) {
  const keep = res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./' + file, copy)); return res; };
  try {
    const r = await fetch(GH + file + '?m=' + Math.floor(Date.now() / 60000), { mode: 'cors', cache: 'no-store' });
    if (r.ok) return keep(new Response(await r.arrayBuffer(), { status: 200, headers: { 'Content-Type': FRESH[file] } }));
  } catch (e) {}
  try {
    const r = await fetch(req.mode === 'navigate' ? new Request(url.href, { cache: 'no-cache', credentials: 'same-origin' }) : new Request(req, { cache: 'no-cache' }));
    if (r.ok) return keep(r);
  } catch (e) {}
  return (await caches.match('./' + file)) || Response.error();
}
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || /\/sw\.js$/.test(url.pathname)) return;
  const file = req.mode === 'navigate' ? 'index.html' : url.pathname.split('/').pop();
  if (req.mode === 'navigate' || (FRESH[file] && !url.search)) { e.respondWith(fresh(file, req, url)); return; }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  })));
});
