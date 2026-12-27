"""Turns a font into plain outlines for the page: build_font.py FONT.ttf OUT.js
Needs fonttools and shapely. Only run it again to change the font or its signs."""
import json, sys
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from shapely.geometry import LinearRing, Polygon
from shapely.geometry.polygon import orient
SIGNS = [chr(c) for c in [*range(32, 127), *range(161, 173), *range(174, 256)]] + list("ŒœŠšŽžŸ–—‘’“”…•€™ĄąĆćĘęŁłŃńŚśŹźŻżČčĎďĚěŇňŘřŤťŮůŐőŰűĞğİıŞş")
font = TTFont(sys.argv[1]); glyphs = font.getGlyphSet(); cmap = font.getBestCmap(); N = 6
def contours(name):
    pen = DecomposingRecordingPen(glyphs); glyphs[name].draw(pen); out, c = [], []
    for op, a in pen.value:
        if op == "moveTo": c = [a[0]]
        elif op == "lineTo": c.append(a[0])
        elif op == "qCurveTo":
            p = c[-1]
            for i in range(len(a) - 1):
                q = a[i]; e = a[i + 1] if i == len(a) - 2 else tuple((a[i][j] + a[i + 1][j]) / 2 for j in (0, 1))
                c += [tuple((1 - t) ** 2 * p[j] + 2 * t * (1 - t) * q[j] + t * t * e[j] for j in (0, 1)) for t in [k / N for k in range(1, N + 1)]]; p = e
        elif op == "curveTo":
            p = c[-1]
            c += [tuple((1 - t) ** 3 * p[j] + 3 * t * (1 - t) ** 2 * a[0][j] + 3 * t * t * (1 - t) * a[1][j] + t ** 3 * a[2][j] for j in (0, 1)) for t in [k / N for k in range(1, N + 1)]]
        elif op == "closePath": out.append(c)
    return out
def shape(name, grow=0):
    # non-zero winding: outer contours add, inner ones (the other way round) cut
    cs = [Polygon(c) for c in contours(name) if len(c) > 2]; area = lambda c: sum(c[i - 1][0] * c[i][1] - c[i][0] * c[i - 1][1] for i in range(len(c)))
    solid = Polygon(); cut = Polygon()
    for c, p in zip([c for c in contours(name) if len(c) > 2], cs):
        if area(c) < 0: solid = solid.union(p.buffer(0))   # TrueType: outer contours run clockwise
        else: cut = cut.union(p.buffer(0))
    g = solid.difference(cut).buffer(grow, join_style='mitre').buffer(-grow, join_style='mitre').simplify(0.8)
    polys = [] if g.is_empty else list(getattr(g, "geoms", [g])); out = []
    for p in polys:
        p = orient(p); rings = [[(round(x), round(y)) for x, y in r.coords[:-1]] for r in (p.exterior, *p.interiors)]
        assert Polygon(rings[0], rings[1:]).is_valid, name
        out.append([[v for q in r for v in q] for r in rings])
    rings = [LinearRing(list(zip(r[::2], r[1::2]))) for q in out for r in q]
    if any(not r.is_simple for r in rings) or any(a.distance(b) < 1 for i, a in enumerate(rings) for b in rings[:i]):  # outlines that touch: a mesh cannot have that, so join them
        assert grow < 12, name
        return shape(name, grow + 2)
    return out
data = {}; missing = ""
for s in SIGNS:
    if ord(s) in cmap: data[s] = [glyphs[cmap[ord(s)]].width, shape(cmap[ord(s)])]
    else: missing += s
name = font["name"].getDebugName(4)
open(sys.argv[2], "w").write(f"// Outlines of {name}, made by tools/build_font.py. {font['name'].getDebugName(0)}\n// SIL Open Font License 1.1, see vendor/barlow-OFL.txt\n// sign: [advance, [[outer ring, hole, ...], ...]], rings as x, y, x, y, ... in font units\n"
  f"export const CAP = {font['OS/2'].sCapHeight};\nexport const GLYPHS = {json.dumps(data, separators=(',', ':'), ensure_ascii=False)};\n")
print(name, len(data), "signs, missing:", missing or "none")
