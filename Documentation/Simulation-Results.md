# Comparative gameplay simulations

Re-ran **2,048 complete simulated playthroughs**: 128 identical random seeds × eight policies × two configurations (v1.7.0 control and approved six treats). All values below are medians. Times are mm:ss, rounded for display. Raw seconds, transaction timing, manual contributions, Golden Present rewards and purchase data are in `Tests/results/comparative-simulations.json`.

| Simulated policy | v1.7.0 median | v1.7.1 median | Manual share | Reindeer stage | Star stage |
|---|---:|---:|---:|---:|---:|
| Casual | 63:25 | 60:04 | 1.43% | 24:10 | 4:16 |
| Active 3/s | 26:31 | 22:21 | 14.75% | 10:42 | 2:10 |
| Active 5/s | 24:13 | 20:36 | 22.61% | 9:32 | 1:54 |
| Active 10/s | 20:35 | 17:53 | 37.11% | 7:38 | 1:27 |
| Strategic 3/s | 20:22 | 17:58 | 14.53% | 7:46 | 1:38 |
| Strategic 5/s | 18:44 | 16:35 | 22.53% | 7:00 | 1:25 |
| Strategic 10/s | 16:18 | 14:33 | 36.91% | 6:03 | 1:12 |
| Mostly idle | 57:49 | 55:23 | 0.00% | 18:56 | 2:46 |

The recommended configuration exactly reproduces all 1,024 previously approved study runs: completion times, upgrade purchase times and first building purchase times. No price, requirement, reward or completion-goal change was needed. All modeled runs purchased the six treats before victory; this is not a prerequisite imposed by the game.

Shipping validation independently replayed eight complete model action traces against the actual delivered `classic.js` and `golden-presents.js`, using an isolated DOM and clock. All 291,998 state comparisons matched with zero numerical difference. This verifies implementation/model agreement on those traces; it is not 2,048 real browser playthroughs. Mid-tick treat accounting is separately tested with purchases 250/500 ms into a tick, including Frenzy. Audited shopping policies purchase on ordinary whole-second ticks, so this safety fix does not change their results.

## Reproducible assumptions

- Casual: one click every three seconds; shops every 15 seconds; sometimes chooses affordable upgrades, otherwise a choice among the newest three departments. Notices 65% of Golden Presents, with 1–6 s reaction delay.
- Active: 3/5/10 clicks per second; shops every two seconds; may save up to 25 s for a new department or 10 s for the cheapest upgrade. Notices 95% of Golden Presents, reacting in 0.75–2 s.
- Strategic: 3/5/10 clicks per second; shops every second; compares waiting plus cost against marginal income, and considers short ownership bundles near upgrade milestones. Same Golden Present attention as active.
- Mostly idle: 25 initial clicks to buy an Elf; then no manual clicks. Returns for 10 s every 120 s, making at most six purchases per visit. The game stays visible/open; it collects surviving Golden Presents during visits. No offline production is modeled or implemented.
- Same seed list and exact shipping Golden Present probability/reward engine as the research. Different treat opportunities may shift reward outcomes through natural timing; no guaranteed sequences are inserted.
- “Reindeer/Star stage” means elapsed time from the first purchase of that department until victory. Shares are lifetime manual earnings / total lifetime earnings, including boosted clicks but excluding Lucky Gift.

## Rerun

Optional developer commands from the game folder, with Node installed:

```
node Tests/Simulation/validate-shipping.cjs
node Tests/Simulation/compare.cjs
```

The first replays eight actual-game traces. The second runs the 2,048 fast-model comparisons. It can take several minutes. Neither touches normal game saves. These tools are not needed to play.
