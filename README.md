# ChromaSense

Adaptive color plate game. Not a color-blindness diagnosis.

## Run

    python -m http.server

Open http://localhost:8000, or open the single-file build directly.

Keys: 0-9 type, Enter submit, Backspace clear, U unsure, N nothing.

Made by @drnx64

## Method

Adaptive staircase along protan, deutan and tritan confusion lines with random dot brightness. Uses QUEST (Bayesian) threshold estimates; Adaptive length (20 to 44 plates) by default. Not calibrated against any clinical test.

## Develop

    npm test          # simulated players
    python build.py   # rebuild the single-file version
