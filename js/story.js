// 开场故事：三格动画漫画，有配音。点屏幕翻页，右上角可以跳过。
import * as D from './data.js';
import { say, sfx, stopVoice } from './audio.js';
import { T, E, anim, enter, REDUCED } from './motion.js';

const h = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const chr = id => `assets/img/chr/${id}_idle.webp`;
const shard = D.img('shard');

const SCENES = {
  intro: [
    { voice: 'story1', text: '很久很久以前，星火营地的篝火又大又亮，照着整片森林。',
      art: () => `<div class="st-bg" style="background-image:url(assets/img/bg/bg_camp.webp)"></div>
        <img class="st-fire big" src="${D.img('flame1')}" alt=""><img class="st-k" src="${chr('knight')}" alt=""><img class="st-p" src="assets/img/pet/flame.webp" alt="">`,
      play: el => { anim(el.querySelector('.st-fire'), [{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }], { duration: 900, iterations: Infinity, direction: 'alternate', decor: true }); } },
    { voice: 'story2', text: '一天晚上，暗影小龙飞来，偷走了星火，把它摔成了五块碎片，藏到了五个地方！',
      art: () => `<div class="st-bg dark" style="background-image:url(assets/img/bg/bg_camp.webp)"></div>
        <img class="st-fire small" src="${D.img('flame1')}" alt="">${Array.from({ length: 5 }, (_, i) => `<img class="st-shard" style="--i:${i}" src="${shard}" alt="">`).join('')}
        <img class="st-dragon" src="assets/img/chr/boss_dragon_idle.webp" alt="">`,
      play: el => {
        sfx('boom');
        anim(el.querySelector('.st-dragon'), [{ transform: 'translateX(120%) scaleX(1)' }, { transform: 'translateX(-30%)', offset: .5 }, { transform: 'translateX(-160%)' }], { duration: 2600, easing: E.inOut, fill: 'forwards' });
        el.querySelectorAll('.st-shard').forEach((s, i) => { const a = -150 + i * 30; anim(s, [{ transform: 'translate(0,0) scale(.5)', opacity: 1 }, { transform: `translate(${Math.cos(a * Math.PI / 180) * 420}px,${Math.sin(a * Math.PI / 180) * 260}px) scale(1)`, opacity: .9 }], { duration: 1400, delay: 700 + i * 80, easing: E.out, fill: 'both' }); });
      } },
    { voice: 'story3', text: '勇敢的小英雄，答对题目、打败怪物，就能把星火碎片一块一块找回来！出发吧！',
      art: () => `<div class="st-bg" style="background-image:url(assets/img/bg/bg_forest.webp)"></div>
        <img class="st-hero" src="${chr('knight')}" alt=""><div class="st-row">${D.REGIONS.map(r => `<div class="st-rg"><i style="background-image:url(assets/img/bg/${r.bg}.webp)"></i><img src="${shard}" alt=""><b>${r.name}</b></div>`).join('')}</div>`,
      play: el => { el.querySelectorAll('.st-rg').forEach((r, i) => enter(r, { from: 'up', delay: 300 + i * 120, duration: T.slow })); anim(el.querySelector('.st-hero'), [{ transform: 'translateX(-200px)' }, { transform: 'none' }], { duration: 900, easing: E.out }); } },
  ],
};

export function story(kind, done, show) {
  const scenes = SCENES[kind]; let i = -1, busy = false;
  const el = h('div', 'screen story');
  const art = h('div', 'st-art'); const cap = h('div', 'st-cap px'); const skip = h('button', 'st-skip', '跳过 ⏭');
  const dots = h('div', 'st-dots', scenes.map(() => '<i></i>').join(''));
  el.append(art, cap, dots, skip);
  const finish = () => { if (busy === 'done') return; busy = 'done'; stopVoice(); art.getAnimations({ subtree: true }).forEach(a => a.cancel()); done(); };
  skip.onclick = e => { e.stopPropagation(); sfx('tap'); finish(); };
  const next = async () => {
    if (busy === 'done') return;
    i++; if (i >= scenes.length) return finish();
    const s = scenes[i];
    art.getAnimations({ subtree: true }).forEach(a => a.cancel()); art.innerHTML = s.art(); cap.innerHTML = `<span>${s.text}</span><i class="st-next">▶</i>`;
    [...dots.children].forEach((d, k) => d.classList.toggle('on', k <= i));
    anim(art, [{ opacity: 0 }, { opacity: 1 }], { duration: T.slow });
    enter(cap, { from: 'up', duration: T.slow });
    s.play?.(art);
    const my = i;
    await say(s.voice);
    if (my === i && busy !== 'done') setTimeout(() => my === i && next(), REDUCED ? 600 : 1200); // 读完自动翻页
  };
  el.onclick = () => { sfx('tap'); next(); };
  show(el, 'fade').then(next);
}
