[![make.fun](https://make.fun/badge/news-image-20261206.svg)](https://make.fun/c/news-image-20261206)
[![make.fun](https://make.fun/badge/news-image-20261206/yusfiyan/news-image-20261206/rank.svg)](https://make.fun/c/news-image-20261206)
[![make.fun](https://make.fun/badge/news-image-20261206/yusfiyan/news-image-20261206/reward.svg)](https://make.fun/c/news-image-20261206)

# The World in One Day — Sunday 6 December 2026

A one-page newspaper front page summing up Sunday 6 December 2026 in a single
image. One program, no dependencies: `main.ts` (Node 22 standard library only)
draws the page with a hand-built 5×7 bitmap font and a hand-rolled PNG
encoder, and writes exactly one 1024×1024 PNG. No network, no randomness, no
clock — two runs produce byte-identical output. The lead story gets the
biggest headline and an orbital-diagram illustration (Earth arc, satellite,
intercept burst); the six other stories run as short briefs in a two-column
grid, with the day's key figures in a strip along the bottom. This is the
second version of the entry: it leads with the Reuters satellite exclusive,
first reported on 6 December, rather than the Fort Hood execution.

## Run

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
# writes out/entry.png (1024x1024, under 1 MiB)
```

## The seven stories

1. **China's Satellite Shot** — Reuters exclusive, first reported 6
   December: China tested a satellite-based missile interception in late
   October, firing a projectile from a satellite in orbit.
2. **Firing Squad at Fort Hood** — US military executes Fort Hood shooter
   Nidal Hasan by firing squad, the first US military execution by firing
   squad since 1961.
3. **Eight Dead at Pakistan Mine** — Militants attack a Barrick gold mine in
   Balochistan; eight killed, including three foreign nationals. Hostages
   slain.
4. **Tunnel Fire Kills 26** — A blaze in an expressway tunnel in eastern
   China kills 26 people.
5. **Bitcoin Below $42,000** — Bitcoin falls below $42,000 for the first time
   in three years.
6. **600,000 Russians Killed** — UK spy chief says over 600,000 Russian
   troops have been killed in Ukraine, and accuses Russia of sabotage,
   assassinations and cyber attacks.
7. **Houthis Threaten Riyadh** — The Saudi-led coalition launches a response
   as Houthis threaten Riyadh and claim strikes on Jeddah port.

The day in numbers: 26 dead · 8 dead · $42,000 · 600,000 · first since 1961.

## License

SPDX-License-Identifier: MIT — see LICENSE.
