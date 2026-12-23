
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
