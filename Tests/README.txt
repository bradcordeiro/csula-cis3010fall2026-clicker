ISOLATED v1.7.0 TESTS

For normal gameplay open ../index.html. It never loads fixture-init.js,
fixture-driver.js, browser-regression.js, or any Node test file.

MANUAL FIXTURES (no software required)
Open fixtures.html. Choose a scenario and click Restart this fixture to reset
only that scenario. A fixed saved RNG state makes the next reward reproducible.
- Lucky: collect once; current/lifetime increase, manual total does not.
- Workshop Frenzy: collect; PPS x7 for 10 real seconds; gloves benefit too.
- Click Frenzy: collect; full clicking reward x77 for 13 real seconds.
- Missed: do not collect for 13 seconds; ordinary production only, new waiting cycle.
- Combo: an existing Workshop Frenzy plus a deterministic Click Frenzy; check formulas.
  This synthetic overlap cannot occur with ordinary 75s minimum waiting and 10/13s buffs.
- Pending: saved remaining wait 100s, useful for hide/close/refresh checks.
Refresh while a buff is active: the original deadline remains, not a new duration.
Refresh after a claim: the claimed gift does not return. Close the fixture for
more than 13s: expired gifts/buffs stay expired and no closed-time production is paid.
If a browser isolates local-file frames, open fixture-game.html?case=lucky (or
frenzy/click/missed/combo/pending) directly. Each case saves in an isolated fixture
namespace. If local storage is unavailable these tests cannot check persistence.
Opening Restart clears only the selected test scenario, never actual progress.

OPTIONAL AUTOMATED CODE CHECKS (Node.js; not required to play)
From the game folder run: node Tests/Node/run-all.cjs
No packages or external dependencies required. Outputs go in Tests/results/.
Tests execute shipping code in a simulated clock/DOM and use a reference copy of
v1.6.10a; they are not browser-rendering, audio or human-enjoyment tests.
Simulation/ retains the prior audit's unchanged purchasing policies/model. Its
historical alternatives are reference-only; recommended.json supplies current values.

OPTIONAL BROWSER HARNESS - NOT EXECUTED IN THIS SESSION
browser-regression.html loads the actual fixture in an iframe, using an isolated
Map for storage and a fake Date clock for fast reward timing. A same-origin local
HTTP preview is needed for automatic parent/iframe access in restrictive browsers.
Click Run regression, inspect PASS/FAIL JSON at the bottom. Read its method field;
emulated hidden/reduced states do not prove native OS behavior. This harness is
supplied as a reproducible tool, not a claimed passing browser result.

There is no route/query parameter for forced rewards in the normal index.html.
Only this separate fixture entry loads test hooks and deterministic saves.
