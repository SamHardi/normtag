"""toolpaths.py SLICED.3mf OUT.svg [LABELS.3mf] : draws the first layer as the nozzle lays it down, seen from the front of the labels, and measures the writing."""
import sys, zipfile, re, math
z = zipfile.ZipFile(sys.argv[1]); g = z.read([n for n in z.namelist() if n.endswith("plate_1.gcode")][0]).decode(errors="ignore")
x = y = e = 0; w = .42; tool = 2; layer = 0; feat = ""; seg = []; rel = "M83" in g
first = re.search(r"^T([0-3])(?:\s|$)", g[g.index("; CHANGE_LAYER"):], re.M)  # the start code loads the first filament without a T line: it is the other one of the two
if first: tool = 1 if first[1] == "2" else 2
for l in g.split("\n"):
    if l.startswith("; CHANGE_LAYER"): layer += 1
    elif l.startswith("; LINE_WIDTH:"): w = float(l.split(":")[1])
    elif l.startswith("; FEATURE:"): feat = l.split(":")[1].strip()
    elif re.match(r"T[0-3](\s|$)", l) or l.startswith("; FILAMENT_CHANGE_TO"): tool = int(re.search(r"\d+", l)[0])
    elif re.match(r"G[0123] ", l):
        v = dict((a, float(b)) for a, b in re.findall(r"([XYEIJ])(-?\d*\.?\d+)", l.split(";")[0])); nx, ny = v.get("X", x), v.get("Y", y)
        if layer == 1 and v.get("E", 0) > 0 and (nx, ny) != (x, y) and "tower" not in feat.lower():
            if l[1] in "23":
                cx, cy = x + v.get("I", 0), y + v.get("J", 0); r = math.hypot(x - cx, y - cy); a = math.atan2(y - cy, x - cx); b = math.atan2(ny - cy, nx - cx)
                if l[1] == "2" and b >= a: b -= 2 * math.pi
                if l[1] == "3" and b <= a: b += 2 * math.pi
                p = [(cx + r * math.cos(a + (b - a) * i / 12), cy + r * math.sin(a + (b - a) * i / 12)) for i in range(13)]
            else: p = [(x, y), (nx, ny)]
            seg += [(tool, w, p[i], p[i + 1]) for i in range(len(p) - 1)]
        x, y = nx, ny
P = [q for s in seg for q in s[2:]]; X0, X1, Y0, Y1 = min(p[0] for p in P) - 2, max(p[0] for p in P) + 2, min(p[1] for p in P) - 2, max(p[1] for p in P) + 2
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{X0} {Y0} {X1 - X0} {Y1 - Y0}" width="{(X1 - X0) * 10:.0f}" height="{(Y1 - Y0) * 10:.0f}"><rect x="{X0}" y="{Y0}" width="100%" height="100%" fill="#8fa3b0"/>']  # y down: seen from below
print("filaments", sorted({str(s[0]) for s in seg}), "moves", len(seg), "line widths", sorted({s[1] for s in seg if s[0] == 1})[:6])
for t, w, a, b in seg: o.append(f'<path d="M{a[0]:.3f} {a[1]:.3f}L{b[0]:.3f} {b[1]:.3f}" stroke="{"#fff" if t == 2 else "#111"}" stroke-width="{w}" stroke-linecap="round"/>')
open(sys.argv[2], "w").write("".join(o) + "</svg>")
if len(sys.argv) > 3:  # what the nozzle leaves open on the front of each label (needs shapely, lxml, numpy)
    from shapely.geometry import LineString, box; from shapely.ops import unary_union; from shapely.strtree import STRtree
    m = zipfile.ZipFile(sys.argv[3]).read("3D/3dmodel.model").decode(); H = 2 * max(float(v) for v in re.findall(r' y="([\d.]+)" z="0"', m))
    names = re.findall(r'name="([^"]*)"><components>', m); at = [tuple(map(float, t)) for t in re.findall(r'<item [^>]*transform="1 0 0 0 1 0 0 0 1 (\S+) (\S+) 0"', m)]
    L = [LineString(q[2:]).buffer(q[1] / 2, quad_segs=3) for q in seg]; tree = STRtree(L); worst = 0
    for n, (cx, cy) in zip(names, at):
        b = box(cx - 17.8, cy - H / 2 + .2, cx + 17.8, cy + H / 2 - .2); hole = b.difference(unary_union([L[i] for i in tree.query(b)])).buffer(-.08).buffer(.08)
        a = sorted((round(g.area, 2) for g in getattr(hole, "geoms", [hole]) if g.area > .08), reverse=True); worst = max([worst, *a]); print(f"  {n:16} open spots over 0.08 mm2: {len(a):2}  largest {a[0] if a else 0}")
    print("largest open spot", worst, "mm2")
