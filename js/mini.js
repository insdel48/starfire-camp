// 小游戏关：拼音钓鱼、数学打地鼠、英语射气球、星光跑酷。没有倒计时，点错不扣分只少拿星。
// runMini(kind, { region, root, signal }) → Promise<{ bad, coins }>，退出时 { aborted: true }
import * as D from './data.js';
import { say, sfx } from './audio.js';
import { pick, shuffle, sample, rnd, calcQ, numOpts } from './gen.js';
import { T, E, REDUCED, anim, enter, leave, flyBetween } from './motion.js';
import { record, goalProgress } from './store.js';
import { onCorrect } from './pets.js';

const wait = ms => new Promise(r => setTimeout(r, ms));
const h = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const img = k => `<img src="${D.img(k)}" alt="">`;
const py = s => `<span class="py">${s}</span>`;

export const MINI = {
  fish: { name: '拼音钓鱼', subj: 'py', bg: 'hab_pond', icon: 'goldfish', rounds: 6 },
  mole: { name: '数学打地鼠', subj: 'math', bg: 'scene_meadow', icon: 'mole', rounds: 8 },
  balloon: { name: '英语射气球', subj: 'en', bg: 'scene_sky', icon: 'balloon', rounds: 8 },
  run: { name: '星光跑酷', subj: 'mix', bg: null, icon: 'star', rounds: 6 },
};

export function runMini(kind, { region = 0, root, signal, mathLevel = region + 1, onRound, hero = 'knight', paused = () => false }) {
  const def = MINI[kind];
  if (signal?.aborted) return Promise.resolve({ aborted: true });
  root.innerHTML = '';
  root.className = `mini mini-${kind}`;
  root.style.backgroundImage = def.bg ? `url(assets/img/bg/${def.bg}.webp)` : '';
  const field = h('div', 'mfield'); root.append(field);
  const prompt = h('div', 'mprompt px'); root.append(prompt);
  const stars = h('div', 'mstars', Array.from({ length: def.rounds }, () => '<i></i>').join('')); root.append(stars);
  const speaker = h('button', 'speaker', '<i></i>'); prompt.append(speaker);
  const stem = h('div', 'mstem'); prompt.append(stem);
  let bad = 0, round = 0, voice = [], alive = true, raf; const news = {};
  const timers = new Set();
  const stop = () => { alive = false; cancelAnimationFrame(raf); timers.forEach(clearTimeout); root.querySelectorAll('.bal').forEach(b => b.getAnimations().forEach(a => a.cancel())); };
  const gate = async () => { while (alive && paused()) await wait(200); return alive; }; // 暂停时停在这里
  signal?.addEventListener('abort', stop, { once: true });
  speaker.onclick = () => { sfx('tap'); say(voice); };
  const setPrompt = (html, v) => { voice = v; stem.innerHTML = html; enter(stem, { from: 'up', duration: T.base }); say(v); };
  const win = (el, subj = def.subj) => { // 这一轮答对：星星亮一颗，有金币飞出
    if (round >= def.rounds || !alive) return;
    const s = stars.children[round]; s.classList.add('on'); anim(s, [{ transform: 'scale(1.8)' }, { transform: 'none' }], { duration: T.slow, easing: E.spring });
    sfx('ok'); say(pick(D.PRAISE)); goalProgress(subj === 'py' ? 'py' : 'ok');
    const pe = onCorrect(); if (pe.eggReady) news.eggReady = true; if (pe.grew) news.grew = pe.grew;
    if (el) { const c = h('i', 'fly-coin'); flyBetween(c, el, s, root, { size: 36 }); }
    round++; onRound?.(round);
  };
  const miss = el => { bad++; sfx('no'); say(pick(['no0', 'no1', 'no2'])); if (el) anim(el, [{ transform: 'none' }, { transform: 'translateX(-10px)' }, { transform: 'translateX(8px)' }, { transform: 'none' }], { duration: T.slow, channel: 'miss', decor: true }); };
  const done = new Promise(res => {
    signal?.addEventListener('abort', () => res({ aborted: true }), { once: true });
    ({ fish, mole, balloon, run })[kind]().then(async () => { while (alive && paused()) await wait(200); if (!alive) return; stop(); res({ bad, coins: def.rounds * 2 + Math.max(0, def.rounds - bad), news }); });
  });
  return done;

  // ---------- 拼音钓鱼：小鱼背着字母游来游去，点对的那条把它钓上来 ----------
  async function fish() {
    const bucket = h('div', 'bucket', img('bucket')); root.append(bucket);
    const rod = h('div', 'rod', img('rod')); root.append(rod);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); line.classList.add('fline'); line.innerHTML = '<line x1="0" y1="0" x2="0" y2="0"/>'; root.append(line);
    const fishes = [];
    const W = () => field.offsetWidth, Hh = () => field.offsetHeight;
    const spawn = (val, i) => {
      const f = h('button', 'fish', `${img(pick(['fish', 'goldfish']))}<b>${py(val)}</b>`);
      const dir = rnd(2) ? 1 : -1;
      Object.assign(f, { val, dir, x: rnd(W()), y: Hh() * (.38 + (i % 5) * .12), v: 50 + rnd(50), ph: Math.random() * 6 });
      f.classList.toggle('left', dir < 0); field.append(f); fishes.push(f);
      f.onclick = () => hook(f); return f;
    };
    let target, busy = false;
    const loop = t => {
      if (!alive) return;
      for (const f of fishes) {
        if (f.caught) continue;
        f.x += f.dir * f.v / 60 * (f.fast ? 3 : 1); if (f.fast) f.fast--;
        if (f.x > W() + 80) f.x = -80; if (f.x < -80) f.x = W() + 80;
        f.style.transform = `translate(${f.x}px,${f.y + Math.sin(t / 500 + f.ph) * 8}px)`;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    async function newTarget() {
      const pool = D.PY_ITEMS.filter(x => x.parts.length === 2);
      const it = pick(pool), ini = rnd(2) === 0;
      const ans = ini ? it.parts[0] : it.parts[1];
      const all = ini ? 'b p m f d t n l g k h j q x zh ch sh r z c s y w'.split(' ') : 'a o e i u ai ei ui ao ou iu ie an en in un ang eng ing ong'.split(' ');
      const vals = shuffle([ans, ...sample(all.filter(v => v !== ans), 4)]);
      fishes.forEach(f => f.remove()); fishes.length = 0;
      vals.forEach((v, i) => { const f = spawn(v, i); enter(f.querySelector('b'), { from: 'scale', delay: i * 60 }); });
      target = ans; window.__mt = { kind, ans }; // 方便自动化试玩
      setPrompt(`${img(it.img)}<span class="hanzi">${it.w}</span>`, [it.vChar, ini ? 'py_ini' : 'py_fin']);
    }
    function drawLine(x2, y2) { line.querySelector('line').setAttribute('x2', x2); line.querySelector('line').setAttribute('y2', y2); }
    async function hook(f) {
      if (busy || f.caught || !alive) return; busy = true; sfx('swing');
      // 鱼线从竿尖落到鱼身上
      const L = root.getBoundingClientRect(), s = L.width / root.offsetWidth, r = f.getBoundingClientRect(), rr = rod.getBoundingClientRect();
      const x0 = (rr.left + rr.width * .85 - L.left) / s, y0 = (rr.top + 8 - L.top) / s, x1 = (r.left + r.width / 2 - L.left) / s, y1 = (r.top + r.height * .3 - L.top) / s;
      line.querySelector('line').setAttribute('x1', x0); line.querySelector('line').setAttribute('y1', y0);
      for (let k = 1; k <= 8; k++) { drawLine(x0 + (x1 - x0) * k / 8, y0 + (y1 - y0) * k / 8); await wait(REDUCED ? 0 : 22); }
      if (!alive) return;
      if (f.val === target) {
        f.caught = true;
        await flyBetween(f.cloneNode(true), f, bucket, root, { size: 110, lift: 140, duration: T.reward }); f.remove(); drawLine(x0, y0);
        if (!alive) return;
        record('py', 'py.fish', true); // 记分、加热、目标都在这一个点一起写
        anim(bucket, [{ transform: 'none' }, { transform: 'scale(1.15,.9)' }, { transform: 'none' }], { duration: T.slow, easing: E.spring });
        win(bucket);
        await wait(700);
        if (round < def.rounds && await gate()) await newTarget(); // 换好新鱼再放开
        busy = false;
      } else {
        record('py', 'py.fish', false); miss(f); f.fast = 40; f.dir *= -1; f.classList.toggle('left', f.dir < 0);
        drawLine(x0, y0); busy = false;
      }
    }
    if (await gate()) await newTarget();
    while (alive && round < def.rounds) await wait(200);
    await wait(600);
  }

  // ---------- 数学打地鼠：地鼠举着数字冒出来，敲中答案那只 ----------
  async function mole() {
    const grid = h('div', 'holes'); field.append(grid);
    const holes = Array.from({ length: 9 }, () => { const o = h('div', 'hole', `${img('molehole')}<button class="mole">${img('mole')}<b></b></button>`); grid.append(o); return o; });
    let q, busy = false;
    const newQ = () => { q = calcQ(Math.min(mathLevel, 4)); window.__mt = { kind, ans: q.ans }; setPrompt(`<div class="equation">${q.txt.replace('□', '<span class="box">?</span>')}</div>`, ['m_mole']); };
    const up = (o, val) => {
      if (o.classList.contains('up')) return;
      o.val = val; o.querySelector('b').textContent = val; o.classList.add('up'); sfx('pop');
      clearTimeout(o.t); timers.delete(o.t); o.t = setTimeout(() => o.classList.remove('up'), REDUCED ? 3200 : 2600); timers.add(o.t);
    };
    holes.forEach(o => (o.querySelector('.mole').onclick = async () => {
      if (!o.classList.contains('up') || busy || !alive) return;
      if (o.val === q.ans) {
        busy = true; record('math', 'math.mole', true); sfx('hit');
        o.classList.add('bonk'); anim(o.querySelector('.mole'), [{ transform: 'none' }, { transform: 'scale(1.2,.7)' }, { transform: 'none' }], { duration: T.slow });
        win(o); await wait(600); if (!alive) return; o.classList.remove('up', 'bonk'); holes.forEach(x => x.classList.remove('up'));
        if (round < def.rounds && await gate()) newQ(); // 换好新题再放开，免得旧题重复得分
        busy = false;
      } else { record('math', 'math.mole', false); miss(o.querySelector('.mole')); o.classList.remove('up'); }
    }));
    if (!await gate()) return;
    newQ();
    let n = 0;
    while (alive && round < def.rounds) {
      await wait(REDUCED ? 1100 : 850);
      if (!await gate()) break;
      if (busy || !q) continue;
      const free = holes.filter(o => !o.classList.contains('up')); if (!free.length) continue;
      // 大约每三只里有一只举着正确答案，场上一直至少有一只
      const showAns = n++ % 3 === 0 || !holes.some(o => o.classList.contains('up') && o.val === q.ans);
      const wrong = numOpts(q.ans).map(o => o.val).filter(v => v !== q.ans);
      up(pick(free), showAns ? q.ans : pick(wrong));
    }
    await wait(600);
  }

  // ---------- 英语射气球：气球带着图往上飘，点中听到的那个 ----------
  async function balloon() {
    let target, busy = false, words = [];
    const newT = () => {
      const k = pick(Object.keys(D.EN_WORDS)); target = k; window.__mt = { kind, ans: k };
      words = [k, ...sample(Object.keys(D.EN_WORDS).filter(x => x !== k), 5)];
      setPrompt(`<span class="ear">👂</span>`, ['ef_' + k]);
    };
    const launch = () => {
      const k = Math.random() < .35 ? target : pick(words);
      const b = h('button', 'bal', `<span class="bal-b" style="--c:${pick(Object.values(D.EN_COLORS))}"></span>${img(k)}`);
      b.k = k; const x = 40 + rnd(Math.max(1, field.offsetWidth - 200));
      b.style.left = x + 'px'; field.append(b);
      const dur = (REDUCED ? 11000 : 8000) + rnd(2000);
      const a = b.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${-(field.offsetHeight + 260)}px)` }], { duration: dur, easing: 'linear' });
      a.finished.then(() => b.remove(), () => {}); b._a = a;
      b.onclick = async () => {
        if (busy || !alive || b.popped || round >= def.rounds) return;
        if (b.k === target) {
          b.popped = true; busy = true; a.pause(); record('en', 'en.balloon', true); sfx('boom');
          b.classList.add('pop'); win(b); say('ew_' + target);
          await wait(450); a.cancel(); b.remove(); await wait(500); if (!alive) return;
          if (round < def.rounds && await gate()) { newT(); field.querySelectorAll('.bal').forEach(x => { if (x.k !== target && x.k === b.k) { x._a?.cancel(); x.remove(); } }); } // 换好新词、清掉旧答案的气球再放开
          busy = false;
        } else { record('en', 'en.balloon', false); miss(b); }
      };
    };
    if (!await gate()) return;
    newT();
    while (alive && round < def.rounds) { if (!await gate()) break; launch(); await wait(REDUCED ? 1500 : 1100); }
    await wait(600);
  }

  // ---------- 星光跑酷：英雄一路往前跑，前面飘来几块答案牌，点对的那块跳过去 ----------
  async function run() {
    const bg = D.REGIONS[region].bg;
    const sky = h('div', 'rbg'); sky.innerHTML = `<i style="background-image:url(assets/img/bg/${bg}.webp)"></i><i style="background-image:url(assets/img/bg/${bg}.webp)"></i>`; field.append(sky);
    const runner = h('div', 'runner', `<img src="assets/img/chr/${hero}_idle.webp" alt="">`); field.append(runner);
    const himg = runner.firstChild; let f = 0;
    const legs = setInterval(() => { if (!alive) return; f ^= 1; himg.src = `assets/img/chr/${hero}_${f ? 'windup' : 'idle'}.webp`; }, 260);
    const scroll = REDUCED ? null : sky.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-50%)' }], { duration: 9000, iterations: Infinity });
    signal?.addEventListener('abort', () => { clearInterval(legs); scroll?.cancel(); }, { once: true });
    const subjects = ['math', 'py', 'en'];
    while (alive && round < def.rounds) {
      if (!await gate()) break;
      const subj = subjects[round % 3];
      let opts, ans, html, v;
      if (subj === 'math') { const q = calcQ(Math.min(mathLevel, 3)); ans = q.ans; opts = numOpts(q.ans, [], 3); html = `<div class="equation">${q.txt.replace('□', '<span class="box">?</span>')}</div>`; v = ['m_calc']; }
      else if (subj === 'py') { const it = pick(D.PY_ITEMS.filter(x => x.parts.length === 2)); ans = it.parts[0]; opts = shuffle([ans, ...sample('b p m f d t n l g k h j q x zh ch sh r z c s'.split(' ').filter(x => x !== ans), 2)]).map(x => ({ val: x, html: py(x) })); html = `${img(it.img)}<span class="hanzi">${it.w}</span>`; v = [it.vChar, 'py_ini']; }
      else { const k = pick(Object.keys(D.EN_WORDS)); ans = k; opts = shuffle([k, ...sample(Object.keys(D.EN_WORDS).filter(x => x !== k), 2)]).map(x => ({ val: x, html: img(x) })); html = '<span class="ear">👂</span>'; v = ['ef_' + k]; }
      setPrompt(html, v); window.__mt = { kind, ans };
      const lane = h('div', 'signs'); field.append(lane);
      opts.forEach((o, i) => { const s = h('button', 'sign', o.html); s.val = o.val; s.style.top = 14 + i * 28 + '%'; lane.append(s); });
      anim(lane, [{ transform: 'translateX(110%)' }, { transform: 'none' }], { duration: T.reward + 300, easing: E.out });
      let solved = false;
      await new Promise(res => {
        signal?.addEventListener('abort', res, { once: true });
        lane.querySelectorAll('.sign').forEach(s => (s.onclick = async () => {
          if (solved || !alive) return;
          if (s.val === ans) {
            solved = true; record(subj, subj + '.run', true);
            // 英雄跳向那块牌，穿过去，金币四溅
            const hr = runner.getBoundingClientRect(), sr = s.getBoundingClientRect(), sc = hr.width / runner.offsetWidth;
            anim(runner, [{ transform: 'none' }, { transform: `translate(${(sr.left - hr.left) / sc * .5}px,${(sr.top - hr.top) / sc - 40}px)` }, { transform: 'none' }], { duration: T.reward, easing: E.inOut });
            s.classList.add('hit'); win(s, subj); await wait(T.reward); leave(lane, { duration: T.base }); res();
          } else { record(subj, subj + '.run', false); miss(s); s.classList.add('nope'); }
        }));
      });
      await wait(400);
    }
    clearInterval(legs); scroll?.cancel();
    await wait(400);
  }
}
