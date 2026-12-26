#!/usr/bin/env python3
"""產生卡片用的和紙紋 img/washi-light.webp、img/washi-dark.webp（要改紙紋濃淡時才需要跑）。

透明底、上下左右接得起來的方塊：楮皮長纖維＋很淡的厚薄不均。
畫面上以 240px 平鋪（css/washi.css 的 --washi-size），圖是兩倍大。
需要 pillow、numpy：python tools/make_washi.py
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIZE = 480
SS = 2   # 先畫大再縮小，線才會細而平滑


def fibers(rng, count, length, width, alpha):
    """一層纖維的不透明度（0–255）；超出邊界的部分從對邊接回來。"""
    n = SIZE * SS
    layer = Image.new('L', (n, n), 0)
    draw = ImageDraw.Draw(layer)
    for _ in range(count):
        x, y = rng.uniform(0, n, 2)
        angle = rng.uniform(0, 2 * np.pi)
        bend = rng.uniform(-.016, .016)
        points = [(x, y)]
        for _ in range(int(rng.uniform(*length) * SS / 8)):
            angle += bend + rng.normal(0, .035)
            x += np.cos(angle) * 8
            y += np.sin(angle) * 8
            points.append((x, y))
        tone = int(rng.uniform(*alpha))
        for dx in (-n, 0, n):
            for dy in (-n, 0, n):
                draw.line([(px + dx, py + dy) for px, py in points], fill=tone, width=width)
    return np.asarray(layer.resize((SIZE, SIZE), Image.LANCZOS), dtype=np.float32)


def clouds(rng, radius):
    """紙的厚薄不均：0–1，四邊接得起來。"""
    noise = Image.fromarray(rng.integers(0, 256, (SIZE, SIZE), dtype=np.uint8))
    tiled = Image.new('L', (SIZE * 3, SIZE * 3))
    for i in range(3):
        for j in range(3):
            tiled.paste(noise, (i * SIZE, j * SIZE))
    soft = np.asarray(tiled.filter(ImageFilter.GaussianBlur(radius)), dtype=np.float32)[SIZE:2 * SIZE, SIZE:2 * SIZE]
    return (soft - soft.min()) / (soft.max() - soft.min())


def compose(layers):
    """由下往上疊 (顏色, 不透明度 0–255)，回傳 RGBA。"""
    rgb = np.zeros((SIZE, SIZE, 3), np.float32)
    a = np.zeros((SIZE, SIZE), np.float32)
    for color, alpha in layers:
        la = np.clip(alpha, 0, 255) / 255
        out = la + a * (1 - la)
        weight = np.where(out > 0, la / np.maximum(out, 1e-6), 0)[..., None]
        rgb = np.array(color, np.float32) * weight + rgb * (1 - weight)
        a = out
    return Image.fromarray(np.dstack([rgb, a * 255]).round().astype(np.uint8), 'RGBA')


def save(name, image):
    path = os.path.join(ROOT, 'img', name)
    image.save(path, 'WEBP', quality=70, alpha_quality=80, method=6)
    print(name, os.path.getsize(path), 'bytes')


def main():
    os.makedirs(os.path.join(ROOT, 'img'), exist_ok=True)
    rng = np.random.default_rng(301)
    cloud = clouds(rng, 9)
    long_ = fibers(rng, 16, (60, 150), 2, (110, 255))
    fine = fibers(rng, 120, (10, 42), 2, (60, 220))
    pale = fibers(rng, 34, (50, 140), 3, (110, 230))
    save('washi-light.webp', compose([
        ((176, 120, 84), cloud * 11),
        ((255, 255, 255), pale * .6),
        ((160, 100, 70), fine * .15),
        ((150, 94, 66), long_ * .16),
    ]))
    save('washi-dark.webp', compose([
        ((255, 232, 220), cloud * 9),
        ((20, 14, 14), pale * .12),
        ((255, 232, 220), fine * .08),
        ((255, 232, 220), long_ * .08),
    ]))


if __name__ == '__main__':
    main()
