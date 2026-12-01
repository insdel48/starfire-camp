// 各个画面：开始、营地、练习、伙伴、地图、闯关、结算、家长区。
import * as D from './data.js';
import { S, save, record, isUnlocked, levelIndex, daily, goalProgress, addTime } from './store.js';
import { unlock, say, sfx, bgm, setBgm, stopVoice, preload } from './audio.js';
import { makeQuestion, pick, shuffle, sample, TREASURE, KINDS, KIND_NAME } from './gen.js';
import { runQuestion } from './tpl.js';
import { Battle } from './battle.js';
import { T, E, REDUCED, anim, enter, leave, stagger, countTo, flyBetween, ready, flip } from './motion.js';

const $ = (s, el = document) => el.querySelector(s);
const wait = ms => new Promise(r => setTimeout(r, ms));
const stage = $('#stage');
const h = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const btn = (cls, html, fn) => { const b = h('button', cls, html); b.onclick = e => { sfx('tap'); fn(e); }; return b; };
const heroOf = id => D.HEROES.find(x => x.id === id);
const chr = (id, pose = 'idle') => `assets/img/chr/${id}_${pose}.webp`;
const SUBJ = [['py', '拼音', 'ā'], ['math', '数学', '1+2'], ['en', '英语', 'ABC'], ['sci', '科学', '🔬'], ['art', '艺术', '🎨']];
const coinIcon = `<img class="ic" src="${D.img('coin')}" alt="">`;
const starIcon = `<img class="ic" src="${D.img('star')}" alt="">`;
let screen = null, visible = null, showToken = 0;
// 页面切换。kind：fade 淡入淡出；push 往里走（新页从右边进来）；back 往回走；zoom 进入关卡（放大推进）
const SHOW = {
  fade: [[{ opacity: 0 }, { opacity: 1 }], [{ opacity: 1 }, { opacity: 0 }]],
  push: [[{ opacity: 0, transform: 'translateX(60px)' }, { opacity: 1, transform: 'none' }], [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(-40px)' }]],
  back: [[{ opacity: 0, transform: 'translateX(-60px)' }, { opacity: 1, transform: 'none' }], [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(40px)' }]],
  zoom: [[{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.04)' }]],
};
async function show(el, kind = 'fade') {
  stopVoice(); screen?.cleanup?.();
  const token = ++showToken;
  // 上一次切换还没完：除了眼前正显示的那页，其余（还没显示出来的、正在退场的）全部收掉
  stage.querySelectorAll('.screen').forEach(s => { if (s !== visible) s.remove(); });
  stage.querySelectorAll('.modal').forEach(m => { m._cancelled = true; m.remove(); }); // 切页带走的弹窗不再执行关闭回调
  if (visible) { visible.classList.add('leaving'); visible.inert = true; } // 旧页立刻不能再点
  screen = el;
  el.style.opacity = 0; el.inert = true; el.style.pointerEvents = 'none'; stage.append(el);
  await ready(el);
  if (token !== showToken) return;
  el.style.opacity = '';
  setTimeout(() => { if (screen === el) { el.inert = false; el.style.pointerEvents = ''; } }, T.slow * .4); // 看得见了再能点
  const [inF, outF] = SHOW[kind] || SHOW.fade;
  const old = visible; visible = el;
  if (old && old.isConnected) anim(old, outF, { duration: T.base, easing: E.in, fill: 'forwards' }).then(() => old.remove());
  anim(el, inF, { duration: T.slow, easing: E.out });
}

// ---------- 弹窗：从点开它的地方附近放大出现，关掉时缩回去 ----------
function closeModal(m, cb) {
  if (!m || m._closing) return; m._closing = true;
  anim(m, [{ opacity: 1 }, { opacity: 0 }], { duration: T.fast, easing: E.in, fill: 'forwards' });
  leave(m.firstChild, { duration: T.fast }).then(() => { m.remove(); if (!m._cancelled) cb?.(); });
}

// ---------- 缩放：逻辑画面 1200×800，等比放进屏幕 ----------
// 宽屏把画面加宽（最宽 1800），偏方的屏幕把画面加高（最高 900），尽量铺满不留黑边
function fit() {
  const a = innerWidth / innerHeight;
  const W = a >= 1.5 ? Math.min(1800, Math.round(800 * a)) : 1200, H = a >= 1.5 ? 800 : Math.min(900, Math.round(1200 / a));
  const s = Math.min(innerWidth / W, innerHeight / H);
  stage.style.setProperty('--W', W + 'px'); stage.style.setProperty('--H', H + 'px');
  stage.style.transform = `translate(-50%,-50%) scale(${s})`;
  stage.dataset.w = W; stage.dataset.h = H;
  document.body.classList.toggle('portrait', innerHeight > innerWidth);
  const sc = stage.querySelector('.camp-scene'); if (sc) sizeScene(sc);
}
document.addEventListener('touchstart', () => {}, { passive: true }); // 让 iPad 上的按下样式生效
addEventListener('resize', fit); fit();
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('dblclick', e => e.preventDefault());
document.addEventListener('contextmenu', e => e.preventDefault());

// 游戏时长
let lastTick = Date.now();
setInterval(() => { if (!document.hidden && S.started) addTime(Date.now() - lastTick); lastTick = Date.now(); }, 15000);

// 拼音字体提前加载，避免第一次出现时字形一换、算式挪位
document.fonts?.load('700 40px Andika');

// ---------- 开始 ----------
export function start() {
  const el = h('div', 'screen start');
  el.style.backgroundImage = 'url(assets/img/bg/bg_camp.webp)';
  el.append(h('div', 'title', '星火营地'), btn('play', '<span class="tri"></span><b>开始</b>', () => {
    unlock(); S.started = true; save();
    camp(true, 'zoom');
    setTimeout(() => { bgm('camp'); setBgm(S.settings.bgm); preload(['ok0', 'ok1', 'ok2', 'no0', 'no1', 'no2']); }, T.slow + 100); // 等画面切完再开音乐、预读语音
  }));
  show(el);
}

// ---------- 营地 ----------
const HERO_SPOTS = [[40, 79, 1.2], [62, 74, 1], [71, 67, .9], [30, 68, .9], [57, 64, .8], [80, 76, 1]];
let shown = null; // 上次营地上显示的数值，回来时从旧值滚到新值
function camp(first, how = 'back') {
  bgm('camp');
  const seen = S.seenCamp ||= { decor: [...S.decor], pets: [...S.pets], heroes: [...S.heroes] };
  const arrivals = [];
  const el = h('div', 'screen camp');
  const scene = h('div', 'camp-scene'); el.append(scene);
  // 摆件
  for (const d of D.DECOR) if (S.decor.includes(d.id)) {
    const e = h('button', 'deco', `<img src="${D.img(d.id)}" alt="">`);
    Object.assign(e.style, { left: d.x + '%', top: d.y + '%', width: d.w + '%' });
    e.onclick = () => { sfx('pop'); wiggle(e.firstChild); };
    if (!seen.decor.includes(d.id)) arrivals.push(e);
    scene.append(e);
  }
  // 学习徽章石碑
  const tablet = h('button', 'tablet', `<img src="${D.img('tablet')}" alt=""><div class="badges">${SUBJ.map(([k]) => `<i class="b-${badgeLevel(k)}"></i>`).join('')}</div>`);
  tablet.onclick = () => { sfx('tap'); hop(tablet.firstChild); partners('badge'); };
  scene.append(tablet);
  // 篝火：火苗三帧循环 + 火星
  const fire = h('div', 'fire', [1, 2, 3].map(i => `<img src="${D.img('flame' + i)}" alt=""${i > 1 ? ' class="off"' : ''}>`).join(''));
  const big = 1 + Math.min(1, S.cleared / 30) * .6; fire.style.setProperty('--big', big);
  scene.append(fire);
  let fi = 0; const fireT = setInterval(() => { fi = (fi + 1) % 3; [...fire.children].forEach((im, i) => im.classList.toggle('off', i !== fi)); }, 160);
  // 英雄们：当前英雄站最前面
  const order = [S.hero, ...S.heroes.filter(x => x !== S.hero)];
  order.forEach((id, i) => {
    const [x, y, s] = HERO_SPOTS[i];
    const e = h('button', 'camp-hero' + (i === 0 ? ' main' : ''), `<img src="${chr(id)}" alt="">`);
    Object.assign(e.style, { left: x + '%', top: y + '%', width: 13 * s + '%' });
    if (i > 0 && x > 50) e.classList.add('flip');
    e.onclick = () => { hop(e.firstChild); sfx('pop'); say('hero_hi_' + id); };
    if (!seen.heroes.includes(id)) arrivals.push(e);
    scene.append(e);
  });
  // 宠物：出战的站在英雄脚边，其他的在营地里走来走去
  S.pets.forEach((id, i) => {
    const main = id === S.pet;
    const e = h('button', 'camp-pet' + (main ? ' main' : ' walk'), `<img src="assets/img/pet/${id}.webp" alt="">`);
    Object.assign(e.style, main ? { left: '50%', top: '82%' } : { left: 20 + i * 12 + '%', top: 60 + (i % 2) * 6 + '%', animationDelay: -i * 2 + 's' });
    e.onclick = () => { sfx('pop'); say('pet_' + id); hop(e.firstChild); };
    if (!seen.pets.includes(id)) arrivals.push(e);
    scene.append(e);
  });
  // 顶部
  const g = daily();
  const top = h('div', 'topbar');
  const starsNow = Object.values(S.stars).reduce((a, b) => a + b, 0);
  const prev = shown || { coins: S.coins, stars: starsNow, goals: g.goals.map(x => x.have / x.need) };
  const goals = btn('goals px', `<img src="${D.img('medal')}" alt=""><span>${g.goals.map((x, i) => `<i class="${x.done ? 'done' : ''}"><b style="transform:scaleX(${prev.goals[i] ?? 0})"></b></i>`).join('')}</span>`, () => say(g.goals.map(x => x.voice)));
  const res = h('div', 'res px', `${coinIcon}<b class="n-coins" data-v="${prev.coins}">${prev.coins}</b>${starIcon}<b class="n-stars" data-v="${prev.stars}">${prev.stars}</b>`);
  const music = btn('icon-btn px ' + (S.settings.bgm ? '' : 'off'), '♪', () => { S.settings.bgm = !S.settings.bgm; save(); setBgm(S.settings.bgm); music.classList.toggle('off', !S.settings.bgm); });
  const gear = h('button', 'icon-btn px gear', '⚙');
  longPress(gear, 2000, parentGate);
  top.append(goals, h('div', 'spacer'), res, music, gear);
  // 底部 3 个大按钮
  const bottom = h('div', 'campbar');
  bottom.append(
    btn('big-btn side', `<img src="${D.img('book')}" alt=""><b>练习</b>`, practicePicker),
    btn('big-btn main', `<img src="${D.img('signpost')}" alt=""><b>出发冒险</b>`, () => { say('go_adventure'); worldMap(); }),
    btn('big-btn side', `<img src="${chr(S.hero)}" alt=""><b>伙伴</b>`, () => partners()),
  );
  el.append(top, bottom);
  el.cleanup = () => clearInterval(fireT);
  sizeScene(scene);
  show(el, how).then(() => setTimeout(() => {
    // 数值从上次看到的滚到现在；进度条从旧长度长到新长度；新得到的东西落进营地
    countTo(res.querySelector('.n-coins'), S.coins); countTo(res.querySelector('.n-stars'), starsNow);
    goals.querySelectorAll('i b').forEach((b, i) => (b.style.transform = `scaleX(${g.goals[i].have / g.goals[i].need})`));
    shown = { coins: S.coins, stars: starsNow, goals: g.goals.map(x => x.have / x.need) };
    arrivals.forEach((e, i) => arrive(e, i * 160));
    S.seenCamp = { decor: [...S.decor], pets: [...S.pets], heroes: [...S.heroes] }; save();
  }, 120));
  if (first) say(['start', 'hero_go_' + S.hero]);
}
// 营地画面按背景图比例铺满（宽屏、偏方屏幕都让摆件对准背景里的位置）
function sizeScene(scene) {
  const W = +stage.dataset.w || 1200, H = +stage.dataset.h || 800;
  const sw = Math.max(W, H * 1.5), sh = sw / 1.5;
  Object.assign(scene.style, { inset: 'auto', width: sw + 'px', height: sh + 'px', left: (W - sw) / 2 + 'px', top: (H - sh) / 2 + 'px' });
}
// 点一下：轻轻跳一下 / 晃一下（只动图片，不动定位）
const hop = img => anim(img, [{ transform: 'none' }, { transform: 'translateY(-18%) scale(1.04,.96)', offset: .4 }, { transform: 'none' }], { duration: T.slow, easing: E.out, channel: 'tap' });
const wiggle = img => anim(img, [{ transform: 'none' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(4deg)' }, { transform: 'none' }], { duration: T.slow, easing: E.inOut, channel: 'tap', decor: true });
// 新得到的东西：从上面落下来，落地压扁一下，扬起一点灰
function arrive(e, delay) {
  const img = e.firstChild;
  anim(img, [{ transform: 'translateY(-60%)', opacity: 0 }, { transform: 'translateY(0) scale(1.08,.9)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], { duration: T.reward, delay, easing: E.out, fill: 'backwards', channel: 'arrive' })
    .then(() => { sfx('pop'); const d = h('i', 'dust'); e.append(d); setTimeout(() => d.remove(), 600); });
}
function badgeLevel(subj) { const n = S.stats[subj]?.ok || 0; return n >= 200 ? 3 : n >= 100 ? 2 : n >= 30 ? 1 : 0; }

function longPress(el, ms, fn) {
  let t;
  const ring = h('i', 'ring'); el.append(ring);
  // 按住时外框一圈慢慢亮满；手指稍微挪动不算松开；中途松手外框顺滑退回
  el.addEventListener('pointerdown', e => { try { el.setPointerCapture(e.pointerId); } catch {} el.classList.add('pressing'); t = setTimeout(() => { el.classList.remove('pressing'); fn(); }, ms); });
  const cancel = () => { clearTimeout(t); el.classList.remove('pressing'); };
  el.addEventListener('pointerup', cancel); el.addEventListener('pointercancel', cancel);
}

function modal(cls, content, onClose) {
  const m = h('div', 'modal ' + cls); const card = h('div', 'mcard px');
  const close = btn('close', '✕', () => closeModal(m, onClose));
  card.append(close, ...[].concat(content)); m.append(card); stage.append(m);
  m.addEventListener('pointerdown', e => { if (e.target === m) closeModal(m, onClose); }); // 点空白处也能关
  anim(m, [{ opacity: 0 }, { opacity: 1 }], { duration: T.base, easing: E.out });
  enter(card, { from: 'scale', duration: T.base });
  return m;
}

// ---------- 练习 ----------
function practicePicker() {
  say('practice');
  const grid = h('div', 'subj-grid');
  const m = modal('practice', grid);
  for (const [k, name, glyph] of SUBJ) {
    const b = btn('subj-card s-' + k, `<span class="glyph">${glyph}</span><b>${name}</b>`, () => { say('sub_' + k); closeModal(m, () => practice(k)); });
    grid.append(b);
  }
  stagger(grid.children, { from: 'up' });
}

// ---------- 伙伴（英雄、宠物与小摊、徽章）----------
function partners(tab = 'hero') {
  say('partner');
  const body = h('div', 'pbody');
  const tabs = h('div', 'tabs');
  let refreshT;
  const before = JSON.stringify([S.hero, S.pet, S.pets, S.decor]);
  // 关掉时：什么都没换就不动营地；换了英雄、宠物或买了东西才刷新
  const m = modal('partners', [tabs, body], () => { clearTimeout(refreshT); if (JSON.stringify([S.hero, S.pet, S.pets, S.decor]) !== before) camp(false, 'fade'); });
  const T = [['hero', '英雄'], ['pet', '宠物小摊'], ['badge', '徽章']];
  const render = t => {
    if (!tabs.children.length) T.forEach(([k, n]) => { const b = btn('tab', n, () => render(k)); b.dataset.k = k; tabs.append(b); });
    tabs.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.k === t));
    clearTimeout(refreshT);
    const same = body.dataset.t === t; body.dataset.t = t;
    body.innerHTML = '';
    if (!same) anim(body, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: T.base, easing: E.out });
    if (t === 'hero') for (const hh of D.HEROES) {
      const own = S.heroes.includes(hh.id);
      const c = btn('pcard' + (own ? '' : ' locked') + (S.hero === hh.id ? ' on' : ''), `<img src="${chr(hh.id)}" alt=""><b>${own ? hh.name : '？'}</b>`, () => {
        if (!own) { say('unlock_' + hh.id); return; }
        S.hero = hh.id; save(); say('hero_hi_' + hh.id);
        body.querySelectorAll('.pcard').forEach(x => x.classList.toggle('on', x === c)); hop(c.firstChild);
      });
      body.append(c);
    }
    if (t === 'pet') {
      body.append(h('div', 'coins-line', `${coinIcon}<b data-v="${S.coins}">${S.coins}</b>`));
      for (const p of D.PETS) {
        const own = S.pets.includes(p.id);
        const c = btn('pcard' + (S.pet === p.id ? ' on' : ''), `<img src="assets/img/pet/${p.id}.webp" alt=""><b>${p.name}</b>${own ? '' : `<span class="price">${coinIcon}${p.price}</span>`}`, () => {
          if (c._bought) return;
          if (S.pets.includes(p.id)) { S.pet = S.pet === p.id ? null : p.id; save(); say(S.pet ? 'pet_' + p.id : 'pet_pick');
            body.querySelectorAll('.pcard').forEach(x => x.querySelector('img[src*="/pet/"]') && x.classList.toggle('on', x === c && !!S.pet)); hop(c.firstChild); return; }
          buy(p.price, () => { S.pets.push(p.id); S.pet = p.id; }, c);
        });
        body.append(c);
      }
      for (const d of D.DECOR.filter(d => d.shop)) {
        const own = S.decor.includes(d.id);
        const c = btn('pcard' + (own ? ' on' : ''), `<img src="${D.img(d.id)}" alt="">${own ? '<b>✔</b>' : `<span class="price">${coinIcon}${d.shop}</span>`}`, () => { if (!S.decor.includes(d.id)) buy(d.shop, () => S.decor.push(d.id), c); else { hop(c.firstChild); say('new_deco'); } });
        body.append(c);
      }
    }
    if (t === 'badge') {
      body.append(...SUBJ.map(([k, n, g]) => { const lv = badgeLevel(k); return btn('pcard badge', `<i class="medal b-${lv}">${g}</i><b>${n}</b><small>${S.stats[k]?.ok || 0}</small>`, () => say(['sub_' + k, 'badge'])); }));
    }
  };
  function buy(price, give, card) {
    if (card._bought) return;
    const line = body.querySelector('.coins-line b');
    if (S.coins < price) { say('need_coins'); anim(line, [{ transform: 'none' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], { duration: T.slow, decor: true }); return; }
    card._bought = true; S.coins -= price; give(); save(); sfx('fanfare'); say('bought');
    countTo(line, S.coins);
    // 价签换成“已拥有”：价签缩走，卡片亮起来
    const price$ = card.querySelector('.price'); if (price$) leave(price$, { duration: T.fast });
    if (card.querySelector('img[src*="/pet/"]')) body.querySelectorAll('.pcard').forEach(x => x.querySelector('img[src*="/pet/"]') && x.classList.toggle('on', x === card));
    else card.classList.add('on');
    hop(card.firstChild);
    clearTimeout(refreshT); refreshT = setTimeout(() => body.isConnected && body.dataset.t === 'pet' && render('pet'), T.slow + 120); // 换成已拥有的卡片（同一页不再淡入）
  }
  render(typeof tab === 'string' ? tab : 'hero');
  stagger(body.children, { from: 'up' });
}

// ---------- 世界地图 ----------
const NODE = [[130, 560], [320, 470], [510, 580], [700, 480], [890, 570], [1070, 470]];
let mapSeen = null; // 上次看到地图时的进度：新开的关在这里播放“解锁”
function worldMap(how = 'push') {
  bgm('camp');
  const from = mapSeen ?? S.cleared; mapSeen = S.cleared;
  const el = h('div', 'screen map');
  const scroller = h('div', 'map-scroll');
  const strip = h('div', 'map-strip');
  D.REGIONS.forEach((rg, r) => {
    const p = h('div', 'map-panel'); p.style.backgroundImage = `url(assets/img/bg/${rg.bg}.webp)`;
    p.append(h('div', 'region-name px', rg.name));
    const pts = NODE.map(([x, y]) => `${x},${y}`).join(' ');
    p.insertAdjacentHTML('beforeend', `<svg class="path" viewBox="0 0 1200 800" preserveAspectRatio="none"><polyline points="0,${NODE[0][1]} ${pts} 1200,${NODE[5][1]}" /></svg>`);
    NODE.forEach(([x, y], l) => {
      const idx = levelIndex(r, l), open = isUnlocked(r, l), st = S.stars[idx] || 0, boss = l === 5;
      const fresh = idx === S.cleared && from < S.cleared; // 刚刚解锁
      const n = h('button', `node ${open && !fresh ? 'open' : 'lock'} ${boss ? 'boss' : ''} ${idx === S.cleared && !fresh ? 'cur' : ''}`,
        `<span class="num">${boss ? '' : l + 1}</span>${boss ? `<img src="${chr(rg.boss)}" alt="">` : ''}<span class="nstars">${[0, 1, 2].map(i => `<i class="${i < st ? 'on' : ''}"></i>`).join('')}</span>`);
      n.style.left = x + 'px'; n.style.top = y / 8 + '%'; n.dataset.idx = idx;
      n.onclick = () => {
        if (!n.classList.contains('open')) { sfx('no'); anim(n.firstChild, [{ transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], { duration: T.slow, easing: E.out, decor: true }); say('locked'); return; }
        sfx('tap'); levelPopup(r, l, n);
      };
      p.append(n);
    });
    strip.append(p);
  });
  scroller.append(strip); el.append(scroller);
  // 英雄头像：站在当前关上；刚通关时从上一关走过去
  const heroTag = h('div', 'cur-hero', `<img src="${chr(S.hero)}" alt=""><i class="arrow"></i>`);
  const nodeAt = i => strip.querySelector(`.node[data-idx="${Math.min(i, 29)}"]`);
  nodeAt(from).append(heroTag);
  el.append(btn('back px', `<img src="${D.img('tent')}" alt="">`, () => camp()));
  const W = +stage.dataset.w || 1200, centerOn = i => Math.max(0, Math.floor(Math.min(i, 29) / 6) * 1200 + NODE[Math.min(i, 29) % 6][0] - W / 2);
  const shown$ = show(el, how);
  scroller.scrollLeft = centerOn(from); // 已经挂到页面上了，滚动位置才生效
  shown$.then(async () => {
    if (from >= S.cleared || S.cleared > 29) return;
    const target = nodeAt(S.cleared);
    await wait(250);
    smoothScroll(scroller, centerOn(S.cleared));
    await wait(REDUCED ? 0 : 300);
    flip(heroTag, () => target.append(heroTag), { duration: T.reward, easing: E.inOut });
    sfx('step');
    await wait(REDUCED ? 0 : T.reward - 100);
    target.classList.remove('lock'); target.classList.add('open', 'cur'); sfx('open');
    anim(target, [{ scale: 1 }, { scale: 1.18 }, { scale: 1 }], { duration: T.reward, easing: E.spring, channel: 'unlock' });
  });
  el.cleanup = enableDragScroll(scroller);
}
function smoothScroll(el, x, dur = T.reward + 200) { // 自己做缓动，所有浏览器一样顺；手一碰就停
  if (REDUCED) { el.scrollLeft = x; return; }
  const x0 = el.scrollLeft, t0 = performance.now(); let stop = false;
  const halt = () => (stop = true); el.addEventListener('pointerdown', halt, { once: true });
  const step = t => { if (stop) return; const k = Math.min(1, (t - t0) / dur), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; el.scrollLeft = x0 + (x - x0) * e; if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function enableDragScroll(el) { // 平板上手指拖动卷轴（触屏原生也能滚，这里补鼠标）
  let sx, sl, down = false;
  el.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; sx = e.clientX; sl = el.scrollLeft; });
  const mv = e => { if (down) el.scrollLeft = sl - (e.clientX - sx); }, up = () => (down = false);
  addEventListener('pointermove', mv); addEventListener('pointerup', up);
  return () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; // 离开地图时解绑
}
function levelPopup(r, l, node) {
  const rg = D.REGIONS[r], boss = l === 5;
  const mon = boss ? rg.boss : rg.mons[l % 2];
  say(['rg_' + rg.id, 'lv' + (l + 1), ...(boss ? ['boss_lv'] : [])]);
  const st = S.stars[levelIndex(r, l)] || 0;
  const m = modal('level', [
    h('div', 'lv-title', `${rg.name} · ${l + 1}`),
    h('div', 'lv-mon', `<img src="${chr(mon)}" alt="">`),
    h('div', 'lv-stars', [0, 1, 2].map(i => `<i class="${i < st ? 'on' : ''}"></i>`).join('')),
    btn('big-btn main go-btn', `<img src="${D.img('signpost')}" alt=""><b>出发！</b>`, () => closeModal(m, () => runLevel(r, l))),
  ]);
  if (node) originFrom(m.firstChild, node);
}

// 让弹窗从点开它的东西那里放大出来
function originFrom(card, el) {
  const c = card.getBoundingClientRect(), r = el.getBoundingClientRect();
  card.style.transformOrigin = `${((r.left + r.width / 2 - c.left) / c.width) * 100}% ${((r.top + r.height / 2 - c.top) / c.height) * 100}%`;
}

// ---------- 闯关 ----------
function levelPlan(r, l) {
  const others = [['en', 'sci'], ['art', 'en'], ['sci', 'art']][(r * 6 + l) % 3];
  let subs = shuffle(['py', 'py', 'math', 'math', 'py', 'math', ...others]);
  // 家长关掉了整科的，用别的科补
  const allOff = s => KINDS[s](r, r + 1).every(k => S.settings.off.includes(`${s}.${k}`));
  subs = subs.map(s => allOff(s) ? pick(['py', 'math', 'en', 'sci', 'art'].filter(x => !allOff(x))) || s : s);
  const rg = D.REGIONS[r], boss = l === 5;
  const last = boss ? ['math', 'py'] : [subs.pop(), subs.pop()];
  const [ts, tk] = TREASURE[(r * 6 + l) % TREASURE.length];
  return [
    { mon: rg.mons[0], kind: 'mon', subs: subs.slice(0, 2) },
    { mon: rg.mons[1], kind: 'mon', subs: subs.slice(2, 4) },
    { mon: 'chest', kind: 'chest', subs: [ts], tkind: tk },
    { mon: rg.mons[l % 2], kind: 'mon', hue: 90 + l * 40, subs: subs.slice(4, 6) },
    { mon: boss ? rg.boss : rg.mons[(l + 1) % 2], kind: boss ? 'boss' : 'elite', hue: boss ? 0 : 200, subs: last, hard: boss },
  ];
}
async function runLevel(r, l) {
  const plan = levelPlan(r, l);
  const result = await battleRun({ r, plan, bg: D.REGIONS[r].bg, subjHero: heroOf(S.hero).subject });
  if (!result) return; // 中途退出
  const idx = levelIndex(r, l);
  const stars = result.bad <= 1 ? 3 : result.bad <= 3 ? 2 : 1;
  const firstClear = idx === S.cleared;
  const rewards = [];
  S.stars[idx] = Math.max(S.stars[idx] || 0, stars);
  let coins = result.coins + 10 + stars * 5;
  if (firstClear) {
    S.cleared = Math.min(30, S.cleared + 1);
    const hero = D.HEROES.find(x => x.unlock && x.unlock[0] === r && x.unlock[1] === l && !S.heroes.includes(x.id));
    if (hero) { S.heroes.push(hero.id); rewards.push({ type: 'hero', id: hero.id }); }
    const free = D.DECOR.filter(d => !d.shop && !S.decor.includes(d.id));
    if (free.length && (idx === 0 || idx % 3 === 2)) { const d = free[0]; S.decor.push(d.id); rewards.push({ type: 'deco', id: d.id }); }
    if (idx === 0 && !S.pets.length) { S.pets.push('flame'); S.pet = 'flame'; rewards.push({ type: 'pet', id: 'flame' }); }
  }
  S.coins += coins; save();
  const doneGoals = goalProgress('win');
  await chestScreen({ coins, stars, rewards, final: firstClear && idx === 29, goals: doneGoals,
    next: idx + 1 < 30 && isUnlocked(Math.floor((idx + 1) / 6), (idx + 1) % 6) ? () => runLevel(Math.floor((idx + 1) / 6), (idx + 1) % 6) : null });
}
async function practice(subj) {
  const r = Math.min(4, Math.floor(S.cleared / 6));
  const rg = D.REGIONS[r];
  const result = await battleRun({ r, practice: true, plan: [{ mon: pick(rg.mons), kind: 'mon', subs: Array(5).fill(subj) }], bg: rg.bg, subjHero: heroOf(S.hero).subject });
  if (!result) return;
  const coins = result.coins + 5; S.coins += coins; save();
  await chestScreen({ coins, stars: 0, rewards: [], practice: subj, goals: [] });
}

function mistakeKind(subj) { // 错题池：同一科的错题题型优先再出一次
  const i = S.mistakes.findIndex(m => m.subj === subj && Date.now() - m.t > 60000);
  if (i < 0) return null; const k = S.mistakes[i].kind; S.mistakes.splice(i, 1); return k;
}

// 一场战斗：按 plan 依次打怪。返回 {coins, bad} 或 null（退出）
function battleRun({ r, plan, bg, subjHero, practice }) {
  return new Promise(resolve => {
    bgm('battle');
    const el = h('div', 'screen battle-screen');
    const top = h('div', 'battle'); const panel = h('div', 'panel px');
    const dots = h('div', 'qdots');
    const total = plan.reduce((a, s) => a + s.subs.length, 0);
    dots.innerHTML = Array.from({ length: total }, () => '<i></i>').join('');
    const pause = btn('pause px', '<i></i><i></i>', () => pauseMenu());
    el.append(top, panel, dots, pause);
    show(el, 'zoom');
    const B = new Battle(top); B.setBg(bg); B.setHero(S.hero); B.setPet(S.pet);
    const hero = heroOf(S.hero);
    let energy = S.energy || 0, coins = 0, bad = 0, qn = 0, quit = false; const used = [];
    const stop = new AbortController();
    B.setEnergy(energy);
    el.cleanup = () => { quit = true; stop.abort(); B.destroy(); };
    function pauseMenu() {
      say('pause');
      const cont = btn('big-btn main', '<span class="tri"></span><b>继续</b>', () => closeModal(m));
      const where = practice ? '回营地' : '回地图';
      const out = btn('small-btn', where, () => {
        if (!out.classList.contains('armed')) { out.classList.add('armed'); swapText(out, '再点一次' + where); return; }
        quit = true; stopVoice(); resolve(null); practice ? camp() : worldMap('back');
      });
      const m = modal('pause-m', [cont, out]);
    }
    (async () => {
      for (const step of plan) {
        if (quit) return;
        if (step.kind === 'chest') say('treasure'); else if (step !== plan[0]) say(step.kind === 'boss' ? 'boss_angry' : 'next_mon');
        await B.spawn(step.mon, { kind: step.kind, hue: step.hue });
        if (quit) return;
        const n = step.subs.length;
        for (let i = 0; i < n; i++) {
          if (quit) return;
          const subj = step.subs[i];
          const mathLevel = Math.max(1, Math.min(5, r + 1 + (S.settings.mathShift || 0) + (S.adapt || 0) + (step.hard && subj === 'math' ? 1 : 0)));
          const kind = step.tkind || (step.hard && subj === 'math' ? pick(['pattern', 'queue', 'trade', 'cubes'].filter(k => KINDS.math(r, mathLevel).includes(k))) : mistakeKind(subj));
          const q = makeQuestion(subj, { region: r, mathLevel, off: S.settings.off, kind, avoid: used }); used.push(`${subj}.${q.kind}`);
          dots.children[qn]?.classList.add('cur');
          const res = await runQuestion(q, panel, { wrong: () => B.monsterAttack(), idle: () => B.wave(), signal: stop.signal });
          if (quit || res.aborted) return;
          await B.settle();
          if (quit) return; // 反击演完时可能已经退出：不再记分、不再推进
          const ok = res.mistakes === 0;
          record(subj, q.kp, ok); if (!ok) bad++;
          goalProgress(subj === 'py' ? 'py' : 'ok');
          coins += (ok ? 2 : 1) + (hero.subject === subj ? 1 : 0) + (step.kind === 'chest' ? 5 : 0);
          dots.children[qn].className = ok ? 'ok' : 'done'; qn++;
          say([pick(D.PRAISE), ...(q.after || [])]);
          const frac = (n - i - 1) / n;
          if (step.kind === 'chest') { await wait(600); if (quit) return; await B.defeat(); break; }
          energy++; B.setEnergy(Math.min(3, energy));
          if (energy >= 3) {
            B.ultBtn.hidden = false; say('ult_ready');
            anim(B.ultBtn, [{ transform: 'translateX(-50%) scale(0)', opacity: 0 }, { transform: 'translateX(-50%) scale(1)', opacity: 1 }], { duration: T.slow, easing: E.spring, channel: 'show' });
            await new Promise(ok2 => { if (stop.signal.aborted) return ok2(); stop.signal.addEventListener('abort', () => { B.ultBtn.onclick = null; ok2(); }, { once: true }); B.ultBtn.onclick = () => { B.ultBtn.onclick = null; sfx('tap');
              anim(B.ultBtn, [{ transform: 'translateX(-50%) scale(1)', opacity: 1 }, { transform: 'translateX(-50%) scale(1.4)', opacity: 0 }], { duration: T.fast, easing: E.in, fill: 'forwards', channel: 'show' })
                .then(() => { B.ultBtn.hidden = true; B.ultBtn.getAnimations().forEach(a => a.cancel()); }); ok2(); }; });
            if (quit) return;
            energy = 0; B.setEnergy(0);
            await B.ultimate(hero.ult, hero.color, frac);
          } else await B.attack(frac);
          if (quit) return;
          if (step.kind === 'boss' && frac <= .5 && frac + 1 / n > .5) await B.rage();
          if (frac <= 0) await B.defeat();
          await wait(250);
          if (quit) return;
        }
      }
      S.energy = energy; save();
      resolve({ coins, bad });
    })();
  });
}

function swapText(el, text) {
  anim(el, [{ opacity: 1 }, { opacity: 0 }], { duration: T.fast / 2, easing: E.in, fill: 'forwards', channel: 'text' }).then(() => { el.textContent = text; anim(el, [{ opacity: 0 }, { opacity: 1 }], { duration: T.fast, channel: 'text' }); }); // 新动画会撤掉留着的淡出
}

// ---------- 结算：敲宝箱 ----------
function chestScreen({ coins, stars, rewards, next, practice: subj, final, goals }) {
  return new Promise(resolve => {
    bgm('camp');
    const el = h('div', 'screen result');
    const chest = h('button', 'big-chest', `<img src="${D.img('chest')}" alt="">`);
    const info = h('div', 'rinfo');
    const counter = h('div', 'counter px', `${coinIcon}<b data-v="${S.coins - coins}">${S.coins - coins}</b>`);
    const title = h('div', 'rtitle', subj ? '这一轮完成啦！' : '胜利！');
    el.append(title, chest, info, h('div', 'rbar'), counter);
    show(el, 'fade').then(() => { enter(title, { from: 'down', duration: T.slow }); enter(chest, { from: 'scale', duration: T.slow, delay: 80 }); });
    say(subj ? 'round_done' : ['win', 'chest_tap']); sfx('fanfare');
    let taps = 0;
    chest.onclick = async () => {
      if (taps >= 3) return;
      taps++; sfx('chest');
      // 每敲一下晃得更厉害、缝里的光更亮
      const k = taps * .5 + .5;
      anim(chest.firstChild, [{ transform: 'none' }, { transform: `scale(${1 + .06 * k},${1 - .06 * k}) rotate(${-4 * k}deg)` }, { transform: `rotate(${3 * k}deg)` }, { transform: 'none' }], { duration: T.slow, easing: E.out, channel: 'knock' });
      chest.dataset.crack = taps;
      if (taps < 3) return;
      chest.firstChild.src = D.img('chestopen'); sfx('open');
      chest.classList.add('opened');
      anim(chest.firstChild, [{ transform: 'scale(.9)' }, { transform: 'scale(1.06)' }, { transform: 'none' }], { duration: T.reward, easing: E.spring, channel: 'knock' });
      const items = [`<div class="rw">${coinIcon}<b>+<span data-v="0">0</span></b></div>`];
      if (stars) items.push(`<div class="rw stars3">${[0, 1, 2].map(i => `<i class="${i < stars ? 'on' : ''}"></i>`).join('')}</div>`);
      info.innerHTML = items.join('');
      enter(info, { from: 'up' });
      countTo(info.querySelector('.rw span'), coins);
      // 金币从宝箱飞进右上角的钱袋，钱袋数字跟着涨
      for (let i = 0; i < 6; i++) { flyBetween(h('i', 'fly-coin'), chest, counter, el, { delay: i * 70 }); setTimeout(() => sfx('coin'), i * 70 + 380); }
      setTimeout(() => countTo(counter.querySelector('b'), S.coins), 420);
      // 星星一颗一颗亮
      info.querySelectorAll('.stars3 i.on').forEach((st, i) => anim(st, [{ transform: 'scale(0) rotate(-40deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: T.slow, delay: 300 + i * 140, easing: E.spring, fill: 'backwards' }));
      await wait(900);
      for (const g of goals || []) { await say('daily_done'); }
      for (const rw of rewards) await rewardShow(rw);
      if (final) await finalShow();
      const bar = el.querySelector('.rbar');
      const home = () => btn('big-btn side', `<img src="${D.img('tent')}" alt=""><b>回营地</b>`, () => { resolve(); camp(); });
      if (subj) bar.append(btn('big-btn main', '<span class="ic-big">↻</span><b>再来一轮</b>', () => { resolve(); practice(subj); }), home());
      else bar.append(home(), ...(next ? [btn('big-btn main', '<b>下一关</b><span class="ic-big">➜</span>', () => { resolve(); next(); })] : [btn('big-btn main', `<img src="${D.img('signpost')}" alt=""><b>地图</b>`, () => { resolve(); worldMap('back'); })]));
      stagger(bar.children, { from: 'up' });
    };
  });
}
function rewardShow(rw) {
  return new Promise(res => {
    const src = rw.type === 'hero' ? chr(rw.id) : rw.type === 'pet' ? `assets/img/pet/${rw.id}.webp` : D.img(rw.id);
    const name = rw.type === 'hero' ? heroOf(rw.id).name : rw.type === 'pet' ? D.PETS.find(p => p.id === rw.id).name : '';
    const o = h('div', 'reward-full', `<div class="rays"></div><img src="${src}" alt=""><b>${name}</b>`);
    stage.append(o); sfx('fanfare');
    anim(o, [{ opacity: 0 }, { opacity: 1 }], { duration: T.base });
    anim(o.querySelector('img'), [{ transform: 'scale(.4) translateY(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: T.reward, easing: E.spring, delay: 80, fill: 'backwards' });
    say(rw.type === 'hero' ? ['new_hero', 'hero_hi_' + rw.id] : rw.type === 'pet' ? ['new_deco', 'pet_' + rw.id] : 'new_deco');
    const done = () => { if (o._done) return; o._done = true; leave(o, { duration: T.base }).then(res); };
    o.onclick = done; setTimeout(done, 6000);
  });
}
function finalShow() {
  return new Promise(res => {
    const o = h('div', 'reward-full final', `<div class="rays"></div><img src="${D.img('crown')}" alt=""><b>大英雄！</b>`);
    stage.append(o); say('final_win'); enter(o, { from: 'scale', duration: T.reward }); o.onclick = () => leave(o, { duration: T.base }).then(res);
  });
}

// ---------- 家长区 ----------
function parentGate() {
  const a = 3 + Math.floor(Math.random() * 7), b = 3 + Math.floor(Math.random() * 7);
  let val = '';
  const disp = h('div', 'gate-q', `家长验证：${a} × ${b} = <b>?</b>`);
  const pad = h('div', 'keypad small');
  const m = modal('gate', [disp, pad]);
  for (const k of '1234567890') pad.append(btn('key', k, () => {
    val += k; disp.querySelector('b').textContent = val;
    if (val.length >= String(a * b).length) { if (Number(val) === a * b) { closeModal(m, parentPanel); } else { val = ''; disp.querySelector('b').textContent = '?'; anim(disp, [{ transform: 'none' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: T.slow, decor: true }); } }
  }));
}
function parentPanel() {
  const days = Object.entries(S.days).sort().slice(-7);
  const mins = days.reduce((a, [, d]) => a + d.ms, 0) / 60000, qs = days.reduce((a, [, d]) => a + d.n, 0);
  const subjRows = SUBJ.map(([k, n]) => { const s = S.stats[k] || { n: 0, ok: 0 }; const p = s.n ? Math.round(s.ok / s.n * 100) : 0; return `<div class="bar-row"><span>${n}</span><i><b style="transform:scaleX(0)" data-w="${p}"></b></i><em>${s.n ? p + '%' : '—'}（${s.n} 题）</em></div>`; }).join('');
  const weak = Object.entries(S.kp).filter(([, v]) => v.bad > 0).sort((a, b) => b[1].bad - a[1].bad).slice(0, 6)
    .map(([k, v]) => `<li>${KIND_NAME[k] || k}：错 ${v.bad} 次 / 共 ${v.n} 次</li>`).join('') || '<li>暂时没有常错的知识点</li>';
  const body = h('div', 'parent');
  body.innerHTML = `<h2>学习情况（近 7 天）</h2><p>游玩 ${Math.round(mins)} 分钟，答题 ${qs} 道。已通关 ${S.cleared} / 30 关。</p>
    ${subjRows}<h3>最近常错</h3><ul>${weak}</ul><h3>数学难度</h3>`;
  const diff = h('div', 'seg');
  [[-1, '同步课本'], [0, '稍难（默认）'], [1, '挑战']].forEach(([v, n]) => diff.append(btn('segb' + (S.settings.mathShift === v ? ' on' : ''), n, () => { S.settings.mathShift = v; save(); diff.querySelectorAll('.segb').forEach(x => x.classList.toggle('on', x.textContent === n)); })));
  body.append(diff, h('h3', '', '关掉还没学到的内容（每科至少留一项）'));
  const kps = h('div', 'kps');
  for (const [s, n] of SUBJ) {
    const kinds = [...new Set(KINDS[s](4, 5))];
    const row = h('div', 'kprow', `<b>${n}</b>`);
    for (const k of kinds) {
      const id = `${s}.${k}`;
      const b = btn('kp' + (S.settings.off.includes(id) ? ' off' : ''), KIND_NAME[id] || k, () => {
        const off = S.settings.off;
        if (off.includes(id)) off.splice(off.indexOf(id), 1);
        else { if (kinds.filter(x => !off.includes(`${s}.${x}`)).length <= 1) return; off.push(id); }
        save(); b.classList.toggle('off', off.includes(id));
      });
      row.append(b);
    }
    kps.append(row);
  }
  body.append(kps);
  modal('parent-m', body);
  requestAnimationFrame(() => requestAnimationFrame(() => body.querySelectorAll('.bar-row b').forEach(b => (b.style.transform = `scaleX(${b.dataset.w / 100})`))));
}

// ---------- 竖屏提示 ----------
const rot = h('div', 'rotate-tip', '<div class="pad"></div><b>请把平板横过来玩</b>');
document.body.append(rot);
let saidRotate = false;
addEventListener('resize', () => { if (innerHeight > innerWidth && S.started && !saidRotate) { saidRotate = true; say('rotate'); } });

start();
