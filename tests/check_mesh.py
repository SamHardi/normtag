"""check_mesh.py [WIDTHxTHICKNESS] FILE.3mf ... : independent check of the meshes (trimesh + manifold3d), needs a Python with both. Labels are 36x1.2 if no size is given."""
import sys, zipfile, re, io, numpy as np, trimesh, manifold3d as m3
from lxml import etree
N = {"m": "http://schemas.microsoft.com/3dmanufacturing/core/2015/02"}; bad = 0
args = sys.argv[1:]; SIZE = [float(n) for n in args.pop(0).split("x")] if re.fullmatch(r"[\d.]+x[\d.]+", args[0]) else [36, 1.2]
for f in args:
    x = etree.fromstring(zipfile.ZipFile(f).read("3D/3dmodel.model")); n = 0
    for o in x.iterfind(".//m:object[m:mesh]", N):
        v = np.array([[float(p.get(k)) for k in "xyz"] for p in o.iterfind(".//m:vertex", N)]); t = np.array([[int(p.get(k)) for k in ("v1", "v2", "v3")] for p in o.iterfind(".//m:triangle", N)])
        q = trimesh.Trimesh(v, t, process=False); s = m3.Manifold(m3.Mesh(v.astype("f4"), t.astype("u4"))); n += 1
        ok = q.is_watertight and q.is_winding_consistent and q.volume > 0 and s.status() == m3.Error.NoError and abs(s.volume() - q.volume) < 0.01
        if o.get("name") == "label": body = (s, q); ok &= len(s.decompose()) == 1 and np.allclose(q.extents[[0, 2]], SIZE)
        else:  # the writing fills its pocket exactly: no overlap, and together they are the blank label
            u = (body[0] + s); ok &= (body[0] ^ s).volume() < 1e-3 and abs(u.volume() - body[1].volume - q.volume) < 1e-2
        if not ok: bad += 1; print("BAD", f, o.get("id"), o.get("name"), q.is_watertight, q.is_winding_consistent, s.status(), q.volume)
    print(f.split("/")[-1], n, "meshes checked")
sys.exit(bad > 0)
