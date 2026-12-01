# 多尺寸 + 减少动态效果 + 深浅色：各截营地和战斗两张图，并检查有没有内容溢出画面。
# 用法：python3 tools/screens-check.py http://localhost:8772 输出目录
import sys, asyncio
from playwright.async_api import async_playwright
url, out = sys.argv[1], sys.argv[2]
SIZES = [('ipad', 1180, 820, 'webkit'), ('ipad43', 1024, 768, 'webkit'), ('wide', 1920, 1080, 'chromium'), ('phone', 844, 390, 'webkit'), ('portrait', 820, 1180, 'webkit')]

OVERFLOW = """() => {
  const st = document.querySelector('#stage'), r = st.getBoundingClientRect(), bad = [];
  document.querySelectorAll('#stage button, #stage .card, #stage .qbox, #stage .campbar, #stage .topbar').forEach(e => {
    const b = e.getBoundingClientRect(); if (!b.width) return;
    if (b.left < r.left - 2 || b.right > r.right + 2 || b.top < r.top - 2 || b.bottom > r.bottom + 2) bad.push(e.className.slice(0, 30));
  });
  return bad.slice(0, 6);
}"""

async def run(p, name, w, h, engine, reduced=False, scheme='dark'):
    b = await getattr(p, engine).launch()
    ctx = await b.new_context(viewport={'width': w, 'height': h}, has_touch=True, reduced_motion='reduce' if reduced else 'no-preference', color_scheme=scheme)
    page = await ctx.new_page(); errs = []
    page.on('pageerror', lambda e: errs.append(str(e)))
    await page.goto(url); await page.wait_for_timeout(1200)
    tag = name + ('-reduced' if reduced else '') + ('-light' if scheme == 'light' else '')
    if name == 'portrait':
        await page.screenshot(path=f'{out}/s-{tag}.png'); print(tag, 'rotate tip visible', await page.evaluate("getComputedStyle(document.querySelector('.rotate-tip')).opacity")); await b.close(); return
    await page.evaluate("document.querySelector('.title-intro')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))"); await page.wait_for_timeout(300); await page.tap('.play', force=True); await page.wait_for_timeout(1500); await page.evaluate("document.querySelector('.reel-skip')?.click()"); await page.wait_for_timeout(1200)
    ov1 = await page.evaluate(OVERFLOW)
    await page.screenshot(path=f'{out}/s-{tag}-camp.png')
    await page.tap('.campbar .main', force=True); await page.wait_for_timeout(1300)
    await page.tap('.node.cur', force=True); await page.wait_for_timeout(700)
    await page.tap('.go-btn', force=True); await page.wait_for_timeout(5200)
    ov2 = await page.evaluate(OVERFLOW)
    await page.screenshot(path=f'{out}/s-{tag}-battle.png')
    print(tag, 'overflow camp', ov1, 'battle', ov2, 'errors', errs[:3])
    await b.close()

async def main():
    async with async_playwright() as p:
        for n, w, h, e in SIZES: await run(p, n, w, h, e)
        await run(p, 'ipad', 1180, 820, 'webkit', reduced=True)
        await run(p, 'ipad', 1180, 820, 'chromium', scheme='light')
asyncio.run(main())
