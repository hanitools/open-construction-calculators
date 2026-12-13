import { publicHref } from '../site-navigation.mjs';
import { publicCalculator } from '../public-calculators.mjs';
import { normalizeWorkspaceProject } from './workspace-project.mjs';

const TRANSFER_PREFIX = 'hani-rechner-transfer:';
const SAVED_PREFIX = 'hani-rechner-lokal:';
const MAX_BYTES = 200000;
const TRANSFER_TTL = 24 * 60 * 60 * 1000;
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

export const HANDOFF_STORAGE_ERROR = 'HANI_CALCULATOR_HANDOFF_STORAGE_UNAVAILABLE';

function boundedProject(slug, project) {
  const data = normalizeWorkspaceProject(slug, project);
  if (new TextEncoder().encode(JSON.stringify(data)).length > MAX_BYTES) {
    throw Error('Die Projektdatei darf höchstens 200 kB groß sein.');
  }
  return data;
}

function readBounded(storage, key) {
  const raw = storage.getItem(key);
  if (!raw || new TextEncoder().encode(raw).length > MAX_BYTES + 512) return null;
  return JSON.parse(raw);
}

export function calculatorHandoffLinks(slug, id, { showResult = false } = {}) {
  const calculator = publicCalculator(slug);
  if (!calculator || typeof id !== 'string' || !UUID.test(id)) throw Error('Ungültiger Rechner-Entwurf.');
  const fragment = new URLSearchParams({ entwurf: id });
  if (showResult) fragment.set('ansicht', 'ergebnis');
  return { publicReturn: publicHref(calculator.path + '#' + fragment) };
}

export function storeCalculatorHandoff({ slug, project, storage }) {
  const data = boundedProject(slug, project);
  try {
    const id = globalThis.crypto.randomUUID();
    // At most one temporary transfer per target calculator. The URL token
    // distinguishes it from earlier transfers to the same calculator.
    (storage ?? globalThis.localStorage).setItem(TRANSFER_PREFIX + slug, JSON.stringify({ id, at: Date.now(), project: data }));
    return { id };
  } catch {
    throw Object.assign(Error('Der lokale Browserspeicher ist gesperrt oder voll.'), { code: HANDOFF_STORAGE_ERROR });
  }
}

export function readCalculatorHandoff({ slug, id, storage }) {
  if (!publicCalculator(slug) || typeof id !== 'string' || !UUID.test(id)) return null;
  try {
    const entry = readBounded(storage ?? globalThis.localStorage, TRANSFER_PREFIX + slug);
    const age = Date.now() - entry?.at;
    if (entry?.id !== id || !Number.isFinite(age) || age < 0 || age >= TRANSFER_TTL) return null;
    return boundedProject(slug, entry.project);
  } catch {
    return null;
  }
}

export function saveLocalProject(storage, slug, project) {
  storage.setItem(SAVED_PREFIX + slug, JSON.stringify(boundedProject(slug, project)));
}

export function loadLocalProject(storage, slug) {
  const value = readBounded(storage, SAVED_PREFIX + slug);
  return value && boundedProject(slug, value);
}

export function clearLocalProject(storage, slug) {
  storage.removeItem(SAVED_PREFIX + slug);
}
