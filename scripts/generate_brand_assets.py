"""生成站点品牌图片：favicon、Apple Touch Icon 与社交分享封面。

依赖：Python 3.10+、Pillow 10+
用法：python scripts/generate_brand_assets.py
"""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
STATIC = ROOT / "static"

FONT_BOLD = r"C:\Windows\Fonts\msyhbd.ttc"
FONT_REGULAR = r"C:\Windows\Fonts\msyh.ttc"
FONT_LATIN_BOLD = r"C:\Windows\Fonts\segoeuib.ttf"
FONT_LATIN = r"C:\Windows\Fonts\segoeui.ttf"

TEAL_STOPS = [
    (0.0, (45, 212, 191)),   # #2dd4bf
    (0.55, (15, 118, 110)),  # #0f766e
    (1.0, (17, 94, 89)),     # #115e59
]


def mix(a: tuple[int, int, int], b: tuple[int, int, int], t: float) -> tuple[int, int, int]:
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))  # type: ignore[return-value]


def teal_at(t: float) -> tuple[int, int, int]:
    t = max(0.0, min(1.0, t))
    for (p0, c0), (p1, c1) in zip(TEAL_STOPS, TEAL_STOPS[1:]):
        if t <= p1:
            return mix(c0, c1, (t - p0) / (p1 - p0))
    return TEAL_STOPS[-1][1]


def render_logo(size: int, *, rounded: bool = True) -> Image.Image:
    """Render the squircle logo at `size` px (drawn at 4x and downsampled)."""
    work = size * 4
    unit = work / 64.0

    grad = Image.new("RGB", (work, work))
    px = grad.load()
    small = 256
    table = [teal_at((x + y) / (2 * (small - 1))) for y in range(small) for x in range(small)]
    for y in range(work):
        sy = min(small - 1, y * small // work)
        row = table[sy * small : (sy + 1) * small]
        for x in range(work):
            px[x, y] = row[min(small - 1, x * small // work)]

    img = grad.convert("RGBA")
    draw = ImageDraw.Draw(img)

    if rounded:
        mask = Image.new("L", (work, work), 0)
        ImageDraw.Draw(mask).rounded_rectangle(
            [0, 0, work - 1, work - 1], radius=round(work * 0.25), fill=255
        )
        img.putalpha(mask)
        draw = ImageDraw.Draw(img)
        draw.rounded_rectangle(
            [unit * 1.2, unit * 1.2, work - unit * 1.2, work - unit * 1.2],
            radius=round(unit * 14.5),
            outline=(255, 255, 255, 46),
            width=max(1, round(unit * 0.9)),
        )

    # Subtle top-left highlight.
    overlay = Image.new("RGBA", (work, work), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    od.ellipse(
        [-unit * 18, -unit * 28, unit * 52, unit * 34],
        fill=(255, 255, 255, 26),
    )
    overlay = overlay.filter(ImageFilter.GaussianBlur(round(unit * 5)))
    # Only keep the highlight inside the rounded silhouette.
    alpha = img.getchannel("A")
    clipped = Image.new("RGBA", (work, work), (0, 0, 0, 0))
    clipped.paste(overlay, (0, 0), alpha)
    img = Image.alpha_composite(img, clipped)
    draw = ImageDraw.Draw(img)

    # W monogram.
    points = [(18, 23), (24.5, 44), (32, 31), (39.5, 44), (46, 23)]
    pts = [(x * unit, y * unit) for x, y in points]
    stroke = max(1, round(4.2 * unit))
    white = (255, 255, 255, 255)
    draw.line(pts, fill=white, width=stroke, joint="curve")
    r = stroke / 2.0
    for x, y in pts:
        draw.ellipse((x - r, y - r, x + r, y + r), fill=white)

    # Amber dot.
    cx, cy, dot = 47 * unit, 16.5 * unit, 3.2 * unit
    draw.ellipse((cx - dot, cy - dot, cx + dot, cy + dot), fill=(251, 191, 36, 255))

    return img.resize((size, size), Image.Resampling.LANCZOS)


def load_font(path: str, size: int) -> ImageFont.FreeTypeFont:
    try:
        return ImageFont.truetype(path, size)
    except OSError as exc:  # pragma: no cover - environment dependent
        raise SystemExit(f"找不到字体 {path}，请修改脚本顶部的字体路径。{exc}") from exc


def render_og_cover() -> Image.Image:
    width, height = 1200, 630

    # Background: soft mint diagonal gradient.
    start = (246, 250, 249)
    end = (220, 241, 235)
    small_w, small_h = 160, 84
    small = Image.new("RGB", (small_w, small_h))
    spx = small.load()
    for y in range(small_h):
        for x in range(small_w):
            t = (x / (small_w - 1)) * 0.78 + (y / (small_h - 1)) * 0.22
            spx[x, y] = mix(start, end, t)
    grad = small.resize((width, height), Image.Resampling.BICUBIC).convert("RGBA")

    # Decorative rings / blobs on the right.
    deco = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    dd = ImageDraw.Draw(deco)
    dd.ellipse((850, -150, 1470, 470), fill=(13, 148, 136, 20))
    dd.ellipse((936, 150, 1340, 554), outline=(13, 148, 136, 44), width=44)
    dd.ellipse((1068, 330, 1208, 470), fill=(251, 191, 36, 75))
    dd.ellipse((760, 520, 940, 700), fill=(15, 118, 110, 16))
    canvas = Image.alpha_composite(grad, deco)

    # Left: brand row.
    icon_small = render_logo(84)
    canvas.alpha_composite(icon_small, (78, 70))
    draw = ImageDraw.Draw(canvas)
    font_brand = load_font(FONT_BOLD, 28)
    draw.text((184, 96), "稳稳C9 · 个人博客", font=font_brand, fill=(66, 95, 91, 255))

    # Title.
    font_title = load_font(FONT_BOLD, 84)
    title = "稳稳C9 的博客"
    title_box = draw.textbbox((0, 0), title, font=font_title)
    title_top = 214
    draw.text((80, title_top - title_box[1]), title, font=font_title, fill=(18, 48, 45, 255))

    # Accent bar.
    bar_y = title_top + (title_box[3] - title_box[1]) + 34
    draw.rounded_rectangle((82, bar_y, 174, bar_y + 8), radius=4, fill=(15, 118, 110, 255))

    # Subtitle.
    font_sub = load_font(FONT_REGULAR, 29)
    subtitle = "记录技术实践与学习笔记，也收藏一些认真生活的片段。"
    sub_w = draw.textlength(subtitle, font=font_sub)
    if sub_w > 760:
        font_sub = load_font(FONT_REGULAR, 27)
        sub_w = draw.textlength(subtitle, font=font_sub)
    sub_y = bar_y + 36
    draw.text((80, sub_y), subtitle, font=font_sub, fill=(67, 96, 92, 255))

    # Pill tagline.
    font_pill = load_font(FONT_BOLD, 25)
    pill_text = "慢慢来，比较快。"
    pill_w = round(draw.textlength(pill_text, font=font_pill)) + 44
    pill_y = sub_y + 64
    pill = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    pd = ImageDraw.Draw(pill)
    pd.rounded_rectangle((80, pill_y, 80 + pill_w, pill_y + 52), radius=26, fill=(15, 118, 110, 22))
    pd.rounded_rectangle(
        (80, pill_y, 80 + pill_w, pill_y + 52), radius=26, outline=(15, 118, 110, 70), width=2
    )
    canvas = Image.alpha_composite(canvas, pill)
    draw = ImageDraw.Draw(canvas)
    draw.text((102, pill_y + 10), pill_text, font=font_pill, fill=(15, 118, 110, 255))

    # Right: large rotated logo with a soft shadow.
    big = render_logo(248)
    big = big.rotate(-7, resample=Image.Resampling.BICUBIC, expand=True)
    big_x, big_y = 884, 146
    shadow = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    tint = Image.new("RGBA", big.size, (8, 58, 54, 120))
    shadow.paste(tint, (big_x + 14, big_y + 30), big.getchannel("A"))
    shadow = shadow.filter(ImageFilter.GaussianBlur(22))
    canvas = Image.alpha_composite(canvas, shadow)
    canvas.alpha_composite(big, (big_x, big_y))
    draw = ImageDraw.Draw(canvas)

    # Small label under the logo.
    chip_w, chip_h = 246, 46
    chip_x, chip_y = 890, 482
    chip = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    cd = ImageDraw.Draw(chip)
    cd.rounded_rectangle(
        (chip_x, chip_y, chip_x + chip_w, chip_y + chip_h),
        radius=23,
        fill=(255, 255, 255, 185),
        outline=(20, 90, 82, 40),
        width=2,
    )
    canvas = Image.alpha_composite(canvas, chip)
    draw = ImageDraw.Draw(canvas)
    font_chip = load_font(FONT_LATIN_BOLD, 18)
    chip_text = "HUGO × PAPERMOD"
    cw = draw.textlength(chip_text, font=font_chip)
    cb = draw.textbbox((0, 0), chip_text, font=font_chip)
    draw.text(
        (chip_x + (chip_w - cw) / 2, chip_y + (chip_h - (cb[3] - cb[1])) / 2 - cb[1]),
        chip_text,
        font=font_chip,
        fill=(15, 102, 95, 255),
    )

    # Bottom divider and meta line.
    draw.line((80, 548, 1120, 548), fill=(20, 80, 74, 38), width=2)
    font_meta = load_font(FONT_LATIN, 23)
    draw.text((80, 570), "wenwenc9.github.io", font=font_meta, fill=(67, 96, 92, 255))
    font_cn = load_font(FONT_REGULAR, 21)
    right_text = "慢慢写，比较快"
    rw = draw.textlength(right_text, font=font_cn)
    draw.text((1120 - rw, 571), right_text, font=font_cn, fill=(67, 96, 92, 255))

    return canvas.convert("RGB")


def main() -> None:
    STATIC.mkdir(parents=True, exist_ok=True)
    images_dir = STATIC / "images"
    images_dir.mkdir(parents=True, exist_ok=True)

    # PNG favicons.
    render_logo(16).save(STATIC / "favicon-16x16.png", optimize=True)
    render_logo(32).save(STATIC / "favicon-32x32.png", optimize=True)

    # Apple touch icon: full-bleed opaque square, iOS applies the rounded mask itself.
    render_logo(180, rounded=False).convert("RGB").save(
        STATIC / "apple-touch-icon.png", optimize=True
    )

    # Multi-resolution ICO.
    ico_base = render_logo(256)
    ico_base.save(
        STATIC / "favicon.ico",
        format="ICO",
        sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64)],
    )

    # Social share cover (Open Graph / Twitter Card).
    render_og_cover().save(images_dir / "og-cover.png", optimize=True)

    print("生成完成：")
    for path in sorted(
        [
            STATIC / "favicon.ico",
            STATIC / "favicon-16x16.png",
            STATIC / "favicon-32x32.png",
            STATIC / "apple-touch-icon.png",
            images_dir / "og-cover.png",
        ]
    ):
        with Image.open(path) as im:
            print(f" - {path.relative_to(ROOT)}  {im.size}  {path.stat().st_size} bytes")


if __name__ == "__main__":
    main()
