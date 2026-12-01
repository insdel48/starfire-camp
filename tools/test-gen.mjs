// 题库自检：每科每区各出 300 题，检查答案在选项里、语音和图片都存在。用法：node tools/test-gen.mjs
import fs from 'fs';
import { VOICE } from '../js/data.js';
import { makeQuestion } from '../js/gen.js';
const fail = [];
const imgs = s => [...s.matchAll(/src="(assets\/img\/[^"]+)"/g)].map(m => m[1]);
const missingImg = new Set();
for (const subj of ['py', 'math', 'en', 'sci', 'art'])
  for (let r = 0; r < 5; r++)
    for (let i = 0; i < 300; i++) {
      const q = makeQuestion(subj, { region: r, mathLevel: r + 1 });
      const where = `${subj}.${q.kind} r${r}`;
      for (const k of [...q.voice, ...(q.after || []), ...(q.readout || []), ...(q.options || []).map(o => o.say).filter(Boolean),
        ...[...(q.left || []), ...(q.right || [])].map(o => o.say).filter(Boolean)])
        if (!VOICE[k]) fail.push(`${where} 缺语音 ${k}`);
      const html = JSON.stringify(q);
      for (const p of imgs(html.replace(/\\"/g, '"'))) if (!fs.existsSync(p)) missingImg.add(p);
      if (q.tpl === 'choice') {
        const vals = q.options.map(o => o.val);
        if (!vals.includes(q.answer)) fail.push(`${where} 答案不在选项里 ${q.answer} ${vals}`);
        if (new Set(vals.map(String)).size !== vals.length) fail.push(`${where} 选项重复 ${vals}`);
        if (vals.length < 2) fail.push(`${where} 选项太少`);
      }
      if (q.tpl === 'keypad' && !(Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 100)) fail.push(`${where} 答案异常 ${q.answer} ${q.stem}`);
      if (q.tpl === 'keypad' && !q.fallback.includes(q.answer)) fail.push(`${where} 备选不含答案`);
      if (q.kind === 'calc') { // 用算式本身核对答案
        const t = q.stem.replace(/<[^>]+>/g, '').replace(/\?/g, 'X').replace(/−/g, '-');
        const [l, rr] = t.split('=').map(x => x.trim());
        const ev = s => Function(`return (${s})`)();
        const X = q.answer;
        if (ev(l.replace('X', X)) !== ev(rr.replace('X', X))) fail.push(`${where} 算式不成立 ${t} X=${X}`);
        if (r === 0 && X > 20) fail.push(`${where} 一区超 20 ${t}`);
      }
      if (q.tpl === 'slots' && q.blocks.filter(b => q.answer.includes(b.val)).length < q.answer.length) fail.push(`${where} 方块不够拼`);
    }
console.log('问题', fail.length); console.log([...new Set(fail)].slice(0, 30).join('\n'));
console.log('缺图', missingImg.size, [...missingImg].slice(0, 20).join(' '));
process.exit(fail.length ? 1 : 0);
