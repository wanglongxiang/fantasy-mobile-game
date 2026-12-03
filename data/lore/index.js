/* 剑来 lore 访问层：代码只认 id，文案与资源路径都从这里取。 */
import { meta } from './packs/jianlai/meta.js';
import { sects, sectAlias } from './packs/jianlai/sects.js';
import { skills } from './packs/jianlai/skills.js';
import { geography, portals } from './packs/jianlai/geography.js';
import { characters } from './packs/jianlai/characters.js';
import { chapters } from './packs/jianlai/chapters.js';
import { terms } from './packs/jianlai/terms.js';
import { realms } from './packs/jianlai/realms.js';
import { assets } from './packs/jianlai/assets.js';
import { mobs } from './packs/jianlai/mobs.js';

export const LORE_PACK = 'jianlai';

const PACK = {
  meta,
  sects,
  skills,
  geography,
  portals,
  characters,
  chapters,
  terms,
  realms,
  assets,
  mobs
};

function pathGet(root, key) {
  if (key == null) return undefined;
  const parts = String(key).split('.');
  let cur = root;
  for (let i = 0; i < parts.length; i++) {
    if (cur == null) return undefined;
    cur = cur[parts[i]];
  }
  return cur;
}

export function L(key, fallback) {
  const v = pathGet(PACK, key);
  if (v === undefined || v === null) {
    return fallback === undefined ? key : fallback;
  }
  return v;
}

export function T(key, params) {
  const v = L(key);
  if (typeof v !== 'string') return v;
  return v.replace(/\{(\w+)\}/g, function (m, name) {
    return params && params[name] != null ? String(params[name]) : m;
  });
}

export function A(key, fallback) {
  if (key == null) return fallback || '';
  const v = assets[key] !== undefined ? assets[key] : pathGet(assets, key);
  return v || fallback || '';
}

export function term(id) {
  return terms[id] || null;
}

export function realmAt(lv) {
  const segs = realms.segments;
  const level = Math.max(1, Math.min(160, Number(lv) || 1));
  for (let i = 0; i < segs.length; i++) {
    if (level >= segs[i].from && level <= segs[i].to) return segs[i];
  }
  return segs[segs.length - 1];
}

export function realmLabel(lv) {
  const seg = realmAt(lv);
  return seg ? seg.label : L('realms.segments.0.label', '凡人');
}

export const SECT_IDS = Object.keys(sects);
export const SECT_ALIAS = sectAlias;
export const CHARACTER_IDS = Object.keys(characters);
export const CHAPTER_IDS = Object.keys(chapters);
export const SCENE_IDS = Object.keys(geography);

export { assets, chapters, characters, geography, meta, mobs, portals, realms, sectAlias, sects, skills, terms };
