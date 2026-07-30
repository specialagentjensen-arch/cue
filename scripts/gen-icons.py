#!/usr/bin/env python3
"""Generate PWA PNG icons with no external dependencies.

Draws the Cue app icon: a cobalt rounded-square tile carrying the white
lowercase wordmark "c." (an open ring + a dot), plus a maskable variant
with extra safe-zone padding. Rasterizes per-pixel with 4x supersampling
and encodes a real PNG using only the standard library.
"""
import struct, zlib, os, math

OUT = os.path.join(os.path.dirname(__file__), "..", "icons")
os.makedirs(OUT, exist_ok=True)

COBALT = (30, 58, 138)   # #1E3A8A — the field
COBALT2 = (37, 68, 158)  # subtle vertical gradient
FG = (255, 255, 255)
SS = 4                    # supersampling factor for smooth edges


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def in_rounded_rect(x, y, w, h, r):
    if x < r and y < r:
        return (x - r) ** 2 + (y - r) ** 2 <= r * r
    if x > w - r and y < r:
        return (x - (w - r)) ** 2 + (y - r) ** 2 <= r * r
    if x < r and y > h - r:
        return (x - r) ** 2 + (y - (h - r)) ** 2 <= r * r
    if x > w - r and y > h - r:
        return (x - (w - r)) ** 2 + (y - (h - r)) ** 2 <= r * r
    return 0 <= x <= w and 0 <= y <= h


def in_c(x, y, size):
    """White 'c' glyph: an open ring with the mouth facing right, plus a dot."""
    cx, cy = size * 0.46, size * 0.44
    outer = size * 0.24
    inner = size * 0.135
    dx, dy = x - cx, y - cy
    d = math.hypot(dx, dy)
    if inner <= d <= outer:
        ang = math.degrees(math.atan2(dy, dx))  # 0 = right, +/-180 = left
        # open mouth on the right: drop the wedge between -48° and +48°
        if not (-48 <= ang <= 48):
            return True
    # the period dot, lower-right
    ddx, ddy = x - size * 0.72, y - size * 0.63
    if ddx * ddx + ddy * ddy <= (size * 0.058) ** 2:
        return True
    return False


def render(size, maskable=False):
    pad = size * 0.16 if maskable else 0.0
    tile = size - 2 * pad
    radius = tile * (0.5 if maskable else 0.28)

    rows = []
    for y in range(size):
        row = bytearray()
        for x in range(size):
            # supersample each pixel
            fg_hits = tile_hits = 0
            for sy in range(SS):
                for sx in range(SS):
                    px = x + (sx + 0.5) / SS
                    py = y + (sy + 0.5) / SS
                    if in_rounded_rect(px - pad, py - pad, tile, tile, radius):
                        tile_hits += 1
                        if in_c(px, py, size):
                            fg_hits += 1
            total = SS * SS
            if tile_hits == 0:
                row += b"\x00\x00\x00\x00"
                continue
            base = lerp(COBALT, COBALT2, y / size)
            fg_t = fg_hits / total
            col = lerp(base, FG, fg_t)
            alpha = round(255 * tile_hits / total)
            row += bytes(col) + bytes([alpha])
        rows.append(bytes(row))
    return rows


def write_png(path, rows, size):
    raw = b"".join(b"\x00" + r for r in rows)
    comp = zlib.compress(raw, 9)

    def chunk(tag, data):
        return (struct.pack(">I", len(data)) + tag + data +
                struct.pack(">I", zlib.crc32(tag + data) & 0xffffffff))

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)  # RGBA
    png = (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) +
           chunk(b"IDAT", comp) + chunk(b"IEND", b""))
    with open(path, "wb") as f:
        f.write(png)
    print("wrote", os.path.relpath(path), f"({size}x{size})")


for s in (192, 512):
    write_png(os.path.join(OUT, f"icon-{s}.png"), render(s), s)
    write_png(os.path.join(OUT, f"icon-maskable-{s}.png"),
              render(s, maskable=True), s)
# Apple touch icon (180)
write_png(os.path.join(OUT, "apple-touch-icon.png"), render(180), 180)
