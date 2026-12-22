"""Generate the site's editorial cover art, gallery concept visuals and social card.

Everything is drawn procedurally with Pillow + NumPy. Run:
    python scripts/generate-art.py
The gallery images are concept visuals, not photographs.
"""

from __future__ import annotations

import math
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
COVERS = ROOT / "public" / "covers"
GALLERY = ROOT / "public" / "gallery"
MEDIA = ROOT / "public" / "media"
PUBLIC = ROOT / "public"
for folder in (COVERS, GALLERY, MEDIA, PUBLIC):
    folder.mkdir(parents=True, exist_ok=True)

S = 2  # supersampling

INK = "#111510"
INK_2 = "#1b211a"
PAPER = "#f3efe3"
PAPER_2 = "#e7e0cf"
LIME = "#d6ff63"
CORAL = "#ff6b4a"
COBALT = "#2c4bff"
SKY = "#9bdcff"
MINT = "#83e7c3"

FONTS = {
    "display": r"C:\Windows\Fonts\bahnschrift.ttf",
    "display_bold": r"C:\Windows\Fonts\bahnschrift.ttf",
    # SimSun provides a proper Chinese Song-style serif for mixed CJK display type.
    "serif": r"C:\Windows\Fonts\simsun.ttc",
    "serif_it": r"C:\Windows\Fonts\simsun.ttc",
    "mono": r"C:\Windows\Fonts\consola.ttf",
    "mono_bold": r"C:\Windows\Fonts\consolab.ttf",
    "sans": r"C:\Windows\Fonts\msyh.ttc",
    "sans_bold": r"C:\Windows\Fonts\msyhbd.ttc",
}
_font_cache: dict[tuple[str, int], ImageFont.FreeTypeFont] = {}


def font(kind: str, size: int) -> ImageFont.FreeTypeFont:
    key = (kind, size)
    if key not in _font_cache:
        _font_cache[key] = ImageFont.truetype(FONTS[kind], size * S)
    return _font_cache[key]


def rgb(hex_color: str) -> tuple[int, int, int]:
    h = hex_color.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


def rgba(hex_color: str, alpha: int = 255) -> tuple[int, int, int, int]:
    return (*rgb(hex_color), alpha)


class Art:
    def __init__(self, w: int, h: int, bg: str = INK):
        self.w, self.h = w, h
        self.W, self.H = w * S, h * S
        self.img = Image.new("RGBA", (self.W, self.H), rgba(bg))

    def gradient(self, stops: list[tuple[float, str]], angle: str = "vertical"):
        cols = np.zeros((self.H, self.W, 3), dtype=np.float32)
        if angle == "vertical":
            t = np.linspace(0, 1, self.H)[:, None]
            t = np.repeat(t, self.W, axis=1)
        elif angle == "horizontal":
            t = np.linspace(0, 1, self.W)[None, :]
            t = np.repeat(t, self.H, axis=0)
        else:  # diagonal
            yy = np.linspace(0, 1, self.H)[:, None]
            xx = np.linspace(0, 1, self.W)[None, :]
            t = (yy + xx) / 2
        pos = np.array([s[0] for s in stops], dtype=np.float32)
        colors = np.array([rgb(s[1]) for s in stops], dtype=np.float32)
        for c in range(3):
            cols[:, :, c] = np.interp(t, pos, colors[:, c])
        arr = np.dstack([cols, np.full((self.H, self.W, 1), 255, dtype=np.float32)])
        self.img = Image.fromarray(arr.astype(np.uint8), "RGBA")
        return self

    def overlay(self, blur: float = 0):
        layer = Image.new("RGBA", (self.W, self.H), (0, 0, 0, 0))
        if blur:
            layer = layer.filter(ImageFilter.GaussianBlur(blur * S))
        return layer, ImageDraw.Draw(layer)

    def merge(self, layer: Image.Image, blur: float = 0):
        if blur:
            layer = layer.filter(ImageFilter.GaussianBlur(blur * S))
        self.img = Image.alpha_composite(self.img, layer)
        return self

    def grain(self, strength: float = 0.055, seed: int = 1):
        rng = np.random.default_rng(seed)
        noise = rng.normal(0, 1, (self.H, self.W, 1)).astype(np.float32)
        arr = np.asarray(self.img).astype(np.float32)
        rgb_arr = arr[:, :, :3] + noise * 255 * strength
        arr[:, :, :3] = np.clip(rgb_arr, 0, 255)
        self.img = Image.fromarray(arr.astype(np.uint8), "RGBA")
        return self

    def save(self, path: Path, quality: int | None = None):
        out = self.img.resize((self.w, self.h), Image.LANCZOS).convert("RGB")
        if path.suffix.lower() == ".png":
            out.save(path, optimize=True)
        else:
            out.save(path, "JPEG", quality=quality or 90, optimize=True, progressive=True)
        print("wrote", path.relative_to(ROOT), f"{path.stat().st_size / 1024:.0f} KB")


def rrect(d, box, radius, fill=None, outline=None, width=1):
    x0, y0, x1, y1 = [v * S for v in box]
    d.rounded_rectangle((x0, y0, x1, y1), radius=radius * S, fill=fill, outline=outline, width=width * S)


def circle(d, cx, cy, r, fill=None, outline=None, width=1):
    d.ellipse(((cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S), fill=fill, outline=outline, width=width * S)


def line(d, pts, fill, width=1):
    d.line([(x * S, y * S) for x, y in pts], fill=fill, width=width * S, joint="curve")


def poly(d, pts, fill=None, outline=None, width=1):
    d.polygon([(x * S, y * S) for x, y in pts], fill=fill, outline=outline, width=width * S)


def text(d, xy, value, kind, size, fill, anchor="la", spacing=0):
    if spacing:
        x, y = xy
        for ch in value:
            d.text((x * S, y * S), ch, font=font(kind, size), fill=fill, anchor=anchor)
            x += d.textlength(ch, font=font(kind, size)) / S + spacing
        return
    d.text((xy[0] * S, xy[1] * S), value, font=font(kind, size), fill=fill, anchor=anchor)


def grid(d, w, h, step, color, offset=0):
    for x in range(offset, w + step, step):
        line(d, [(x, 0), (x, h)], color, 1)
    for y in range(offset, h + step, step):
        line(d, [(0, y), (w, y)], color, 1)


def grain_lines(d, x, y, w, count, color, gap=18, seed=1):
    rng = random.Random(seed)
    for i in range(count):
        length = w * rng.uniform(0.55, 1.0)
        line(d, [(x, y + i * gap), (x + length, y + i * gap)], color, 3)


# ---------------------------------------------------------------------------
# Project covers (1200 x 800)
# ---------------------------------------------------------------------------

def cover_rag():
    a = Art(1200, 800, INK).gradient([(0, "#0d110d"), (0.6, "#151c14"), (1, "#1b2418")], "diagonal")
    layer, d = a.overlay()
    grid(d, 1200, 800, 80, rgba("#ffffff", 14), 20)
    # ambient blobs
    circle(d, 1040, 120, 320, rgba(LIME, 26))
    circle(d, 140, 760, 280, rgba(CORAL, 26))
    a.merge(layer.filter(ImageFilter.GaussianBlur(60 * S)))

    layer, d = a.overlay()
    text(d, (72, 58), "01 / RAG RESUME", "mono_bold", 18, LIME, spacing=2)
    text(d, (72, 108), "ASK", "display_bold", 150, PAPER)
    text(d, (72, 246), "WEN.", "display_bold", 150, LIME)
    text(d, (76, 430), "把简历变成", "sans_bold", 34, PAPER)
    text(d, (76, 480), "会回答、会引用的知识库", "sans_bold", 34, PAPER)
    text(d, (76, 548), "BM25 × 向量 × 证据溯源", "sans", 22, rgba(PAPER, 180))
    # small underline
    line(d, [(76, 596), (360, 596)], CORAL, 5)

    # chat bubbles
    rrect(d, (690, 70, 1136, 164), 26, rgba(PAPER, 245))
    text(d, (718, 98), "谁做过 RAG 项目？", "sans_bold", 24, INK)
    text(d, (718, 134), "用户提问  ·  query", "mono", 14, rgba(INK, 130))
    circle(d, 1104, 117, 16, CORAL)
    line(d, [(1097, 117), (1111, 117)], PAPER, 3)
    line(d, [(1104, 110), (1104, 124)], PAPER, 3)

    # answer card
    rrect(d, (640, 196, 1136, 520), 28, rgba("#f3efe3", 252))
    text(d, (668, 220), "ASK WEN", "mono_bold", 15, COBALT, spacing=2)
    text(d, (668, 252), "找到 3 段相关证据", "sans_bold", 26, INK)
    for i, (label, width, score) in enumerate([
        ("rag-resume.md  ·  混合检索与引用", 400, "0.91"),
        ("agentic-rag.md  ·  检索 → 评估 → 重试", 370, "0.84"),
        ("skills.md  ·  TypeScript / Python", 330, "0.72"),
    ]):
        y = 306 + i * 62
        rrect(d, (668, y, 1110, y + 48), 14, rgba("#111510", 14 if i else 20))
        circle(d, 690, y + 24, 5, [LIME, COBALT, CORAL][i] if i else LIME)
        text(d, (706, y + 13), label, "sans", 17, INK)
        rrect(d, (1052, y + 12, 1098, y + 36), 10, rgba(INK, 235))
        text(d, (1075, y + 24), score, "mono_bold", 12, LIME, anchor="mm")

    # document stack bottom right
    rrect(d, (690, 556, 1128, 738), 22, rgba(LIME, 245))
    text(d, (716, 574), "EVIDENCE / 可替换知识库", "sans_bold", 16, INK)
    grain_lines(d, 716, 610, 370, 4, rgba(INK, 70), 23, 4)
    rrect(d, (1046, 580, 1104, 604), 12, INK)
    text(d, (1075, 592), "JSON", "mono_bold", 12, LIME, anchor="mm")
    # node constellation bottom left
    for (x, y, r) in [(110, 690, 6), (190, 650, 4), (260, 710, 5), (330, 668, 3), (410, 720, 5), (480, 690, 3)]:
        circle(d, x, y, r, LIME)
    for p1, p2 in [((110, 690), (190, 650)), ((190, 650), (260, 710)), ((260, 710), (330, 668)), ((330, 668), (410, 720)), ((410, 720), (480, 690))]:
        line(d, [p1, p2], rgba(LIME, 90), 2)
    a.merge(layer)
    a.grain(0.045, 2).save(COVERS / "rag-resume.jpg")


def cover_agentic():
    a = Art(1200, 800, COBALT).gradient([(0, "#1d36ea"), (0.55, "#2c4bff"), (1, "#3d5aff")], "diagonal")
    layer, d = a.overlay()
    grid(d, 1200, 800, 64, rgba("#ffffff", 22), 16)
    circle(d, 940, 420, 300, rgba("#ffffff", 16))
    circle(d, 940, 420, 228, rgba("#ffffff", 16))
    a.merge(layer)

    layer, d = a.overlay()
    text(d, (72, 58), "02 / AGENTIC RAG", "mono_bold", 18, PAPER, spacing=2)
    text(d, (66, 116), "Agentic", "serif_it", 138, PAPER)
    text(d, (72, 272), "RAG", "display_bold", 170, LIME)
    text(d, (78, 470), "检索不是一条直线，", "sans_bold", 32, PAPER)
    text(d, (78, 518), "而是一个会评估、会重试的循环。", "sans_bold", 32, PAPER)

    # orbit loop
    cx, cy, r = 910, 440, 210
    circle(d, cx, cy, r, outline=rgba(PAPER, 70), width=3)
    circle(d, cx, cy, r - 34, outline=rgba(PAPER, 28), width=1)
    nodes = [
        ("PLAN", 0, LIME, INK),
        ("RETRIEVE", 72, PAPER, INK),
        ("JUDGE", 144, CORAL, INK),
        ("ANSWER", 216, INK, LIME),
        ("REWRITE", 288, PAPER, INK),
    ]
    for i, (label, deg, fill, fg) in enumerate(nodes):
        ang = math.radians(deg - 90)
        x, y = cx + math.cos(ang) * r, cy + math.sin(ang) * r
        w = 150 if label != "ANSWER" else 160
        rrect(d, (x - w / 2, y - 24, x + w / 2, y + 24), 24, fill)
        text(d, (x, y), label, "mono_bold", 17, fg, anchor="mm", spacing=1)
        # arrows between nodes along arc
        ang2 = math.radians(deg - 90 + 22)
        x2, y2 = cx + math.cos(ang2) * r, cy + math.sin(ang2) * r
        circle(d, x2, y2, 5, PAPER)

    circle(d, cx, cy, 104, rgba(INK, 235))
    circle(d, cx, cy, 104, outline=rgba(LIME, 180), width=2)
    text(d, (cx, cy - 14), "THINK", "display_bold", 32, PAPER, anchor="mm")
    text(d, (cx, cy + 24), "ACT · CHECK", "mono", 14, LIME, anchor="mm", spacing=1)
    text(d, (78, 682), "QUERY → RETRIEVE → VERIFY → SYNTHESIZE → CITE", "mono", 18, rgba(PAPER, 190), spacing=1)
    text(d, (78, 730), "research note · interactive diagrams", "mono", 15, rgba(PAPER, 140), spacing=1)
    a.merge(layer)
    a.grain(0.04, 3).save(COVERS / "agentic-rag.jpg")


def cover_comfy():
    a = Art(1200, 800, INK).gradient([(0, "#0b0d0c"), (0.5, "#131715"), (1, "#1c1b16")], "diagonal")
    layer, d = a.overlay()
    grid(d, 1200, 800, 40, rgba("#ffffff", 14), 0)
    # soft color glows
    circle(d, 880, 380, 250, rgba(CORAL, 70))
    circle(d, 760, 470, 190, rgba(SKY, 55))
    circle(d, 1020, 260, 170, rgba(LIME, 60))
    a.merge(layer, blur=70)

    layer, d = a.overlay()
    text(d, (66, 52), "03 / COMFYUI LAB", "mono_bold", 18, LIME, spacing=2)
    text(d, (62, 92), "LATENT", "display_bold", 120, PAPER)
    text(d, (62, 206), "PLAYGROUND", "display_bold", 120, PAPER)
    text(d, (66, 340), "把提示词、采样器与节点图，摆上同一张工作台。", "sans_bold", 24, rgba(PAPER, 210))

    # node cards
    def node(x, y, w, h, title, sub, color):
        rrect(d, (x, y, x + w, y + h), 16, rgba("#161b18", 242), outline=rgba(color, 200), width=2)
        rrect(d, (x, y, x + w, y + 32), 16, rgba(color, 235))
        d.rectangle(((x) * S, (y + 20) * S, (x + w) * S, (y + 32) * S), fill=rgba(color, 235))
        text(d, (x + 14, y + 7), title, "mono_bold", 14, INK)
        text(d, (x + 14, y + 46), sub, "mono", 13, rgba(PAPER, 180))
        for i in range(2):
            circle(d, x + 10, y + 58 + i * 22, 5, PAPER)
            circle(d, x + w - 10, y + 58 + i * 22, 5, color)

    node(70, 420, 190, 104, "CHECKPOINT", "model.safetensors", SKY)
    node(310, 396, 190, 128, "CLIP ENCODE", "positive / negative", LIME)
    node(560, 446, 190, 116, "KSAMPLER", "steps · cfg · seed", CORAL)
    node(820, 420, 180, 110, "VAE DECODE", "latent → pixels", PAPER)
    node(1010, 610, 140, 88, "SAVE", "PNG / 1024²", LIME)
    for pts, c in [
        ([(260, 468), (310, 448)], SKY),
        ([(500, 440), (560, 480)], LIME),
        ([(500, 486), (560, 510)], LIME),
        ([(750, 492), (820, 470)], CORAL),
        ([(1000, 476), (1050, 610)], PAPER),
    ]:
        line(d, pts, rgba(c, 200), 3)
        ex, ey = pts[-1]
        circle(d, ex, ey, 5, c)

    # big procedural orb
    orb = Image.new("RGBA", (420 * S, 420 * S), (0, 0, 0, 0))
    od = ImageDraw.Draw(orb)
    for i in range(42):
        rr = (150 - i * 3.2) * S
        cx = 210 * S + math.sin(i * 0.42) * i * 1.6
        cy = 210 * S + math.cos(i * 0.37) * i * 1.2
        od.ellipse((cx - rr, cy - rr, cx + rr, cy + rr), fill=rgba([CORAL, "#ffb84a", LIME, SKY][i % 4], 28))
    orb = orb.filter(ImageFilter.GaussianBlur(9 * S))
    a.img.alpha_composite(orb, ((880 - 210) * S, (470 - 210) * S))

    rrect(d, (744, 620, 1006, 746), 18, rgba("#0e120f", 238), outline=rgba(LIME, 140), width=1)
    text(d, (764, 636), "seed 8842  ·  dpmpp_2m  ·  karras", "mono", 14, LIME)
    text(d, (764, 664), "steps 28  ·  cfg 6.5  ·  1024 × 1024", "mono", 14, rgba(PAPER, 190))
    text(d, (764, 704), "preview = procedural, not diffusion", "mono", 12, rgba(PAPER, 130))
    a.merge(layer)
    a.grain(0.05, 4).save(COVERS / "comfyui-lab.jpg")


def landscape_base(w, h, sky_stops, sun_pos, sun_color, seed=1):
    a = Art(w, h, INK).gradient(sky_stops, "vertical")
    layer, d = a.overlay()
    sx, sy = sun_pos
    circle(d, sx, sy, 330, rgba(sun_color, 34))
    circle(d, sx, sy, 230, rgba(sun_color, 54))
    circle(d, sx, sy, 140, rgba(sun_color, 230))
    a.merge(layer, blur=34)
    layer, d = a.overlay()
    circle(d, sx, sy, 108, rgba(sun_color, 255))
    a.merge(layer)
    return a


def hills(d, w, h, base_y, color, amp, freq, phase=0.0, alpha=255, seed=1):
    pts = [(0, h), (0, base_y)]
    for x in range(0, w + 8, 8):
        y = base_y - amp * (0.55 + 0.45 * math.sin(x * freq + phase)) - amp * 0.25 * math.sin(x * freq * 2.7 + seed)
        pts.append((x, y))
    pts += [(w, h)]
    poly(d, pts, rgba(color, alpha))


def cyclist(d, x, y, scale, color, direction=1):
    def p(dx, dy):
        return (x + dx * scale * direction, y + dy * scale)
    for cx, cy in [(-38, 0), (38, 0)]:
        px, py = p(cx, cy)
        circle(d, px, py, 20 * scale, outline=rgba(color, 255), width=max(2, int(3 * scale)))
        circle(d, px, py, 3 * scale, fill=rgba(color, 255))
    for pts in [
        [(-38, 0), (-10, -30), (20, -30), (38, 0)],
        [(-10, -30), (2, 0), (-38, 0)],
        [(2, 0), (20, -30)],
        [(-10, -30), (-8, -48), (18, -48)],
    ]:
        line(d, [p(*q) for q in pts], rgba(color, 255), max(2, int(3 * scale)))
    # rider
    hx, hy = p(-10, -72)
    circle(d, hx, hy, 9 * scale, fill=rgba(color, 255))
    line(d, [p(-6, -62), p(2, -48), p(20, -46)], rgba(color, 255), max(3, int(4 * scale)))
    line(d, [p(2, -48), p(12, -32), p(2, 0)], rgba(color, 255), max(3, int(4 * scale)))
    line(d, [p(-4, -60), p(-20, -42), p(-8, -30)], rgba(color, 255), max(3, int(4 * scale)))
    line(d, [p(-20, -42), p(18, -48)], rgba(color, 255), max(2, int(2.5 * scale)))


def cover_cycling():
    a = landscape_base(1200, 800, [(0, "#f9e7c8"), (0.42, "#ffb385"), (0.62, "#ff795d"), (1, "#1a6d77")], (860, 300), "#ffe6a4", 5)
    layer, d = a.overlay()
    # clouds
    for (x, y, w, h) in [(120, 180, 260, 16), (220, 210, 160, 10), (760, 140, 220, 12), (980, 190, 120, 8)]:
        rrect(d, (x, y, x + w, y + h), h // 2, rgba("#ffffff", 90))
    # mountains
    hills(d, 1200, 800, 480, "#cf5f5a", 130, 0.006, 1.1, 210, 2)
    hills(d, 1200, 800, 540, "#2f5e68", 110, 0.008, 2.3, 240, 3)
    # sea
    rrect(d, (0, 530, 1200, 800), 0, "#164e5d")
    for i in range(9):
        y = 552 + i * 22
        line(d, [(120 + (i % 3) * 80, y), (420 + (i % 4) * 110, y)], rgba("#ffd6a5", 100 - i * 7), 3)
        line(d, [(760 + (i % 2) * 40, y + 10), (1080 - (i % 3) * 60, y + 10)], rgba("#ffffff", 46), 2)
    # road curving
    poly(d, [(0, 800), (0, 670), (260, 620), (620, 590), (930, 606), (1200, 650), (1200, 800)], "#2b2a2a")
    line(d, [(0, 670), (260, 620), (620, 590), (930, 606), (1200, 650)], "#f6e2b6", 5)
    for i in range(10):
        x = 20 + i * 125
        line(d, [(x, 726 - i * 4), (x + 62, 722 - i * 3)], rgba("#ffd56a", 230), 4)
    # guard rail
    line(d, [(0, 654), (260, 604), (620, 574), (930, 590), (1200, 634)], rgba("#fff4de", 150), 3)
    # cyclist
    cyclist(d, 690, 606, 1.55, INK, 1)
    # big type
    text(d, (58, 42), "04 / SHENZHEN CYCLING ATLAS", "mono_bold", 18, INK, spacing=2)
    text(d, (54, 76), "RIDE", "display_bold", 132, INK)
    text(d, (54, 194), "THE EDGE", "display_bold", 132, INK)
    text(d, (60, 336), "把周末交给车轮，把海风写进记忆。", "sans_bold", 28, INK)
    rrect(d, (60, 384, 312, 428), 22, INK)
    text(d, (186, 406), "6 ROUTES · 1 CITY", "mono_bold", 15, LIME, anchor="mm", spacing=1)
    # birds
    for (x, y, s) in [(980, 240, 1), (1040, 208, 0.8), (900, 200, 0.7)]:
        line(d, [(x - 14 * s, y), (x, y - 7 * s), (x + 14 * s, y)], INK, 2)
    a.merge(layer)
    a.grain(0.055, 5).save(COVERS / "shenzhen-cycling.jpg")


# ---------------------------------------------------------------------------
# Article covers
# ---------------------------------------------------------------------------

def cover_jepa():
    a = Art(1200, 800, PAPER).gradient([(0, "#f4f0e4"), (0.55, "#ece5d3"), (1, "#e0d6bd")], "diagonal")
    layer, d = a.overlay()
    grid(d, 1200, 800, 50, rgba(INK, 18), 25)
    # big typography
    text(d, (66, 56), "FIELD NOTE 01 / WORLD MODELS", "mono_bold", 18, COBALT, spacing=2)
    text(d, (58, 116), "JEPA", "display_bold", 230, INK)
    text(d, (64, 360), "预测表征，", "serif", 62, INK)
    text(d, (64, 438), "而不是像素。", "serif", 62, CORAL)
    text(d, (68, 540), "从 I-JEPA 到 V-JEPA 2.1，一条通往世界模型的路。", "sans_bold", 24, rgba(INK, 200))
    line(d, [(68, 610), (510, 610)], INK, 3)
    text(d, (68, 632), "I-JEPA · V-JEPA · V-JEPA 2 · V-JEPA 2.1 · LeJEPA · LeWorldModel", "mono", 16, rgba(INK, 160))

    # latent space diagram right
    ox, oy = 840, 390
    circle(d, ox, oy, 232, rgba("#ffffff", 95), outline=rgba(INK, 60), width=2)
    circle(d, ox, oy, 160, outline=rgba(INK, 40), width=2)
    circle(d, ox, oy, 90, outline=rgba(INK, 32), width=2)
    # context cluster
    rng = random.Random(7)
    for i in range(24):
        ang = rng.uniform(0, math.tau)
        rr = rng.uniform(8, 78)
        x, y = ox - 110 + math.cos(ang) * rr, oy + 80 + math.sin(ang) * rr * 0.7
        circle(d, x, y, rng.uniform(3, 7), rgba(COBALT, 220))
    # target cluster
    for i in range(18):
        ang = rng.uniform(0, math.tau)
        rr = rng.uniform(8, 66)
        x, y = ox + 128 + math.cos(ang) * rr, oy - 86 + math.sin(ang) * rr * 0.7
        circle(d, x, y, rng.uniform(3, 7), rgba(CORAL, 225))
    # predicted marker
    circle(d, ox + 128, oy - 86, 18, outline=INK, width=3)
    circle(d, ox + 128, oy - 86, 6, INK)
    line(d, [(ox - 30, oy + 46), (ox + 100, oy - 58)], INK, 3)
    rrect(d, (ox - 80, oy - 14, ox + 30, oy + 20), 17, INK)
    text(d, (ox - 25, oy + 3), "PREDICT", "mono_bold", 14, LIME, anchor="mm", spacing=1)
    rrect(d, (ox - 142, oy + 152, ox - 30, oy + 186), 17, COBALT)
    text(d, (ox - 86, oy + 169), "CONTEXT", "mono_bold", 14, PAPER, anchor="mm", spacing=1)
    rrect(d, (ox + 78, oy - 160, ox + 192, oy - 126), 17, CORAL)
    text(d, (ox + 135, oy - 143), "TARGET", "mono_bold", 14, INK, anchor="mm", spacing=1)
    # tags
    rrect(d, (66, 704, 292, 746), 21, INK)
    text(d, (179, 725), "SELF-SUPERVISED", "mono_bold", 13, LIME, anchor="mm")
    rrect(d, (306, 704, 560, 746), 21, CORAL)
    text(d, (433, 725), "NO PIXEL DECODER", "mono_bold", 13, INK, anchor="mm")
    a.merge(layer)
    a.grain(0.04, 6).save(COVERS / "jepa.jpg")


def cover_cycling_article():
    a = landscape_base(1200, 800, [(0, "#f7ead2"), (0.38, "#ffd49a"), (0.6, "#ff9b6d"), (1, "#1d6b73")], (310, 250), "#fff0c4", 8)
    layer, d = a.overlay()
    hills(d, 1200, 800, 500, "#2e7d7a", 130, 0.005, 0.4, 220, 2)
    hills(d, 1200, 800, 570, "#1f5a64", 90, 0.007, 2.0, 245, 5)
    # lake
    rrect(d, (0, 600, 1200, 800), 0, "#123f4e")
    for i in range(8):
        line(d, [(500 + i * 12, 626 + i * 18), (760 - i * 18, 626 + i * 18)], rgba("#ffd6a5", 95 - i * 8), 3)
    # road
    poly(d, [(0, 800), (0, 708), (300, 650), (620, 610), (900, 600), (1200, 626), (1200, 800)], "#262626")
    line(d, [(0, 708), (300, 650), (620, 610), (900, 600), (1200, 626)], "#f6e2b6", 4)
    for i in range(11):
        line(d, [(30 + i * 112, 760 - i * 5), (90 + i * 112, 750 - i * 5)], "#ffd56a", 4)
    cyclist(d, 720, 620, 1.7, INK, 1)
    # big title
    text(d, (58, 44), "FIELD NOTE 02 / URBAN CYCLING", "mono_bold", 18, INK, spacing=2)
    text(d, (54, 86), "车轮上的", "serif", 92, INK)
    text(d, (54, 190), "深圳周末", "serif", 92, INK)
    rrect(d, (56, 322, 470, 374), 26, INK)
    text(d, (80, 348), "6 条路线 · 从湖光到海风", "sans_bold", 24, LIME, anchor="lm")
    # decorative stamp
    circle(d, 1060, 140, 78, outline=rgba(INK, 200), width=3)
    text(d, (1060, 126), "RIDE", "display_bold", 30, INK, anchor="mm")
    text(d, (1060, 160), "SHENZHEN", "mono_bold", 13, INK, anchor="mm", spacing=1)
    a.merge(layer)
    a.grain(0.05, 9).save(COVERS / "cycling-article.jpg")


def cover_astro():
    a = Art(1200, 800, INK).gradient([(0, "#101510"), (0.55, "#162019"), (1, "#1c2a1f")], "diagonal")
    layer, d = a.overlay()
    grid(d, 1200, 800, 64, rgba("#ffffff", 16), 32)
    circle(d, 960, 200, 290, rgba(COBALT, 100))
    circle(d, 220, 700, 300, rgba(LIME, 70))
    a.merge(layer, blur=70)
    layer, d = a.overlay()
    text(d, (66, 56), "BUILD LOG / 2026", "mono_bold", 18, LIME, spacing=2)
    text(d, (58, 108), "FROM BLOG", "display_bold", 150, PAPER)
    text(d, (58, 248), "TO LAB.", "display_bold", 150, LIME)
    text(d, (66, 442), "一次从 Hugo 到 Astro 的个人站重构", "sans_bold", 34, PAPER)
    # code-like window
    rrect(d, (700, 430, 1140, 716), 24, rgba("#0b0e0c", 242), outline=rgba(LIME, 130), width=2)
    for i, c in enumerate([CORAL, "#ffd56a", MINT]):
        circle(d, 730 + i * 24, 458, 6, c)
    code = [
        ("const site = {", PAPER),
        ("  engine: 'astro',", LIME),
        ("  islands: ['rag', 'lab'],", SKY),
        ("  vibes: 'field-notes',", CORAL),
        ("};", PAPER),
        ("// ship it. →", rgba(PAPER, 150)),
    ]
    for i, (ln, c) in enumerate(code):
        text(d, (730, 496 + i * 34), ln, "mono", 22, c)
    rrect(d, (66, 520, 340, 574), 27, LIME)
    text(d, (203, 547), "ASTRO 7 · ZERO RUNTIME UI", "mono_bold", 13, INK, anchor="mm", spacing=1)
    a.merge(layer)
    a.grain(0.04, 10).save(COVERS / "astro-rebuild.jpg")


def cover_hello():
    a = Art(1200, 800, PAPER).gradient([(0, "#f4f0e4"), (0.6, "#ece5d3"), (1, "#e5dbc2")], "vertical")
    layer, d = a.overlay()
    grid(d, 1200, 800, 60, rgba(INK, 16), 30)
    # flower
    for i in range(8):
        ang = i * math.tau / 8
        px, py = 920 + math.cos(ang) * 92, 300 + math.sin(ang) * 92
        circle(d, px, py, 56, rgba(LIME, 240), outline=rgba(INK, 220), width=3)
    circle(d, 920, 300, 62, CORAL, outline=INK, width=4)
    text(d, (66, 56), "HELLO, WORLD / 000", "mono_bold", 18, COBALT, spacing=2)
    text(d, (54, 132), "HELLO,", "display_bold", 190, INK)
    text(d, (54, 320), "WORLD.", "display_bold", 190, CORAL)
    text(d, (66, 566), "慢慢来，比较快。", "serif", 70, INK)
    text(d, (70, 676), "记录技术实践与学习笔记，也收藏认真生活的片段。", "sans", 26, rgba(INK, 180))
    a.merge(layer)
    a.grain(0.045, 11).save(COVERS / "hello-world.jpg")


# ---------------------------------------------------------------------------
# Gallery concept visuals (1200 x 900)
# ---------------------------------------------------------------------------

def gallery_xili():
    a = landscape_base(1200, 900, [(0, "#e8efe2"), (0.36, "#b9d8c8"), (0.58, "#f3c89f"), (1, "#1f646a")], (840, 250), "#ffe8b0", 21)
    layer, d = a.overlay()
    hills(d, 1200, 900, 480, "#5b9a8b", 150, 0.005, 1.0, 200, 2)
    hills(d, 1200, 900, 540, "#2f7a77", 110, 0.007, 2.2, 240, 4)
    # lake
    rrect(d, (0, 560, 1200, 900), 0, "#1f6b78")
    for i in range(10):
        y = 588 + i * 24
        line(d, [(260 + (i % 3) * 90, y), (660 + (i % 4) * 100, y)], rgba("#ffe4b3", 105 - i * 8), 3)
        line(d, [(70 + (i % 2) * 30, y + 8), (190, y + 8)], rgba("#bfe9e1", 50), 2)
    # curved boardwalk
    poly(d, [(0, 900), (0, 760), (280, 690), (560, 650), (830, 640), (1200, 700), (1200, 900)], "#2a2925")
    line(d, [(0, 760), (280, 690), (560, 650), (830, 640), (1200, 700)], "#f4deb8", 5)
    for i in range(12):
        x = 30 + i * 105
        line(d, [(x, 790 - i * 4), (x + 60, 780 - i * 4)], "#ffd66f", 4)
    cyclist(d, 610, 668, 1.6, INK, 1)
    # reeds / trees
    for (x, base, h) in [(110, 720, 150), (160, 700, 190), (1050, 700, 210), (1110, 730, 170)]:
        line(d, [(x, base), (x, base - h)], "#163f3d", 5)
        circle(d, x, base - h - 10, 50, rgba("#2d6e5d", 230))
        circle(d, x - 26, base - h + 8, 40, rgba("#3e8970", 225))
    text(d, (60, 54), "XILI LAKE / 06:40", "mono_bold", 18, INK, spacing=2)
    text(d, (56, 92), "湖光开场", "serif", 72, INK)
    a.merge(layer)
    a.grain(0.055, 21).save(GALLERY / "xili-lake.jpg")


def gallery_bay():
    a = landscape_base(1200, 900, [(0, "#f7d9bd"), (0.3, "#ffaf80"), (0.55, "#f76d55"), (0.72, "#4a3e72"), (1, "#163f58")], (830, 370), "#ffe8aa", 22)
    layer, d = a.overlay()
    # skyline
    rng = random.Random(12)
    x = 0
    while x < 1200:
        bw = rng.randint(28, 70)
        bh = rng.randint(40, 190)
        if x < 430:
            bh = int(bh * 0.45)
        rrect(d, (x, 570 - bh, x + bw - 6, 620), 2, rgba("#222f3f", 235))
        x += bw
    # sea
    rrect(d, (0, 600, 1200, 900), 0, "#123e54")
    for i in range(14):
        y = 620 + i * 19
        line(d, [(430 - i * 14, y), (900 + i * 12, y)], rgba("#ffb07d", 90 - i * 5), 3)
    # birds
    for (x, y, s) in [(240, 260, 1.2), (320, 220, 0.9), (180, 300, 0.7), (980, 240, 0.9)]:
        line(d, [(x - 18 * s, y), (x, y - 10 * s), (x + 18 * s, y)], INK, 3)
    # promenade
    poly(d, [(0, 900), (0, 790), (300, 730), (650, 700), (960, 706), (1200, 750), (1200, 900)], "#262628")
    line(d, [(0, 790), (300, 730), (650, 700), (960, 706), (1200, 750)], "#f8e1b6", 5)
    for i in range(11):
        line(d, [(30 + i * 110, 826 - i * 6), (94 + i * 110, 818 - i * 6)], "#ffd56a", 4)
    cyclist(d, 700, 722, 1.75, INK, 1)
    # palm silhouettes
    for (tx, ty, s) in [(1120, 760, 1.0), (60, 800, 0.85)]:
        line(d, [(tx, ty), (tx - 16 * s, ty - 190 * s)], INK, 9)
        for ang in [-2.6, -2.1, -1.5, -0.9, -0.3]:
            ex, ey = tx - 16 * s + math.cos(ang) * 120 * s, ty - 190 * s + math.sin(ang) * 80 * s
            line(d, [(tx - 16 * s, ty - 190 * s), (ex, ey)], INK, 6)
    text(d, (60, 54), "SHENZHEN BAY / 17:50", "mono_bold", 18, INK, spacing=2)
    text(d, (56, 92), "追一场海上落日", "serif", 70, INK)
    a.merge(layer)
    a.grain(0.055, 22).save(GALLERY / "shenzhen-bay.jpg")


def gallery_guangming():
    a = landscape_base(1200, 900, [(0, "#e9f1dd"), (0.35, "#cde5c4"), (0.62, "#ffe0a3"), (1, "#e7a65f")], (920, 260), "#fff0b8", 23)
    layer, d = a.overlay()
    hills(d, 1200, 900, 560, "#a6c587", 70, 0.006, 0.5, 230, 3)
    # fields
    rrect(d, (0, 600, 1200, 900), 0, "#d7b15f")
    for i in range(14):
        y = 610 + i * 20
        line(d, [(0, y), (1200, y + 16)], rgba("#f8dd92", 110), 3)
        for x in range((i % 2) * 40, 1200, 90):
            line(d, [(x, y), (x + 8, y + 18)], rgba("#8d6b34", 80), 2)
    # red bridge arc
    pts = [(60 + t * 10, 620 - 230 * math.sin(t * math.pi / 100)) for t in range(0, 101)]
    line(d, pts, CORAL, 18)
    for t in range(0, 101, 12):
        x, y = pts[t]
        line(d, [(x, y), (x, 640)], rgba("#c34a36", 230), 5)
    # bridge deck
    line(d, [(60, 630), (1060, 630)], "#8a3329", 10)
    # science tower
    rrect(d, (960, 380, 1030, 640), 12, rgba("#f7f4ea", 240), outline=rgba(INK, 80), width=2)
    rrect(d, (986, 300, 1004, 380), 8, "#f7f4ea")
    for i in range(5):
        rrect(d, (974, 410 + i * 40, 1016, 426 + i * 40), 4, rgba(COBALT, 150))
    # cyclist
    poly(d, [(0, 900), (0, 760), (300, 706), (700, 680), (1000, 690), (1200, 720), (1200, 900)], "#34332e")
    line(d, [(0, 760), (300, 706), (700, 680), (1000, 690), (1200, 720)], "#f5e3bf", 4)
    for i in range(11):
        line(d, [(20 + i * 110, 804 - i * 5), (80 + i * 110, 796 - i * 5)], "#ffd66f", 4)
    cyclist(d, 520, 696, 1.65, INK, 1)
    text(d, (60, 54), "GUANGMING / 16:20", "mono_bold", 18, INK, spacing=2)
    text(d, (56, 92), "穿过田野与虹桥", "serif", 70, INK)
    a.merge(layer)
    a.grain(0.055, 23).save(GALLERY / "guangming.jpg")


def gallery_shiyan():
    a = landscape_base(1200, 900, [(0, "#e8eef0"), (0.35, "#c6dce2"), (0.6, "#ffd4be"), (1, "#7fae86")], (300, 250), "#fff1c8", 24)
    layer, d = a.overlay()
    hills(d, 1200, 900, 500, "#6f9e88", 120, 0.005, 1.0, 220, 2)
    hills(d, 1200, 900, 560, "#3e7d6b", 80, 0.007, 2.2, 240, 4)
    # lake
    rrect(d, (420, 560, 1200, 900), 0, "#2b7e8d")
    for i in range(9):
        line(d, [(520 + i * 10, 590 + i * 22), (980 - i * 12, 590 + i * 22)], rgba("#d6f0ee", 70), 3)
    # flower fields
    poly(d, [(0, 900), (0, 620), (380, 590), (620, 640), (520, 760), (600, 900)], "#c56b8e")
    for i in range(260):
        rng = random.Random(100 + i)
        x = rng.uniform(0, 560)
        y = rng.uniform(650, 900)
        if x > 500 and y < 800:
            continue
        circle(d, x, y, rng.uniform(2, 5), rgba("#ffd3e1", 200))
    # path
    poly(d, [(0, 900), (150, 790), (420, 720), (700, 690), (960, 700), (1200, 750), (1200, 900)], "#292826")
    line(d, [(0, 820), (180, 760), (450, 700), (700, 682), (960, 692), (1200, 740)], "#f5e2be", 5)
    for i in range(10):
        line(d, [(50 + i * 115, 848 - i * 6), (112 + i * 115, 838 - i * 6)], "#ffd56a", 4)
    cyclist(d, 690, 700, 1.65, INK, 1)
    text(d, (60, 54), "SHIYAN LAKE / 15:10", "mono_bold", 18, INK, spacing=2)
    text(d, (56, 92), "花海与环湖风", "serif", 70, INK)
    a.merge(layer)
    a.grain(0.055, 24).save(GALLERY / "shiyan-lake.jpg")


def gallery_qianhai():
    a = landscape_base(1200, 900, [(0, "#e9dfcc"), (0.35, "#ffbf8a"), (0.62, "#ff7e5c"), (1, "#1b5867")], (840, 350), "#ffe9ae", 25)
    layer, d = a.overlay()
    # sea + distant bridge
    rrect(d, (0, 590, 1200, 900), 0, "#134d60")
    line(d, [(560, 570), (1200, 545)], "#2d3d46", 8)
    for x in range(600, 1200, 90):
        line(d, [(x, 568), (x, 600)], "#2d3d46", 5)
    for i in range(10):
        line(d, [(520 + i * 20, 620 + i * 20), (1080 - i * 24, 620 + i * 20)], rgba("#ffc794", 90 - i * 6), 3)
    # bridge underside columns
    for x in [110, 420, 730]:
        rrect(d, (x, 160, x + 88, 900), 6, "#3c3a37")
        rrect(d, (x - 26, 140, x + 114, 220), 8, "#4c4842")
        for i in range(5):
            line(d, [(x + 20 + i * 12, 250 + i * 10), (x + 20 + i * 12, 900)], rgba("#1f1f1d", 70), 2)
    rrect(d, (0, 0, 1200, 150), 0, "#4c4842")
    line(d, [(0, 150), (1200, 150)], "#ffd6a0", 6)
    # path under bridge
    poly(d, [(0, 900), (0, 790), (280, 728), (620, 692), (930, 698), (1200, 742), (1200, 900)], "#242627")
    line(d, [(0, 790), (280, 728), (620, 692), (930, 698), (1200, 742)], "#f6e3bd", 5)
    for i in range(11):
        line(d, [(30 + i * 110, 832 - i * 6), (92 + i * 110, 824 - i * 6)], "#ffd56a", 4)
    cyclist(d, 650, 710, 1.7, INK, 1)
    # mangrove foreground
    for (x, y, r) in [(40, 800, 70), (130, 840, 80), (1110, 810, 80), (1010, 850, 65)]:
        circle(d, x, y, r, rgba("#1e4d3e", 240))
    text(d, (60, 54), "QIANHAI / 18:05", "mono_bold", 18, PAPER, spacing=2)
    text(d, (56, 92), "桥下的海风", "serif", 70, PAPER)
    a.merge(layer)
    a.grain(0.055, 25).save(GALLERY / "qianhai.jpg")


def gallery_yantian():
    a = landscape_base(1200, 900, [(0, "#f0eadb"), (0.32, "#bfdfe0"), (0.58, "#ffe1b5"), (1, "#3e8580")], (910, 240), "#fff0c8", 26)
    layer, d = a.overlay()
    hills(d, 1200, 900, 540, "#7eb1a1", 170, 0.004, 0.6, 230, 2)
    hills(d, 1200, 900, 620, "#3f8076", 140, 0.006, 2.0, 240, 4)
    hills(d, 1200, 900, 710, "#235b57", 100, 0.008, 4.0, 250, 6)
    # port cranes far right
    for (x, y) in [(1030, 560), (1090, 570), (1140, 580)]:
        line(d, [(x, y), (x, y - 110)], "#274447", 6)
        line(d, [(x - 26, y - 110), (x + 40, y - 130)], "#274447", 6)
        line(d, [(x + 40, y - 130), (x + 40, y - 90)], "#274447", 3)
    # winding mountain road
    pts = []
    for i in range(0, 121):
        t = i / 120
        x = 100 + t * 1000
        y = 790 - 150 * math.sin(t * math.pi * 1.15) + 70 * t
        pts.append((x, y))
    line(d, pts, "#2b2a28", 46)
    line(d, pts, "#f4e0b8", 4)
    for i in range(15):
        x, y = pts[8 + i * 7]
        line(d, [(x - 12, y), (x + 12, y)], "#ffd56a", 5)
    # cyclist on road (climbing right)
    cx, cy = pts[78]
    cyclist(d, cx, cy - 6, 1.55, INK, 1)
    # guard rails
    pts2 = [(x, y - 38) for x, y in pts]
    line(d, pts2, rgba("#fff4de", 180), 3)
    for i in range(6, 115, 9):
        x, y = pts[i]
        line(d, [(x, y - 38), (x, y - 14)], rgba("#fff4de", 180), 3)
    text(d, (60, 54), "YANTIAN HILLS / 09:15", "mono_bold", 18, INK, spacing=2)
    text(d, (56, 92), "爬到山海之间", "serif", 70, INK)
    a.merge(layer)
    a.grain(0.055, 26).save(GALLERY / "yantian-hills.jpg")


# ---------------------------------------------------------------------------
# OG card + WeChat placeholder
# ---------------------------------------------------------------------------

def og_card():
    a = Art(1200, 630, INK).gradient([(0, "#0d120e"), (0.55, "#162017"), (1, "#1d2c1f")], "diagonal")
    layer, d = a.overlay()
    grid(d, 1200, 630, 54, rgba("#ffffff", 16), 18)
    circle(d, 1080, 120, 250, rgba(LIME, 40))
    circle(d, 960, 560, 220, rgba(CORAL, 38))
    a.merge(layer, blur=70)
    layer, d = a.overlay()
    # logo mark
    rrect(d, (62, 56, 118, 112), 16, LIME)
    text(d, (90, 84), "W", "display_bold", 40, INK, anchor="mm")
    text(d, (136, 66), "WENWEN · FIELD NOTES & AI LAB", "mono_bold", 20, LIME, spacing=2)
    text(d, (64, 148), "把想法，做成", "serif", 82, PAPER)
    text(d, (64, 254), "会呼吸的界面。", "serif", 82, PAPER)
    text(d, (68, 390), "RAG 实验室 · JEPA 观察 · ComfyUI 工作台 · 深圳骑行地图", "sans", 25, rgba(PAPER, 190))
    line(d, [(68, 458), (1132, 458)], rgba(PAPER, 70), 2)
    text(d, (68, 490), "wenwenc9.github.io", "mono_bold", 28, LIME, spacing=1)
    text(d, (1132, 500), "BUILD · WRITE · RIDE", "mono", 18, rgba(PAPER, 150), anchor="ra")
    # orbit
    circle(d, 1010, 300, 140, outline=rgba(LIME, 120), width=2)
    circle(d, 1010, 300, 90, outline=rgba(PAPER, 50), width=2)
    circle(d, 1010, 300, 10, LIME)
    circle(d, 1010, 160, 12, CORAL)
    circle(d, 1146, 320, 8, PAPER)
    circle(d, 930, 390, 6, SKY)
    a.merge(layer)
    a.grain(0.04, 31).save(PUBLIC / "og-cover.jpg")


def wechat_placeholder():
    cells = 29
    cell = 10
    margin = 30
    size = cells * cell + margin * 2
    rng = random.Random(42)
    grid_cells = [[0] * cells for _ in range(cells)]

    def finder(r0, c0):
        for r in range(-1, 8):
            for c in range(-1, 8):
                rr, cc = r0 + r, c0 + c
                if 0 <= rr < cells and 0 <= cc < cells:
                    if r in (-1, 7) or c in (-1, 7):
                        grid_cells[rr][cc] = 0
                    elif r in (0, 6) or c in (0, 6) or (2 <= r <= 4 and 2 <= c <= 4):
                        grid_cells[rr][cc] = 1
                    else:
                        grid_cells[rr][cc] = 0

    finder(0, 0)
    finder(0, cells - 7)
    finder(cells - 7, 0)
    for r in range(cells):
        for c in range(cells):
            in_finder = (r < 8 and c < 8) or (r < 8 and c >= cells - 8) or (r >= cells - 8 and c < 8)
            in_center = 10 <= r <= 18 and 10 <= c <= 18
            if not in_finder and not in_center:
                grid_cells[r][c] = 1 if rng.random() < 0.46 else 0
    rects = []
    for r in range(cells):
        for c in range(cells):
            if grid_cells[r][c]:
                rects.append(f'<rect x="{margin + c * cell}" y="{margin + r * cell}" width="{cell}" height="{cell}" rx="1.5"/>')
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="400" height="460" viewBox="0 0 400 460" role="img" aria-label="微信二维码占位图">
  <rect width="400" height="460" rx="24" fill="#f3efe3"/>
  <rect x="14" y="14" width="372" height="432" rx="18" fill="none" stroke="#111510" stroke-width="2" stroke-dasharray="8 8"/>
  <g fill="#111510">{''.join(rects)}</g>
  <rect x="132" y="152" width="136" height="136" rx="16" fill="#d6ff63" stroke="#111510" stroke-width="3"/>
  <text x="200" y="204" text-anchor="middle" font-family="Arial, 'Microsoft YaHei', sans-serif" font-size="18" font-weight="700" fill="#111510">二维码占位</text>
  <text x="200" y="230" text-anchor="middle" font-family="Arial, 'Microsoft YaHei', sans-serif" font-size="13" fill="#111510">REPLACE ME</text>
  <text x="200" y="254" text-anchor="middle" font-family="Consolas, monospace" font-size="10" fill="#111510">public/media/wechat-qr.svg</text>
  <text x="200" y="416" text-anchor="middle" font-family="Arial, 'Microsoft YaHei', sans-serif" font-size="14" fill="#111510">当前为占位图，不可扫码</text>
  <text x="200" y="436" text-anchor="middle" font-family="Consolas, monospace" font-size="11" fill="#6a6a60">WECHAT QR · PLACEHOLDER</text>
</svg>'''
    (MEDIA / "wechat-qr.svg").write_text(svg, encoding="utf-8")
    print("wrote public/media/wechat-qr.svg")


def main():
    cover_rag()
    cover_agentic()
    cover_comfy()
    cover_cycling()
    cover_jepa()
    cover_cycling_article()
    cover_astro()
    cover_hello()
    gallery_xili()
    gallery_bay()
    gallery_guangming()
    gallery_shiyan()
    gallery_qianhai()
    gallery_yantian()
    og_card()
    wechat_placeholder()


if __name__ == "__main__":
    main()
