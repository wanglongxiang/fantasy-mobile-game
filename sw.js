/* 山河九渡 · 离线缓存 */
const VERSION = 'jz-cache-v10';
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/icon-192.png',
  './assets/icon-512.png',

  './main.js',

  './core/api.js',
  './core/audio.js',
  './core/save.js',
  './core/scene.js',
  './core/state.js',
  './core/track.js',
  './core/util.js',

  './data/achievements.js',
  './data/arena.js',
  './data/guild.js',
  './data/index.js',
  './data/items.js',
  './data/lore/index.js',
  './data/lore/packs/jianlai/assets.js',
  './data/lore/packs/jianlai/chapters.js',
  './data/lore/packs/jianlai/characters.js',
  './data/lore/packs/jianlai/geography.js',
  './data/lore/packs/jianlai/meta.js',
  './data/lore/packs/jianlai/mobs.js',
  './data/lore/packs/jianlai/realms.js',
  './data/lore/packs/jianlai/sects.js',
  './data/lore/packs/jianlai/skills.js',
  './data/lore/packs/jianlai/terms.js',
  './data/main.js',
  './data/mobs.js',
  './data/quests.js',
  './data/scenes.js',
  './data/sects.js',

  './services/auth.js',
  './services/battle.js',
  './services/guild.js',
  './services/inventory.js',
  './services/player.js',
  './services/quest.js',
  './services/rank.js',
  './services/signin.js',

  './systems/achievements.js',
  './systems/arena.js',
  './systems/battle.js',
  './systems/chat.js',
  './systems/dungeon.js',
  './systems/equipment.js',
  './systems/guide.js',
  './systems/guild.js',
  './systems/npc.js',
  './systems/progression.js',
  './systems/quest.js',
  './systems/sect.js',
  './systems/signin.js',
  './systems/weather.js',
  './systems/world.js',

  './ui/create.js',
  './ui/dialogue.js',
  './ui/format.js',
  './ui/home.js',
  './ui/hud.js',
  './ui/icons.js',
  './ui/sheet.js',
  './ui/toast.js',

  './ui/panels/arena.js',
  './ui/panels/bag.js',
  './ui/panels/char.js',
  './ui/panels/daily.js',
  './ui/panels/dungeon.js',
  './ui/panels/equip.js',
  './ui/panels/fight.js',
  './ui/panels/guild.js',
  './ui/panels/map.js',
  './ui/panels/mount.js',
  './ui/panels/pet.js',
  './ui/panels/seal.js',
  './ui/panels/shop.js',
  './ui/panels/skill.js',
  './ui/panels/task.js',

  './ui/styles/base.css',
  './ui/styles/panels.css',
  './ui/styles/world.css',
  './ui/styles/responsive.css'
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
