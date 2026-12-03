#!/usr/bin/env python3
"""Charts and page scans. usage: build_images.py SRC_DIR SITE_DIR
Charts: the two landscape v3.0 table pages each hold two panels (one upside down); crop boxes in charts.json are on
200-dpi upright panels (2200x1700). Page scans: every PDF page as webp, grouped into books."""
import json, os, subprocess, sys, tempfile, glob
from PIL import Image
SRC, SITE = sys.argv[1], sys.argv[2]
HERE = os.path.dirname(os.path.abspath(__file__))
tmp = tempfile.mkdtemp()
os.makedirs(os.path.join(SITE, "charts"), exist_ok=True); os.makedirs(os.path.join(SITE, "pages"), exist_ok=True); os.makedirs(os.path.join(SITE, "data"), exist_ok=True)
subprocess.run(["pdftoppm", "-r", "200", "-png", os.path.join(SRC, "LOBv3_Tables.pdf"), os.path.join(tmp, "t")], check=True)
def pg(prefix, n):
    return sorted(glob.glob(os.path.join(tmp, prefix + "-*.png")))[n - 1]
r1 = Image.open(pg("t", 1)).convert("RGB").rotate(-90, expand=True); r2 = Image.open(pg("t", 2)).convert("RGB").rotate(-90, expand=True)
PANEL = {"MISC": r1.crop((0, 0, 2200, 1700)).rotate(180), "CMD": r1.crop((0, 1700, 2200, 3400)), "COMBAT": r2.crop((0, 0, 2200, 1700)), "MORALE": r2.crop((0, 1700, 2200, 3400))}
out = []
for c in json.load(open(os.path.join(HERE, "charts.json"))):
    im = PANEL[c["s"]].crop(tuple(c["b"]))
    for bx in c.get("blank", []):  # paint over bits of neighbouring panels
        from PIL import ImageDraw; ImageDraw.Draw(im).rectangle(bx, fill="white")
    if im.width > 1600: im = im.resize((1600, round(im.height * 1600 / im.width)), Image.LANCZOS)
    im.save(os.path.join(SITE, "charts", c["id"] + ".webp"), quality=85)
    out.append({"id": c["id"], "t": c["t"], "r": c["r"], "w": im.width, "h": im.height})
open(os.path.join(SITE, "data", "charts.js"), "w").write("window.LB_CHARTS=" + json.dumps(out, separators=(",", ":")) + ";\n")
# ---- books of page scans ----
BOOKS = [
 ("v3", "Series Rules v3.0", [("LOBv3_Rules.pdf", None, 130)]),
 ("tab", "Charts & Tables v3.0", "PANELS"),
 ("nbh", "None but Heroes rules", [("NBH_Rules.pdf", None, 130)]),
 ("lcv", "Last Chance for Victory rules", [("LCV_Rules.pdf", None, 125)]),
 ("ttw", "To Take Washington rules", [("TTW_Rules.pdf", None, 130)]),
 ("ntb", "No Turning Back rules", [("NTB_Rules.pdf", None, 130)]),
 ("nbh-aids", "None but Heroes aids", [("NBH_USA_CommandTree.pdf", "Union command tree", 160), ("NBH_CSA_CommandTree.pdf", "Confederate command tree", 160), ("NBH_Reg_Loss_Charts.pdf", "Regimental loss charts", 130), ("NBH_Cond_Loss_Charts.pdf", "Condition loss charts", 130), ("NBH_Errata.pdf", "Errata", 110)]),
 ("lcv-aids", "Last Chance for Victory aids", [("LCV_USA_CommandTree.pdf", "Union command tree", 160), ("LCV_CSA_CommandTree.pdf", "Confederate command tree", 160), ("LCV_Reg_Loss_Charts.pdf", "Regimental loss charts", 130), ("LCV_Errata.pdf", "Errata", 110), ("LobLCV_Clarifications.pdf", "v2.0 clarifications", 110)]),
 ("ttw-aids", "To Take Washington aids", [("TTW_USA_CommandTree.pdf", "Union command tree", 160), ("TTW_CSA_CommandTree.pdf", "Confederate command tree", 160), ("TTW_Errata.pdf", "Errata", 110)]),
 ("ntb-aids", "No Turning Back aids", [("NTB_USA_CommandTree2-5.pdf", "Union command tree (2-5 Corps)", 160), ("NTB_USA_CommandTree6-9.pdf", "Union command tree (6 & 9 Corps)", 160), ("NTB_CSA_CommandTree.pdf", "Confederate command tree", 160), ("NTB_RegimentalLossCharts.pdf", "Regimental loss charts", 130), ("NTB_Errata.pdf", "Errata", 110)]),
 ("err", "Series errata and updates", [("LOB_All_Errata.pdf", "LoB errata (all)", 110), ("LOBv2_GameSpecificUpdates.pdf", "v2.0 game-specific updates", 110)]),
]
meta = {}
for key, title, parts in BOOKS:
    pages = []
    if parts == "PANELS":
        for nm, lab in (("CMD", "Command Charts"), ("COMBAT", "Combat Charts"), ("MORALE", "Morale Charts"), ("MISC", "Miscellaneous")):
            im = PANEL[nm].resize((1600, 1236), Image.LANCZOS); n = len(pages) + 1
            im.save(os.path.join(SITE, "pages", "%s-%02d.webp" % (key, n)), quality=78); pages.append([im.width, im.height, lab])
    else:
        for f, lab, dpi in parts:
            pre = os.path.join(tmp, key + str(len(pages)))
            subprocess.run(["pdftoppm", "-r", str(dpi), "-png", os.path.join(SRC, f), pre], check=True)
            fs = sorted(glob.glob(pre + "-*.png"))
            for i, fp in enumerate(fs, 1):
                im = Image.open(fp).convert("RGB"); n = len(pages) + 1
                im.save(os.path.join(SITE, "pages", "%s-%02d.webp" % (key, n)), quality=70)
                pages.append([im.width, im.height, (lab + (" p." + str(i) if len(fs) > 1 else "")) if lab else "Page " + str(i)])
                os.remove(fp)
    meta[key] = {"t": title, "pg": pages}
    print(key, len(pages))
open(os.path.join(SITE, "data", "books.js"), "w").write("window.LB_BOOKS=" + json.dumps(meta, separators=(",", ":")) + ";\n")
