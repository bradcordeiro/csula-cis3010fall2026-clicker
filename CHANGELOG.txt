# v1.7.1 — Christmas Treat Upgrades

Six approved, independently purchasable treats join the existing price-sorted Store: five +5% production bonuses and a +10% Yule Log Cake. All six multiply to ×1.40390971875 (about 40.39% more workshop production). There are now 86 permanent upgrades.

Modified runtime files:

| File | Purpose |
|---|---|
| `classic.js` | Exact treat IDs/prices/lifetime gates/effects; derive factor from purchased IDs; apply once to department and total production; distinguish treats from clicking upgrades; keep pre-purchase partial seconds at their original rate; separate save key and v1.7.0 migration including Golden Present deadlines. |
| `classic-ui.js` | Use treat flavor text and include treats in the existing non-department Stats collection. Its old “Clicking upgrades” heading becomes “Workshop upgrades”; no separate treat section is added. |
| `index.html` | Version label and existing collection total updated to 86. |
| `conveyor-motion.js`, `atmosphere.js` | Separate v1.7.1 settings keys with copy-on-first-load fallback from v1.7.0. Rendering and animation rules unchanged. |
| `demo.js` | Existing demo uses the v1.7.1 test save slot. |
| `art/upgrades/treats/*.png` | Six original 96×96 RGBA upgrade icons. |

Existing stylesheets, Golden Present engine and renderer, all previous artwork, and every audio file remain byte-identical to v1.7.0. No new setting, treat category, panel, counter, mechanic or balance adjustment was added. Existing Stats totals naturally include the new upgrades.

Treats are saved as purchased upgrade IDs in the existing schema. The global multiplier itself is never saved or incremented. Reset clears those IDs. A treat purchase settles completed production first; unfinished tick accounting prevents retroactive bonus earnings without creating another production timer.

Test files and fixtures are isolated under `Tests/`; normal `index.html` loads none of them. Golden Present test states and forced reward seeds exist only in test entries.
