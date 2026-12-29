const axis = (id, category, name, shortName, description, fgColor, bgColor) =>
  ({ id, category, name, shortName, description, fgColor, bgColor, enabled: true });

export const DEFAULT_AXES = [
  axis('shot_magenta_green', 'Screenshot', 'Magenta / Green (Deutan/Protan Classic)', 'Magenta / Green', 'Magenta digit on emerald green dots.', '#c943a0', '#48764c'),
  axis('shot_rose_gray', 'Screenshot', 'Rose / Gray (Deutan Neutral)', 'Rose / Gray', 'Rosy pink digit on mid-gray dots.', '#cf5078', '#7a7a7c'),
  axis('shot_mauve_gray', 'Screenshot', 'Muted Mauve / Gray (Low-Contrast Protan)', 'Mauve / Gray', 'Dusty mauve digit on gray dots.', '#9b7b92', '#7d7c7e'),
  axis('shot_sage_gray', 'Screenshot', 'Ultra-Subtle Sage / Gray (Borderline)', 'Sage / Gray', 'Faint sage digit on matching gray dots.', '#6d7b6f', '#7c7d7c'),
  axis('shot_pink_teal', 'Screenshot', 'Rose-Pink / Teal-Green', 'Pink / Teal', 'Teal digit on rose-pink dots.', '#3a917d', '#d15c82'),
  axis('protanomaly_mild', 'Protan', 'Protanomaly (Mild Red-Weak)', 'Protanomaly', 'Muted crimson against olive green.', '#c0392b', '#6b8e23'),
  axis('protanopia_strong', 'Protan', 'Protanopia (Strong Red-Blind)', 'Protanopia', 'Core red-green confusion pair.', '#e63946', '#4d7c0f'),
  axis('deuteranomaly_mild', 'Deutan', 'Deuteranomaly (Mild Green-Weak)', 'Deuteranomaly', 'Sage digit on warm coral.', '#6d9b7c', '#e76f51'),
  axis('deuteranopia_strong', 'Deutan', 'Deuteranopia (Strong Green-Blind)', 'Deuteranopia', 'Forest green on deep rose.', '#2d6a4f', '#b53864'),
  axis('tritanomaly_mild', 'Tritan', 'Tritanomaly (Mild Blue-Weak)', 'Tritanomaly', 'Cyan digit on lime green.', '#06b6d4', '#84cc16'),
  axis('tritanopia_strong', 'Tritan', 'Tritanopia (Strong Blue-Blind)', 'Tritanopia', 'Yellow digit on violet.', '#eab308', '#7e22ce'),
  axis('neutral_cyan_gray', 'Subtle/Threshold', 'Cyan / Neutral Gray', 'Cyan / Gray', 'Red-green neutral confusion point.', '#5698a3', '#7d8285'),
  axis('ishihara_yg_or', 'Protan', 'Yellow-Green / Orange-Red', 'YG / Orange-Red', 'Classic transformation plate palette.', '#e86a33', '#86a832'),
  axis('tritan_blue_purple', 'Tritan', 'Blue / Purple (Cone Crossover)', 'Blue / Purple', 'Blue digit on purple.', '#2563eb', '#6d28d9'),
  axis('rg_orange_olive', 'Deutan', 'Orange / Olive (Luminance Match)', 'Orange / Olive', 'Brightness-matched red-green pair.', '#d97724', '#7f8c3a'),
  axis('achromat_slate', 'Subtle/Threshold', 'Achromatopsia / Rod Monochromacy', 'Achromatopsia', 'Two slate tones that differ in brightness only.', '#94a3b8', '#64748b'),
];

const RED_GREEN_EXTRAS = ['shot_magenta_green', 'shot_pink_teal'];
const SUBTLE_EXTRAS = ['shot_mauve_gray', 'shot_sage_gray', 'shot_rose_gray'];
const CLASSIC = ['protanopia_strong', 'deuteranopia_strong', 'tritanopia_strong'];

export const PRESETS = {
  'All': () => true,
  'Screenshot 5': ({ category }) => category === 'Screenshot',
  'Classic 3': ({ id }) => CLASSIC.includes(id),
  'Red-Green': ({ id, category }) => ['Protan', 'Deutan'].includes(category) || RED_GREEN_EXTRAS.includes(id),
  'Blue-Yellow': ({ category }) => category === 'Tritan',
  'Subtle': ({ id, category }) => category === 'Subtle/Threshold' || SUBTLE_EXTRAS.includes(id),
};
