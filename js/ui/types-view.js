import { CVD_TYPES } from '../config/cvd-types.js';
import { createElement } from './dom.js';

const FACTS = [['Cones affected', 'affected_cone'], ['Severity', 'severity'], ['Inheritance', 'inheritance'], ['How common', 'approximate_prevalence']];

function createFacts(type) {
  const list = createElement('dl');
  const rows = FACTS.map(([label, key]) => [label, type[key]]);
  if (type.common_confusions.length) rows.push(['Often confused', type.common_confusions.join(', ')]);
  for (const [label, value] of rows) list.append(createElement('dt', label), createElement('dd', value));
  return list;
}

function createSubtypes(subtypes) {
  const list = createElement('ul', '', 'subtypes');
  list.append(...subtypes.map(({ name, description }) => {
    const item = createElement('li');
    item.append(createElement('strong', name), createElement('span', description));
    return item;
  }));
  return list;
}

function createSwatches(pairs) {
  const list = createElement('ul', '', 'swatches');
  list.append(...pairs.map(({ figure, background, label }) => {
    const swatch = createElement('i');
    swatch.style.background = `radial-gradient(circle, ${figure} 0 45%, ${background} 47%)`;
    swatch.setAttribute('aria-hidden', 'true');
    const item = createElement('li');
    item.append(swatch, createElement('span', label));
    return item;
  }));
  return list;
}

function createTypeEntry(type) {
  const entry = createElement('article', '', 'cvd-type');
  const more = createElement('details');
  more.append(createElement('summary', 'More details'), createFacts(type));
  if (type.subtypes) more.append(createSubtypes(type.subtypes));
  if (type.example_plate_pairs.length) more.append(createSwatches(type.example_plate_pairs));
  entry.append(createElement('h4', type.name), createElement('p', type.description), more);
  return entry;
}

export function createTypeGuide() {
  const section = createElement('section', '', 'cvd-guide');
  section.append(createElement('h3', 'Types of color vision'),
    createElement('p', 'General reference. This test cannot tell which type you have.', 'muted'));
  for (const category of new Set(CVD_TYPES.map((type) => type.category))) {
    section.append(createElement('h3', category, 'cvd-category'),
      ...CVD_TYPES.filter((type) => type.category === category).map(createTypeEntry));
  }
  return section;
}
