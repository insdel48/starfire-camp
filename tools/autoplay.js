// 浏览器里自动试玩（只用于测试）：await import('/tools/autoplay.js'); await __level()
window.__log = [];
const w = ms => new Promise(r => setTimeout(r, ms));
const $$ = s => [...document.querySelectorAll(s)];
window.__solve = async (wrongFirst) => {
  const q = window.__q; const box = document.querySelector('.qbox'); if (!q || !box || box.classList.contains('solved')) return false;
  const tag = q.subj + '.' + q.kind + (wrongFirst ? '(错一次)' : '');
  try {
    if (q.tpl === 'choice') {
      const cards = $$('.qbox .card');
      if (wrongFirst) { cards.find(c => c.dataset.val !== String(q.answer))?.click(); await w(2500); }
      cards.find(c => c.dataset.val === String(q.answer)).click();
    } else if (q.tpl === 'keypad') {
      const keys = $$('.qbox .key');
      if (wrongFirst) { keys.find(k => k.textContent === String((q.answer + 1) % 10)).click(); document.querySelector('.qbox .go').click(); await w(2500); }
      for (const d of String(q.answer)) keys.find(k => k.textContent === d).click();
      document.querySelector('.qbox .go').click();
    } else if (q.tpl === 'slots') {
      for (const v of q.answer) { $$('.qbox .pool .block').find(b => b.dataset.val === v).click(); await w(150); }
      document.querySelector('.qbox .go')?.click();
    } else if (q.tpl === 'pair') {
      if (q.single) { document.querySelector(`.pcol:not(.right) [data-id="${q.single[0]}"]`).click(); await w(100); document.querySelector(`.pcol.right [data-id="${q.single[1]}"]`).click(); }
      else for (const o of q.left) { document.querySelector(`.pcol:not(.right) [data-id="${o.id}"]`).click(); await w(100); document.querySelector(`.pcol.right [data-id="${o.id}"]`).click(); await w(200); }
    } else if (q.tpl === 'spot') {
      const items = $$('.spot-item');
      if (wrongFirst) { items[0].click(); await w(2500); }
      items[items.length - 1].click();
    } else if (q.tpl === 'grid') {
      const p = q.pattern, target = p.g.map(r => [...r].reverse().map(Number)).flat(); const cells = $$('.cell.r'); const brushes = $$('.brush');
      for (let c = 1; c <= p.c.length; c++) { brushes[c - 1]?.click(); target.forEach((v, i) => v === c && cells[i].click()); }
      document.querySelector('.qbox .go').click();
    } else if (q.tpl === 'seq') {
      while (document.querySelector('.mushrooms.watch') || !document.querySelector('.mushrooms')) await w(200);
      await w(300); const ms = $$('.mush'); for (const i of q.seq) { ms[i].click(); await w(400); }
    } else if (q.tpl === 'mix') { for (const k of q.answer) { document.querySelector(`.paint[data-k="${k}"]`).click(); await w(300); } }
    window.__log.push(tag);
  } catch (e) { window.__log.push('ERR ' + tag + ' ' + e.message); }
  return true;
};
window.__next = async (wrong) => {
  const q0 = window.__q; await window.__solve(wrong);
  for (let t = 0; t < 80; t++) {
    await w(300);
    const ult = document.querySelector('.ult-btn:not([hidden])'); if (ult && ult.onclick) { ult.click(); ult.click(); ult.click(); window.__log.push('大招'); }
    if (document.querySelector('.big-chest')) return 'chest';
    if (window.__q !== q0 && document.querySelector('.qbox:not(.solved)')) { await w(1500); return window.__q.subj + '.' + window.__q.kind; }
  }
  return 'stuck';
};
window.__level = async () => { const out = []; for (let i = 0; i < 12; i++) { const r = await window.__next(i % 3 === 1); out.push(r); if (r === 'chest' || r === 'stuck') break; } return out; };
window.__chest = async () => {
  const c = document.querySelector('.big-chest'); for (let i = 0; i < 3; i++) { c.click(); await w(250); }
  for (let t = 0; t < 20; t++) { await w(500); document.querySelector('.reward-full')?.click(); if (document.querySelector('.rbar')) return document.querySelector('.rinfo').innerText; }
  return 'no bar';
};
