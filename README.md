# ChromaSense

Adaptive color plate game. Not a color-blindness diagnosis.

## Run

Open `index.html`, or host the folder (GitHub Pages works).

After editing anything in `js/`, run `npm run build` to update `js/app.bundle.js` and the single-file build.

Keys: 0-9 type, Enter submit, Backspace clear, U unsure, N nothing.

Made by @drnx64

## Method

Adaptive staircase along protan, deutan and tritan confusion lines with random dot brightness. Uses QUEST (Bayesian) threshold estimates; Adaptive length (20 to 44 plates) by default. Not calibrated against any clinical test.

## Develop

    npm test          # simulated players
    npm run build     # rebuild the bundle and single-file version
