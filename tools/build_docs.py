#!/usr/bin/env python3
"""Errata and updates -> data/docs.js (LB_DOCS sections + LB_ERR rule-level errata).
usage: build_docs.py SRC_DIR OUT_JS"""
import sys, re, json, subprocess, os
SRC, OUT = sys.argv[1], sys.argv[2]
def txt(f): return subprocess.run(["pdftotext", "-layout", os.path.join(SRC, f), "-"], capture_output=True, text=True).stdout
def paras(lines):
    out, buf = [], ""
    for l in lines:
        s = l.strip()
        if not s: 
            if buf: out.append(buf); buf = ""
            continue
        if re.match(r"^(\d+\)|Scenario |[A-Z][A-Za-z ’'/&.]{2,40}:$|Note:|All RSS|THG$|TTS$|AFS$|SM$|NbH|Army Commanders:)", s) and buf: out.append(buf); buf = ""
        if s.startswith("§§ "):
            if buf: out.append(buf); buf = ""
            out.append("§ " + s[3:]); continue
        if re.match(r"^[A-Z][A-Za-z ’'/&.()0-9]{2,40}:$", s) and not buf: out.append("§ " + s.rstrip(":")); continue
        buf = (buf[:-1] + s) if buf.endswith("-") and s[:1].islower() else (buf + " " + s).strip()
    if buf: out.append(buf)
    return [re.sub(r"\s{2,}", " ", p) for p in out]
T = txt("LOB_All_Errata.pdf")
HEAD = re.compile(r"^\s*(Line of Battle Series v1\.0|Clarifications \(|Line of Battle Series v3\.0|LoB-01|LoB-02|LoB-03|LoB-04)")
parts, cur = [], None
nclar = 0
for ln in T.splitlines():
    if "Line of Battle Series v2.0" in ln and cur: cur["lines"] += ["", "§§ " + ln.strip(), ""]; continue
    if "Clarifications (" in ln:
        nclar += 1
        if nclar > 1: cur["lines"] += ["", "§§ " + ln.strip(), ""]; continue
    if HEAD.match(ln): cur = {"h": ln.strip(), "lines": []}; parts.append(cur); continue
    if cur is not None: cur["lines"].append(ln)
    elif ln.strip() and not ln.startswith("Each Entry"): pass
D, ER = [], []
NP = int(re.search(r"Pages:\s+(\d+)", subprocess.run(["pdfinfo", os.path.join(SRC, "LOB_All_Errata.pdf")], capture_output=True, text=True).stdout).group(1))
PT = [subprocess.run(["pdftotext", "-f", str(i), "-l", str(i), "-layout", os.path.join(SRC, "LOB_All_Errata.pdf"), "-"], capture_output=True, text=True).stdout for i in range(1, NP + 1)]
def pageof(h): return next((i + 1 for i, t in enumerate(PT) if h[:30] in t), 1)
def sec(n, t, g, p, x, src): D.append({"n": n, "t": t, "b": "doc", "g": g, "p": p, "pk": ("err-%d" % (p + NP) if src.startswith("LOBv2") else "err-%d" % p), "x": x})
for pt in parts:
    h, x = pt["h"], paras(pt["lines"])
    x = [p for p in x if not re.match(r"^(Sorted by rule|Each Entry|Compiled by)", p)]
    if h.startswith("Line of Battle Series v1.0"):
        # v1.0 and v2.0 blocks share this part; split on the v2.0 header that pdftotext leaves inline
        sec("ERR v1-v2", "Series errata for v1.0 / v2.0 (historical)", None, pageof(h), ["These entries cite the old v1.0/v2.0 rule numbers. v3.0 folds them in; they are kept for reference only."] + x, "LOB_All_Errata.pdf")
    elif h.startswith("Clarifications"):
        sec("CLAR v2", "v2.0 Clarifications (13 Jan 15)", None, pageof(h), ["Compiled by Jim Dauphinais from CSW answers; rule numbers are v2.0."] + x, "LOB_All_Errata.pdf")
    elif "v3.0" in h:
        sec("ERR v3", "Series Rules v3.0 errata (" + re.search(r"\((.*)\)", h).group(1) + ")", None, pageof(h), x, "LOB_All_Errata.pdf")
        for p in x:
            m = re.search(r"Rule (\d+\.\d+[a-z]?)", p)
            ER.append({"n": m.group(1) if m else "WC", "k": "v3.0 errata", "x": re.sub(r"^\d+\)\s*", "", p)})
    else:
        g = {"LoB-01": "NBH", "LoB-02": "LCV", "LoB-03": "TTW", "LoB-04": "NTB"}[h[:6]]
        sec(g + " ERR", "Errata: " + h, g, pageof(h), x, "LOB_All_Errata.pdf")
# Game specific updates (RSS games + NbH under v2)
U = paras(txt("LOBv2_GameSpecificUpdates.pdf").splitlines())
sec("UPD v2", "Game-specific updates: RSS games and NbH under v2.0 (22 Aug 14)", None, 1, U[1:], "LOBv2_GameSpecificUpdates.pdf")
open(OUT, "w").write("window.LB_DOCS=" + json.dumps(D, ensure_ascii=False, separators=(",", ":")) + ";\nwindow.LB_ERR=" + json.dumps(ER, ensure_ascii=False, separators=(",", ":")) + ";\n")
for d in D: print(d["n"], d["t"], len(d["x"]))
print(ER)
