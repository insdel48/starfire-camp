# 逐帧量关键动作：找不同点错（不能乱跳）、拼块飞进格子（路径连续）、拖动跟手（误差）、地图英雄走到新关。
# 用法：python3 tools/motion-check.py http://localhost:8772
import sys, asyncio, json
from playwright.async_api import async_playwright
url = sys.argv[1]

SHOW = """async ([subj, kind]) => {
  const { makeQuestion } = await import('/js/gen.js'); const { runQuestion } = await import('/js/tpl.js');
  document.querySelector('#tpanel')?.remove();
  const p = document.createElement('div'); p.id = 'tpanel'; p.className = 'panel px'; p.style.zIndex = 80; document.querySelector('#stage').append(p);
  window.__tq = makeQuestion(subj, { region: 2, mathLevel: 3, kind }); runQuestion(window.__tq, p, { wrong: () => {} });
  await new Promise(r => setTimeout(r, 900)); return window.__tq.kind;
}"""
TRACK = """async ([sel, action, ms]) => {
  const el = typeof sel === 'string' ? document.querySelector(sel) : null;
  const target = el || window.__target; const pts = [];
  const r0 = target.getBoundingClientRect();
  let t0 = performance.now(); let done = false;
  const f = () => { const r = target.getBoundingClientRect(); pts.push([Math.round(r.left - r0.left), Math.round(r.top - r0.top)]); if (performance.now() - t0 < ms) requestAnimationFrame(f); else done = true; };
  requestAnimationFrame(f); eval(action);
  while (!done) await new Promise(r => setTimeout(r, 30));
  const jumps = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  return { frames: pts.length, maxStep: Math.round(Math.max(...jumps)), end: pts[pts.length - 1], maxDev: Math.max(...pts.map(p => Math.hypot(p[0], p[1]))) };
}"""

async def main():
    async with async_playwright() as p:
        b = await p.webkit.launch()
        ctx = await b.new_context(viewport={'width': 1180, 'height': 820}, has_touch=True)
        page = await ctx.new_page()
        await page.goto(url); await page.wait_for_timeout(1000)
        await page.evaluate("document.querySelector('.title-intro')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))"); await page.wait_for_timeout(300); await page.tap('.play', force=True); await page.wait_for_timeout(1200); await page.evaluate("document.querySelector('.reel-skip')?.click()"); await page.wait_for_timeout(1200)
        # 1 找不同：点错的物件只能原地抖，不能飞走
        await page.evaluate(SHOW, ['sci', 'odd'])
        await page.evaluate("window.__target = document.querySelectorAll('#tpanel .spot-item')[0]")
        r = await page.evaluate(TRACK, [None, "window.__target.click()", 600])
        print('找不同点错  最大偏离', r['maxDev'], 'px  结束位置', r['end'])
        # 2 拼块：点一下飞进格子，路径连续
        await page.evaluate(SHOW, ['sci', 'cycle'])
        await page.evaluate("window.__target = [...document.querySelectorAll('#tpanel .pool .block')].find(x => x.dataset.val === window.__tq.answer[0])")
        r = await page.evaluate(TRACK, [None, "window.__target.click()", 450])
        print('拼块飞入    帧数', r['frames'], '单帧最大位移', r['maxStep'], 'px  总位移', r['end'])
        # 3 拖动跟手：手指移动 200px，方块也该移动 200px（屏幕像素）
        await page.evaluate("window.__target = [...document.querySelectorAll('#tpanel .pool .block')].find(x => x.dataset.val === window.__tq.answer[1])")
        box = await page.evaluate("(() => { const r = window.__target.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()")
        await page.mouse.move(box[0], box[1]); await page.mouse.down()
        for i in range(1, 21): await page.mouse.move(box[0] + i * 10, box[1] + i * 3)
        moved = await page.evaluate("(() => { const r = window.__target.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()")
        await page.wait_for_timeout(50); moved = await page.evaluate("(() => { const r = window.__target.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()")
        print('拖动跟手    手指移动 (200,60)  方块移动', [round(moved[0] - box[0]), round(moved[1] - box[1])])
        r = await page.evaluate(TRACK, [None, "0", 10])
        await page.mouse.up()
        r = await page.evaluate(TRACK, [None, "0", 350])
        print('松手弹回    单帧最大位移', r['maxStep'], 'px  回到原位', r['end'])
        await b.close()
asyncio.run(main())
