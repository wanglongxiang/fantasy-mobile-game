/* 山河九渡 · 离线缓存 */
const VERSION = 'jz-cache-v1';
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/art/char_fa.jpg',
  './assets/art/char_jian.jpg',
  './assets/art/char_shou.jpg',
  './assets/art/char_yin.jpg',
  './assets/art/mob_fire.jpg',
  './assets/art/mob_fox.jpg',
  './assets/art/mob_ghost.jpg',
  './assets/art/mob_plant.jpg',
  './assets/art/mob_sea.jpg',
  './assets/art/mob_snake.jpg',
  './assets/art/mob_stone.jpg',
  './assets/art/mob_wolf.jpg',
  './assets/art/scene_bamboo.jpg',
  './assets/art/scene_city.jpg',
  './assets/art/scene_demon.jpg',
  './assets/art/scene_desert.jpg',
  './assets/art/scene_peach.jpg',
  './assets/art/scene_ruins.jpg',
  './assets/art/scene_sea.jpg',
  './assets/art/scene_snow.jpg'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(VERSION).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k !== VERSION).map(k => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(VERSION).then(c => c.put('./index.html', copy)).catch(() => {});
        return res;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }
  event.respondWith(
    caches.match(req).then(hit => {
      if (hit) return hit;
      return fetch(req).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      });
    })
  );
});
