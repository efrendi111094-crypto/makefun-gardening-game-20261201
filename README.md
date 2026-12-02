# makefun-gardening-game-20261201

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/efrendi111094-crypto/makefun-gardening-game-20261201/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/efrendi111094-crypto/makefun-gardening-game-20261201/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Sunnybrook Hollow — grow 10 crops across 4 seasons, water them, feed them compost, chase off aphids, slugs and crows, sell the harvest at the market stall and finish villager orders for big coin. 10 crops, 7 tools, 4 seasons, 5 weather moods, a living market with drifting prices, 3 villager orders a day, 7 garden upgrades, and a 28-day year to master. No build step, no network — plain static files under game/, with synthesized WebAudio sound.

## Run it

Serve `game/` with any static server and open `game/index.html` in a desktop browser, for example:

```sh
python3 -m http.server --directory game 8080
```

Then open http://127.0.0.1:8080/ — click to begin.

Or serve it with Node:

```sh
node serve.ts
```

Then open http://localhost:8080/.

**Controls:** Click a tool, then click a bed · 1–7 select tools · WASD / arrows walk the gardener · Space / E use the tool on the bed underfoot · N sleep (end the day) · U upgrades · H how to play · M mute · Esc close panels · Click the pond to refill the watering can · Click the market stall to buy seeds and sell harvest.

**The loop:** Hoe grass into beds → plant seeds → water (wet soil grows faster) → feed compost for +50% yield → spray pests → harvest when crops sparkle READY → sell at the stall or deliver villager orders → buy upgrades (bigger can, sprinkler, scarecrow, beehive, greenhouse, a new field) → sleep and let the garden grow overnight. Each crop loves its own season: tomatoes and chili want summer, pumpkins pay double in autumn, carrots and potatoes survive winter. Rain waters every bed for free; heatwaves dry the soil twice as fast.

---

<sub>Entered on [make.fun](https://make.fun/?ref=tzrh51cg&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
