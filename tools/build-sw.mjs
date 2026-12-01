// 生成离线缓存 sw.js：列出游戏用到的全部文件，内容变了版本号就变。用法：node tools/build-sw.mjs
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
const roots = ['index.html', 'manifest.webmanifest', 'css', 'js', 'assets', 'icons'];
const files = [];
const walk = p => fs.statSync(p).isDirectory() ? fs.readdirSync(p).forEach(f => walk(path.join(p, f))) : !p.endsWith('.DS_Store') && !p.endsWith('.txt') && files.push(p);
roots.forEach(walk);
const hash = crypto.createHash('sha1');
for (const f of files.sort()) hash.update(f).update(fs.readFileSync(f));
const version = hash.digest('hex').slice(0, 10);
const list = ['./', ...files].map(f => `'${f.replace(/\\/g, '/')}'`).join(',\n  ');
fs.writeFileSync('sw.js', `// 自动生成（tools/build-sw.mjs），不要手改
const VERSION = '${version}';
const FILES = [
  ${list}
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
`);
const size = files.reduce((a, f) => a + fs.statSync(f).size, 0);
console.log('sw.js', version, files.length, 'files', (size / 1e6).toFixed(1), 'MB');
