// 检查代码里引用的角色、宠物、背景图和全部语音文件都在。用法：node tools/check-assets.mjs
import fs from 'fs';
import * as D from '../js/data.js';
const miss = [];
const need = p => fs.existsSync(p) || miss.push(p);
for (const h of D.HEROES) for (const p of ['idle', 'windup', 'attack', 'guard']) need(`assets/img/chr/${h.id}_${p}.webp`);
for (const r of D.REGIONS) { need(`assets/img/bg/${r.bg}.webp`); for (const m of [...r.mons, r.boss]) for (const p of ['idle', 'attack', 'hurt']) need(`assets/img/chr/${m}_${p}.webp`); }
for (const p of D.PETS) need(`assets/img/pet/${p.id}.webp`);
for (const d of D.DECOR) need(`assets/img/obj/${d.id}.webp`);
for (const s of Object.values(D.SHEETS)) for (const k of s.split(' ')) need(`assets/img/obj/${k}.webp`);
for (const k of Object.keys(D.VOICE)) need(`assets/voice/${k}.mp3`);
for (const i of D.INSTR) need(`assets/inst/${i}_${i === 'drum' ? 'C3' : i === 'flute' || i === 'xylophone' ? 'C5' : 'C4'}.mp3`);
console.log('缺少文件', miss.length); console.log(miss.slice(0, 30).join('\n'));
process.exit(miss.length ? 1 : 0);
