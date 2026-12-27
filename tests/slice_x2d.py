"""slice_x2d.py IN.3mf PROJECT_X2D.3mf OUT.3mf : puts the settings of an X2D project around the labels, only to slice them in a test.
label -> filament 3 (white), writing -> filament 2 (black), everything on the main nozzle."""
import sys, zipfile, re, json
src, ref, out = sys.argv[1:4]; a = zipfile.ZipFile(src); p = json.loads(zipfile.ZipFile(ref).read("Metadata/project_settings.config")); n = len(p["filament_colour"])
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for i in a.namelist():
        d = a.read(i).decode()
        if i.endswith("model_settings.config"):
            d = re.sub(r'"extruder" value="1"', '"extruder" value="3"', d).replace('<metadata key="plater_id" value="1"/>', f'<metadata key="plater_id" value="1"/><metadata key="filament_map_mode" value="Manual"/><metadata key="filament_maps" value="{" ".join(["1"] * n)}"/>')
        if i.endswith("3dmodel.model"): d = d.replace("<metadata ", '<metadata name="Application">BambuStudio-02.09.02.65</metadata><metadata name="BambuStudio:3mfVersion">1</metadata><metadata ', 1).replace("<model ", '<model xmlns:BambuStudio="http://schemas.bambulab.com/package/2021" ', 1)
        z.writestr(i, d)
    z.writestr("Metadata/project_settings.config", json.dumps(p, indent=1))
