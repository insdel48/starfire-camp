# 量帧率：在无界面 Chromium 里把 CPU 降速 4 倍（接近平板），走一遍 开始→营地→地图→闯关答 5 题，
# 全程记录每一帧的间隔，并检查有没有布局抖动（CLS）和超过 50ms 的长任务。
# 用法：python3 tools/perf-check.py http://localhost:8772 [宽 高]
import sys, asyncio, json
from playwright.async_api import async_playwright
url = sys.argv[1]; W = int(sys.argv[2]) if len(sys.argv) > 2 else 1180; H = int(sys.argv[3]) if len(sys.argv) > 3 else 820

PROBE = """
window.__frames = []; window.__cls = 0; window.__long = [];
(function loop(t) { __frames.push(t); requestAnimationFrame(loop); })(performance.now());
window.__shifts = [];
new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) { __cls += e.value; __shifts.push(e.value.toFixed(3) + ' [' + (window.__q ? __q.kind : '') + ' ' + (document.querySelector('.qbox') ? document.querySelector('.qbox').className : '') + ' ' + JSON.stringify((e.sources || []).map(s => [Math.round(s.previousRect.x), Math.round(s.previousRect.y), Math.round(s.currentRect.x), Math.round(s.currentRect.y), Math.round(s.previousRect.height), Math.round(s.currentRect.height)])) + '] ' + (e.sources || []).map(s => s.node ? (s.node.className || s.node.nodeName) : '?').join('|')); } })).observe({ type: 'layout-shift', buffered: true });
new PerformanceObserver(l => l.getEntries().forEach(e => __long.push(Math.round(e.duration) + '@' + Math.round(e.startTime) + ' ' + ([...document.querySelectorAll('.screen')].map(x => x.className).join('/'))))).observe({ type: 'longtask', buffered: true });
"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': W, 'height': H}, has_touch=True)
        page = await ctx.new_page()
        cdp = await ctx.new_cdp_session(page)
        await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
        errs = []
        page.on('pageerror', lambda e: errs.append(str(e)))
        await page.add_init_script(PROBE)
        await page.goto(url); await page.wait_for_timeout(1200)
        await page.evaluate("document.querySelector('.title-intro')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))"); await page.wait_for_timeout(300); await page.click('.play', force=True); await page.wait_for_timeout(1500); await page.evaluate("document.querySelector('.reel-skip')?.click()"); await page.wait_for_timeout(1200)
        await page.click('.campbar .main', force=True); await page.wait_for_timeout(1500)
        await page.click('.node.cur', force=True); await page.wait_for_timeout(800)
        await page.click('.go-btn', force=True); await page.wait_for_timeout(5500)
        await page.add_script_tag(path='tools/autoplay.js')
        for i in range(5):
            await page.evaluate('__next(%s)' % ('true' if i == 2 else 'false'))
        st = await page.evaluate("""() => {
          const f = __frames, g = f.slice(1).map((t, i) => t - f[i]).filter(x => x < 1000);
          const s = g.slice().sort((a, b) => a - b), p = q => s[Math.floor(s.length * q)];
          return { frames: g.length, avg: +(g.reduce((a, b) => a + b, 0) / g.length).toFixed(1), p95: +p(.95).toFixed(1), p99: +p(.99).toFixed(1),
            over33: g.filter(x => x > 33.4).length, cls: +__cls.toFixed(4), longTasks: __long.length, longMax: __long, shifts: __shifts.slice(0, 12) };
        }""")
        print(json.dumps(st), 'errors', errs[:5])
        await b.close()
asyncio.run(main())
