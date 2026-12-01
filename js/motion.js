// 全项目唯一的一套动效语言。界面动效一律从这里取曲线和时长；CSS 里对应的是 --t-* 和 --e-* 变量。
// 两套节奏：界面（按钮、卡片、弹窗、页面）用平滑曲线；战场上的像素角色用 steps() 分帧，保留像素游戏的手感。
const mq = matchMedia('(prefers-reduced-motion: reduce)');
export let REDUCED = mq.matches;
mq.addEventListener?.('change', e => (REDUCED = e.matches));

// 时长：按下 < 小状态 < 进出场 < 页面 < 奖励。孩子反复做的操作（点卡片、点数字）只用前两档。
export const T = { press: 90, fast: 160, base: 240, slow: 360, reward: 520 };
// 曲线：进场减速、离场加速、来回移动用缓入缓出、只有“得到东西”才用回弹。
export const E = {
  out: 'cubic-bezier(.22,1,.36,1)',
  in: 'cubic-bezier(.55,0,1,.45)',
  inOut: 'cubic-bezier(.65,0,.35,1)',
  spring: 'cubic-bezier(.34,1.56,.64,1)',
  move: 'cubic-bezier(.3,.7,.25,1)', // 东西在画面里移动：起步不猛，到位轻轻停下
};

const running = new WeakMap(); // 每个元素每个通道只保留一个动画，新动画从当前样子接着动
// opts: duration, easing, delay, fill, channel, decor（纯点缀：减少动态效果时直接跳过）
export function anim(el, frames, opts = {}) {
  if (!el) return Promise.resolve();
  const { channel = 'main', decor = false, ...o } = opts;
  if (REDUCED && decor) return Promise.resolve();
  if (REDUCED) { // 只保留首尾、不位移，时间压到很短
    frames = [frames[0], frames[frames.length - 1]].map(f => { const { transform, scale, translate, rotate, offset, ...rest } = f; return Object.keys(rest).length ? rest : { opacity: f.opacity ?? 1 }; });
    o.duration = Math.min(o.duration ?? T.base, 100); o.delay = 0;
  }
  const map = running.get(el) || new Map(); running.set(el, map);
  const prev = map.get(channel);
  if (prev) {
    // 上一段还在动：新动画从此刻看到的样子出发，不跳；不把中间状态写进内联样式
    if (prev.playState === 'running' && !REDUCED) {
      const cs = getComputedStyle(el); frames = frames.slice(); const f0 = { ...frames[0] };
      if ('transform' in f0) f0.transform = cs.transform === 'none' ? 'none' : cs.transform;
      if ('opacity' in f0) f0.opacity = cs.opacity;
      frames[0] = f0;
    }
    prev.cancel();
  }
  const a = el.animate(frames, { duration: T.base, easing: E.out, fill: 'none', ...o });
  map.set(channel, a);
  return a.finished.catch(() => {});
}

// 进场：淡入 + 轻微上浮或放大
export function enter(el, { from = 'up', delay = 0, duration = T.base, dist = 12 } = {}) {
  const start = from === 'up' ? `translateY(${dist}px)` : from === 'down' ? `translateY(${-dist}px)` : from === 'right' ? `translateX(${dist}px)` : 'scale(.94)';
  return anim(el, [{ opacity: 0, transform: start }, { opacity: 1, transform: 'none' }], { duration, delay, easing: E.out, fill: 'backwards', channel: 'enter' });
}
// 离场：淡出 + 轻微缩小，结束后移除
export async function leave(el, { duration = T.fast, to = 'scale', remove = true } = {}) {
  if (!el) return;
  el.style.pointerEvents = 'none';
  const end = to === 'down' ? 'translateY(8px)' : to === 'up' ? 'translateY(-8px)' : 'scale(.96)';
  await anim(el, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: end }], { duration, easing: E.in, fill: 'forwards', channel: 'enter' });
  if (remove) el.remove();
}
// 一组元素依次进场（间隔很短，最多错开 5 个）
export function stagger(els, opts = {}) { return Promise.all([...els].map((e, i) => enter(e, { ...opts, delay: (opts.delay || 0) + Math.min(i, 5) * 35 }))); }

// 当前画面缩放比例（屏幕像素 ÷ 逻辑像素）
export function scaleOf(el) { const r = el.getBoundingClientRect(); return r.width / (el.offsetWidth || 1) || 1; }

// FLIP：记下位置 → 改 DOM → 从旧位置平滑移到新位置。动画中再次调用会从当前看到的位置接着走。
export async function flip(el, mutate, { duration, easing = E.move } = {}) {
  const a = el.getBoundingClientRect();
  running.get(el)?.get('flip')?.cancel(); // 量新位置前先去掉旧的飞行偏移
  mutate();
  const b = el.getBoundingClientRect();
  const s = scaleOf(el.parentElement || el) || 1;
  const dx = (a.left - b.left) / s, dy = (a.top - b.top) / s;
  if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
  const sx = b.width ? a.width / b.width : 1, sy = b.height ? a.height / b.height : 1;
  duration ??= Math.round(Math.min(T.slow + 60, Math.max(T.base, 200 + Math.hypot(dx, dy) * .35))); // 远的多走一会儿
  return anim(el, [{ transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})` }, { transform: 'none' }], { duration, easing, channel: 'flip' });
}

// 数字滚动：从当前显示的值滚到目标值；中途再改会从当前值接着滚
export function countTo(el, to, { duration = T.slow + 200 } = {}) {
  if (!el) return;
  const from = Number(el.dataset.v ?? el.textContent) || 0;
  el.dataset.v = to;
  cancelAnimationFrame(el._raf);
  if (REDUCED || from === to) { el.textContent = to; return; }
  const t0 = performance.now();
  const step = t => {
    const k = Math.min(1, (t - t0) / duration), e = 1 - Math.pow(1 - k, 3);
    el.textContent = Math.round(from + (to - from) * e);
    if (k < 1) el._raf = requestAnimationFrame(step);
  };
  el._raf = requestAnimationFrame(step);
  anim(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: T.base, easing: E.out, channel: 'bump', decor: true });
}

// 一个小东西沿弧线从 a 飞到 b（用于金币进计数器、颜料滴进锅）。a、b 为元素；layer 为飞行所在的容器
export function flyBetween(node, a, b, layer, { duration = T.slow + 80, delay = 0, lift = 80, size = 40 } = {}) {
  const s = scaleOf(layer), L = layer.getBoundingClientRect(), ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
  const x0 = (ra.left + ra.width / 2 - L.left) / s - size / 2, y0 = (ra.top + ra.height / 2 - L.top) / s - size / 2;
  const x1 = (rb.left + rb.width / 2 - L.left) / s - size / 2, y1 = (rb.top + rb.height / 2 - L.top) / s - size / 2;
  Object.assign(node.style, { position: 'absolute', left: 0, top: 0, width: size + 'px', height: size + 'px', zIndex: 90, pointerEvents: 'none' });
  layer.append(node);
  if (REDUCED) { node.remove(); return Promise.resolve(); }
  const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - lift;
  return node.animate([
    { transform: `translate(${x0}px,${y0}px) scale(.6)`, opacity: 0 },
    { transform: `translate(${(x0 + mx) / 2}px,${(y0 + my) / 2}px) scale(1.1)`, opacity: 1, offset: .3 },
    { transform: `translate(${(mx + x1) / 2}px,${(my + y1) / 2}px) scale(1)`, opacity: 1, offset: .7 },
    { transform: `translate(${x1}px,${y1}px) scale(.7)`, opacity: .9 },
  ], { duration, delay, easing: E.inOut, fill: 'backwards' }).finished.then(() => node.remove(), () => node.remove());
}

// 等新画面里的图片解码完再显示，避免图片一块块闪出来（最多等 300ms）
export function ready(el, ms = 300) {
  const imgs = [...el.querySelectorAll('img')].filter(i => !i.complete);
  const bgs = [...el.querySelectorAll('[style*="background-image"]'), el].map(e => (e.style.backgroundImage.match(/url\(["']?([^"')]+)/) || [])[1]).filter(Boolean)
    .map(src => { const i = new Image(); i.src = src; return i; });
  const all = [...imgs, ...bgs].map(i => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()));
  return Promise.race([Promise.all(all), new Promise(r => setTimeout(r, ms))]);
}
