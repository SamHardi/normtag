# NormTag: labels that show the real screw

Choose screws, nails, nuts, washers and heat-set inserts, or give your own sizes, and print the labels your way: with a 3D printer for Gridfinity bins, on paper, or with a label maker. The part on each label is drawn at its real size, or as its shape only when it is too big for the label. The page is static: everything is made in the browser, nothing is sent anywhere.

**Open it: https://samhardi.github.io/normtag/**

![The page](site/preview.jpg)

- Export: one window for the three ways to print, with the settings that belong to each and a preview of every page or plate. The labels lie there in the order of the list, which can be sorted in the window too.
  - 3D printer: 3MF in two colours for Bambu Studio and OrcaSlicer (filament 1 = label, filament 2 = writing), or STL for other slicers. Plate: 180 x 180 mm holds 40 labels of 36 x 11 mm and fits most printers, 220 x 220 mm holds 60, 256 x 256 mm holds 90; the two larger ones keep the back free for the purge tower. Any other plate can be typed in, 180 to 500 mm wide and 150 to 500 mm deep, with the same strip free. Space between labels: 3 mm, or any other from 0.5 to 50 mm. More labels than one plate holds give a zip with one file for each plate. A firmer hold (11.15 mm instead of 11 mm: the ribs of the slot stand 10.9 mm apart) and the clip on the back are set here.
  - Paper: a PDF, A4 or Letter, upright or on its side, with lines to cut along or without: labels edge to edge, or up to 50 mm apart, and a line of 50 mm to check that it was printed at 100 %.
  - Label maker: a black and white PNG for each label at the resolution of the machine (180, 203 or 300 dpi, or any other from 100 to 1200). The file says its real size. Choose the tape above the preview first.
  - No PDF or PNG has been printed yet, and the programs of the label makers were not tried.
- Shape of the 3D label: [Cullenect Labels](https://github.com/CullenJWebb/Cullenect-Labels) v2 by Cullen J Webb (MIT), 36 x 11 x 1.2 mm.
- Round the big label a coloured line shows where each size is measured, and the same line stands in the table of sizes. Widths are marked on the ruler. The lines are not printed.
- Label size, above the preview, by what the label is for, for one label or for all of them. Gridfinity: bins of 0.5 to 4 units in half steps (42 x units - 6 wide, 11 mm high). Label maker: tape of 12, 18 or 24 mm, which prints 9, 15 or 18 mm of its height ([Brother](https://support.brother.com/g/s/es/htmldoc/ptouch/d610bt/usen/html/GUID-63CFB607-445F-4602-B42F-21A4D469DA7D_1.html) gives 18.0 mm on 24 mm tape), or any other height, and any length. Other: any width from 15 to 170 mm, any height from 9 to 100 mm. The size of one label can be given to all of them, or only its height: then each keeps its own width. Labels of several sizes share a plate.
- In the export for a 3D printer, for bins with another slot, the same for all labels: thickness of the label, and depth, height and place of the groove that clicks behind the ribs.
- Threads M1 to M10. M8 and M10 are too big for a label of 11 mm: most show the text and the tool hole, or lines. The whole part needs a label of 16 to 22 mm for another holder. Screw heads: socket cap (hex ISO 4762, Torx ISO 14579), button (ISO 7380-1, from M3), pan (Phillips and Pozidriv ISO 7045, Torx ISO 14583, slot ISO 1580), countersunk (hex ISO 10642, Phillips and Pozidriv ISO 7046-1, Torx ISO 14581, slot ISO 2009), cheese (slot ISO 1207, Torx ISO 14580, hex DIN 7984), hex (ISO 4017). Nuts (ISO 4032), washers (ISO 7089, from M1.6), and plain text.
- Set screws, without a head, M2 to M10: hex socket (ISO 4026) or slot (ISO 4766). They are drawn with a flat point, whatever the point is.
- Lock nuts with a nylon ring (DIN 985, M2 to M10), drawn from the side too: from the front they look like any nut. Square nuts (DIN 562, M1.6 to M10). Spring washers (DIN 127 B, M2 to M10), with their gap. DIN 985 and DIN 127 were withdrawn, but these parts are still sold by them.
- Heat-set inserts, M2 to M10, from the side and from their end. There is no standard for them: the sizes are those of ruthex and CNC Kitchen, the page says so. Others are measured and typed in as custom sizes.
- Small screws of electronics: slot from M1 (DIN 84, DIN 963), hex socket from M1.4 (DIN 912), Phillips and Pozidriv from M1.6. By eye: Phillips below M1.6, Torx and Pentalobe up to M1.6. Heads below 3.7 mm are drawn full, with the hole left open: they have no room for an outline.
- Screws for wood, 2.5 to 6 mm: countersunk (Torx chipboard screws from 3 mm, Phillips and Pozidriv DIN 7997, slot DIN 97), round (Phillips and Pozidriv DIN 7996, slot DIN 96), hex coach screws from 4 mm (DIN 571). Drywall screws, 3.5 to 4.8 mm (DIN 18182-2). All with a pointed tip.
- Tool holes that are sold on a head, but for which no size of a standard was found, marked "Usual size" in the menu: Phillips + slot, square (Robertson), security hex and security Torx with their pin, and others. They have the size of the usual tool for this diameter. Their pin is drawn by eye.
- Special tool holes: triangle, Tri-wing, Pentalobe and snake eye. No source gives their size for a thread: they have the width of a tool that is sold and suits the head, marked "Size by eye".
- Tool size: another tool than the usual one, such as T8 in an M3 head. For Torx, hex, square, Pentalobe and triangle the name of the tool gives the width of the hole. "Help" shows them all.
- The menu of tool holes has a search field: "robertson", "T20", "allen" and "ISO 7045" find what they should.
- Nails: flat head and lost head (EN 10230-1), large head for roofing felt, and drywall nails (DIN 18182-2).
- One part in several lengths at once: tick the lengths, or type in one that is not there, one label is made for each. Those already in the list are not added twice. When automatic draws some of them as lines, all are, so that they look alike.
- Side view: automatic (the full shape, or lines where it has no room), always the full shape, the head as an outline with a line for the shank (the stroke at its end is as high as the shank is thick; cut at a zigzag where it has no room, as the full shape is), thin lines for length and width (the width is the letter I at the head, the length goes from its left end to the last stroke), or nothing. Front view: automatic (the head and its tool hole, or the hole only where the head has no room), the tool hole only, or nothing. The menus say what automatic drew, and what this label has no room for cannot be chosen. A screw can also have no head.
- "M4 washer" and other washers with no room for the word on one line have it on a second line, at the same size: capitals are never lower than 5 mm. On a small label, such as half a unit, "M3x16" is parted the same way and the drawing is left out.
- The gear above the form: text and drawing, the text alone (written for you, as in M3 washer), or the drawing alone. For every kind of part, one label or all of them.
- Custom sizes for parts that are not standard, with a drawing that shows what to measure. Every tool hole of the page can be chosen there.
- Own text on any label, in place of the one that is written for you.
- The list as text, one label per line, to change, add or delete lines by hand: `M3x6, 8, 10`, `4x40 wood`. The labels follow at once. What words cannot say stands in brackets with the names of the JSON, as in `M3x20 button [side lines, headWidth 7]`. Shop names (SHCS, button head cap screw), standard numbers (DIN 912, ISO 7380), cells from a spreadsheet and numbers of pieces are understood too. JSON pasted there becomes lines, for scripts and AI agents, see below. "Copy list" copies these lines, to keep them or to share them: pasted back into the box, they make the same labels. The size of the whole list is not in them, it is in the JSON. A label with a size of its own has it in brackets: `M5x60 [labelWidth 78]`.
- On a wide screen the list, the preview and the form stand side by side, and the lines between them can be moved. "New label" leads back to the form at any time: what was filled in there stays, and so does what was changed in the label that was open.
- The labels stand side by side or in a table, where a click on the head of a column sorts. Sorted by label, type, diameter or length, the list stays in that order when labels are added or changed. Not sorted, each label can be moved up or down. A long list has a search field.
- "Select" ticks several labels, Shift + click takes all between two: change their width, height, letters, side of the text, code or number of copies, copy them as text, export or remove them together.
- "Share" copies a link that opens the page with this list, in the same size, order and view, or the list as text.
- Undo and Redo for every change, also for "Clear all". What was just done is said, with an Undo beside it. The list is kept in the browser.
- Labels for anything else: a text of up to six lines, at the left, in the middle or at the right, and at the top, in the middle or at the bottom. `https://samhardi.github.io/normtag/#text` opens the page there. Letters below 5 mm are for paper and tape: a 0.4 mm nozzle does not print them cleanly, the export says so.
- Height of the letters, with or without a drawing: automatic, a usual height, or any other from 2.5 to 40 mm, for one label or for all of the same kind. Where there is no room for it, the page says so and takes the largest that fits.
- Shape only, for the whole list or for one label: one large drawing for every size of a part, with its thread, the tool hole in the head and a short, medium or long shank. It is not to scale, and the page says so. A long M10 is then as clear on a label of 11 mm as an M3, and the text gives the real sizes. The steps between short, medium and long are our own choice: 12 and 30 mm for machine screws, 25 and 50 for wood, 35 and 55 for drywall, 35 and 70 for nails.
- Margin round every label, 0.8 to 10 mm. "Shortest that fits" makes a label as short as what is on it, for one or for all: it saves tape.
- A QR code or a barcode (Code 128) on any label, with the text of the label or with words of its own, such as a link. It stands at the right, a barcode on a high label below the rest. For paper and tape: a nozzle of 0.4 mm needs squares of 0.8 mm, so a label of 24 mm or more, and the page says so. For a label maker every square is a whole number of dots.
- Two different parts that would get the same label, as on a very short one, are named. "Apply to all" says beforehand how many labels lose something.
- Copies: how often each label is printed, one by one or for all that are ticked, in the export window. A label maker asks for that in its own program.
- The front view is always to the right of the text. Where the whole head has no room, the tool hole is drawn alone, still at its real size. If even that does not fit, the page says so: use lines for the side view, or a higher label. The whole head can be asked for by name ("front": true): then an automatic side view gives way to it. To save room, the tool hole can go in white into the head of the side view ("front": "inside"): an M3x12 then fits on 20 mm instead of 27. It has its real size where the head leaves room for it, else it is smaller and the page says by how much.
- A part that would be cut under the text is drawn beside it when it fits there whole. With the automatic side view, a screw that would still be cut is drawn as lines, length and width at real size, when these fit whole. What does not fit either way is cut at a zigzag edge and reported on the page, with a way out: draw it as lines, or use wider labels. Pointed parts are broken in the middle, so the tip stays.

The head as an outline follows ISO 6410-3 (simplified screws: outline of the head, no chamfers, no shape of the tip). A line along the axis with strokes across it is how ISO 5845-1 draws fasteners in symbols. Putting the two together, and a stroke as high as the shank, is our own choice. A head too thin for white inside is black.

What the sources do not say: chipboard screws have no standard, so their heads are the largest that makers sell. The norm of lock nuts says only that the nylon ring is not wider than the nut, and none was found for the gap of a spring washer: both are drawn by eye. M2 and M2.5 lock nuts are not in DIN 985, they have the sizes of makers. The norms do not give the height of nail heads and drywall screw heads, so these are drawn after maker drawings or by eye. Large nail heads and drywall nails were found in one source only, with the smallest head allowed.

## Run it here

    python3 -m http.server 8137 --bind 127.0.0.1 --directory site

Then open http://localhost:8137.

## JSON

```json
{
  "labelHeight": 11,
  "labels": [
    { "type": "screw", "thread": "M3", "length": 20, "head": "pan", "drive": "torx" },
    { "type": "screw", "use": "wood", "diameter": 4, "length": 40, "drive": "torx" },
    { "type": "nail", "diameter": 2.5, "length": 50, "head": "flat", "side": "lines" },
    { "type": "screw", "thread": "M5", "length": 30, "head": "cap", "drive": "hex", "side": "length", "front": "hole" },
    { "type": "screw", "length": 16, "head": "pan", "shank": 3.5, "headWidth": 7, "headHeight": 2.6, "drive": "torx", "driveWidth": 3.35, "text": "Hinge" },
    { "type": "nut", "thread": "M4" },
    "M3x12"
  ]
}
```

A thread, or a diameter for nails, wood and drywall screws, sets every size from the standard. A size that is given replaces it. Wrong entries are named one by one, such as `labels[2].head: must be one of cap, button, pan, countersunk, cheese, hex, round, bugle, none`. The button "Copy the guide" copies all keys and limits as text. They live in `KEYS` in `site/spec.js`. `labelWidth`, `margin` and `clip` are optional: `"labelWidth": 78, "clip": { "thickness": 1.2, "grooveDepth": 0.2, "grooveHeight": 0.6, "grooveFromBack": 0.2 }`. They are for the whole list. A label can have its own `labelWidth` and `labelHeight`. `side` is `shape`, `outline`, `lines`, `length`, `width` or `none`; `front` is `true`, `"hole"`, `"inside"` or `false`. `"realSize": false` draws the shape only, for the whole list or for one label.

## For AI agents and scripts

[`llms.txt`](https://samhardi.github.io/normtag/llms.txt) says how to use the page, with every key, limit and size. It is written from the code by `node tools/build_guide.mjs`, a test checks that it is up to date.

A link can carry a list: `https://samhardi.github.io/normtag/#list=` followed by the list, as text or JSON, encoded as in `encodeURIComponent`. The page opens with these labels, ready to download. What stands behind `#` is not sent to the server. The list takes the place of the one that was there, Undo brings that back. Settings may stand behind the list, each may be left out: `&width=78&height=11.15&clip=1.2,0.2,0.6,0.2` (thickness, then depth, height and place of the groove), `&margin=2`, `&realSize=false`, `&sort=-length`, `&view=list`. A setting that is wrong is left out and named, the others count. "Share" writes such a link. A link is a copy: later changes are not in it.

## Files

| | |
|---|---|
| `site/fasteners.js` | sizes with their sources |
| `site/spec.js` | description of a label: standard and own sizes, checks, short texts, JSON |
| `site/app.js` | the page |
| `site/draw.js` | everything drawn as SVG: labels, ruler, drawings with letters |
| `site/tables.js` | the tables of sizes |
| `site/picker.js` | drop-down list with drawings |
| `site/label.js` | drawing of a label, meshes, plate |
| `site/files.js` | 3MF, STL and zip |
| `site/paper.js` | PDF and PNG |
| `site/font.js` | letters, made by `tools/build_font.py` from Barlow Condensed Medium |
| `site/vendor/` | earcut 3.3.0 (ISC), the font (SIL OFL 1.1) and the licence texts of others |

## Tests

`node --test tests/*.test.mjs` needs only Node. The other checks need Python with trimesh, manifold3d, shapely and lxml:

- `tests/page.js`, pasted in the console of a local copy, uses the page as a visitor does, from an empty list
- `tests/contrast.js`, pasted the same way, opens every menu, panel and window and names each text that is too faint to read (WCAG 2.2: 4.5 to 1)
- `tests/make.mjs OUT "list or JSON" 11` writes the same files as the page
- `tests/check_mesh.py [78x1.6] FILE.3mf` checks the meshes with a second program, width x thickness if they are not 36 x 1.2
- `tests/slice_x2d.py` and `tests/toolpaths.py` wrap a plate in printer settings for a test slice and look at the first layer

Every push to `main` runs the tests and then puts `site/` online, see `.github/workflows/pages.yml`.

## Licence

NormTag, Copyright (C) 2026 SamHardi. Licence: [AGPL-3.0-only](LICENSE), with two additional terms in [NOTICE.md](NOTICE.md). In short, the texts themselves are what counts:

- You may use, change and share NormTag. If you share a changed version, or let others use it over a network, give them its source code under the same licence. If you put your own version online, make its "Source code" link go to your code.
- Keep the line "Based on NormTag by SamHardi" visible in your version.
- The labels and files you make with it are yours, also to sell, without credit.
- There is no warranty.

earcut (ISC), Barlow Condensed (SIL OFL 1.1) and Cullenect Labels (MIT) keep their own licences, see NOTICE.md. QR Code is a registered trademark of DENSO WAVE INCORPORATED.
