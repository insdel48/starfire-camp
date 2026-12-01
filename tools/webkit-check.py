# 用 Safari 内核（WebKit）模拟 iPad 横屏试玩：开始 → 营地 → 第一关答 4 题 → 截图。
# 用法：python3 tools/webkit-check.py http://localhost:8772 输出目录
import sys, asyncio
from playwright.async_api import async_playwright
url, out = sys.argv[1], sys.argv[2]

async def main():
    async with async_playwright() as p:
        dev = dict(p.devices['iPad Pro 11 landscape'])
        b = await p.webkit.launch()
        ctx = await b.new_context(**dev)
        page = await ctx.new_page()
        errs = []
        page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        page.on('console', lambda m: m.type == 'error' and 'Failed to load' not in m.text and errs.append(m.text))
        await page.goto(url); await page.wait_for_timeout(1500)
        await page.screenshot(path=f'{out}/wk-1-start.png')
        await page.evaluate("document.querySelector('.title-intro')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))"); await page.wait_for_timeout(300); await page.tap('.play', force=True); await page.wait_for_timeout(1500); await page.evaluate("document.querySelector('.reel-skip')?.click()"); await page.wait_for_timeout(1200)
        await page.screenshot(path=f'{out}/wk-2-camp.png')
        await page.tap('.campbar .main', force=True); await page.wait_for_timeout(1000)
        await page.tap('.node.cur', force=True); await page.wait_for_timeout(800)
        await page.tap('.go-btn', force=True); await page.wait_for_timeout(5500)
        await page.screenshot(path=f'{out}/wk-3-battle.png')
        await page.add_script_tag(path='tools/autoplay.js')
        res = []
        for i in range(4):
            res.append(await page.evaluate('__next(false)'))
        await page.screenshot(path=f'{out}/wk-4-later.png')
        font = await page.evaluate("document.fonts.check('700 40px Andika')")
        print('questions', res, 'andika', font)
        print('errors', errs[:10])
        await b.close()
asyncio.run(main())
