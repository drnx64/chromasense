import { generatePlate } from '../core/generator.js';
import { pickDigit } from '../core/adaptive.js';
import { createButton } from './dom.js';

const ROUNDS = [['protan', 0.7], ['deutan', 0.3], ['tritan', 0.14]];

export function createTeaser(view, choices, title, text, getDensity) {
  let round = 0;
  let hits = 0;
  const play = () => {
    if (round === ROUNDS.length) {
      title.textContent = `You read ${hits} of ${round}`;
      text.textContent = 'The full test finds your faintest color.';
      const again = createButton('Play again', () => { round = hits = 0; play(); }, 'button button-primary');
      return choices.replaceChildren(again);
    }
    const [family, level] = ROUNDS[round];
    const digit = pickDigit(null, 'single');
    const options = new Set([digit]);
    while (options.size < 4) options.add(pickDigit(digit, 'single'));
    title.textContent = 'What number is this?';
    text.textContent = `Plate ${round + 1} of 3. Each one is fainter.`;
    view.show({ dots: generatePlate({ digit, family, level, dotDensity: getDensity() }) });
    const answer = (value) => { hits += value === digit; round += 1; view.leave(play); choices.replaceChildren(); };
    choices.replaceChildren(...[...options].sort().map((value) => createButton(String(value), () => answer(value))),
      createButton("Can't see it", () => answer(null)));
  };
  return play;
}
