// 파일 목록과 버전은 빌드할 때 vite.config.ts가 채운다.
const APP = 'app-' + __VERSION__
const FONTS = 'fonts-v1'
// 서버가 Vary: Origin을 보내면 미리 저장한 파일과 실제 요청이 어긋나 못 찾으므로 무시한다.
const ANY = { ignoreVary: true }

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(APP).then((c) => c.addAll(__FILES__)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== APP && k !== FONTS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin) return
  if (e.request.mode === 'navigate') {
    // 새 버전을 바로 받되, 오프라인이면 저장해 둔 화면을 연다.
    e.respondWith(fetch(e.request).catch(() => caches.match('/', ANY)))
  } else if (/\.woff2?$/.test(url.pathname)) {
    e.respondWith(
      caches.open(FONTS).then(async (c) => {
        const hit = await c.match(e.request, ANY)
        if (hit) return hit
        const res = await fetch(e.request)
        if (res.ok) c.put(e.request, res.clone())
        return res
      }),
    )
  } else {
    e.respondWith(caches.match(e.request, ANY).then((hit) => hit ?? fetch(e.request)))
  }
})
