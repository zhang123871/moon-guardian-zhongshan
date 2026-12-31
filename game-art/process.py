# -*- coding: utf-8 -*-
"""游戏美术处理：白底洪泛抠图 → 列投影分割 → 裁切缩放 → WebP → base64"""
import os, base64, json, sys
from PIL import Image
import numpy as np

SRC = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(SRC, 'out')
os.makedirs(OUT, exist_ok=True)

def white_to_alpha(im, tol=30):
    """从边界洪泛清除近白像素（保护内部白色区域）"""
    im = im.convert('RGBA')
    a = np.array(im)
    h, w = a.shape[:2]
    rgb = a[:, :, :3].astype(np.int16)
    near_white = (255 - rgb).max(axis=2) <= tol  # 距白 <= tol
    mask = np.zeros((h, w), dtype=bool)
    from collections import deque
    dq = deque()
    for x in range(w):
        for y in (0, h - 1):
            if near_white[y, x] and not mask[y, x]: mask[y, x] = True; dq.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if near_white[y, x] and not mask[y, x]: mask[y, x] = True; dq.append((y, x))
    while dq:
        y, x = dq.popleft()
        for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and near_white[ny, nx] and not mask[ny, nx]:
                mask[ny, nx] = True; dq.append((ny, nx))
    a[:, :, 3] = np.where(mask, 0, a[:, :, 3])
    # 仅对紧邻透明区的近白像素羽化（防白边），不影响内部白色
    trans = a[:, :, 3] == 0
    nb = np.zeros_like(trans)
    for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
        nb |= np.roll(np.roll(trans, dy, 0), dx, 1)
    fringe = nb & (a[:, :, 3] > 0) & (rgb.min(axis=2) > 205)
    a[:, :, 3] = np.where(fringe, 120, a[:, :, 3])
    return Image.fromarray(a)

def segment(im, expect, min_gap=8, min_col_run=3):
    """按列透明投影聚类成 expect 个角色"""
    a = np.array(im)
    occ = (a[:, :, 3] > 12).sum(axis=0) >= min_col_run  # 每列有效像素数
    blobs, s = [], None
    for x in range(len(occ)):
        if occ[x] and s is None: s = x
        elif not occ[x] and s is not None:
            if x - s >= 6: blobs.append([s, x])
            s = None
    if s is not None: blobs.append([s, len(occ)])
    # 合并间距太小的 blob
    merged = []
    for b in blobs:
        if merged and b[0] - merged[-1][1] < min_gap: merged[-1][1] = b[1]
        else: merged.append(list(b))
    if len(merged) == expect: return merged
    # 不匹配：按 blob 宽度排序切最大的，或按质心 k 等分兜底
    if len(merged) > expect:
        while len(merged) > expect:
            widths = [b[1] - b[0] for b in merged]
            i = int(np.argmax(widths)); b = merged.pop(i)
            mid = (b[0] + b[1]) // 2
            merged.extend([[b[0], mid], [mid, b[1]]])
        return sorted(merged)
    # 少于期望：整幅按等宽 k 段 + 每段内取非透明 bbox
    w = im.width; seg = []
    for k in range(expect):
        x0, x1 = int(k * w / expect), int((k + 1) * w / expect)
        sub = a[:, x0:x1, 3] > 12
        cols = np.where(sub.any(axis=0))[0]
        if len(cols): seg.append([x0 + int(cols[0]), x0 + int(cols[-1]) + 1])
        else: seg.append([x0, x1])
    return seg

def crop_alpha(im, pad=4):
    a = np.array(im)[:, :, 3]
    ys, xs = np.where(a > 8)
    if not len(xs): return im
    x0, x1, y0, y1 = max(xs.min()-pad,0), min(xs.max()+pad, im.width), max(ys.min()-pad,0), min(ys.max()+pad, im.height)
    return im.crop((x0, y0, x1, y1))

def fit_h(im, h):
    w = max(1, round(im.width * h / im.height))
    return im.resize((w, h), Image.LANCZOS)

results, meta = {}, {}

def sheet(src, expect, hs, names, tol=30):
    im = white_to_alpha(Image.open(os.path.join(SRC, src)), tol)
    segs = segment(im, expect)
    assert len(segs) == expect, f'{src}: 分割得 {len(segs)} 段，期望 {expect}'
    imgs = []
    for i, (x0, x1) in enumerate(segs):
        sub = crop_alpha(im.crop((x0, 0, x1, im.height)))
        sub = fit_h(sub, hs[i] if isinstance(hs, list) else hs)
        imgs.append(sub)
    return imgs

def single(src, h, tol=30):
    im = white_to_alpha(Image.open(os.path.join(SRC, src)), tol)
    return fit_h(crop_alpha(im), h)

def save_webp(im, name, q=90):
    p = os.path.join(OUT, name + '.webp')
    im.save(p, 'WEBP', quality=q, method=6)
    b64 = base64.b64encode(open(p, 'rb').read()).decode()
    results[name] = 'data:image/webp;base64,' + b64
    meta[name] = (im.size, len(b64))
    return im

# —— PvZ：背景 + 6 植物 + 4 僵尸 ——
bg = Image.open(os.path.join(SRC, 'pvz背景.png')).convert('RGB').resize((1280, 732), Image.LANCZOS)
save_webp(bg, 'pvzBg', q=78)

plants = sheet('植物表.png', 6, [150, 150, 150, 150, 150, 150], ['sun', 'pea', 'nut', 'ice', 'twin', 'cherry'])
for n, im in zip(['sun', 'pea', 'nut', 'ice', 'twin', 'cherry'], plants): save_webp(im, 'p_' + n)

zoms = sheet('僵尸表.png', 4, [140, 140, 140, 200], ['normal', 'cone', 'runner', 'boss'])
for n, im in zip(['normal', 'cone', 'runner', 'boss'], zoms): save_webp(im, 'z_' + n)

# —— 飞机大战：战机 + 3 敌机 + Boss ——
save_webp(single('主角战机2.png', 150), 'jet')
foes = sheet('敌机表2.png', 3, [100, 110, 105], ['ufo', 'jelly', 'bat'])
for n, im in zip(['ufo', 'jelly', 'bat'], foes): save_webp(im, 'e_' + n)
save_webp(single('太空Boss2.png', 230), 'bossJet')

total = sum(v for _, v in meta.values())
for k, (sz, l) in meta.items(): print(f'{k:10s} {sz} {l//1024}KB')
print(f'总计 base64: {total//1024}KB')

js = 'var GAME_ART={' + ','.join(f'{k}:"{v}"' for k, v in results.items()) + '};'
open(os.path.join(OUT, 'game_art.js'), 'w', encoding='utf-8').write(js)
print('写出 game_art.js, 大小', os.path.getsize(os.path.join(OUT, 'game_art.js')) // 1024, 'KB')
