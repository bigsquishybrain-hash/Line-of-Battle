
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
