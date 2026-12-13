// Reference data are separate from the generic geometric model. No factory plate codes.
const BAUDER_NAVIGATOR = 'https://www.flachdach-navigator.de/index.php?contentID=875&id=146';
const BAUDER_FA_SHEET = 'https://www.baustoffshop.de/media/pdf/bauder/BauderPIR_FA_Produktdatenblatt_1218_DE.pdf';
const BAUDER_G20_BROCHURE = 'https://benz24.de/media/documents/84/84c4d31c3696c5506cca019a2cba71d9/4d2a62bfae348d8c7708167e22769267.pdf';
const BAUDER_TERRACE_SHEET = 'https://www.kemmler.de/products/data_sheets/t4030385006164.pdf';

export const SHARED_ROOF_MATERIAL = 'shared';
export const ROOF_BASE_MATERIALS = [
  {
    value: 'bauder_pir_fa', label: 'BauderPIR FA · mit Falz',
    plateLDefault: 2385, plateBDefault: 1185,
    lambda: .024, lambdaByThickness: [[80, .023]],
    source: BAUDER_FA_SHEET, note: 'Einbaumaß 2385 × 1185 mm bei 2400 × 1200 mm Außenmaß.',
  },
  {
    value: 'bauder_pir_fa_te', label: 'BauderPIR FA TE · ohne Falz',
    plateLDefault: 1200, plateBDefault: 600,
    lambda: .024, lambdaByThickness: [[80, .023, true]],
    source: BAUDER_TERRACE_SHEET, note: 'Terrassenplatte mit gerader Kante. Das Außenmaß entspricht dem Rechenformat.',
  },
  {
    value: 'bauder_pir_fa_te_f', label: 'BauderPIR FA TE F · mit Falz',
    plateLDefault: 1185, plateBDefault: 585,
    lambda: .024, lambdaByThickness: [[80, .023]], minThicknessMm: 60,
    source: BAUDER_TERRACE_SHEET, note: 'Einbaumaß 1185 × 585 mm bei 1200 × 600 mm Außenmaß. Falz laut Datenblatt ab 60 mm.',
  },
];

export const ROOF_MATERIAL_REFERENCES = [
  { value:'bauder_pir_fa_g20',label:'BauderPIR FA G20 · alukaschiert',family:'PIR',lambda:.023,plateLDefault:1200,plateBDefault:1200,stufeMm:25,source:'https://daemmcenter.de/wp-content/uploads/2025/01/BauderPIR_FA_G20.pdf',note:'1200 × 1200 mm. Bauder nennt 2 % nominal und 2,08 % für die Platte. Das eingegebene Dachgefälle bleibt frei wählbar.' },
  { value:'bauder_pir_t',label:'BauderPIR T · unkaschiert',family:'PIR',lambda:.026,plateLDefault:1200,plateBDefault:800,stufeMm:16,dickeLambdaTabelle:true,lambdaByThickness:[[0,.028],[80,.027],[120,.026]],source:BAUDER_NAVIGATOR,note:'1200 × 800 mm. Standardgefälle 2 %. Für die getrennte Schätzung gelten die deutschen Bemessungswerte des Bauder-Navigators.' },
  { value:'bauder_pir_fa',label:'Bauder PIR FA · ebene Grunddämmung',family:'PIR',lambda:.023,plateLDefault:2400,plateBDefault:1200,gefael:false,source:BAUDER_NAVIGATOR,note:'Ebene Platten für eine bereits geneigte Unterkonstruktion.' },
  { value:'puren_gds_al',label:'puren GDS-AL · PU · WLS 023',family:'PU',lambda:.023,plateLDefault:1200,plateBDefault:1200,stufeMm:25,source:'https://www.puren.com/de/produkte-loesungen/flachdach/flachdach-daemmsysteme/puren-gds-al/',note:'Hersteller nennt WLS 023 und 1200 × 1200 mm. Lieferbare Dicken-/Kehl-/Gratplatten sind getrennt von frei berechneten Höhenbereichen zu planen.' },
  { value:'bachl_eps035',label:'BACHL Gefälle-Dämmplatten EPS 035',family:'EPS',lambda:.035,plateLDefault:1000,plateBDefault:1000,stufeMm:20,source:'https://www.bachl.de/produkt/eps/eps-gefaelle-daemmplatten/',note:'Bemessungswert 0,035 W/(m·K), Element 1000 × 1000 mm. Herstellung objektspezifisch nach Verlegeplan; Höhenbereiche hier sind keine Werksplatten.' },
  { value:'joma_airpor035',label:'JOMA AirPor · EPS · WLS 035',family:'EPS',lambda:.035,plateLDefault:1250,plateBDefault:985,stufeMm:20,source:'https://www.joma.de/daemmung/dachdaemmung/flachdachdaemmung/',note:'Rechenformat ist die Deckfläche mit Stufenfalz 1250 × 985 mm, nicht das Außenmaß 1260 × 995 mm. Gefälleplan objektspezifisch prüfen.' },
  { value:'knauf_kon70',label:'Knauf Insulation KON 70 · Steinwolle · WLS 039',family:'Mineralwolle / Steinwolle',lambda:.039,plateLDefault:1000,plateBDefault:600,stufeMm:20,unconfirmedFormat:true,source:'https://knauf.com/de-DE/p/produkt/gefaelledachsystem-gefertigt-aus-kon-70-33688_4314',note:'Hersteller bestätigt Steinwolle/WLS 039 und individuell konfektioniertes Gefälledachsystem. Das Rechenformat 1000 × 600 mm ist hier nur eine veränderbare Annahme, kein bestätigtes Produktformat.' },
];

export function roofInsulationEstimate({ base, taper, baseMm, taperMm, shared }) {
  const totalMm = baseMm + taperMm;
  if (totalMm <= 0) return { uValue: null, baseLambda: null, taperLambda: null };

  if (shared) {
    const lambda = taper.dickeLambdaTabelle
      ? (totalMm >= 120 ? .025 : totalMm >= 80 ? .026 : .027)
      : taper.lambda;
    return { uValue: 1 / (.14 + totalMm / 1000 / lambda), baseLambda: null, taperLambda: null };
  }

  const baseLambda = baseMm > 0 ? layerLambda(base, baseMm) : null;
  const taperLambda = taperMm > 0 ? layerLambda(taper, taperMm) : null;
  const baseResistance = baseLambda ? baseMm / 1000 / baseLambda : 0;
  const taperResistance = taperLambda ? taperMm / 1000 / taperLambda : 0;
  return { uValue: 1 / (.14 + baseResistance + taperResistance), baseLambda, taperLambda };
}

function layerLambda(material, thicknessMm) {
  return (material.lambdaByThickness || []).reduce(
    (lambda, [minimum, value, exclusive]) => (exclusive ? thicknessMm > minimum : thicknessMm >= minimum) ? value : lambda,
    material.lambda,
  );
}

export function bauderRoofDetails(geometry, materialId) {
  if (!geometry.valid) return [];
  if (geometry.kind === 'cricket') {
    return [{
      name: 'BauderPIR T LES',
      note: 'Dreieckige Gefälleplatten für zusätzliches Quergefälle zwischen Entwässerungspunkten. Geometrie und Ausführung mit der Bauder-Fachplanung abgleichen.',
      source: BAUDER_NAVIGATOR,
    }];
  }

  if (materialId !== 'bauder_pir_fa_g20' || !geometry.mode.endsWith('_planar')) return [];
  const details = [];
  if (geometry.lines.some(line => line.kind === 'valley')) details.push({
    name: 'BauderPIR KFS G20',
    note: 'Kehlfüllstück für den Versatz an der Kehle im G20-System.',
    source: BAUDER_G20_BROCHURE,
  });
  if (geometry.lines.some(line => line.kind === 'ridge' || line.kind === 'hip')) details.push({
    name: 'BauderPIR GFS G20',
    note: 'Gratfüllstück für den Versatz an der Hochlinie im G20-System.',
    source: BAUDER_G20_BROCHURE,
  });
  return details;
}
