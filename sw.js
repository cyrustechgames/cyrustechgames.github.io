/* CGR offline service worker. VERSION and FILES are filled in by build.py. */
const VERSION='ws60-97808-b60';
const CACHE = 'cyrustech-' + VERSION;
const FILES = ["./", "index.html", "hub.js", "season.js", "manifest.webmanifest", "solitaire/", "solitaire/index.html", "sudoku/", "sudoku/index.html", "mines/", "mines/index.html", "mahjong/", "mahjong/index.html", "snake/", "snake/index.html", "chess/", "chess/index.html", "draughts/", "draughts/index.html", "four-in-a-row/", "four-in-a-row/index.html", "go/", "go/index.html", "block-puzzle/", "block-puzzle/index.html", "2048/", "2048/index.html", "reversi/", "reversi/index.html", "chinese-checkers/", "chinese-checkers/index.html", "code-breaker/", "code-breaker/index.html", "word-search/", "word-search/index.html", "tic-tac-toe/", "tic-tac-toe/index.html", "slice-and-juice/", "slice-and-juice/index.html", "water-sort/", "water-sort/index.html", "neon-pipes/", "neon-pipes/index.html", "bubble-pop/", "bubble-pop/index.html", "crossword/", "crossword/index.html", "river-crossing/", "river-crossing/index.html", "rooftop-rumpus/", "rooftop-rumpus/index.html", "pool-and-snooker/", "pool-and-snooker/index.html", "turbo-showdown/", "turbo-showdown/index.html", "toybox-defence/", "toybox-defence/index.html", "last-squad/", "last-squad/index.html", "frequent-flier/", "frequent-flier/index.html", "starfish-cove/", "starfish-cove/index.html", "harpoon-ahoy/", "harpoon-ahoy/index.html", "word-grid/", "word-grid/index.html", "mallet-garden/", "mallet-garden/index.html", "blackjack/", "blackjack/index.html", "tiny-tarmac/", "tiny-tarmac/index.html", "colour-pour/", "colour-pour/index.html", "sync.js", "sync-ui.js", "why-free.html", "prefs.js", "settings.html", "music.js", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png", "icons/cgr-logo.png"];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('cyrustech-') && k !== CACHE && k !== 'cyrustech-fonts').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    // Fonts: use the saved copy, refresh it in the background.
    e.respondWith(caches.open('cyrustech-fonts').then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  // Pages and files: network first so updates arrive, saved copy when offline.
  // Always revalidate with the server so new game versions arrive straight away (GitHub Pages caches for 10 minutes).
  const fresh = req.mode === 'navigate' || /\.(html|js|webmanifest|json)$|\/$/.test(url.pathname);
  e.respondWith(fetch(fresh ? new Request(req, { cache: 'no-cache' }) : req).then(r => {
    if (r && r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return r;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match(new URL('./', self.registration.scope).href))));
});
