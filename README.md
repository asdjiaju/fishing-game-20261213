# Lanternfin Cove

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/asdjiaju/fishing-game-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/asdjiaju/fishing-game-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

An original fishing game for the make.fun bounty
[Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200),
built as plain static files that play offline in a desktop browser.

One dock, three waters, twelve fish — and dusk is coming. Pick a spot
(Reed Shallows, Sunken Arch, Deep Lantern) and a bait, charge the cast and
release it in the gold zone, read the nibbles from the real bite, then hold
and ease off through the surges to land the fish without snapping the line.
Every catch is weighed, priced and entered in the catch log; coins buy better
bait, a willow rod, braided line and the cove lantern. Earn 560 coins before
20:00, then fish the next dawn.

## Play

Serve the game folder with any static server, or use the bundled one:

```sh
node serve.ts
# open http://localhost:8080
```

- **1 / 2 / 3** — choose a fishing spot
- **Q / W / E** — choose bait
- **Hold SPACE or mouse** — charge the cast; release in the gold zone
- **SPACE / click on the splash** — strike; nibbles are a trap
- **Hold / release** — reel in, easing off when the fish surges
- **S** — shop, **L** — catch log, **M** — mute

All art is painted in canvas code and all sound is synthesized with WebAudio;
the game loads nothing from the network.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library.

## License

MIT — see [LICENSE](LICENSE).
