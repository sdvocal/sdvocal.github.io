/* 피클 비서실 — 오프라인 껍데기 캐시. 암호문만 캐시하며 평문은 저장하지 않습니다. */
const CACHE = 'pickle-office-v2';
const SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // 데이터(암호문)와 내비게이션은 네트워크 우선 → 최신 유지
  if (url.pathname.endsWith('/data.enc.json') || req.mode === 'navigate') {
    // ?t= 캐시버스터는 매번 달라지므로 캐시에는 정규 URL 하나로만 저장한다
    const key = new Request(url.origin + url.pathname);
    e.respondWith(
      fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(key, copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match(key).then((r) => r || caches.match('./index.html')))
    );
    return;
  }
  // 정적 자원은 캐시 우선
  e.respondWith(caches.match(req).then((r) => r || fetch(req)));
});
