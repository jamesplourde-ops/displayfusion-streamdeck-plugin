#!/usr/bin/env python3
"""Generate Stream Deck and Marketplace PNG assets without third-party image libraries."""

from __future__ import annotations

import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PLUGIN_IMGS = ROOT / "com.jamesplourde.displayfusion.sdPlugin" / "imgs"
MARKETPLACE = ROOT / "marketplace"


def chunk(tag: bytes, data: bytes) -> bytes:
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)


def write_png(path: Path, width: int, height: int, rgba: bytes) -> None:
    raw = b"".join(b"\x00" + rgba[y * width * 4 : (y + 1) * width * 4] for y in range(height))
    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    path.write_bytes(
        b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    )


def set_pixel(buf: bytearray, width: int, x: int, y: int, color: tuple[int, int, int, int]) -> None:
    if x < 0 or y < 0 or x >= width:
        return
    i = (y * width + x) * 4
    if i < 0 or i + 3 >= len(buf):
        return
    buf[i : i + 4] = bytes(color)


def fill_rect(
    buf: bytearray,
    width: int,
    height: int,
    x0: int,
    y0: int,
    x1: int,
    y1: int,
    color: tuple[int, int, int, int],
) -> None:
    for y in range(max(0, y0), min(height, y1)):
        for x in range(max(0, x0), min(width, x1)):
            set_pixel(buf, width, x, y, color)


def fill_round_rect(
    buf: bytearray,
    width: int,
    height: int,
    x0: int,
    y0: int,
    x1: int,
    y1: int,
    radius: int,
    color: tuple[int, int, int, int],
) -> None:
    for y in range(max(0, y0), min(height, y1)):
        for x in range(max(0, x0), min(width, x1)):
            dx = radius - 1 - (x - x0) if x < x0 + radius else (x - (x1 - radius) if x >= x1 - radius else 0)
            dy = radius - 1 - (y - y0) if y < y0 + radius else (y - (y1 - radius) if y >= y1 - radius else 0)
            if dx > 0 and dy > 0 and dx * dx + dy * dy > radius * radius:
                continue
            set_pixel(buf, width, x, y, color)


def draw_plugin_icon(size: int) -> bytes:
    buf = bytearray(size * size * 4)
    fill_round_rect(buf, size, size, 0, 0, size, size, size // 8, (18, 28, 42, 255))
    m = size / 256
    fill_round_rect(buf, size, size, int(36 * m), int(48 * m), int(150 * m), int(132 * m), int(10 * m), (47, 128, 237, 255))
    fill_round_rect(buf, size, size, int(106 * m), int(96 * m), int(220 * m), int(180 * m), int(10 * m), (86, 204, 242, 255))
    fill_round_rect(buf, size, size, int(48 * m), int(60 * m), int(138 * m), int(120 * m), int(4 * m), (12, 18, 28, 255))
    fill_round_rect(buf, size, size, int(118 * m), int(108 * m), int(208 * m), int(168 * m), int(4 * m), (12, 18, 28, 255))
    return bytes(buf)


def draw_banner(width: int, height: int, title_bar: bool) -> bytes:
    buf = bytearray(width * height * 4)
    fill_rect(buf, width, height, 0, 0, width, height, (16, 24, 36, 255))
    fill_rect(buf, width, height, 0, 0, width, 18, (47, 128, 237, 255))
    # Stylized Stream Deck keys
    origin_x, origin_y, key, gap = 120, 220, 140, 24
    colors = [(47, 128, 237, 255), (86, 204, 242, 255), (39, 174, 96, 255), (242, 153, 74, 255), (155, 81, 224, 255)]
    for row in range(3):
        for col in range(5):
            x = origin_x + col * (key + gap)
            y = origin_y + row * (key + gap)
            fill_round_rect(buf, width, height, x, y, x + key, y + key, 18, colors[(row + col) % len(colors)])
    # Monitor pair on the right
    fill_round_rect(buf, width, height, 1180, 260, 1560, 520, 18, (47, 128, 237, 255))
    fill_round_rect(buf, width, height, 1480, 380, 1820, 640, 18, (86, 204, 242, 255))
    fill_round_rect(buf, width, height, 1210, 290, 1530, 490, 8, (12, 18, 28, 255))
    fill_round_rect(buf, width, height, 1510, 410, 1790, 610, 8, (12, 18, 28, 255))
    if title_bar:
        fill_rect(buf, width, height, 120, 120, 900, 168, (230, 236, 245, 255))
    return bytes(buf)


def copy_svg_variants() -> None:
    pairs = [
        ("action-icon.svg", "action-icon@2x.svg"),
        ("category-icon.svg", "category-icon@2x.svg"),
        ("action-default.svg", "action-default@2x.svg"),
    ]
    for src, dest in pairs:
        (PLUGIN_IMGS / dest).write_text((PLUGIN_IMGS / src).read_text(encoding="utf-8"), encoding="utf-8")


def main() -> None:
    PLUGIN_IMGS.mkdir(parents=True, exist_ok=True)
    MARKETPLACE.mkdir(parents=True, exist_ok=True)
    write_png(PLUGIN_IMGS / "plugin-icon.png", 256, 256, draw_plugin_icon(256))
    write_png(PLUGIN_IMGS / "plugin-icon@2x.png", 512, 512, draw_plugin_icon(512))
    write_png(MARKETPLACE / "app-icon-288.png", 288, 288, draw_plugin_icon(288))
    write_png(MARKETPLACE / "thumbnail-1920x960.png", 1920, 960, draw_banner(1920, 960, True))
    write_png(MARKETPLACE / "gallery-1-1920x960.png", 1920, 960, draw_banner(1920, 960, False))
    write_png(MARKETPLACE / "gallery-2-1920x960.png", 1920, 960, draw_banner(1920, 960, True))
    write_png(MARKETPLACE / "gallery-3-1920x960.png", 1920, 960, draw_banner(1920, 960, False))
    copy_svg_variants()
    print("Wrote plugin icons and marketplace draft media.")


if __name__ == "__main__":
    main()
