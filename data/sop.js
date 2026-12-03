/* Sequence of Play (rule 2.1, Narrative Sequence 2.1b, Rally 12.1). Each phase: steps with t = what to do, r = rule refs, c = chart ids,
   calc = calculator tab to open, mid = only on the Midnight turn, opt = optional rule. Both players run the whole sequence in their own Player Turn. */
window.LB_SOP = [
 {id:"orders", n:"1", name:"Command Phase: Orders", r:["2.1b","13.0"], c:["sop","command-roll","order-delivery"], steps:[
  {t:"Army Orders: the Army Commander may create and send ONE new Order with a successful Command Roll (he must be in his HQ's CR). Work out when it arrives on the Order Delivery Chart.", r:["13.3c","13.3a"], c:["command-roll","order-delivery"], calc:"command"},
  {t:"Subordinate Orders: each Leader with an arriving (or not yet Accepted) Order makes a Command Roll to Accept it. A Leader accepting an Attack Order Reissues it to his involved Divisions, who must Accept it before acting.", r:["13.3c","13.2a"], calc:"command"},
  {t:"A newly Accepted Order replaces any other Order for that Formation.", r:["13.6c"]},
  {t:"Initiative: subordinate Leaders (never the Army Commander) may use a Command Roll to write limited Orders, any time in the Player Turn. One Command Roll per Leader per turn, one purpose only.", r:["13.4a","13.3c"], calc:"command"},
  {t:"Midnight turn: the Army Commander may write any number of Midnight Orders; see Twilight rules.", r:["13.5b"], mid:1},
  {t:"Pre-Set Orders, if that optional rule is in use.", r:["1.9"], opt:"1.9"}
 ]},
 {id:"recovery", n:"2", name:"Command Phase: Recovery", r:["13.7c"], c:["recovery"], steps:[
  {t:"Each Division that must Recover (after Ending Orders: Withdrawal, Deployment, Skedaddle, Fluke Stoppage...) makes the Recovery Base Check, and on a pass the Recovery Roll. All Divisions Recover automatically in the day's first Twilight turn.", r:["13.7c","13.6","13.7"], c:["recovery"], calc:"command"}
 ]},
 {id:"fluke", n:"3", name:"Command Phase: Fluke Stoppage", r:["13.6h"], c:["fluke-stoppage"], steps:[
  {t:"Last Segment of the Command Phase: every Division with Accepted Attack Orders (starting Conditions met) checks the Fluke Stoppage Table: Base Check, and on a fail the Failure Roll. Mind the game's Grace Period.", r:["13.6h"], c:["fluke-stoppage"], calc:"command"},
  {t:"A Fluke Stoppage starts the Ending Order steps right away (Case A in combat: Withdrawal / Deployment / Recovery; Case B on the approach march: stay in position / Recovery).", r:["13.6h","13.7"]}
 ]},
 {id:"activity", n:"4", name:"Activity Phase", r:["2.3"], c:["formation-effects","closing-rolls","combat-table","opening-volley"], steps:[
  {t:"Place this Player Turn's Reinforcements in their Entry Areas per the Order of Arrival (remove any 'Removals' first).", r:["2.2","2.2a","2.2c"]},
  {t:"Consolidation Segment: combine depleted units of the same Brigade (one donor per recipient per segment).", r:["1.3e"]},
  {t:"Zero-led Brigades on Attack or Defensive Orders: one Zero Roll each before any of their units act.", r:["4.1d"], c:["zero-roll"], calc:"command"},
  {t:"Tasks: move, change Formation/Facing, Fire and Charge, Stack by Stack. Moving adjacent to the enemy or Charging needs a Closing Roll.", r:["2.3","7.0","7.1","6.2","6.3"], c:["closing-rolls","formation-effects"], calc:"fire"},
  {t:"Opening Volley Triggers (Formation/Facing change adjacent, firing after moving, not firing after moving adjacent, announcing a Charge): the Inactive Player rolls the Opening Volley.", r:["9.2"], c:["opening-volley","ov-triggers"], calc:"fire"},
  {t:"Fire Combat on the Combat Table: max 8 SPs per hex, adjacent enemy first. Losses, Leader Loss checks, Morale Checks, CBF marking.", r:["9.0","9.1","9.3","9.4"], c:["combat-table","combat-modifiers"], calc:"fire"},
  {t:"Charges: Declaration, Closing Roll, Opening Volley, Leader Loss, Target loss, Target Morale Check with Charge Modifiers, Charge results.", r:["11.1","11.3"], c:["charge-sequence","charge-modifiers"], calc:"morale"},
  {t:"Morale Checks from Combat Table 'M' or loss results; Retreats; Cowardly Legs markers.", r:["10.1","10.3","10.4"], c:["morale-table","morale-modifiers","additive-morale"], calc:"morale"},
  {t:"Artillery: limber/unlimber, Posting, ammunition Depletion and Replenishment, Wagons.", r:["4.2","4.3"], c:["artillery-formation","artillery-leaders"]},
  {t:"Road Columns (Advanced Road Columns optional rule).", r:["7.0e","7.2"], opt:"7.2"},
  {t:"Sound of the Guns ('Attack Drift').", r:["7.3"], opt:"7.3"}
 ]},
 {id:"rally", n:"5", name:"Rally Phase", r:["12.1"], c:["routed-roll","morale-state-effects"], steps:[
  {t:"Step 1: remove the Active Player's Sh, BL and ALL Cowardly Legs markers.", r:["12.1","10.4b"]},
  {t:"Step 2: flip all DG markers to Sh (not in Towns or Over-Stacked hexes).", r:["12.1","1.6b","6.1a"]},
  {t:"Step 3: roll for each Routed Stack: one die + the Morale Value of one Leader in the hex; 5 or more = DG (set Facing and Formation), else stays Routed.", r:["12.1"], c:["routed-roll"], calc:"morale"},
  {t:"Step 4: Failure to Rally: Routed units still within 5 hexes of any enemy Combat Unit retreat until at least 6 hexes away.", r:["12.1"]},
  {t:"Step 5: remove all CBF markers (both levels) from your units.", r:["4.2l","12.1"]},
  {t:"Step 6: Midnight turn only: Rebuild qualified units (living and dead).", r:["12.2"], mid:1}
 ]},
 {id:"end", n:"6", name:"Second Player Turn, then Game Turn End", r:["2.1"], c:["sop"], steps:[
  {t:"Second Player Turn: the other player repeats phases 1-5 with the roles reversed.", r:["2.1"]},
  {t:"Game Turn End: advance the turn marker. Day turns are 15 minutes, Night turns 30 minutes (Night: Visibility 2 hexes, harder Command).", r:["1.4","1.4a","13.5b"]}
 ]}
];
