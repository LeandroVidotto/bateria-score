// Bateria Score — funciona sem internet depois da primeira abertura.
// Ao publicar uma versão nova, mude o número abaixo.
const CACHE = 'bateria-score-v44';
const FILES = ['./index.html', './manifest.json', './lame.min.js',
  './kit-estudio.json', './kit-estudio.mp3', './kit-perc.json', './kit-perc.mp3',
  './icon-192.png', './icon-512.png', './apple-touch-icon.png',
  './three.min.js', './bateria3d.js', './fonts/texgyreadventor-bold.otf'];   // Bateria 3D abre sem internet

self.addEventListener('install', e => {
  // cache: 'reload' busca da rede de verdade (sem a cópia antiga do navegador)
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))   // apaga as versões antigas (e os vídeos do baterista antigo)
    .then(() => self.clients.claim()));
});

// Página e código que muda a cada versão (index.html, bateria3d.js): rede primeiro, sem cópia velha do navegador;
// sem internet, usa a cópia guardada. Demais arquivos (sons, ícones, bibliotecas): cache primeiro;
// o que for baixado depois (outro timbre) fica guardado. A conferência de versão (sw.js) nunca passa pelo cache.
const FRESH = ['index.html', 'bateria3d.js'];
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || /\/sw\.js$/.test(url.pathname)) return;
  const file = req.mode === 'navigate' ? 'index.html' : url.pathname.split('/').pop();
  if (req.mode === 'navigate' || (FRESH.includes(file) && !url.search)) {
    const key = './' + file;
    e.respondWith(fetch(req.mode === 'navigate' ? new Request(url.href, { cache: 'no-cache', credentials: 'same-origin' }) : new Request(req, { cache: 'no-cache' })).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)); }
      return res;
    }).catch(() => caches.match(key)));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  })));
});
