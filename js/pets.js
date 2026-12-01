// 宠物蛋与宠物成长：答对题给窝里的蛋加热，热够了在营地敲开；宠物喂食、出战积累经验，会长大。
import * as D from './data.js';
import { S, save } from './store.js';
import { pick } from './gen.js';

export const EGG = { c: { need: 12, shiny: .05, name: '普通蛋' }, r: { need: 18, shiny: .3, name: '星星蛋' }, g: { need: 25, shiny: 1, name: '彩虹蛋' } };
export const STAGE_XP = [0, 15, 40]; // 宝宝 → 小伙伴 → 长大
export const stageOf = id => { const xp = S.petXp?.[id] || 0; return xp >= STAGE_XP[2] ? 2 : xp >= STAGE_XP[1] ? 1 : 0; };
export const petImg = id => stageOf(id) === 2 ? `assets/img/pet/adult_${id}.webp` : `assets/img/pet/${id}.webp`;
export const petCls = id => `pet-st${stageOf(id)}${S.shiny?.includes(id) ? ' shiny' : ''}`;
export const eggImg = () => { const n = S.nest; if (!n) return ''; const k = n.heat >= n.need ? 2 : n.heat >= n.need / 2 ? 1 : 0; return D.img(`egg_${n.type}${k}`); };
export const eggReady = () => !!S.nest && S.nest.heat >= S.nest.need;

// 给一颗蛋（窝里已有蛋就不给）。返回蛋的种类或 null
export function giveEgg(type) {
  if (S.nest) return null;
  S.nest = { type, heat: 0, need: EGG[type].need }; save();
  return type;
}
// 每答对一题：蛋加热；出战宠物加经验。返回 { eggReady: 刚刚热好, grew: 刚刚长大的宠物 }
export function onCorrect() {
  const out = {};
  if (S.nest && S.nest.heat < S.nest.need) { S.nest.heat++; if (S.nest.heat === S.nest.need) out.eggReady = true; }
  if (S.pet) out.grew = addXp(S.pet, 1);
  save(); return out;
}
export function addXp(id, n) {
  S.petXp ||= {};
  const before = stageOf(id); S.petXp[id] = (S.petXp[id] || 0) + n; const after = stageOf(id);
  save(); return after > before ? id : null;
}
// 敲开蛋：随机一只宠物；彩虹蛋一定是闪光的。已有的宠物再孵到：变成闪光，或者加很多经验
export function hatch() {
  const n = S.nest; if (!n) return null;
  const fresh = D.PETS.filter(p => !S.pets.includes(p.id)); // 先孵出还没有的宠物，不让孩子抽到重复的失望
  const id = pick(fresh.length ? fresh : D.PETS).id, shinyRoll = Math.random() < EGG[n.type].shiny;
  S.shiny ||= [];
  let result;
  if (!S.pets.includes(id)) { S.pets.push(id); if (shinyRoll) S.shiny.push(id); result = { id, isNew: true, shiny: shinyRoll }; }
  else if (shinyRoll && !S.shiny.includes(id)) { S.shiny.push(id); result = { id, isNew: false, shiny: true }; }
  else { addXp(id, 20); result = { id, isNew: false, shiny: false, xp: 20 }; }
  if (!S.pet) S.pet = id;
  S.nest = null; save();
  return result;
}
// 宝箱随机等级：三星更容易开出金宝箱
export function chestTier(stars) {
  const r = Math.random();
  if (r < (stars >= 3 ? .3 : .12)) return 'gold';
  if (r < .45) return 'silver';
  return 'wood';
}
export const randomEggType = () => (Math.random() < .15 ? 'g' : Math.random() < .4 ? 'r' : 'c');
export const FOOD = ['apple', 'carrot', 'corn', 'cake', 'strawberry', 'banana'];
export const FEED_PRICE = 5;
