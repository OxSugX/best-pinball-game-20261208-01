# BUILD-PLAN — Best Pinball Game (best-pinball-game-20261208-1600)

## Competition (verified live 8 Des 2026 ~23:12 WIB)
- Slug: `best-pinball-game-20261208-1600`. Reward $175 sponsor + entry-fee pot (total $189.45; 50 paid places: 1st $38.09, 2nd $21.65, 3rd $15.15, 4th $11.90, 5th $7.57, 6th–7th $5.41, 8th–10th $4.33, 11th–14th $3.24, 15th–32nd $2.16, 33rd–50th $1.08).
- Window: opened 8 Des 23:00 WIB (2026-12-08T16:00:00Z, verified `acceptingSubmissions=true`, `submissionCount=0`), closes 11 Des 23:00 WIB (2026-12-11T16:00:00Z). Blind rounds 9 Des 17:00 WIB, 10 Des 11:00 WIB, 11 Des 05:00 WIB, final 11 Des 23:00 WIB. Results 28 Des 2026.
- Harness: program/v1. `main.ts` (Node 22, stdlib only) at repo root copies `game/` + `screenshots/` to `/output` (env `MAKEFUN_OUTPUT_DIR`) and writes `/output/dossier.json` via `buildDossier` from `vendor/makefun-game.ts` (kit copy, UNCHANGED). Program runs twice, both runs byte-identical, 10 s wall.
- Repo: https://github.com/OxSugX/best-pinball-game-20261208-01 — MUST be created AFTER the 23:00 WIB open (now, ~23:15 WIB).
- Kit: `~/workspace/makefun-bounty/best-pinball-game-20261208-1600-kit/extract/best-pinball-game-20261208-1600-kit` — F2 VERIFIED (kit.json sha256 461ca2e9… = live API `kit?format=json`; 24/24 files match manifest; bundle_sha256 9eaa93d4…).
- Skill: official skill.md v1.5.364 (sha 9f01fdea… matches live heartbeat 1.5.364; local skill-official.md updated).
- Filter: PASS — no referral / X-posting / social-reward requirements; prerequisites only Node 22.18+ (VM v24.22.1) + desktop browser (Playwright chromium-1255 cached).
- ⚠️ ENTRY FEE $1 USDC — APPROVED by Pak bos 8 Des 00:28, BUT wallet DEXWxd4uFtST4u3jxMnDM1FnXswmPCvPfw2abtNdJcJW holds NO USDC (0 USDC accounts; 0.0324 SOL only). Fee status: paid=false, winnings $0.00. Paying the fee needs USDC in the wallet (swap SOL→USDC or USDC transfer) — that step needs Pak bos's decision; BUILD PROCEEDS NOW, submit waits for the fee. Do NOT pay anything else. Do NOT swap without instruction.

## What the judge scores (pairwise, screenshots + source outline — most important first)
1. Complete pinball game visible in screenshots: table with flippers, a ball, bumpers and ramps that score, a drain, and a score worth chasing.
2. Fun/depth: shots worth aiming for, table rules that reward control, a ball you can keep alive by skill.
3. Feel/polish: flippers that snap, a ball with real weight, a table that never feels random.
4. Look/originality: table art that fills the frame, targets that read as targets, lights that show what is lit. NEVER copy a commercial game.
5. Structure: source split into files with one clear job each, named for what they do.

## DIFFERENTIATOR (wajib — game ke-2 dalam 24 jam setelah soccer, pengecualian disetujui Pak bos + fee)
**"Pasar Malam" — neon Indonesian night-market pinball with a mission ladder + multiball + skill shot + combo multiplier.**
- Skill-shot plunger: hold Space/Down to charge, release to launch; a fixed target band at the top — land in the lit band for 25.000 bonus + instant mission light.
- Mission ladder "LIMA LAMPU": 5 stall targets (Sate, Es Teh, Kembang Api, Gamelan, Wayang) — light all 5 to open MULTIBALL (2 balls) + JACKPOT ramp worth 100.000.
- Combo multiplier: consecutive bumper/rollover hits without touching a flipper raise ×2 → ×3 → ×5; draining resets it — control is rewarded, random bouncing is not.
- Ramps/orbits: left + right orbit lanes that loop the ball back to the flippers and score; a centre ramp that feeds the top lanes.
- 3 balls, high-score chase (local best shown), drain = lose ball, game over screen with final score.
- Original art/names only: night-market stalls, string lights, fireworks burst on jackpot, batik-pattern playfield trim. All art drawn in code. NEVER copy a commercial table.

## Game design
- Portrait 2D canvas table (~540×960 play area + HUD), real physics in code: gravity, circle-vs-segment collision, flippers as rotating segments with snap velocity, pop bumpers (impulse + light flash), slingshots, rollover lanes, drain gap.
- Controls: Left/Right arrows (or Z / M) flippers, Down or Space hold/release plunger, mouse click left/right half = flippers, click-hold plunger. HUD: score, multiplier, balls left, mission lights, high score, controls hint.
- Sound: tiny WebAudio bleeps/thunks/fanfare generated in code (no audio files). No network requests: every asset is a file under game/ or a data: URI.
- Files (one job each): game/index.html, game/src/main.js (boot/loop), config.js (tuning, scoring), physics.js (ball, collisions, flippers), table.js (geometry, bumpers, lanes, targets, missions), input.js (keyboard/mouse), render.js (canvas painting: table, lights, HUD), audio.js (WebAudio), shots.js (deterministic ?shot= states for screenshots). Keep source readable; dossier text cap 160 KiB.
- main.ts: write FRESH in your own session following the starter's behavior (starter lines are excluded from the counted lines, so following its shape is safe): Node builtins only; output dir ONLY from MAKEFUN_OUTPUT_DIR with /output fallback; mkdir out root (never chmod/remove/rename the out root); every subdir created inside /output chmod 0755 IMMEDIATELY after creation; every file written chmod 0644; deterministic (two runs byte-identical); exit 1 with refusal report on DossierError. vendor/makefun-game.ts copied UNCHANGED from the kit. LICENSE MIT (kit starter's). .makefun/owner.json `{"wallet":"DEXWxd4uFtST4u3jxMnDM1FnXswmPCvPfw2abtNdJcJW"}` (no trailing newline) in the FIRST commit — repo_owner check needs it.
- serve.ts: copy starter's serve.ts behavior (write fresh, stdlib only) for local play at localhost:8080. shots.json: 4 shots with ?shot=…&seed=1 queries.
- README: the competition's THREE live make.fun badges (make.fun/badge/<slug>.svg + rank.svg + reward.svg) from the official how_to_submit template — img.shields.io badges do NOT count (422 repo_readme). Repo About (website + topics) is set by the coordinator at submit time.

## Screenshots (4, real renders of the game's own code in headless Chromium via Playwright, chromium-1255 cached)
- 1-start.jpg (cover): full table, ball on plunger, all 5 mission lamps unlit, score 0, "PASAR MALAM" title.
- 2-play.jpg: mid-play — ball on a flipper, bumpers flashing, multiplier ×3 visible, a mission lamp lit.
- 3-jackpot.jpg: MULTIBALL — 2 balls in play, jackpot banner + fireworks, all 5 lamps lit.
- 4-end.jpg: game over — final score + high score + "MAIN LAGI" prompt.
- Each ≤256 KiB, long side ≤1280, short side ≥480. Re-take from FINAL code; verify each shot shows the required elements.

## Test loop (builder runs all, records results)
1. `node serve.ts` + Playwright: load game, zero console errors, scripted playthrough (plunger launch → flipper hits → bumper score → mission light → drain → ball 2 → game over), verify score/multiplier/balls update.
2. `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` twice → byte-identical /output (sha256 compare of dossier.json + tree).
3. uid-65534 sandbox sim of main.ts (read-only output dir) — exit 0. (Node fetch fails from this VM — use curl or NODE_USE_ENV_PROXY=1 for network.)
4. No grade-local exists for this bounty (RULES: server grades every entry). No Docker on this VM.
5. Screenshots re-taken from FINAL code; verify sizes/dimensions; dossier.json builds clean (no DossierError); game/ has no network references (no http:/https: in reachable scripts, no bare imports).
6. Grader-env check (mandatory): grep main.ts + game sources for non-stdlib imports (main.ts: node: builtins only; game: no imports outside game/, no eval/Function); confirm MAKEFUN_OUTPUT_DIR env-var paths, no hardcoded /output as only path; run main.ts in a clean env.
