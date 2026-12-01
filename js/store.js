// 存档（只存在平板本机）
const KEY = 'starfire-camp-v1';
const today = () => new Date().toLocaleDateString('sv');
const fresh = () => ({
  coins: 0, stars: {}, cleared: 0, // cleared：已通关的关数（按顺序 0..30）
  hero: 'knight', heroes: ['knight'], pets: [], pet: null, decor: [],
  stats: {}, kp: {}, days: {}, mistakes: [], seenTpl: {}, streak: { ok: 0, bad: 0 },
  settings: { mathShift: 0, off: [], bgm: true }, daily: null, started: false, adapt: 0,
});
export let S = load();
function load() {
  try { return Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { return fresh(); }
}
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} }
export function reset() { S = fresh(); save(); }

export const levelIndex = (r, l) => r * 6 + l;
export const isUnlocked = (r, l) => levelIndex(r, l) <= S.cleared;

// 记录答题：subject 科目，kp 知识点，ok 是否一次答对
export function record(subj, kp, ok) {
  const d = today();
  const day = (S.days[d] ||= { n: 0, ok: 0, ms: 0, py: 0 });
  day.n++; if (ok) day.ok++; if (ok && subj === 'py') day.py++;
  const st = (S.stats[subj] ||= { n: 0, ok: 0 }); st.n++; if (ok) st.ok++;
  const k = (S.kp[kp] ||= { n: 0, bad: 0, last: 0 }); k.n++; if (!ok) { k.bad++; k.last = Date.now(); }
  if (ok) { S.streak.ok++; S.streak.bad = 0; } else { S.streak.bad++; S.streak.ok = 0; }
  // 悄悄调难度：连对 4 题升一档，连错 2 题降一档（只在 -1..+1 之间）
  if (S.streak.ok >= 4) { S.adapt = Math.min(1, S.adapt + 1); S.streak.ok = 0; }
  if (S.streak.bad >= 2) { S.adapt = Math.max(-1, S.adapt - 1); S.streak.bad = 0; }
  if (!ok) { S.mistakes.push({ subj, kind: kp.split('.')[1], t: Date.now() }); if (S.mistakes.length > 30) S.mistakes.shift(); }
  save();
}
export function addTime(ms) { const d = today(); (S.days[d] ||= { n: 0, ok: 0, ms: 0, py: 0 }).ms += ms; save(); }

// 今日小目标
const GOALS = [['win', 1, 'goal_win'], ['py', 5, 'goal_py'], ['any', 10, 'goal_any']];
export function daily() {
  const d = today();
  if (!S.daily || S.daily.date !== d) {
    const i = Math.floor(Math.random() * 3);
    S.daily = { date: d, goals: [GOALS[i], GOALS[(i + 1) % 3]].map(([id, need, voice]) => ({ id, need, voice, have: 0, done: false })) };
    save();
  }
  return S.daily;
}
export function goalProgress(id, n = 1) {
  const g = daily(); const done = [];
  for (const x of g.goals) if (!x.done && (x.id === id || (id !== 'win' && x.id === 'any'))) {
    x.have = Math.min(x.need, x.have + n);
    if (x.have >= x.need) { x.done = true; S.coins += 20; done.push(x); }
  }
  save(); return done;
}
