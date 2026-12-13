export const PUBLIC_CALCULATOR_PICKER_HREF = '/#rechnerauswahl';

// Public copy and route mapping only. Calculation rules and entitlements live elsewhere.
export const PUBLIC_CALCULATORS = Object.freeze([
  { slug: 'flachdach', path: '/gefaelleplan-rechner', linkCopy: { linkTitle: 'Flachdach', purpose: 'Gefälle & Dämmhöhen' }, name: 'Gefälleplan', title: 'Gefälleplan-Rechner kostenlos – Flachdach-Gefälle berechnen | HaniTools', description: 'Gefälle, Höhen und Gefälledämmung für Ihr Flachdach überschlagen. Mit Dachskizze, Schnitt, 3D, DXF-Export und druckbarer Mengenorientierung. Kostenlos online zur Vorplanung.' },
  { slug: 'steildach', path: '/steildach-rechner', linkCopy: { linkTitle: 'Steildach', purpose: 'Ziegel & Lattung' }, name: 'Steildach', title: 'Steildach-Rechner kostenlos – Dachbedarf berechnen | HaniTools', description: 'Bedarf für Steildach und Eindeckung überschlagen: Dachziegel, Lattung, First, Dämmung und gewählte Zubehörmengen. Mit Beispielen und kostenloser Druckausgabe.' },
  { slug: 'fenster-tueren', path: '/fenster-rechner', linkCopy: { linkTitle: 'Fenster & Türen', purpose: 'Aufmaß & Montage' }, name: 'Fenster und Türen', title: 'Fenster-Rechner kostenlos – Aufmaß und Montagebedarf | HaniTools', description: 'Fenster und Türen erfassen, Rahmenumfang und Montagebedarf überschlagen. Mengen nach Anschlussart prüfen, CSV exportieren und kostenlos drucken.' },
  { slug: 'wdvs', path: '/wdvs-rechner', linkCopy: { linkTitle: 'WDVS & Fassade', purpose: 'Dämmung & Putz' }, name: 'WDVS und Fassade', title: 'WDVS-Rechner kostenlos – Fassadenbedarf berechnen | HaniTools', description: 'Materialbedarf für die Fassade überschlagen: Dämmplatten, Kleber, Gewebe, Dübel und Oberputz anhand Ihrer Eingaben. Kostenlos online mit Druckausgabe.' },
  { slug: 'trockenbau', path: '/trockenbau-rechner', linkCopy: { linkTitle: 'Trockenbau', purpose: 'Platten & Profile' }, name: 'Trockenbau', title: 'Trockenbau-Rechner kostenlos – Materialbedarf ermitteln | HaniTools', description: 'Platten, Profile, Dämmung und Zubehör für ausgewählte W111–W118-Aufbauten überschlagen. Wandmaße eingeben, Annahmen prüfen und Bedarfsliste drucken.' },
  { slug: 'fliesen', path: '/fliesen-rechner', linkCopy: { linkTitle: 'Fliesenbedarf', purpose: 'Menge & Verschnitt' }, name: 'Fliesenbedarf', title: 'Fliesen-Rechner kostenlos – Fliesenbedarf berechnen | HaniTools', description: 'Fliesenbedarf online berechnen: Fläche, Format und Verschnitt sowie Kleber- und Fugenverbrauch als transparente Richtwerte. Kostenlos mit druckbarer Bedarfsliste.' },
  { slug: 'fliesen-schnittplan', path: '/fliesen-schnittplan', linkCopy: { linkTitle: 'Fliesen-Schnittplan', purpose: 'Verlegung & Zuschnitt' }, name: 'Fliesen-Schnittplan', title: 'Fliesen-Schnittplan kostenlos – Verlegung und Anschnitt | HaniTools', description: 'Kostenloser Fliesen-Schnittplan für rechteckige Räume. Verlegebild, Randstücke und Zuschnittmaße anhand von Fliesenformat und Fugenbreite ermitteln.' },
]);

export function publicCalculator(slug) {
  return PUBLIC_CALCULATORS.find(calculator => calculator.slug === slug) || null;
}

