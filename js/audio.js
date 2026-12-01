// 声音：语音（预生成 mp3，用 Web Audio 播放，平板解锁一次后随时能播）、8-bit 音效、背景音乐、真乐器采样。
let ac = null, master, voiceGain, sfxGain, bgmGain;
const buffers = new Map();
let voiceToken = 0, voiceSrc = null;
export let bgmOn = true;
// 读题状态：喇叭按钮据此显示“正在读”
export const voiceBus = new EventTarget();

export function unlock() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  ac = new (window.AudioContext || window.webkitAudioContext)();
  master = ac.createGain(); master.connect(ac.destination);
  voiceGain = ac.createGain(); voiceGain.gain.value = 1.0; voiceGain.connect(master);
  sfxGain = ac.createGain(); sfxGain.gain.value = 0.35; sfxGain.connect(master);
  bgmGain = ac.createGain(); bgmGain.gain.value = 0.0; bgmGain.connect(master);
  // iOS 需要在点击里播一个空声音
  const b = ac.createBuffer(1, 1, 22050), s = ac.createBufferSource(); s.buffer = b; s.connect(master); s.start(0);
  document.addEventListener('visibilitychange', () => { if (document.hidden) ac.suspend(); else ac.resume(); });
}

async function load(url) {
  if (buffers.has(url)) return buffers.get(url);
  const p = fetch(url).then(r => { if (!r.ok) throw new Error(url); return r.arrayBuffer(); })
    .then(ab => new Promise((res, rej) => ac.decodeAudioData(ab, res, rej)));
  buffers.set(url, p);
  p.catch(() => buffers.delete(url));
  return p;
}
export const preload = keys => ac && keys.forEach(k => load(`assets/voice/${k}.mp3`).catch(() => {}));

function playBuf(buf, gain, rate = 1, when = 0) {
  const s = ac.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate; s.connect(gain); s.start(ac.currentTime + when);
  return s;
}

// 依次读出若干条语音；新的一次会打断旧的。返回读完的 Promise（被打断也会结束）。
export async function say(keys, { rate = 1, gap = 0.12 } = {}) {
  if (!ac) return;
  keys = [].concat(keys).filter(Boolean);
  const token = ++voiceToken;
  stopVoice(false);
  bgmDuck(true);
  voiceBus.dispatchEvent(new Event('start'));
  try {
    for (const k of keys) {
      let buf; try { buf = await load(`assets/voice/${k}.mp3`); } catch { continue; }
      if (token !== voiceToken) return;
      voiceSrc = playBuf(buf, voiceGain, rate);
      await new Promise(r => { voiceSrc.onended = r; });
      if (token !== voiceToken) return;
      await wait(gap * 1000);
    }
  } finally { if (token === voiceToken) { voiceSrc = null; bgmDuck(false); voiceBus.dispatchEvent(new Event('end')); } }
}
export function stopVoice(all = true) {
  if (all) { voiceToken++; voiceBus.dispatchEvent(new Event('end')); }
  if (voiceSrc) { try { voiceSrc.onended && voiceSrc.onended(); voiceSrc.stop(); } catch {} voiceSrc = null; }
}
const wait = ms => new Promise(r => setTimeout(r, ms));

// ---------- 8-bit 音效 ----------
const SFX = {
  tap: [['square', 660, 880, .05, .25]],
  swing: [['square', 300, 900, .12, .2]],
  hit: [['square', 180, 60, .15, .3], ['noise', .12, .25]],
  block: [['triangle', 1200, 1500, .08, .35], ['triangle', 1800, 1700, .12, .2]],
  hurt: [['triangle', 400, 200, .15, .3]],
  ult: [['square', 200, 1400, .6, .25]],
  boom: [['noise', .45, .4], ['square', 120, 40, .4, .3]],
  coin: [['square', 988, 988, .07, .2], ['square', 1319, 1319, .14, .2, .07]],
  ok: [['square', 523, 523, .08, .22], ['square', 659, 659, .08, .22, .08], ['square', 784, 784, .16, .22, .16]],
  no: [['triangle', 330, 300, .18, .3]],
  pop: [['triangle', 500, 1300, .14, .3]],
  chest: [['square', 220, 180, .08, .3], ['noise', .08, .2]],
  open: [['square', 523, 1046, .3, .2], ['triangle', 784, 1568, .4, .2, .1]],
  fanfare: [['square', 523, 523, .12, .22], ['square', 659, 659, .12, .22, .12], ['square', 784, 784, .12, .22, .24], ['square', 1046, 1046, .4, .25, .36]],
  step: [['triangle', 200, 150, .05, .2]],
};
export function sfx(name) {
  if (!ac) return;
  for (const [type, a, b, c, d, delay = 0] of SFX[name] || []) {
    const t = ac.currentTime + delay;
    if (type === 'noise') {
      const dur = a, vol = b, buf = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), ch = buf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
      const s = ac.createBufferSource(), g = ac.createGain(); g.gain.value = vol; s.buffer = buf; s.connect(g); g.connect(sfxGain); s.start(t);
      continue;
    }
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + c);
    g.gain.setValueAtTime(d, t); g.gain.exponentialRampToValueAtTime(0.001, t + c + .06);
    o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + c + .08);
  }
}
export function tone(freq, dur = .25, type = 'square', vol = .25) {
  if (!ac) return;
  const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + dur + .02);
}

// ---------- 乐器采样 ----------
export async function instrument(name, notes, step = 0.45) {
  if (!ac) return;
  const bufs = await Promise.all(notes.map(n => load(`assets/inst/${name}_${n}.mp3`).catch(() => null)));
  bufs.forEach((b, i) => b && playBuf(b, voiceGain, 1, i * step));
  return wait(notes.length * step * 1000 + 600);
}

// ---------- 背景音乐（简单的 8-bit 循环）----------
let bgmTimer = null, bgmStep = 0, bgmMode = 'camp';
const N = n => 440 * Math.pow(2, (n - 69) / 12);
const SONGS = {
  camp: { tempo: 0.28, mel: [72, 0, 76, 79, 77, 0, 76, 74, 72, 0, 74, 76, 74, 0, 0, 0, 69, 0, 72, 76, 74, 0, 72, 71, 72, 0, 0, 0, 0, 0, 0, 0], bass: [48, 48, 55, 55, 53, 53, 55, 55] },
  cine: { tempo: 0.24, mel: [67, 0, 72, 0, 76, 79, 0, 76, 74, 0, 72, 0, 74, 76, 0, 0, 69, 0, 72, 0, 76, 0, 79, 81, 79, 0, 76, 0, 72, 0, 0, 0], bass: [48, 48, 53, 53, 45, 45, 55, 55] },
  battle: { tempo: 0.2, mel: [76, 76, 0, 76, 0, 72, 76, 0, 79, 0, 0, 0, 67, 0, 0, 0, 72, 0, 0, 67, 0, 0, 64, 0, 0, 69, 0, 71, 0, 70, 69, 0], bass: [45, 45, 52, 52, 48, 48, 50, 52] },
};
function bgmTick() {
  const s = SONGS[bgmMode], t = ac.currentTime + 0.05;
  const m = s.mel[bgmStep % s.mel.length];
  const play = (f, dur, type, vol) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(bgmGain); o.start(t); o.stop(t + dur + .02); };
  if (m) play(N(m), s.tempo * 0.9, 'square', 0.06);
  if (bgmStep % 4 === 0) play(N(s.bass[(bgmStep / 4) % s.bass.length]), s.tempo * 3.5, 'triangle', 0.12);
  bgmStep++;
  bgmTimer = setTimeout(bgmTick, s.tempo * 1000);
}
export function bgm(mode) {
  if (!ac) return;
  if (mode) bgmMode = mode;
  if (!bgmTimer) { bgmStep = 0; bgmTick(); }
  bgmGain.gain.setTargetAtTime(bgmOn ? 0.5 : 0, ac.currentTime, 0.3);
}
export function setBgm(on) { bgmOn = on; if (ac) bgmGain.gain.setTargetAtTime(on ? 0.5 : 0, ac.currentTime, 0.2); }
function bgmDuck(d) { if (ac && bgmOn) bgmGain.gain.setTargetAtTime(d ? 0.15 : 0.5, ac.currentTime, 0.15); }
