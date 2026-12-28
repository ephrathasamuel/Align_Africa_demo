// Keeps the site on the device, so it opens without a signal after the first visit.
// Pages come from the network first, so a new version is never held back. Files with a fingerprint in the name never change.
const BOX = 'align-1'
const home = new URL('./', self.location).href
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const box = await caches.open(BOX), page = await fetch(home, { cache: 'reload' }), html = await page.clone().text()
  await box.put(home, page)
  const css = [...html.matchAll(/(?:href|src)="(\.\/[^"]+)"/g)].map((m) => new URL(m[1], home).href)
  const more = (await Promise.all(css.filter((u) => u.endsWith('.css')).map(async (u) => [...(await (await fetch(u)).text()).matchAll(/url\(["']?([^)"']+)/g)].map((m) => new URL(m[1], u).href)))).flat()
  await box.addAll([...new Set([...css, ...more, new URL('./brand/logo-480.webp', home).href])].filter((u) => u.startsWith(home)))
  self.skipWaiting()
})()))
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('align-') && k !== BOX) await caches.delete(k); await self.clients.claim() })()))
self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url)
  if (q.method !== 'GET' || !u.href.startsWith(home) || q.headers.has('range')) return
  const fixed = /\/assets\/index-[\w-]+\.(js|css)$|\/fonts\//.test(u.pathname) && !u.pathname.includes('/phone/')
  e.respondWith((async () => {
    const box = await caches.open(BOX), kept = await box.match(q, { ignoreSearch: true })
    if (fixed && kept) return kept
    try { const r = await fetch(q); if (r.ok && r.status === 200) await box.put(q, r.clone()); return r } catch { return kept ?? (q.mode === 'navigate' && !u.pathname.includes('/phone/') ? await box.match(home) : undefined) ?? Response.error() }
  })())
})
