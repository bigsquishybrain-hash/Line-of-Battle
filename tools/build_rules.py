#!/usr/bin/env python3
"""Extract Line of Battle rules text into data/rules.js.
usage: build_rules.py SRC_DIR OUT_JS
Series Rules v3.0 (2 columns: outside = rules, inside = notes) plus the four game rulebooks (3 columns,
inside column = notes). Headings are found by font (Black = section, Bold + number = subsection)."""
import sys, re, json, os, collections
import pdfplumber
SRC, OUT = sys.argv[1], sys.argv[2]
NUM = re.compile(r"^\[?(\d{1,2}\.\d{1,2}[a-z]?\d?)(?:\s+Opt\])?\.?\s+(.*)$")
def fam(ch): return ch["fontname"].split("+")[-1]
def is_black(ch): return "Black" in fam(ch)
def is_bold(ch): f = fam(ch); return ("Bold" in f or "Black" in f) and "Italic" not in f
def italic_share(chars):
    cs = [c for c in chars if c["text"].strip()]
    return sum(1 for c in cs if "Italic" in fam(c)) / max(1, len(cs))

def col_lines(page, box, minsize=6.5):
    c = page.crop(box).filter(lambda o: o.get("object_type") != "char" or o.get("size", 9) >= minsize)
    out = []
    for ln in c.extract_text_lines(return_chars=True, x_tolerance=1.5, y_tolerance=2.5):
        t = ln["text"].strip()
        if not t: continue
        out.append({"t": t, "x": ln["x0"], "top": ln["top"], "bot": ln["bottom"], "ch": ln["chars"]})
    # v3 bullets: a lone "o" glyph sits just below the line it starts
    res = []
    for l in out:
        if l["t"] in ("o", "•", "◦") and res: res[-1]["bul"] = True; continue
        if re.match(r"^[o•]\s+\S", l["t"]) and l["ch"][0]["text"] in "o•": l["bul"] = True; l["t"] = l["t"][1:].strip()
        res.append(l)
    return res

def paras(lines, x0):
    ps, buf, last = [], "", None
    for l in lines:
        t = l["t"]
        brk = False
        if last is not None:
            gap = l["top"] - last["bot"]; lh = max(6, last["bot"] - last["top"])
            if l.get("bul") or t[:1] in "•": brk = True
            elif gap > lh * 0.8: brk = True
            elif l["x"] - x0 > 6 and re.search(r"[.:!?”\"]$", buf): brk = True
            elif re.match(r"^(Example|EXAMPLE|Exception|Design Note|Historical Note|Play Note|Drill Field Note|RSS Note|Note)\b.*:", t): brk = True
        if brk and buf: ps.append(buf); buf = ""
        if buf.endswith("-") and not buf.endswith(" -") and t[:1].islower(): buf = buf[:-1] + t
        else: buf = (buf + " " + t).strip() if buf else (("• " if l.get("bul") else "") + t)
        last = l
    if buf: ps.append(buf)
    return [p.replace("­", "").replace("ﬁ", "fi").replace("ﬂ", "fl") for p in ps if len(p) > 1]

SECS = []
XN = [0]
SUBHEAD = re.compile(r"^(General Information|Set ?Up\b.*|Reinforcements|Victory Conditions|Confederate Information|Union Information|Special Rules|Optional Rules|Historical Notes?)$")
def new_sec(n, t, p, book, y):
    s = {"n": n, "t": t.strip(" .:"), "p": p, "b": book, "x": [], "_y": y}
    SECS.append(s); return s

def run_book(pdf_path, book, prefix, columns, skip_pages=(), stop_titles=()):
    """columns(page_no, page) -> list of (box, kind) kind in rules|notes"""
    pdf = pdfplumber.open(pdf_path)
    cur = new_sec(prefix + "0" if prefix else "0", "Introduction", 1, book, 0) if True else None
    cur["n"] = (prefix + "Intro") if prefix else "Intro"
    seen = set()
    for pno, page in enumerate(pdf.pages, 1):
        if pno in skip_pages: continue
        H = page.height
        notes = []
        page_secs = []
        for box, kind in columns(pno, page):
            lines = [l for l in col_lines(page, box) if 40 < l["top"] < H - 38]
            if kind == "notes": notes.append((box, lines)); continue
            # split by headings
            chunk, cx0 = [], min([l["x"] for l in lines] or [box[0]])
            i = 0
            while i < len(lines):
                l = lines[i]; ch0 = next((c for c in l["ch"] if c["text"] not in "[ "), l["ch"][0]); m = NUM.match(l["t"])
                head = None
                if m and is_black(ch0) and m.group(1) not in seen:
                    title = m.group(2)
                    # big headings can wrap to a second line in the same font
                    while i + 1 < len(lines) and is_black(lines[i+1]["ch"][0]) and not NUM.match(lines[i+1]["t"]) and lines[i+1]["top"] - l["bot"] < 8 and len(title) < 40:
                        i += 1; title += " " + lines[i]["t"]
                    head = (m.group(1), title, "")
                elif m and is_bold(ch0) and (re.search(r"[a-z]\d?$", m.group(1)) or prefix) and m.group(1) not in seen:
                    # title = the run of bold characters (it may wrap onto the next line)
                    def boldlen(ln):
                        k = next((k for k, c in enumerate(ln["ch"]) if c["text"].strip() and not is_bold(c)), len(ln["ch"]))
                        nb = sum(1 for c in ln["ch"][:k] if c["text"].strip()); j = 0
                        while nb and j < len(ln["t"]):
                            if ln["t"][j].strip(): nb -= 1
                            j += 1
                        return j
                    j = boldlen(l); bold, rest = l["t"][:j], l["t"][j:].strip()
                    if not rest and i + 1 < len(lines) and is_bold(lines[i+1]["ch"][0]) and not NUM.match(lines[i+1]["t"]):
                        nx = lines[i+1]; j2 = boldlen(nx); bold += " " + nx["t"][:j2]; rest = nx["t"][j2:].strip(); i += 1
                    t = NUM.match(bold.strip()); t = t.group(2) if t else bold
                    if not prefix:
                        body = m.group(2); mm = re.match(r"^(.{2,90}?[.:!?])(\s+(.*))?$", body)
                        if mm: head = (m.group(1), mm.group(1), mm.group(3) or "")
                        else: head = (m.group(1), " ".join(body.split()[:7]) + "…", body)
                    else: head = (m.group(1), t.strip(" .:") or m.group(2)[:60], rest)
                if head and not (head[0].startswith("0") ):
                    if chunk: cur["x"] += paras(chunk, cx0); chunk = []
                    seen.add(head[0])
                    cur = new_sec(prefix + head[0], head[1], pno, book, l["top"]); page_secs.append((box[0], l["top"], cur))
                    if head[2]: chunk.append(dict(l, t=head[2], bul=False))
                elif stop_titles and is_black(ch0) and any(l["t"].startswith(s) for s in stop_titles):
                    if chunk: cur["x"] += paras(chunk, cx0); chunk = []
                    key = [s for s in stop_titles if l["t"].startswith(s)][0]
                    cur = new_sec(stop_titles[key], {"eristics Listing": "Full Weapons Characteristics Listing", "v2.0 Designer": "v2.0 Designer’s Notes", "v3.0 Designer": "v3.0 Designer’s Notes", "v3.0 Changes Crib": "v3.0 Changes Crib Sheet"}.get(key, key), pno, book, l["top"])
                elif prefix and is_black(ch0) and not m and len(l["t"]) > 3 and l["t"] not in ("Introduction", "Rules"):
                    title = l["t"]
                    while i + 1 < len(lines) and is_black(lines[i+1]["ch"][0]) and not NUM.match(lines[i+1]["t"]) and lines[i+1]["top"] - lines[i]["bot"] < 8:
                        i += 1; title += " " + lines[i]["t"]
                    if chunk: cur["x"] += paras(chunk, cx0); chunk = []
                    if SUBHEAD.match(title): cur["x"].append("§ " + title)
                    elif not cur["x"] and not re.search(r"X\d+$", cur["n"]) and len(cur["t"]) < 60 and not cur["t"].endswith("Rules"): cur["t"] += " " + title
                    elif title[:1].islower() and re.search(r"X\d+$", cur["n"]): cur["x"].append("§ " + title)
                    else: XN[0] += 1; cur = new_sec(prefix + "X" + str(XN[0]), title, pno, book, l["top"])
                elif prefix and italic_share(l["ch"]) > 0.6:
                    if chunk: cur["x"] += paras(chunk, cx0); chunk = []
                    nchunk = [l]
                    while i + 1 < len(lines) and italic_share(lines[i+1]["ch"]) > 0.6: i += 1; nchunk.append(lines[i])
                    cur.setdefault("nt", []).extend(paras(nchunk, cx0))
                else:
                    chunk.append(l)
                i += 1
            if chunk: cur["x"] += paras(chunk, cx0)
        # notes: attach each block to the section running beside it
        for box, lines in notes:
            if not lines: continue
            x0 = min(l["x"] for l in lines)
            for ptxt in paras(lines, x0):
                if re.match(r"^(The Gamers, Inc\.|LoB v3\.0 Series Rules|©)", ptxt): continue
                if len(ptxt) < 12: continue
                # locate: first line of this paragraph
                y = next((l["top"] for l in lines if ptxt.startswith(l["t"][:20]) or l["t"][:20] in ptxt[:40]), 0)
                tgt = None
                for (bx, ty, s) in page_secs:
                    if ty <= y + 4: tgt = s
                tgt = tgt or (SECS[SECS.index(page_secs[0][2]) - 1] if page_secs and SECS.index(page_secs[0][2]) > 0 and page_secs[0][1] > y else (page_secs[-1][2] if page_secs else cur))
                tgt.setdefault("nt", []).append(ptxt)
    return pdf

# ---------- Series rules v3.0 ----------
def v3cols(pno, page):
    W, H = page.width, page.height
    if pno == 1: return [((0, 0, W, H), "rules")]
    if pno >= 56: return [(b, "rules") for b, k in gapcols(pno, page)]
    return [((0, 0, 381, H), "rules"), ((381, 0, W, H), "notes")] if pno % 2 == 0 else [((227, 0, W, H), "rules"), ((0, 0, 227, H), "notes")]
STOP3 = {"eristics Listing": "WC", "Terms and Abbreviations": "TERMS", "v2.0 Designer": "DN2", "v3.0 Designer": "DN3", "v3.0 Changes Crib": "CRIB", "Index": "INDEX"}

# ---------- game rulebooks: find columns by whitespace ----------
CUTS = {"NBH": ((205, 373), (223, 391)), "LCV": ((230, 400), (243, 418)), "TTW": ((209, 388), (227, 402)), "NTB": ((206, 372), (222, 397))}
def fixcols(g):
    def f(pno, page):
        a, b = CUTS[g][pno % 2]; W, H = page.width, page.height
        return [((0, 0, a, H), "rules"), ((a, 0, b, H), "rules"), ((b, 0, W, H), "rules")]
    return f
def gapcols(pno, page):
    W, H = page.width, page.height
    occ = collections.Counter()
    for ch in page.chars:
        if ch.get("size", 9) < 6.5 or not (45 < ch["top"] < H - 40) or not ch["text"].strip(): continue
        for x in range(int(ch["x0"]), int(ch["x1"]) + 1): occ[x] += 1
    xs = [x for x in range(int(W)) if occ[x]]
    if not xs: return []
    cuts, run = [], None
    for x in range(xs[0], xs[-1]):
        if occ[x] == 0: run = run or x
        elif run:
            if x - run >= 7: cuts.append((run + x) / 2)
            run = None
    edges = [0] + cuts + [W]
    cols = [(edges[i], 0, edges[i+1], H) for i in range(len(edges) - 1)]
    out = []
    for b in cols:
        cs = [c for c in page.chars if b[0] <= c["x0"] < b[2] and 45 < c["top"] < H - 40 and c.get("size", 9) >= 6.5 and c["text"].strip()]
        if len(cs) < 15: continue
        kind = "notes" if italic_share(cs) > 0.6 else "rules"
        out.append((b, kind))
    return out
run_book(os.path.join(SRC, "LOBv3_Rules.pdf"), "s", "", v3cols, stop_titles=STOP3)
GAMES = [("NBH", "NBH_Rules.pdf"), ("LCV", "LCV_Rules.pdf"), ("TTW", "TTW_Rules.pdf"), ("NTB", "NTB_Rules.pdf")]
for g, f in GAMES:
    XN[0] = 0; run_book(os.path.join(SRC, f), g, g + " ", fixcols(g))

for s in SECS: s.pop("_y", None)
SECS = [s for s in SECS if s["x"] or s.get("nt") or True]
json.dump(SECS, open(OUT + ".json", "w"), ensure_ascii=False, indent=0)
open(OUT, "w").write("window.LB_RULES=" + json.dumps(SECS, ensure_ascii=False, separators=(",", ":")) + ";\n")
c = collections.Counter(s["b"] for s in SECS)
print(dict(c), sum(len(" ".join(s["x"] + s.get("nt", []))) for s in SECS) // 1024, "KB")
