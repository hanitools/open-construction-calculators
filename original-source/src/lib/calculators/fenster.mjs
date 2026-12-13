import { ceilQuantity } from './quantity-math.mjs';

export const WINDOW_OPENINGS = [
  ['dk', 'Dreh-Kipp-Fenster'],
  ['fixed', 'Festverglasung'],
  ['lift', 'Hebeschiebe-Tür'],
  ['front-door', 'Haustür'],
  ['inside-door', 'Innentür mit Zarge'],
  ['garage', 'Garagentor'],
];

export const WINDOW_SUBSTRATES = [
  ['concrete', 'Beton ≥ C12/15', 'Rahmenbefestigung nach Projekt- und Systemvorgabe'],
  ['brick', 'Vollziegel / Kalksandstein', 'Rahmenbefestigung nach Projekt- und Systemvorgabe'],
  ['hollow', 'Hochlochziegel', 'Rahmenbefestigung nach Projekt- und Systemvorgabe'],
  ['aerated', 'Porenbeton', 'Rahmenbefestigung nach Projekt- und Systemvorgabe'],
  ['wood', 'Holzrahmenbau', 'Rahmenbefestigung nach Projekt- und Systemvorgabe'],
];

export const WINDOW_MATERIALS = [
  ['pvc', 'Kunststoff (PVC)'],
  ['wood', 'Holz'],
  ['aluminium', 'Aluminium'],
  ['wood-aluminium', 'Holz-Aluminium'],
];

export const WINDOW_GLAZING = [
  ['double', '2-fach Wärmedämmverglasung'],
  ['triple', '3-fach Wärmedämmverglasung'],
  ['sound', 'Schallschutzverglasung'],
  ['safety', 'Sicherheitsverglasung / VSG'],
];

export const WINDOW_QUALITY = [
  ['budget', 'Budget'],
  ['standard', 'Standard'],
  ['premium', 'Premium'],
  ['passive', 'Passivhaus'],
];

export const WINDOW_MANUFACTURERS = [
  ['', 'Marke offen / noch nicht festgelegt'],
  ['veka', 'VEKA'],
  ['koemmerling', 'Kömmerling'],
  ['schueco', 'Schüco'],
  ['internorm', 'Internorm'],
  ['salamander', 'Salamander'],
  ['weru', 'Weru'],
  ['hoermann', 'Hörmann'],
  ['groke', 'Groke'],
  ['herholz', 'Herholz'],
  ['custom', 'Anderer Hersteller'],
];

function labelFor(options, value, fallback = '') {
  return options.find(([key]) => key === value)?.[1] || fallback || value || '';
}

/** Validate public core inputs as well as the UI; invalid dimensions must not create supplies. */
export function validateWindowRows(rows) {
  if (!Array.isArray(rows) || rows.length > 500) return ['Höchstens 500 Elementpositionen als Liste angeben.'];
  const number = value => typeof value === 'number' || (typeof value === 'string' && value.trim()) ? Number(value) : NaN;
  const errors = [];
  rows.forEach((row, index) => {
    const width = number(row?.width), height = number(row?.height), quantity = number(row?.quantity), label = `Position ${index + 1}`;
    if (![width, height].every(n => Number.isFinite(n) && n >= 300 && n <= 6000)) errors.push(`${label}: Breite und Höhe müssen zwischen 300 und 6000 mm liegen.`);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1000) errors.push(`${label}: Menge muss eine ganze Zahl von 1 bis 1000 sein.`);
    if (!WINDOW_OPENINGS.some(([key]) => key === row?.opening)) errors.push(`${label}: Unbekannte Elementart.`);
    if (row?.separateSillSealing !== undefined && typeof row.separateSillSealing !== 'boolean') errors.push(`${label}: Ungültige Auswahl zum unteren Anschluss.`);
    if (!WINDOW_SUBSTRATES.some(([key]) => key === row?.substrate)) errors.push(`${label}: Unbekannter Befestigungsuntergrund.`);
  });
  return errors;
}

export function calculateWindowNeeds(rows = [], { bandReservePercent = 10 } = {}) {
  const errors = validateWindowRows(rows);
  if (typeof bandReservePercent !== 'number' || !Number.isFinite(bandReservePercent) || bandReservePercent < 0 || bandReservePercent > 40) {
    errors.push('Die Längenreserve für Band und Folie muss zwischen 0 und 40 % liegen.');
  }
  const empty = { elements: 0, circumference: 0, sealingLengthM: 0, bandReservePercent, elementPositions: [], supplies: [], warnings: [] };
  if (errors.length) return { ...empty, valid: false, errors };
  const anchors = new Map(), warnings = [], elementPositions = [];
  let circumference = 0, sealingLengthM = 0, separateSillLengthM = 0, elements = 0, innerSillLength = 0, outerSillLength = 0, innerSills = 0, outerSills = 0;

  rows.forEach((row, index) => {
    const quantity = Number(row.quantity), widthMm = Number(row.width), heightMm = Number(row.height);
    const widthM = widthMm / 1000, heightM = heightMm / 1000, singlePerimeter = 2 * (widthM + heightM);
    const openingLabel = labelFor(WINDOW_OPENINGS, row.opening, 'Fenster / Tür');
    const materialLabel = labelFor(WINDOW_MATERIALS, row.material, 'Material offen');
    const glazingLabel = labelFor(WINDOW_GLAZING, row.glazing, 'Verglasung offen');
    const qualityLabel = labelFor(WINDOW_QUALITY, row.quality, 'Qualität offen');
    const manufacturerLabel = labelFor(WINDOW_MANUFACTURERS, row.manufacturer, '');
    const positionLabel = row.room || `Position ${index + 1}`;
    const configuration = [
      `${widthMm} × ${heightMm} mm`, materialLabel,
      !['inside-door', 'garage'].includes(row.opening) ? glazingLabel : '',
      manufacturerLabel ? `${manufacturerLabel}${row.model ? ` ${row.model}` : ''}` : qualityLabel,
      row.rc2 ? 'RC2 angefragt; geprüfter Element- und Montageaufbau erforderlich' : '', row.remark || '',
    ].filter(Boolean).join(' · ');
    elements += quantity;
    elementPositions.push({ name: `${positionLabel} · ${openingLabel}`, basis: configuration, quantity, unit: 'Stk', kind: 'element' });

    if (row.rc2) warnings.push(`${positionLabel}: RC2 erfordert den Nachweis des gesamten Elements einschließlich Beschlägen, geeigneter Sicherheitsverglasung und Montage. Zwei-/Dreifachglas oder die Angabe VSG allein belegen keine RC2-Eignung.`);
    if (row.opening === 'lift' && widthMm > 3000) warnings.push(`${positionLabel}: Hebeschiebe-Element über 3 m – tragenden Schwellenuntergrund prüfen.`);
    if (['front-door', 'inside-door', 'garage'].includes(row.opening) && !row.manufacturer) warnings.push(`${positionLabel}: Hersteller und Modell vor der Anfrage festlegen oder ausdrücklich offen lassen.`);
    if (row.opening === 'inside-door') {
      warnings.push(`${positionLabel}: Innentür als Element einschließlich Zarge erfasst. Lieferumfang von Bändern, Schloss und Drücker prüfen; kein zusätzliches Beschlagset automatisch berechnet.`);
      return;
    }
    if (row.opening === 'garage') {
      warnings.push(`${positionLabel}: Garagentor-Montage und Befestigung ausschließlich nach Tor-/Herstellerplanung. Kein Fenster-Anschlussmaterial oder Fensterbankzubehör automatisch berechnet.`);
      return;
    }
    circumference += singlePerimeter * quantity;
    sealingLengthM += (singlePerimeter - (row.separateSillSealing ? widthM : 0)) * quantity;
    if (row.separateSillSealing) separateSillLengthM += widthM * quantity;
    const rate = ['lift', 'front-door'].includes(row.opening) ? 5 : 3;
    const current = anchors.get(row.substrate) || { quantity: 0, rates: new Set() };
    // Every element needs an integer number of fixings; aggregate only after per-element rounding.
    current.quantity += ceilQuantity(singlePerimeter * rate) * quantity; current.rates.add(rate); anchors.set(row.substrate, current);
    const sillsApplicable = ['dk', 'fixed'].includes(row.opening);
    if (!sillsApplicable && (row.innerSill || row.outerSill)) warnings.push(`${positionLabel}: Fensterbankauswahl bei Tür-/Hebeschiebeelement nicht übernommen; Schwellenanschluss separat planen.`);
    if (sillsApplicable && row.innerSill) { innerSills += quantity; innerSillLength += (widthM + .07) * quantity; }
    if (sillsApplicable && row.outerSill) { outerSills += quantity; outerSillLength += (widthM + .04) * quantity; }
  });

  const supplies = [];
  if (circumference > 0) {
    const bandQuantity = ceilQuantity(sealingLengthM * (1 + bandReservePercent / 100));
    const scope = separateSillLengthM > 0
      ? ` · ${separateSillLengthM.toFixed(2)} m unterer Anschluss separat`
      : ' vierseitiger Rahmenumfang';
    const bandBasis = `${sealingLengthM.toFixed(2)} m${scope} + ${bandReservePercent} % Längenreserve; Schwelle separat prüfen`;
    supplies.push(
      { name: 'Anschlussband außen, Eignung gemäß Anschlusssystem', basis: bandBasis, quantity: bandQuantity, unit: 'm', kind: 'accessory' },
      { name: 'Anschlussfolie innen, Eignung gemäß Anschlusssystem', basis: bandBasis, quantity: bandQuantity, unit: 'm', kind: 'accessory' },
      { name: 'Fugenfüllstoff / Montageschaum nach Systemvorgabe', basis: 'Pauschalansatz 1 Dose je 25 m Anschlussfuge; Fugentiefe/-breite und Produktausbeute fehlen', quantity: ceilQuantity(circumference / 25), unit: 'Dose', kind: 'accessory' },
    );
    if (separateSillLengthM > 0) warnings.push('Separat markierte untere Anschlüsse sind aus Band und Folie abgezogen. Schwellenabdichtung und ihre Materialien gesondert planen. Schaum- und Befestigungsansatz basieren weiterhin auf dem Rahmenumfang.');
    warnings.push('Montagemengen sind Pauschalansätze: Befestigungsabstände, Randabstände, Lastabtragung, Untergrund, Fugenquerschnitt und Ausbeute projektspezifisch prüfen. Der Umfang ersetzt keinen Schwellen-/Abdichtungsplan.');
  }
  anchors.forEach(({ quantity, rates }, substrate) => {
    const match = WINDOW_SUBSTRATES.find(([key]) => key === substrate);
    supplies.push({ name: 'Rahmenbefestigung nach Projekt- und Systemvorgabe', basis: `${match[1]} · pauschal ${[...rates].sort().join('/')} Stk/m Rahmenumfang, je Element aufgerundet; keine Befestigungsbemessung`, quantity, unit: 'Stk', kind: 'accessory' });
  });
  if (innerSills) {
    supplies.push({ name: 'Innen-Fensterbank', basis: `${innerSills} Bank/Bänke; Annahme Breite + 70 mm je Bank, Einzelmaße prüfen`, quantity: ceilQuantity(innerSillLength, .01), unit: 'lfm', kind: 'accessory' });
    supplies.push({ name: 'Fensterbank-Halter innen nach Systemvorgabe', basis: 'Pauschal 2 Stk je Fensterbank; tatsächliche Abstände/Lasten prüfen', quantity: innerSills * 2, unit: 'Stk', kind: 'accessory' });
  }
  if (outerSills) {
    supplies.push({ name: 'Außen-Fensterbank nach Anschlussplanung', basis: `${outerSills} Bank/Bänke; Annahme Breite + 40 mm je Bank, Gefälle und Einzelmaße prüfen`, quantity: ceilQuantity(outerSillLength, .01), unit: 'lfm', kind: 'accessory' });
    supplies.push({ name: 'Endkappen außen passend zur Fensterbank', basis: '2 Stk je Fensterbank', quantity: outerSills * 2, unit: 'Stk', kind: 'accessory' });
    warnings.push('Antidröhnmaterial benötigt die tatsächliche Fensterbanktiefe und Hersteller-Belegungsfläche; keine lfm-Menge aus einem Flächenanteil abgeleitet.');
  }
  return { valid: true, errors: [], elements, circumference, sealingLengthM, bandReservePercent, elementPositions, supplies, warnings };
}
