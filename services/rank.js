/* 山河九渡 · 排行榜与竞技 client */

import { S } from '../core/state.js';

export function recordArena(win) {
  S.counts.arena = (S.counts.arena || 0) + 1;
  if (win) {
    S.arena.wins++;
    S.arena.pts += 24;
  } else {
    S.arena.lose++;
    S.arena.pts = Math.max(800, S.arena.pts - 12);
  }
  return S.arena;
}

export function recordEchoWin() {
  S.echoWins = (S.echoWins || 0) + 1;
  return S.echoWins;
}
