/* 山河九渡 · 首页与装备图标 */
/* ================= 首页图标 / 装备图标 ================= */
const NAV_ICONS={
  pet:'<circle cx="7" cy="9.5" r="1.7"/><circle cx="12" cy="7.4" r="1.8"/><circle cx="17" cy="9.5" r="1.7"/><path d="M12 12.2c3 0 5 2.1 5 4.4 0 1.6-1.2 2.6-2.8 2.6-1 0-1.5-.5-2.2-.5s-1.2.5-2.2.5C8.2 19.2 7 18.2 7 16.6c0-2.3 2-4.4 5-4.4z"/>',
  equip:'<path d="M12 3l7 2.6v5.2c0 4.2-2.8 7.6-7 9.2-4.2-1.6-7-5-7-9.2V5.6z"/><path d="M12 8v6M9.6 10.6h4.8"/>',
  skill:'<path d="M7 4h10v16l-5-2.8L7 20z"/><path d="M9.6 8h4.8M9.6 11.4h4.8"/>',
  bag:'<path d="M7 9h10l1.3 10.1a1.9 1.9 0 0 1-1.9 2.1H7.6a1.9 1.9 0 0 1-1.9-2.1z"/><path d="M9.2 9V7.6a2.8 2.8 0 0 1 5.6 0V9"/>',
  task:'<rect x="5" y="4.5" width="14" height="16" rx="2.5"/><path d="M9 4.5V3h6v1.5M8.6 11.2l2 2 4-4"/>',
  daily:'<rect x="4" y="5.5" width="16" height="15" rx="2.5"/><path d="M8 3v4M16 3v4M4 10h16"/><path d="M8 14h2M14 14h2M8 17.4h2"/>',
  fight:'<path d="M5.5 4.5l5.5 5.5M4.5 9.5l4.5-4.5M18.5 4.5L13 10M19.5 9.5L15 5"/><path d="M9 15l-4.5 4.5M15 15l4.5 4.5M10 14.5l4 4"/>',
  shop:'<circle cx="12" cy="12" r="7.5"/><path d="M9 10h6M9 14h6M12 8v8"/>',
  guild:'<path d="M5 20V5.5l7-2 7 2V20"/><path d="M9 9h6M9 13h6M9 17h6"/>',
  map:'<circle cx="12" cy="12" r="8"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  char:'<circle cx="12" cy="8" r="3.2"/><path d="M5.5 20c.6-4 3-6 6.5-6s5.9 2 6.5 6"/>'
};
const EQ_ICONS={
  wep:'<path d="M20 5.5l4.5 4.5-12 12-4.5 1 1-4.5z"/><path d="M11 24.5l4.5 4.5M8.5 27l4.5 4.5"/>',
  hat:'<path d="M9 24.5h22"/><path d="M12 24.5l3-8 5 3.5 5-3.5 3 8"/>',
  clo:'<path d="M14.5 10.5L20 7.5l5.5 3L29.5 31h-19z"/><path d="M20 7.5V31"/>',
  belt:'<rect x="9" y="16" width="22" height="8" rx="2.4"/><rect x="17" y="14" width="6" height="12" rx="2"/>',
  shoe:'<path d="M13.5 7v13l-4 9h19.5c2.4 0 3.4-2.2 2.2-4.2l-5.2-8.3-5.5-1.8V7z"/>',
  acc:'<path d="M20 5.5l8.5 7-8.5 17-8.5-17z"/><path d="M11.5 12.5h17M20 5.5v24"/>'
};
const ITEM_ICONS={
  potion:'<path d="M15.5 6.5h9M17 6.5v8.2l-4.6 7.4a5 5 0 0 0 4.3 7.4h6.6a5 5 0 0 0 4.3-7.4L23 14.7V6.5"/><path d="M13 26.5h14"/>',
  mana:'<circle cx="20" cy="20" r="10"/><path d="M14.5 20a5.5 5.5 0 0 1 11 0 5.5 5.5 0 0 1-11 0"/><path d="M20 14.5v11"/>',
  stone:'<path d="M20 6l11 7v12l-11 7-11-7V13z"/><path d="M9 13l11 7 11-7M20 20v12"/>',
  wash:'<path d="M20 6c5 7 8 10.5 8 14a8 8 0 0 1-16 0c0-3.5 3-7 8-14z"/><path d="M16 22a4 4 0 0 0 4 4"/>',
  book:'<path d="M11 9h14a4 4 0 0 1 4 4v14H15a4 4 0 0 1-4-4z"/><path d="M15 13h10M15 18h10M15 23h6"/>',
  forge:'<path d="M8 24l5-8h14l5 8-3 7H11z"/><path d="M13 16h14"/>',
  egg:'<path d="M20 6c6 0 10 8 10 14a10 10 0 0 1-20 0C10 14 14 6 20 6z"/><path d="M15 22c1 3 3 4 5 4"/>',
  exp:'<path d="M12 6h11l6 6v22H12z"/><path d="M23 6v6h6M16 19h10M16 24h10M16 29h6"/>'
};
function navIcon(n){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(NAV_ICONS[n]||NAV_ICONS.char)+'</svg>'}
function eqIcon(slot,q,extra){
  const qq=typeof q==='number'?'q'+q:'noq';
  return '<span class="eqIc '+qq+(extra?' '+extra:'')+'"><svg viewBox="0 0 40 40" aria-hidden="true">'+(EQ_ICONS[slot]||EQ_ICONS.acc)+'</svg></span>';
}
function itemIcon(key,extra){
  return '<span class="itemIc'+(extra?' '+extra:'')+'"><svg viewBox="0 0 40 40" aria-hidden="true">'+(ITEM_ICONS[key]||ITEM_ICONS.stone)+'</svg></span>';
}

export { EQ_ICONS, ITEM_ICONS, NAV_ICONS, eqIcon, itemIcon, navIcon };
