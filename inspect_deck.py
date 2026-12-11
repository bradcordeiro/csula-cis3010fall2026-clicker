import sys
from pptx import Presentation
from pptx.util import Emu

path = "/Users/bradcordeiro/Downloads/CIS3010-Group4-Technical.pptx"
prs = Presentation(path)
print("slide size:", prs.slide_width, prs.slide_height,
      "=", Emu(prs.slide_width).inches, "x", Emu(prs.slide_height).inches)
print("layouts:", [l.name for l in prs.slide_layouts])
for i, slide in enumerate(prs.slides, 1):
    print(f"\n=== SLIDE {i} === layout={slide.slide_layout.name!r}")
    for ph in slide.placeholders:
        print(f"  placeholder idx={ph.placeholder_format.idx} name={ph.name!r}")
    for sh in slide.shapes:
        kind = sh.shape_type
        pos = f"({Emu(sh.left).inches:.2f},{Emu(sh.top).inches:.2f}) {Emu(sh.width).inches:.2f}x{Emu(sh.height).inches:.2f}"
        print(f"  - {sh.shape_type} name={sh.name!r} pos={pos}")
        if sh.has_text_frame:
            for p in sh.text_frame.paragraphs:
                text = "".join(r.text for r in p.runs)
                if text.strip():
                    sizes = [r.font.size.pt if r.font.size else None for r in p.runs]
                    bolds = [r.font.bold for r in p.runs]
                    fonts = [r.font.name for r in p.runs]
                    colors = []
                    for r in p.runs:
                        try:
                            colors.append(str(r.font.color.rgb))
                        except Exception:
                            colors.append(None)
                    print(f"      [lvl{p.level}] {text!r} sizes={sizes} bold={bolds} font={fonts} color={colors}")
        if sh.has_table:
            for row in sh.table.rows:
                print("      ROW:", [c.text for c in row.cells])
        if sh.shape_type == 13:
            print("      picture:", sh.image.filename, sh.image.size)
    if slide.has_notes_slide:
        notes = slide.notes_slide.notes_text_frame.text
        if notes.strip():
            print("  NOTES:", notes[:2000])
