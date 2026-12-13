import { publicHref } from '@/lib/site-navigation.mjs';
import { cloneElement, useId, useMemo } from 'react';
import {CalculatorWorkbench,CalculatorProjectActions,useCalculatorInput,useCalculatorPatch} from '@/components/calculators/CalculatorWorkbench';
import QuantityBreakdown from '@/components/calculators/QuantityBreakdown';
import CalculatorMetrics from '@/components/calculators/CalculatorMetrics';
import {quantityBreakdown} from '@/lib/calculators/quantity-breakdown.mjs';
import QuantityPreview from '@/components/calculators/QuantityPreview';
import {quantityModel} from '@/lib/calculators/quantity-geometry.mjs';
import CalculatorActions, { CalculatorControls } from '@/components/calculators/CalculatorActions';
import AndereRechner from '../_components/AndereRechner';
import MarkenDisclaimer from '../_components/MarkenDisclaimer';
import { spreadsheetCsv } from '@/lib/calculators/spreadsheet-csv.mjs';
import {
  calculateWindowNeeds,
  WINDOW_GLAZING,
  WINDOW_MANUFACTURERS,
  WINDOW_MATERIALS,
  WINDOW_OPENINGS,
  WINDOW_QUALITY,
  WINDOW_SUBSTRATES,
} from '@/lib/calculators/fenster.mjs';

const newRow = (id = crypto.randomUUID()) => ({
  id, room: '', width: 1200, height: 1400, quantity: 1,
  opening: 'dk', substrate: 'brick', material: 'pvc', glazing: 'triple', quality: 'standard',
  manufacturer: '', model: '', rc2: false, remark: '', innerSill: true, outerSill: true, separateSillSealing: false,
});

function format(value, digits = 2) {
  return Number(value || 0).toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function quantityPositions(result, rows) {
  if (!result.valid) return [];
  const innerRows=rows.filter((row)=>['dk','fixed'].includes(row.opening)&&row.innerSill);
  const outerRows=rows.filter((row)=>['dk','fixed'].includes(row.opening)&&row.outerSill);
  const innerLength=innerRows.reduce((sum,row)=>sum+(Number(row.width)/1000+.07)*Number(row.quantity),0);
  const outerLength=outerRows.reduce((sum,row)=>sum+(Number(row.width)/1000+.04)*Number(row.quantity),0);
  const innerSills=innerRows.reduce((sum,row)=>sum+Number(row.quantity),0);
  const outerSills=outerRows.reduce((sum,row)=>sum+Number(row.quantity),0);
  const elementPlans=result.elementPositions.map((item)=>({
    kat:'Element',bez:item.name,item,
    quantityBreakdown:quantityBreakdown({net:item.quantity,orderQuantity:item.quantity,unit:'Stk',orderUnit:'Stk',quantityLabel:'Erfasste Planmenge',source:'Eingegebene Elementanzahl aus dem Aufmaß, keine Herstellerbestellung',basis:`${item.basis}. Breite und Höhe sind eingegebene Bezugsmaße; Öffnungsmaß, Fertigungsmaß, Toleranzen und Montagefreigabe vor Bestellung prüfen.`}),
  }));
  const supplyPlans=result.supplies.map((item)=>{
    let plan={net:item.quantity,unit:item.unit,orderUnit:item.unit,quantityLabel:'Bestehender Systemansatz',source:'Bestehende Material-Planmenge, keine Liefergebinde hinterlegt',basis:item.basis};
    if(item.name==='Anschlussband außen, Eignung gemäß Anschlusssystem'||item.name==='Anschlussfolie innen, Eignung gemäß Anschlusssystem') {
      plan={net:result.sealingLengthM,reservePercent:result.bandReservePercent,unit:'m',orderUnit:'m',
        source:'Erfasster Anschlussumfang mit gewählter Reserve',
        basis:`${item.basis}. Auf volle Meter gerundet; Bahnenbreite, Stöße und Systemfreigabe prüfen.`};
    }
    else if(item.name==='Fugenfüllstoff / Montageschaum nach Systemvorgabe')plan={net:result.circumference/25,unit:'Dose',orderUnit:'Dose',source:'Bestehender pauschaler Dosenansatz, keine Ausbeute- oder Fugenquerschnittsberechnung',basis:`${format(result.circumference)} m Anschlussumfang ÷ 25 m je Dose. Auf volle Dosen gerundet; Fugenbreite/-tiefe, Ausbeute und Systemvorgabe prüfen.`};
    else if(item.name==='Rahmenbefestigung nach Projekt- und Systemvorgabe')plan={net:item.quantity,unit:'Stk',orderUnit:'Stk',quantityLabel:'Systemansatz (je Element gerundet)',source:'Bestehender Befestigungsrichtwert nach eingegebenem Untergrund, keine Befestigungsbemessung',basis:`${item.basis}. Die vorhandene Berechnung rundet je Element auf; Randabstände, Lasten, Untergrund und zugelassene Befestiger sind separat zu prüfen.`};
    else if(item.name==='Innen-Fensterbank')plan={net:innerLength,unit:'lfm',orderUnit:'lfm',source:'Eingegebene Fensterbreiten mit bestehender Zugabe von 70 mm je Bank',basis:`${innerSills} Fensterbank/Bänke: Σ (Breite + 70 mm) = ${format(innerLength)} lfm. Auf 0,01 lfm gerundet; Tiefe, Anschlüsse, Zuschnitt und Lieferlängen prüfen.`};
    else if(item.name==='Fensterbank-Halter innen nach Systemvorgabe')plan={net:innerSills*2,unit:'Stk',orderUnit:'Stk',source:'Bestehender pauschaler Halteransatz, keine Last- oder Abstandsplanung',basis:`${innerSills} Innen-Fensterbank/Bänke × 2 Halter. Tatsächliche Abstände, Lasten und Systemvorgabe prüfen.`};
    else if(item.name==='Außen-Fensterbank nach Anschlussplanung')plan={net:outerLength,unit:'lfm',orderUnit:'lfm',source:'Eingegebene Fensterbreiten mit bestehender Zugabe von 40 mm je Bank',basis:`${outerSills} Fensterbank/Bänke: Σ (Breite + 40 mm) = ${format(outerLength)} lfm. Auf 0,01 lfm gerundet; Gefälle, Tiefe, Anschlüsse, Zuschnitt und Lieferlängen prüfen.`};
    else if(item.name==='Endkappen außen passend zur Fensterbank')plan={net:outerSills*2,unit:'Stk',orderUnit:'Stk',source:'Bestehender Endkappenansatz, keine bestätigte Produktauswahl',basis:`${outerSills} Außen-Fensterbank/Bänke × 2 Endkappen. Kompatibilität mit der tatsächlich gewählten Fensterbank prüfen.`};
    return {kat:'Montagebedarf',bez:item.name,item,quantityBreakdown:quantityBreakdown({...plan,orderQuantity:item.quantity})};
  });
  return [...elementPlans,...supplyPlans];
}

export default function FensterRechnerClient(props){return <CalculatorWorkbench calculator="fenster-rechner" initialProject={props.initialProject} onProjectChange={props.onProjectChange}><CalculatorBody {...props}/></CalculatorWorkbench>;}

function CalculatorBody({  headingProps }) {
  const patchProject = useCalculatorPatch();
  const [project, setProject] = useCalculatorInput('project');
  const [bandReservePercent, setBandReservePercent] = useCalculatorInput('bandReservePercent');
  const [rows, setRows] = useCalculatorInput('rows');

  function update(id, patch) {
    setRows((current) => current.map((row) => row.id === id ? { ...row, ...patch } : row));
  }

  const dimensionError = value => fieldRangeError(value, 300, 6000, '300–6.000 mm');
  const quantityError = value => fieldRangeError(value, 1, 1000, 'eine ganze Zahl von 1–1.000', true);
  const reserveError = fieldRangeError(bandReservePercent, 0, 40, '0–40 %');
  const rowErrors = rows.map(row => ({
    width: dimensionError(row.width),
    height: dimensionError(row.height),
    quantity: quantityError(row.quantity),
  }));
  const inputValid = rows.length > 0 && rows.length <= 500
    && rowErrors.every(errors => !errors.width && !errors.height && !errors.quantity);
  const result = useMemo(() => calculateWindowNeeds(inputValid ? rows : [], {bandReservePercent}), [rows, inputValid, bandReservePercent]);
  const valid=inputValid&&result.valid;
  const hasSupplies = result.supplies.length > 0;
  const calculatedPositions=useMemo(()=>quantityPositions(result,rows),[result,rows]);
  function applyExample(id) {
    const examples = {
      windows: { project: 'Beispiel: zwei Fenster', rows: [{...newRow(), room:'Wohnzimmer', width:1200, height:1400, quantity:2}] },
      door: { project: 'Beispiel: Innentür', rows: [{...newRow(), room:'Flur', width:900, height:2100, quantity:1, opening:'inside-door', innerSill:false, outerSill:false}] },
      sill: { project: 'Beispiel: Hebeschiebetür', rows: [{...newRow(), room:'Terrasse', width:2200, height:2200, opening:'lift', innerSill:false, outerSill:false, separateSillSealing:true}] },
    };
    patchProject({...examples[id],bandReservePercent:10});
  }


  function downloadCsv() {
    if (!valid) return;
    const lines = [
      ['Projekt', project || 'Fenster & Türen'],
      [],
      ['Pos', 'Raum', 'Breite mm', 'Höhe mm', 'Menge', 'Öffnung', 'Material', 'Verglasung', 'Qualität', 'Hersteller', 'Modell', 'RC2', 'Untergrund', 'Unterer Anschluss separat', 'Bemerkung'],
      ...rows.map((row, index) => [index + 1, row.room, row.width, row.height, row.quantity, WINDOW_OPENINGS.find(([value]) => value === row.opening)?.[1], WINDOW_MATERIALS.find(([value]) => value === row.material)?.[1], WINDOW_GLAZING.find(([value]) => value === row.glazing)?.[1], WINDOW_QUALITY.find(([value]) => value === row.quality)?.[1], WINDOW_MANUFACTURERS.find(([value]) => value === row.manufacturer)?.[1], row.model, row.rc2 ? 'Ja' : 'Nein', WINDOW_SUBSTRATES.find(([value]) => value === row.substrate)?.[1], row.separateSillSealing ? 'Ja' : 'Nein', row.remark]),
      [],
      ['Bedarf', 'Basis', 'Menge', 'Einheit'],
      ...result.supplies.map((item) => [item.name, item.basis, item.quantity, item.unit]),
    ];
    const csv = spreadsheetCsv(lines);
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    link.download = `fenster-bedarf-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  return (
    <main className="calculator-page window-calculator-page" style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 16px', fontFamily: 'system-ui, sans-serif' }}>
      <header style={{ marginBottom: 24 }}>
        <a href={publicHref("/")} style={{ color: '#0c4a6e', textDecoration: 'none', fontSize: 14 }}>← Alle Bedarfsrechner</a>
        <h1 {...headingProps} style={{ fontSize: 32, margin: '12px 0 6px', lineHeight: 1.2 }}>Fenster & Türen — Aufmaß und Montagebedarf</h1>
        <p style={{ color: '#555', fontSize: 15, margin: 0 }}>Elemente erfassen und Anschlussbänder, Schaum, Befestigung sowie Fensterbank-Zubehör automatisch ermitteln.</p>
      </header>

      <CalculatorControls publicPage={Boolean(headingProps)}>

      <CalculatorProjectActions valid={valid}/>
      <CalculatorActions valid={valid} examples={[{id:'windows',label:'Beispiel: zwei Fenster'},{id:'door',label:'Beispiel: Innentür'},{id:'sill',label:'Beispiel: Hebeschiebetür mit separater Schwelle'}]} onExample={applyExample} />
      {!valid && <p role="alert">Bitte je Element Breite und Höhe von 300–6.000 mm und eine ganze Menge von 1–1.000 eingeben. Maximal 500 Positionen und 0–40 % Bandreserve. Die Eingabegrenzen sind keine technische Freigabe einer Elementgröße.</p>}
      {valid && <CalculatorMetrics editHref={headingProps ? "#rechner-eingaben" : undefined}
        title="Aufmaß im Überblick"
        metrics={[
          {label:"Elemente",value:`${result.elements} Stk`},
          {label:"Anschlussumfang außen",value:`${format(result.circumference)} m`},
          {label:"Band und Folie netto",value:`${format(result.sealingLengthM)} m`,detail:`Je Seite, anschließend ${format(bandReservePercent,1)} % Reserve`},
        ]}
        note="Innentüren und Garagentore zählen zum Aufmaß. Für sie wird kein Anschlussband angesetzt."
      />}
      {valid && <section aria-label="Berechnungsdaten" style={cardStyle}>
        <h2 style={{fontSize:18, marginTop:0}}>Elementliste{project ? ` · ${project}` : ''}</h2>
        <ul>{rows.map((row,index) => <li key={row.id} style={{marginBottom:6}}>{index+1}. {row.room || 'Ohne Raumangabe'}: {row.quantity} × {row.width} × {row.height} mm · {WINDOW_OPENINGS.find(([value]) => value === row.opening)?.[1]} · {WINDOW_SUBSTRATES.find(([value]) => value === row.substrate)?.[1]} · {WINDOW_MATERIALS.find(([value]) => value === row.material)?.[1]} · {WINDOW_GLAZING.find(([value]) => value === row.glazing)?.[1]} · {WINDOW_QUALITY.find(([value]) => value === row.quality)?.[1]} · {WINDOW_MANUFACTURERS.find(([value]) => value === row.manufacturer)?.[1]}{row.model ? ` ${row.model}` : ''}{row.rc2 ? ' · RC2 angefragt, Nachweis erforderlich' : ''} · Fensterbank innen: {row.innerSill ? 'ja' : 'nein'}, außen: {row.outerSill ? 'ja' : 'nein'}{row.separateSillSealing && !['inside-door','garage'].includes(row.opening) ? ' · unterer Anschluss separat' : ''}{row.remark ? ` · ${row.remark}` : ''}</li>)}</ul>
      </section>}
      <section className="calculator-no-print" style={cardStyle}>
        <label style={labelStyle}>Projekt / Baustelle<input value={project} onChange={(event) => setProject(event.target.value)} placeholder="z. B. Sanierung Müller" style={inputStyle} /></label>
        <div style={{marginTop:12,maxWidth:340}}>
          <Field label="Längenreserve für Band und Folie (%)" error={reserveError}><input type="number" inputMode="decimal" min={0} max={40} step={0.5} value={bandReservePercent} onChange={event => setBandReservePercent(event.target.value === '' ? '' : Number(event.target.value))} style={inputStyle} /></Field>
        </div>
      </section>

      <section className="calculator-no-print" style={{ ...cardStyle, marginTop: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <div><h2 id={headingProps ? "rechner-eingaben" : undefined} tabIndex={headingProps ? -1 : undefined} style={{ margin: 0, fontSize: 20 }}>Elemente</h2><p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 13 }}>{valid ? `${result.elements} Stk · ${format(result.circumference)} m Anschlussumfang` : "Eingaben vervollständigen"}</p></div>
          <button type="button" disabled={rows.length >= 500} onClick={() => setRows((current) => current.length >= 500 ? current : [...current, newRow()])} style={primaryButton}>+ Element</button>
        </div>
        <div style={{ display: 'grid', gap: 12, marginTop: 16 }}>
          {rows.map((row, index) => (
            <div key={row.id} style={{ border: '1px solid #dbe3ea', borderRadius: 10, padding: 14, background: '#f8fafc' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}><strong>Position {index + 1}</strong><div style={{ display: 'flex', gap: 7 }}><button type="button" disabled={rows.length >= 500} onClick={() => setRows((current) => { if (current.length >= 500) return current; const rowIndex = current.findIndex((item) => item.id === row.id); const copy = { ...row, id: crypto.randomUUID() }; return [...current.slice(0, rowIndex + 1), copy, ...current.slice(rowIndex + 1)]; })} style={copyButton}>Kopieren</button><button type="button" disabled={rows.length === 1} onClick={() => setRows((current) => current.filter((item) => item.id !== row.id))} style={removeButton}>Entfernen</button></div></div>
              <div className="window-calculator-grid" style={{ display: 'grid', gridTemplateColumns: '2fr repeat(3,minmax(90px,1fr))', gap: 10, marginTop: 12 }}>
                <Field label="Raum / Bezeichnung"><input value={row.room} onChange={(event) => update(row.id, { room: event.target.value })} style={inputStyle} /></Field>
                <Field label="Breite mm" error={rowErrors[index].width}><input type="number" inputMode="numeric" min="300" max="6000" value={row.width} onChange={(event) => update(row.id, { width: event.target.value })} style={inputStyle} /></Field>
                <Field label="Höhe mm" error={rowErrors[index].height}><input type="number" inputMode="numeric" min="300" max="6000" value={row.height} onChange={(event) => update(row.id, { height: event.target.value })} style={inputStyle} /></Field>
                <Field label="Menge" error={rowErrors[index].quantity}><input type="number" inputMode="numeric" min="1" max="1000" step="1" value={row.quantity} onChange={(event) => update(row.id, { quantity: event.target.value })} style={inputStyle} /></Field>
              </div>
              <div className="window-calculator-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto auto', gap: 10, marginTop: 10, alignItems: 'end' }}>
                <Field label="Element"><select value={row.opening} onChange={(event) => update(row.id, { opening: event.target.value })} style={inputStyle}>{WINDOW_OPENINGS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
                <Field label="Untergrund"><select value={row.substrate} onChange={(event) => update(row.id, { substrate: event.target.value })} style={inputStyle}>{WINDOW_SUBSTRATES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
                <Check label="Bank innen" checked={row.innerSill} onChange={(checked) => update(row.id, { innerSill: checked })} />
                <Check label="Bank außen" checked={row.outerSill} onChange={(checked) => update(row.id, { outerSill: checked })} />
                {!['inside-door','garage'].includes(row.opening) && <Check label="Schwelle separat" checked={row.separateSillSealing ?? false} onChange={(checked) => update(row.id, { separateSillSealing: checked })} />}
              </div>
              <div className="window-calculator-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 10, marginTop: 10, alignItems: 'end' }}>
                <Field label="Rahmenmaterial"><select value={row.material} onChange={(event) => update(row.id, { material: event.target.value })} style={inputStyle}>{WINDOW_MATERIALS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
                <Field label="Verglasung"><select value={row.glazing} onChange={(event) => update(row.id, { glazing: event.target.value })} style={inputStyle}>{WINDOW_GLAZING.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
                <Field label="Qualitätsstufe"><select value={row.quality} onChange={(event) => update(row.id, { quality: event.target.value })} style={inputStyle}>{WINDOW_QUALITY.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
                <Field label="Hersteller"><select value={row.manufacturer} onChange={(event) => update(row.id, { manufacturer: event.target.value })} style={inputStyle}>{WINDOW_MANUFACTURERS.map(([value, label]) => <option key={value || 'open'} value={value}>{label}</option>)}</select></Field>
              </div>
              <div className="window-calculator-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(180px,1fr) minmax(240px,2fr) auto', gap: 10, marginTop: 10, alignItems: 'end' }}>
                <Field label="Modell / Serie"><input value={row.model} onChange={(event) => update(row.id, { model: event.target.value })} placeholder="optional" style={inputStyle} /></Field>
                <Field label="Bemerkung"><input value={row.remark} onChange={(event) => update(row.id, { remark: event.target.value })} placeholder="z. B. Farbe, Öffnungsrichtung" style={inputStyle} /></Field>
                <Check label="RC2" checked={row.rc2} onChange={(checked) => update(row.id, { rc2: checked })} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {valid&&<QuantityPreview models={rows.map((row,i)=>quantityModel({kind:'window',width:Number(row.width)/1000,height:Number(row.height)/1000,thickness:.08,label:`${i+1}. ${row.room||'Element'} · ${row.quantity} Stk · Darstellungstiefe 80 mm (Annahme)`}))}/>}
      {result.warnings.length > 0 && <section style={{ marginTop: 16, border: '1px solid #fdba74', borderRadius: 10, padding: 16, background: '#fff7ed', color: '#9a3412', fontSize: 13, lineHeight: 1.6 }}><strong>Vor der Anfrage prüfen:</strong><ul style={{ margin: '7px 0 0', paddingLeft: 20 }}>{result.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul></section>}

      {valid && <section style={{ ...cardStyle, marginTop: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div><h2 style={{ margin: 0, fontSize: 20 }}>Bedarfsliste</h2><p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 13 }}>Montagebedarf als pauschaler Mengenüberschlag. Befestigung und Anschluss projektspezifisch prüfen.</p></div>
          <div className="calculator-no-print" style={{ display: 'flex', gap: 8 }}><button type="button" onClick={downloadCsv} style={secondaryButton}>CSV laden</button></div>
        </div>
        {hasSupplies ? (
          <table className="calculator-window-supplies">
            <thead>
              <tr>
                <th scope="col" style={thStyle}>Material / Leistung</th>
                <th scope="col" style={thStyle} className="calculator-window-basis">Berechnungsbasis</th>
                <th scope="col" style={thStyle}>Menge</th>
                <th scope="col" style={thStyle} className="calculator-window-unit">Einheit</th>
              </tr>
            </thead>
            <tbody>
              {result.supplies.map((item) => (
                <tr key={`${item.name}-${item.basis}`}>
                  <td style={tdStyle}>
                    <strong>{item.name}</strong>
                    <span className="calculator-window-basis-compact">{item.basis}</span>
                  </td>
                  <td style={tdStyle} className="calculator-window-basis">{item.basis}</td>
                  <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 800 }}>
                    {format(item.quantity, item.unit === 'lfm' ? 2 : 0)}
                    <span className="calculator-window-unit-compact"> {item.unit}</span>
                  </td>
                  <td style={tdStyle} className="calculator-window-unit">{item.unit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="calculator-table-hint">Für diese Elemente wurde kein zusätzlicher Montagebedarf berechnet.</p>}
      </section>}

      {valid&&<QuantityBreakdown positions={calculatedPositions}/>}

      <section style={{ marginTop: 16, border: '1px solid #f5c76b', borderRadius: 10, padding: 16, background: '#fff8e6', color: '#78350f', fontSize: 13, lineHeight: 1.6 }}>
        Aufmaß ohne Gewähr: Vor Fertigung verbindlich vor Ort prüfen. Befestigungsabstände, RC2, Brandschutz, Windlast und die konkrete Einbausituation müssen projektspezifisch geplant werden.
      </section>
      <div className="calculator-no-print"><AndereRechner exclude="fenster-rechner" /></div>
      <MarkenDisclaimer marken={['Fischer', 'Tox', 'illbruck', 'Soudal']} datenStand="Oktober 2026" />
      <style>{`
        @media (max-width: 760px) {
          .window-calculator-grid { grid-template-columns: 1fr !important; }
        }
        @media print {
          .window-calculator-page :is(button, a) { display: none !important; }
          .window-calculator-page .quantity-preview .quantity-panel svg { max-height: 58mm !important; }
          .window-calculator-page .quantity-breakdown-content {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 8px;
          }
          .window-calculator-page .quantity-breakdown-content > article { padding: 7px; }
          .window-calculator-page .quantity-breakdown-content dl > div { padding-block: 2px; }
          .window-calculator-page .quantity-breakdown-content article :is(h3, p) { margin-block: 4px; }
        }
      `}</style>
      </CalculatorControls>
    </main>
  );
}

function fieldRangeError(value, min, max, range, integer = false) {
  const number = Number(value);
  if (value === '' || value == null || !Number.isFinite(number)
    || number < min || number > max || (integer && !Number.isInteger(number))) {
    return `Bitte ${range} eingeben.`;
  }
  return '';
}

function Field({ label, children, error }) {
  const errorId = useId();
  if (error === undefined) return <label style={labelStyle}>{label}{children}</label>;
  return (
    <div>
      <label style={labelStyle}>
        {label}
        {cloneElement(children, {
          'aria-invalid': error ? true : undefined,
          'aria-describedby': error ? errorId : undefined,
          style: error ? { ...children.props.style, borderColor: '#b91c1c' } : children.props.style,
        })}
      </label>
      {error && <p id={errorId} style={{ margin: '6px 0 0', color: '#991b1b', fontSize: 13, lineHeight: 1.4 }}>
        {error}
      </p>}
    </div>
  );
}
function Check({ label, checked, onChange }) { return <label style={{ display: 'flex', minHeight: 44, alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap' }}><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />{label}</label>; }

const cardStyle = { background: '#fff', border: '1px solid #dbe3ea', borderRadius: 10, padding: 18 };
const labelStyle = { display: 'grid', gap: 6, color: '#334155', fontSize: 12, fontWeight: 700 };
const inputStyle = { width: '100%', minHeight: 44, border: '1px solid #cbd5e1', borderRadius: 7, padding: '8px 10px', background: '#fff', color: '#0f172a' };
const primaryButton = { minHeight: 42, border: 0, borderRadius: 8, padding: '0 16px', background: '#0c4a6e', color: '#fff', fontWeight: 800, cursor: 'pointer' };
const secondaryButton = { ...primaryButton, border: '1px solid #cbd5e1', background: '#fff', color: '#0f172a' };
const copyButton = { border: '1px solid #bae6fd', borderRadius: 7, padding: '5px 9px', background: '#f0f9ff', color: '#075985', fontWeight: 700 };
const removeButton = { border: '1px solid #fecaca', borderRadius: 7, padding: '5px 9px', background: '#fff', color: '#b91c1c', fontWeight: 700 };
const thStyle = { padding: 10, borderBottom: '2px solid #cbd5e1', textAlign: 'left', color: '#475569' };
const tdStyle = { padding: 10, borderBottom: '1px solid #e2e8f0', verticalAlign: 'top' };
