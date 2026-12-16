"""Generate original Dengue Watch Expo icon and splash PNGs."""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"

TEAL = (13, 124, 102, 255)
TEAL_DARK = (9, 94, 77, 255)
TEAL_SOFT = (230, 244, 241, 255)
TEAL_LIGHT = (27, 156, 133, 255)
WHITE = (255, 255, 255, 255)
TRANSPARENT = (0, 0, 0, 0)


def _shield(draw: ImageDraw.ImageDraw, cx: int, cy: int, scale: float, fill: tuple[int, int, int, int]) -> None:
    def pt(x: float, y: float) -> tuple[int, int]:
        return (int(cx + (x - 36) * scale), int(cy + (y - 36) * scale))

    draw.polygon(
        [
            pt(36, 14),
            pt(52, 20.5),
            pt(52, 34.5),
            pt(45.1, 53.6),
            pt(36, 57.5),
            pt(26.9, 53.6),
            pt(20, 34.5),
            pt(20, 20.5),
        ],
        fill=fill,
    )


def _droplet(draw: ImageDraw.ImageDraw, cx: int, cy: int, scale: float, color: tuple[int, int, int, int]) -> None:
    top = (int(cx), int(cy - 13 * scale))
    left = (int(cx - 7 * scale), int(cy + 1 * scale))
    right = (int(cx + 7 * scale), int(cy + 1 * scale))
    bottom = (int(cx), int(cy + 8 * scale))
    draw.polygon([top, right, bottom, left], outline=color)
    width = max(2, int(2.5 * scale))
    draw.line([top, right, bottom, left, top], fill=color, width=width)


def _check(draw: ImageDraw.ImageDraw, cx: int, cy: int, scale: float, color: tuple[int, int, int, int]) -> None:
    width = max(3, int(2.8 * scale))
    a = (int(cx - 5 * scale), int(cy + 12 * scale))
    b = (int(cx - 1 * scale), int(cy + 16 * scale))
    c = (int(cx + 7 * scale), int(cy + 8 * scale))
    draw.line([a, b, c], fill=color, width=width, joint="curve")


def draw_mark(
    image: Image.Image,
    *,
    center: tuple[int, int],
    scale: float,
    shield_fill: tuple[int, int, int, int],
    stroke: tuple[int, int, int, int],
) -> None:
    draw = ImageDraw.Draw(image)
    cx, cy = center
    _shield(draw, cx, cy, scale, shield_fill)
    _droplet(draw, cx, int(cy - 2 * scale), scale, stroke)
    _check(draw, cx, cy, scale, stroke)
    r = max(3, int(2 * scale))
    accent = (int(cx + 13.5 * scale), int(cy - 13.5 * scale))
    draw.ellipse((accent[0] - r, accent[1] - r, accent[0] + r, accent[1] + r), fill=TEAL_LIGHT)


def write_icon(path: Path) -> None:
    image = Image.new("RGBA", (1024, 1024), TEAL)
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((48, 48, 976, 976), radius=220, fill=TEAL, outline=TEAL_DARK, width=18)
    draw_mark(image, center=(512, 530), scale=11.5, shield_fill=TEAL_SOFT, stroke=TEAL)
    image.save(path, format="PNG")


def write_adaptive(path: Path) -> None:
    image = Image.new("RGBA", (1024, 1024), TRANSPARENT)
    draw_mark(image, center=(512, 530), scale=10.2, shield_fill=WHITE, stroke=TEAL)
    image.save(path, format="PNG")


def write_splash(path: Path) -> None:
    image = Image.new("RGBA", (1284, 2778), TEAL)
    draw_mark(image, center=(642, 1280), scale=14.5, shield_fill=WHITE, stroke=TEAL)
    image.save(path, format="PNG")


def main() -> None:
    ASSETS.mkdir(parents=True, exist_ok=True)
    write_icon(ASSETS / "icon.png")
    write_adaptive(ASSETS / "adaptive-icon.png")
    write_splash(ASSETS / "splash.png")


if __name__ == "__main__":
    main()
