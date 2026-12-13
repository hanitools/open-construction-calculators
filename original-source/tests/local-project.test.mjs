import assert from 'node:assert/strict';
import test from 'node:test';
import { calculatorDefaults, parseCalculatorProject, serializeCalculatorProject } from '../src/lib/calculators/calculator-project.mjs';
import { normalizeWorkspaceProject, PROJECT_KEYS, QUICK_ROOF_DEFAULTS } from '../src/lib/calculators/workspace-project.mjs';
import { calculatorHandoffLinks, clearLocalProject, loadLocalProject, readCalculatorHandoff, saveLocalProject, storeCalculatorHandoff } from '../src/lib/calculators/public-handoff.mjs';
import { spreadsheetCell, spreadsheetCsv } from '../src/lib/calculators/spreadsheet-csv.mjs';

test('alle sieben Standardprojekte können sicher als JSON geladen werden', () => {
  for (const [slug, key] of Object.entries(PROJECT_KEYS)) {
    const values = slug === 'flachdach' ? QUICK_ROOF_DEFAULTS : calculatorDefaults(key);
    const raw = slug === 'flachdach' ? { schema: 'hani-calculator-project-v1', calculator: key, values }
      : JSON.parse(serializeCalculatorProject(key, values));
    const normalized = normalizeWorkspaceProject(slug, raw);
    assert.deepEqual(normalizeWorkspaceProject(slug, normalized), normalized);
  }
  assert.throws(() => normalizeWorkspaceProject('__proto__', null));
  assert.throws(() => parseCalculatorProject(' '.repeat(200001), 'fenster-rechner'));
});

test('Entwürfe lokal sichern, übertragen und löschen', () => {
  const entries = new Map();
  const storage = {
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
    removeItem: key => entries.delete(key),
  };
  const key = 'fliesen-schnittplan';
  const project = JSON.parse(serializeCalculatorProject(key, calculatorDefaults(key)));
  saveLocalProject(storage, key, project);
  assert.deepEqual(loadLocalProject(storage, key), project);
  const { id } = storeCalculatorHandoff({ slug: key, project, storage });
  assert.match(calculatorHandoffLinks(key, id, { showResult: true }).publicReturn, /^\/fliesen-schnittplan#entwurf=.+&ansicht=ergebnis$/);
  assert.deepEqual(readCalculatorHandoff({ slug: key, id, storage }), project);
  assert.equal(readCalculatorHandoff({ slug: 'fliesen', id, storage }), null);
  clearLocalProject(storage, key);
  assert.equal(loadLocalProject(storage, key), null);
});

test('Fenster-CSV neutralisiert Formelzeichen in Textzellen und behält Zahlen', () => {
  assert.equal(spreadsheetCell(-5), '"-5"');
  assert.equal(spreadsheetCell('Raum "A"; West'), '"Raum ""A""; West"');
  for (const text of ['=1+1', ' +2', '\tText', '\rText', '\uFEFF@Name', '\u200B-1', '＝3']) {
    assert.equal(spreadsheetCell(text), '"' + "'" + text + '"');
  }
  assert.equal(spreadsheetCsv([['Raum', 25]]), '\ufeff"Raum";"25"');
});
