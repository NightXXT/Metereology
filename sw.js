/* Service worker do Meteorology
   - Guarda as páginas e os arquivos do site no aparelho, assim o app
     abre mesmo sem internet (mostrando os últimos dados salvos).
   - Páginas: tenta a internet primeiro; sem sinal, usa a cópia guardada.
   - CSS/JS/fontes/ícones: usa a cópia e atualiza em segundo plano.
   - Dados do tempo e /api/ nunca são guardados aqui (sempre frescos). */
// Ao mudar CSS/JS, troque o ?v= no HTML e aqui, e suba este número.
const CACHE = 'meteorology-v8';
// As páginas (HTML) não entram aqui: a Vercel redireciona clima.html -> /clima
// (cleanUrls) e uma resposta redirecionada não pode ser usada como página.
// Elas são guardadas na primeira visita com internet.
const PRECACHE = [
  'manifest.json',
  'home.css?v=7', 'home.js?v=6', 'avisos.js?v=1', 'resumo.js?v=1', 'resumo.css?v=1', 'wx-icons.css?v=2', 'wx-icons.js?v=1', 'clima.css?v=2', 'page-transitions.css?v=6', 'page-transitions.js?v=6',
  'fonts/inter-latin.woff2', 'fonts/space-grotesk-latin.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png',
  'weather-base.css', 'design.css?v=5', 'sky-theme.css?v=7', 'sky-theme.js?v=7',
  'motion.css?v=5', 'motion.js?v=5', 'interface.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      // Um arquivo que faltar não impede a instalação dos outros
      Promise.all(PRECACHE.map((url) => cache.add(url).catch(() => null)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // APIs externas: direto da internet
  if (url.pathname.startsWith('/api/')) return;      // avisos: sempre frescos

  // Páginas: internet primeiro, cópia guardada como reserva
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && !res.redirected) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(url.pathname, copy)); }
          return res;
        })
        .catch(() => offlinePage(url.pathname))
    );
    return;
  }

  // Arquivos estáticos: cópia na hora + atualização em segundo plano
  // (respostas redirecionadas não são guardadas)
  event.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req)
        .then((res) => {
          if (res.ok && !res.redirected) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
          return res;
        })
        .catch(() => hit || caches.match(req, { ignoreSearch: true }));
      return hit || net;
    })
  );
});

// Sem internet: procura a página com e sem ".html" (por causa do cleanUrls)
async function offlinePage(pathname) {
  const base = pathname.replace(/\.html$/, '').replace(/\/index$/, '/');
  const tries = [pathname, base, base + '.html', base === '/' ? '/index.html' : null, base === '/' ? '/index' : null, '/', '/index.html'];
  for (const p of tries) {
    if (!p) continue;
    const hit = await caches.match(p, { ignoreSearch: true });
    if (hit) return hit;
  }
  return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sem internet</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0826;color:#f4f6ff;font-family:system-ui;text-align:center;padding:24px"><div><h1 style="font-size:1.5rem">Sem internet</h1><p>Conecte-se para ver a previsão do tempo.</p></div>',
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
