# 动画截图检查：标题、开场剧情、进关卡对峙、过关、打败大怪找回碎片、前往新区域。
# 用法：python3 tools/cine-check.py http://localhost:8772 截图目录
import sys, asyncio
from playwright.async_api import async_playwright
url, out = sys.argv[1], sys.argv[2]
async def main():
    async with async_playwright() as p:
        b = await p.webkit.launch(); ctx = await b.new_context(viewport={'width': 1180, 'height': 820}, has_touch=True); page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto(url, timeout=90000); await page.evaluate('localStorage.clear()'); await page.reload(timeout=90000)
        for t in (900, 2600, 4300):
            await page.wait_for_timeout(t - (0 if t == 900 else [900, 2600][[2600, 4300].index(t)]))
            await page.screenshot(path=f'{out}/c-title-{t}.png')
        await page.tap('.play', force=True)
        last = 0
        for t in (2500, 9000, 12500, 18000, 25000):
            await page.wait_for_timeout(t - last); last = t
            await page.screenshot(path=f'{out}/c-film-{t}.png')
        await page.wait_for_timeout(5000)
        print('剧情后进营地', await page.evaluate("!!document.querySelector('.camp')"))
        # 直接跳到第 6 关（守关）看进关、过关、碎片
        await page.evaluate("import('./js/store.js').then(m => { m.S.cleared = 5; m.S.giftDate = new Date().toLocaleDateString('sv'); })")
        await page.evaluate("document.querySelector('.campbar .main').click()"); await page.wait_for_timeout(1500)
        await page.evaluate("document.querySelector('.node.cur').click()"); await page.wait_for_timeout(800)
        await page.evaluate("document.querySelector('.go-btn').click()"); await page.wait_for_timeout(1300)
        await page.screenshot(path=f'{out}/c-vs.png')
        await page.wait_for_timeout(2500)
        await page.add_script_tag(path='tools/autoplay.js')
        for i in range(12):
            r = await page.evaluate('__next(false)')
            if await page.evaluate("!!document.querySelector('.reel.win')"): break
            if r in ('chest', 'stuck'): break
        for k, t in enumerate((300, 1500, 2600)):
            await page.wait_for_timeout(t if k == 0 else t - (300, 1500)[k - 1])
            await page.screenshot(path=f'{out}/c-win-{t}.png')
        await page.wait_for_timeout(4000)
        print('过关后到宝箱', await page.evaluate("!!document.querySelector('.big-chest')"))
        await page.evaluate("(async () => { const c = document.querySelector('.big-chest'); for (let i = 0; i < 3; i++) { c.click(); await new Promise(r => setTimeout(r, 250)); } })()")
        await page.wait_for_timeout(2500)
        for i in range(6):
            await page.evaluate("document.querySelector('.reward-full')?.click()"); await page.wait_for_timeout(500)
        await page.evaluate("[...document.querySelectorAll('.rbar button')].find(x => x.innerText.includes('地图') || x.innerText.includes('下一关'))?.click()"); await page.wait_for_timeout(600)
        await page.evaluate("document.querySelector('.go-btn') || [...document.querySelectorAll('.rbar button')].length"); 
        await page.screenshot(path=f'{out}/c-after.png')
        print('错误', errs[:5])
        await b.close()
asyncio.run(main())
