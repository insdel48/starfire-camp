# 把 raw/ 里 Codex 画的图处理成游戏素材：抠品红背景、切 3×3 物件表、对齐角色脚底、压成 webp。
# 用法：python3 tools/process.py [只处理名字里含这些词的, 逗号分隔]
import sys, os, json, glob
from collections import deque
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = f'{ROOT}/raw'; OUT = f'{ROOT}/assets/img'
only = sys.argv[1].split(',') if len(sys.argv) > 1 else None
want = lambda name: only is None or any(o in name for o in only)
SHEETS = {k: v.split() for k, v in json.load(open(f'{ROOT}/tools/sheets-keys.json')).items()}

def flood(cand):
    h, w = cand.shape; c = cand.tolist(); vis = [[False] * w for _ in range(h)]; q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if c[y][x] and not vis[y][x]: vis[y][x] = True; q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if c[y][x] and not vis[y][x]: vis[y][x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for yy, xx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= yy < h and 0 <= xx < w and not vis[yy][xx] and c[yy][xx]:
                vis[yy][xx] = True; q.append((yy, xx))
    return np.array(vis)

def mf(mask, f): return np.array(Image.fromarray((mask * 255).astype(np.uint8)).filter(f)) > 0

def key(a):
    """a: HxWx4 int 数组。返回抠掉背景后的 RGBA uint8。"""
    edge = np.concatenate([a[:4, :, :3].reshape(-1, 3), a[-4:, :, :3].reshape(-1, 3), a[:, :4, :3].reshape(-1, 3), a[:, -4:, :3].reshape(-1, 3)])
    ref = np.median(edge, axis=0)
    dist = np.sqrt(((a[..., :3] - ref) ** 2).sum(-1))
    bg = flood(dist < 70)
    bg = mf(bg, ImageFilter.MaxFilter(5)) & (dist < 170)
    fg = ~bg
    fg = fg & mf(mf(fg, ImageFilter.MinFilter(7)), ImageFilter.MaxFilter(11))
    # 去掉边缘残留的品红色：半混合像素往描边色压暗
    out = a.copy()
    edge = fg & mf(~fg, ImageFilter.MaxFilter(5))  # 只处理贴着背景的一圈，不碰身体里的紫色
    pink = (out[..., 0] > 150) & (out[..., 2] > 150) & (out[..., 1] < 90) & edge
    out[pink, 0] //= 3; out[pink, 1] //= 3; out[pink, 2] //= 3
    out[..., 3] = np.where(fg, 255, 0)
    return out.astype(np.uint8)

def bbox(rgba):
    ys, xs = np.nonzero(rgba[..., 3])
    return (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1) if len(xs) else None

def save(im, path, maxside):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    w, h = im.size; s = min(1, maxside / max(w, h))
    if s < 1: im = im.resize((round(w * s), round(h * s)), Image.LANCZOS)
    im.save(path, 'WEBP', quality=88, method=6)

def find(name):
    fs = glob.glob(f'{RAW}/*/{name}.png')
    return fs[0] if fs else None

# 1. 物件表
for sheet, names in SHEETS.items():
    if not want(sheet): continue
    f = find(sheet)
    if not f: print('缺', sheet); continue
    a = np.array(Image.open(f).convert('RGBA')).astype(int)
    H, W = a.shape[:2]
    for i, n in enumerate(names):
        r, c = divmod(i, 3)
        cell = a[r * H // 3:(r + 1) * H // 3, c * W // 3:(c + 1) * W // 3]
        k = key(cell); b = bbox(k)
        if not b: print('空格', sheet, n); continue
        x0, y0, x1, y1 = b; pad = 6
        im = Image.fromarray(k).crop((max(0, x0 - pad), max(0, y0 - pad), min(k.shape[1], x1 + pad), min(k.shape[0], y1 + pad)))
        save(im, f'{OUT}/obj/{n}.webp', 256)
    print('物件表', sheet)

# 2. 角色（同一角色的几个姿势用同一个裁剪框，脚底对齐）
groups = {}
for f in glob.glob(f'{RAW}/*/*.png'):
    n = os.path.basename(f)[:-4]
    if n.startswith(('hero_', 'mon_', 'boss_', 'slime_')) and want(n):
        base, pose = n.rsplit('_', 1)
        groups.setdefault(base, {})[pose] = f
if want('hero_knight'):
    for pose in ('idle', 'windup', 'attack'):
        groups.setdefault('hero_knight', {})[pose] = f'{ROOT}/../anim-test/hero_{pose}.png'
if want('slime'):
    for pose in ('idle', 'attack', 'hurt'):
        groups.setdefault('mon_slime', {})[pose] = f'{ROOT}/../anim-test/slime_{pose}.png'
groups.pop('slime', None)
for base, poses in groups.items():
    ks = {p: key(np.array(Image.open(f).convert('RGBA')).astype(int)) for p, f in poses.items()}
    bs = {p: bbox(k) for p, k in ks.items()}
    x0 = min(b[0] for b in bs.values()); x1 = max(b[2] for b in bs.values())
    # 以 idle 的水平中心为准，保证换姿势时身体不左右跳
    ib = bs.get('idle') or next(iter(bs.values()))
    cx = (ib[0] + ib[2]) / 2
    half = max(cx - x0, x1 - cx)
    hmax = max(b[3] - b[1] for b in bs.values())
    S = int(max(2 * half, hmax) + 24)
    for p, k in ks.items():
        b = bs[p]
        crop = Image.fromarray(k[b[1]:b[3], :])
        canvas = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        canvas.paste(crop, (int(S / 2 - cx), S - 8 - (b[3] - b[1])), crop)
        save(canvas, f'{OUT}/chr/{base.replace("mon_", "").replace("hero_", "")}_{p}.webp', 384)
    print('角色', base, list(ks))

# 3. 宠物
for f in glob.glob(f'{RAW}/pets/pet_*.png') + glob.glob(f'{RAW}/pets_adult/adult_*.png'):
    n = os.path.basename(f)[:-4]
    if not want(n): continue
    k = key(np.array(Image.open(f).convert('RGBA')).astype(int)); b = bbox(k)
    save(Image.fromarray(k).crop((b[0] - 6, b[1] - 6, b[2] + 6, b[3] + 6)), f'{OUT}/pet/{n[4:] if n.startswith("pet_") else n}.webp', 256)
    print('宠物', n)

# 4. 背景与场景
for f in glob.glob(f'{RAW}/backgrounds/bg_*.png') + glob.glob(f'{RAW}/scenes/*.png'):
    n = os.path.basename(f)[:-4]
    if n.startswith(('style', 'knight')) or not want(n): continue
    im = Image.open(f).convert('RGB')
    save(im, f'{OUT}/bg/{n}.webp', 1536 if n.startswith('bg_') else 768)
    print('背景', n)

# 5. 动画素材：大背景直接压缩；分层素材抠掉品红（前景树保持整张尺寸，龙和英雄合影裁到内容）
for f in glob.glob(f'{RAW}/cine_*/cine_*.png'):
    n = os.path.basename(f)[:-4]
    if not want(n): continue
    if n in ('cine_sky', 'cine_camp_gold', 'cine_worldmap'):
        save(Image.open(f).convert('RGB'), f'{OUT}/cine/{n}.webp', 1536)
    else:
        a = np.array(Image.open(f).convert('RGBA')).astype(int)
        if n == 'cine_forest_fg': # 品红在画面中间、不连边：按颜色整体抠
            dist = np.sqrt(((a[..., :3] - [252, 3, 251]) ** 2).sum(-1))
            a[..., 3] = np.where(dist < 120, 0, 255); k = a.astype(np.uint8)
        else: k = key(a)
        im = Image.fromarray(k)
        if n != 'cine_forest_fg':
            b = bbox(k); im = im.crop((max(0, b[0] - 8), max(0, b[1] - 8), b[2] + 8, b[3] + 8))
        save(im, f'{OUT}/cine/{n}.webp', 1536)
    print('动画', n)
