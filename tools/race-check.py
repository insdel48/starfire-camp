# 复现审查指出的竞态：答错后马上答对、商店连点、连续切页、战斗中退出、暂停确认按钮。
# 用法：python3 tools/race-check.py http://localhost:8772
import sys, asyncio
from playwright.async_api import async_playwright
url = sys.argv[1]
W = 'ms => new Promise(r => setTimeout(r, ms))'

async def main():
    async with async_playwright() as p:
        b = await p.webkit.launch()
        ctx = await b.new_context(viewport={'width': 1180, 'height': 820}, has_touch=True)
        page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto(url); await page.evaluate("localStorage.clear()"); await page.reload(); await page.wait_for_timeout(1000)
        await page.evaluate("document.querySelector('.title-intro')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))"); await page.wait_for_timeout(300); await page.tap('.play', force=True); await page.wait_for_timeout(1200); await page.evaluate("document.querySelector('.reel-skip')?.click()"); await page.wait_for_timeout(1200)
        await page.add_script_tag(path='tools/autoplay.js')

        # 1 连续切页：营地→地图→营地 三连点，最后只能剩一页
        r = await page.evaluate(f"""async () => {{ const w = {W};
          document.querySelector('.campbar .main').click(); await w(30); document.querySelector('.back')?.click(); await w(30);
          document.querySelector('.campbar .main')?.click(); await w(900);
          return [...document.querySelectorAll('.screen')].map(s => s.className); }}""")
        print('1 连续切页后剩下的页面', r)

        # 2 商店连点：120 金币，连点 3 下 40 金币的宠物，只能扣一次
        await page.evaluate(f"""async () => {{ const w = {W}; const m = await import('/js/store.js'); m.S.coins = 120; m.S.pets = []; m.S.pet = null;
          document.querySelector('.back')?.click(); await w(700); }}""")
        r = await page.evaluate(f"""async () => {{ const w = {W}; const m = await import('/js/store.js');
          document.querySelectorAll('.campbar button')[2].click(); await w(600);
          document.querySelectorAll('.tab')[1].click(); await w(400);
          const card = [...document.querySelectorAll('.pcard')].find(c => c.innerText.includes('猫头鹰'));
          card.click(); card.click(); card.click(); await w(900);
          return {{ coins: m.S.coins, pets: m.S.pets }}; }}""")
        print('2 商店连点三下', r)

        # 3 答错后马上答对：战斗不能卡住
        await page.evaluate(f"""async () => {{ const w = {W}; document.querySelector('.modal .close')?.click(); await w(600);
          document.querySelector('.campbar .main').click(); await w(1000); document.querySelector('.node.cur').click(); await w(600);
          document.querySelector('.go-btn').click(); await w(5200); }}""")
        r = await page.evaluate(f"""async () => {{ const w = {W}; const out = [];
          for (let k = 0; k < 4; k++) {{
            let t0 = 0; while (!document.querySelector('.qbox:not(.solved)') && t0 < 40) {{ await w(150); t0++; }} await w(500);
            const q = window.__q; const before = q;
            const cs = [...document.querySelectorAll('.qbox .card')];
            if (q.tpl === 'choice' && cs.some(c => c.dataset.val !== String(q.answer))) {{
              cs.find(c => c.dataset.val !== String(q.answer)).click(); await w(400); cs.find(c => c.dataset.val === String(q.answer)).click(); }}
            else await __solve(false);
            let t = 0; while (window.__q === before && t < 60) {{ await w(250); t++; document.querySelector('.ult-btn:not([hidden])')?.click(); if (document.querySelector('.big-chest')) break; }}
            out.push(window.__q !== before ? 'next' : 'STUCK');
          }} return out; }}""")
        print('3 答错马上答对，四题后流程', r)

        # 4 暂停→第一次点退出，按钮要还看得见；再点退出回地图
        r = await page.evaluate(f"""async () => {{ const w = {W}; document.querySelector('.pause').click(); await w(500);
          const out = document.querySelector('.pause-m .small-btn'); out.click(); await w(600);
          const op = getComputedStyle(out).opacity, txt = out.textContent; out.click(); await w(900);
          return {{ op, txt, screens: [...document.querySelectorAll('.screen')].map(s => s.className) }}; }}""")
        print('4 暂停退出', r)
        # 5 答错后反击还没演完就退出：不能再记分、不能再出现大招按钮
        r = await page.evaluate(f"""async () => {{ const w = {W}; const m = await import('/js/store.js');
          document.querySelector('.node.cur').click(); await w(600); document.querySelector('.go-btn').click(); await w(5400);
          while (!document.querySelector('.qbox:not(.solved) .card')) {{ await __solve(false); await w(2500); }}
          const n0 = Object.values(m.S.stats).reduce((a, x) => a + x.n, 0);
          const q = window.__q; const cs = [...document.querySelectorAll('.qbox .card')];
          cs.find(c => c.dataset.val !== String(q.answer)).click(); await w(200); cs.find(c => c.dataset.val === String(q.answer))?.click();
          document.querySelector('.pause').click(); await w(120); const out = document.querySelector('.pause-m .small-btn'); out.click(); out.click();
          await w(3500);
          return {{ before: n0, after: Object.values(m.S.stats).reduce((a, x) => a + x.n, 0), battle: !!document.querySelector('.battle-screen'), ult: !!document.querySelector('.ult-btn:not([hidden])') }}; }}""")
        print('5 反击中退出', r)
        await page.wait_for_timeout(1000)
        print('错误', errs[:5])
        await b.close()
asyncio.run(main())
