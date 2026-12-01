// 出题：每道题返回一个描述对象，由 tpl.js 渲染。
import * as D from './data.js';
import { clockSVG, cubesSVG, lineSVG, balloonSVG, dotsHTML, paletteHTML } from './draw.js';

export const rnd = n => Math.floor(Math.random() * n);
export const pick = a => a[rnd(a.length)];
export const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const sample = (a, k) => shuffle(a).slice(0, k);
const pickNot = (a, not) => pick(a.filter(x => !not.includes(x)));
// 数字选项：正确答案 + 3 个相近的错误答案（都大于等于 0）
export const numOpts = (ans, extra = [], k = 4) => shuffle([ans, ...sample([...new Set([ans + 1, ans - 1, ans + 2, ans - 2, ...(ans >= 10 ? [ans + 10, ans - 10] : []), ...extra])].filter(v => v >= 0 && v !== ans), k - 1)]).map(v => ({ val: v, html: `<span class="num">${v}</span>` }));
const imgTag = (k, cls = '') => `<img class="obj ${cls}" src="${D.img(k)}" alt="">`;
const recent = [];
function fresh(list, keyFn) { // 尽量不和最近出现的重复
  const c = list.filter(x => !recent.includes(keyFn(x)));
  const r = pick(c.length ? c : list); recent.push(keyFn(r)); if (recent.length > 24) recent.shift(); return r;
}

// ---------- 拼音工具 ----------
const TONE = { a: 'āáǎà', o: 'ōóǒò', e: 'ēéěè', i: 'īíǐì', u: 'ūúǔù', 'ü': 'ǖǘǚǜ' };
const UNTONE = {}; for (const [v, s] of Object.entries(TONE)) [...s].forEach((c, i) => (UNTONE[c] = [v, i + 1]));
export function splitTone(s) { let t = 0, p = ''; for (const c of s) { if (UNTONE[c]) { p += UNTONE[c][0]; t = UNTONE[c][1]; } else p += c; } return [p, t]; }
export function mark(p, t) {
  if (!t) return p;
  let idx = p.indexOf('a');
  if (idx < 0) idx = p.indexOf('o'); if (idx < 0) idx = p.indexOf('e');
  if (idx < 0) { if (p.includes('iu')) idx = p.indexOf('iu') + 1; else if (p.includes('ui')) idx = p.indexOf('ui') + 1; else { for (let i = p.length - 1; i >= 0; i--) if ('iuü'.includes(p[i])) { idx = i; break; } } }
  if (idx < 0) return p;
  return p.slice(0, idx) + TONE[p[idx]][t - 1] + p.slice(idx + 1);
}
const py = s => `<span class="py">${s}</span>`;
const INI_GROUPS = [['b', 'd', 'p', 'q'], ['n', 'l', 'm'], ['z', 'zh', 'j'], ['c', 'ch', 'q'], ['s', 'sh', 'x'], ['f', 'h'], ['g', 'k', 'h'], ['j', 'q', 'x'], ['t', 'd', 'f'], ['r', 'l'], ['y', 'w'], ['zh', 'ch', 'sh']];
const INITIALS = 'b p m f d t n l g k h j q x zh ch sh r z c s y w'.split(' ');
const FIN_GROUPS = [['an', 'ang'], ['en', 'eng'], ['in', 'ing'], ['ao', 'ou'], ['ai', 'ei'], ['ui', 'iu'], ['ie', 'üe'], ['o', 'ou', 'uo'], ['a', 'o', 'e'], ['i', 'ü'], ['un', 'ün'], ['ong', 'eng'], ['iu', 'ou']];
const FINALS = 'a o e i u ü ai ei ui ao ou iu ie üe er an en in un ün ang eng ing ong'.split(' ');
function confusable(x, groups, all, k) {
  const near = [...new Set(groups.filter(g => g.includes(x)).flat())].filter(v => v !== x);
  const out = sample(near, k);
  while (out.length < k) { const v = pickNot(all, [x, ...out]); out.push(v); }
  return out;
}
const hasNeutral = w => w.py.split(' ').some(s => !splitTone(s)[1]);

// ---------- 语文·拼音 ----------
const PY = {
  ini(r) {
    const it = fresh(D.PY_ITEMS, x => 'py' + x.id); const ans = it.parts[0];
    const opts = shuffle([ans, ...confusable(ans, INI_GROUPS, INITIALS, 3)]);
    return { subj: 'py', kind: 'ini', tpl: 'choice', voice: [it.vChar, 'py_ini'],
      stem: `<div class="stem-pic">${imgTag(it.img, 'big')}<div class="hanzi">${it.w}</div></div>`,
      options: opts.map(o => ({ val: o, html: py(o) })), answer: ans, cardClass: 'letter',
      hint: el => showPinyinHint(el, it), after: [it.vChar] };
  },
  fin(r) {
    const it = fresh(D.PY_ITEMS.filter(x => x.parts.length === 2), x => 'py' + x.id); const ans = it.parts[1];
    const opts = shuffle([ans, ...confusable(ans, FIN_GROUPS, FINALS, 3)]);
    return { subj: 'py', kind: 'fin', tpl: 'choice', voice: [it.vChar, 'py_fin'],
      stem: `<div class="stem-pic">${imgTag(it.img, 'big')}<div class="hanzi">${it.w}</div></div>`,
      options: opts.map(o => ({ val: o, html: py(o) })), answer: ans, cardClass: 'letter',
      hint: el => showPinyinHint(el, it), after: [it.vChar] };
  },
  build(r) {
    const it = fresh(D.PY_ITEMS, x => 'py' + x.id); const parts = it.parts;
    const extra = [confusable(parts[0], INI_GROUPS, INITIALS, 1)[0], confusable(parts[parts.length - 1], FIN_GROUPS, FINALS, 1)[0]];
    const blocks = shuffle([...parts, ...extra].map((v, i) => ({ id: i, val: v, html: py(v) })));
    return { subj: 'py', kind: 'build', tpl: 'slots', voice: [it.vChar, 'py_build'],
      stem: `<div class="stem-pic">${imgTag(it.img, 'big')}<div class="hanzi">${it.w}</div></div>`,
      blocks, answer: parts, slotClass: 'letter', confirm: true,
      done: el => { const s = el.querySelector('.slots'); if (s) s.insertAdjacentHTML('afterend', `<div class="py-result">${py(it.tp)}</div>`); },
      after: [it.vChar] };
  },
  tone(r) {
    const it = fresh(D.PY_ITEMS, x => 'py' + x.id); const [plain, t] = splitTone(it.tp);
    return { subj: 'py', kind: 'tone', tpl: 'choice', voice: [it.vChar, 'py_tone'],
      stem: `<div class="stem-pic">${imgTag(it.img, 'big')}<div class="hanzi">${it.w}</div></div>`,
      options: [1, 2, 3, 4].map(n => ({ val: n, html: `${py(mark(plain, n))}<i class="tone-n">${n}</i>`, say: 'tone' + n })),
      answer: t, cardClass: 'letter', after: [it.vChar] };
  },
  match(r) {
    const pool = D.PY_ITEMS.filter(x => r >= 2 || !hasNeutral(x));
    const its = []; while (its.length < 3) { const c = pick(pool); if (!its.some(x => x.img === c.img || x.py === c.py)) its.push(c); }
    return { subj: 'py', kind: 'match', tpl: 'pair', voice: ['py_match'],
      left: its.map(x => ({ id: x.id, html: imgTag(x.img), say: x.vWord })), right: shuffle(its).map(x => ({ id: x.id, html: py(x.py) })) };
  },
  pick(r) {
    const pool = D.PY_ITEMS.filter(x => r >= 2 || !hasNeutral(x));
    const it = fresh(pool, x => 'py' + x.id);
    const wrongs = new Set();
    for (let g = 0; g < 40 && wrongs.size < 2; g++) { const w = mutatePy(it.py); if (w !== it.py) wrongs.add(w); }
    return { subj: 'py', kind: 'pick', tpl: 'choice', voice: [it.vWord, 'py_pick'],
      stem: `<div class="stem-pic">${imgTag(it.img, 'big')}</div>`,
      options: shuffle([it.py, ...wrongs]).map(o => ({ val: o, html: py(o) })), answer: it.py, cardClass: 'letter wide',
      after: [it.vWord] };
  },
};
function mutatePy(word) {
  const syl = word.split(' '); const i = rnd(syl.length); const s = syl[i];
  const [p, t] = splitTone(s); const ini = INITIALS.filter(x => p.startsWith(x)).sort((a, b) => b.length - a.length)[0] || '';
  const kind = rnd(3);
  if (kind === 0 && t) { let nt; do nt = 1 + rnd(4); while (nt === t); syl[i] = mark(p, nt); }
  else if (kind === 1 && ini && ini !== 'y' && ini !== 'w') { const n = confusable(ini, INI_GROUPS, INITIALS, 1)[0]; if (n !== 'y' && n !== 'w') syl[i] = mark(n + p.slice(ini.length), t); }
  else if ('jqxy'.includes(p[0]) && p[1] === 'u') syl[i] = mark(p[0] + 'ü' + p.slice(2), t);
  else if (t) { let nt; do nt = 1 + rnd(4); while (nt === t); syl[i] = mark(p, nt); }
  return syl.join(' ');
}
function showPinyinHint(el, it) {
  const box = el.querySelector('.stem-pic'); if (!box || box.querySelector('.py-hint')) return;
  box.insertAdjacentHTML('beforeend', `<div class="py-hint">${it.parts.map(p => py(p)).join('<b>·</b>')}</div>`);
}

// ---------- 数学 ----------
const eq = s => `<div class="equation">${s.replace(/□/g, '<span class="box">?</span>')}</div>`;
export function calcQ(L) {
  let a, b, op, ans, txt;
  const r2 = (lo, hi) => lo + rnd(hi - lo + 1);
  if (L <= 1) {
    const teen = rnd(2) ? 10 : 0;
    if (rnd(2)) { const x = r2(1, 8); b = r2(1, 9 - x); a = teen + x; op = '+'; ans = a + b; }
    else { const x = r2(2, 9); b = r2(1, x - 1); a = teen + x; op = '-'; ans = a - b; }
    txt = `${a} ${op === '+' ? '+' : '−'} ${b} = □`;
  } else if (L === 2) {
    if (rnd(2)) { a = r2(6, 9); b = r2(11 - a, 9); op = '+'; ans = a + b; } else { a = r2(11, 18); b = r2(a - 9, 9); op = '-'; ans = a - b; }
    txt = `${a} ${op === '+' ? '+' : '−'} ${b} = □`;
  } else if (L === 3) {
    const c = r2(8, 18), x = r2(2, c - 2), k = rnd(3);
    if (k === 0) { txt = `□ + ${c - x} = ${c}`; ans = x; } else if (k === 1) { txt = `${x} + □ = ${c}`; ans = c - x; } else { txt = `${c} − □ = ${c - x}`; ans = x; }
    a = c; b = x; op = 'box';
  } else if (L === 4) {
    const k = rnd(3);
    if (k === 0) { a = r2(21, 89); b = r2(2, 9); if (a % 10 + b < 10) b = r2(10 - a % 10, 9); if (a + b > 99) a -= 10; op = '+'; ans = a + b; }
    else if (k === 1) { a = r2(2, 7) * 10 + r2(0, 9); b = r2(1, 9 - Math.floor(a / 10)) * 10; op = rnd(2) ? '+' : '-'; if (op === '-') { b = r2(1, Math.floor(a / 10) - 1) * 10; ans = a - b; } else ans = a + b; }
    else { a = r2(21, 95); b = r2(2, 9); if (a % 10 >= b) b = r2(a % 10 + 1, 9); op = '-'; ans = a - b; }
    txt = `${a} ${op === '+' ? '+' : '−'} ${b} = □`;
  } else {
    const k = rnd(2);
    if (k === 0) { a = r2(3, 9); b = r2(3, 9); const c = r2(2, 9); const s = rnd(2); ans = s ? a + b + c : a + b - c; if (ans < 0) { ans = a + b + c; txt = `${a} + ${b} + ${c} = □`; } else txt = s ? `${a} + ${b} + ${c} = □` : `${a} + ${b} − ${c} = □`; op = 'three'; }
    else { const c = r2(2, 7), d = r2(2, 7), m = r2(c + d + 2, 19); ans = m - c - d; txt = `${m} − □ = ${c} + ${d}`; op = 'box2'; a = m; b = c + d; }
  }
  return { txt, ans, a, b, op };
}
function readEq(txt) { // 把算式变成语音序列
  const keys = [];
  for (const tok of txt.split(' ')) {
    if (/^\d+$/.test(tok)) keys.push('n' + tok);
    else if (tok === '+') keys.push('op_add'); else if (tok === '−') keys.push('op_sub');
    else if (tok === '=') keys.push('op_eq'); else if (tok === '□') keys.push('op_box');
  }
  return keys;
}
const MATH = {
  calc(L) {
    const c = calcQ(L);
    const near = [...new Set([c.ans + 1, c.ans - 1, c.ans + 10, c.ans - 10, c.ans + 2].filter(x => x >= 0 && x !== c.ans))];
    return { subj: 'math', kind: 'calc', tpl: 'keypad', voice: [c.op === 'box' || c.op === 'box2' ? 'm_box' : 'm_calc'], readout: readEq(c.txt),
      stem: eq(c.txt), answer: c.ans, fallback: shuffle([c.ans, ...sample(near, 2)]),
      hint: el => { const s = el.querySelector('.stem'); if (s && !s.querySelector('.dots')) s.insertAdjacentHTML('beforeend', dotsHTML(c)); } };
  },
  trade(L) {
    const [big, mid] = pick([['watermelon', 'apple'], ['cake', 'strawberry'], ['corn', 'carrot']]);
    let rows, ans, q;
    if (L <= 2) { const n = 2 + rnd(3), m = 2; rows = [[big, 1, 'coin', n]]; q = [big, m]; ans = n * m; }
    else { const a = 2 + rnd(2), n = 2 + rnd(2); rows = [[big, 1, mid, a], [mid, 1, 'coin', n]]; q = [big, 1]; ans = a * n; }
    const many = (k, n) => Array.from({ length: n }, () => imgTag(k, 'sm')).join('');
    const stem = `<div class="trade">${rows.map(([x, xn, y, yn]) => `<div class="trow">${many(x, xn)}<b>=</b>${many(y, yn)}</div>`).join('')}
      <div class="trow q">${many(q[0], q[1])}<b>=</b><span class="box">?</span>${imgTag('coin', 'sm')}</div></div>`;
    return { subj: 'math', kind: 'trade', tpl: 'choice', voice: ['m_trade'], stem, answer: ans,
      options: numOpts(ans),
      hint: el => { const t = el.querySelector('.trow.q'); if (t && !el.querySelector('.coins-hint')) t.insertAdjacentHTML('afterend', `<div class="coins-hint">${many('coin', ans)}</div>`); } };
  },
  pattern(L) {
    if (L <= 2 && rnd(3) > 0 || L === 1) {
      const [A, B, C] = sample(['apple', 'banana', 'star', 'ball', 'flower', 'duck', 'leaf', 'moon'], 3);
      const unit = pick([[A, B], [A, A, B], [A, B, C], [A, B, B]]);
      const seq = []; while (seq.length < 7) seq.push(unit[seq.length % unit.length]);
      const ans = unit[seq.length % unit.length];
      return { subj: 'math', kind: 'pattern', tpl: 'choice', voice: ['m_pattern'],
        stem: `<div class="pattern">${seq.map(k => imgTag(k, 'sm')).join('')}<span class="box">?</span></div>`,
        options: shuffle([A, B, C].filter((v, i, a) => a.indexOf(v) === i)).map(k => ({ val: k, html: imgTag(k) })), answer: ans,
        hint: el => el.querySelectorAll('.pattern img').forEach((im, i) => { if (i % unit.length === 0) im.classList.add('mark'); }) };
    }
    let seq;
    if (L >= 5 && rnd(2)) { const s = 1 + rnd(3); seq = [s]; for (let i = 1; i < 6; i++) seq.push(seq[i - 1] + i); }
    else { const d = pick(L <= 2 ? [2, 5] : L === 3 ? [2, 3, 5, 10] : [3, 4, 5, 10, -2, -5]); const s = d > 0 ? 1 + rnd(10) : 30 + rnd(20); seq = Array.from({ length: 6 }, (_, i) => s + d * i); }
    const ans = seq[5]; const shown = seq.slice(0, 5);
    return { subj: 'math', kind: 'npattern', tpl: 'choice', voice: ['m_npattern'],
      stem: `<div class="pattern nums">${shown.map(n => `<span class="stone">${n}</span>`).join('')}<span class="stone box">?</span></div>`,
      options: numOpts(ans), answer: ans,
      hint: el => { const p = el.querySelector('.pattern'); if (p && !p.querySelector('.diff')) { const ds = shown.slice(1).map((v, i) => v - shown[i]); p.insertAdjacentHTML('afterend', `<div class="diff">${ds.map(d => `<span>${d > 0 ? '+' : ''}${d}</span>`).join('')}<span>?</span></div>`); } } };
  },
  queue(L) {
    if (rnd(2)) {
      const a = 2 + rnd(6), b = 2 + rnd(6), n = a + b - 1;
      return { subj: 'math', kind: 'queue', tpl: 'choice', voice: [`q_${a}_${b}`],
        stem: `<div class="queue"><span class="qlab">← ${a}</span><span class="fog"></span>${imgTag('rabbit', 'sm hero')}<span class="fog"></span><span class="qlab">${b} →</span></div>`,
        options: numOpts(n, [a + b]), answer: n,
        hint: el => { const qd = el.querySelector('.queue'); if (qd) qd.outerHTML = `<div class="queue open">${Array.from({ length: n }, (_, i) => `<span class="qi">${imgTag(i === a - 1 ? 'rabbit' : pick(['duck', 'cat', 'dog', 'pig']), 'sm' + (i === a - 1 ? ' hero' : ''))}<i>${i + 1}</i></span>`).join('')}</div>`; } };
    }
    const n = 5 + rnd(6), a = 2 + rnd(n - 2), ans = n - a + 1;
    return { subj: 'math', kind: 'queue', tpl: 'choice', voice: [`qr_${n}_${a}`],
      stem: `<div class="queue"><span class="qlab">← ${a}</span><span class="fog"></span>${imgTag('rabbit', 'sm hero')}<span class="fog"></span><span class="qlab">? →</span><span class="qlab total">${n}</span></div>`,
      options: numOpts(ans, [a]), answer: ans,
      hint: el => { const qd = el.querySelector('.queue'); if (qd) qd.outerHTML = `<div class="queue open">${Array.from({ length: n }, (_, i) => `<span class="qi">${imgTag(i === a - 1 ? 'rabbit' : 'duck', 'sm' + (i === a - 1 ? ' hero' : ''))}<i>${n - i}</i></span>`).join('')}</div>`; } };
  },
  cubes(L) {
    const cols = 2 + rnd(2), rows = L >= 4 ? 2 : 1 + rnd(2);
    const base = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) base.push([c, r]);
    const tops = sample(base, Math.min(base.length, 1 + rnd(Math.min(4, 10 - base.length))));
    const ans = base.length + tops.length;
    return { subj: 'math', kind: 'cubes', tpl: 'choice', voice: ['m_cubes'],
      stem: `<div class="cubes">${cubesSVG(base, tops)}</div>`,
      options: numOpts(ans, [base.length]), answer: ans,
      hint: el => { const c = el.querySelector('.cubes'); if (c && !c.querySelector('.layers')) c.insertAdjacentHTML('beforeend', `<div class="layers"><div>${cubesSVG(base, [])}<b>${base.length}</b></div><div>${cubesSVG(tops.map(t => t), [])}<b>${tops.length}</b></div></div>`); } };
  },
  clock(L) {
    const h = 1 + rnd(12), m = rnd(2) ? 30 : 0;
    if (L >= 5 || (L === 4 && rnd(2))) {
      const h2 = h % 12 + 1;
      const opts = shuffle([[h2, m], [h, m], [h2, m ? 0 : 30]]);
      return { subj: 'math', kind: 'clock', tpl: 'choice', voice: ['m_clocklater'],
        stem: `<div class="clock-q">${clockSVG(h, m, 150)}</div>`,
        options: opts.map(([a, b]) => ({ val: `${a}:${b}`, html: clockSVG(a, b, 140) })), answer: `${h2}:${m}`, after: [`clk${h2}_${m}`] };
    }
    const opts = shuffle([[h, m], [h, m ? 0 : 30], [h % 12 + 1, m]]);
    return { subj: 'math', kind: 'clock', tpl: 'choice', voice: ['m_clockpick', `clk${h}_${m}`],
      stem: `<div class="clock-q big-text">${m ? `${h} 点半` : `${h} 点整`}</div>`,
      options: opts.map(([a, b]) => ({ val: `${a}:${b}`, html: clockSVG(a, b, 140) })), answer: `${h}:${m}` };
  },
};
function mathKinds(L) {
  const k = ['calc', 'calc', 'pattern'];
  if (L >= 2) k.push('trade', 'cubes');
  if (L >= 3) k.push('queue', 'calc');
  if (L >= 4) k.push('clock');
  return k;
}

// ---------- 英语 ----------
const EN_IMG = Object.keys(D.EN_WORDS);
const EN = {
  find(r) {
    if (r >= 2 && rnd(3) === 0) {
      if (rnd(2)) {
        const cs = sample(Object.keys(D.EN_COLORS), 4); const ans = cs[0];
        return { subj: 'en', kind: 'color', tpl: 'choice', voice: ['ec_' + ans, 'en_find'], stem: '',
          options: shuffle(cs).map(c => ({ val: c, html: balloonSVG(D.EN_COLORS[c]) })), answer: ans, after: ['ec_' + ans], slowHint: true };
      }
      const ans = pick(['red', 'green']);
      return { subj: 'en', kind: 'color', tpl: 'choice', voice: ['ec_apple_' + ans, 'en_find'], stem: '',
        options: shuffle([['red', 'apple'], ['green', 'greenapple'], ['x', 'pear'], ['y', 'grapes']]).map(([v, k]) => ({ val: v, html: imgTag(k) })), answer: ans, after: ['ec_apple_' + ans], slowHint: true };
    }
    const ans = fresh(EN_IMG, x => 'en' + x);
    const opts = shuffle([ans, ...sample(EN_IMG.filter(x => x !== ans), 3)]);
    return { subj: 'en', kind: 'find', tpl: 'choice', voice: ['ef_' + ans, 'en_find'], stem: '',
      options: opts.map(k => ({ val: k, html: imgTag(k) })), answer: ans, after: ['ew_' + ans], slowHint: true };
  },
  letter(r) {
    const L = pick(Object.keys(D.EN_PHONICS)); const w = pick(D.EN_PHONICS[L]);
    const imgKey = Object.keys(D.EN_WORDS).find(k => D.EN_WORDS[k] === w) || w;
    return { subj: 'en', kind: 'letter', tpl: 'choice', voice: ['ep_' + w, 'en_letter'],
      stem: `<div class="stem-pic">${imgTag(imgKey, 'big')}</div>`,
      options: shuffle([L, ...sample(Object.keys(D.EN_PHONICS).filter(x => x !== L), 2)]).map(v => ({ val: v, html: `<span class="py">${v}</span>` })),
      answer: L, cardClass: 'letter', after: ['ep_' + w], slowHint: true };
  },
  give(r) {
    const foods = sample(D.EN_GIVE_FOOD, 3), animals = sample(D.EN_GIVE_ANIMAL, 3);
    const f = foods[0], a = animals[0];
    return { subj: 'en', kind: 'give', tpl: 'pair', single: [f, a], voice: [`eg_${f}_${a}`, 'en_give'],
      left: shuffle(foods).map(k => ({ id: k, html: imgTag(k), say: 'ew_' + k })), right: shuffle(animals).map(k => ({ id: k, html: imgTag(k), say: 'ew_' + k })), slowHint: true };
  },
  count(r) {
    const obj = pick(Object.keys(D.EN_COUNT)); const n = 3 + rnd(7);
    return { subj: 'en', kind: 'count', tpl: 'choice', voice: ['eq_' + obj, 'en_count'],
      stem: `<div class="count-row">${Array.from({ length: n }, () => imgTag(obj, 'sm')).join('')}</div>`,
      options: numOpts(n).sort((a, b) => a.val - b.val),
      answer: n, after: [`ea_${obj}_${n}`] };
  },
  box(r) {
    const isA = rnd(2); const k = pick(isA ? D.EN_ANIMALS : D.EN_FRUITS);
    return { subj: 'en', kind: 'box', tpl: 'choice', voice: ['ew_' + k, 'en_box'],
      stem: `<div class="stem-pic">${imgTag(k, 'big')}</div>`,
      options: [{ val: 'a', html: `<div class="crate">${imgTag('cat', 'xs')}${imgTag('dog', 'xs')}${imgTag('duck', 'xs')}</div>`, say: 'en_box_animal' },
        { val: 'f', html: `<div class="crate basket">${imgTag('apple', 'xs')}${imgTag('banana', 'xs')}${imgTag('pear', 'xs')}</div>`, say: 'en_box_fruit' }],
      answer: isA ? 'a' : 'f', after: ['ew_' + k] };
  },
};

// ---------- 科学 ----------
const SCI = {
  home() {
    const [a, h] = fresh(D.SCI_HOME, x => 'h' + x[0]);
    return { subj: 'sci', kind: 'home', tpl: 'choice', voice: ['home_' + a],
      stem: `<div class="stem-pic">${imgTag(a, 'big')}</div>`, autoRead: true,
      options: Object.keys(D.HABITATS).map(k => ({ val: k, html: `<img class="scene-card" src="assets/img/bg/hab_${k}.webp">`, say: 'hab_' + k })), answer: h, after: ['hab_' + h] };
  },
  float() {
    const [k, sinks] = fresh(D.SCI_FLOAT, x => 'f' + x[0]);
    return { subj: 'sci', kind: 'float', tpl: 'choice', voice: ['fl_' + k],
      stem: `<div class="tank"><div class="water"></div>${imgTag(k, 'sm floater')}</div>`, autoRead: true,
      options: [{ val: 1, html: '<div class="icon-sink">⬇</div>', say: 'sink' }, { val: 0, html: '<div class="icon-float">⬆</div>', say: 'float' }],
      answer: sinks, after: ['fl_why' + sinks],
      fx: el => { const f = el.querySelector('.floater'); if (f) f.classList.add(sinks ? 'sinking' : 'floating'); } };
  },
  magnet() {
    const iron = pick(D.SCI_MAG_IRON); const others = sample(D.SCI_MAG_NOT, 2);
    return { subj: 'sci', kind: 'magnet', tpl: 'choice', voice: ['mag_q'], autoRead: true,
      stem: `<div class="magnet">🧲</div>`,
      options: shuffle([iron, ...others]).map(k => ({ val: k, html: imgTag(k), say: 'nm_' + k })), answer: iron, after: ['mag_why'] };
  },
  cycle() {
    const key = pick(Object.keys(D.SCI_CYCLES)); const c = D.SCI_CYCLES[key];
    return { subj: 'sci', kind: 'cycle', tpl: 'slots', voice: ['cy_' + key], ordered: true,
      blocks: shuffle(c.steps.map((s, i) => ({ id: i, val: s, html: imgTag(s) }))), answer: c.steps, slotClass: 'pic', numbered: true };
  },
  odd() {
    const i = rnd(D.SCI_ODD.length); const o = D.SCI_ODD[i];
    return { subj: 'sci', kind: 'odd', tpl: 'spot', voice: ['odd_q'], scene: o, answer: o.odd[0], after: ['odd_why' + i] };
  },
  sense() {
    if (rnd(2)) {
      const i = rnd(D.SCI_SAFE.length); const s = D.SCI_SAFE[i];
      return { subj: 'sci', kind: 'safe', tpl: 'choice', voice: ['safe_q' + i], stem: `<div class="stem-pic">${imgTag(s.item, 'big')}</div>`,
        options: [{ val: 1, html: '<div class="icon-yes">✔</div>', say: 'yes' }, { val: 0, html: '<div class="icon-no">✖</div>', say: 'no' }], answer: s.ans, after: ['safe_why' + i] };
    }
    const i = rnd(D.SCI_SENSE.length); const s = D.SCI_SENSE[i];
    return { subj: 'sci', kind: 'sense', tpl: 'choice', voice: ['sen_q' + i], autoRead: true, stem: s.pic ? `<div class="stem-pic row2">${imgTag(s.pic, 'big')}${imgTag(s.pic, 'big')}</div>` : '',
      options: s.opts.map(k => ({ val: k, html: imgTag(k), say: 'nm_' + k })), answer: s.ans, after: s.why ? ['sen_why' + i] : [] };
  },
};

// ---------- 艺术 ----------
const ART = {
  mix() {
    const t = pick(D.MIX_TARGETS); const [pair, [, color]] = Object.entries(D.MIX).find(([, v]) => v[0] === t);
    return { subj: 'art', kind: 'mix', tpl: 'mix', voice: ['mix_q', 'mix_' + t], target: t, color, answer: pair.split('+') };
  },
  sym() { const p = pick(D.SYM); return { subj: 'art', kind: 'sym', tpl: 'grid', voice: ['sym_q'], pattern: p }; },
  inst() {
    const ans = pick(D.INSTR); const opts = shuffle([ans, ...sample(D.INSTR.filter(x => x !== ans), 2)]);
    return { subj: 'art', kind: 'inst', tpl: 'choice', voice: ['inst_q'], sound: ans,
      options: opts.map(k => ({ val: k, html: imgTag(k), say: 'nm_' + k })), answer: ans, after: ['nm_' + ans] };
  },
  pitch() {
    const hiFirst = rnd(2);
    return { subj: 'art', kind: 'pitch', tpl: 'choice', voice: ['pitch_q'], pitch: hiFirst ? ['C6', 'C3'] : ['C3', 'C6'],
      options: [{ val: 1, html: '<span class="num">1</span>', say: 'pitch_1' }, { val: 2, html: '<span class="num">2</span>', say: 'pitch_2' }], answer: hiFirst ? 1 : 2 };
  },
  rhythm(r) { const n = Math.min(5, 3 + Math.floor(r / 2)); const seq = Array.from({ length: n }, () => rnd(4)); return { subj: 'art', kind: 'rhythm', tpl: 'seq', voice: ['rhythm_q'], seq }; },
  warm() {
    const warm = rnd(2);
    return { subj: 'art', kind: 'warm', tpl: 'choice', voice: [warm ? 'warm_q' : 'cool_q'],
      options: shuffle([{ val: 1, html: paletteHTML(['#e8453c', '#ff8c2a', '#ffd23a']) }, { val: 0, html: paletteHTML(['#2a63d6', '#3cc0e8', '#8fc4ff']) }]), answer: warm };
  },
  line() {
    const i = rnd(D.LINES.length); const l = D.LINES[i];
    return { subj: 'art', kind: 'line', tpl: 'choice', voice: ['line_q' + i], stem: `<div class="stem-pic">${imgTag(l.item, 'big')}</div>`,
      options: shuffle([l.ans, ...sample(['zigzag', 'spiral', 'arc', 'wave'].filter(v => v !== l.ans), 2)]).map(v => ({ val: v, html: lineSVG(v) })),
      answer: l.ans };
  },
};

const GEN = { py: PY, math: MATH, en: EN, sci: SCI, art: ART };
export const KINDS = {
  py: r => ['ini', 'fin', 'build', 'tone', 'match', ...(r >= 1 ? ['pick'] : [])],
  math: (r, L) => mathKinds(L),
  en: r => ['find', 'find', 'count', 'box', ...(r >= 1 ? ['give'] : []), ...(r >= 2 ? ['letter'] : [])],
  sci: () => ['home', 'float', 'magnet', 'cycle', 'odd', 'sense'],
  art: () => ['mix', 'sym', 'inst', 'pitch', 'rhythm', 'warm', 'line'],
};
export const KIND_NAME = {
  'py.ini': '找声母', 'py.fin': '找韵母', 'py.build': '拼音节', 'py.tone': '声调', 'py.match': '看图连拼音', 'py.pick': '选对拼音',
  'math.calc': '计算', 'math.trade': '等量代换', 'math.pattern': '找规律', 'math.queue': '排队问题', 'math.cubes': '数方块', 'math.clock': '认钟表',
  'en.find': '听词选图', 'en.letter': '开头字母', 'en.give': '听指令', 'en.count': '数数', 'en.box': '单词分类',
  'sci.home': '动物的家', 'sci.float': '沉和浮', 'sci.magnet': '磁铁', 'sci.cycle': '生长顺序', 'sci.odd': '找不对劲', 'sci.sense': '感官与安全',
  'py.fish': '拼音钓鱼', 'math.mole': '打地鼠', 'en.balloon': '射气球', 'py.run': '跑酷·拼音', 'math.run': '跑酷·数学', 'en.run': '跑酷·英语',
  'art.mix': '调颜色', 'art.sym': '对称', 'art.inst': '认乐器', 'art.pitch': '高音低音', 'art.rhythm': '节奏', 'art.warm': '冷暖色', 'art.line': '线条',
};

// 生成一道题。ctx: {region, mathLevel, off(已关闭的知识点集合), kind(指定题型)}
export function makeQuestion(subj, ctx) {
  const r = ctx.region || 0;
  const L = Math.max(1, Math.min(5, ctx.mathLevel || r + 1));
  let kinds = KINDS[subj](r, L).filter(k => !(ctx.off || []).includes(`${subj}.${k}`));
  if (!kinds.length) kinds = KINDS[subj](r, L);
  const fresh2 = kinds.filter(k => !(ctx.avoid || []).includes(`${subj}.${k}`)); if (fresh2.length) kinds = fresh2; // 一关里尽量不重复同一种题型
  const kind = ctx.kind && GEN[subj][ctx.kind] ? ctx.kind : pick(kinds);
  const q = GEN[subj][kind](subj === 'math' ? L : r);
  q.kp = `${subj}.${q.kind === 'npattern' ? 'pattern' : q.kind === 'color' ? 'find' : q.kind === 'safe' ? 'sense' : q.kind}`;
  return q;
}
export const TREASURE = [['art', 'mix'], ['art', 'rhythm'], ['sci', 'odd'], ['math', 'pattern']];
