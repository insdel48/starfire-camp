// 7 套答题交互 + 调色锅。runQuestion 渲染一道题，答对后返回 {mistakes}。
import { say, sfx, instrument, tone, stopVoice, voiceBus } from './audio.js';
import { T, E, REDUCED, anim, enter, leave, stagger, flip, scaleOf, flyBetween } from './motion.js';
import { PAINT, MIX, img } from './data.js';
import { S, save } from './store.js';
import { pick, shuffle } from './gen.js';

const wait = ms => new Promise(r => setTimeout(r, ms));
const h = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const INST_NOTES = { piano: ['C4', 'E4', 'G4', 'C5'], violin: ['C4', 'E4', 'G4', 'C5'], flute: ['C5', 'E5', 'G5', 'C6'], xylophone: ['C5', 'E5', 'G5', 'C6'], trumpet: ['C4', 'E4', 'G4', 'C5'], drum: ['C3', 'C3', 'G3', 'C3'] };
const DEMO = { choice: 'demo_tap', keypad: 'demo_key', slots: 'demo_slot', pair: 'demo_pair', spot: 'demo_spot', grid: 'demo_grid', seq: 'demo_seq', mix: 'demo_tap' };

// hooks: wrong(n) 答错时战斗区演出；idle() 久未操作
export async function runQuestion(q, panel, hooks) {
  window.__q = q; // 方便自动化试玩
  if (hooks.signal?.aborted) return { mistakes: 0, aborted: true };
  // 上一题往下淡出，新题从下面浮上来
  const old = panel.querySelector('.qbox');
  if (old) await leave(old, { to: 'down', duration: T.fast });
  if (hooks.signal?.aborted) return { mistakes: 0, aborted: true }; // 换题过渡中退出
  panel.innerHTML = '';
  const box = h('div', `qbox tpl-${q.tpl} kind-${q.kind}`);
  const speaker = h('button', 'speaker', '<i></i>');
  const stem = h('div', 'stem', q.stem || '');
  const ans = h('div', 'answers');
  box.append(speaker, stem, ans); panel.append(box);
  // 正在读题时喇叭发出声波
  const onStart = () => speaker.classList.add('talking'), onEnd = () => speaker.classList.remove('talking');
  voiceBus.addEventListener('start', onStart); voiceBus.addEventListener('end', onEnd);
  let mistakes = 0, solved = false, idleT;
  const playPrompt = async (slow) => {
    await say([...q.voice, ...(q.readout && mistakes >= 1 ? q.readout : [])], { rate: slow ? 0.85 : 1 });
    if (!box.isConnected || solved) return;
    if (q.sound) await instrument(q.sound, INST_NOTES[q.sound]);
    if (q.pitch) { // 播第一个音时“1”亮，第二个音时“2”亮
      const cards = ans.querySelectorAll('.card');
      cards[0]?.classList.add('reading'); await instrument('piano', [q.pitch[0]], 0.9); cards[0]?.classList.remove('reading');
      cards[1]?.classList.add('reading'); await instrument('piano', [q.pitch[1]], 0.9); cards[1]?.classList.remove('reading');
    }
  };
  const resetIdle = () => { clearTimeout(idleT); if (!solved) idleT = setTimeout(() => { if (!box.isConnected) return; if (document.querySelector('.pause-m')) return resetIdle(); hooks.idle?.(); say('idle_hint'); resetIdle(); }, 25000); };
  box.addEventListener('pointerdown', resetIdle);
  speaker.onclick = () => { sfx('tap'); playPrompt(q.slowHint && mistakes >= 1); };

  const api = {
    box, stem, ans,
    get mistakes() { return mistakes; },
    async wrong(card) {
      mistakes++; sfx('no');
      if (card) { card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); }
      const m = mistakes;
      hooks.wrong?.(m);
      if (m === 2 && q.hint) revealHint(box, q.hint);
      await say(m >= 3 ? 'show_answer' : pick(['no0', 'no1', 'no2']));
      if (m === 2 && q.slowHint && box.isConnected && !solved) say(q.voice, { rate: 0.85 });
      return m;
    },
    hand(target) { showHand(box, target); },
  };

  const run = { choice, keypad, slots, pair, spot, grid, seq, mix }[q.tpl];
  let aborted = false, onAbort;
  const done = new Promise(res => {
    run(q, api, () => { solved = true; clearTimeout(idleT); res(); });
    // 退出战斗：结束等待、解绑、停掉计时
    onAbort = () => { aborted = solved = true; clearTimeout(idleT); res(); };
    hooks.signal?.addEventListener('abort', onAbort, { once: true });
  });
  // 先读题，第一次见到这种玩法时演示一下
  const first = !S.seenTpl[q.tpl];
  enter(stem, { from: 'up', duration: T.base });
  stagger(ans.querySelectorAll('.card, .block, .slot, .pc, .paint, .pot, .mush, .scene, .symgrid, .keypad'), { from: 'up', delay: 60 });
  playPrompt().then(async () => {
    if (!box.isConnected || aborted) return;
    api.afterPrompt?.();
    if (q.autoRead && q.options) for (const [i, o] of q.options.entries()) {
      if (solved) break; const c = ans.children[i]; c?.classList.add('reading'); await say(o.say); c?.classList.remove('reading');
    }
    if (first && !solved) { S.seenTpl[q.tpl] = 1; save(); api.hand(ans.querySelector('.card,.block,.key,.cell.r,.mush,.paint,.spot-item') || ans); say(DEMO[q.tpl]); }
  });
  resetIdle();
  await done;
  hooks.signal?.removeEventListener('abort', onAbort);
  voiceBus.removeEventListener('start', onStart); voiceBus.removeEventListener('end', onEnd); onEnd();
  if (aborted) return { mistakes, aborted: true };
  box.classList.add('solved');
  q.done?.(box); const res$ = box.querySelector('.py-result'); if (res$) enter(res$, { from: 'scale', duration: T.slow });
  if (q.fx) { q.fx(box); await new Promise(r => setTimeout(r, REDUCED ? 300 : 1000)); } // 让孩子看清实验结果
  return { mistakes };
}

// 提示出现：新加进来的提示内容淡入浮起，不是突然冒出来
function revealHint(box, hint) {
  const before = new Set(box.querySelectorAll('.stem *'));
  hint(box);
  const added = [...box.querySelectorAll('.stem *')].filter(n => !before.has(n));
  added.filter(n => !added.includes(n.parentElement)).forEach((n, i) => enter(n, { from: 'up', delay: i * 40 }));
}

const GO_HTML = '<span class="go-ic">⚔</span>出招';
function enableGo(go, on) {
  if (go.disabled && on) anim(go, [{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }, { transform: 'none' }], { duration: T.slow, easing: E.out, channel: 'ready' });
  go.disabled = !on;
}

function showHand(box, target) {
  if (!target) return;
  const hand = h('div', 'hand');
  const b = box.getBoundingClientRect(), t = target.getBoundingClientRect(), sc = scaleOf(box);
  hand.style.left = (t.left - b.left + t.width / 2) / sc + 'px'; hand.style.top = (t.top - b.top + t.height / 2) / sc + 'px';
  box.append(hand); setTimeout(() => hand.remove(), 2600);
  box.addEventListener('pointerdown', () => leave(hand, { duration: T.fast }), { once: true }); // 孩子一动手，小手就让开
}

// ---------- A 大图单选卡 ----------
function choice(q, api, solve) {
  const cards = q.options.map(o => {
    const c = h('button', `card ${q.cardClass || ''}`, o.html); c.dataset.val = String(o.val);
    c.onclick = async () => {
      if (c.disabled || api.box.classList.contains('solved')) return;
      if (String(o.val) === String(q.answer)) { c.classList.add('right'); cards.forEach(x => x.disabled = true); sfx('ok'); solve(); return; }
      if (api.mistakes >= 3) { sfx('tap'); return; }
      c.classList.add('dim'); c.disabled = true;
      const m = await api.wrong(c);
      if (m >= 3) cards.find(x => x.dataset.val === String(q.answer))?.classList.add('glow');
    };
    return c;
  });
  api.ans.classList.add(cards.length > 4 ? 'grid' : 'row'); api.ans.append(...cards);
}

// ---------- B 数字键盘 ----------
function keypad(q, api, solve) {
  let val = '', judging = false, fell = false;
  const boxEl = () => api.stem.querySelector('.box');
  const show = () => { const b = boxEl(); if (b) { b.textContent = val || '?'; b.classList.toggle('typed', !!val); anim(b, [{ transform: 'scale(1.12)' }, { transform: 'none' }], { duration: T.fast, easing: E.out, channel: 'type' }); } };
  const pad = h('div', 'keypad');
  const go = h('button', 'go', GO_HTML);
  for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0']) {
    const b = h('button', 'key' + (k === '⌫' ? ' bs' : ''), k);
    b.onclick = () => { if (judging || fell) return; sfx('tap'); if (k === '⌫') val = val.slice(0, -1); else if (val.length < 2 || (val === '10' && k === '0')) val = (val === '0' ? '' : val) + k; show(); enableGo(go, !!val); };
    pad.append(b);
  }
  go.disabled = true;
  go.onclick = async () => {
    if (!val || judging || fell) return;
    judging = true;
    if (Number(val) === q.answer) { sfx('ok'); boxEl()?.classList.add('right'); pad.classList.add('spent'); solve(); return; } // 键盘淡掉但留着位置，算式不挪动
    api.wrong(boxEl());
    const m = api.mistakes; if (m >= 2) fell = true; // 第二次错：键盘不再接受输入
    await new Promise(r => setTimeout(r, T.slow)); // 摇完就清空
    val = ''; show(); go.disabled = true; judging = false;
    if (!api.box.isConnected) return;
    if (m >= 2) { // 换成 3 个大选项
      await leave(pad, { duration: T.fast });
      const opts = { ...q, tpl: 'choice', options: q.fallback.map(v => ({ val: v, html: `<span class="num">${v}</span>` })) };
      api.ans.classList.add('fallback'); // 选项就出现在原来键盘的位置，题目不挪动
      choice(opts, { ...api, wrong: async c => { const n = await api.wrong(c); if (n >= 3) api.ans.querySelector(`[data-val="${q.answer}"]`)?.classList.add('glow'); return n; }, get mistakes() { return api.mistakes; } },
        () => { boxEl() && (boxEl().textContent = q.answer, boxEl().classList.add('right')); solve(); });
      stagger(api.ans.querySelectorAll('.card'), { from: 'up' });
    }
  };
  pad.append(go);
  api.ans.classList.add('kp'); api.ans.append(pad);
}

// ---------- C 点选/拖拽入槽 ----------
function slots(q, api, solve) {
  const n = q.answer.length;
  const row = h('div', 'slots ' + (q.slotClass || ''));
  const pool = h('div', 'pool');
  const slotEls = Array.from({ length: n }, (_, i) => { const s = h('div', 'slot', q.numbered ? `<i class="sn">${i + 1}</i>` : ''); row.append(s); return s; });
  const go = q.confirm ? h('button', 'go', GO_HTML) : null;
  const blocks = q.blocks.map(b => {
    const e = h('button', 'block ' + (q.slotClass || ''), b.html); e.dataset.val = b.val; e._b = b;
    e.onclick = () => { if (e._drag) return; place(e); };
    enableDrag(e, (x, y) => { const s = slotEls.find(s => hit(s, x, y)); if (s && e.parentElement === pool) place(e, s); else if (s && e.parentElement !== s && !s.querySelector('.block')) { fromPool(e, s); check(); } else if (!s && e.parentElement !== pool) { toPool(e); check(); } else snapBack(e); });
    pool.append(e); return e;
  });
  // 方块离开池子时原地留一个同样大的空位，别的方块不挪；回来时回到自己的空位
  const backT = []; // 判错后“退回”的计时：答对时全部取消
  const fromPool = (e, slot) => flip(e, () => { if (e.parentElement === pool) { const ph = h('span', 'ph'); e._home = ph; e.before(ph); } e.style.transform = ''; slot.append(e); });
  const toPool = e => flip(e, () => { e.style.transform = ''; if (e._home?.isConnected) { e._home.replaceWith(e); e._home = null; } else pool.append(e); });
  function place(e, target) {
    if (api.box.classList.contains('solved')) return;
    sfx('pop');
    if (e.parentElement !== pool) { toPool(e); check(); return; } // 点已放好的方块：飞回去
    const s = target && !target.querySelector('.block') ? target : slotEls.find(s => !s.querySelector('.block'));
    if (!s) { snapBack(e); return; }
    fromPool(e, s); check();
  }
  async function check() {
    const filled = slotEls.every(s => s.querySelector('.block'));
    if (go) enableGo(go, filled);
    if (filled && !go) judge();
  }
  async function judge() {
    const vals = slotEls.map(s => s.querySelector('.block')?.dataset.val);
    if (vals.every((v, i) => v === q.answer[i])) { backT.forEach(clearTimeout); sfx('ok'); slotEls.forEach(s => s.classList.add('right')); go?.remove(); blocks.forEach(b => b.disabled = true); solve(); return; }
    // 放错的退回
    slotEls.forEach((s, i) => { const b = s.querySelector('.block'); if (b && b.dataset.val !== q.answer[i]) { b.classList.add('shake'); backT.push(setTimeout(() => { b.classList.remove('shake'); if (b.parentElement !== s || api.box.classList.contains('solved')) return; toPool(b); if (go) go.disabled = true; }, T.slow)); } });
    const m = await api.wrong();
    if (m >= 2) guide(m);
  }
  function guide(m) { // 提示下一个该放的方块；第 3 次起只留最后一个让孩子自己放
    const i = slotEls.findIndex(s => !s.querySelector('.block') || s.querySelector('.block').dataset.val !== q.answer[slotEls.indexOf(s)]);
    if (i < 0) return;
    if (m >= 3) {
      slotEls.forEach((s, k) => { if (k < n - 1 && !s.querySelector('.block')) { const b = [...pool.querySelectorAll('.block')].find(b => b.dataset.val === q.answer[k]); if (b) fromPool(b, s); } });
    }
    const k = slotEls.findIndex(s => !s.querySelector('.block'));
    const b = [...pool.querySelectorAll('.block')].find(b => b.dataset.val === q.answer[k]);
    b?.classList.add('glow');
  }
  if (go) { go.disabled = true; go.onclick = judge; }
  api.ans.append(row, pool); if (go) api.ans.append(go);
}

// 拖拽：按住拖动，松手时回调落点；没落到目标就弹回
function enableDrag(el, onDrop) {
  let sx, sy, moved = false;
  el.addEventListener('pointerdown', e => {
    if (el.closest('.solved') || el._pid != null) return;
    sx = e.clientX; sy = e.clientY; moved = false; el._drag = false;
    const stageScale = scaleOf(document.getElementById('stage'));
    // 正在飞的方块被按住：从它此刻的位置接着拖
    const cs = getComputedStyle(el).transform; // 先读屏幕上此刻的样子，再停掉飞行
    el.getAnimations().forEach(a => a.cancel());
    const m0 = new DOMMatrix(cs === 'none' ? undefined : cs); const ox = m0.m41, oy = m0.m42;
    el.style.transform = cs === 'none' ? '' : `translate(${ox}px,${oy}px)`;
    try { el.setPointerCapture(e.pointerId); } catch {}
    const id = e.pointerId; el._pid = id;
    const move = ev => {
      if (ev.pointerId !== id) return;
      const dx = ev.clientX - sx, dy = ev.clientY - sy;
      if (!moved && Math.hypot(dx, dy) < 12) return;
      moved = true; el._drag = true; el.classList.add('dragging');
      const sc = stageScale;
      el.style.transform = `translate(${ox + dx / sc}px,${oy + dy / sc}px) scale(1.06)`;
    };
    const up = ev => {
      if (ev.pointerId !== id) return;
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); el.removeEventListener('lostpointercapture', up); el._pid = null;
      el.classList.remove('dragging');
      if (moved && ev.type === 'pointerup' && el.isConnected) { onDrop(ev.clientX, ev.clientY); setTimeout(() => (el._drag = false), 50); }
      else if (moved) { snapBack(el); setTimeout(() => (el._drag = false), 50); }
      else el.style.transform = '';
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
  });
}
function snapBack(el) {
  const from = el.style.transform; el.style.transform = '';
  if (from) anim(el, [{ transform: from }, { transform: 'none' }], { duration: T.base, easing: E.out, channel: 'flip' });
}
function hit(el, x, y) { const r = el.getBoundingClientRect(); const pad = 30; return x > r.left - pad && x < r.right + pad && y > r.top - pad && y < r.bottom + pad; }

// ---------- D 两两配对 ----------
function pair(q, api, solve) {
  const wrap = h('div', 'pairs');
  const L = h('div', 'pcol'), R = h('div', 'pcol right');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.classList.add('plines');
  let sel = null, matched = 0;
  const need = q.single ? 1 : q.left.length;
  const colors = ['#e8453c', '#3c7ae8', '#46b84a'];
  const mk = (o, side) => {
    const c = h('button', 'card pc', o.html); c.dataset.id = o.id; c.dataset.side = side;
    c.onclick = async () => {
      if (c.classList.contains('done') || api.box.classList.contains('solved')) return;
      sfx('tap'); if (o.say && side === 'L' && q.subj === 'en') say(o.say);
      if (!sel || sel.dataset.side === side) { sel?.classList.remove('sel'); sel = c; c.classList.add('sel'); return; }
      const a = side === 'L' ? c : sel, b = side === 'L' ? sel : c; sel.classList.remove('sel'); sel = null;
      const ok = q.single ? (a.dataset.id === q.single[0] && b.dataset.id === q.single[1]) : a.dataset.id === b.dataset.id;
      if (ok) {
        const col = colors[matched % 3]; matched++;
        [a, b].forEach(x => { x.classList.add('done'); x.style.setProperty('--mc', col); });
        drawLine(a, b, col); sfx('ok');
        if (matched >= need) { [...wrap.querySelectorAll('.pc')].forEach(x => x.disabled = true); solve(); }
      } else {
        a.classList.remove('shake'); void a.offsetWidth; a.classList.add('shake');
        const m = await api.wrong(b);
        if (m >= 2) { // 提示一对
          const id = q.single ? q.single[0] : [...L.children].find(x => !x.classList.contains('done'))?.dataset.id;
          const id2 = q.single ? q.single[1] : id;
          L.querySelector(`[data-id="${id}"]`)?.classList.add('glow'); R.querySelector(`[data-id="${id2}"]`)?.classList.add('glow');
        }
      }
    };
    return c;
  };
  function drawLine(a, b, col) {
    const pos = el => { let x = 0, y = 0, n = el; while (n && n !== wrap) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } return { x, y, w: el.offsetWidth, h: el.offsetHeight }; };
    const ra = pos(a), rb = pos(b);
    const ln = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    ln.setAttribute('x1', ra.x + ra.w); ln.setAttribute('y1', ra.y + ra.h / 2);
    ln.setAttribute('x2', rb.x); ln.setAttribute('y2', rb.y + rb.h / 2);
    ln.setAttribute('stroke', col); svg.append(ln);
    const len = Math.hypot(ln.x2.baseVal.value - ln.x1.baseVal.value, ln.y2.baseVal.value - ln.y1.baseVal.value);
    ln.style.strokeDasharray = len; anim(ln, [{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: T.base, easing: E.out });
  }
  q.left.forEach(o => L.append(mk(o, 'L'))); q.right.forEach(o => R.append(mk(o, 'R')));
  wrap.append(L, svg, R); api.ans.append(wrap);
}

// ---------- E 场景热区 ----------
function spot(q, api, solve) {
  const sc = q.scene;
  const scene = h('div', 'scene'); scene.style.backgroundImage = `url(assets/img/bg/${sc.bg}.webp)`;
  const items = [...sc.ok.map(x => [...x, false]), [...sc.odd, true]];
  for (const [k, x, y, w, odd] of items) {
    const it = h('button', 'spot-item', `<img src="${img(k)}" alt="">`);
    Object.assign(it.style, { left: x + '%', top: y + '%', width: w + '%' });
    it.onclick = async () => {
      if (api.box.classList.contains('solved')) return;
      if (odd) { it.classList.add('right'); sfx('ok'); solve(); return; }
      if (api.mistakes >= 3) return;
      const m = await api.wrong(it.firstChild);
      if (m >= 2) it.parentElement.querySelectorAll('.spot-item')[items.length - 1].classList.add(m >= 3 ? 'glow' : 'pulse');
    };
    scene.append(it);
  }
  scene.onclick = e => { if (e.target === scene) sfx('tap'); };
  api.ans.append(scene);
}

// ---------- F 像素填格（对称）----------
function grid(q, api, solve) {
  const p = q.pattern, rows = p.g.length, cols = p.g[0].length;
  const target = p.g.map(r => [...r].reverse().map(Number)); // 右半边 = 左半边镜像
  const cur = target.map(r => r.map(() => 0));
  const ncol = p.c.length;
  let brush = 1;
  const wrap = h('div', 'symgrid');
  const left = h('div', 'half'), right = h('div', 'half r');
  left.style.gridTemplateColumns = right.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
  p.g.forEach(r => [...r].forEach(v => { const c = h('i', 'cell'); if (+v) c.style.background = p.c[+v - 1]; left.append(c); }));
  const cells = [];
  target.forEach((r, y) => r.forEach((v, x) => {
    const c = h('button', 'cell r'); c.onclick = () => {
      if (api.box.classList.contains('solved')) return;
      sfx('tap'); cur[y][x] = cur[y][x] === brush ? 0 : brush; paint(c, cur[y][x]); c.classList.remove('glow');
      anim(c, [{ transform: 'scale(.82)' }, { transform: 'none' }], { duration: T.fast, easing: E.out, channel: 'paint' });
    };
    cells.push([c, y, x]); right.append(c);
  }));
  const paint = (c, v) => (c.style.background = v ? p.c[v - 1] : '');
  wrap.append(left, h('div', 'mirror'), right);
  const tools = h('div', 'brushes');
  if (ncol > 1) p.c.forEach((col, i) => { const b = h('button', 'brush' + (i === 0 ? ' on' : '')); b.style.background = col; b.onclick = () => { brush = i + 1; tools.querySelectorAll('.brush').forEach(x => x.classList.remove('on')); b.classList.add('on'); sfx('tap'); }; tools.append(b); });
  const go = h('button', 'go', GO_HTML);
  go.onclick = async () => {
    const bad = cells.filter(([c, y, x]) => cur[y][x] !== target[y][x]);
    if (!bad.length) { sfx('ok'); go.remove(); solve(); return; }
    const m = await api.wrong(right);
    if (m >= 3) bad.slice(0, -1).forEach(([c, y, x], i) => { cur[y][x] = target[y][x]; paint(c, cur[y][x]); anim(c, [{ transform: 'scale(.6)', opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: T.base, delay: i * 40, fill: 'backwards' }); });
    if (m >= 2) cells.filter(([c, y, x]) => cur[y][x] !== target[y][x]).forEach(([c]) => c.classList.add('glow'));
  };
  tools.append(go);
  api.ans.append(wrap, tools);
}

// ---------- G 顺序点按（蘑菇节奏）----------
function seq(q, api, solve) {
  const NOTES = ['C5', 'E5', 'G5', 'C6'], COL = ['#e8453c', '#ffd23a', '#46b84a', '#3c7ae8'];
  const row = h('div', 'mushrooms');
  const ms = NOTES.map((n, i) => {
    const b = h('button', 'mush', `<span class="cap" style="--c:${COL[i]}"></span><span class="stalk"></span>`);
    b.onclick = () => tap(i); row.append(b); return b;
  });
  let pos = 0, playing = false;
  const flash = async (i, d = 380) => { if (!row.isConnected) return; ms[i].classList.add('lit'); instrument('xylophone', [NOTES[i]]); await wait(d); ms[i].classList.remove('lit'); await wait(120); };
  async function demo(slow = false) {
    playing = true; pos = 0; row.classList.add('watch');
    await wait(400);
    for (const i of q.seq) { if (!row.isConnected) return; await flash(i, slow ? 600 : 380); }
    row.classList.remove('watch'); playing = false;
    if (!row.isConnected) return;
    ms.forEach((m, i) => anim(m, [{ transform: 'none' }, { transform: 'translateY(-12px)' }, { transform: 'none' }], { duration: T.slow, delay: i * 50, easing: E.out, decor: true }));
    if (api.mistakes >= 3) ms[q.seq[0]].classList.add('glow');
  }
  async function tap(i) {
    if (playing || api.box.classList.contains('solved')) return;
    ms.forEach(m => m.classList.remove('glow'));
    flash(i, 250);
    if (i === q.seq[pos]) {
      pos++;
      if (pos === q.seq.length) { await wait(300); sfx('ok'); solve(); return; }
      if (api.mistakes >= 3) ms[q.seq[pos]].classList.add('glow');
    } else { await api.wrong(ms[i]); await demo(api.mistakes >= 2); }
  }
  api.ans.append(row);
  const again = h('button', 'mini', '↻ 再看一遍'); again.onclick = () => !playing && demo(true);
  api.ans.append(again);
  api.afterPrompt = () => demo();
}

// ---------- 调色锅 ----------
function mix(q, api, solve) {
  const target = h('div', 'potion', `<span style="--c:${q.color}"></span>`);
  api.stem.append(target);
  const pot = h('div', 'pot', '<span class="liquid"></span>');
  const shelf = h('div', 'shelf');
  let inPot = [];
  const liquid = pot.querySelector('.liquid');
  for (const [k, col] of Object.entries(PAINT)) {
    const b = h('button', 'paint', `<span style="--c:${col}"></span>`); b.dataset.k = k;
    b.onclick = async () => {
      if (inPot.length >= 2 || inPot.includes(k) || api.box.classList.contains('solved')) return;
      sfx('pop'); say('paint_' + k); inPot.push(k); b.classList.add('used');
      const n = inPot.length;
      const drop = h('i', 'drop'); drop.style.background = col;
      await flyBetween(drop, b, pot, api.box, { size: 34, lift: 60, duration: T.slow });
      liquid.classList.remove('drain');
      liquid.style.backgroundColor = n === 1 ? col : (MIX[inPot.slice().sort().join('+')] || [0, '#777'])[1];
      liquid.classList.add('fill' + n);
      if (n === 2) {
        await wait(T.slow + 200);
        const key = inPot.slice().sort().join('+');
        if (key === q.answer.slice().sort().join('+')) { sfx('ok'); pot.classList.add('right'); solve(); return; }
        const m = await api.wrong(pot);
        liquid.classList.add('drain'); await wait(T.slow); inPot = []; liquid.className = 'liquid';
        shelf.querySelectorAll('.paint').forEach(p => { p.classList.remove('used'); p.classList.toggle('glow', m >= 2 && q.answer.includes(p.dataset.k) && (m >= 3 || p.dataset.k === q.answer[0])); });
      }
    };
    shelf.append(b);
  }
  api.ans.append(shelf, pot);
}
