const CSV_COLUMNS = ['trialNumber', 'axisName', 'family', 'level', 'digit', 'answer', 'correct', 'reactionMs', 'firstKeyMs', 'typingMs', 'keyCount', 'inputMethod', 'clearCount', 'plateSeed', 'timestamp'];

function download(content, filename, type) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([content], { type }));
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

// Spreadsheet apps run cells that start with these characters as formulas.
const toCell = (value) => `"${String(value ?? '').replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;

export const exportJson = (session) =>
  download(JSON.stringify(session, null, 2), 'chromasense-results.json', 'application/json');

export function exportCsv({ trials }) {
  const rows = trials.map((trial) => CSV_COLUMNS.map((column) => toCell(trial[column])).join(','));
  download([CSV_COLUMNS.join(','), ...rows].join('\n'), 'chromasense-results.csv', 'text/csv');
}
