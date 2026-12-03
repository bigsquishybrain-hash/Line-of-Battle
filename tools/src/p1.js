/* Line of Battle Rules Assistant. Plain JS, no build step.
   Data: data/rules.js (LB_RULES: Series Rules v3.0 b:"s", game rulebooks b:"NBH"|"LCV"|"TTW"|"NTB"), data/docs.js (LB_DOCS errata and updates b:"doc", LB_ERR rule-level errata),
   data/charts.js (LB_CHARTS), data/books.js (LB_BOOKS page scans), data/sop.js (LB_SOP).
   app.js is assembled from tools/src/p*.js by tools/assemble.py. */
(function(){
"use strict";
var VERSION = "1.0.0";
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
function modeChanged(){ store.set("game", GAME); store.set("opt", OPT); store.set("night", NIGHT); $("mOpt").textContent = optCount() + " optional rule" + (optCount() === 1 ? "" : "s") + " on"; MODEW.forEach(function(f){ try{ f(); }catch(e){} }); }
$("mGame").innerHTML = GAMES.map(function(g){ return "<option value='" + g[0] + "'" + (g[0] === GAME ? " selected" : "") + ">" + esc(g[1]) + "</option>"; }).join("");
$("mGame").onchange = function(){ GAME = this.value; modeChanged(); };
$("mNight").checked = NIGHT; $("mNight").onchange = function(){ NIGHT = this.checked; modeChanged(); };
$("mOpt").onclick = function(e){ e.preventDefault(); show("rules"); setTimeout(function(){ var o = $("optBox"); if(o){ o.open = true; o.scrollIntoView({block: "start"}); } }, 30); };
$("mOpt").textContent = optCount() + " optional rules on";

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
