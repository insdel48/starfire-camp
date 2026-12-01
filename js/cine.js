// 动画片段：开场标题、开场剧情、进关卡、过关、打败守关大怪、前往新区域。
// 全部用游戏里的像素画分层来演（比视频清晰、体积小、断网也能放），点“跳过”或点屏幕可以提前结束。
import * as D from './data.js';
import { say, sfx, tone, bgm, stopVoice } from './audio.js';
import { T, E, REDUCED, anim, enter, leave } from './motion.js';

const h = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const C = n => `assets/img/cine/${n}.webp`;
const chr = (id, p = 'idle') => `assets/img/chr/${id}_${p}.webp`;
const rnd = (a, b) => a + Math.random() * (b - a);

// 一段动画的“放映厅”：遮幅黑边、跳过按钮、可提前结束的等待
class Reel {
  constructor(parent, { bars = true, skip = true } = {}) {
    this.el = h('div', 'reel' + (bars ? ' bars' : ''));
    this.layer = h('div', 'reel-layer'); this.el.append(this.layer);
    this.ctl = new AbortController(); this.shotCtl = new AbortController();
    this.el.addEventListener('click', () => { if (skip) { sfx('tap'); this.shotCtl.abort(); stopVoice(); } }); // 点画面：这一幕直接放完
    if (skip) { const b = h('button', 'reel-skip', '跳过 ⏭'); b.onclick = e => { e.stopPropagation(); sfx('tap'); this.skip(); }; this.el.append(b); }
    parent.append(this.el);
    anim(this.el, [{ opacity: 0 }, { opacity: 1 }], { duration: T.base });
  }
  get skipped() { return this.ctl.signal.aborted; }
  skip() { if (this.skipped) return; this.ctl.abort(); stopVoice(); this.layer.getAnimations({ subtree: true }).forEach(a => { try { if (a.effect?.getTiming().iterations !== Infinity) a.finish(); } catch {} }); }
  wait(ms, keep) { // keep：减少动态效果时也留够看清文字的时间
    const sig = [this.ctl.signal, this.shotCtl.signal];
    return new Promise(r => { if (sig.some(s => s.aborted)) return r(); const t = setTimeout(r, REDUCED && !keep ? Math.min(ms, 400) : ms); sig.forEach(s => s.addEventListener('abort', () => { clearTimeout(t); r(); }, { once: true })); });
  }
  say(keys, max = 16000) { // 配音最多等 max 毫秒（加载卡住也不会停在这一幕）
    if (this.skipped || this.shotCtl.signal.aborted) return Promise.resolve();
    return Promise.race([say(keys), this.wait(max, true)]);
  }
  // 延后执行的音效等：换镜头、跳过、关闭以后就不再执行
  later(fn, ms) { const tok = this.shotCtl.signal; setTimeout(() => { if (!this.skipped && !tok.aborted && this.el.isConnected) fn(); }, ms); }
  caption(text) { let c = this.el.querySelector('.reel-cap'); if (!c) { c = h('div', 'reel-cap'); this.el.append(c); } c.textContent = text; anim(c, [{ opacity: 0, transform: 'translate(-50%, 10px)' }, { opacity: 1, transform: 'translate(-50%, 0)' }], { duration: T.base }); }
  shot(html) { // 换镜头：新画面淡入，旧画面淡出
    this.shotCtl = new AbortController();
    const s = h('div', 'shot', html); this.layer.append(s);
    const old = [...this.layer.children].filter(x => x !== s);
    anim(s, [{ opacity: 0 }, { opacity: 1 }], { duration: T.slow });
    old.forEach(o => anim(o, [{ opacity: 1 }, { opacity: 0 }], { duration: T.slow, fill: 'forwards' }).then(() => o.remove()));
    return s;
  }
  a(el, frames, opt) {
    if (!el || this.skipped) return Promise.resolve();
    if (REDUCED && frames.length >= 3) { const mid = frames[Math.floor((frames.length - 1) / 2)]; frames = [mid, mid]; } // 减少动态效果：停在最能看清的那一格
    return el.animate(frames, { fill: 'forwards', easing: E.inOut, ...opt, duration: REDUCED ? 1 : opt.duration, delay: REDUCED ? 0 : opt.delay || 0 }).finished.catch(() => {}); }
  async close() { stopVoice(); await anim(this.el, [{ opacity: 1 }, { opacity: 0 }], { duration: T.slow, fill: 'forwards' }); this.el.remove(); }
}

// 萤火虫、火星这类飘浮小光点（只动 transform 和透明度）
function motes(parent, n, { color = '#ffe36b', up = false, size = 6 } = {}) {
  if (REDUCED) return;
  for (let i = 0; i < n; i++) {
    const m = h('i', 'mote'); m.style.cssText = `left:${rnd(0, 100)}%;top:${rnd(up ? 60 : 20, 100)}%;width:${size}px;height:${size}px;background:${color};box-shadow:0 0 ${size * 2}px ${color}`;
    parent.append(m);
    const dx = rnd(-60, 60), dy = up ? rnd(-400, -200) : rnd(-80, 80);
    m.animate([{ transform: 'translate(0,0)', opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: .8, offset: .7 }, { transform: `translate(${dx}px,${dy}px)`, opacity: 0 }], { duration: rnd(2500, 5000), delay: rnd(0, 2000), iterations: Infinity });
  }
}

// ---------- 打开游戏：标题动画（不需要声音，开始画面本身就是它）----------
export function titleIntro(screenEl) {
  screenEl.classList.add('title-intro');
  screenEl.innerHTML = `
    <div class="ti-sky" style="background-image:url(${C('cine_sky')})"></div>
    <div class="ti-stars"></div>
    <div class="ti-camp" style="background-image:url(assets/img/bg/bg_camp.webp)"><img class="ti-fire" src="${D.img('flame1')}" alt=""><div class="ti-glow"></div></div>
    <div class="ti-fg" style="background-image:url(${C('cine_forest_fg')})"></div>
    <div class="ti-logo">${[...'星火营地'].map(c => `<span>${c}</span>`).join('')}</div>
    <div class="ti-sub">一起找回星火！</div>`;
  motes(screenEl.querySelector('.ti-stars'), 22, { color: '#fff6c8', size: 4 });
  const q = s => screenEl.querySelector(s);
  const go = (el, f, o) => el.animate(f, { fill: 'both', easing: E.inOut, ...o, duration: REDUCED ? 1 : o.duration, delay: REDUCED ? 0 : o.delay || 0 });
  // 镜头：从星空往下摇到营地，前景树从两边退开，标题一个字一个字落下来
  go(q('.ti-sky'), [{ transform: 'translateY(0) scale(1.15)' }, { transform: 'translateY(-18%) scale(1)' }], { duration: 3200, easing: E.out });
  go(q('.ti-camp'), [{ transform: 'translateY(60%)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 3000, delay: 600, easing: E.out });
  go(q('.ti-fg'), [{ transform: 'scale(1.35)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 3000, delay: 400, easing: E.out });
  q('.ti-logo').querySelectorAll('span').forEach((s, i) => {
    go(s, [{ transform: 'translateY(-260px) scale(1.6)', opacity: 0 }, { transform: 'translateY(12px) scale(.94,1.08)', opacity: 1, offset: .75 }, { transform: 'none', opacity: 1 }], { duration: 700, delay: 2300 + i * 220, easing: E.out });
    if (!REDUCED) setTimeout(() => { if (!s.isConnected) return; const b = h('i', 'spark-burst'); s.append(b); setTimeout(() => b.remove(), 700); }, 2300 + i * 220 + 520);
  });
  go(q('.ti-sub'), [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 3400 });
  // 划过一颗流星
  if (!REDUCED) { const s = h('i', 'ti-shoot'); screenEl.append(s); }
  return REDUCED ? 0 : 3700; // 多久以后显示“开始”按钮
}

// ---------- 第一次玩：开场剧情动画 ----------
export async function openingFilm(parent) {
  const R = new Reel(parent);
  bgm('cine');
  // 1 星火最旺的营地
  let s = R.shot(`<div class="cam" style="background-image:url(${C('cine_camp_gold')})"></div><div class="glow"></div>
    <img class="spr" style="left:30%;bottom:12%;width:15%" src="${chr('knight')}"><img class="spr flip" style="left:62%;bottom:12%;width:9%" src="assets/img/pet/flame.webp"><div class="motes"></div>`);
  motes(s.querySelector('.motes'), 30, { color: '#ffcf5a', up: true, size: 5 });
  R.a(s.querySelector('.cam'), [{ transform: 'scale(1.02)' }, { transform: 'scale(1.14)' }], { duration: 9000, easing: 'linear' });
  s.querySelectorAll('.spr').forEach((x, i) => R.a(x, [{ transform: 'translateY(0)' }, { transform: 'translateY(-14%)' }, { transform: 'translateY(0)' }], { duration: 700, delay: i * 200, iterations: 6 }));
  R.caption('很久很久以前，星火营地的篝火又大又亮，照着整片森林。');
  await Promise.all([R.say('story1'), R.wait(5200, true)]);
  // 2 暗影小龙飞过，篝火被扑灭，碎片四散
  if (!R.skipped) {
    s = R.shot(`<div class="cam dark" style="background-image:url(${C('cine_sky')})"></div><img class="dragon" src="${C('cine_dragon_big')}">`);
    sfx('boom'); tone(110, .8, 'sawtooth', .2);
    R.a(s.querySelector('.dragon'), [{ transform: 'translate(-130%, 10%) scale(.7)' }, { transform: 'translate(-20%, -5%) scale(1.05)', offset: .5 }, { transform: 'translate(80%, -20%) scale(.8)' }], { duration: 3400, easing: E.inOut });
    R.caption('一天晚上，暗影小龙飞来，偷走了星火，把它摔成了五块碎片！');
    const say2 = R.say('story2');
    await R.wait(2600, true);
    if (!R.skipped) {
      s = R.shot(`<div class="cam dim" style="background-image:url(${C('cine_camp_gold')})"></div><img class="snuff" src="${D.img('flame1')}">${Array.from({ length: 5 }, () => `<img class="shard" src="${D.img('shard')}">`).join('')}`);
      R.el.classList.add('shake'); setTimeout(() => R.el.classList.remove('shake'), 500); sfx('boom');
      R.a(s.querySelector('.snuff'), [{ transform: 'translate(-50%,-90%) scale(2.4)', opacity: 1 }, { transform: 'translate(-50%,-90%) scale(.4)', opacity: .5 }], { duration: 1400, easing: E.in });
      s.querySelectorAll('.shard').forEach((x, i) => { const ang = (-160 + i * 35) * Math.PI / 180; R.a(x, [{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(ang) * 520}px), calc(-50% + ${Math.sin(ang) * 300}px)) scale(1.1) rotate(${i * 90}deg)`, opacity: 1, offset: .85 }, { transform: `translate(calc(-50% + ${Math.cos(ang) * 620}px), calc(-50% + ${Math.sin(ang) * 360}px)) scale(.6)`, opacity: 0 }], { duration: 1800, delay: 600 + i * 90, easing: E.out }); });
    }
    await Promise.all([say2, R.wait(3800, true)]);
  }
  // 3 世界地图：五块碎片藏在五个地方
  if (!R.skipped) {
    s = R.shot(`<div class="mapcam"><img src="${C('cine_worldmap')}">${[13, 30, 49, 67, 85].map((x, i) => `<img class="mshard" style="left:${x}%;top:${[44, 44, 42, 34, 44][i]}%" src="${D.img('shard')}">`).join('')}</div>`);
    R.a(s.querySelector('.mapcam'), [{ transform: 'scale(1.35) translateX(12%)' }, { transform: 'scale(1.05) translateX(-2%)' }], { duration: 7000, easing: E.inOut });
    s.querySelectorAll('.mshard').forEach((x, i) => R.a(x, [{ transform: 'translate(-50%,-50%) scale(0)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.3)', opacity: 1, offset: .6 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }], { duration: 700, delay: 600 + i * 650, easing: E.out }));
    s.querySelectorAll('.mshard').forEach((x, i) => R.later(() => tone(523 * Math.pow(1.12, i), .2, 'triangle', .2), 600 + i * 650));
    R.caption('答对题目、打败怪物，就能把星火碎片一块一块找回来！');
    await Promise.all([R.say('story3'), R.wait(5200, true)]);
  }
  // 4 小英雄集合，标题出现
  if (!R.skipped) {
    s = R.shot(`<div class="cam" style="background-image:url(assets/img/bg/bg_forest.webp)"></div><div class="rays"></div><img class="lineup" src="${C('cine_heroes')}"><div class="film-logo">星火营地</div>`);
    R.a(s.querySelector('.lineup'), [{ transform: 'translate(-50%, 60%)', opacity: 0 }, { transform: 'translate(-50%, 0)', opacity: 1 }], { duration: 1100, easing: E.out });
    R.a(s.querySelector('.film-logo'), [{ transform: 'translateX(-50%) scale(2.2)', opacity: 0 }, { transform: 'translateX(-50%) scale(1)', opacity: 1 }], { duration: 700, delay: 1100, easing: E.spring });
    R.later(() => sfx('fanfare'), 1100);
    R.caption('小英雄们，出发！');
    await Promise.all([R.say('heroes_go'), R.wait(3200, true)]);
  }
  await R.close();
}

// ---------- 进关卡：英雄和怪物对峙的开场卡 ----------
export async function levelIntro(parent, { region, level, hero, mon, boss, mini }) {
  const rg = D.REGIONS[region];
  const R = new Reel(parent, { bars: false, skip: false });
  R.el.classList.add('vs');
  R.layer.innerHTML = `<div class="vs-bg" style="background-image:url(assets/img/bg/${rg.bg}.webp)"></div>
    <div class="vs-band"><b>${rg.name}</b><span>${boss ? '守关大怪' : mini ? '小游戏' : '第 ' + (level + 1) + ' 关'}</span></div>
    <img class="vs-hero" src="${chr(hero, 'attack')}"><div class="vs-mark">${mini ? '★' : 'VS'}</div>${mon ? `<img class="vs-mon${boss ? ' boss' : ''}" src="${mon}">` : ''}`;
  const q = s => R.layer.querySelector(s);
  sfx('swing');
  R.a(q('.vs-band'), [{ transform: 'translateX(-110%) skewX(-12deg)' }, { transform: 'translateX(0) skewX(-12deg)' }], { duration: 420, easing: E.out });
  R.a(q('.vs-hero'), [{ transform: 'translateX(-120%)' }, { transform: 'none' }], { duration: 480, delay: 120, easing: E.out });
  if (q('.vs-mon')) R.a(q('.vs-mon'), [{ transform: 'translateX(120%)' }, { transform: 'none' }], { duration: 480, delay: 120, easing: E.out });
  R.a(q('.vs-mark'), [{ transform: 'translate(-50%,-50%) scale(3) rotate(-20deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1) rotate(0)', opacity: 1 }], { duration: 380, delay: 520, easing: E.spring });
  R.later(() => sfx('hit'), 560);
  await R.wait(1500, true);
  await R.a(R.layer, [{ clipPath: 'circle(80% at 50% 50%)' }, { clipPath: 'circle(0% at 50% 50%)' }], { duration: 420, easing: E.in });
  R.el.remove();
}

// ---------- 过关：镜头推近英雄、光芒、“过关！”、星星 ----------
export async function victory(battleRoot, { stars = 3, boss = false, shard = 0, hero = 'knight' }) {
  const R = new Reel(battleRoot.closest('.screen'), { skip: false });
  R.el.classList.add('win');
  const field = battleRoot.querySelector('.bfield');
  battleRoot.closest('.screen').querySelectorAll('.panel, .qdots, .pause, .mprompt, .mstars').forEach(x => anim(x, [{ opacity: 1 }, { opacity: 0 }], { duration: T.slow, fill: 'forwards' })); // 答题区让开，只留战场
  R.a(field, [{ transform: 'scale(1)' }, { transform: 'scale(1.18) translate(6%, 4%)' }], { duration: 900, easing: E.out });
  R.layer.innerHTML = `<div class="rays"></div><img class="win-hero" src="${chr(hero, 'attack')}" alt=""><div class="win-word">${boss ? '大胜利！' : '过关！'}</div><div class="win-stars">${[0, 1, 2].map(i => `<i class="${i < stars ? 'on' : ''}"></i>`).join('')}</div>`;
  R.a(R.layer.querySelector('.win-hero'), [{ transform: 'translate(-50%, 40%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%, -6%) scale(1.05)', opacity: 1, offset: .7 }, { transform: 'translate(-50%, 0) scale(1)', opacity: 1 }], { duration: 700, easing: E.out });
  const q = s => R.layer.querySelector(s);
  sfx('fanfare');
  const cheer = R.say(boss ? 'boss_clear' : 'clear' + Math.floor(Math.random() * 3), 5000);
  await R.a(q('.win-word'), [{ transform: 'translate(-50%,-50%) scale(3)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(.92)', opacity: 1, offset: .7 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }], { duration: 520, easing: E.out });
  for (const [i, st] of [...R.layer.querySelectorAll('.win-stars i')].entries()) {
    R.a(st, [{ transform: 'scale(0) rotate(-120deg)', opacity: 0 }, { transform: 'scale(1.25) rotate(0)', opacity: 1, offset: .7 }, { transform: 'scale(1)', opacity: 1 }], { duration: 420, easing: E.out });
    if (st.classList.contains('on')) tone(660 * Math.pow(1.26, i), .2, 'square', .2);
    await R.wait(220);
  }
  await Promise.all([cheer, R.wait(900, true)]);
  // 打败守关大怪：星火碎片从光柱里升起来
  if (boss && shard) {
    anim(R.layer.querySelector('.win-hero'), [{ opacity: 1 }, { opacity: .25 }], { duration: T.slow, fill: 'forwards' });
    const sh = h('div', 'shard-rise', `<div class="pillar"></div><img src="${D.img('shard')}"><b>星火碎片 ${shard} / 5</b>`); R.layer.append(sh);
    sfx('open');
    R.a(sh.querySelector('.pillar'), [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 500, easing: E.out });
    R.a(sh.querySelector('img'), [{ transform: 'translateY(160px) scale(.3) rotate(0)', opacity: 0 }, { transform: 'translateY(-10px) scale(1.25) rotate(360deg)', opacity: 1, offset: .7 }, { transform: 'translateY(0) scale(1) rotate(360deg)', opacity: 1 }], { duration: 1300, easing: E.out });
    R.a(sh.querySelector('b'), [{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 900 });
    await Promise.all([R.say('shard_get', 6500), R.wait(2600, true)]);
  }
  field?.getAnimations().forEach(a => a.cancel());
  await R.close();
}

// ---------- 打开新区域：地图上出现“前往 XX” ----------
export async function travel(parent, region) {
  const rg = D.REGIONS[region];
  const R = new Reel(parent, { skip: false });
  R.layer.innerHTML = `<div class="travel"><img src="${C('cine_worldmap')}"><div class="tv-word">前往 ${rg.name}！</div></div>`;
  const v = R.say('go_r' + region, 5000); sfx('fanfare');
  const q = s => R.layer.querySelector(s);
  const tx = (k, lim) => Math.max(-lim, Math.min(lim, (2 - region) * k)); // 平移不超过放大后多出来的那一截，不露黑边
  R.a(q('.travel img'), [{ transform: `scale(1.6) translateX(${tx(18, 17)}%)` }, { transform: `scale(1.9) translateX(${tx(20, 22)}%)` }], { duration: 2400, easing: 'linear' });
  R.a(q('.tv-word'), [{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }], { duration: 500, easing: E.spring });
  await Promise.all([v, R.wait(2200, true)]);
  await R.close();
}
