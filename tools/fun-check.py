# 新玩法试玩：开场故事、每日礼物、四个小游戏、孵蛋、喂宠物、远程英雄和连击、营地小玩具。
# 用法：python3 tools/fun-check.py http://localhost:8772 截图目录
import sys, asyncio
from playwright.async_api import async_playwright
url, out = sys.argv[1], sys.argv[2]
W = 'ms => new Promise(r => setTimeout(r, ms))'
SOLVE = """async () => { const w = ms => new Promise(r => setTimeout(r, ms));
  for (let t = 0; t < 400; t++) {
    if (document.querySelector('.big-chest')) return 'chest';
    const m = window.__mt; if (!m) { await w(100); continue; }
    let el = null;
    if (m.kind === 'fish') el = [...document.querySelectorAll('.fish')].find(f => f.val === m.ans && !f.caught);
    if (m.kind === 'mole') el = [...document.querySelectorAll('.hole.up')].find(o => o.val === m.ans)?.querySelector('.mole');
    if (m.kind === 'balloon') el = [...document.querySelectorAll('.bal')].find(b => b.k === m.ans && !b.popped && b.getBoundingClientRect().top < innerHeight - 40 && b.getBoundingClientRect().top > 160);
    if (m.kind === 'run') el = [...document.querySelectorAll('.sign')].find(s => s.val === m.ans);
    if (el) { el.click(); await w(900); } else await w(150);
  } return 'timeout'; }"""

async def main():
    async with async_playwright() as p:
        b = await p.webkit.launch()
        ctx = await b.new_context(viewport={'width': 1180, 'height': 820}, has_touch=True)
        page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto(url); await page.evaluate('localStorage.clear()'); await page.reload(); await page.wait_for_timeout(1000)
        await page.evaluate("document.querySelector('.title-intro')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))"); await page.wait_for_timeout(300); await page.tap('.play', force=True); await page.wait_for_timeout(2500)
        await page.screenshot(path=f'{out}/f1-story.png')
        print('开场故事', await page.evaluate("!!document.querySelector('.reel')"))
        await page.tap('.reel-skip', force=True); await page.wait_for_timeout(1500)
        print('礼物', await page.evaluate("!!document.querySelector('.gift')"))
        await page.tap('.gift', force=True); await page.wait_for_timeout(2500)
        for kind in ['fish', 'mole', 'balloon', 'run']:
            await page.evaluate(f"""async () => {{ const w = {W}; document.querySelector('.campbar button').click(); await w(700);
              [...document.querySelectorAll('.mini-card')][{['fish','mole','balloon','run'].index(kind)}].click(); await w(3500); }}""")
            await page.screenshot(path=f'{out}/f-mini-{kind}.png')
            r = await page.evaluate(SOLVE)
            info = await page.evaluate(f"""async () => {{ const w = {W}; const c = document.querySelector('.big-chest'); if (c) {{ for (let i = 0; i < 3; i++) {{ c.click(); await w(250); }} await w(2500); }}
              const t = document.querySelector('.rinfo')?.innerText; [...document.querySelectorAll('.rbar button')].find(x => x.innerText.includes('回营地'))?.click(); await w(1500); return t; }}""")
            print('小游戏', kind, r, info)
        # 孵蛋：给一颗热好的蛋
        await page.evaluate(f"""async () => {{ const w = {W}; const m = await import('./js/store.js'); m.S.nest = {{ type: 'g', heat: 25, need: 25 }}; m.S.coins = 300; m.S.save?.(); }}""")
        await page.evaluate(f"""async () => {{ const w = {W}; document.querySelectorAll('.campbar button')[2].click(); await w(700); document.querySelector('.modal .close').click(); await w(800); }}""")
        r = await page.evaluate(f"""async () => {{ const w = {W}; const m = await import('./js/store.js');
          const n = document.querySelector('.nest'); const ready = n.classList.contains('ready'); for (let i = 0; i < 3; i++) {{ n.click(); await w(350); }} await w(1200);
          const shown = document.querySelector('.hatch')?.innerText; document.querySelector('.hatch')?.click(); await w(1200); return {{ ready, shown, pets: m.S.pets, shiny: m.S.shiny }}; }}""")
        print('孵蛋', r)
        await page.screenshot(path=f'{out}/f-camp-after.png')
        # 喂宠物
        r = await page.evaluate(f"""async () => {{ const w = {W}; const m = await import('./js/store.js'); document.querySelectorAll('.campbar button')[2].click(); await w(700);
          document.querySelectorAll('.tab')[1].click(); await w(500); const f = document.querySelector('.feed'); const before = JSON.stringify(m.S.petXp || {{}}); f.click(); await w(900); f.click(); await w(900);
          return {{ before, after: JSON.stringify(m.S.petXp), coins: m.S.coins }}; }}""")
        print('喂宠物', r)
        await page.screenshot(path=f'{out}/f-shop.png')
        # 营地小玩具
        await page.evaluate(f"""async () => {{ const w = {W}; document.querySelector('.modal .close').click(); await w(900); }}""")
        await page.screenshot(path=f'{out}/f-camp-toys.png')
        print('错误', errs[:6])
        await b.close()
asyncio.run(main())
