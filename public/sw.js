/* Aurum PWA — app shell cache with network-first navigation. */
const CACHE_NAME = 'aurum-shell-v2'

try {
  importScripts('./sw-assets.js')
} catch (error) {
  // The build step generates sw-assets.js; the fallback keeps the SW valid without it.
}

const PRECACHE = Array.isArray(self.__AURUM_ASSETS__) ? self.__AURUM_ASSETS__ : []
const APP_SHELL = Array.from(
  new Set([
    './',
    './index.html',
    './manifest.webmanifest',
    './favicon.svg',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/icon-maskable-512.png',
    './icons/apple-touch-icon.png',
    ...PRECACHE,
  ]),
)

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  // Navigation: network first so a new deploy is picked up, cached shell as fallback.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone()
          caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy))
          return response
        })
        .catch(() =>
          caches.match(request).then(
            (cached) =>
              cached ||
              caches.match('./index.html').then((shell) => shell || caches.match('./')),
          ),
        ),
    )
    return
  }

  // Hashed assets and static files: cache first, refresh in background.
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached
      return fetch(request).then((response) => {
        if (response.ok && response.type === 'basic') {
          const copy = response.clone()
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
        }
        return response
      })
    }),
  )
})
