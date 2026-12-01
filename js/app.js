// 各个画面：开始、营地、练习、伙伴、地图、闯关、结算、家长区。
import * as D from './data.js';
import { S, save, record, isUnlocked, levelIndex, daily, goalProgress, addTime } from './store.js';
import { unlock, say, sfx, bgm, setBgm, stopVoice, preload } from './audio.js';
import { makeQuestion, pick, shuffle, sample, TREASURE, KINDS, KIND_NAME } from './gen.js';
import { runQuestion } from './tpl.js';
import { Battle } from './battle.js';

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
let screen = null;
function show(el) { stopVoice(); screen?.cleanup?.(); stage.querySelectorAll('.screen').forEach(s => s.remove()); stage.append(el); screen = el; }

// ---------- 缩放：逻辑画面 1200×800，等比放进屏幕 ----------
function fit() {
  const s = Math.min(innerWidth / 1200, innerHeight / 800);
  stage.style.transform = `translate(-50%,-50%) scale(${s})`;
  document.body.classList.toggle('portrait', innerHeight > innerWidth);
}
addEventListener('resize', fit); fit();
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('dblclick', e => e.preventDefault());
document.addEventListener('contextmenu', e => e.preventDefault());

// 游戏时长
let lastTick = Date.now();
setInterval(() => { if (!document.hidden && S.started) addTime(Date.now() - lastTick); lastTick = Date.now(); }, 15000);

// ---------- 开始 ----------
export function start() {
  const el = h('div', 'screen start');
  el.style.backgroundImage = 'url(assets/img/bg/bg_camp.webp)';
  el.append(h('div', 'title', '星火营地'), btn('play', '<span class="tri"></span><b>开始</b>', () => {
    unlock(); S.started = true; save(); bgm('camp'); setBgm(S.settings.bgm);
    preload(['ok0', 'ok1', 'ok2', 'no0', 'no1', 'no2']);
    camp(true);
  }));
  show(el);
}

// ---------- 营地 ----------
const HERO_SPOTS = [[40, 79, 1.2], [62, 74, 1], [71, 67, .9], [30, 68, .9], [57, 64, .8], [80, 76, 1]];
function camp(first) {
  bgm('camp');
  const el = h('div', 'screen camp');
  const scene = h('div', 'camp-scene'); el.append(scene);
  // 摆件
  for (const d of D.DECOR) if (S.decor.includes(d.id)) {
    const e = h('button', 'deco', `<img src="${D.img(d.id)}" alt="">`);
    Object.assign(e.style, { left: d.x + '%', top: d.y + '%', width: d.w + '%' });
    e.onclick = () => { sfx('pop'); e.animate([{ transform: 'translate(-50%,-100%) rotate(0)' }, { transform: 'translate(-50%,-100%) rotate(-6deg)' }, { transform: 'translate(-50%,-100%) rotate(6deg)' }, { transform: 'translate(-50%,-100%) rotate(0)' }], { duration: 400 }); };
    scene.append(e);
  }
  // 学习徽章石碑
  const tablet = h('button', 'tablet', `<img src="${D.img('tablet')}" alt=""><div class="badges">${SUBJ.map(([k]) => `<i class="b-${badgeLevel(k)}"></i>`).join('')}</div>`);
  tablet.onclick = () => { sfx('tap'); say('badge'); };
  scene.append(tablet);
  // 篝火：火苗三帧循环 + 火星
  const fire = h('div', 'fire', [1, 2, 3].map(i => `<img src="${D.img('flame' + i)}" alt=""${i > 1 ? ' hidden' : ''}>`).join(''));
  const big = 1 + Math.min(1, S.cleared / 30) * .6; fire.style.setProperty('--big', big);
  scene.append(fire);
  let fi = 0; const fireT = setInterval(() => { fi = (fi + 1) % 3; [...fire.children].forEach((im, i) => (im.hidden = i !== fi)); }, 160);
  // 英雄们：当前英雄站最前面
  const order = [S.hero, ...S.heroes.filter(x => x !== S.hero)];
  order.forEach((id, i) => {
    const [x, y, s] = HERO_SPOTS[i];
    const e = h('button', 'camp-hero' + (i === 0 ? ' main' : ''), `<img src="${chr(id)}" alt="">`);
    Object.assign(e.style, { left: x + '%', top: y + '%', width: 13 * s + '%' });
    if (i > 0 && x > 50) e.classList.add('flip');
    e.onclick = () => { e.animate([{ transform: 'translate(-50%,-100%)' }, { transform: 'translate(-50%,-130%)' }, { transform: 'translate(-50%,-100%)' }], { duration: 450, easing: 'ease-out' }); sfx('pop'); say('hero_hi_' + id); };
    scene.append(e);
  });
  // 宠物：出战的站在英雄脚边，其他的在营地里走来走去
  S.pets.forEach((id, i) => {
    const main = id === S.pet;
    const e = h('button', 'camp-pet' + (main ? ' main' : ' walk'), `<img src="assets/img/pet/${id}.webp" alt="">`);
    Object.assign(e.style, main ? { left: '50%', top: '82%' } : { left: 20 + i * 12 + '%', top: 60 + (i % 2) * 6 + '%', animationDelay: -i * 2 + 's' });
    e.onclick = () => { sfx('pop'); say('pet_' + id); e.animate([{ transform: 'translate(-50%,-100%) scale(1)' }, { transform: 'translate(-50%,-120%) scale(1.15)' }, { transform: 'translate(-50%,-100%) scale(1)' }], { duration: 400 }); };
    scene.append(e);
  });
  // 顶部
  const g = daily();
  const top = h('div', 'topbar');
  const goals = btn('goals px', `<img src="${D.img('medal')}" alt=""><span>${g.goals.map(x => `<i class="${x.done ? 'done' : ''}"><b style="width:${x.have / x.need * 100}%"></b></i>`).join('')}</span>`, () => say(g.goals.map(x => x.voice)));
  const res = h('div', 'res px', `${coinIcon}<b>${S.coins}</b>${starIcon}<b>${Object.values(S.stars).reduce((a, b) => a + b, 0)}</b>`);
  const music = btn('icon-btn px ' + (S.settings.bgm ? '' : 'off'), '♪', () => { S.settings.bgm = !S.settings.bgm; save(); setBgm(S.settings.bgm); music.classList.toggle('off', !S.settings.bgm); });
  const gear = h('button', 'icon-btn px gear', '⚙');
  longPress(gear, 2000, parentGate);
  top.append(goals, h('div', 'spacer'), res, music, gear);
  // 底部 3 个大按钮
  const bottom = h('div', 'campbar');
  bottom.append(
    btn('big-btn side', `<img src="${D.img('book')}" alt=""><b>练习</b>`, practicePicker),
    btn('big-btn main', `<img src="${D.img('signpost')}" alt=""><b>出发冒险</b>`, () => { say('go_adventure'); worldMap(); }),
    btn('big-btn side', `<img src="${chr(S.hero)}" alt=""><b>伙伴</b>`, partners),
  );
  el.append(top, bottom);
  el.cleanup = () => clearInterval(fireT);
  show(el);
  if (first) say(['start', 'hero_go_' + S.hero]);
}
function badgeLevel(subj) { const n = S.stats[subj]?.ok || 0; return n >= 200 ? 3 : n >= 100 ? 2 : n >= 30 ? 1 : 0; }

function longPress(el, ms, fn) {
  let t;
  const ring = h('i', 'ring'); el.append(ring);
  el.addEventListener('pointerdown', () => { el.classList.add('pressing'); t = setTimeout(() => { el.classList.remove('pressing'); fn(); }, ms); });
  const cancel = () => { clearTimeout(t); el.classList.remove('pressing'); };
  el.addEventListener('pointerup', cancel); el.addEventListener('pointerleave', cancel); el.addEventListener('pointercancel', cancel);
}

function modal(cls, content, onClose) {
  const m = h('div', 'modal ' + cls); const card = h('div', 'mcard px');
  const close = btn('close', '✕', () => { m.remove(); onClose?.(); });
  card.append(close, ...[].concat(content)); m.append(card); stage.append(m);
  return m;
}

// ---------- 练习 ----------
function practicePicker() {
  say('practice');
  const grid = h('div', 'subj-grid');
  const m = modal('practice', grid);
  for (const [k, name, glyph] of SUBJ) {
    const b = btn('subj-card s-' + k, `<span class="glyph">${glyph}</span><b>${name}</b>`, () => { m.remove(); practice(k).then(() => {}); say('sub_' + k); });
    grid.append(b);
  }
}

// ---------- 伙伴（英雄、宠物与小摊、徽章）----------
function partners(tab = 'hero') {
  say('partner');
  const body = h('div', 'pbody');
  const tabs = h('div', 'tabs');
  const m = modal('partners', [tabs, body], () => camp());
  const T = [['hero', '英雄'], ['pet', '宠物小摊'], ['badge', '徽章']];
  const render = t => {
    tabs.innerHTML = ''; T.forEach(([k, n]) => tabs.append(btn('tab' + (k === t ? ' on' : ''), n, () => render(k))));
    body.innerHTML = '';
    if (t === 'hero') for (const hh of D.HEROES) {
      const own = S.heroes.includes(hh.id);
      const c = btn('pcard' + (own ? '' : ' locked') + (S.hero === hh.id ? ' on' : ''), `<img src="${chr(hh.id)}" alt=""><b>${own ? hh.name : '？'}</b>`, () => {
        if (!own) { say('unlock_' + hh.id); return; }
        S.hero = hh.id; save(); say('hero_hi_' + hh.id); render('hero');
      });
      body.append(c);
    }
    if (t === 'pet') {
      body.append(h('div', 'coins-line', `${coinIcon}<b>${S.coins}</b>`));
      for (const p of D.PETS) {
        const own = S.pets.includes(p.id);
        const c = btn('pcard' + (S.pet === p.id ? ' on' : ''), `<img src="assets/img/pet/${p.id}.webp" alt=""><b>${p.name}</b>${own ? '' : `<span class="price">${coinIcon}${p.price}</span>`}`, () => {
          if (own) { S.pet = S.pet === p.id ? null : p.id; save(); say(S.pet ? 'pet_' + p.id : 'pet_pick'); render('pet'); return; }
          buy(p.price, () => { S.pets.push(p.id); S.pet = p.id; }, 'pet');
        });
        body.append(c);
      }
      for (const d of D.DECOR.filter(d => d.shop)) {
        const own = S.decor.includes(d.id);
        const c = btn('pcard' + (own ? ' on' : ''), `<img src="${D.img(d.id)}" alt="">${own ? '<b>✔</b>' : `<span class="price">${coinIcon}${d.shop}</span>`}`, () => { if (!own) buy(d.shop, () => S.decor.push(d.id), 'pet'); });
        body.append(c);
      }
    }
    if (t === 'badge') {
      body.append(...SUBJ.map(([k, n, g]) => { const lv = badgeLevel(k); return btn('pcard badge', `<i class="medal b-${lv}">${g}</i><b>${n}</b><small>${S.stats[k]?.ok || 0}</small>`, () => say(['sub_' + k, 'badge'])); }));
    }
  };
  function buy(price, give, back) {
    if (S.coins < price) { say('need_coins'); return; }
    S.coins -= price; give(); save(); sfx('fanfare'); say('bought'); render(back);
  }
  render(typeof tab === 'string' ? tab : 'hero');
}

// ---------- 世界地图 ----------
const NODE = [[130, 560], [320, 470], [510, 580], [700, 480], [890, 570], [1070, 470]];
function worldMap() {
  bgm('camp');
  const el = h('div', 'screen map');
  const scroller = h('div', 'map-scroll');
  const strip = h('div', 'map-strip');
  D.REGIONS.forEach((rg, r) => {
    const p = h('div', 'map-panel'); p.style.backgroundImage = `url(assets/img/bg/${rg.bg}.webp)`;
    p.append(h('div', 'region-name px', rg.name));
    const pts = NODE.map(([x, y]) => `${x},${y}`).join(' ');
    p.insertAdjacentHTML('beforeend', `<svg class="path" viewBox="0 0 1200 800"><polyline points="0,${NODE[0][1]} ${pts} 1200,${NODE[5][1]}" /></svg>`);
    NODE.forEach(([x, y], l) => {
      const idx = levelIndex(r, l), open = isUnlocked(r, l), st = S.stars[idx] || 0, boss = l === 5;
      const n = h('button', `node ${open ? 'open' : 'lock'} ${boss ? 'boss' : ''} ${idx === S.cleared ? 'cur' : ''}`,
        `<span class="num">${boss ? '' : l + 1}</span>${boss ? `<img src="${chr(rg.boss)}" alt="">` : ''}<span class="nstars">${[0, 1, 2].map(i => `<i class="${i < st ? 'on' : ''}"></i>`).join('')}</span>`);
      n.style.left = x + 'px'; n.style.top = y + 'px';
      if (idx === S.cleared) n.insertAdjacentHTML('beforeend', `<img class="cur-hero" src="${chr(S.hero)}" alt=""><i class="arrow"></i>`);
      n.onclick = () => {
        if (!open) { sfx('no'); n.animate([{ transform: 'translate(-50%,-50%)' }, { transform: 'translate(-56%,-50%)' }, { transform: 'translate(-44%,-50%)' }, { transform: 'translate(-50%,-50%)' }], { duration: 300 }); say('locked'); return; }
        sfx('tap'); levelPopup(r, l);
      };
      p.append(n);
    });
    strip.append(p);
  });
  scroller.append(strip); el.append(scroller);
  el.append(btn('back px', '⌂', () => camp()));
  show(el);
  // 自动定位到当前关
  const cur = Math.min(S.cleared, 29); const r = Math.floor(cur / 6), x = r * 1200 + NODE[cur % 6][0] - 600;
  scroller.scrollLeft = Math.max(0, x);
  enableDragScroll(scroller);
}
function enableDragScroll(el) { // 平板上手指拖动卷轴（触屏原生也能滚，这里补鼠标）
  let sx, sl, down = false;
  el.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; sx = e.clientX; sl = el.scrollLeft; });
  addEventListener('pointermove', e => { if (down) el.scrollLeft = sl - (e.clientX - sx) * 1.2; });
  addEventListener('pointerup', () => (down = false));
}
function levelPopup(r, l) {
  const rg = D.REGIONS[r], boss = l === 5;
  const mon = boss ? rg.boss : rg.mons[l % 2];
  say(['rg_' + rg.id, 'lv' + (l + 1), ...(boss ? ['boss_lv'] : [])]);
  const st = S.stars[levelIndex(r, l)] || 0;
  const m = modal('level', [
    h('div', 'lv-title', `${rg.name} · ${l + 1}`),
    h('div', 'lv-mon', `<img src="${chr(mon)}" alt="">`),
    h('div', 'lv-stars', [0, 1, 2].map(i => `<i class="${i < st ? 'on' : ''}"></i>`).join('')),
    btn('big-btn main go-btn', '<b>出发！</b>', () => { m.remove(); runLevel(r, l); }),
  ]);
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
    show(el);
    const B = new Battle(top); B.setBg(bg); B.setHero(S.hero); B.setPet(S.pet);
    const hero = heroOf(S.hero);
    let energy = S.energy || 0, coins = 0, bad = 0, qn = 0, quit = false; const used = [];
    B.setEnergy(energy);
    el.cleanup = () => { B.destroy(); };
    function pauseMenu() {
      say('pause');
      const cont = btn('big-btn main', '<span class="tri"></span><b>继续</b>', () => m.remove());
      const out = btn('small-btn', '回地图', () => {
        if (!out.classList.contains('armed')) { out.classList.add('armed'); out.textContent = '再点一次回地图'; return; }
        quit = true; m.remove(); stopVoice(); resolve(null); practice ? camp() : worldMap();
      });
      const m = modal('pause-m', [cont, out]);
    }
    (async () => {
      for (const step of plan) {
        if (quit) return;
        if (step.kind === 'chest') say('treasure'); else if (step !== plan[0]) say(step.kind === 'boss' ? 'boss_angry' : 'next_mon');
        await B.spawn(step.mon, { kind: step.kind, hue: step.hue });
        const n = step.subs.length;
        for (let i = 0; i < n; i++) {
          if (quit) return;
          const subj = step.subs[i];
          const mathLevel = Math.max(1, Math.min(5, r + 1 + (S.settings.mathShift || 0) + (S.adapt || 0) + (step.hard && subj === 'math' ? 1 : 0)));
          const kind = step.tkind || (step.hard && subj === 'math' ? pick(['pattern', 'queue', 'trade', 'cubes'].filter(k => KINDS.math(r, mathLevel).includes(k))) : mistakeKind(subj));
          const q = makeQuestion(subj, { region: r, mathLevel, off: S.settings.off, kind, avoid: used }); used.push(`${subj}.${q.kind}`);
          dots.children[qn]?.classList.add('cur');
          const res = await runQuestion(q, panel, { wrong: () => B.monsterAttack(), idle: () => B.wave() });
          if (quit) return;
          const ok = res.mistakes === 0;
          record(subj, q.kp, ok); if (!ok) bad++;
          goalProgress(subj === 'py' ? 'py' : 'ok');
          coins += (ok ? 2 : 1) + (hero.subject === subj ? 1 : 0) + (step.kind === 'chest' ? 5 : 0);
          dots.children[qn].className = ok ? 'ok' : 'done'; qn++;
          say([pick(D.PRAISE), ...(q.after || [])]);
          const frac = (n - i - 1) / n;
          if (step.kind === 'chest') { await wait(600); await B.defeat(); break; }
          energy++; B.setEnergy(Math.min(3, energy));
          if (energy >= 3) {
            B.ultBtn.hidden = false; say('ult_ready');
            await new Promise(ok2 => (B.ultBtn.onclick = () => { B.ultBtn.hidden = true; ok2(); }));
            energy = 0; B.setEnergy(0);
            await B.ultimate(hero.ult, hero.color, frac);
          } else await B.attack(frac);
          if (step.kind === 'boss' && frac <= .5 && frac + 1 / n > .5) await B.rage();
          if (frac <= 0) await B.defeat();
          await wait(250);
        }
      }
      S.energy = energy; save();
      resolve({ coins, bad });
    })();
  });
}

// ---------- 结算：敲宝箱 ----------
function chestScreen({ coins, stars, rewards, next, practice: subj, final, goals }) {
  return new Promise(resolve => {
    bgm('camp');
    const el = h('div', 'screen result');
    const chest = h('button', 'big-chest', `<img src="${D.img('chest')}" alt="">`);
    const info = h('div', 'rinfo');
    el.append(h('div', 'rtitle', subj ? '这一轮完成啦！' : '胜利！'), chest, info);
    show(el);
    say(subj ? 'round_done' : ['win', 'chest_tap']); sfx('fanfare');
    let taps = 0;
    chest.onclick = async () => {
      if (taps >= 3) return;
      taps++; sfx('chest');
      chest.animate([{ transform: 'scale(1) rotate(0)' }, { transform: 'scale(1.12,.9) rotate(-5deg)' }, { transform: 'scale(.95,1.08) rotate(5deg)' }, { transform: 'scale(1)' }], { duration: 300 });
      chest.style.setProperty('--crack', taps);
      if (taps < 3) return;
      chest.firstChild.src = D.img('chestopen'); sfx('open');
      chest.classList.add('opened');
      const items = [`<div class="rw">${coinIcon}<b>+${coins}</b></div>`];
      if (stars) items.push(`<div class="rw stars3">${[0, 1, 2].map(i => `<i class="${i < stars ? 'on' : ''}"></i>`).join('')}</div>`);
      info.innerHTML = items.join('');
      for (let i = 0; i < 6; i++) { sfx('coin'); await wait(110); }
      for (const g of goals || []) { await say('daily_done'); }
      for (const rw of rewards) await rewardShow(rw);
      if (final) await finalShow();
      const bar = h('div', 'rbar');
      if (subj) bar.append(btn('big-btn main', '<b>再来一轮</b>', () => { resolve(); practice(subj); }), btn('big-btn side', '<b>回营地</b>', () => { resolve(); camp(); }));
      else bar.append(btn('big-btn side', '<b>回营地</b>', () => { resolve(); camp(); }), ...(next ? [btn('big-btn main', '<b>下一关</b>', () => { resolve(); next(); })] : [btn('big-btn main', '<b>地图</b>', () => { resolve(); worldMap(); })]));
      el.append(bar);
    };
  });
}
function rewardShow(rw) {
  return new Promise(res => {
    const src = rw.type === 'hero' ? chr(rw.id) : rw.type === 'pet' ? `assets/img/pet/${rw.id}.webp` : D.img(rw.id);
    const name = rw.type === 'hero' ? heroOf(rw.id).name : rw.type === 'pet' ? D.PETS.find(p => p.id === rw.id).name : '';
    const o = h('div', 'reward-full', `<div class="rays"></div><img src="${src}" alt=""><b>${name}</b>`);
    stage.append(o); sfx('fanfare');
    say(rw.type === 'hero' ? ['new_hero', 'hero_hi_' + rw.id] : rw.type === 'pet' ? ['new_deco', 'pet_' + rw.id] : 'new_deco');
    o.onclick = () => { o.remove(); res(); };
    setTimeout(() => { if (o.isConnected) { o.remove(); res(); } }, 6000);
  });
}
function finalShow() {
  return new Promise(res => {
    const o = h('div', 'reward-full final', `<div class="rays"></div><img src="${D.img('crown')}" alt=""><b>大英雄！</b>`);
    stage.append(o); say('final_win'); o.onclick = () => { o.remove(); res(); };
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
    if (val.length >= String(a * b).length) { if (Number(val) === a * b) { m.remove(); parentPanel(); } else { val = ''; disp.querySelector('b').textContent = '?'; } }
  }));
}
function parentPanel() {
  const days = Object.entries(S.days).sort().slice(-7);
  const mins = days.reduce((a, [, d]) => a + d.ms, 0) / 60000, qs = days.reduce((a, [, d]) => a + d.n, 0);
  const subjRows = SUBJ.map(([k, n]) => { const s = S.stats[k] || { n: 0, ok: 0 }; const p = s.n ? Math.round(s.ok / s.n * 100) : 0; return `<div class="bar-row"><span>${n}</span><i><b style="width:${p}%"></b></i><em>${s.n ? p + '%' : '—'}（${s.n} 题）</em></div>`; }).join('');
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
  modal('parent-m', body, () => camp());
}

// ---------- 竖屏提示 ----------
const rot = h('div', 'rotate-tip', '<div class="pad"></div><b>请把平板横过来玩</b>');
document.body.append(rot);
let saidRotate = false;
addEventListener('resize', () => { if (innerHeight > innerWidth && S.started && !saidRotate) { saidRotate = true; say('rotate'); } });

start();
