/* 山河九渡 · 场景查询与舞台尺寸 */
import { SCENES } from '../data/scenes.js';
import { S } from './state.js';
import { $ } from './util.js';

function curScene(){return SCENES.find(s=>s.id===S.scene)||SCENES[0]}
const sceneById=id=>SCENES.find(s=>s.id===id)||SCENES[0];
function stageSize(){const el=$('#stage');return {w:el.clientWidth||390,h:el.clientHeight||844}}

export { curScene, sceneById, stageSize };
