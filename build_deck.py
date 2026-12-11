"""Build the CIS3010 Group 4 technical deck from scratch (editable shapes, no images)."""
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR, MSO_AUTO_SIZE
from pptx.enum.shapes import MSO_SHAPE, MSO_CONNECTOR
from pptx.oxml.ns import qn
from lxml import etree

OUT = "CIS3010-Group4-Technical-Final.pptx"

# ---------- palette ----------
INK       = RGBColor(0x14, 0x33, 0x28)
INK_SOFT  = RGBColor(0x3B, 0x4B, 0x42)
CREAM     = RGBColor(0xFB, 0xF5, 0xE8)
PAPER     = RGBColor(0xFF, 0xFF, 0xFF)
GOLD      = RGBColor(0xC9, 0x96, 0x3F)
GOLD_DARK = RGBColor(0xA9, 0x79, 0x1F)
RED       = RGBColor(0xA3, 0x3A, 0x3A)
SAGE      = RGBColor(0x6E, 0x85, 0x77)
DARK      = RGBColor(0x0F, 0x2B, 0x22)
DARK_CARD = RGBColor(0x1B, 0x46, 0x36)
LINE      = RGBColor(0xE3, 0xD3, 0xAE)
CREAM_2   = RGBColor(0xF2, 0xE8, 0xD2)

F_TITLE = "Georgia"
F_BODY = "Calibri"
F_CODE = "Consolas"

prs = Presentation()
prs.slide_width = Inches(10)
prs.slide_height = Inches(5.625)
BLANK = prs.slide_layouts[6]


def bg(slide, color):
    fill = slide.background.fill
    fill.solid()
    fill.fore_color.rgb = color


def tb(slide, x, y, w, h, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP):
    box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = box.text_frame
    tf.word_wrap = True
    tf.auto_size = MSO_AUTO_SIZE.NONE
    tf.vertical_anchor = anchor
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    return tf


def style_run(run, size, color, bold=False, italic=False, font=F_BODY, spacing=None):
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.italic = italic
    run.font.name = font
    run.font.color.rgb = color
    if spacing is not None:
        run._r.get_or_add_rPr().set("spc", str(spacing))


def add_rich(paragraph, text, size, color, bold=False):
    """Backticked spans become code-styled runs."""
    for index, part in enumerate(text.split("`")):
        if not part:
            continue
        run = paragraph.add_run()
        run.text = part
        if index % 2:
            style_run(run, size - 0.5, GOLD_DARK, bold=bold, font=F_CODE)
        else:
            style_run(run, size, color, bold=bold, font=F_BODY)


def text(slide, x, y, w, h, value, size=12, color=INK, bold=False, italic=False,
         font=F_BODY, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, spacing=None):
    tf = tb(slide, x, y, w, h, align=align, anchor=anchor)
    p = tf.paragraphs[0]
    p.alignment = align
    run = p.add_run()
    run.text = value
    style_run(run, size, color, bold=bold, italic=italic, font=font, spacing=spacing)
    return tf


def hline(slide, x1, y, x2, color=LINE, width=0.75):
    line = slide.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(x1), Inches(y), Inches(x2), Inches(y))
    line.line.color.rgb = color
    line.line.width = Pt(width)


def vline(slide, x, y1, y2, color=GOLD, width=2.5):
    line = slide.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(x), Inches(y1), Inches(x), Inches(y2))
    line.line.color.rgb = color
    line.line.width = Pt(width)


def set_bullet(paragraph, color=GOLD, mar=0.2):
    pPr = paragraph._p.get_or_add_pPr()
    pPr.set("marL", str(int(Inches(mar))))
    pPr.set("indent", str(int(-Inches(mar))))
    for tag in ("a:buNone", "a:buChar", "a:buAutoNum", "a:buClr", "a:buSzPct", "a:buFont"):
        for el in pPr.findall(qn(tag)):
            pPr.remove(el)
    bu_clr = etree.SubElement(pPr, qn("a:buClr"))
    srgb = etree.SubElement(bu_clr, qn("a:srgbClr"))
    srgb.set("val", str(color))
    bu_sz = etree.SubElement(pPr, qn("a:buSzPct"))
    bu_sz.set("val", "90000")
    bu_font = etree.SubElement(pPr, qn("a:buFont"))
    bu_font.set("typeface", "Arial")
    bu_char = etree.SubElement(pPr, qn("a:buChar"))
    bu_char.set("char", "\u2022")


def bullets(slide, x, y, w, h, items, size=14.5):
    tf = tb(slide, x, y, w, h)
    tf.paragraphs[0].text = ""
    for index, (lead, rest) in enumerate(items):
        p = tf.paragraphs[0] if index == 0 else tf.add_paragraph()
        p.line_spacing = 1.02
        p.space_after = Pt(10)
        set_bullet(p)
        add_rich(p, lead, size, INK, bold=True)
        if rest:
            run = p.add_run()
            run.text = " "
            style_run(run, size, INK_SOFT, font=F_BODY)
            add_rich(p, rest, size, INK_SOFT)


def card(slide, x, y, w, h, fill=PAPER, border=LINE, radius=0.09, width=1.0):
    shape = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    shape.adjustments[0] = radius
    shape.shadow.inherit = False
    shape.fill.solid()
    shape.fill.fore_color.rgb = fill
    if border is None:
        shape.line.fill.background()
    else:
        shape.line.color.rgb = border
        shape.line.width = Pt(width)
    shape.text_frame.word_wrap = True
    tf = shape.text_frame
    tf.margin_left = tf.margin_right = Inches(0.08)
    tf.margin_top = tf.margin_bottom = Inches(0.02)
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    return shape


def card_text(shape, title, subtitle=None, title_size=10.5, sub_size=8,
              title_color=INK, sub_color=SAGE, bold=True):
    tf = shape.text_frame
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    run = p.add_run()
    run.text = title
    style_run(run, title_size, title_color, bold=bold, font=F_BODY)
    if subtitle:
        p2 = tf.add_paragraph()
        p2.alignment = PP_ALIGN.CENTER
        p2.space_before = Pt(1)
        run2 = p2.add_run()
        run2.text = subtitle
        style_run(run2, sub_size, sub_color, font=F_BODY)


def arrow_down(slide, cx, y, h=0.16):
    shape = slide.shapes.add_shape(MSO_SHAPE.DOWN_ARROW, Inches(cx - 0.08), Inches(y), Inches(0.16), Inches(h))
    shape.shadow.inherit = False
    shape.fill.solid()
    shape.fill.fore_color.rgb = GOLD
    shape.line.fill.background()


def footer(slide, number, total=6):
    hline(slide, 0.68, 5.16, 9.45, LINE, 0.6)
    text(slide, 0.68, 5.26, 7.0, 0.2, "Santa's Workshop \u00b7 Technical architecture", 8, SAGE)
    text(slide, 8.0, 5.26, 1.45, 0.2, f"{number} / {total}", 8, SAGE, align=PP_ALIGN.RIGHT)


def notes(slide, value):
    slide.notes_slide.notes_text_frame.text = value


def content_slide(part, title, items, note_text, page):
    slide = prs.slides.add_slide(BLANK)
    bg(slide, CREAM)
    vline(slide, 0.47, 0.36, 1.02, GOLD, 3.0)
    text(slide, 0.68, 0.30, 5.6, 0.22, f"PART {part:02d} OF 05", 9, GOLD_DARK, bold=True, spacing=140)
    text(slide, 0.66, 0.55, 5.9, 0.55, title, 24, INK, bold=True, font=F_TITLE)
    hline(slide, 0.68, 1.18, 6.1, GOLD, 1.5)
    bullets(slide, 0.68, 1.38, 5.35, 3.55, items)
    footer(slide, page)
    notes(slide, note_text)
    return slide


# =====================================================================
# SLIDE 1 - TITLE
# =====================================================================
s = prs.slides.add_slide(BLANK)
bg(s, DARK)

# decorative ring, drawn first so it sits behind
ring = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(6.35), Inches(-1.05), Inches(4.9), Inches(4.9))
ring.shadow.inherit = False
ring.fill.background()
ring.line.color.rgb = RGBColor(0x2A, 0x5A, 0x47)
ring.line.width = Pt(1.25)

vline(s, 0.72, 1.08, 3.55, GOLD, 3.0)
text(s, 0.95, 1.02, 5.2, 0.24, "CIS3010  \u00b7  GROUP 4  \u00b7  TECHNICAL BRIEFING",
     9.5, GOLD, bold=True, spacing=160)
text(s, 0.93, 1.34, 6.0, 0.82, "Santa's Workshop", 42, CREAM, bold=True, font=F_TITLE)
text(s, 0.95, 2.22, 5.55, 0.72, "Building a browser-native game\nwith no backend", 17, RGBColor(0xD9, 0xC9, 0xA8), font=F_BODY)
hline(s, 0.95, 3.22, 2.35, GOLD, 1.5)

stats = [("12", "workshop departments"), ("86", "upgrades"), ("0", "servers")]
for i, (big, label) in enumerate(stats):
    x = 0.95 + i * 1.72
    text(s, x, 3.55, 1.6, 0.5, big, 27, CREAM, bold=True, font=F_TITLE)
    text(s, x, 4.02, 1.62, 0.24, label, 8, RGBColor(0x9F, 0xB8, 0xA9))

text(s, 0.95, 4.82, 5.4, 0.24, "A 3\u20135 minute walkthrough of the runtime, the pipeline and the delivery model.",
     8.5, RGBColor(0x8F, 0xA9, 0x9A), italic=True)

# right-hand pipeline
text(s, 7.28, 1.28, 2.3, 0.2, "THE PIPELINE", 8, GOLD, bold=True, spacing=140)
steps = [("Browser runtime", "JavaScript \u00b7 DOM \u00b7 storage"),
         ("GitHub push", "source of truth"),
         ("CDN delivery", "static files at the edge")]
y = 1.62
for i, (head, sub) in enumerate(steps):
    c = card(s, 7.05, y, 2.3, 0.72, fill=DARK_CARD, border=RGBColor(0x35, 0x6B, 0x53), radius=0.10)
    tf = c.text_frame
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = head
    style_run(r, 10.5, CREAM, bold=True)
    p2 = tf.add_paragraph(); p2.alignment = PP_ALIGN.CENTER
    r2 = p2.add_run(); r2.text = sub
    style_run(r2, 7.5, RGBColor(0xA9, 0xC2, 0xB3))
    y += 0.72
    if i < len(steps) - 1:
        arrow_down(s, 8.2, y + 0.02, 0.14)
        y += 0.18

notes(s, "[0:00\u20130:15 \u00b7 15 s]\n"
         "Good morning. Santa's Workshop is a browser game where players wrap presents, buy workshop "
         "departments and try to reach two point four billion gifts before Christmas. In the next four "
         "minutes I'll explain the three technical decisions behind it: the JavaScript runtime, the "
         "GitHub-to-host pipeline, and static delivery through a CDN.")

# =====================================================================
# SLIDE 2 - INTRODUCTION
# =====================================================================
s = content_slide(1, "Introduction", [
    ("A folder, not a service.",
     "One HTML file, four stylesheets, five runtime scripts \u2014 no backend, no database, no build step."),
    ("Everything runs client-side.",
     "Production, upgrades, saves and animation all execute on the player's machine."),
    ("Three stages to ship.",
     "Browser runtime \u2192 GitHub push \u2192 global CDN delivery."),
    ("Why it matters.",
     "Zero install, offline play, and nothing to operate server-side."),
], "[0:15\u20130:55 \u00b7 40 s]\n"
   "The game is a single-player incremental game: twelve workshop departments, eighty-six upgrades, "
   "and a two-point-four-billion present goal. The important architectural choice is what isn't there. "
   "There is no backend, no database and no build step \u2014 just one HTML file, four stylesheets, five "
   "runtime scripts, and local art and audio. All game logic runs on the player's machine. That leaves "
   "three things to explain: how JavaScript carries the whole game, how one git push becomes a deployment, "
   "and how a CDN delivers it globally without a server. I'll take those in order.", 2)

text(s, 6.45, 1.30, 3.0, 0.2, "THE TALK IN THREE PARTS", 8, GOLD_DARK, bold=True, spacing=130)
parts = [("1", "Browser runtime", "JavaScript, DOM, localStorage"),
         ("2", "GitHub \u2192 host", "automatic deploy on push"),
         ("3", "CDN delivery", "cached at the edge")]
y = 1.62
for i, (num, head, sub) in enumerate(parts):
    c = card(s, 6.42, y, 3.02, 0.82, fill=PAPER, border=LINE, radius=0.10)
    tf = c.text_frame
    tf.margin_left = Inches(0.55)
    p = tf.paragraphs[0]; p.alignment = PP_ALIGN.LEFT
    r = p.add_run(); r.text = head
    style_run(r, 11, INK, bold=True)
    p2 = tf.add_paragraph(); p2.alignment = PP_ALIGN.LEFT
    r2 = p2.add_run(); r2.text = sub
    style_run(r2, 8, SAGE)
    # number badge
    b = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(6.52), Inches(y + 0.22), Inches(0.34), Inches(0.34))
    b.shadow.inherit = False
    b.fill.solid(); b.fill.fore_color.rgb = CREAM_2
    b.line.color.rgb = GOLD; b.line.width = Pt(0.9)
    btf = b.text_frame; btf.margin_left = btf.margin_right = btf.margin_top = btf.margin_bottom = 0
    btf.vertical_anchor = MSO_ANCHOR.MIDDLE
    bp = btf.paragraphs[0]; bp.alignment = PP_ALIGN.CENTER
    br = bp.add_run(); br.text = num
    style_run(br, 10, GOLD_DARK, bold=True, font=F_TITLE)
    y += 0.82
    if i < len(parts) - 1:
        arrow_down(s, 7.93, y + 0.02, 0.14)
        y += 0.18

# =====================================================================
# SLIDE 3 - JAVASCRIPT IN THE BROWSER
# =====================================================================
s = content_slide(2, "JavaScript runs the whole game", [
    ("No framework, no bundler.",
     "Five `defer` scripts load in order and share one global scope."),
    ("The DOM is built once, then patched.",
     "`classic.js` creates the store and upgrade grid; `render()` patches only the values that changed."),
    ("One clock owns production.",
     "A one-second interval settles output before any purchase or save."),
    ("Browser APIs do the rest.",
     "`localStorage`, Web Animations, canvas + `requestAnimationFrame`, HTML audio, `<dialog>` and `<progress>`."),
], "[0:55\u20131:55 \u00b7 60 s]\n"
   "Part two: the browser runtime. The page is an empty shell. classic.js holds the game data \u2014 "
   "buildings, prices, upgrades \u2014 builds the store and upgrade grid, and owns the simulation loop. "
   "classic-ui.js adds navigation, the upgrade tray and the collection view. Three smaller "
   "scripts handle the Golden Present reward engine, the conveyor animation and the snow effects. "
   "There is no framework and no bundler: the scripts load with defer, in order, and share one global "
   "scope. A one-second interval settles production. Before any purchase changes a rate, the game settles "
   "the current tick, so an upgrade cannot retroactively pay more. State is versioned JSON in localStorage, "
   "validated before it loads, with migration from earlier versions. Presentation uses the Web Animations "
   "API, a canvas sprite sheet driven by requestAnimationFrame, HTML audio, and native dialog and progress "
   "elements. Because every dependency is local, the game runs offline \u2014 even from a folder on disk.", 3)

# browser frame
frame = card(s, 6.42, 1.30, 3.02, 3.62, fill=PAPER, border=LINE, radius=0.05)
frame.text_frame.text = ""
hline(s, 6.43, 1.66, 9.43, LINE, 0.75)
for i, col in enumerate([RGBColor(0xD9, 0x8C, 0x7E), RGBColor(0xE0, 0xC0, 0x72), RGBColor(0x9F, 0xC1, 0xA1)]):
    dot = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(6.55 + i * 0.13), Inches(1.42), Inches(0.065), Inches(0.065))
    dot.shadow.inherit = False
    dot.fill.solid(); dot.fill.fore_color.rgb = col
    dot.line.fill.background()
addr = card(s, 6.98, 1.38, 1.55, 0.17, fill=CREAM_2, border=None, radius=0.5)
addr.text_frame.margin_left = addr.text_frame.margin_right = Inches(0.03)
ap = addr.text_frame.paragraphs[0]; ap.alignment = PP_ALIGN.CENTER
ar = ap.add_run(); ar.text = "index.html"
style_run(ar, 6.5, SAGE, font=F_CODE)

rows = ["DOM + events", "5 scripts \u00b7 shared scope", "1 s production loop", "localStorage saves"]
y = 1.82
for i, label in enumerate(rows):
    c = card(s, 6.58, y, 2.70, 0.50, fill=CREAM if i != 3 else RGBColor(0xF4, 0xEB, 0xD7), border=LINE, radius=0.12)
    p = c.text_frame.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = label
    style_run(r, 9.5, INK, bold=(i == 0))
    y += 0.60
text(s, 6.58, 4.50, 2.7, 0.2, "no network calls to a server", 7.5, SAGE, italic=True, align=PP_ALIGN.CENTER)

# =====================================================================
# SLIDE 4 - GITHUB -> AUTOMATIC DEPLOY
# =====================================================================
s = content_slide(3, "GitHub push, automatic deploy", [
    ("The folder is the artifact.",
     "Nothing to compile, no dependencies to install, no packaged output to keep in sync."),
    ("Connect the repo once.",
     "Cloudflare Pages: empty build command, repository root as the output directory."),
    ("Every push ships.",
     "`main` deploys to production; each pull request gets its own preview URL."),
    ("Releases are reversible.",
     "Deployments are atomic and can be rolled back to an earlier deployment."),
], "[1:55\u20132:55 \u00b7 60 s]\n"
   "Part three: deployment. The no-build design pays off here, because the folder is already the deployable "
   "artifact. We initialize a Git repository, commit the project and push it to GitHub. In Cloudflare Pages "
   "we connect that repository once: leave the build command empty and set the output directory to the "
   "repository root. From then on, every push to main triggers a deployment automatically, and every pull "
   "request gets its own preview URL, so a change can be reviewed before players see it. A deployment is "
   "atomic and can be rolled back. There are no dependencies to install and no compiled output to keep in "
   "sync \u2014 the bytes that ran from a laptop are the bytes the host serves. The same pattern works with "
   "GitHub Actions and any static host; the point is that publishing is one push, not a manual upload.", 4)

text(s, 6.45, 1.30, 3.0, 0.2, "ON EVERY PUSH TO MAIN", 8, GOLD_DARK, bold=True, spacing=130)
steps = [("git push", "commit the folder"),
         ("GitHub repository", "version history"),
         ("Cloudflare Pages", "build: none"),
         ("Live site + previews", "auto-deployed")]
y = 1.62
for i, (head, sub) in enumerate(steps):
    fill = RGBColor(0xF4, 0xEB, 0xD7) if i == 2 else PAPER
    border = GOLD if i == 2 else LINE
    c = card(s, 6.42, y, 3.02, 0.62, fill=fill, border=border, radius=0.10, width=1.2 if i == 2 else 1.0)
    tf = c.text_frame
    p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = head
    style_run(r, 11, INK, bold=True)
    p2 = tf.add_paragraph(); p2.alignment = PP_ALIGN.CENTER
    r2 = p2.add_run(); r2.text = sub
    style_run(r2, 7.8, GOLD_DARK if i == 2 else SAGE, bold=(i == 2))
    y += 0.62
    if i < len(steps) - 1:
        arrow_down(s, 7.93, y + 0.02, 0.13)
        y += 0.17

# =====================================================================
# SLIDE 5 - STATIC HOSTING + CDN
# =====================================================================
s = content_slide(4, "Static hosting on a CDN", [
    ("Files in, files out.",
     "The host never runs application code per request \u2014 no server, no database, no sessions."),
    ("Answered at the edge.",
     "The CDN serves from the nearest location; the origin is contacted only on a cache miss."),
    ("Cheap and elastic.",
     "Cost is storage plus bandwidth, and traffic spikes are absorbed by the edge."),
    ("The trade-off.",
     "Saves live in `localStorage`: no cross-device sync, and a client can edit its own state."),
], "[2:55\u20133:50 \u00b7 55 s]\n"
   "Part four: delivery. The host is static: it stores files and returns them. There is no application "
   "server, no database and no session state. Behind it, the CDN keeps copies at edge locations worldwide, "
   "so a player downloads from the nearest point of presence and the origin is contacted only on a cache "
   "miss. That gives low latency, and cost becomes storage plus bandwidth rather than running compute. "
   "Traffic spikes are absorbed by the edge, and we can cache art and audio aggressively while revalidating "
   "the HTML on each deploy. The trade-off follows from having no backend: saves live in the player's "
   "browser, so they do not sync across devices, and a determined player can edit them. For a single-player "
   "game that is a fair trade. Accounts or leaderboards would be the point where we add a small API.", 5)

badge = card(s, 6.95, 1.28, 1.95, 0.28, fill=RGBColor(0xFA, 0xEE, 0xE7), border=RED, radius=0.25, width=1.0)
bp = badge.text_frame.paragraphs[0]; bp.alignment = PP_ALIGN.CENTER
br = bp.add_run(); br.text = "NO APPLICATION SERVER"
style_run(br, 6.5, RED, bold=True, spacing=40)

steps = [("Player browser", "requests the game"),
         ("Nearest CDN edge", "cache hit \u2192 instant"),
         ("Origin storage", "only on a cache miss")]
y = 1.75
for i, (head, sub) in enumerate(steps):
    c = card(s, 6.42, y, 3.02, 0.70, fill=PAPER, border=GOLD if i == 1 else LINE, radius=0.10,
             width=1.3 if i == 1 else 1.0)
    tf = c.text_frame
    p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = head
    style_run(r, 11, INK, bold=True)
    p2 = tf.add_paragraph(); p2.alignment = PP_ALIGN.CENTER
    r2 = p2.add_run(); r2.text = sub
    style_run(r2, 7.8, GOLD_DARK if i == 1 else SAGE)
    y += 0.70
    if i < len(steps) - 1:
        arrow_down(s, 7.93, y + 0.03, 0.14)
        y += 0.19
text(s, 6.42, 4.55, 3.02, 0.2, "game state stays in the browser", 7.5, SAGE, italic=True, align=PP_ALIGN.CENTER)

# =====================================================================
# SLIDE 6 - CONCLUSION
# =====================================================================
s = content_slide(5, "Conclusion", [
    ("Client-side by design.",
     "No install, no server, and the game still works offline."),
    ("One push to release.",
     "GitHub triggers the host, and the host publishes to the CDN."),
    ("Cheap at any scale.",
     "The edge carries delivery; there is no compute bill per player."),
    ("Know the boundary.",
     "Add a small API only when accounts or leaderboards demand it."),
], "[3:50\u20134:30 \u00b7 40 s]\n"
   "To conclude: the whole game is client-side. Plain JavaScript and browser APIs mean no install and no "
   "server. GitHub plus automatic deployment turns a push into a release. Static hosting on a CDN makes "
   "that release fast, cheap and resilient. The constraint \u2014 no backend \u2014 is what decided the "
   "architecture: state stays on the device, and that is acceptable for single-player. If the project grows "
   "accounts or leaderboards, the next step is a small API. But today the entire game is a folder of static "
   "files, and that simplicity is what makes it easy to ship and cheap to run. Thank you \u2014 happy to take "
   "questions.", 6)

text(s, 6.42, 1.30, 3.02, 0.95, "0", 64, GOLD, bold=True, font=F_TITLE, align=PP_ALIGN.CENTER)
text(s, 6.42, 2.22, 3.02, 0.22, "backend servers", 10, SAGE, align=PP_ALIGN.CENTER, spacing=60)
hline(s, 7.45, 2.55, 8.42, GOLD, 1.0)

takeaways = ["no install", "no build step", "no operations"]
y = 2.78
for label in takeaways:
    c = card(s, 6.85, y, 2.18, 0.38, fill=PAPER, border=LINE, radius=0.2)
    p = c.text_frame.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = label
    style_run(r, 9.5, INK, bold=True)
    y += 0.48
text(s, 6.42, 4.30, 3.02, 0.4, "\u201cThe whole game is a folder.\u201d", 11, INK, italic=True,
     font=F_TITLE, align=PP_ALIGN.CENTER)


FINAL_NOTES = [
    "[0:00\u20130:20 \u00b7 20 s]\n"
    "Good morning. Santa's Workshop is a browser game: players wrap presents, buy workshop departments, "
    "and try to reach two point four billion gifts. In the next four minutes I'll cover the JavaScript "
    "runtime, the GitHub-to-host pipeline, and static delivery through a CDN.",

    "[0:20\u20131:00 \u00b7 40 s]\n"
    "The game is a single-player incremental game: twelve departments, eighty-six upgrades, and a "
    "two-point-four-billion present goal. The important choice is what isn't there: no backend, no database, "
    "no build step. Just one HTML file, four stylesheets, five runtime scripts, and local art and audio. "
    "All game logic runs on the player's machine, which leaves three things to explain: how JavaScript "
    "carries the game, how a git push becomes a deployment, and how a CDN delivers it without a server.",

    "[1:00\u20132:05 \u00b7 65 s]\n"
    "Part two: the browser runtime. classic.js holds the game data \u2014 buildings, prices, upgrades \u2014 "
    "builds the store and upgrade grid, and owns the simulation loop. classic-ui.js adds navigation, the "
    "upgrade tray and the collection view. Three smaller scripts handle the Golden Present rewards, the "
    "conveyor animation and the snow. There's no framework or bundler: the scripts load with defer, in "
    "order, and share one global scope. A one-second interval settles production. Before a purchase changes "
    "a rate, the game settles the current tick, so an upgrade can't retroactively pay more. Saves are "
    "versioned JSON in localStorage, validated and migrated on load. Presentation uses the Web Animations "
    "API, a canvas sprite sheet driven by requestAnimationFrame, HTML audio, and native dialog and progress "
    "elements. Since every dependency is local, the game runs offline \u2014 even from a folder.",

    "[2:05\u20133:05 \u00b7 60 s]\n"
    "Part three: deployment. The no-build design pays off because the folder is already the deployable "
    "artifact. We initialize a Git repository, commit, and push to GitHub. In Cloudflare Pages we connect "
    "the repository once: leave the build command empty and set the output directory to the repository "
    "root. From then on, every push to main deploys automatically, and every pull request gets a preview "
    "URL, so changes can be reviewed before players see them. Deployments are atomic and can be rolled back. "
    "There are no dependencies to install and no compiled output to keep in sync \u2014 the bytes that ran "
    "on a laptop are the bytes the host serves. The same pattern works with GitHub Actions and any static "
    "host; publishing becomes one push, not a manual upload.",

    "[3:05\u20134:00 \u00b7 55 s]\n"
    "Part four: delivery. The host is static: it stores files and returns them. No application server, no "
    "database, no session state. Behind it, the CDN keeps copies at edge locations, so players download from "
    "the nearest point of presence, and the origin is contacted only on a cache miss. That means low "
    "latency, and cost becomes storage plus bandwidth instead of running compute. Traffic spikes are "
    "absorbed by the edge, and we can cache art and audio aggressively while revalidating HTML on each "
    "deploy. The trade-off follows from having no backend: saves live in the browser, so they don't sync "
    "across devices, and a determined player can edit them. For a single-player game that's fair. Accounts "
    "or leaderboards would be where we add a small API.",

    "[4:00\u20134:45 \u00b7 45 s]\n"
    "To conclude: the whole game is client-side. Plain JavaScript and browser APIs mean no install and no "
    "server. GitHub plus automatic deployment turns a push into a release, and static hosting on a CDN makes "
    "that release fast, cheap and resilient. The constraint \u2014 no backend \u2014 decided the "
    "architecture: state stays on the device, which is acceptable for single-player. If we add accounts or "
    "leaderboards, the next step is a small API. But today the entire game is a folder of static files, and "
    "that simplicity is what makes it easy to ship and cheap to run. Thank you \u2014 happy to take questions."
]
for slide, note_text in zip(prs.slides, FINAL_NOTES):
    notes(slide, note_text)

prs.core_properties.title = "Santa's Workshop \u2014 Technical Architecture"
prs.core_properties.author = "CIS3010 Group 4"
prs.core_properties.subject = "Browser-native game: runtime, automatic deployment and CDN delivery"
prs.core_properties.comments = "Speaker notes are embedded in each slide; a separate timed script is provided."

prs.save(OUT)
print("saved", OUT)
