/* Line of Battle Rules Assistant. Plain JS, no build step.
   Data: data/rules.js (LB_RULES: Series Rules v3.0 b:"s", game rulebooks b:"NBH"|"LCV"|"TTW"|"NTB"), data/docs.js (LB_DOCS errata and updates b:"doc", LB_ERR rule-level errata),
   data/charts.js (LB_CHARTS), data/books.js (LB_BOOKS page scans), data/sop.js (LB_SOP).
   app.js is assembled from tools/src/p*.js by tools/assemble.py. */
(function(){
"use strict";
var VERSION = "1.4.1";
var D = document, R = (window.LB_RULES || []).concat(window.LB_DOCS || []), CH = window.LB_CHARTS || [], SOP = window.LB_SOP || [], ER = window.LB_ERR || [], BOOKS = window.LB_BOOKS || {};
var BYN = {}; R.forEach(function(s, i){ s.i = i; BYN[s.n] = s; });
var CHB = {}; CH.forEach(function(c){ CHB[c.id] = c; });
var ERB = {}; ER.forEach(function(e){ (ERB[e.n] = ERB[e.n] || []).push(e); });
function $(id){ return D.getElementById(id); }
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]; }); }
var store = {
  get: function(k, d){ try{ var v = localStorage.getItem("lbra:" + k); return v == null ? d : JSON.parse(v); }catch(e){ return d; } },
  set: function(k, v){ try{ localStorage.setItem("lbra:" + k, JSON.stringify(v)); }catch(e){} }
};
function d6(){ var a = new Uint32Array(1); try{ crypto.getRandomValues(a); }catch(e){ a[0] = Math.floor(Math.random() * 4294967296); } return a[0] % 6 + 1; }
function num(v, d){ var n = parseFloat(v); return isFinite(n) ? n : (d || 0); }
function sgn(n){ return n > 0 ? "+" + n : n < 0 ? "−" + Math.abs(n) : "+0"; }
$("ver").textContent = "v" + VERSION;

/* ---------- rule tree: 9.0 > 9.1 > 9.1a; game sections carry a "LCV " prefix; X-numbered = unnumbered headings ---------- */
function splitN(n){ var m = /^([A-Z]{3} )?(.*)$/.exec(n); return [m[1] || "", m[2]]; }
function parentOf(n){
  var p = splitN(n), pre = p[0], c = p[1], m;
  if((m = /^(\d+)\.(\d+)[a-z]\d?$/.exec(c))){ if(BYN[pre + m[1] + "." + m[2]]) return pre + m[1] + "." + m[2]; if(BYN[pre + m[1] + ".0"]) return pre + m[1] + ".0"; return null; }
  if((m = /^(\d+)\.(\d+)$/.exec(c)) && m[2] !== "0" && BYN[pre + m[1] + ".0"]) return pre + m[1] + ".0";
  return null;
}
var KIDS = {}; R.forEach(function(s){ var p = parentOf(s.n); s.par = p; if(p) (KIDS[p] = KIDS[p] || []).push(s); });
function kids(n){ return KIDS[n] || []; }
function desc(n){ var out = []; (KIDS[n] || []).forEach(function(k){ out.push(k); out = out.concat(desc(k.n)); }); return out; }
function dispN(s){ var c = splitN(s.n)[1]; return /^(X\d+|Intro|ERR.*|CLAR.*|UPD.*|WC|TERMS|DN\d|CRIB|INDEX)$/.test(c) || s.b === "doc" ? "" : c; }
function label(s){ var d = dispN(s); return (s.b !== "s" && s.b !== "doc" ? s.b + " " : "") + (d ? d + " " : "") + s.t; }

/* ---------- which game, which optional rules ---------- */
var GAMES = [["NBH", "None but Heroes (Antietam, LoB #1)"], ["LCV", "Last Chance for Victory (Gettysburg, LoB #2)"], ["TTW", "To Take Washington (Monocacy & Ft. Stevens, LoB #3)"],
  ["NTB", "No Turning Back (The Wilderness, LoB #4)"], ["ANY", "Series rules only (any other LoB / RSS game)"]];
var GB = {}; GAMES.forEach(function(g){ GB[g[0]] = g; });
var GAME = store.get("game", "LCV"); if(!GB[GAME]) GAME = "LCV";
var NIGHT = store.get("night", false);
var OPTS = [["1.9", null, "Pre-Set Orders"], ["7.0h", null, "Backpedaling"], ["7.2", null, "Advanced Road Columns"], ["7.3", null, "Sound of the Guns"],
  ["NBH 3.9b", "NBH", "More Careful Marching (A.P. Hill)"], ["NBH 3.12", "NBH", "The “Stacked with Wrecked” Morale Modifier"],
  ["LCV 5.1", "LCV", "Major Union Variants"], ["LCV 5.2", "LCV", "Major Confederate Variants"], ["LCV 5.3", "LCV", "Minor Variants"], ["TTW 5.1", "TTW", "Optionals"]];
var OPT = store.get("opt", {});
function optKey(n){ for(var i = 0; i < OPTS.length; i++){ var r = OPTS[i][0]; if(n === r || n.indexOf(r) === 0 && /^[a-z.]/.test(n.slice(r.length))) return r; } return null; }
function gameOf(s){ return s.b === "doc" ? s.g : s.b === "s" ? null : s.b; }
function inPlay(n){ var s = BYN[n]; if(!s) return false; var g = gameOf(s); if(g && g !== GAME) return false; var k = optKey(n); if(k && !OPT[k]) return false; return true; }
function whyNot(n){ var s = BYN[n], g = s && gameOf(s), k = optKey(n);
  if(g && g !== GAME) return "it belongs to " + GB[g][1] + ", not " + gameText(); if(k && !OPT[k]) return "optional rule " + k + " is switched off"; return ""; }
function tagHtml(n){ var s = BYN[n]; if(!s) return ""; var k = optKey(n), g = gameOf(s);
  return (s.b === "doc" ? "<span class='tag'>Errata</span>" : "") + (k ? "<span class='tag opt'>Optional</span>" : "") + (g && s.b !== "doc" ? "<span class='tag adv'>" + g + "</span>" : g ? "<span class='tag adv'>" + g + "</span>" : ""); }
function myOpts(){ return OPTS.filter(function(o){ return !o[1] || o[1] === GAME; }); }
function optCount(){ return myOpts().filter(function(o){ return OPT[o[0]]; }).length; }
function gameText(){ return GB[GAME][1]; }
var MODEW = [];
function modeChanged(){ store.set("game", GAME); store.set("opt", OPT); store.set("night", NIGHT); drawOpts(); drawScSel(); MODEW.forEach(function(f){ try{ f(); }catch(e){} }); }
$("mGame").innerHTML = GAMES.map(function(g){ return "<option value='" + g[0] + "'" + (g[0] === GAME ? " selected" : "") + ">" + esc(g[1]) + "</option>"; }).join("");
$("mGame").onchange = function(){ GAME = this.value; modeChanged(); };
$("mNight").checked = NIGHT; $("mNight").onchange = function(){ NIGHT = this.checked; modeChanged(); };
var SCENS = {NBH: ["NBH 4.1","NBH 4.2","NBH 4.3","NBH 4.4","NBH 5.1","NBH 5.2","NBH 5.3","NBH 5.4"], LCV: ["LCV 2.0","LCV 6.0"],
  TTW: ["TTW 6.1","TTW 6.2","TTW 6.3","TTW 6.4","TTW 6.5","TTW 6.6","TTW 6.7","TTW 6.8","TTW 6.9","TTW 6.10","TTW 6.11","TTW 6.12"], NTB: ["NTB 6.1","NTB 6.2","NTB 6.3","NTB 6.4","NTB 6.5","NTB 6.6","NTB 6.7","NTB 6.8"]};
function drawOpts(){
  var m = myOpts();
  $("mOpt").textContent = optCount() + " optional rule" + (optCount() === 1 ? "" : "s");
  $("optG").innerHTML = "<div class='oh'>Optional rules for " + esc(gameText()) + ". Ticked rules count as in play for search, the rule viewer and Ask.</div>" + m.map(function(o){ var s = BYN[o[0]]; return "<label><input type='checkbox' data-opt='" + esc(o[0]) + "'" + (OPT[o[0]] ? " checked" : "") + "> <span>" + esc(o[0]) + " " + esc(s ? s.t : o[2]) + "</span></label>"; }).join("");
}
$("optG").addEventListener("change", function(e){ var k = e.target.dataset.opt; if(k){ OPT[k] = e.target.checked; modeChanged(); } });
D.addEventListener("click", function(e){ if(!e.target.closest("#optDD")) $("optDD").open = false; });
$("optDD").addEventListener("toggle", function(){ if(this.open){ var p = $("optG"); p.classList.remove("r"); if(this.getBoundingClientRect().left + Math.min(340, innerWidth * .86) > innerWidth - 8) p.classList.add("r"); } });
var CUST = window.LOB_CUST || {};
function drawScSel(){ var l = SCENS[GAME] || [], cur = store.get("scen_" + GAME, ""), cu = CUST[GAME] || [];
  $("scSel").innerHTML = l.length ? "<option value=''>None picked</option>" + l.map(function(n){ var s = BYN[n]; return "<option value='" + n + "'>" + esc(n.replace(/^\S+ /, "") + " " + (s ? s.t : "")) + "</option>"; }).join("") + cu.map(function(c){ return "<option value='" + c.id + "'>" + esc(c.t) + "</option>"; }).join("") : "<option value=''>Pick a game first</option>";
  $("scSel").disabled = !l.length; $("scSel").value = (l.indexOf(cur) >= 0 || cu.some(function(c){ return c.id === cur; })) ? cur : ""; }
$("scSel").onchange = function(){ store.set("scen_" + GAME, this.value); var cs = (CUST[GAME] || []).filter(function(c){ return c.id === this.value; }, this)[0];
  if(cs){ $("drawer").dataset.n = ""; $("drTitle").textContent = cs.t; $("drBody").innerHTML = "<div class='small muted' style='margin-bottom:6px'>Custom scenario, not in the rules booklets.</div><div style='white-space:pre-wrap'>" + esc(cs.x) + "</div>"; $("drBack").hidden = true; $("drawer").hidden = false; $("drBody").scrollTop = 0; }
  else if(this.value) openRule(this.value); };
drawOpts(); drawScSel();

/* ---------- rule refs ---------- */
function refA(n, lab){ var s = BYN[n]; return "<a class='ref" + (s ? "" : " dead") + "' data-r='" + esc(n) + "'>" + esc(lab || (s && s.b !== "s" ? (dispN(s) ? n : label(s)) : n)) + "</a>"; }
function chartA(id, lab){ var c = CHB[id]; if(!c) return ""; return "<a class='cref' data-c='" + esc(id) + "'>&#9638; " + esc(lab || c.t) + "</a>"; }
function refs(list){ return (list || []).map(function(n){ return refA(n); }).join(" "); }
/* Link rule numbers. Series text: 6.3, 4.2e, 13.0. Game text: only that game's own sections (game books cite older series numbering, so "LoB 9.6" is left alone). */
function linkText(t, pre){
  var h = esc(t);
  return h.replace(/(^|[^A-Za-z0-9.:\/\-–])(\d{1,2}\.\d{1,2}[a-z]?\d?)(?![\d:]|\.\d|\s?(?:lb|in\b|p\.m|a\.m))/g, function(m, b, n){
    return BYN[n] ? b + refA(n) : m; });
}
function linkFor(s, t){ var pre = s && s.b !== "s" && s.b !== "doc" ? s.b + " " : ""; if(s && s.b === "doc") pre = ""; return pre ? linkGame(t, pre) : linkText(t, ""); }
function linkGame(t, pre){ /* skip numbers right after "LoB" / "LoB rule" / "series" (old series numbering) */
  var h = esc(t);
  return h.replace(/(LoB(?:\s+v?\d\.\d)?\s+(?:rules?\s+|Rule\s+)?|[Ss]eries\s+(?:rules?\s+)?)?(^|[^A-Za-z0-9.:\/\-–])(\d{1,2}\.\d{1,2}[a-z]?\d?)(?![\d:]|\.\d)/g, function(m, lob, b, n){
    if(lob) return m; return BYN[pre + n] ? b + refA(pre + n, n) : m; });
}
function pageKey(s){ return s.pk || (s.b === "s" ? "v3-" + s.p : s.b.toLowerCase() + "-" + s.p); }
function pageLab(s){ return s.pk ? "Errata scan" : s.b === "s" ? "Series Rules p." + s.p : s.b + " rulebook p." + s.p; }
D.addEventListener("click", function(e){
  var a = e.target.closest("a.ref"); if(a && a.dataset.r){ e.preventDefault(); openRule(a.dataset.r); return; }
  var c = e.target.closest("a.cref,[data-c]"); if(c && c.dataset.c){ e.preventDefault(); openChart(c.dataset.c); return; }
  var pg = e.target.closest("[data-page]"); if(pg){ e.preventDefault(); openPage(pg.dataset.page); return; }
});

/* ---------- tabs ---------- */
var TABS = {}, built = {};
function show(tab){
  if(!$("p-" + tab)) tab = "turn";
  Array.prototype.forEach.call(D.querySelectorAll("#tabs button"), function(b){ b.setAttribute("aria-selected", b.dataset.tab === tab ? "true" : "false"); });
  Array.prototype.forEach.call(D.querySelectorAll(".panel"), function(p){ p.hidden = p.id !== "p-" + tab; });
  if(!built[tab] && TABS[tab]){ built[tab] = 1; TABS[tab]($("p-" + tab)); }
  store.set("tab", tab); window.scrollTo(0, 0);
}
$("tabs").addEventListener("click", function(e){ var b = e.target.closest("button"); if(b) show(b.dataset.tab); });

/* ---------- header dice + dice log ---------- */
var LOG = [];
function logRoll(what, val){ LOG.unshift({t: new Date().toLocaleTimeString([], {hour: "2-digit", minute: "2-digit", second: "2-digit"}), w: what, v: val}); LOG = LOG.slice(0, 80); var l = $("diceLog"); if(l) l.innerHTML = logHtml(); }
function logHtml(){ return LOG.length ? LOG.map(function(x){ return "<div><span class='muted'>" + x.t + "</span> &nbsp;" + esc(x.w) + ": <b>" + esc(x.v) + "</b></div>"; }).join("") : "<span class='muted'>No rolls yet.</span>"; }
function spin(el, v){ el.textContent = v; el.classList.remove("roll"); void el.offsetWidth; el.classList.add("roll"); }
$("hdrDie").addEventListener("click", function(){ var a = d6(), b = d6(); spin($("hdrDieVal"), a + b); logRoll("2d6", a + " + " + b + " = " + (a + b)); });

/* ---------- drawer: rule text ---------- */
var HIST = [];
function paraHtml(p, s){
  if(/^§ /.test(p)) return "<h4>" + esc(p.slice(2)) + "</h4>";
  var cls = /^(Example|EXAMPLE|Exception|Design Note|Designer'?s Note|Historical Note|Play Note|Drill Field Note|RSS Note|Note[:.]|Important)/.test(p) ? " class='ex'" : "";
  return "<p" + cls + ">" + linkFor(s, p) + "</p>";
}
function notesHtml(s){ return (s.nt || []).length ? "<div class='notes'><div class='small muted'>Notes and examples beside this rule</div>" + s.nt.map(function(p){ return "<p class='ex'>" + linkFor(s, p) + "</p>"; }).join("") + "</div>" : ""; }
function sectionHtml(s, deep){
  var h = "<div class='rt'>" + s.x.map(function(p){ return paraHtml(p, s); }).join("") + notesHtml(s);
  var ks = kids(s.n);
  if(ks.length){
    if(deep) ks.forEach(function(k){ h += "<div class='sub'><h4>" + refA(k.n, dispN(k) || k.t) + " " + (dispN(k) ? esc(k.t) : "") + (inPlay(k.n) ? "" : " <span class='tag'>not in play</span>") + "</h4>" + k.x.map(function(p){ return paraHtml(p, k); }).join("") + notesHtml(k) +
      (kids(k.n).length ? "<ul>" + kids(k.n).map(function(g){ return "<li>" + refA(g.n, dispN(g)) + " " + esc(g.t) + "</li>"; }).join("") + "</ul>" : "") + "</div>"; });
    else h += "<h4>Sections</h4><ul>" + ks.map(function(k){ return "<li>" + refA(k.n, dispN(k) || k.t) + " " + (dispN(k) ? esc(k.t) : "") + "</li>"; }).join("") + "</ul>";
  }
  return h + "</div>";
}
function chartsFor(n){ var c = splitN(n)[1]; if(BYN[n] && BYN[n].b !== "s") return []; return CH.filter(function(x){ return x.r.some(function(r){ return r === c || c.indexOf(r) === 0 && /^[a-z.]/.test(c.slice(r.length)); }); }); }
function openRule(n, noHist){
  var s = BYN[n]; if(!s) return;
  var cur = $("drawer").dataset.n; if(!noHist && cur && cur !== n && !$("drawer").hidden) HIST.push(cur);
  $("drawer").dataset.n = n; $("drTitle").textContent = label(s);
  var deep = kids(n).length <= 14;
  $("drBody").innerHTML = "<div class='row small' style='margin-bottom:6px'>" + (s.par ? "Up: " + refA(s.par, label(BYN[s.par])) : "") +
    " <a class='cref' data-page='" + pageKey(s) + "'>" + pageLab(s) + "</a>" + chartsFor(n).map(function(c){ return chartA(c.id); }).join("") + tagHtml(n) + "</div>" +
    (inPlay(n) ? "" : "<div class='banner'>Not in play: " + esc(whyNot(n)) + ".</div>") +
    (s.b !== "s" && s.b !== "doc" ? "<div class='small muted' style='margin-bottom:6px'>Game rules trump Series Rules (1.2). Series rule numbers quoted in this game book may be from an older edition.</div>" : "") +
    (ERB[splitN(n)[1]] && s.b === "s" ? ERB[splitN(n)[1]].map(function(e){ return "<div class='errbox'><b>" + esc(e.k) + "</b> " + refA("ERR v3", "errata list") + "<div>" + esc(e.x) + "</div></div>"; }).join("") : "") +
    sectionHtml(s, deep);
  $("drBack").hidden = !HIST.length; $("drawer").hidden = false; $("drBody").scrollTop = 0;
}
$("drClose").addEventListener("click", function(){ $("drawer").hidden = true; HIST = []; });
$("drBack").addEventListener("click", function(){ var n = HIST.pop(); if(n) openRule(n, true); });

/* ---------- floating image viewer (charts and page scans): drag, resize, zoom; scrolls vertically ---------- */
var V = {s: 1, book: null, idx: 0, fit: true, built: null};
function pad2(n){ return n < 10 ? "0" + n : "" + n; }
function bk(){ return BOOKS[V.book]; }
function vImgs(){ return V.book ? Array.prototype.slice.call($("vPages").children) : [$("vImg")]; }
function vNatW(){ if(V.book) return Math.max.apply(null, bk().pg.map(function(p){ return p[0]; })); var im = $("vImg"); return im.naturalWidth || 0; }
function vApply(){ var W = vNatW(); if(!W) return;
  if(V.book){ var b = bk(), w = Math.round(W * V.s); vImgs().forEach(function(im, i){ var p = b.pg[i]; im.style.width = w + "px"; im.style.height = Math.round(w * p[1] / p[0]) + "px"; }); }
  else { var im = $("vImg"); im.style.width = Math.round(im.naturalWidth * V.s) + "px"; im.style.height = "auto"; } }
/* fit to WIDTH, never the whole image: tall charts scroll vertically */
function vFitZ(){ var b = $("vBody"), W = vNatW(); return Math.min(V.book ? 2 : 1.6, (b.clientWidth - (V.book ? 12 : 4)) / W); }
function vFit(){ if(!vNatW()) return; var b = $("vBody"), top = V.book ? curPage() : null; V.s = vFitZ(); V.fit = true; vApply(); if(top) b.scrollTop = pageTop(top); }
function vZoom(f, cx, cy){ var b = $("vBody"); if(!vNatW()) return; V.fit = false;
  var px = cx == null ? b.clientWidth / 2 : cx, py = cy == null ? b.clientHeight / 2 : cy;
  var ux = (b.scrollLeft + px) / V.s, uy = (b.scrollTop + py) / V.s, ns = Math.max(.1, Math.min(8, V.s * f));
  V.s = ns; vApply(); b.scrollLeft = ux * ns - px; b.scrollTop = uy * ns - py; }
function vPlace(){ var w = $("viewer"); if(w.dataset.placed) return; var ww = Math.min(900, innerWidth - 16), hh = Math.min(Math.round(innerHeight * .76), innerHeight - 16);
  w.style.width = ww + "px"; w.style.height = hh + "px"; w.style.left = Math.max(8, (innerWidth - ww) / 2) + "px"; w.style.top = Math.max(8, (innerHeight - hh) / 4) + "px"; w.dataset.placed = 1; }
function vMode(pages){ $("vImg").hidden = pages; $("vPages").hidden = !pages; $("vBody").classList.toggle("pages", pages); $("vPrev").hidden = $("vNext").hidden = !pages; }
function vOpen(src, title, foot){ vPlace(); V.fit = true; V.book = null; vMode(false); var im = $("vImg"); im.onload = function(){ vFit(); $("vBody").scrollTop = 0; $("vBody").scrollLeft = 0; }; im.src = src; $("vTitle").textContent = title; $("vFoot").innerHTML = foot || ""; $("viewer").hidden = false; if(im.complete && im.naturalWidth) vFit(); }
function openChart(id){ var c = CHB[id]; if(!c) return; vOpen("charts/" + id + ".webp", c.t, (c.r.length ? "Rules: " + refs(c.r.filter(function(r){ return BYN[r]; })) : "") +
  (id === "weapons" ? " <span class='small'><b>v3.0 errata:</b> the Spencer Rifle (S) has range 4, not 3.</span>" : "") + " <span class='muted small'>Scroll for more. Ctrl+wheel or pinch to zoom.</span>"); }
function pageTop(i){ var k = $("vPages").children[i - 1]; return k ? k.offsetTop : 0; }
function curPage(){ var b = $("vBody"), t = b.scrollTop + 2, ks = $("vPages").children, i = 1; for(var j = 0; j < ks.length; j++){ if(ks[j].offsetTop <= t) i = j + 1; else break; } return i; }
function pageTitle(){ var b = bk(), p = b.pg[V.idx - 1]; $("vTitle").textContent = b.t + ": " + (p && p[2] ? p[2] + " " : "") + "(" + V.idx + " of " + b.pg.length + ")"; }
function openPage(key){ var m = /^(.+)-(\d+)$/.exec(key); if(!m || !BOOKS[m[1]]) return;
  vPlace(); var book = m[1], b = BOOKS[book], max = b.pg.length, pg = Math.max(1, Math.min(max, +m[2]));
  if(V.built !== book){ var h = ""; for(var i = 1; i <= max; i++) h += "<img loading='lazy' decoding='async' alt='" + esc(b.t + " " + i) + "' data-pg='" + i + "' src='pages/" + book + "-" + pad2(i) + ".webp'>"; $("vPages").innerHTML = h; V.built = book; }
  V.book = book; V.idx = pg; vMode(true); $("vFoot").innerHTML = "<span class='muted'>Scroll on through the whole book. Ctrl+wheel or pinch to zoom.</span>"; $("viewer").hidden = false;
  V.s = vFitZ(); V.fit = true; vApply(); pageTitle(); $("vBody").scrollLeft = 0; $("vBody").scrollTop = pageTop(pg); }
function gotoPage(d){ if(!V.book) return; V.idx = Math.max(1, Math.min(bk().pg.length, curPage() + d)); $("vBody").scrollTop = pageTop(V.idx); pageTitle(); }
$("vPrev").onclick = function(){ gotoPage(-1); }; $("vNext").onclick = function(){ gotoPage(1); };
$("vBody").addEventListener("scroll", function(){ if(!V.book) return; var i = curPage(); if(i !== V.idx){ V.idx = i; pageTitle(); } }, {passive: true});
$("vClose").onclick = function(){ $("viewer").hidden = true; $("vImg").removeAttribute("src"); };
$("vFit").onclick = vFit; $("vIn").onclick = function(){ vZoom(1.4); }; $("vOut").onclick = function(){ vZoom(1 / 1.4); };
$("vFoot").addEventListener("click", function(e){ if(e.target.closest("a.ref")) $("viewer").hidden = true; });
(function(){
  var b = $("vBody"), pts = {}, pan = null, pinch = null;
  b.addEventListener("wheel", function(e){ if(!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); var r = b.getBoundingClientRect(); vZoom(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - r.left, e.clientY - r.top); }, {passive: false});
  b.addEventListener("pointerdown", function(e){ pts[e.pointerId] = e; var p = Object.keys(pts).map(function(k){ return pts[k]; });
    if(p.length === 2){ pinch = Math.hypot(p[0].clientX - p[1].clientX, p[0].clientY - p[1].clientY); pan = null; return; }
    if(e.pointerType === "mouse"){ pan = {x: e.clientX, y: e.clientY, l: b.scrollLeft, t: b.scrollTop}; try{ b.setPointerCapture(e.pointerId); }catch(er){} b.style.cursor = "grabbing"; } });
  b.addEventListener("pointermove", function(e){ if(pts[e.pointerId]) pts[e.pointerId] = e; var p = Object.keys(pts).map(function(k){ return pts[k]; });
    if(pinch && p.length === 2){ var d = Math.hypot(p[0].clientX - p[1].clientX, p[0].clientY - p[1].clientY), r = b.getBoundingClientRect(); if(d > 0){ vZoom(d / pinch, (p[0].clientX + p[1].clientX) / 2 - r.left, (p[0].clientY + p[1].clientY) / 2 - r.top); pinch = d; } return; }
    if(pan){ b.scrollLeft = pan.l - (e.clientX - pan.x); b.scrollTop = pan.t - (e.clientY - pan.y); } });
  function up(e){ delete pts[e.pointerId]; if(Object.keys(pts).length < 2) pinch = null; pan = null; b.style.cursor = ""; }
  b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up);
  b.addEventListener("dblclick", function(e){ var r = b.getBoundingClientRect(); vZoom(2, e.clientX - r.left, e.clientY - r.top); });
  window.addEventListener("resize", function(){ if(!$("viewer").hidden && V.fit) vFit(); });
  if(window.ResizeObserver) new ResizeObserver(function(){ if(!$("viewer").hidden && V.fit) vFit(); }).observe(b);
  var w = $("viewer"), hd = w.querySelector(".vh"), dr = null, rs = null;
  hd.addEventListener("pointerdown", function(e){ if(e.target.closest("button,a")) return; dr = {x: e.clientX, y: e.clientY, l: w.offsetLeft, t: w.offsetTop}; try{ hd.setPointerCapture(e.pointerId); }catch(er){} });
  hd.addEventListener("pointermove", function(e){ if(!dr) return; w.style.left = Math.min(innerWidth - 80, Math.max(80 - w.offsetWidth, dr.l + e.clientX - dr.x)) + "px"; w.style.top = Math.min(innerHeight - 40, Math.max(0, dr.t + e.clientY - dr.y)) + "px"; });
  hd.addEventListener("pointerup", function(){ dr = null; }); hd.addEventListener("pointercancel", function(){ dr = null; });
  var g = $("vGrip");
  g.addEventListener("pointerdown", function(e){ e.stopPropagation(); rs = {x: e.clientX, y: e.clientY, w: w.offsetWidth, h: w.offsetHeight}; try{ g.setPointerCapture(e.pointerId); }catch(er){} });
  g.addEventListener("pointermove", function(e){ if(!rs) return; w.style.width = Math.max(240, rs.w + e.clientX - rs.x) + "px"; w.style.height = Math.max(170, rs.h + e.clientY - rs.y) + "px"; });
  g.addEventListener("pointerup", function(){ rs = null; }); g.addEventListener("pointercancel", function(){ rs = null; });
  D.addEventListener("keydown", function(e){ if(e.key === "Escape"){ if(!$("viewer").hidden) $("vClose").click(); else if(!$("drawer").hidden) $("drClose").click(); } });
})();
function confirmBox(msg){ try{ return window.confirm(msg); }catch(e){ return true; } }
function pillOut(ok, txt){ return "<span class='pill' style='font-size:.85rem;" + (ok === true ? "background:var(--good);color:#fff;border-color:var(--good)" : ok === false ? "background:var(--bad);color:#fff;border-color:var(--bad)" : "background:var(--warn);color:#fff;border-color:var(--warn)") + "'>" + txt + "</span>"; }
/* shared form helpers */
function sel(attrs, v, opts){ return "<select " + attrs + ">" + opts.map(function(o){ return "<option value='" + o[0] + "'" + (String(o[0]) === String(v) ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>"; }
function cb(attrs, on, lab){ return "<label class='chk'><input type='checkbox' " + attrs + (on ? " checked" : "") + "> " + lab + "</label>"; }
function nin(attrs, v, lab, mn, mx){ return "<label class='f'>" + lab + "<input type='number' " + attrs + (mn != null ? " min='" + mn + "'" : "") + (mx != null ? " max='" + mx + "'" : "") + " value='" + v + "'></label>"; }
function whyList(w){ return "<ul class='why'>" + w.map(function(x){ return "<li>" + x + "</li>"; }).join("") + "</ul>"; }
function rollBox(cls, head, code, sub){ return "<div class='result " + cls + "'><div class='small muted'>" + head + "</div><div class='code'>" + code + "</div>" + (sub ? "<div class='small'>" + sub + "</div>" : "") + "</div>"; }

/* =================== TURN TRACKER =================== */
function stepOK(x){ if(x.opt && !OPT[x.opt]) return false; return true; }
function hhmm(m){ m = ((m % 1440) + 1440) % 1440; var h = Math.floor(m / 60), mm = m % 60, ap = h < 12 ? "a.m." : "p.m."; var h12 = h % 12 || 12; return h12 + ":" + (mm < 10 ? "0" : "") + mm + " " + ap; }
TABS.turn = function(el){
  var st = store.get("turn", {gt: 1, t: 8 * 60, pt: 1, stage: 0, done: {}});
  function save(){ store.set("turn", st); }
  function render(){
    var S = SOP[st.stage], done = st.done[S.id] || [], mid = st.t % 1440 === 0;
    var h = "<div class='card'><div class='turnbar'><span class='big'>Turn " + st.gt + "</span><span class='big muted' style='font-weight:400'>" + hhmm(st.t) + "</span>" +
      "<button class='btn sm' id='gtMinus' title='Back one turn'>&minus;</button><button class='btn sm' id='gtPlus' title='Forward one turn'>+</button>" +
      "<label class='f' style='margin:0'>Clock<input type='time' id='clock' value='" + pad2(Math.floor(st.t % 1440 / 60)) + ":" + pad2(st.t % 60) + "' step='900'></label>" +
      "<span class='pill who'>" + (st.pt === 1 ? "First" : "Second") + " Player Turn</span><button class='btn sm' id='ptBtn'>Switch player turn</button>" +
      "<span class='spacer'></span><span class='small muted'>" + esc(gameText()) + (NIGHT ? " &middot; <b>Night</b>" : "") + "</span></div>" +
      "<p class='small muted' style='margin:6px 0 0'>Day turns are 15 minutes, Night turns 30 " + refA("1.4") + ". Tick <b>Night turn</b> at the top on Night turns: the calculators use it. " + (mid ? "<b>Midnight turn:</b> Midnight Orders and Rebuilding happen now." : "") + "</p>" +
      "<div class='rail'>" + SOP.map(function(s, i){ return "<button data-st='" + i + "' class='" + (i === st.stage ? "on" : i < st.stage ? "done" : "") + "'><b>" + s.n + "</b><span>" + esc(s.name.replace(/^Command Phase: /, "").replace(/, then Game Turn End$/, " / End")) + "</span></button>"; }).join("") + "</div></div>";
    h += "<div class='card'><h2>" + esc(S.name) + " " + refs(S.r) + "</h2>" + (S.c ? "<div>" + S.c.map(function(c){ return chartA(c); }).join("") + "</div>" : "") + "<ul class='steps'>";
    S.steps.forEach(function(x, i){
      if(!stepOK(x)) return;
      var ck = done.indexOf(i) >= 0;
      h += "<li class='" + (ck ? "chk " : "") + (x.opt ? "opt" : "") + (x.mid && !mid ? " off" : "") + "'><input type='checkbox' data-i='" + i + "'" + (ck ? " checked" : "") + " aria-label='done'><div><div class='st'>" +
        (x.opt ? "<span class='pill opt who'>optional " + x.opt + "</span>" : "") + (x.mid ? "<span class='pill who'>Midnight only</span>" : "") + linkText(x.t) + "</div><div class='tools'>" + refs(x.r) +
        (x.c || []).map(function(c){ return chartA(c); }).join("") +
        (x.calc ? " <button class='btn sm' data-go='" + x.calc + "'>" + {fire: "Fire / Closing / Opening Volley", morale: "Charge & Morale", command: "Command calculators"}[x.calc] + "</button>" : "") + "</div></div></li>";
    });
    h += "</ul><div class='row' style='margin-top:12px'><button class='btn' id='stPrev'" + (st.stage === 0 && st.gt === 1 && st.pt === 1 ? " disabled" : "") + ">&larr; Back</button><span class='spacer'></span>" +
      "<button class='btn primary' id='stNext'>" + (st.stage === SOP.length - 1 ? (st.pt === 1 ? "Second Player Turn &rarr;" : "End turn, start turn " + (st.gt + 1) + " &rarr;") : (st.stage === SOP.length - 2 && st.pt === 1 ? "End of First Player Turn &rarr;" : "Next: " + esc(SOP[st.stage + 1].name) + " &rarr;")) + "</button></div></div>";
    h += "<div class='card small muted'>Tick steps as you go; the tracker remembers where you are on this device. " + chartA("sop") + " <a class='cref' data-page='v3-7'>Sequence of Play in the Series Rules</a> <button class='btn sm' id='turnReset'>Reset tracker</button></div>";
    el.innerHTML = h;
  }
  function advance(){ st.gt++; st.t += NIGHT ? 30 : 15; st.pt = 1; st.stage = 0; st.done = {}; }
  el.addEventListener("click", function(e){
    var t = e.target.closest("button,input"); if(!t) return;
    if(t.dataset.st != null){ st.stage = +t.dataset.st; save(); render(); return; }
    if(t.id === "gtMinus"){ if(st.gt > 1){ st.gt--; st.t -= NIGHT ? 30 : 15; } save(); render(); return; }
    if(t.id === "gtPlus"){ advance(); save(); render(); return; }
    if(t.id === "ptBtn"){ st.pt = st.pt === 1 ? 2 : 1; st.stage = 0; st.done = {}; save(); render(); return; }
    if(t.id === "stNext"){
      if(st.stage < SOP.length - 1){ if(st.stage === SOP.length - 2 && st.pt === 1){ st.pt = 2; st.stage = 0; st.done = {}; } else st.stage++; }
      else { if(st.pt === 1){ st.pt = 2; st.stage = 0; st.done = {}; } else advance(); }
      save(); render(); window.scrollTo(0, 0); return; }
    if(t.id === "stPrev"){ if(st.stage > 0) st.stage--; else if(st.pt === 2){ st.pt = 1; st.stage = SOP.length - 2; } else if(st.gt > 1){ st.gt--; st.t -= NIGHT ? 30 : 15; st.pt = 2; st.stage = SOP.length - 1; } save(); render(); return; }
    if(t.id === "turnReset"){ if(confirmBox("Reset the turn tracker to turn 1?")){ st = {gt: 1, t: st.t, pt: 1, stage: 0, done: {}}; save(); render(); } return; }
    if(t.dataset.go){ show(t.dataset.go); return; }
    if(t.dataset.i != null && t.type === "checkbox"){ var S = SOP[st.stage], d = st.done[S.id] = st.done[S.id] || [], i = +t.dataset.i, k = d.indexOf(i); if(t.checked && k < 0) d.push(i); if(!t.checked && k >= 0) d.splice(k, 1); save(); t.closest("li").classList.toggle("chk", t.checked); }
  });
  el.addEventListener("change", function(e){ if(e.target.id === "clock"){ var m = /^(\d\d):(\d\d)/.exec(e.target.value); if(m){ st.t = +m[1] * 60 + +m[2]; save(); render(); } } });
  render(); MODEW.push(render);
};

/* =================== FIRE: Closing Roll, Combat Table, Opening Volley =================== */
/* Combat Table (9.3, 9.4): modified 2d6 <=4 "-", 5-6 M, >=7 1. Raw 9-12 uses the grid: columns DRM -4 or less .. +1 or more.
   suffix c = Deplete Canister (cyan), a = Deplete the Ammunition used (orange). */
var CGRID = {9: ["-", "M", "1", "1c", "1c", "1c"], 10: ["M", "1", "1c", "1c", "2a", "2a"], 11: ["1", "1a", "2a", "2a", "2a", "2a"], 12: ["1a", "1a", "2a", "2a", "2a", "3a"]};
var GCOLS = ["−4 or less", "−3", "−2", "−1", "+0", "+1 or more"];
/* MPs remaining (9.1e). Each list: [min MPs, DRM]; below the last = No Shot. Line 6 MA, Open Order 8 MA, Artillery 10 MA (limbered). */
var MPT = {line: [[6, 1], [4, 0], [3, -1], [2, -2]], oo: [[5, 0], [4, -1], [2, -2]], arty: [[7, 0], [5, -1], [3, -2]]};
var MPLAB = {line: "Line (6 MA)", oo: "Open Order (8 MA)", arty: "Artillery (10 MA limbered)"};
var WEAP = {B: [4, "br"], C: [3, "br"], CR: [4, "rep"], HR: [3, "rep"], M: [2, "bnb"], P: [1, ""], R: [4, ""], S: [4, "rep"], SC: [3, "rep"], SH: [1, "bnb"], SR: [5, "br"], T: [5, ""],
  H: [10, "dense"], hH: [12, "dense"], hR: [30, "normal"], L: [14, "normal"], MH: [10, "normal"], N: [16, "dense"], NG: [22, ""], AR: [30, "normal"], SG: [30, "normal"], W: [38, ""]};
var WDRM = {none: ["No weapon DRM", 0, 99], bnb: ["Buck ’n Ball (+1, max 1 hex)", 1, 1], br: ["Breechloader (+1, max 2 hexes)", 1, 2], rep: ["Repeater (+2, max 2 hexes)", 2, 2], normal: ["Normal Canister (+1, max 3 hexes)", 1, 3], dense: ["Dense Canister (+2, max 3 hexes)", 2, 3]};
function threshold(sp){ return sp >= 6 ? 3 : sp >= 4 ? 2 : 1; }
function spDrm(sp){ return sp >= 6 ? 0 : sp >= 4 ? -1 : sp >= 2 ? -2 : -3; }
function combatResult(raw, drm){
  if(raw >= 9){ var c = Math.max(-4, Math.min(1, drm)) + 4, v = CGRID[raw][c]; return {code: v.replace(/[ca]$/, ""), dep: /c$/.test(v) ? "c" : /a$/.test(v) ? "a" : "", grid: true, col: c}; }
  var m = raw + drm; return {code: m <= 4 ? "-" : m <= 6 ? "M" : "1", dep: "", grid: false, mod: m};
}
TABS.fire = function(el){
  var st = store.get("fire", null) || {cl: {top: "B", lmv: 0, rear: false, sh: false, start: false, can: false}, f: {kind: "line", mp: 6, sp: 6, dg: false, wr: false, no: false, ss: false, rng: 2, w: "none", wsp: 0, cbf: 0, rear: false, tdg: false, prot: false, tart: false},
    ov: {rng: "1", wild: false, big: false, tgreen: false, notfire: false, wr: false, can: false, small: false, green: false, arty: false}, roll: null, ovr: null, clr: null};
  function save(){ store.set("fire", st); }
  function form(){
    var f = st.f, c = st.cl, o = st.ov;
    var h = "<div class='grid'><div class='card'><h2>Closing Roll " + refA("7.1") + " " + chartA("closing-rolls", "chart") + "</h2>" +
      "<p class='small muted'>Needed to move adjacent to enemy Combat Units or to Charge, unless automatic " + refA("7.1b") + " or impossible " + refA("7.1a") + ". One die + DRM: 5 or more succeeds.</p><div class='row'>" +
      "<label class='f'>Moving Stack's top unit Morale" + sel("data-c='top'", c.top, [["A", "A (+3)"], ["B", "B (+2)"], ["C", "C (+1)"], ["D", "D or worse (+0)"]]) + "</label>" +
      nin("data-c='lmv' step='1'", c.lmv, "Leader Morale Value", 0, 4) + "</div><div class='row'>" +
      cb("data-c='rear'", c.rear, "Entering any enemy Rear hex (+1)") + cb("data-c='sh'", c.sh, "Shaken (−1)") +
      cb("data-c='start'", c.start, "Started its move adjacent to its Charge target OR in Breastworks (−3)") + cb("data-c='can'", c.can, "Entering the frontal hex of enemy Artillery with Canister (−1)") + "</div>" +
      "<div class='row'><button class='btn primary' id='rollCl'>Roll 1d6</button><label class='f'>or enter the die<input type='number' min='1' max='6' id='clDie' value='" + (st.clr || "") + "'></label></div><div id='clOut'></div></div>";
    h += "<div class='card'><h2>Opening Volley " + refA("9.2") + " " + chartA("opening-volley", "chart") + chartA("ov-triggers", "triggers") + "</h2>" +
      "<p class='small muted'>Inactive Player rolls one die. Firer needs range 3 or less, clear LOS through a Frontal hexside. Only one Opening Volley per Trigger hex at a time.</p><div class='row'>" +
      "<label class='f'>Range to the Trigger hex" + sel("data-o='rng'", o.rng, [["C", "Charge (+3)"], ["1", "1 hex (+2)"], ["2", "2 hexes (+1)"], ["3", "3 hexes (+0)"]]) + "</label></div>" +
      "<div class='small muted'>Triggering Stack</div><div class='row'>" + cb("data-o='wild'", o.wild, "In a Wilderness hex (+1)") + cb("data-o='big'", o.big, "8 SPs or more (+1)") + cb("data-o='tgreen'", o.tgreen, "Green (+1)") + cb("data-o='notfire'", o.notfire, "Triggered for Not Firing (+1)") + "</div>" +
      "<div class='small muted'>Firing Stack</div><div class='row'>" + cb("data-o='wr'", o.wr, "Wrecked (−1)") + cb("data-o='can'", o.can, "Artillery with Canister (+1)") + cb("data-o='arty'", o.arty, "Firer is Artillery") +
      cb("data-o='small'", o.small, "3 SPs or less (−1, ignored if Artillery)") + cb("data-o='green'", o.green, "Green (−2)") + "</div>" +
      "<div class='row'><button class='btn primary' id='rollOv'>Roll 1d6</button><label class='f'>or enter the die<input type='number' min='1' max='6' id='ovDie' value='" + (st.ovr || "") + "'></label></div><div id='ovOut'></div></div></div>";
    var wopts = Object.keys(WDRM).map(function(k){ return [k, WDRM[k][0]]; });
    h += "<div class='card'><h2>Fire Combat " + refA("9.3") + " " + chartA("combat-table", "Combat Table") + chartA("combat-modifiers", "modifiers") + chartA("weapons") + "</h2>" +
      "<p class='small muted'>Max 8 SPs fire out of one hex " + refA("9.1b") + "; adjacent enemy Stacks must be targeted first. All firing units are Finished and expend their MPs " + refA("9.1e") + ".</p>" +
      "<div class='grid'><div><h3>Firer</h3><div class='row'>" +
      "<label class='f'>Firer type" + sel("data-f='kind'", f.kind, [["line", "Line Infantry / dismounted Cavalry (6 MA)"], ["oo", "Open Order (8 MA)"], ["ss", "Sharpshooters (Open Order, 8 MA)"], ["arty", "Artillery (limbered MA 10)"]]) + "</label>" +
      nin("data-f='mp' step='1'", f.mp, "MPs remaining (fewest in the Stack)", 0, 10) + nin("data-f='sp' step='1'", f.sp, "Firing SPs", 1, 16) + "</div><div class='row'>" +
      cb("data-f='dg'", f.dg, "Firer is DG (halve SPs)") + cb("data-f='wr'", f.wr, "Wrecked") + cb("data-f='no'", f.no, "No Orders") + "</div>" +
      "<div class='row'><label class='f'>Weapon DRM (pick one)" + sel("data-f='w'", f.w, wopts) + "</label>" + nin("data-f='wsp' step='1'", f.wsp, "SPs of that weapon / canister firing", 0, 16) +
      (f.kind === "arty" ? nin("data-f='cbf' step='1'", f.cbf, "CBF level on the firing Artillery", 0, 2) : "") + "</div>" +
      "<p class='small muted'>Weapon codes: small arms B C SR Breechloader; CR HR S SC Repeater; M SH Buck ’n Ball. Artillery H hH N Dense canister; hR L MH R SG Normal; NG W none " + refA("4.2h") + ".</p></div>" +
      "<div><h3>Target</h3><div class='row'>" + nin("data-f='rng' step='1'", f.rng, "Range (hexes)", 1, 40) + "</div><div class='row'>" +
      cb("data-f='rear'", f.rear, "Firing into the Target's Rear (+2)") + cb("data-f='tdg'", f.tdg, "Target is DG (+1)") + cb("data-f='prot'", f.prot, "Protection (−1): Stone Wall, Rock Ledge, Sunken Road, Boulders, Breastworks, Open Order, or Target has 3 SPs or less") +
      cb("data-f='tart'", f.tart, "Target contains Unlimbered Artillery (CBF)") + "</div></div></div>" +
      "<div class='row' style='margin-top:10px'><button class='btn primary' id='rollF'>Roll 2d6 and resolve</button><label class='f'>or enter the two dice (total)<input type='number' min='2' max='12' id='fDie' value='" + (st.roll || "") + "'></label></div><div id='fOut'></div></div>";
    el.innerHTML = h; calc();
  }
  function calc(){ calcCl(); calcOv(); calcF(); }
  function calcCl(){
    var c = st.cl, w = [], d = 0, o = $("clOut"); if(!o) return;
    var top = {A: 3, B: 2, C: 1, D: 0}[c.top]; d += top; w.push("Top unit Morale " + c.top + ": " + sgn(top));
    if(num(c.lmv) >= 2){ d += 1; w.push("Leader Morale Value " + num(c.lmv) + " (2 or more): +1 (v3.0 errata to " + refA("7.1") + ")"); }
    if(c.rear){ d += 1; w.push("Entering an enemy Rear hex: +1"); } if(c.sh){ d -= 1; w.push("Shaken: −1"); }
    if(c.start){ d -= 3; w.push("Started adjacent to its Charge target or in Breastworks: −3 " + refA("5.0d")); } if(c.can){ d -= 1; w.push("Entering the frontal hex of Artillery with Canister: −1"); }
    var h = "<p><b>DRM " + sgn(d) + "</b>: needs a die of " + Math.max(1, 5 - d) + "+" + (5 - d <= 1 ? " (can't fail)" : 5 - d > 6 ? " (can't succeed)" : "") + ".</p>";
    if(st.clr){ var m = st.clr + d, ok = m >= 5; h += rollBox(ok ? "pass" : "fail", "Die " + st.clr + " " + sgn(d) + " = " + m, ok ? "Success" : "Failure", ok ? "The Stack enters the hex or launches the Charge." : "Apply " + refA("7.1c") + ". A failed Charge Closing Roll still triggers its Opening Volley, at range 1."); }
    o.innerHTML = h + whyList(w);
  }
  function calcOv(){
    var o = st.ov, w = [], d = 0, out = $("ovOut"); if(!out) return;
    var r = {C: 3, "1": 2, "2": 1, "3": 0}[o.rng]; d += r; w.push("Range " + (o.rng === "C" ? "Charge" : o.rng) + ": " + sgn(r));
    if(o.wild){ d++; w.push("Triggering Stack in Wilderness: +1"); } if(o.big){ d++; w.push("Triggering Stack 8+ SPs: +1"); } if(o.tgreen){ d++; w.push("Triggering Stack Green: +1"); } if(o.notfire){ d++; w.push("Triggered for Not Firing: +1"); }
    if(o.wr){ d--; w.push("Firer Wrecked: −1"); } if(o.can){ d++; w.push("Artillery with Canister: +1 (needs Canister available and a Frontal hexside)"); }
    if(o.small && !o.arty){ d--; w.push("Firer 3 SPs or less: −1"); } else if(o.small) w.push("3 SPs or less ignored for Artillery");
    if(o.green){ d -= 2; w.push("Firer Green: −2 " + refA("4.5")); }
    var h = "<p><b>DRM " + sgn(d) + "</b>. Modified 5 or less: none; 6-8: 1 SP; 9 or more: 2 SPs.</p>";
    if(st.ovr){ var m = st.ovr + d, l = m >= 9 ? 2 : m >= 6 ? 1 : 0;
      h += rollBox(l ? "pass" : "mid", "Die " + st.ovr + " " + sgn(d) + " = " + m, l ? l + " SP loss" : "No effect",
        l ? "The Triggering Stack's top unit takes it all (overflow to the next unit). Leader Loss check for each Leader in the Triggering Stack. <b>No Morale Check.</b> Opening Volleys never Deplete ammunition." : "No loss, no Leader Loss checks. Carry on with the Activity that triggered it."); }
    out.innerHTML = h + whyList(w);
  }
  function calcF(){
    var f = st.f, w = [], warn = [], d = 0, out = $("fOut"); if(!out) return;
    var sp = Math.max(0, Math.round(num(f.sp))), mpk = f.kind === "ss" ? "oo" : f.kind, rng = Math.max(1, Math.round(num(f.rng))), longR = f.kind === "arty" && rng >= 10;
    if(f.dg){ sp = Math.floor(sp / 2); w.push("DG firer: SPs halved, fractions dropped → " + sp + " " + refA("9.3")); }
    if(sp > 8){ warn.push("Only 8 SPs can fire out of one hex " + refA("9.1b") + ": using 8."); sp = 8; }
    if(sp < 1){ out.innerHTML = "<p class='muted'>No SPs left to fire.</p>"; return; }
    var spd = spDrm(sp); d += spd; w.push("Firing SPs " + sp + ": " + sgn(spd));
    /* MPs remaining */
    var mp = Math.floor(num(f.mp)), tab = MPT[mpk], md = null;
    for(var i = 0; i < tab.length; i++){ if(mp >= tab[i][0]){ md = tab[i][1]; break; } }
    if(md === null){ out.innerHTML = "<div class='banner'>No Shot: " + MPLAB[mpk] + " with " + mp + " MPs remaining can't fire " + refA("9.1e") + ".</div>"; return; }
    if(md === 1 && (f.wr || f.no)){ md = 0; w.push("Wrecked / No Orders units can't get the +1 for MPs remaining"); }
    if(longR) w.push("Range 10+: only Red DRMs apply (Firing SPs, Artillery range, Protection) " + refA("4.2i") + ". MPs, Target, Weapon and CBF DRMs are ignored.");
    else { d += md; w.push(MPLAB[mpk] + ", " + mp + " MPs remaining: " + sgn(md) + " " + refA("9.1e")); }
    /* range */
    var rd = 0;
    if(f.kind === "arty"){ rd = rng <= 5 ? 0 : rng <= 9 ? -1 : rng <= 13 ? -2 : -4; w.push("Artillery range " + rng + ": " + sgn(rd)); }
    else if(f.kind === "ss"){ rd = rng >= 3 ? -1 : 0; w.push("Sharpshooters at range " + rng + ": " + sgn(rd)); }
    else { rd = -(rng - 1); w.push("Small arms range " + rng + " (range − 1): " + sgn(rd)); }
    d += rd;
    if(!longR){
      if(f.rear){ d += 2; w.push("Target's Rear: +2"); } if(f.tdg){ d += 1; w.push("Target DG: +1"); }
      var W = WDRM[f.w];
      if(f.w !== "none"){
        var need = threshold(sp), have = Math.round(num(f.wsp)), can = /normal|dense/.test(f.w);
        if(can && f.kind !== "arty") warn.push("Canister is Artillery ammunition.");
        else if(!can && f.kind === "arty") warn.push("Buck ’n Ball, Breechloader and Repeater are small-arms DRMs.");
        else if(rng > W[2]) w.push(W[0] + ": out of its range, no DRM");
        else if(have < need) w.push(W[0] + ": only " + have + " SPs of it fire, Threshold for " + sp + " SPs is " + need + ", no DRM " + refA("9.3"));
        else { d += W[1]; w.push(W[0] + ": " + have + " SPs ≥ Threshold " + need + " → " + sgn(W[1]) + (can ? " " + refA("4.2h") : "")); }
      }
      if(f.kind === "arty" && num(f.cbf) > 0){ d -= num(f.cbf); w.push("CBF level " + num(f.cbf) + " on the firing Artillery: −" + num(f.cbf) + " " + refA("4.2l")); }
    }
    if(f.prot){ d -= 1; w.push("Protection: −1 (once, however many apply) " + refA("9.1f")); }
    var h = (warn.length ? "<div class='banner'>" + warn.join("<br>") + "</div>" : "") + "<div class='row' style='margin-top:8px'><span class='big'>DRM " + sgn(d) + "</span><span class='small muted'>Modified 4 or less: no effect; 5-6: M; 7+: 1. A raw roll of 9+ uses the grid.</span></div>";
    h += "<div class='tw' style='margin-top:8px'><table><tr><th>Raw</th>" + GCOLS.map(function(c, i){ return "<th class='" + (Math.max(-4, Math.min(1, d)) + 4 === i ? "colhit" : "") + "'>" + c + "</th>"; }).join("") + "</tr>" +
      [9, 10, 11, 12].map(function(r){ return "<tr class='" + (st.roll === r ? "rowhit" : "") + "'><td>" + r + "</td>" + CGRID[r].map(function(v, i){ return "<td class='" + (Math.max(-4, Math.min(1, d)) + 4 === i ? "colhit " : "") + (/c$/.test(v) ? "cyan" : /a$/.test(v) ? "orng" : "") + "'>" + v.replace(/[ca]$/, "") + "</td>"; }).join("") + "</tr>"; }).join("") +
      "</table></div><p class='small muted'>Blue cell: Deplete Canister (if Canister fired). Orange cell: Deplete the Ammunition used, one firing Battery " + refA("4.3b") + ".</p>";
    if(st.roll){
      var r = combatResult(st.roll, d), notes = [], code = r.code;
      h += rollBox(code === "-" ? "mid" : "pass", (r.grid ? "Raw " + st.roll + " (9+): grid column " + GCOLS[r.col] : "Dice " + st.roll + " " + sgn(d) + " = " + r.mod), code === "-" ? "No effect" : code === "M" ? "M: Morale Check" : code + " SP loss",
        code === "-" ? "" : (code === "M" ? "Target makes a Morale Check " + refA("10.1") + "." : "Remove " + code + " SP" + (code === "1" ? "" : "s") + " (top unit takes the first loss, one each before any takes two " + refA("9.4a") + "). Leader Loss check for each Leader in the hex " + refA("4.1a") + ", then a Morale Check " + refA("10.1") + "."));
      if(r.dep === "c" && /normal|dense/.test(f.w) && f.kind === "arty") notes.push("<b>Deplete Canister</b>: one firing Battery's Canister is used up " + refA("4.3b") + ".");
      if(r.dep === "a" && f.kind === "arty") notes.push("<b>Deplete the Ammunition used</b> (" + (/normal|dense/.test(f.w) ? "Canister" : "Shell") + "): one firing Battery " + refA("4.3b") + ".");
      if(r.dep && f.kind !== "arty") notes.push("Depletion cells only matter for Artillery fire.");
      if(code !== "-" && f.tart) notes.push("Target contains Unlimbered Artillery: raise its hex's CBF marker one level (max 2) " + refA("4.2l") + ".");
      if(code !== "-" && f.kind === "arty" && rng >= 5) notes.push("Danger Close: a loss from an Artillery shot at range 5+ also hits each friendly Stack adjacent to the Target " + refA("4.2j") + " " + chartA("danger-close", "chart") + ".");
      if(code !== "-" && code !== "M") notes.push("Leader Loss uses the Normal column; +1 if the firer contains Sharpshooters " + chartA("leader-loss", "Leader Loss") + ". " + "<button class='btn sm' data-go='morale'>Morale & Leader Loss calculators</button>");
      else if(code === "M") notes.push("<button class='btn sm' data-go='morale'>Morale Check calculator</button>");
      if(notes.length) h += whyList(notes);
    }
    h += "<h3>How it was worked out</h3>" + whyList(w);
    out.innerHTML = h;
  }
  el.addEventListener("input", function(e){
    var t = e.target, v = t.type === "checkbox" ? t.checked : t.type === "number" ? (t.value === "" ? "" : num(t.value)) : t.value;
    if(t.dataset.c){ st.cl[t.dataset.c] = v; }
    else if(t.dataset.o){ st.ov[t.dataset.o] = v; }
    else if(t.dataset.f){ st.f[t.dataset.f] = v; if(t.dataset.f === "kind"){ save(); form(); return; } }
    else if(t.id === "clDie"){ var n = Math.round(num(t.value)); st.clr = n >= 1 && n <= 6 ? n : null; }
    else if(t.id === "ovDie"){ var n2 = Math.round(num(t.value)); st.ovr = n2 >= 1 && n2 <= 6 ? n2 : null; }
    else if(t.id === "fDie"){ var n3 = Math.round(num(t.value)); st.roll = n3 >= 2 && n3 <= 12 ? n3 : null; }
    save(); calc();
  });
  el.addEventListener("click", function(e){
    var t = e.target.closest("button"); if(!t) return;
    if(t.id === "rollCl"){ st.clr = d6(); $("clDie").value = st.clr; spin($("hdrDieVal"), st.clr); logRoll("Closing Roll", st.clr); save(); calcCl(); }
    else if(t.id === "rollOv"){ st.ovr = d6(); $("ovDie").value = st.ovr; spin($("hdrDieVal"), st.ovr); logRoll("Opening Volley", st.ovr); save(); calcOv(); }
    else if(t.id === "rollF"){ var a = d6(), b = d6(); st.roll = a + b; $("fDie").value = st.roll; spin($("hdrDieVal"), st.roll); logRoll("Combat Table", a + " + " + b + " = " + st.roll); save(); calcF(); }
    else if(t.dataset.go) show(t.dataset.go);
  });
  form();
};

/* =================== CHARGE & MORALE =================== */
var MSTATES = [["N", "Normal"], ["BL", "Blood Lust"], ["Sh", "Shaken"], ["DG", "Disorganized"], ["R", "Routed"]];
/* Additive Morale (10.2): ADD[current][new] ; new "T" = Town hex (1.6b) */
var ADD = {BL: {BL: "BL", N: "BL", Sh: "BL", DG: "BL", R: "BL", T: "DG"}, N: {BL: "BL", N: "N", Sh: "Sh", DG: "DG", R: "R", T: "DG"}, Sh: {BL: "BL", N: "Sh", Sh: "Sh", DG: "DG", R: "R", T: "DG"},
  DG: {BL: "N", N: "DG", Sh: "DG", DG: "R", R: "R", T: "DG"}, R: {BL: "Sh", N: "R", Sh: "R", DG: "R", R: "R", T: "R"}};
var MSN = {BL: "Blood Lust", N: "Normal", Sh: "Shaken", DG: "Disorganized", R: "Routed"};
var LLCOL = [["norm", "Normal (fire / Opening Volley loss)"], ["cap", "Capture"], ["cdef", "Charge: Defender"], ["catt", "Charge: Attacker"]];
function leaderLoss(col, m){ /* returns No Effect | Captured | Wounded | Killed */
  var T = {norm: [10, null, 11], cap: [8, 10, 11], cdef: [9, null, 10], catt: [7, null, 8]}[col];
  if(m <= T[0]) return "No Effect"; if(T[1] && m <= T[1]) return "Captured"; if(m <= T[2]) return "Wounded"; return "Killed";
}
TABS.morale = function(el){
  var st = store.get("morale", null) || {m: {top: "B", lmv: 0, cur: "N", shdg: false, wr: false, rear: false, cl: false, no: false, art: false, cav: false, slope: false, prot: false, long: false, adj: true, town: false, swr: false,
    charge: false, asp: 6, dsp: 4, abl: false, almv: 0}, roll: null, ll: {col: "norm", ss: false, roll: null}, rr: {lmv: 0, roll: null}, ch: {asp: 6, fbw: false}};
  function save(){ store.set("morale", st); }
  function form(){
    var m = st.m;
    var h = "<div class='card'><h2>Charge " + refA("11.0") + " " + chartA("charge-sequence") + "</h2><p class='small muted'>Only Line Infantry or Mounted Cavalry, stacked together since the start of the Phase, in CR, Center Front aimed at the Target, and not Finished " + refA("11.2") + ". Sequence " + refA("11.1") +
      ": declare → Closing Roll → Opening Volley (Inactive Player) → attacker Leader Loss if hit → Target loss → Target Morale Check with Charge Modifiers → results " + refA("11.3") + ".</p><div class='row'>" +
      nin("data-ch='asp' step='1'", st.ch.asp, "Charging SPs left after the Opening Volley", 0, 16) + cb("data-ch='fbw'", st.ch.fbw, "Target behind a Frontal Breastworks hexside") + "<span id='chOut'></span></div>" +
      "<p class='small muted'>Closing Roll and Opening Volley calculators are on the <a href='#' data-go='fire'>Fire tab</a>.</p></div>";
    h += "<div class='card'><h2>Morale Check " + refA("10.1") + " " + chartA("morale-table") + chartA("morale-modifiers", "modifiers") + chartA("additive-morale") + "</h2>" +
      "<div class='grid'><div><h3>Target Stack</h3><div class='row'>" +
      "<label class='f'>Top Combat Unit Morale Rating" + sel("data-m='top'", m.top, [["A", "A (+0)"], ["B", "B (+1)"], ["C", "C (+2)"], ["D", "D (+4)"], ["E", "E (+5)"], ["F", "F (+6)"]]) + "</label>" +
      nin("data-m='lmv' step='1'", m.lmv, "Leader Morale Value (one Leader, with own unit in the Stack)", 0, 4) +
      "<label class='f'>Current Morale State" + sel("data-m='cur'", m.cur, MSTATES) + "</label></div><div class='row'>" +
      cb("data-m='wr'", m.wr, "Wrecked (+3)") + cb("data-m='rear'", m.rear, "Fired on / Charged through its Rear (+2)") + cb("data-m='cl'", m.cl, "Cowardly Legs (+1)") + cb("data-m='no'", m.no, "No Orders (+1)") +
      cb("data-m='art'", m.art, "Artillery (+1)") + cb("data-m='cav'", m.cav, "Cavalry (+1)") + cb("data-m='town'", m.town, "In a Town hex " + "(1.6b)") +
      (BYN["NBH 3.12"] && GAME === "NBH" && OPT["NBH 3.12"] ? cb("data-m='swr'", m.swr, "Stacked with Wrecked (NBH 3.12)") : "") + "</div>" +
      "<p class='small muted'>Shaken / DG +1 comes from the current state above. Night " + (NIGHT ? "is <b>on</b> (+3)" : "is off") + " (header switch). Artillery/Cavalry +1 apply even if Dismounted or Unlimbered provided the firer is Small Arms.</p></div>" +
      "<div><h3>Situation</h3><div class='row'>" +
      cb("data-m='slope'", m.slope, "Slope (firer lower than Target) and/or Breastworks (−2)") + cb("data-m='prot'", m.prot, "Protection: Stone Wall, Rock Ledge, Sunken Road, Boulder (−1)") +
      cb("data-m='long'", m.long, "Fire at range 10 or more (only Red DRMs)") + cb("data-m='adj'", m.adj, "Target adjacent to the Firer / Charger (BL possible)") + "</div>" +
      "<div class='row'>" + cb("data-m='charge'", m.charge, "<b>This is a Charge</b> (add Charge Modifiers " + refA("11.3b") + ")") + "</div>" +
      (m.charge ? "<div class='row'>" + nin("data-m='asp' step='1'", m.asp, "Attacker SPs able to fire", 0, 16) + nin("data-m='dsp' step='1'", m.dsp, "Defender SPs able to fire", 0, 16) +
        cb("data-m='abl'", m.abl, "Attacker is Blood Lusted (+1)") + nin("data-m='almv' step='1'", m.almv, "Attacking Leader Morale Value (+#)", 0, 4) + "</div><p class='small muted'>Count SPs capable of firing after the Opening Volley and automatic loss, ignoring the 8 SP firing limit.</p>" : "") +
      "</div></div><div class='row' style='margin-top:10px'><button class='btn primary' id='rollM'>Roll 2d6</button><label class='f'>or enter the two dice (total)<input type='number' min='2' max='12' id='mDie' value='" + (st.roll || "") + "'></label></div><div id='mOut'></div></div>";
    h += "<div class='grid'><div class='card'><h2>Leader Loss " + refA("4.1a") + " " + chartA("leader-loss", "chart") + "</h2><p class='small muted'>Roll once per Leader in a Stack that took an SP loss (Combat Table, Opening Volley or Charge), before the Morale Check.</p><div class='row'>" +
      "<label class='f'>Column" + sel("data-l='col'", st.ll.col, LLCOL) + "</label>" + cb("data-l='ss'", st.ll.ss, "Firer contains Sharpshooter(s) (+1)") + "</div>" +
      "<div class='row'><button class='btn primary' id='rollL'>Roll 2d6</button><label class='f'>or enter<input type='number' min='2' max='12' id='lDie' value='" + (st.ll.roll || "") + "'></label></div><div id='lOut'></div></div>" +
      "<div class='card'><h2>Rally: Routed Stacks " + refA("12.1") + " " + chartA("routed-roll", "chart") + "</h2><p class='small muted'>Rally Phase step 3: one die + the Morale Value of one Leader in the hex. 5 or more: becomes DG (set Facing and Formation).</p><div class='row'>" +
      nin("data-r='lmv' step='1'", st.rr.lmv, "Leader Morale Value", 0, 4) + "<button class='btn primary' id='rollR'>Roll 1d6</button><label class='f'>or enter<input type='number' min='1' max='6' id='rDie' value='" + (st.rr.roll || "") + "'></label></div><div id='rOut'></div></div></div>";
    el.innerHTML = h; calc();
  }
  function chargeDrm(m, w){
    var a = num(m.asp), d = num(m.dsp), diff = a - d, v;
    if(diff >= 0){ v = diff >= 3 ? 2 : 1; w.push("Charge: attacker " + a + " SPs vs defender " + d + " (" + (diff >= 5 ? "lots bigger" : diff >= 3 ? "bigger" : "about the same") + ", attacker side): " + sgn(v)); }
    else { v = -diff >= 5 ? -2 : -diff >= 3 ? -1 : 0; w.push("Charge: defender " + d + " SPs vs attacker " + a + " (" + (-diff >= 5 ? "lots bigger" : -diff >= 3 ? "bigger" : "about the same") + ", defender side): " + sgn(v)); }
    if(m.abl){ v += 1; w.push("Attacker Blood Lusted: +1"); }
    if(num(m.almv)){ v += num(m.almv); w.push("Attacking Leader Morale Value: +" + num(m.almv)); }
    return v;
  }
  function calc(){ calcCh(); calcM(); calcL(); calcR(); }
  function calcCh(){ var o = $("chOut"); if(!o) return; var a = num(st.ch.asp);
    o.innerHTML = a >= 4 && !st.ch.fbw ? pillOut(true, "Target loses 1 SP and checks Leaders on the Charge: Defender column") : pillOut(null, "No Target loss and no Leader Loss checks" + (st.ch.fbw ? " (frontal Breastworks)" : " (3 SPs or less)")) + " "; }
  function calcM(){
    var m = st.m, w = [], d = 0, out = $("mOut"); if(!out) return; var red = m.long;
    var top = {A: 0, B: 1, C: 2, D: 4, E: 5, F: 6}[m.top]; d += top; w.push("Top unit Morale " + m.top + ": " + sgn(top));
    if(num(m.lmv)){ d -= num(m.lmv); w.push("Leader Morale Value: −" + num(m.lmv) + " (ignored when checking for Blood Lust)"); }
    if(!red){
      if(m.cur === "Sh" || m.cur === "DG"){ d += 1; w.push(MSN[m.cur] + ": +1"); }
      if(m.wr){ d += 3; w.push("Wrecked: +3"); } if(m.rear){ d += 2; w.push("Rear: +2"); } if(m.cl){ d += 1; w.push("Cowardly Legs: +1"); } if(m.no){ d += 1; w.push("No Orders: +1"); }
      if(NIGHT){ d += 3; w.push("Night: +3"); } if(m.art){ d += 1; w.push("Artillery: +1"); } if(m.cav){ d += 1; w.push("Cavalry: +1"); }
      if(m.swr && GAME === "NBH" && OPT["NBH 3.12"]) w.push("Stacked with Wrecked (NBH 3.12): add the modifier that rule gives " + refA("NBH 3.12", "NBH 3.12"));
    } else w.push("Range 10+: only Red DRMs (Morale Rating, Leader Morale Value, Slope/Breastworks, Protection) " + refA("4.2i"));
    if(m.slope){ d -= 2; w.push("Slope and/or Breastworks: −2"); } if(m.prot){ d -= 1; w.push("Protection: −1"); }
    if(m.charge){ d += chargeDrm(m, w); }
    var h = "<div class='row' style='margin-top:8px'><span class='big'>DRM " + sgn(d) + "</span><span class='small muted'>2d6 + DRM: 4 or less BL (only if adjacent) · 5-9 no effect · 10-11 Sh, retreat 1, c · 12-14 DG, retreat 3, c · 15+ R, retreat 6, lose 2, c</span></div>";
    if(st.roll){
      var t = st.roll + d, res, b = 0, L = 0, c = false, ns = null;
      if(t <= 4){ if(m.adj){ ns = "BL"; res = "BL: Blood Lust"; } else res = "No effect (BL only when adjacent to the Firer/Charger)"; }
      else if(t <= 9) res = "No effect";
      else if(t <= 11){ ns = "Sh"; b = 1; c = true; res = "Sh b1 c"; }
      else if(t <= 14){ ns = "DG"; b = 3; c = true; res = "DG b3 c"; }
      else { ns = "R"; b = 6; L = 2; c = true; res = "R b6 L2 c"; }
      var fin = ns ? ADD[m.cur][ns] : m.cur; if(m.town && fin !== "R" && (ns === "BL" || ns === "N" || ns === "Sh" || ns === "DG" || !ns)) { /* Town column applies to Stacks in Towns that change state */ }
      var townFin = m.town ? ADD[fin] && fin !== "R" ? ADD[m.cur].T : fin : fin;
      var notes = [];
      if(ns) notes.push("Additive Morale: current " + MSN[m.cur] + " + new " + MSN[ns] + " → <b>" + MSN[fin] + "</b> " + refA("10.2") + ".");
      if(m.town && ns) notes.push("In a Town hex, check the Town column of the Additive Morale chart (" + MSN[m.cur] + " → " + MSN[ADD[m.cur].T] + ") " + refA("1.6b") + ".");
      if(b) notes.push("Retreat " + b + " hex" + (b > 1 ? "es" : "") + " " + refA("10.3") + "; losses are taken <b>after</b> retreating. Retreating into an EZOC: lose 1 SP per Stack per EZOC hex entered " + refA("6.4a") + ".");
      if(L) notes.push("Lose " + L + " SPs.");
      if(c) notes.push("Place a Cowardly Legs marker in the vacated hex " + refA("10.4") + ".");
      if(m.charge && ns && /Sh|DG|R/.test(ns)) notes.push("Charge results: attacker may advance into the vacated hex and Charge again " + refA("11.3c") + ".");
      if(m.charge && (!ns || ns === "BL")) notes.push("Defender Stands Firm: the Charging Stack is Finished " + refA("11.4d") + ".");
      h += rollBox(ns === "R" || ns === "DG" ? "fail" : ns === "Sh" ? "mid" : "pass", "Dice " + st.roll + " " + sgn(d) + " = " + t, res, "") + whyList(notes);
      void townFin;
    }
    out.innerHTML = h + "<h3>How it was worked out</h3>" + whyList(w);
  }
  function calcL(){ var o = $("lOut"); if(!o) return; var l = st.ll, dm = l.ss ? 1 : 0;
    var h = "<p class='small'>Normal: 2-10 none, 11 W, 12 K · Capture: 2-8 none, 9-10 Captured, 11 W, 12 K · Charge Defender: 2-9 none, 10 W, 11-12 K · Charge Attacker: 2-7 none, 8 W, 9-12 K." + (NIGHT ? "" : "") + "</p>";
    if(l.roll){ var m = l.roll + dm, r = leaderLoss(l.col, m);
      h += rollBox(r === "No Effect" ? "pass" : "fail", "Dice " + l.roll + (dm ? " +1" : "") + " = " + m, r, r === "No Effect" ? (l.col === "cap" ? "Place the Leader in any hex with his own units." : "") : "Remove the Leader; promote per " + refA("4.1b") + " and run any Ending Order steps " + refA("13.6") + "."); }
    o.innerHTML = h; }
  function calcR(){ var o = $("rOut"); if(!o) return; var r = st.rr; if(!r.roll){ o.innerHTML = ""; return; } var t = r.roll + num(r.lmv), ok = t >= 5;
    o.innerHTML = rollBox(ok ? "pass" : "fail", "Die " + r.roll + " + " + num(r.lmv) + " = " + t, ok ? "Rallies to DG" : "Stays Routed", ok ? "Set its Facing and Formation as desired." : "Within 5 hexes of enemy Combat Units: retreat until at least 6 hexes away (step 4)."); }
  el.addEventListener("input", function(e){
    var t = e.target, v = t.type === "checkbox" ? t.checked : t.type === "number" ? (t.value === "" ? "" : num(t.value)) : t.value;
    if(t.dataset.m){ st.m[t.dataset.m] = v; if(t.dataset.m === "charge"){ save(); form(); return; } }
    else if(t.dataset.l){ st.ll[t.dataset.l] = v; }
    else if(t.dataset.r){ st.rr[t.dataset.r] = v; }
    else if(t.dataset.ch){ st.ch[t.dataset.ch] = v; }
    else if(t.id === "mDie"){ var n = Math.round(num(t.value)); st.roll = n >= 2 && n <= 12 ? n : null; }
    else if(t.id === "lDie"){ var n2 = Math.round(num(t.value)); st.ll.roll = n2 >= 2 && n2 <= 12 ? n2 : null; }
    else if(t.id === "rDie"){ var n3 = Math.round(num(t.value)); st.rr.roll = n3 >= 1 && n3 <= 6 ? n3 : null; }
    save(); calc();
  });
  el.addEventListener("click", function(e){
    var g = e.target.closest("[data-go]"); if(g){ e.preventDefault(); show(g.dataset.go); return; }
    var t = e.target.closest("button"); if(!t) return;
    if(t.id === "rollM"){ var a = d6(), b = d6(); st.roll = a + b; $("mDie").value = st.roll; spin($("hdrDieVal"), st.roll); logRoll("Morale Check", a + " + " + b + " = " + st.roll); save(); calcM(); }
    else if(t.id === "rollL"){ var a2 = d6(), b2 = d6(); st.ll.roll = a2 + b2; $("lDie").value = st.ll.roll; spin($("hdrDieVal"), st.ll.roll); logRoll("Leader Loss", a2 + " + " + b2 + " = " + st.ll.roll); save(); calcL(); }
    else if(t.id === "rollR"){ st.rr.roll = d6(); $("rDie").value = st.rr.roll; spin($("hdrDieVal"), st.rr.roll); logRoll("Routed rally", st.rr.roll); save(); calcR(); }
  });
  form(); MODEW.push(form);
};

/* =================== COMMAND =================== */
var AWARE = [["1", "On Fire (1 turn)"], ["2", "Normal (2 turns)"], ["4", "Not so Sure (4 turns)"], ["8", "Comatose (8 turns)"]];
TABS.command = function(el){
  var st = store.get("command", null) || {cr: {cv: 2, why: "accept", roll: null}, od: {mp: 20, army: true, aw: "2", init: false}, fs: {lost: false, res: false, cv: "o", mv: "o", base: null, fail: null},
    rc: {state: "none", cv: 2, base: null, roll: null}, zr: {roll: null}};
  function save(){ store.set("command", st); }
  function form(){
    var h = "<div class='grid'><div class='card'><h2>Command Roll " + refA("13.3c") + " " + chartA("command-roll", "chart") + "</h2><p class='small muted'>2d6 + Leader Command Value: 10 or more = Yes. One roll per Leader per Command Phase, one purpose only; the Leader must be in his own HQ's CR (except for Initiative).</p><div class='row'>" +
      nin("data-cr='cv' step='1'", st.cr.cv, "Leader Command Value", 0, 5) +
      "<label class='f'>Purpose" + sel("data-cr='why'", st.cr.why, [["issue", "Create / issue an Order"], ["accept", "Accept (and Reissue) an Order"], ["def", "Initiative for a Defensive Order (+2)"], ["init", "Initiative, other Order"], ["res", "Establish or Release a Reserve (+2 to release)"]]) + "</label></div>" +
      "<div class='row'><button class='btn primary' id='rollCR'>Roll 2d6</button><label class='f'>or enter<input type='number' min='2' max='12' id='crDie' value='" + (st.cr.roll || "") + "'></label></div><div id='crOut'></div></div>";
    h += "<div class='card'><h2>Order Delivery " + refA("13.3a") + " " + chartA("order-delivery", "chart") + "</h2><p class='small muted'>Orders travel 12 Leader MPs per turn (round up, minimum 1 turn), HQ to HQ where there is one. Only the Army Commander adds Awareness (from the game rules).</p><div class='row'>" +
      nin("data-od='mp' step='1'", st.od.mp, "Distance (Leader MPs)", 0, 300) + cb("data-od='army'", st.od.army, "Sent by the Army Commander") +
      (st.od.army ? "<label class='f'>Army Commander Awareness" + sel("data-od='aw'", st.od.aw, AWARE) + "</label>" : "") + cb("data-od='init'", st.od.init, "Initiative Order executed by the Leader who wrote it") + "</div><div id='odOut'></div></div></div>";
    h += "<div class='grid'><div class='card'><h2>Fluke Stoppage " + refA("13.6h") + " " + chartA("fluke-stoppage", "chart") + "</h2><p class='small muted'>Each Division with Accepted Attack Orders, last Segment of the Command Phase. Base Check 2d6: 6 or more passes (no Failure Roll).</p><div class='row'>" +
      cb("data-fs='lost'", st.fs.lost, "Division lost its original Leader, or has 2+ Dead units (−1)") + cb("data-fs='res'", st.fs.res, "Division has the needed Reserve (+2, not at Night)") + "</div>" +
      "<p class='small muted'>Night " + (NIGHT ? "is <b>on</b>: −3, and Reserves don't count." : "is off.") + " Ignore Artillery and Open Order units when counting Dead.</p>" +
      "<div class='row'><button class='btn primary' id='rollFB'>Base Check 2d6</button><label class='f'>or enter<input type='number' min='2' max='12' id='fbDie' value='" + (st.fs.base || "") + "'></label></div>" +
      "<h3>Failure Roll</h3><div class='row'><label class='f'>Corps Leader" + sel("data-fs='cv'", st.fs.cv, [["o", "Other Command Value (+0)"], ["4", "Command Value 4 (+1)"], ["0", "Command Value 0 (−1)"]]) + "</label>" +
      "<label class='f'>Divisional Leader" + sel("data-fs='mv'", st.fs.mv, [["o", "Other Morale Value (+0)"], ["3", "Morale Value 3 (+1)"], ["4", "Morale Value 4 (+2)"]]) + "</label></div>" +
      "<div class='row'><button class='btn' id='rollFF'>Failure Roll 2d6</button><label class='f'>or enter<input type='number' min='2' max='12' id='ffDie' value='" + (st.fs.fail || "") + "'></label></div><div id='fsOut'></div></div>";
    h += "<div class='card'><h2>Recovery " + refA("13.7c") + " " + chartA("recovery", "chart") + "</h2><p class='small muted'>Each Recovering Division, Recovery Segment. All Divisions Recover automatically in the day's first Twilight turn. Base Check 2d6: 7 or more passes.</p><div class='row'>" +
      "<label class='f'>Division has (ignore Artillery and Open Order)" + sel("data-rc='state'", st.rc.state, [["none", "No Wrecked or Dead units (+0)"], ["wr", "Wrecked but no Dead units (−1)"], ["dead", "Dead units (−2)"]]) + "</label>" +
      nin("data-rc='cv' step='1'", st.rc.cv, "Div Leader Command Value", 0, 5) + "</div>" +
      "<div class='row'><button class='btn primary' id='rollRB'>Base Check 2d6</button><label class='f'>or enter<input type='number' min='2' max='12' id='rbDie' value='" + (st.rc.base || "") + "'></label>" +
      "<button class='btn' id='rollRR'>Recovery Roll 2d6</button><label class='f'>or enter<input type='number' min='2' max='12' id='rrDie' value='" + (st.rc.roll || "") + "'></label></div><div id='rcOut'></div></div></div>";
    h += "<div class='grid'><div class='card'><h2>Zero Roll " + refA("4.1d") + " " + chartA("zero-roll", "chart") + "</h2><p class='small muted'>Once per Activity Phase for each Brigade led by a 0-Command Leader on Attack or Defensive Orders (never on Move Orders), before any of its units act.</p>" +
      "<div class='row'><button class='btn primary' id='rollZ'>Roll 1d6</button><label class='f'>or enter<input type='number' min='1' max='6' id='zDie' value='" + (st.zr.roll || "") + "'></label></div><div id='zOut'></div></div>" +
      "<div class='card'><h2>Command Radius " + refA("3.3") + " " + chartA("command-radius", "chart") + "</h2><div class='tw'><table><tr><th>Formation</th><th>Hexes</th></tr><tr><td>Army</td><td>20</td></tr><tr><td>Corps</td><td>12</td></tr><tr><td>Division</td><td>8</td></tr><tr><td>Brigade</td><td>6*</td></tr><tr><td>Artillery Battalion</td><td>4*</td></tr></table></div>" +
      "<p class='small'>Formations in No Orders have half CRs. Count hexes, never MPs; enemy units and EZOCs block (friendly Combat Units negate EZOCs in their hex) " + refA("3.3c") + ". " + (GAME === "NTB" ? "<b>NTB:</b> at most 2 of the * CR hexes can be Wilderness (not Open Order units)." : "* NTB: max 2 can be Wilderness.") + "</p></div></div>";
    el.innerHTML = h; calc();
  }
  function calc(){ calcCR(); calcOD(); calcFS(); calcRC(); calcZ(); }
  function calcCR(){ var c = st.cr, o = $("crOut"); if(!o) return; var d = num(c.cv) + (c.why === "def" || c.why === "res" ? 2 : 0);
    var h = "<p><b>DRM " + sgn(d) + "</b>: needs " + Math.max(2, 10 - d) + "+ on 2d6" + (c.why === "res" ? " (+2 applies only to <i>release</i> a Reserve)" : "") + ".</p>";
    if(c.roll){ var t = c.roll + d, ok = t >= 10; h += rollBox(ok ? "pass" : "fail", "Dice " + c.roll + " " + sgn(d) + " = " + t, ok ? "Yes" : "No",
      ok ? {issue: "Write the Order and send it (Order Delivery).", accept: "Accept the Order and begin acting on it, or Reissue it to the affected sub-Formations.", def: "Write the Defensive Initiative Order " + refA("13.4a") + ".", init: "Write the Initiative Order " + refA("13.4a") + ".", res: "Establish or Release the Reserve " + refA("13.2d") + "."}[c.why]
        : c.why === "accept" ? "Must try again each turn until Accepted or replaced." : "May try again next turn."); }
    o.innerHTML = h; }
  function calcOD(){ var c = st.od, o = $("odOut"); if(!o) return; var mp = Math.max(0, num(c.mp)), dist = Math.max(1, Math.ceil(mp / 12)), aw = c.army ? +c.aw : 0, tot = dist + aw;
    var w = ["Distance " + mp + " MPs ÷ 12, rounded up, minimum 1: " + dist + " turn" + (dist > 1 ? "s" : "")];
    if(c.army) w.push("Army Commander Awareness: +" + aw);
    if(c.init){ tot = 0; w = ["Initiative Order executed by its own writer: sent and arrives the same turn " + refA("13.3a") + "."]; }
    var tr = store.get("turn", null), when = tr ? " (turn " + (tr.gt + tot) + ", about " + hhmm(tr.t + tot * (NIGHT ? 30 : 15)) + " if the turns stay " + (NIGHT ? "Night" : "Day") + ")" : "";
    o.innerHTML = "<div class='row'><span class='big'>" + (tot ? tot + " turn" + (tot > 1 ? "s" : "") : "Same turn") + "</span><span class='small muted'>" + when + "</span></div>" + whyList(w); }
  function calcFS(){ var c = st.fs, o = $("fsOut"); if(!o) return; var d = (c.lost ? -1 : 0) + (c.res && !NIGHT ? 2 : 0) + (NIGHT ? -3 : 0);
    var fd = {o: 0, "4": 1, "0": -1}[c.cv] + {o: 0, "3": 1, "4": 2}[c.mv];
    var h = "<p><b>Base Check DRM " + sgn(d) + "</b> (pass on 6+) · <b>Failure Roll DRM " + sgn(fd) + "</b> (7 or less = Fluke Stoppage, 8+ = attack continues).</p>";
    if(c.base){ var t = c.base + d, pass = t >= 6; h += rollBox(pass ? "pass" : "mid", "Base Check " + c.base + " " + sgn(d) + " = " + t, pass ? "Pass: no Fluke Stoppage" : "Fail: make the Failure Roll", "");
      if(!pass && c.fail){ var f = c.fail + fd, fs = f <= 7; h += rollBox(fs ? "fail" : "pass", "Failure Roll " + c.fail + " " + sgn(fd) + " = " + f, fs ? "Fluke Stoppage" : "Attack Continues", fs ? "Start the Ending Order steps now: in combat Withdrawal/Deployment/Recovery; on the approach march stay in position, then Recovery " + refA("13.6h") + "." : ""); } }
    o.innerHTML = h; }
  function calcRC(){ var c = st.rc, o = $("rcOut"); if(!o) return; var d = {none: 0, wr: -1, dead: -2}[c.state], cv = num(c.cv), rd = cv >= 4 ? 3 : cv === 3 ? 2 : cv === 2 ? 1 : 0;
    var h = "<p><b>Base Check DRM " + sgn(d) + "</b> (pass on 7+) · <b>Recovery Roll DRM " + sgn(rd) + "</b> (10+ = Recovery).</p>";
    if(c.base){ var t = c.base + d, pass = t >= 7; h += rollBox(pass ? "mid" : "fail", "Base Check " + c.base + " " + sgn(d) + " = " + t, pass ? "Pass: make the Recovery Roll" : "Fail: no Recovery this turn", pass ? "" : "Try again next turn.");
      if(pass && c.roll){ var r = c.roll + rd, ok = r >= 10; h += rollBox(ok ? "pass" : "fail", "Recovery Roll " + c.roll + " " + sgn(rd) + " = " + r, ok ? "Recovery" : "No Recovery", ok ? "Move on to the next step of " + refA("13.6") + " (Phasing permitting)." : "Try again each later turn until it succeeds."); } }
    o.innerHTML = h; }
  function calcZ(){ var o = $("zOut"); if(!o) return; var r = st.zr.roll; if(!r){ o.innerHTML = "<p class='small'>1: no MA (3 nominal MPs, only for Fires) · 2-3: Half MA · 4-6: Full MA.</p>"; return; }
    o.innerHTML = rollBox(r === 1 ? "fail" : r <= 3 ? "mid" : "pass", "Die " + r, r === 1 ? "None" : r <= 3 ? "Half MA" : "Full MA",
      r === 1 ? "The Brigade's units have no MA: 3 nominal MPs are only for Fires and no other function." : r <= 3 ? "Half results do not give the nominal 3 MPs; use available MPs normally but rated against the full MA." : "Normal Activities."); }
  el.addEventListener("input", function(e){
    var t = e.target, v = t.type === "checkbox" ? t.checked : t.type === "number" ? (t.value === "" ? "" : num(t.value)) : t.value;
    function die(n, lo, hi){ n = Math.round(num(n)); return n >= lo && n <= hi ? n : null; }
    if(t.dataset.cr) st.cr[t.dataset.cr] = v; else if(t.dataset.od){ st.od[t.dataset.od] = v; if(t.dataset.od === "army"){ save(); form(); return; } }
    else if(t.dataset.fs) st.fs[t.dataset.fs] = v; else if(t.dataset.rc) st.rc[t.dataset.rc] = v;
    else if(t.id === "crDie") st.cr.roll = die(t.value, 2, 12); else if(t.id === "fbDie") st.fs.base = die(t.value, 2, 12); else if(t.id === "ffDie") st.fs.fail = die(t.value, 2, 12);
    else if(t.id === "rbDie") st.rc.base = die(t.value, 2, 12); else if(t.id === "rrDie") st.rc.roll = die(t.value, 2, 12); else if(t.id === "zDie") st.zr.roll = die(t.value, 1, 6);
    save(); calc();
  });
  el.addEventListener("click", function(e){
    var t = e.target.closest("button"); if(!t) return;
    function r2(id, what){ var a = d6(), b = d6(); $(id).value = a + b; spin($("hdrDieVal"), a + b); logRoll(what, a + " + " + b + " = " + (a + b)); return a + b; }
    if(t.id === "rollCR") st.cr.roll = r2("crDie", "Command Roll");
    else if(t.id === "rollFB"){ st.fs.base = r2("fbDie", "Fluke base check"); st.fs.fail = null; $("ffDie").value = ""; }
    else if(t.id === "rollFF") st.fs.fail = r2("ffDie", "Fluke failure roll");
    else if(t.id === "rollRB"){ st.rc.base = r2("rbDie", "Recovery base check"); st.rc.roll = null; $("rrDie").value = ""; }
    else if(t.id === "rollRR") st.rc.roll = r2("rrDie", "Recovery roll");
    else if(t.id === "rollZ"){ st.zr.roll = d6(); $("zDie").value = st.zr.roll; spin($("hdrDieVal"), st.zr.roll); logRoll("Zero Roll", st.zr.roll); }
    else return;
    save(); calc();
  });
  form(); MODEW.push(form);
};

/* =================== RULES (series) =================== */
var RIDX = null;
function rankRules(q, filt){
  var idx = RIDX || (RIDX = R.map(function(s){ return {s: s, t: (s.n + " " + s.t).toLowerCase(), x: s.x.join(" ").toLowerCase()}; }));
  q = q.toLowerCase(); var words = q.split(/\s+/).filter(function(w){ return w.length > 1 || /\d/.test(w); }), hits = [];
  if(!words.length) return hits;
  idx.forEach(function(e){
    if(filt && !filt(e.s)) return;
    var sc = 0, miss = 0; words.forEach(function(w){ var inT = e.t.indexOf(w) >= 0, c = e.x.split(w).length - 1; if(inT) sc += 10; sc += Math.min(c, 8); if(c === 0 && !inT) miss++; });
    if(miss > Math.floor(words.length / 3)) return; sc -= miss * 6;
    if(e.t.indexOf(q) >= 0) sc += 25; if(e.s.n.toLowerCase() === q || splitN(e.s.n)[1].toLowerCase() === q) sc += 100; if(e.s.b === "s") sc += 2; if(sc > 0) hits.push({e: e, sc: sc});
  });
  hits.sort(function(a, b){ return b.sc - a.sc || a.e.s.i - b.e.s.i; });
  return hits;
}
function srcLab(s){ return s.b === "s" ? "Series p." + s.p : s.b === "doc" ? "Errata" : s.b + " p." + s.p; }
function resHtml(hits, words){
  return hits.slice(0, 40).map(function(hh){
    var s = hh.e.s, txt = s.x.join(" "), lo = txt.toLowerCase(), i = lo.indexOf(words[0]), sn = i < 0 ? txt.slice(0, 160) : (i > 60 ? "…" : "") + txt.slice(Math.max(0, i - 60), i + 140);
    sn = esc(sn); words.forEach(function(w){ sn = sn.replace(new RegExp("(" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"), "<mark>$1</mark>"); });
    return "<div class='res" + (inPlay(s.n) ? "" : " off") + "' data-n='" + esc(s.n) + "'><div class='t'>" + esc(label(s)) + tagHtml(s.n) + " <span class='small muted'>" + srcLab(s) + "</span></div><div class='small'>" + sn + "…</div></div>";
  }).join("");
}
function treeHtml(tops, open){
  return tops.map(function(t){
    var all = [t].concat(desc(t.n));
    return "<details class='ch'" + (open && open(t) ? " open" : "") + "><summary class='" + (inPlay(t.n) ? "" : "off") + "'>" + esc(label(t)) + (optKey(t.n) ? tagHtml(t.n) : "") + "</summary><ul>" + all.map(function(k){
      var c = splitN(k.n)[1], d = /^\d+\.\d+[a-z]/.test(c) ? 2 : /^\d+\.[1-9]\d*$/.test(c) ? 1 : 0;
      return "<li data-r='" + esc(k.n) + "' class='" + (inPlay(k.n) ? "" : "off") + "' style='padding-left:" + (d * 14) + "px'><b>" + esc(dispN(k)) + "</b> " + esc(k.t) + (k !== t && optKey(k.n) && optKey(k.n) !== optKey(t.n) ? tagHtml(k.n) : "") + "</li>"; }).join("") + "</ul></details>";
  }).join("");
}
function topsOf(b){ return R.filter(function(s){ return s.b === b && !s.par; }); }
TABS.rules = function(el){
  el.innerHTML = "<div class='card'><input type='search' id='rq' placeholder='Search the rules, e.g. closing roll, fluke stoppage, 9.4' autocomplete='off'>" +
    "<div class='row small' style='margin-top:6px'><label class='chk'><input type='checkbox' id='rAll'> Include rules not in play (other games, optional rules off)</label></div><div id='rres' style='margin-top:8px'></div></div>" +
    "<div class='card' id='rtree'></div>" +
    "<details class='card'><summary><b>v3.0 Errata</b> <span class='small muted'>(" + ER.length + " entries, list dated 17 Sep 26)</span></summary><div id='errL'></div></details>" +
    "<div class='card'><h2>Errata, clarifications and updates</h2><ul id='docL'></ul></div>";
  function drawTree(){
    $("rtree").innerHTML = "<h2>Series Rules v3.0 <a class='cref' data-page='v3-1'>Page scans</a> <a class='cref' data-page='tab-1'>Charts &amp; Tables scans</a></h2>" +
      "<p class='small muted'>Game rules trump Series Rules (1.2). Your game's own rules are on the <a href='#' data-go='game'>Game tab</a>.</p>" + treeHtml(topsOf("s"));
    $("docL").innerHTML = R.filter(function(s){ return s.b === "doc"; }).map(function(s){ return "<li class='" + (inPlay(s.n) ? "" : "off") + "'>" + refA(s.n, s.t) + (s.g ? " <span class='tag adv'>" + s.g + "</span>" : "") + "</li>"; }).join("");
  }
  $("errL").innerHTML = ER.map(function(x){ return "<div class='errbox'><b>" + refA(x.n) + " " + esc(x.k) + "</b><div>" + linkText(x.x) + "</div></div>"; }).join("");
  $("rtree").addEventListener("click", function(e){ var li = e.target.closest("li[data-r]"); if(li) openRule(li.dataset.r); });
  var tm = null;
  $("rq").addEventListener("input", function(){ clearTimeout(tm); tm = setTimeout(function(){ search(true); }, 120); });
  $("rAll").addEventListener("change", function(){ search(); });
  $("rres").addEventListener("click", function(e){ var r = e.target.closest(".res"); if(r) openRule(r.dataset.n); });
  function search(typed){
    var q = $("rq").value.trim(), o = $("rres"), all = $("rAll").checked; store.set("rq", q);
    if(q.length < 2){ o.innerHTML = ""; return; }
    var qn = q.replace(/\.$/, ""); if(typed !== true){} else if(/^\d{1,2}\.\d{1,2}[a-z]?\d?$/i.test(qn) && BYN[qn]) openRule(qn); else if(BYN[GAME + " " + qn] && /^\d/.test(qn)) openRule(GAME + " " + qn);
    var hits = rankRules(q, function(s){ return all || inPlay(s.n); }), words = q.toLowerCase().split(/\s+/).filter(Boolean);
    o.innerHTML = hits.length ? "<div class='small muted'>" + hits.length + " section" + (hits.length === 1 ? "" : "s") + (all ? "" : " in play") + "</div>" + resHtml(hits, words) : "<p class='muted'>Nothing found" + (all ? "" : " in play") + ". Try fewer words" + (all ? "" : ", or tick Include rules not in play") + ".</p>";
  }
  drawTree(); MODEW.push(drawTree); MODEW.push(function(){ search(); });
  var last = store.get("rq", ""); if(last){ $("rq").value = last; search(); }
};

/* =================== GAME (game rulebook, scenarios, aids) =================== */
var AIDS = {NBH: "nbh-aids", LCV: "lcv-aids", TTW: "ttw-aids", NTB: "ntb-aids"};
var AWARE_G = {NBH: "See the game rules and Updates for the Army Commanders' Awareness.", LCV: "Lee: Not so Sure (LCV 1.0).", TTW: "Wallace: On Fire.", NTB: "Grant: see NTB 3.x; Warren and Sedgwick Not so Sure, Burnside Comatose; Longstreet On Fire, A.P. Hill Not so Sure."};
TABS.game = function(el){
  el.innerHTML = "<div class='card' id='gHead'></div><div class='card'><input type='search' id='gq' placeholder='Search this game’s rules and scenarios' autocomplete='off'><div id='gres' style='margin-top:8px'></div></div><div class='card' id='gtree'></div>";
  function draw(){
    if(GAME === "ANY"){ $("gHead").innerHTML = "<h2>Series rules only</h2><p>Pick a game at the top (None but Heroes, Last Chance for Victory, To Take Washington or No Turning Back) to see its special rules, scenarios, player aids and errata here. Other games on the Line of Battle system use the series rules plus their own book, which isn't in this app.</p>"; $("gtree").innerHTML = ""; return; }
    var key = GAME.toLowerCase(), er = BYN[GAME + " ERR"];
    $("gHead").innerHTML = "<h2>" + esc(gameText()) + "</h2><div class='row small'>" +
      "<a class='cref' data-page='" + key + "-1'>Rulebook scans</a>" + (BOOKS[AIDS[GAME]] ? "<a class='cref' data-page='" + AIDS[GAME] + "-1'>Player aids, command trees, loss charts</a>" : "") +
      (er ? refA(er.n, "Game errata") : "") + (GAME !== "NTB" && BYN["UPD v2"] ? refA("UPD v2", "v2.0 game-specific updates") : "") + "</div>" +
      "<p class='small muted'>Game rules trump Series Rules. The game book quotes series numbers from the edition it was printed with, so those aren't linked; search the Series Rules for the topic instead. The Terrain Effects Chart is printed in each game's aids (no separate file); look for it in the player aid scans.</p>" +
      "<p class='small'><b>Army Commander Awareness:</b> " + esc(AWARE_G[GAME]) + " Check the game rules for the current value.</p>";
    $("gtree").innerHTML = "<h2>" + GAME + " rulebook contents</h2>" + treeHtml(topsOf(GAME));
  }
  $("gtree").addEventListener("click", function(e){ var li = e.target.closest("li[data-r]"); if(li) openRule(li.dataset.r); });
  $("gres").addEventListener("click", function(e){ var r = e.target.closest(".res"); if(r) openRule(r.dataset.n); });
  $("gq").addEventListener("input", function(){ var q = $("gq").value.trim(); if(q.length < 2){ $("gres").innerHTML = ""; return; }
    var hits = rankRules(q, function(s){ return s.b === GAME || s.g === GAME; }); $("gres").innerHTML = hits.length ? resHtml(hits, q.toLowerCase().split(/\s+/)) : "<p class='muted'>Nothing found in " + GAME + ".</p>"; });
  draw(); MODEW.push(draw);
};

/* =================== ASK =================== */
var CHAT = [], SAMPLE = null, ABUSY = false;
var KEYP = ["lbra", "twra", "rsra", "nwra", "trlra", "gcacwra", "gtsra", "ocsra", "bcsra", "aslra"];
function apiKey(){ try{ return KEYP.map(function(p){ return localStorage.getItem(p + ":apikey"); }).filter(Boolean)[0] || ""; }catch(e){ return ""; } }
function mdHtml(t){
  var lines = String(t).split(/\n/), out = [], inL = false;
  function fmt(s){ return s.replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<i>$2</i>"); }
  lines.forEach(function(l){ var m = l.match(/^\s*[-*•]\s+(.*)$/);
    if(m){ if(!inL){ out.push("<ul>"); inL = true; } out.push("<li>" + fmt(m[1]) + "</li>"); return; }
    if(inL){ out.push("</ul>"); inL = false; } if(l.trim()) out.push("<p>" + fmt(l.replace(/^#+\s*/, "")) + "</p>"); });
  if(inL) out.push("</ul>"); return out.join("");
}
function findChart(q){ q = String(q).toLowerCase(); return CH.filter(function(c){ return c.id === q || c.t.toLowerCase() === q; })[0] || CH.filter(function(c){ return (c.t + " " + c.id).toLowerCase().indexOf(q) >= 0; })[0]; }
function resolveCite(c){ c = String(c).trim().replace(/^\[|\]$/g, "").replace(/\.$/, ""); if(BYN[c]) return c; var m = /^(NBH|LCV|TTW|NTB)\s*(.+)$/i.exec(c); if(m && BYN[m[1].toUpperCase() + " " + m[2]]) return m[1].toUpperCase() + " " + m[2]; return null; }
function citeChip(c){
  c = String(c).trim(); var m, r = resolveCite(c);
  if(r) return refA(r, r);
  if((m = /^chart\s+(.+)$/i.exec(c))){ var ch = findChart(m[1]); if(ch) return chartA(ch.id, ch.t); }
  return null;
}
function answerHtml(text){
  var keep = [];
  var t = esc(String(text)).replace(/\[([^\]\n]{1,90})\]/g, function(m, inner){
    var parts = inner.replace(/&amp;/g, "&").split(/\s*[;,]\s*/), any = false;
    var out = parts.map(function(p){ var h = citeChip(p); if(h){ any = true; return h; } return esc(p); });
    if(!any) return m; keep.push(out.join(" ")); return "\u0001" + (keep.length - 1) + "\u0001";
  });
  return mdHtml(t).replace(/\u0001(\d+)\u0001/g, function(m, i){ return keep[+i]; });
}
function ruleObj(cite, n){
  var id = resolveCite(cite), r = id && BYN[id];
  if(!r) return {cite: String(cite), note: "No such rule. Use search_rules."};
  var ks = kids(r.n), body = r.x.join("\n");
  if(r.nt && r.nt.length) body += "\n\nNotes: " + r.nt.join("\n");
  if(ks.length && ks.length <= 14) body += "\n\n" + ks.map(function(k){ return k.n + " " + k.t + ": " + k.x.join("\n"); }).join("\n\n");
  var o = {cite: r.n, title: r.t, source: r.b === "s" ? "Series Rules v3.0 page " + r.p : r.b === "doc" ? "Errata / update document" : GB[r.b][1] + " rulebook page " + r.p, text: body.slice(0, n),
    subsections: ks.length ? ks.slice(0, 40).map(function(k){ return k.n + " " + k.t + (inPlay(k.n) ? "" : " (not in play)"); }) : undefined, charts: chartsFor(r.n).map(function(c){ return c.t; })};
  if(!inPlay(r.n)) o.note = "NOT IN PLAY: " + whyNot(r.n) + ".";
  var e = r.b === "s" && ERB[splitN(r.n)[1]]; if(e) o.errata_v3 = e.map(function(x){ return x.k + ": " + x.x; }).join(" | ");
  return o;
}
function searchAll(q, n){
  var game = rankRules(q, function(s){ return (s.b === GAME || s.g === GAME) && inPlay(s.n); }).slice(0, 4).map(function(h){ return ruleObj(h.e.s.n, 1400); });
  var series = rankRules(q, function(s){ return s.b === "s" && inPlay(s.n); }).slice(0, n).map(function(h){ return ruleObj(h.e.s.n, 1500); });
  var docs = rankRules(q, function(s){ return s.b === "doc" && inPlay(s.n); }).slice(0, 2).map(function(h){ return ruleObj(h.e.s.n, 1200); });
  var notInPlay = rankRules(q, function(s){ return !inPlay(s.n); }).slice(0, 3).map(function(h){ return {cite: h.e.s.n, title: h.e.s.t, why: whyNot(h.e.s.n)}; });
  return {game_rules: game, series_rules: series, errata_and_updates: docs, not_in_play_matches: notInPlay};
}
function directSample(msgs, opts){
  var key = apiKey(); if(!key) return Promise.reject({code: "no_key", message: "Add your Anthropic API key below first."});
  var model = ($("apiModel") && $("apiModel").value) || "claude-sonnet-5-5";
  var tools = opts.tools.map(function(t){ return {name: t.name, description: t.description, input_schema: t.inputSchema}; });
  var convo = msgs.map(function(m){ return {role: m.role, content: m.content}; }), text = "", rounds = 0;
  function call(){
    return fetch("https://api.anthropic.com/v1/messages", {method: "POST",
      headers: {"content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true"},
      body: JSON.stringify({model: model, max_tokens: 2000, tools: tools, messages: convo})})
    .then(function(r){ return r.json().then(function(j){ if(!r.ok) throw {code: r.status === 429 ? "rate_limited" : "api", message: (j.error && j.error.message) || ("HTTP " + r.status)}; return j; }); })
    .then(function(j){
      var parts = j.content || [], uses = parts.filter(function(c){ return c.type === "tool_use"; });
      text = parts.filter(function(c){ return c.type === "text"; }).map(function(c){ return c.text; }).join("\n").trim() || text;
      if(j.stop_reason !== "tool_use" || !uses.length || ++rounds > 8) return {text: text};
      if(text && opts.onText) opts.onText({text: text});
      convo.push({role: "assistant", content: parts});
      convo.push({role: "user", content: uses.map(function(u){ var t = opts.tools.filter(function(x){ return x.name === u.name; })[0], out;
        try{ out = t ? t.execute(u.input || {}) : {error: "unknown tool"}; }catch(e){ out = {error: String(e && e.message || e)}; }
        return {type: "tool_result", tool_use_id: u.id, content: JSON.stringify(out)}; })});
      return call();
    });
  }
  return call();
}
TABS.ask = function(el){
  el.innerHTML = "<div class='card'><h2>Ask the rules</h2><p class='small muted' id='askInfo'></p><div class='thread' id='askThread'></div>" +
    "<form id='askF'><textarea class='ask' id='askQ' placeholder='Ask a rules question… (Ctrl/Cmd+Enter to send)' aria-label='Your question'></textarea>" +
    "<div class='row' style='margin-top:8px'><button class='btn primary' id='askB'>Ask</button><button type='button' class='btn sm' id='askClr'>New conversation</button>" +
    "<label class='chk'><input type='checkbox' id='askGrump'> Grumpy grognard voice</label></div></form><div class='row' id='askEx' style='margin-top:10px'></div>" +
    "<p class='small muted' id='askNote'></p>" +
    "<details id='apiBox' style='margin-top:8px'><summary class='small' style='cursor:pointer'>Claude API key (needed outside the Claude app)</summary>" +
    "<div class='row' style='margin-top:8px'><label class='f' style='flex:1 1 260px'>Anthropic API key<input type='password' id='apiKey' autocomplete='off' placeholder='sk-ant-...'></label>" +
    "<label class='f'>Model<select id='apiModel'><option value='claude-sonnet-5-5'>Sonnet 5.5 (fast, cheap)</option><option value='claude-opus-5-5'>Opus 5.5 (smartest)</option><option value='claude-haiku-5-5'>Haiku 5.5 (cheapest)</option></select></label>" +
    "<button type='button' class='btn sm' id='apiSave' style='margin-top:14px'>Save</button></div>" +
    "<p class='small muted' id='apiMsg'>Kept only in this browser on this device and sent only to api.anthropic.com. Each question bills your Anthropic account a few cents. A key saved in any of the other rules assistants on this site is reused.</p></details></div>";
  function info(){
    var opts = myOpts().filter(function(o){ return OPT[o[0]]; }).map(function(o){ return o[0]; });
    $("askInfo").innerHTML = "Answers come only from the Line of Battle Series Rules v3.0, the " + esc(gameText()) + " rules, and the errata and updates (optional rules on: " + (opts.length ? esc(opts.join(", ")) : "none") + "). Change the game and optional rules at the top.";
    var ex = ["When does a Closing Roll fail and what happens?", "How does a Fluke Stoppage end an attack?", "Can a Disorganized stack Charge?", "What counts as the Rear of a stack?", "How far does an Order travel each turn?"];
    $("askEx").innerHTML = ex.map(function(q){ return "<button class='pillbtn' type='button' data-q='" + esc(q) + "'>" + esc(q) + "</button>"; }).join(" ");
  }
  info(); MODEW.push(info);
  function draw(){
    $("askThread").innerHTML = CHAT.map(function(m){
      if(m.role === "user") return "<div class='qq'>" + esc(m.content) + "</div>";
      return "<div class='aa rt" + (m.err ? " err" : "") + "'>" + (m.content ? answerHtml(m.content) : "<p class='muted'>Checking the rules…</p>") +
        (m.used && m.used.length ? "<p class='small muted'>Looked up: " + m.used.slice(0, 16).map(function(r){ return citeChip(r) || esc(r); }).join(" ") + "</p>" : "") + "</div>";
    }).join("");
  }
  function ask(){
    var q = $("askQ").value.trim(); if(!q || ABUSY) return;
    if(!SAMPLE && !apiKey()){ $("askNote").textContent = "Add your Anthropic API key below to use Ask here. Everything else works without it."; $("apiBox").open = true; return; }
    var run = SAMPLE || directSample; ABUSY = true; $("askB").disabled = true; $("askQ").value = "";
    CHAT.push({role: "user", content: q}); var ans = {role: "assistant", content: "", used: []}; CHAT.push(ans); draw();
    var opts = myOpts().filter(function(o){ return OPT[o[0]]; }).map(function(o){ return o[0] + " " + o[2]; });
    var tr = store.get("turn", null);
    var brief = "You are the rules referee for Line of Battle (MMP), the regiment-level American Civil War system of MMP's Regimental Sub-Series, Series Rules v3.0. Six-sided dice.\n" +
      "Sources: the Series Rules (cite bare numbers like [9.4b] or [11.3]), the game rulebook for the game being played (cite with its prefix, e.g. [LCV 2.1c]), the v3.0 errata (shown on the rule they amend) and the errata/update documents (cite [ERR v3], [LCV ERR], [UPD v2]).\n" +
      "Game being played: " + gameText() + ". Game rules trump Series Rules. The game books quote series rule numbers from the older edition they were printed with; map them to the v3.0 rule by topic and cite the v3.0 number.\n" +
      "Optional rules in play: " + (opts.length ? opts.join("; ") : "none") + ". Night turns are " + (NIGHT ? "ON" : "off") + ".\n" +
      (tr ? "Turn tracker: turn " + tr.gt + ".\n" : "") +
      "Charts are images on the Charts tab; you cannot read them, but the app's calculators hold the Combat Table, Opening Volley, Closing Roll, Morale and Additive Morale, Leader Loss, Charge modifiers, Command, Fluke Stoppage, Recovery and Zero roll values. When an answer needs a chart value, name the chart, e.g. [chart Morale Table].\n" +
      "Answer ONLY from what your tools return. Search first; search again with other words or rule numbers if needed; use get_rule for full text, notes and subsections.\n" +
      "Rules marked NOT IN PLAY don't apply; if the answer needs one, say what to switch on (the optional rule, or the game).\n" +
      "Cite each rule in square brackets with its exact cite. If the rules don't settle it, say so; never invent a ruling.\n" +
      "Text was extracted from the PDFs and may have small glitches; numbers and wording are the book's.\n" +
      "Format: the ruling in one or two sentences, then short bullets with reasoning and citations. No preamble." +
      ($("askGrump").checked ? "\nVoice: a cantankerous, profane, snarky old grognard, but the ruling and citations stay exact." : "");
    var msgs = CHAT.slice(0, -1).filter(function(x){ return x.content; }).map(function(x, i, arr){ return {role: x.role, content: x.role === "user" && i === arr.length - 1 ? brief + "\n\nQuestion: " + x.content : x.content}; });
    function note(r){ if(r && ans.used.indexOf(r) < 0) ans.used.push(r); }
    var tools = [
      {name: "search_rules", description: "Search the Line of Battle rules in play by words or rule number: the game's own rules, the Series Rules v3.0, and the errata/update documents. Returns rules (cite, title, text, notes, subsections, charts, v3 errata) and rules that matched but are not in play.",
        inputSchema: {type: "object", properties: {query: {type: "string"}}, required: ["query"]},
        execute: function(x){ var r = searchAll(String(x.query || ""), 7); r.game_rules.concat(r.series_rules, r.errata_and_updates).forEach(function(y){ note(y.cite); }); return r; }},
      {name: "get_rule", description: "Full text of one rule by cite: a series rule (e.g. 9.4, 11.3b, 13.6h), a game rule with prefix (e.g. LCV 2.1c, NTB 2.0a) or a document (ERR v3, LCV ERR, UPD v2, CLAR v2). Says if a rule is not in play.",
        inputSchema: {type: "object", properties: {cite: {type: "string"}}, required: ["cite"]},
        execute: function(x){ var r = ruleObj(x.cite, 7000); if(!/^No /.test(r.note || "")) note(r.cite); return r; }},
      {name: "list_charts", description: "List the chart images (title, related rules) so you can point the player at the right one.",
        inputSchema: {type: "object", properties: {}},
        execute: function(){ return CH.map(function(c){ return {title: c.t, rules: c.r}; }); }}
    ];
    run(msgs, {tools: tools, cache: false, modelTier: "default", onText: function(x){ ans.content = x.text; draw(); }})
      .then(function(r){ ans.content = (r && r.text) || ans.content || "No answer came back."; })
      .catch(function(err){ ans.err = true; ans.content = err && err.code === "rate_limited" ? "Too many questions too fast. Give it a minute." : err && err.code === "not_granted" ? "Ask needs your OK to use Claude in this page." : err && err.code === "no_key" ? err.message : "That failed: " + ((err && err.message) || "unknown error"); })
      .then(function(){ ABUSY = false; $("askB").disabled = false; draw(); });
  }
  $("askF").addEventListener("submit", function(e){ e.preventDefault(); ask(); });
  $("askQ").addEventListener("keydown", function(e){ if(e.key === "Enter" && (e.metaKey || e.ctrlKey)) ask(); });
  $("askClr").onclick = function(){ CHAT = []; draw(); };
  $("askGrump").checked = store.get("grump", true); $("askGrump").onchange = function(){ store.set("grump", this.checked); };
  $("askEx").addEventListener("click", function(e){ var b = e.target.closest("[data-q]"); if(b){ $("askQ").value = b.getAttribute("data-q"); $("askQ").focus(); } });
  $("apiKey").value = apiKey();
  try{ $("apiModel").value = localStorage.getItem("lbra:apimodel") || "claude-sonnet-5-5"; }catch(e){}
  $("apiSave").onclick = function(){ try{ localStorage.setItem("lbra:apikey", $("apiKey").value.trim()); localStorage.setItem("lbra:apimodel", $("apiModel").value); }catch(e){} $("apiMsg").textContent = $("apiKey").value.trim() ? "Saved on this device." : "Key removed."; $("askNote").textContent = ""; };
  $("askNote").textContent = SAMPLE ? "" : apiKey() ? "Using your saved API key." : "Outside the Claude app, Ask needs your Anthropic API key (below). Everything else works without it.";
  draw();
};
(function hook(tries){
  if(window.claude && typeof window.claude.use === "function"){ window.claude.use("sample").then(function(s){ SAMPLE = s || null; if(s && $("askNote")) $("askNote").textContent = ""; }).catch(function(){}); }
  else if(tries < 40) setTimeout(function(){ hook(tries + 1); }, 250);
})(0);

/* =================== CHARTS =================== */
TABS.charts = function(el){
  el.innerHTML = "<div class='card row'><input type='search' id='cq' placeholder='Filter charts, e.g. morale, combat, fluke' style='flex:1;min-width:200px'><span class='small muted'><a class='cref' data-page='tab-1'>Charts &amp; Tables v3.0 (full sheets)</a> <a class='cref' data-page='v3-1'>Series Rules scans</a></span></div><div class='cgrid' id='cgrid'></div>";
  function draw(){ var q = $("cq").value.trim().toLowerCase();
    $("cgrid").innerHTML = CH.filter(function(c){ return !q || (c.t + " " + c.id + " " + c.r.join(" ")).toLowerCase().indexOf(q) >= 0; }).map(function(c){
      return "<div class='ccard' data-c='" + c.id + "'><img loading='lazy' src='charts/" + c.id + ".webp' alt='" + esc(c.t) + "'><div>" + esc(c.t) + "<small>" + (c.r.length ? "[" + c.r.join("] [") + "]" : "") + "</small></div></div>"; }).join(""); }
  $("cq").addEventListener("input", draw); draw();
};

/* =================== DICE =================== */
function rollN(n){ var a = []; for(var i = 0; i < n; i++) a.push(d6()); return a; }
TABS.dice = function(el){
  el.innerHTML = "<div class='grid'><div class='card'><h2>Dice</h2><p class='small muted'>Line of Battle rolls 2d6 for most things (Combat Table, Morale, Leader Loss, Command, Fluke, Recovery) and 1d6 for Closing Rolls, Opening Volleys, Rally and Zero Rolls.</p>" +
    "<div class='row'><button class='btn primary' data-d='2'>2d6</button><button class='btn' data-d='1'>1d6</button><label class='f'>Several d6<input type='number' min='1' max='30' id='nd' value='3'></label><button class='btn' data-d='n'>Roll them</button></div>" +
    "<div class='dice-big' id='dShow' style='margin-top:14px'></div></div><div class='card'><h2>Roll log</h2><div class='log' id='diceLog'>" + logHtml() + "</div></div></div>";
  el.addEventListener("click", function(e){ var b = e.target.closest("[data-d]"); if(!b) return; var k = b.dataset.d, o = $("dShow"), n = k === "1" ? 1 : k === "2" ? 2 : Math.max(1, Math.min(30, Math.round(num($("nd").value, 3)))), a = rollN(n), s = a.reduce(function(x, y){ return x + y; }, 0);
    o.innerHTML = a.map(function(v){ return "<span class='die'>" + v + "</span>"; }).join("") + (n > 1 ? "<span class='big'>= " + s + "</span>" : ""); logRoll(n + "d6", a.join(" ") + (n > 1 ? " = " + s : ""));
    Array.prototype.forEach.call(o.querySelectorAll(".die"), function(d){ d.classList.add("roll"); });
  });
};

/* =================== ABOUT =================== */
TABS.about = function(el){
  el.innerHTML = "<div class='card'><h2>About</h2><p>A table-side helper for MMP's <b>Line of Battle</b> Series Rules v3.0 and its four games: None but Heroes, Last Chance for Victory, To Take Washington and No Turning Back. It has a turn tracker that follows the Sequence of Play, calculators for Closing Rolls, Opening Volleys, Fire Combat, Charges, Morale (with Additive Morale), Leader Loss, Rally, Command Rolls, Order Delivery, Fluke Stoppage, Recovery and Zero Rolls, the series and game rules as searchable text with page scans, the errata, and the player aid charts in a floating window.</p>" +
    "<p>The game picker at the top hides the other games' rules and switches the game optionals; the Night switch adds the night modifiers. Game rules trump Series Rules. If the app and the book disagree, the book wins.</p>" +
    "<p class='small muted'>Each game's Terrain Effects Chart lives in that game's player aids (Game tab, Player aids). The v3.0 errata (17 Sep 26) is shown on the rules it changes: 4.2j, the 7.1 Leader DRM and the Spencer range of 4.</p>" +
    "<h3>Install it</h3><ul><li><b>iPad / iPhone:</b> open in Safari, tap Share, then <i>Add to Home Screen</i>.</li><li><b>Android:</b> open in Chrome, menu, <i>Install app</i>.</li><li><b>Windows:</b> open in Edge or Chrome and click the install icon in the address bar.</li></ul>" +
    "<p>Once installed it works offline and picks up new versions by itself. <button class='btn sm' id='offline'>Download every page scan for offline now</button> <span id='offMsg' class='small muted'></span></p>" +
    "<h3>Theme</h3><div class='row'><button class='btn sm' data-theme='auto'>Match device</button><button class='btn sm' data-theme='light'>Light</button><button class='btn sm' data-theme='dark'>Dark</button></div>" +
    "<p class='small muted' style='margin-top:14px'>Rules and charts © Multi-Man Publishing. This is an unofficial player tool. Version " + VERSION + ".</p></div>";
  el.addEventListener("click", function(e){
    var t = e.target.closest("[data-theme]"); if(t){ var v = t.dataset.theme; if(v === "auto") D.documentElement.removeAttribute("data-theme"); else D.documentElement.setAttribute("data-theme", v); store.set("theme", v); }
    if(e.target.id === "offline"){ var files = CH.map(function(c){ return "charts/" + c.id + ".webp"; });
      Object.keys(BOOKS).forEach(function(k){ BOOKS[k].pg.forEach(function(p, i){ files.push("pages/" + k + "-" + pad2(i + 1) + ".webp"); }); });
      var n = 0; $("offMsg").textContent = "Fetching " + files.length + " files…";
      Promise.all(files.map(function(f){ return fetch(f).then(function(){ n++; $("offMsg").textContent = n + " of " + files.length; }, function(){}); })).then(function(){ $("offMsg").textContent = "Done: " + n + " of " + files.length + " files saved for offline use."; }); }
  });
};

/* ---------- boot ---------- */
D.addEventListener("click", function(e){ var g = e.target.closest("a[data-go]"); if(g){ e.preventDefault(); show(g.dataset.go); } });
(function(){ var t = store.get("theme", "auto"); if(t === "light" || t === "dark") D.documentElement.setAttribute("data-theme", t); })();
show(store.get("tab", "turn"));
if("serviceWorker" in navigator && location.protocol !== "file:"){ window.addEventListener("load", function(){ navigator.serviceWorker.register("sw.js").then(function(r){ try{ r.update(); }catch(e){} }).catch(function(){}); });
  var hadSW = !!navigator.serviceWorker.controller, reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", function(){ if(hadSW && !reloaded){ reloaded = true; location.reload(); } }); }
window.LBApp = {openRule: openRule, openChart: openChart, openPage: openPage, show: show};
})();
