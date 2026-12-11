# v1.7.1 verification results

Executed against the separate v1.7.1 copy. Tests report their method in raw JSON; synthetic DOM/clock tests and actual browser checks are deliberately distinguished.

| Test group | Assertions | Result |
|---|---:|---|
| Treat shipping-code tests | 2,370 | PASS |
| Existing gameplay and upgrade tests | 2,908 | PASS |
| Golden Present integration | 62 | PASS |
| Golden Present engine/probability tests | 50,069 | PASS |
| Animation controls | 194 | PASS |
| Synthetic safe-placement geometry | 2,042 | PASS |
| Actual Chrome general regression | 503 | PASS |
| Actual Chrome treat regression | 779 | PASS |

## Verified coverage

- Exact six approved IDs, fixed prices, price/20 lifetime gates and multipliers; 86 total upgrades. All previous 12 buildings, 80 upgrade definitions, reveal thresholds, standard tiers, clicking rewards and 2.4-billion goal match the baseline.
- All **64 treat ownership subsets**: permanent factor, department rates, total PPS, PPS-based clicks, Frenzy/Click Frenzy/combined modifiers, Lucky Gift cap, no manual Lucky credit, save/reload, reset/cancel. Node test uses actual shipping game code.
- Each treat independently purchasable first; fractional eligibility/affordability boundaries, successful exact deduction, no lifetime deduction, no duplicate purchase or multiplier. Base clicks remain unchanged with zero automatic PPS.
- Completed old-rate ticks settle before buying; new treat bonuses do not apply to the pre-purchase portion of an unfinished tick. Two purchases within a tick and purchases during Frenzy are covered.
- Original v1.7.0 balance, ownership, old upgrades, manual history, playtime, settings, RNG state, gift ID, remaining wait and absolute gift/buff deadlines migrate without editing v1.7.0’s slot. Refresh neither duplicates Lucky nor extends buffs. No offline production.
- All 12 buildings and 86 upgrades bought in actual browser fixtures; individually rounded bulk prices, repeated purchase rejection, 100 rapid manual clicks, gift expiry/missed gifts, victory and Continue Playing verified. Node tests also quote 288 bulk combinations and check 960 glove/click cases.
- Actual Chrome treat test: all 64 subsets, purchased Stats access, touch-style information then explicit Buy, affordability states, one sound request after a valid purchase, no sound on rejected purchase, PNG decoding, square display sizes and no horizontal overflow at 1280/390/320 px. General regression also checks 1920/1366/1024/390/320 layouts.
- Native browser input review: expanded early/mid/late trays, inspected Gingerbread/Peppermint/Yule tooltips, bought Gingerbread, verified immediate PPS increase, and inspected it read-only in Stats. Screenshots are actual rendered Chrome images.
- Native fresh-game review also used real browser localStorage: 25 clicks, first Elf purchase, refresh restoration, all five settings, canceled reset, confirmed reset and reset persistence. The isolated fixture restart was tested separately. The fresh-test and demo labels both read v1.7.1.
- Settings remain enabled and independent with emulated reduced-motion both on/off; v1.7.0 preference migration checked. Existing animations/audio assets and all CSS are unchanged.
- Eight full shipping-code traces: **291,998 comparisons, zero difference**. Another **2,048 modeled playthroughs** reproduce the study. See Simulation-Results.md for assumptions, medians and limitations.

## Quick targeted playtest

Open `Tests/fixtures.html` and choose:

| Fixture | Ready to inspect |
|---|---|
| Early | Gingerbread and Candy Canes affordable; Sugar Cookies visible but unaffordable. |
| Mid | First three treats already owned; Peppermint Bark affordable; later treats visible to save for. |
| Late | First four owned; pudding and Yule Log Cake affordable; all twelve departments revealed. |

Each scene has its own storage prefix. Restart resets only that fixture. Refresh restores its test progress. Normal `index.html` never loads forced test state.

The same selector includes Lucky, Workshop Frenzy, Click Frenzy, missed gifts and combined-buff fixtures. These are reproducible tests, not new normal-game controls.

Optional developer checks (Node, not required for playing):

```
node Tests/Node/test-treats.cjs
node Tests/Node/test-gameplay.cjs
node Tests/Node/test-engine.cjs
node Tests/Node/test-integration.cjs
node Tests/Node/test-animation.cjs
node Tests/Node/test-presentation.cjs
node Tests/Simulation/validate-shipping.cjs
```

Browser harnesses `Tests/browser-regression.html` and `Tests/treat-browser-regression.html` contain Run buttons and JSON results. Same-origin HTTP hosting may be needed for automated iframe access; no server is required by normal gameplay.

See Known-Limitations.md for measurements not performed. Simulations do not prove human enjoyment.
