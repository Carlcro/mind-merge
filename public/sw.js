// Mind Merge service worker — push notifications only.
// We don't cache assets here (TanStack Start handles delivery, and Cloudflare
// edges + browser HTTP cache are sufficient for now). The only job of this
// worker is to receive push events and surface them as native notifications,
// then route the click back into the app.

self.addEventListener('install', (event) => {
  // Activate immediately on first install — no need to wait for old SW unload
  // since we have no cache to migrate.
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('push', (event) => {
  // Server payload shape: { title, body, tag?, url?, icon?, badge? }
  // Fall back to a generic notification if the payload is missing or invalid
  // (some push services send empty payloads as keep-alives).
  let data = {}
  if (event.data) {
    try {
      data = event.data.json()
    } catch {
      try {
        data = { body: event.data.text() }
      } catch {
        data = {}
      }
    }
  }

  const title = data.title || 'Mind Merge'
  const options = {
    body: data.body || '',
    icon: data.icon || '/icons/icon-192.png',
    badge: data.badge || '/icons/icon-192.png',
    tag: data.tag,
    data: { url: data.url || '/' },
    // renotify so a second push with the same tag still vibrates / re-pings.
    renotify: !!data.tag,
  }

  event.waitUntil(
    (async () => {
      // If the app is already open and focused on the same page, skip the
      // notification — the in-app UI is already showing what happened.
      const all = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      })
      const targetUrl = options.data.url
      const focusedOnTarget = all.some((c) => {
        if (!c.focused) return false
        try {
          const u = new URL(c.url)
          return u.pathname === targetUrl || u.pathname + u.search === targetUrl
        } catch {
          return false
        }
      })
      if (focusedOnTarget) return
      await self.registration.showNotification(title, options)
    })(),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = (event.notification.data && event.notification.data.url) || '/'

  event.waitUntil(
    (async () => {
      const all = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      })
      // If the app is already open in any tab, focus it and navigate.
      for (const client of all) {
        if ('focus' in client) {
          await client.focus()
          if ('navigate' in client) {
            try {
              await client.navigate(target)
            } catch {
              /* cross-origin / nav blocked — fall through */
            }
          }
          return
        }
      }
      // Otherwise open a new window.
      if (self.clients.openWindow) {
        await self.clients.openWindow(target)
      }
    })(),
  )
})
