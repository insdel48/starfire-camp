// 战斗区：英雄、宠物、怪物的动作和特效（关键姿势图 + 程序动作）。
import { sfx, tone } from './audio.js';
import { img } from './data.js';
import { T, E, REDUCED, anim } from './motion.js';

const wait = ms => new Promise(r => setTimeout(r, ms));
const chr = (id, pose) => `assets/img/chr/${id}_${pose}.webp`;
// 动作播放：被取消也算播完（不会让战斗流程卡死）；减少动态效果时只保留透明度变化
const play = (el, kf, opt) => {
  if (REDUCED) { if (!kf.every(f => Object.keys(f).every(k => k === 'opacity' || k === 'offset'))) return Promise.resolve(); opt = { ...opt, duration: 100 }; }
  return el.animate(kf, { fill: 'forwards', ...opt }).finished.catch(() => {});
};

export class Battle {
  constructor(root) {
    this.root = root;
    root.innerHTML = `
      <div class="bfield">
        <div class="shadow hs"></div><div class="shadow ms"></div>
        <div class="actor hero"><img alt=""></div>
        <div class="actor pet"><img alt=""></div>
        <div class="actor mon"><div class="mhp"><b></b><i></i></div><img alt=""></div>
        <div class="energy"><i></i><i></i><i></i></div>
        <canvas class="fx"></canvas><div class="flash"></div>
        <button class="ult-btn" hidden><span class="ult-ic">⚡</span><span>大招</span></button>
      </div>`;
    this.f = root.querySelector('.bfield');
    this.hero = root.querySelector('.hero'); this.heroImg = this.hero.querySelector('img');
    this.pet = root.querySelector('.pet'); this.petImg = this.pet.querySelector('img');
    this.mon = root.querySelector('.mon'); this.monImg = this.mon.querySelector('img');
    this.hpBar = root.querySelector('.mhp i'); this.hpGhost = root.querySelector('.mhp b');
    this.energyEl = root.querySelector('.energy');
    this.ultBtn = root.querySelector('.ult-btn');
    this.canvas = root.querySelector('.fx'); this.ctx = this.canvas.getContext('2d');
    this.parts = []; this.idleAnims = [];
    this.loop = this.loop.bind(this); this.looping = false;
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(this.f); this.resize();
  }
  destroy() { this.dead = true; this.ro.disconnect(); this.stopIdle(); this.root.getAnimations({ subtree: true }).forEach(a => a.cancel()); this.parts = []; }
  // 等正在进行的怪物反击演完（答错后马上答对时，先演完反击再出招）
  settle() { return this.monPromise || Promise.resolve(); }
  resize() { this.canvas.width = Math.round(this.f.offsetWidth / 3); this.canvas.height = Math.round(this.f.offsetHeight / 3); }
  setBg(bg) { this.f.style.backgroundImage = `url(assets/img/bg/${bg}.webp)`; }
  setHero(id) { this.heroId = id; this.pose('idle'); this.idle(); }
  setPet(id, src, cls = '', hat) { this.pet.hidden = !id; if (id) { this.petImg.src = src || `assets/img/pet/${id}.webp`; this.pet.className = 'actor pet ' + cls; this.pet.querySelector('.hat')?.remove(); if (hat) this.pet.insertAdjacentHTML('beforeend', `<img class="hat" src="${hat}" alt="">`); } }
  // 宠物助攻：冲到怪物面前撞一下，冒星星，再跑回来
  async petAssist() {
    if (this.dead) return;
    if (this.pet.hidden || this.dead || this.monId === 'chest') return;
    const d = this.mon.offsetLeft - this.pet.offsetLeft - this.pet.offsetWidth;
    sfx('pop');
    await play(this.pet, [{ transform: 'none' }, { transform: `translate(${d * .5}px,-60%)` }, { transform: `translate(${d}px,0) scale(1.2,.85)` }], { duration: 300, easing: 'ease-in' });
    if (this.dead) return;
    this.burst(this.mon, 16, ['#ffe36b', '#fff', '#ff9ad8'], { speed: 2 }); this.damageText(this.mon, '助攻！', '#ffb3e6'); sfx('hit');
    await Promise.all([this.hitFlash(this.mon), play(this.pet, [{ transform: `translate(${d}px,0)` }, { transform: `translate(${d * .5}px,-40%)` }, { transform: 'none' }], { duration: 360, easing: 'ease-out', fill: 'none' })]);
    if (this.dead) return;
    this.pet.getAnimations().forEach(a => a.cancel()); this.idle();
  }
  pose(p) { this.heroImg.src = chr(this.heroId, p); }
  mpose(p) { if (this.monId) this.monImg.src = this.monId === 'chest' ? img(p === 'hurt' ? 'chestopen' : 'chest') : chr(this.monId, p); }
  // 能量：新亮起的那一格弹一下；清空时一起熄灭
  setEnergy(n) { [...this.energyEl.children].forEach((e, i) => { const was = e.classList.contains('on'); e.classList.toggle('on', i < n); if (!was && i < n) anim(e, [{ transform: 'rotate(45deg) scale(1.5)' }, { transform: 'rotate(45deg) scale(1)' }], { duration: T.slow, easing: E.spring }); }); }
  // 血条：红色立刻减少，后面的浅色条稍后跟上，看得出“刚刚掉了多少”
  setHp(frac, instant) {
    const v = `scaleX(${Math.max(0, frac)})`;
    if (instant) { [this.hpBar, this.hpGhost].forEach(b => { b.style.transition = 'none'; b.style.transform = v; void b.offsetWidth; b.style.transition = ''; }); return; }
    this.hpBar.style.transform = v; this.hpGhost.style.transform = v;
  }

  idle() {
    this.idleAnims.forEach(a => a.cancel());
    if (REDUCED || this.dead) { this.idleAnims = []; return; }
    this.idleAnims = [
      this.hero.animate([{ transform: 'scale(1,1)' }, { transform: 'scale(1.03,.96)' }, { transform: 'scale(1,1)' }], { duration: 1100, iterations: Infinity, easing: 'steps(4,end)' }),
      this.mon.animate([{ transform: 'scale(1,1)' }, { transform: 'scale(1.05,.94)' }, { transform: 'scale(.97,1.04)' }, { transform: 'scale(1,1)' }], { duration: 1000, iterations: Infinity, easing: 'steps(6,end)' }),
      this.pet.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-6%)' }, { transform: 'translateY(0)' }], { duration: 800, iterations: Infinity, easing: 'steps(4,end)' }),
    ];
  }
  stopIdle() { this.idleAnims.forEach(a => a.cancel()); this.idleAnims = []; }

  // 怪物登场。kind: 'mon' | 'boss' | 'elite' | 'chest'
  async spawn(id, { kind = 'mon', hue = 0 } = {}) {
    this.monId = id; this.kind = kind;
    this.stopIdle(); this.mon.getAnimations().forEach(a => a.cancel()); this.f.classList.remove('rage');
    this.mon.className = 'actor mon ' + kind; this.f.classList.remove('rage');
    this.shielded = kind === 'boss'; if (this.shielded) this.mon.classList.add('shield-on'); // 守关怪带护盾，第一下先把盾打破
    this.mon.style.filter = hue ? `hue-rotate(${hue}deg) saturate(1.2)` : '';
    this.mpose('idle'); this.setHp(1, true); this.mon.style.opacity = 1;
    this.f.querySelector('.ms').getAnimations().forEach(a => a.cancel());
    sfx('pop');
    await play(this.mon, [{ transform: 'translateY(-150%)', easing: E.in }, { transform: 'translateY(0) scale(1.22,.78)', offset: .5, easing: E.out }, { transform: 'translateY(-6%) scale(.94,1.06)', offset: .75, easing: E.inOut }, { transform: 'translateY(0)' }], { duration: 620, fill: 'none' });
    if (this.dead) return;
    this.idle();
  }

  // 连击：英雄头上冒出“2 连击”，越连越大
  combo(n) {
    if (this.dead) return;
    const c = this.center(this.hero), d = document.createElement('div');
    d.className = 'combo'; d.innerHTML = `<b>${n}</b> 连击！`; d.style.left = c.x + 'px'; d.style.top = (c.y - c.w * .7) + 'px';
    d.style.fontSize = Math.min(60, 30 + n * 5) + 'px'; this.f.append(d);
    tone(523 * Math.pow(1.12, Math.min(n, 8)), .15, 'square', .2);
    d.animate([{ transform: 'translate(-50%,0) scale(.3)', opacity: 0 }, { transform: 'translate(-50%,-40%) scale(1.15)', opacity: 1, offset: .3 }, { transform: 'translate(-50%,-70%) scale(1)', opacity: 1, offset: .75 }, { transform: 'translate(-50%,-90%)', opacity: 0 }], { duration: 1100, easing: 'ease-out' }).finished.catch(() => {}).then(() => d.remove());
    this.burst(this.hero, 10 + n * 3, ['#ffe36b', '#ff9a2a', '#fff'], { up: true, speed: 2 });
  }
  specialty() {
    if (this.dead) return; this.damageText(this.hero, '拿手好戏！', '#9fffb0'); this.burst(this.hero, 14, ['#9fffb0', '#fff'], { up: true, speed: 1.8 }); }
  // 远程英雄的普通攻击：从手里飞出自己的招式
  async shoot() {
    if (this.dead) return;
    const kind = { mage: 'star', mech: 'gear', ranger: 'arrow', alchemist: 'bubble', bard: 'note' }[this.heroId];
    const p = document.createElement('i'); p.className = 'proj proj-' + kind;
    const a = this.center(this.hero), b = this.center(this.mon);
    this.f.append(p);
    await p.animate([{ transform: `translate(${a.x}px,${a.y - 20}px) scale(.6) rotate(0)` }, { transform: `translate(${(a.x + b.x) / 2}px,${Math.min(a.y, b.y) - 70}px) scale(1.1) rotate(200deg)`, offset: .5 }, { transform: `translate(${b.x}px,${b.y - 10}px) scale(1) rotate(400deg)` }], { duration: REDUCED ? 1 : 360, easing: 'linear' }).finished.catch(() => {});
    if (this.dead) return;
    p.remove();
  }
  async attack(frac, crit) {
    if (this.dead) return;
    this.busy = true; this.stopIdle();
    if (this.heroId !== 'knight') { // 远程：原地出招
      this.pose('windup');
      await play(this.hero, [{ transform: 'none' }, { transform: 'translateX(-6%) scale(.96,1.04)' }], { duration: 180, easing: 'steps(3,end)' });
      if (this.dead) return;
      if (this.dead) return;
      this.pose('attack'); sfx('swing');
      await this.shoot();
      if (this.dead) return;
      if (this.dead) return;
      if (this.shielded) { this.shielded = false; this.mon.classList.remove('shield-on'); this.damageText(this.mon, '破盾！', '#9fe0ff'); sfx('boom'); this.burst(this.mon, 40, ['#bfe8ff', '#ffffff', '#6ab0ff'], { speed: 3 }); }
      if (crit) this.flashScreen('#fff', 140, .5);
      await Promise.all([this.hurt(frac, !!crit, crit ? '暴击！' : null), play(this.hero, [{ transform: 'translateX(-6%)' }, { transform: 'none' }], { duration: 200, fill: 'none' })]);
      if (this.dead) return;
      this.hero.getAnimations().forEach(a => a.cancel()); this.pose('idle'); this.idle(); this.busy = false;
      return;
    }
    this.pose('windup');
    await play(this.hero, [{ transform: 'translateX(0)' }, { transform: 'translateX(-8%) rotate(-6deg) scale(.96,1.04)' }], { duration: 200, easing: 'steps(3,end)' });
    if (this.dead) return;
    await wait(80);
    if (this.dead) return;
    if (this.dead) return;
    this.pose('attack'); sfx('swing');
    const d = this.dist();
    this.burst(this.hero, 8, ['#c9d6c0', '#8fa38a'], { up: true, speed: 1.4, g: .05 });
    if (!this.pet.hidden) play(this.pet, [{ transform: 'translateY(0)' }, { transform: 'translateY(-40%)' }, { transform: 'translateY(0)' }], { duration: 400, fill: 'none' });
    await play(this.hero, [{ transform: 'translateX(-8%) rotate(-6deg) scale(.96,1.04)' }, { transform: `translateX(${d}px) rotate(4deg) scale(1.08,.94)` }], { duration: 140, easing: 'cubic-bezier(.2,.8,.3,1)' });
    if (this.dead) return;
    if (this.dead) return;
    this.slash();
    if (this.shielded) { this.shielded = false; this.mon.classList.remove('shield-on'); this.damageText(this.mon, '破盾！', '#9fe0ff'); sfx('boom'); this.burst(this.mon, 40, ['#bfe8ff', '#ffffff', '#6ab0ff'], { speed: 3 }); }
    if (crit) { this.flashScreen('#fff', 140, .5); }
    await this.hurt(frac, !!crit, crit ? '暴击！' : null);
    if (this.dead) return;
    await play(this.hero, [{ transform: `translateX(${d}px)` }, { transform: `translateX(${d * .5}px) translateY(-18%)` }, { transform: 'translateX(0)' }], { duration: 300, easing: 'ease-out' });
    if (this.dead) return;
    this.hero.getAnimations().forEach(a => a.cancel()); this.pose('idle'); this.idle(); this.busy = false;
  }

  async hurt(frac, big, label) {
    if (this.dead) return;
    this.mpose('hurt');
    this.burst(this.mon, big ? 60 : 22, ['#fff', '#ffd24a', '#ff9a2a', '#c77dff'], { speed: big ? 3.5 : 2.4 });
    this.damageText(this.mon, label || (big ? '大招！' : '+1'), big ? '#ffe36b' : '#fff4a8');
    this.setHp(frac); sfx('hit');
    await Promise.all([
      this.hitFlash(this.mon), this.shake(big ? 16 : 7, big ? 420 : 240),
      play(this.mon, [{ transform: 'translateX(0) scale(1,1)' }, { transform: 'translateX(12%) scale(1.15,.85)' }, { transform: 'translateX(5%) scale(.95,1.05)' }, { transform: 'translateX(0) scale(1,1)' }], { duration: 380, easing: 'steps(6,end)', fill: 'none' }),
    ]);
    if (frac > 0) this.mpose('idle');
  }

  // 答错：怪物扑过来，英雄举盾挡住（不扣血）
  async monsterAttack() {
    if (this.monBusy) return this.monPromise; this.monBusy = this.busy = true;
    this.monPromise = this._monsterAttack().finally(() => { this.monBusy = this.busy = false; this.monPromise = null; });
    return this.monPromise;
  }
  async _monsterAttack() {
    if (this.dead) return;
    if (this.kind === 'chest') { await play(this.mon, [{ transform: 'rotate(0)' }, { transform: 'rotate(-8deg)' }, { transform: 'rotate(8deg)' }, { transform: 'rotate(0)' }], { duration: 400, fill: 'none' }); return; }
    this.stopIdle();
    await play(this.mon, [{ transform: 'scale(1,1)' }, { transform: 'scale(1.2,.75)' }], { duration: 220, easing: 'steps(4,end)' });
    if (this.dead) return;
    this.mpose('attack');
    const d = this.dist() * 0.85;
    await play(this.mon, [{ transform: 'translate(0,0) scale(1.2,.75)' }, { transform: 'translate(0,0) scale(.9,1.12)', offset: .15 }, { transform: `translate(${-d * .5}px,-35%)`, offset: .55 }, { transform: `translate(${-d}px,0) scale(1.15,.88)` }], { duration: 380, easing: 'linear' });
    if (this.dead) return;
    this.pose('guard'); sfx('block');
    this.shield();
    this.burst(this.hero, 14, ['#bfe8ff', '#ffffff', '#6ab0ff'], { speed: 2 });
    await Promise.all([this.shake(6, 220), play(this.hero, [{ transform: 'translateX(0)' }, { transform: 'translateX(-5%)' }, { transform: 'translateX(0)' }], { duration: 300, fill: 'none' })]);
    if (this.dead) return;
    await play(this.mon, [{ transform: `translate(${-d}px,0)` }, { transform: `translate(${-d * .5}px,-25%)` }, { transform: 'translate(0,0) scale(1.1,.9)' }, { transform: 'translate(0,0)' }], { duration: 360, easing: 'ease-out' });
    if (this.dead) return;
    this.mon.getAnimations().forEach(a => a.cancel()); this.mpose('idle'); this.pose('idle'); this.idle();
  }

  // 大招：每位英雄不同
  async ultimate(type, color, frac) {
    if (REDUCED) { this.pose('attack'); sfx('ult'); this.shielded = false; this.mon.classList.remove('shield-on'); await this.hurt(frac, true); this.pose('idle'); return; } // 不压暗、不发光、不放特效
    this.stopIdle();
    const dim = this.f.querySelector('.flash'); dim.style.background = '#000';
    const dimA = dim.animate([{ opacity: 0 }, { opacity: .55 }], { duration: 250, fill: 'forwards' });
    this.pose('windup'); sfx('ult'); this.hero.style.zIndex = 6; this.mon.style.zIndex = 6;
    const glow = this.hero.animate([{ filter: `drop-shadow(0 0 0 ${color})` }, { filter: `drop-shadow(0 0 16px ${color}) brightness(1.4)` }], { duration: 280, iterations: 4, direction: 'alternate' });
    await play(this.hero, [{ transform: 'translateY(0)' }, { transform: 'translateY(-25%) scale(1.08)' }], { duration: 450, easing: 'ease-out' });
    if (this.dead) return;
    for (let i = 0; i < 4; i++) { if (this.dead) return; this.burst(this.hero, 12, [color, '#fff'], { speed: 1.6, g: -0.03 }); await wait(80); }
    if (this.dead) return;
    this.pose('attack'); sfx('swing');
    const c = this.center(this.mon), fw = this.f.offsetWidth, fh = this.f.offsetHeight;
    const fxEl = document.createElement('div'); fxEl.className = 'ult-fx ult-' + type; fxEl.style.setProperty('--c', color);
    fxEl.style.left = c.x + 'px'; fxEl.style.top = c.y + 'px'; this.f.append(fxEl);
    if (type === 'stars' || type === 'bubble') for (let i = 0; i < 26; i++) { this.burst(this.mon, 3, type === 'stars' ? ['#fff36b', color, '#fff'] : ['#bff7ef', color, '#fff'], { speed: 2.5 }); await wait(25); }
    await wait(380);
    if (this.dead) return;
    if (this.dead) return;
    this.flashScreen('#fff', 240, .85);
    if (this.shielded) { this.shielded = false; this.mon.classList.remove('shield-on'); }
    await this.hurt(frac, true);
    if (this.dead) return;
    glow.cancel();
    fxEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }).finished.catch(() => {}).then(() => fxEl.remove());
    dim.animate([{ opacity: .55 }, { opacity: 0 }], { duration: 220, easing: E.out }).finished.catch(() => {}).then(() => dimA.cancel());
    await play(this.hero, [{ transform: 'translateY(-25%) scale(1.08)' }, { transform: 'translateY(0)' }], { duration: 240, easing: 'ease-in' });
    if (this.dead) return;
    this.hero.getAnimations().forEach(a => a.cancel()); this.hero.style.zIndex = ''; this.mon.style.zIndex = '';
    this.pose('idle'); this.idle();
  }

  async defeat() {
    if (this.dead) return;
    this.stopIdle();
    if (this.kind === 'chest') {
      this.mpose('hurt'); sfx('open');
      for (let i = 0; i < 4; i++) { this.burst(this.mon, 5, ['#ffd24a'], { coin: true, up: true, speed: 3, lift: 2, g: .2, floor: true }); sfx('coin'); await wait(130); }
      await wait(500); await play(this.mon, [{ opacity: 1 }, { opacity: 0 }], { duration: 400 });
      return;
    }
    this.mpose('hurt');
    await this.mon.animate(REDUCED ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 1 }, { opacity: 0 }, { opacity: 1 }, { opacity: 0 }, { opacity: 1 }, { opacity: 0 }], { duration: REDUCED ? 160 : 480, easing: REDUCED ? 'linear' : 'steps(6,end)', fill: 'forwards' }).finished.catch(() => {});
    if (this.dead) return;
    this.f.querySelector('.ms').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: 'forwards' });
    sfx('boom');
    this.burst(this.mon, 90, ['#c77dff', '#7b2cbf', '#e0aaff', '#fff', '#ffd24a'], { speed: 3.2 });
    await wait(180);
    if (this.dead) return;
    for (let i = 0; i < 3; i++) { this.burst(this.mon, 4, ['#ffd24a'], { coin: true, up: true, speed: 3, lift: 2, g: .2, floor: true }); sfx('coin'); await wait(120); }
    this.pose('attack');
    await play(this.hero, [{ transform: 'translateY(0)' }, { transform: 'translateY(-20%)' }, { transform: 'translateY(0)' }, { transform: 'translateY(-10%)' }, { transform: 'translateY(0)' }], { duration: 700, easing: 'ease-out', fill: 'none' });
    if (this.dead) return;
    this.pose('idle'); this.idle();
  }

  async rage() { // 守关怪半血：背景慢慢变暗、怪物变大
    this.f.classList.add('rage'); this.mon.classList.add('angry'); sfx('boom'); await this.shake(14, 500);
  }
  async wave() {
    if (this.busy) return;
    this.pose('windup'); await play(this.hero, [{ transform: 'rotate(0)' }, { transform: 'rotate(-6deg)' }, { transform: 'rotate(4deg)' }, { transform: 'rotate(0)' }], { duration: 700, fill: 'none' }); this.pose('idle');
  }

  // ---------- 特效工具 ----------
  dist() { return this.mon.offsetLeft - this.hero.offsetLeft - this.hero.offsetWidth * 0.5; }
  center(el) { return { x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight * 0.55, w: el.offsetWidth }; }
  shake(p = 10, dur = 260) {
    if (REDUCED) return Promise.resolve();
    return this.f.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${-p}px,${p / 2}px)` }, { transform: `translate(${p}px,${-p / 2}px)` }, { transform: `translate(${-p / 2}px,${-p / 2}px)` }, { transform: `translate(${p / 2}px,${p / 2}px)` }, { transform: 'translate(0,0)' }], { duration: dur, easing: 'steps(6,end)' }).finished.catch(() => {});
  }
  flashScreen(color, dur = 160, peak = .5) { if (REDUCED) return Promise.resolve(); const f = this.f.querySelector('.flash'); f.style.background = color; return f.animate([{ opacity: peak }, { opacity: 0 }], { duration: dur }).finished.catch(() => {}); }
  hitFlash(el) { if (REDUCED) return Promise.resolve(); return el.animate([{ filter: 'brightness(4) saturate(0)' }, { filter: 'none' }, { filter: 'brightness(4) saturate(0)' }, { filter: 'none' }], { duration: 220, easing: 'steps(4,end)' }).finished.catch(() => {}); }
  shield() {
    if (this.dead) return;
    const s = document.createElement('div'); s.className = 'shield'; const c = this.center(this.hero);
    s.style.left = c.x + 'px'; s.style.top = c.y + 'px'; this.f.append(s); setTimeout(() => s.remove(), 700);
  }
  slash() {
    if (this.dead) return;
    const s = document.createElement('div'); s.className = 'slash'; const c = this.center(this.mon);
    s.style.left = c.x + 'px'; s.style.top = c.y + 'px'; this.f.append(s); setTimeout(() => s.remove(), 400);
  }
  damageText(el, text, color) {
    if (this.dead) return;
    const c = this.center(el), d = document.createElement('div');
    d.className = 'dmg'; d.textContent = text; d.style.color = color; d.style.left = c.x + 'px'; d.style.top = (c.y - c.w * .45) + 'px';
    this.f.append(d);
    if (REDUCED) { d.style.transform = 'translate(-50%,-60%)'; d.animate([{ opacity: 1, offset: .7 }, { opacity: 0 }], { duration: 700 }).finished.catch(() => {}).then(() => d.remove()); return; }
    d.animate([{ transform: 'translate(-50%,0) scale(.4)', opacity: 1 }, { transform: 'translate(-50%,-60%) scale(1.3)', opacity: 1, offset: .25 }, { transform: 'translate(-50%,-90%) scale(1)', opacity: 1, offset: .7 }, { transform: 'translate(-50%,-130%) scale(1)', opacity: 0 }], { duration: 900, easing: 'ease-out' }).finished.catch(() => {}).then(() => d.remove());
  }
  burst(el, n, colors, o = {}) {
    if (REDUCED) return;
    const c = this.center(el);
    for (let i = 0; i < n; i++) {
      const ang = o.up ? (-Math.PI / 2 + (Math.random() - .5) * 1.8) : Math.random() * Math.PI * 2;
      const sp = (o.speed || 2.2) * (0.5 + Math.random());
      this.kick(); this.parts.push({ x: c.x / 3, y: c.y / 3, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - (o.lift || 0), g: o.g ?? .12, life: 40 + Math.random() * 30, s: 1 + (Math.random() * 2 | 0), col: colors[(Math.random() * colors.length) | 0], coin: o.coin, floor: o.floor });
    }
  }
  kick() { if (!this.looping && !this.dead) { this.looping = true; requestAnimationFrame(this.loop); } }
  loop() {
    if (this.dead) return;
    const { ctx, canvas } = this; ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!this.parts.length) { this.looping = false; return; }
    this.parts = this.parts.filter(p => p.life-- > 0);
    for (const p of this.parts) {
      p.vy += p.g; p.x += p.vx; p.y += p.vy;
      if (p.floor && p.y > canvas.height * .86) { p.y = canvas.height * .86; p.vy *= -.45; p.vx *= .7; }
      ctx.globalAlpha = Math.min(1, p.life / 15);
      if (p.coin) { const w = Math.max(1, Math.round(3 * Math.abs(Math.cos(p.life / 4)))); ctx.fillStyle = '#7a4a00'; ctx.fillRect(Math.round(p.x) - w, Math.round(p.y) - 3, w * 2 + 2, 6); ctx.fillStyle = '#ffd24a'; ctx.fillRect(Math.round(p.x) - w + 1, Math.round(p.y) - 2, w * 2, 4); }
      else { ctx.fillStyle = p.col; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); }
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(this.loop);
  }
}
