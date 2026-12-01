# 新玩法的竞态：礼物连点、小游戏准备期/中途退出、喂食后马上刷新、暂停时不出结算。
# 用法：python3 tools/fun-race.py http://localhost:8772
import sys, asyncio
from playwright.async_api import async_playwright
url = sys.argv[1]
W = 'ms => new Promise(r => setTimeout(r, ms))'
async def main():
    async with async_playwright() as p:
        b = await p.webkit.launch(); ctx = await b.new_context(viewport={'width': 1180, 'height': 820}, has_touch=True); page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto(url); await page.evaluate("localStorage.setItem('starfire-camp-v1', JSON.stringify({ coins: 200, storyIntro: 1, started: true, pets: ['owl'], pet: 'owl' }))"); await page.reload(); await page.wait_for_timeout(900)
        await page.evaluate("document.querySelector('.title-intro')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))"); await page.wait_for_timeout(300); await page.tap('.play', force=True); await page.wait_for_timeout(1500)
        r = await page.evaluate(f"""async () => {{ const w = {W}; const m = await import('/js/store.js'); const g = document.querySelector('.gift'); g.click(); g.click(); g.click(); await w(400); return m.S.coins; }}""")
        print('1 礼物连点三下后金币（原 200，应只多一次 10/20/30，或得到蛋不变）', r)
        await page.wait_for_timeout(2500)
        r = await page.evaluate(f"""async () => {{ const w = {W}; const m = await import('/js/store.js'); const n0 = Object.values(m.S.stats).reduce((a, x) => a + x.n, 0);
          document.querySelector('.campbar button').click(); await w(700); document.querySelector('.mini-card').click(); await w(900);
          document.querySelector('.pause').click(); await w(300); const o = document.querySelector('.pause-m .small-btn'); o.click(); o.click(); await w(4000);
          return {{ statsChange: Object.values(m.S.stats).reduce((a, x) => a + x.n, 0) - n0, fish: document.querySelectorAll('.fish').length, screen: [...document.querySelectorAll('.screen')].map(s => s.className) }}; }}""")
        print('2 小游戏准备期退出', r)
        r = await page.evaluate(f"""async () => {{ const w = {W}; const m = await import('/js/store.js');
          document.querySelector('.campbar button').click(); await w(700); document.querySelector('.mini-card').click(); await w(3500);
          const f = [...document.querySelectorAll('.fish')].find(x => x.val === window.__mt.ans); f.click(); await w(60);
          document.querySelector('.pause').click(); await w(200); const o = document.querySelector('.pause-m .small-btn'); o.click(); o.click();
          const n0 = Object.values(m.S.stats).reduce((a, x) => a + x.n, 0); await w(3000);
          return {{ statsAfterExit: Object.values(m.S.stats).reduce((a, x) => a + x.n, 0) - n0 }}; }}""")
        print('3 钓鱼收线时退出，退出后不该再记分', r)
        r = await page.evaluate(f"""async () => {{ const w = {W}; const m = await import('/js/store.js');
          document.querySelectorAll('.campbar button')[2].click(); await w(700); document.querySelectorAll('.tab')[1].click(); await w(500);
          document.querySelector('.feed').click(); await w(50); return JSON.parse(localStorage.getItem('starfire-camp-v1')).petXp; }}""")
        print('4 喂食后立刻读存档的经验', r)
        print('错误', errs[:5]); await b.close()
asyncio.run(main())
