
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
    "<details class='card' id='optBox'><summary><b>Optional rules</b> <span class='small muted' id='optN'></span></summary><p class='small muted'>Ticked optional rules count as in play for search, the rule viewer and Ask. Game optionals show only for the game picked at the top.</p><div class='optgrid' id='optG'></div></details>" +
    "<div class='card' id='rtree'></div>" +
    "<details class='card'><summary><b>v3.0 Errata</b> <span class='small muted'>(" + ER.length + " entries, list dated 17 Sep 26)</span></summary><div id='errL'></div></details>" +
    "<div class='card'><h2>Errata, clarifications and updates</h2><ul id='docL'></ul></div>";
  function drawOpts(){
    $("optG").innerHTML = myOpts().map(function(o){ var s = BYN[o[0]]; return "<label class='chk small'><input type='checkbox' data-opt='" + esc(o[0]) + "'" + (OPT[o[0]] ? " checked" : "") + "> " + esc(o[0]) + " " + esc(s ? s.t : o[2]) + "</label>"; }).join("");
    $("optN").textContent = optCount() + " on";
  }
  function drawTree(){
    $("rtree").innerHTML = "<h2>Series Rules v3.0 <a class='cref' data-page='v3-1'>Page scans</a> <a class='cref' data-page='tab-1'>Charts &amp; Tables scans</a></h2>" +
      "<p class='small muted'>Game rules trump Series Rules (1.2). Your game's own rules are on the <a href='#' data-go='game'>Game tab</a>.</p>" + treeHtml(topsOf("s"));
    $("docL").innerHTML = R.filter(function(s){ return s.b === "doc"; }).map(function(s){ return "<li class='" + (inPlay(s.n) ? "" : "off") + "'>" + refA(s.n, s.t) + (s.g ? " <span class='tag adv'>" + s.g + "</span>" : "") + "</li>"; }).join("");
    drawOpts();
  }
  $("optG").addEventListener("change", function(e){ var k = e.target.dataset.opt; if(k){ OPT[k] = e.target.checked; modeChanged(); } });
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
