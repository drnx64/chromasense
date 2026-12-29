import { CVD_TYPES } from './cvd-types.js';

// Only types with colored confusion pairs can be screened. Total color blindness is judged from both families.
const FAMILIES = { protan: ['protanomaly', 'protanopia'], deutan: ['deuteranomaly', 'deuteranopia'], tritan: ['tritanomaly', 'tritanopia'] };

export const DEFAULT_AXES = Object.entries(FAMILIES).flatMap(([family, ids]) => ids.flatMap((id) =>
  CVD_TYPES.find((type) => type.id === id).example_plate_pairs.map(({ figure, background, label }, index) =>
    ({ id: `${id}_${index}`, family, name: label, fgColor: figure, bgColor: background }))));
