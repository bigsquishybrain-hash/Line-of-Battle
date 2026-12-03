# Line of Battle Rules Assistant

A static, offline-capable web app for MMP's **Line of Battle** Series Rules v3.0 and its games (None but Heroes, Last Chance for Victory, To Take Washington, No Turning Back): turn tracker, Fire / Closing Roll / Opening Volley, Charge & Morale (Additive Morale, Leader Loss, Rally), Command (Command Roll, Order Delivery, Fluke Stoppage, Recovery, Zero Roll), searchable series and game rules with errata, Ask (Claude), chart pop-outs and page scans.

Served by GitHub Pages from the repo root (`main`, `/`). Part of the [Rules Desk](https://bigsquishybrain-hash.github.io/Rules-Desk/).

## Rebuild
- `tools/build_rules.py SRC data/rules.js`, `tools/build_docs.py`, `tools/build_images.py SRC .` rebuild the data from the PDFs (SRC = the folder of rule PDFs).
- Edit `tools/src/p1.js`..`p4.js`, then `python3 tools/assemble.py` (writes `app.js` and regenerates `sw.js`).
