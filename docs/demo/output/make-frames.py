"""Generate explanatory frame PNGs for the Orch demo video.

All frames are 1280x720, black bg (#0a0a0a), Menlo monospace,
white at 95% body, 35% secondary, accent #ff5722.
"""
from PIL import Image, ImageDraw, ImageFont
import math
import os

OUT = os.path.dirname(os.path.abspath(__file__))
W, H = 1280, 720
BG = "#0a0a0a"
FG = (255, 255, 255, 242)
FG_SOFT = (255, 255, 255, 90)
ACCENT = "#ff5722"

MONO = "/System/Library/Fonts/Menlo.ttc"

def font(size, bold=False):
    if bold:
        return ImageFont.truetype(MONO, size, index=1)
    return ImageFont.truetype(MONO, size)

def text_w(draw, text, f):
    bbox = draw.textbbox((0, 0), text, font=f)
    return bbox[2] - bbox[0]

def center_x(draw, text, f):
    return (W - text_w(draw, text, f)) // 2

def new_img():
    return Image.new("RGB", (W, H), BG)


def frame_a():
    """Frame A: the hook"""
    img = new_img()
    d = ImageDraw.Draw(img)
    label_f = font(14)
    title_f = font(46, bold=True)
    body_f = font(20)
    # small accent label up top
    label = "ORCH"
    d.text(((W - text_w(d, label, label_f)) // 2, 220), label, font=label_f, fill=ACCENT)
    # main title
    title = "A free 10-minute AI consultant"
    d.text((center_x(d, title, title_f), 280), title, font=title_f, fill=FG)
    title2 = "for small business owners."
    d.text((center_x(d, title2, title_f), 340), title2, font=title_f, fill=FG)
    # subtitle
    sub = "Built with Claude Opus 4.7 · Managed Agents under the hood"
    d.text((center_x(d, sub, body_f), 440), sub, font=body_f, fill=FG_SOFT)
    img.save(os.path.join(OUT, "frame-a.png"))


def frame_b():
    """Frame B: the interview philosophy"""
    img = new_img()
    d = ImageDraw.Draw(img)
    label_f = font(14)
    title_f = font(48, bold=True)
    body_f = font(22)
    label = "THE INTERVIEW"
    d.text(((W - text_w(d, label, label_f)) // 2, 200), label, font=label_f, fill=ACCENT)
    title = "Eight to fifteen turns."
    d.text((center_x(d, title, title_f), 260), title, font=title_f, fill=FG)
    title2 = "Sharp. Adaptive."
    d.text((center_x(d, title2, title_f), 330), title2, font=title_f, fill=FG)
    sub = "He follows your energy, not a checklist."
    d.text((center_x(d, sub, body_f), 440), sub, font=body_f, fill=FG_SOFT)
    img.save(os.path.join(OUT, "frame-b.png"))


def frame_c():
    """Frame C: the reframe"""
    img = new_img()
    d = ImageDraw.Draw(img)
    label_f = font(14)
    title_f = font(48, bold=True)
    body_f = font(22)
    label = "THE REFRAME"
    d.text(((W - text_w(d, label, label_f)) // 2, 220), label, font=label_f, fill=ACCENT)
    title = "When you're vague, he pushes back."
    d.text((center_x(d, title, title_f), 290), title, font=title_f, fill=FG)
    sub = "Once. Warmly. Then moves on."
    d.text((center_x(d, sub, body_f), 400), sub, font=body_f, fill=FG_SOFT)
    sub2 = "Most chatbots just nod. This one doesn't."
    d.text((center_x(d, sub2, body_f), 440), sub2, font=body_f, fill=FG_SOFT)
    img.save(os.path.join(OUT, "frame-c.png"))


def frame_d():
    """Frame D: 5 specialists with visual diagram"""
    img = new_img()
    d = ImageDraw.Draw(img)
    label_f = font(14)
    title_f = font(46, bold=True)
    label = "THE TEAM"
    d.text(((W - text_w(d, label, label_f)) // 2, 80), label, font=label_f, fill=ACCENT)
    title = "Five specialists run in parallel."
    d.text((center_x(d, title, title_f), 130), title, font=title_f, fill=FG)
    # central orb (Orch)
    cx, cy = W // 2, 430
    radius_main = 50
    d.ellipse((cx - radius_main, cy - radius_main, cx + radius_main, cy + radius_main), fill=ACCENT)
    # eyes
    d.ellipse((cx - 20, cy - 5, cx - 11, cy + 5), fill=(10, 10, 10))
    d.ellipse((cx + 11, cy - 5, cx + 20, cy + 5), fill=(10, 10, 10))
    # 5 specialist orbs in a ring around orch
    spec_radius = 22
    ring_radius = 180
    specialists = [
        ("OPS", -90),
        ("FINANCE", -18),
        ("MARKETING", 54),
        ("CX", 126),
        ("TECH", 198),
    ]
    label_f_small = font(11)
    for name, angle in specialists:
        rad = math.radians(angle)
        sx = cx + math.cos(rad) * ring_radius
        sy = cy + math.sin(rad) * ring_radius
        d.ellipse((sx - spec_radius, sy - spec_radius, sx + spec_radius, sy + spec_radius), fill=ACCENT)
        # label below the spec orb
        lw = text_w(d, name, label_f_small)
        d.text((sx - lw / 2, sy + spec_radius + 8), name, font=label_f_small, fill=FG)
        # subtle line from main to specialist
        # use stipple-like dots for connection
        steps = 8
        for i in range(2, steps - 1):
            t = i / steps
            px = cx + (sx - cx) * t
            py = cy + (sy - cy) * t
            d.ellipse((px - 1, py - 1, px + 1, py + 1), fill=(255, 87, 34, 90))
    img.save(os.path.join(OUT, "frame-d.png"))


def frame_e():
    """Frame E: managed agents"""
    img = new_img()
    d = ImageDraw.Draw(img)
    label_f = font(14)
    title_f = font(44, bold=True)
    body_f = font(22)
    label = "UNDER THE HOOD"
    d.text(((W - text_w(d, label, label_f)) // 2, 200), label, font=label_f, fill=ACCENT)
    title = "Each specialist runs as"
    d.text((center_x(d, title, title_f), 260), title, font=title_f, fill=FG)
    title2 = "its own Claude Managed Agent."
    d.text((center_x(d, title2, title_f), 320), title2, font=title_f, fill=FG)
    sub = "Cloud sessions. Parallel invocation. Real architecture."
    d.text((center_x(d, sub, body_f), 430), sub, font=body_f, fill=FG_SOFT)
    img.save(os.path.join(OUT, "frame-e.png"))


def frame_f():
    """Frame F: the plan"""
    img = new_img()
    d = ImageDraw.Draw(img)
    label_f = font(14)
    title_f = font(48, bold=True)
    body_f = font(22)
    label = "THE PLAN"
    d.text(((W - text_w(d, label, label_f)) // 2, 200), label, font=label_f, fill=ACCENT)
    title = "Three to five moves."
    d.text((center_x(d, title, title_f), 260), title, font=title_f, fill=FG)
    title2 = "Ranked by impact."
    d.text((center_x(d, title2, title_f), 330), title2, font=title_f, fill=FG)
    sub = "Real tools. Real costs. Tomorrow-morning specifics."
    d.text((center_x(d, sub, body_f), 440), sub, font=body_f, fill=FG_SOFT)
    img.save(os.path.join(OUT, "frame-f.png"))


for fn in [frame_a, frame_b, frame_c, frame_d, frame_e, frame_f]:
    fn()
    print(f"saved {fn.__name__}")
print("done")
