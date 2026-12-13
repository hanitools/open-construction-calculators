import { publicHref } from '@/lib/site-navigation.mjs';
import { useMemo } from "react";
import MarkenDisclaimer from "../_components/MarkenDisclaimer";
import { within } from "@/lib/calculators/tile-layout.mjs";
import { drywallFillerEstimate, drywallAreaEstimate, UNIFLOTT_DATASHEET } from "@/lib/calculators/drywall.mjs";
import {CalculatorWorkbench,CalculatorProjectActions,useCalculatorInput,useCalculatorPatch} from '@/components/calculators/CalculatorWorkbench';
import {ceilQuantity} from '@/lib/calculators/quantity-math.mjs';
import QuantityBreakdown from '@/components/calculators/QuantityBreakdown';
import {quantityBreakdown} from '@/lib/calculators/quantity-breakdown.mjs';
import QuantityPreview from '@/components/calculators/QuantityPreview';
import {quantityModel} from '@/lib/calculators/quantity-geometry.mjs';
import metricsStyles from "@/components/calculators/CalculatorMetrics.module.css";
import Field from "@/components/calculators/CalculatorNumberField";
import CalculatorActions, { CalculatorControls } from "@/components/calculators/CalculatorActions";
import AndereRechner from "../_components/AndereRechner";

const F_KLASSEN = [
  { value: "w111", label: "Knauf W111 — einlagig beplankt",
    konstruktion: "W111", lagen: 1, plate: "Knauf Bauplatte / Diamant gemäß Systemblatt", note: "Einlagige Metallständerwand; Feuerwiderstand anhand der gewählten Systemvariante prüfen." },
  { value: "w112", label: "Knauf W112 — zweilagig beplankt",
    konstruktion: "W112", lagen: 2, plate: "Knauf Bauplatte / Feuerschutzplatte gemäß Systemblatt", note: "Zweilagige Metallständerwand; Plattenart und Dämmstoff bestimmen die nachgewiesene Leistung." },
  { value: "w113", label: "Knauf W113 — dreilagig beplankt",
    konstruktion: "W113", lagen: 3, plate: "Knauf Diamant 12,5 mm gemäß Systemblatt", note: "Dreilagige Metallständerwand. W113-P1 wird mit 3 × 12,5 mm Diamant je Seite beschrieben." },
  { value: "w118", label: "Knauf W118 — Sicherheitswand RC2/RC3",
    konstruktion: "W118", lagen: 2, plate: "Knauf Diamant / Diamant Steel gemäß Systemvariante", note: "Sicherheitswand: Aufbau und Plattenkombination unterscheiden sich je RC- und Systemvariante." },
  {value:"lining1",label:"Freistehende Vorsatzschale — einlagig",konstruktion:"Vorsatzschale",lagen:1,sides:1,plate:"Gipsplatte gemäß Projektvorgabe",note:"Einseitig beplanktes, freistehendes CW/UW-Ständerwerk. Unabhängige Mengenschätzung, kein geprüfter Herstelleraufbau."},
  {value:"lining2",label:"Freistehende Vorsatzschale — zweilagig",konstruktion:"Vorsatzschale",lagen:2,sides:1,plate:"Gipsplatte gemäß Projektvorgabe",note:"Einseitig zweilagig beplankt. Keine direkt befestigte Vorsatzschale und kein geprüfter Schall- oder Brandschutznachweis."},
];

const PROFIL_CWUW = [
  { value: "50", label: "UW/CW 50 (Standard, leichte Wand)" },
  { value: "75", label: "UW/CW 75 (Standard-Innenwand)" },
  { value: "100", label: "UW/CW 100 (breiteres Ständerwerk; Systemnachweis prüfen)" },
];

const ACHSMASS_M = 0.625; // CW-Profile alle 62,5 cm

function fmt(n, dec = 0) { return n.toLocaleString("de-DE", { maximumFractionDigits: dec, minimumFractionDigits: dec }); }

export default function Client(props){return <CalculatorWorkbench calculator="trockenbau-rechner" initialProject={props.initialProject} onProjectChange={props.onProjectChange}><CalculatorBody {...props}/></CalculatorWorkbench>;}

function CalculatorBody({  headingProps }) {
  const patchInputs = useCalculatorPatch();
  const [flaeche, setFlaeche] = useCalculatorInput('flaeche');    // m² Wandfläche
  const [hoehe, setHoehe] = useCalculatorInput('hoehe');       // Wandhöhe für UW
  const [klasse, setKlasse] = useCalculatorInput('klasse');
  const [profil, setProfil] = useCalculatorInput('profil');
  const [withMW, setWithMW] = useCalculatorInput('withMW');    // Mineralwolle-Dämmung

  const [plateLengthM, setPlateLengthM] = useCalculatorInput('plateLengthM');
  const [fillerRateOverride, setFillerRateOverride] = useCalculatorInput('fillerRateOverride');
  const [openingsAreaM2, setOpeningsAreaM2] = useCalculatorInput('openingsAreaM2');
  const [reservePercent, setReservePercent] = useCalculatorInput('reservePercent');
  const plateAreaM2 = 1.25 * plateLengthM;
  const k = F_KLASSEN.find(f => f.value === klasse);
  const sides=k?.sides??2;
  const sideText=sides===1?'einseitig':'beidseitig';
  const lining=sides===1;
  const filler = useMemo(() => drywallFillerEstimate(flaeche, klasse, fillerRateOverride), [flaeche, klasse, fillerRateOverride]);
  const fillerBasis = filler?.fromReference ? "Knauf Uniflott, K4604_DSP.de, Q2/HRAK" : "Eigene Vorgabe aus dem Projekt";
  const area = useMemo(() => drywallAreaEstimate({grossAreaM2:flaeche,heightM:hoehe,layers:k?.lagen,sides,plateLengthM,openingsAreaM2,reservePercent}), [flaeche,hoehe,k,sides,plateLengthM,openingsAreaM2,reservePercent]);
  const valid = Boolean(area) && within(flaeche, 0.1, 10000) && within(hoehe, 0.5, 10) && Boolean(k) && within(plateLengthM,1,4) && (fillerRateOverride === 0 || within(fillerRateOverride,.05,10)) && ["50","75","100"].includes(profil);
  const positionen = useMemo(() => {
    if (!valid) return [];
    const f = flaeche, h = hoehe;
    const breite = area.wallLengthM;
    const platteQm = area.boardAreaWithReserveM2;
    const platteStk = area.boardCount;
    const cwLfm = area.cwLengthM;
    const uwLfm = area.uwLengthM;
    // Edge details cannot be inferred from a total opening area: keep these gross estimates.
    const schrauben = ceilQuantity(f * sides * k.lagen * 16);
    const mw = withMW ? area.insulationAreaM2 : 0;

    const out = [
      { kat: "Beplankung", bez: `${k.plate} (Konstruktion ${k.konstruktion}, ${k.lagen}-lagig ${sideText})`,
        menge: platteStk, einheit: "Stk", basis: `${fmt(platteQm, 1)} m² ÷ ${fmt(plateAreaM2, 3)} m² pro Platte (1,25 × ${fmt(plateLengthM, 2)} m)` },
      { kat: "Profil",     bez: `${lining?'':'Knauf '}CW-Profil ${profil} mm`,
        menge: cwLfm, einheit: "lfm", basis: `Achsmaß ${ACHSMASS_M*100} cm einschließlich Randständern bei ${fmt(breite,1)} m Länge × ${h} m Höhe` },
      { kat: "Profil",     bez: `${lining?'':'Knauf '}UW-Profil ${profil} mm (Boden + Decke)`,
        menge: uwLfm, einheit: "lfm", basis: `2 × ${fmt(breite,1)} m Wandlänge (oben + unten)` },
      { kat: "Befestigung", bez: lining?"Schnellbauschrauben gemäß Projektvorgabe":"Knauf Schnellbauschrauben gemäß Plattenlage und Systemblatt",
        menge: schrauben, einheit: "Stk", basis: `~16 Stk/m² Brutto-Wandfläche pro Lage je Seite` },
      ...(filler ? [{ kat: "Spachtel", bez: filler.fromReference ? "Knauf Uniflott – Q2" : "Fugenspachtel gemäß Projektvorgabe",
        menge: filler.quantityKg, einheit: "kg", basis: `${fmt(filler.rate, 2)} kg/m² Brutto-Wandfläche für die gesamte gewählte Beplankung` }] : []),
      { kat: "Spachtel",   bez: lining?"Fugenband gemäß Projektvorgabe":"Knauf Fugenband Kurt — Bewehrungsband",
        menge: ceilQuantity(f * sides * 1.3), einheit: "lfm", basis: `ca. 1,3 lfm/m² Brutto-Wandfläche ${sideText}` },
    ];
    if (withMW) {
      out.push({ kat: "Dämmung", bez: `${lining?'':'Knauf Insulation '}Mineralwolle (Ständerraum ${profil} mm)`,
        menge: mw, einheit: "m²", basis: `Netto-Wandfläche + ${fmt(reservePercent)} % Reserve — Systemanforderungen prüfen` });
    }
    const plans = [
      {net:area.boardAreaM2,reservePercent,packageSize:plateAreaM2,unit:'m²',orderUnit:'Stk',source:'Geometrischer Flächenansatz für die gewählten Plattenlagen; keine Verschnittoptimierung',basis:`${fmt(area.netAreaM2,2)} m² Netto-Wandfläche ${sides===1?'× 1 Seite':'× 2 Seiten'} × ${k.lagen} Lage${k.lagen===1?'':'n'}; ${fmt(reservePercent)} % Plattenreserve. Öffnungslaibungen sind separat zu planen. Die ausgewiesenen Stück basieren auf 1,25 × ${fmt(plateLengthM,2)} m = ${fmt(plateAreaM2,3)} m² je Platte, ohne Packungs- oder Zuschnittplanung.`},
      {net:cwLfm,unit:'lfm',orderUnit:'lfm',quantityLabel:'Systemansatz (ohne Lieferlängen)',source:'Achsmaß- und Randständeransatz, keine bestätigte Profil-Stückliste',basis:`${fmt(breite,2)} m Wandlänge: Ständer im Achsmaß ${fmt(ACHSMASS_M*100,1)} cm einschließlich zwei Randständern × ${fmt(h,2)} m Höhe. Brutto-Grundraster ohne Abzug von Öffnungen; zusätzliche Tür-/Fensterständer, Stürze, Lieferlängen, Stöße und statische Anforderungen sind nicht eingeplant.`},
      {net:uwLfm,unit:'lfm',orderUnit:'lfm',quantityLabel:'Systemansatz (ohne Lieferlängen)',source:'Geometrischer Ansatz für Boden- und Deckenanschluss, keine bestätigte Profil-Stückliste',basis:`2 × ${fmt(breite,2)} m Wandlänge für UW oben und unten. Kein Abzug für Türen. Öffnungsrahmen, Stürze, Lieferlängen, Stöße und Anschlüsse sind gesondert zu planen.`},
      {net:f*sides*k.lagen*16,unit:'Stk',orderUnit:'Stk',source:'Pauschaler Richtwert je Plattenlage und Wandseite, keine Systemfreigabe',basis:`${fmt(f,2)} m² ${sides===1?'× 1 Seite':'× 2 Seiten'} × ${k.lagen} Lage${k.lagen===1?'':'n'} × 16 Stück/m². Auf ganze Schrauben gerundet; Schraubabstände, Randzonen und Packungsgrößen nach Systemblatt prüfen.`},
      ...(filler ? [{net:filler.netKg,unit:'kg',orderUnit:'kg',source:fillerBasis,basis:`${fmt(f,2)} m² × ${fmt(filler.rate,2)} kg/m² für die gesamte Beplankung auf den gewählten Wandseiten. Auf volle kg gerundet. Bruttoansatz ohne Öffnungsabzug; Zusatzbedarf an Öffnungskanten, Randanschlussfugen und höhere Oberflächengüten getrennt berücksichtigen.`}] : []),
      {net:f*sides*1.3,unit:'lfm',orderUnit:'lfm',source:'Pauschaler Fugenband-Richtwert je beplankte Wandseite, keine Fugenplanung',basis:`${fmt(f,2)} m² ${sides===1?'× 1 Seite':'× 2 Seiten'} × 1,3 lfm/m². Auf volle Laufmeter gerundet; Plattenformat, Öffnungen und tatsächliche Fugenlängen prüfen.`},
      ...(withMW?[{net:area.netAreaM2,reservePercent,unit:'m²',orderUnit:'m²',source:'Flächenansatz für die Wandfüllung, keine Zuschnitt- oder Packungsplanung',basis:`${fmt(area.netAreaM2,2)} m² Netto-Wandfläche + ${fmt(reservePercent)} % Reserve. Auf volle m² gerundet; Dämmstoffdicke, Zuschnitte und erforderliche System-/Schallschutzanforderungen gesondert prüfen.`}]:[]),
    ];
    return out.map((row,i)=>({...row,quantityBreakdown:quantityBreakdown({...plans[i],orderQuantity:row.menge})}));
  }, [flaeche, hoehe, profil, withMW, k, valid, filler, fillerBasis, plateLengthM, plateAreaM2, area, reservePercent, sides, sideText, lining]);


  return (
    <main className="calculator-page" style={{ maxWidth: 1100, margin: "0 auto", padding: "24px 16px", fontFamily: "system-ui, sans-serif" }}>
      <header style={{ marginBottom: 24 }}>
        <a href={publicHref("/")} style={{ color: "#0c4a6e", textDecoration: "none", fontSize: 14 }}>← Alle Bedarfsrechner</a>
        <h1 {...headingProps} style={{ fontSize: 32, margin: "12px 0 6px", lineHeight: 1.2 }}>Trockenbau-Rechner — Trennwände &amp; Vorsatzschalen</h1>
        <p style={{ color: "#555", fontSize: 15, margin: 0 }}>
          Mengen für typische Knauf-Metallständerwände W111 (einlagig), W112 (zweilagig), W113 (dreilagig)
          und W118 (Sicherheitswand) sowie herstellerunabhängige freistehende Vorsatzschalen. Pro m² Wandfläche: Platten, UW/CW-Profile, Mineralwolle, Schrauben und Fugenspachtel.
        </p>
      </header>

      <CalculatorControls publicPage={Boolean(headingProps)}>

      {valid && <p><b>Rechenansatz:</b> {fmt(flaeche, 2)} m² Wandfläche · {fmt(hoehe, 2)} m Höhe · {fmt(flaeche / hoehe, 2)} m Wandlänge · Profilbreite {profil} mm · {withMW ? 'mit' : 'ohne'} Mineralwolle.</p>}
      <CalculatorProjectActions valid={valid}/>
      <CalculatorActions valid={valid} examples={[{id:"small",label:"Beispiel: 10 m² einlagig"},{id:"double",label:"Beispiel: 20 m² zweilagig"},{id:"opening",label:"Beispiel: Wand mit 2 m² Türöffnung"},{id:"lining",label:"Beispiel: Vorsatzschale 20 m²"}]} onExample={(id) => patchInputs({flaeche:id==='small'?10:20,hoehe:2.5,klasse:id==='lining'?'lining1':id==='small'?'w111':'w112',profil:'75',withMW:true,plateLengthM:2.5,fillerRateOverride:0,openingsAreaM2:id==='opening'?2:0,reservePercent:5})} />
      {!valid && <p role="alert">Bitte korrigieren Sie die markierten Eingaben. Danach wird die Bedarfsliste neu berechnet.</p>}
      <p>Mengenüberschlag für eine gerade Wand. Öffnungen reduzieren die Platten- und Dämmfläche. Plattenbreite 1,25 m; Reserve frei einstellbar. Profile bleiben ein Grundraster auf Bruttofläche. Schrauben, Spachtel und Fugenband bleiben ohne Öffnungsabzug als Richtwerte angesetzt.</p>
      {valid && openingsAreaM2 > 0 && <p role="status" style={{padding:12,background:'#fff7ed',borderLeft:'4px solid #c2410c'}}>Öffnungen benötigen zusätzliche Randständer, Stürze und gegebenenfalls Laibungsplatten. Diese Zusatzmengen sind nicht enthalten. Der unveränderte Bruttoansatz für Profile, Schrauben, Spachtel und Fugenband ersetzt keine Detailplanung.</p>}
      {valid && hoehe > plateLengthM && <p role="status">Die Wand ist höher als eine Platte. Der Mengenüberschlag berücksichtigt die gesamte Netto-Wandfläche. Ergänzungsstreifen, Fugenversatz und Zuschnitte separat planen.</p>}
      {valid && (klasse === 'w118' || lining) && !filler && <p role="status">Für diesen Aufbau ist kein allgemeiner Spachtel-Referenzwert hinterlegt. Trage den Wert aus den Systemunterlagen ein, damit die Position berechnet wird.</p>}
      <div style={{ marginBottom: 16, padding: 12, background: "#fef3c7", borderLeft: "4px solid #d97706", borderRadius: 4, fontSize: 14 }}>
        <b>{k?.label}</b> — {k?.note}
      </div>

      <div className="calculator-input-grid" style={{ display: "grid", gridTemplateColumns: "minmax(280px, 1fr) 2fr", gap: 24 }}>
        <section className="calculator-no-print" style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 16 }}>
          <h2 id={headingProps ? "rechner-eingaben" : undefined} tabIndex={headingProps ? -1 : undefined} style={{ fontSize: 18, marginTop: 0 }}>Eingabe</h2>
          <Field label="Brutto-Wandfläche inkl. Öffnungen (m²)" value={flaeche} onChange={setFlaeche} min={0.1} max={10000} step={0.1} />
          <Field label="Wandhöhe (m)" value={hoehe} onChange={setHoehe} min={0.5} max={10} step={0.1} />
          <p style={{fontSize:13,color:"#475569"}}>Die eingegebene Wandhöhe ist eine Rechengröße. Die zulässige Höhe steht im Systemblatt.</p>
          <Field label="Öffnungen gesamt (m², einmal je Wand)" value={openingsAreaM2} onChange={setOpeningsAreaM2}
            error={within(flaeche, 0.1, 10000) && openingsAreaM2 >= flaeche ? "Die Öffnungsfläche muss kleiner als die Brutto-Wandfläche sein." : undefined}
            min={0} max={10000} step={0.01} />
          <p style={{fontSize:13,color:'#475569'}}>Türen und Fenster ausmessen und addieren. Beispiel: 1,00 × 2,00 m = 2,00 m². Die Öffnungen müssen innerhalb der Wand liegen und dürfen sich nicht überlappen.</p>
          <Field label="Reserve für Platten und Dämmung (%)" value={reservePercent} onChange={setReservePercent} min={0} max={30} step={1} />
          <Field label="Plattenlänge (m)" value={plateLengthM} onChange={setPlateLengthM} min={1} max={4} step={0.01} />
          <Field label="Eigener Fugenspachtelverbrauch (kg/m² Wandfläche, 0 = Referenz)" value={fillerRateOverride} onChange={setFillerRateOverride}
            error={fillerRateOverride !== 0 && !within(fillerRateOverride, 0.05, 10) ? "Bitte 0 für den Referenzwert oder 0,05–10 kg/m² eingeben." : undefined}
            min={0} max={10} step={0.05} />
          <Select label="Wandsystem / Vorsatzschale" value={klasse} onChange={setKlasse} options={F_KLASSEN.map(f => ({ value: f.value, label: f.label }))} />
          <Select label="Profilbreite" value={profil} onChange={setProfil} options={PROFIL_CWUW} />
          <Toggle label="Mineralwolle-Dämmung im Ständerwerk" value={withMW} onChange={setWithMW} />
        </section>

        <section data-calculator-result style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8, padding: 16 }}>
          <h2 tabIndex={-1} style={{ fontSize: 18, marginTop: 0 }}>Bedarfsliste</h2>
          {headingProps && valid && <a className={`calculator-no-print ${metricsStyles.edit}`} href="#rechner-eingaben">
            Eingaben bearbeiten
          </a>}
          <table hidden={!valid} style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
            <thead><tr style={{ background: "#fef3c7" }}>
              <th style={cellStyle}>Kategorie</th><th style={cellStyle}>Position</th><th style={cellStyle}>Menge</th>
            </tr></thead>
            <tbody>
              {positionen.map((p, i) => (
                <tr key={i}>
                  <td style={cellStyle}><b>{p.kat}</b></td>
                  <td style={cellStyle}>{p.bez}{p.basis && <div style={{ fontSize: 11, color: "#94a3b8" }}>{p.basis}</div>}</td>
                  <td style={cellStyle}><b>{fmt(p.menge, ["lfm", "m²", "kg"].includes(p.einheit) ? 2 : 0)}</b> {p.einheit}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!valid && <p>Die Bedarfsliste erscheint, sobald die markierten Eingaben korrigiert sind.</p>}
        </section>
      </div>

      {valid && <WallBalance area={area} layers={k.lagen} />}
      {valid&&<QuantityBreakdown positions={positionen}/>}
      {valid&&<QuantityPreview model={{...quantityModel({kind:'wall',width:flaeche/hoehe,height:hoehe,thickness:(Number(profil)+sides*k.lagen*12.5)/1000,layers:[{label:`Beplankung Seite A (${k.lagen} Lagen, Annahme 12,5 mm)`,mm:k.lagen*12.5,color:'#dfd8c4'},{label:`Ständerraum ${profil} mm`,mm:Number(profil),color:'#c4dce3'},...(lining?[]:[{label:`Beplankung Seite B (${k.lagen} Lagen, Annahme 12,5 mm)`,mm:k.lagen*12.5,color:'#dfd8c4'}])],label:'Brutto-Wandkörper und Schichtaufbau; Öffnungen nicht geometrisch dargestellt'}),studs:ceilQuantity((flaeche/hoehe)/.625)+1}}/>}

      <AndereRechner exclude="trockenbau-rechner" />
      <Hinweis />
      <MarkenDisclaimer
        marken={["Knauf", "Knauf Diamant", "Knauf Uniflott"]}
        quellen={[
          { label: "Knauf W11 – Metallständerwände", href: "https://knauf.com/de-DE/systeme/trockenbausysteme/w11-de-metallstaenderwaende" },
          { label: "Knauf Uniflott K4604_DSP.de – Verbrauch, Seite 3", href: UNIFLOTT_DATASHEET },
        ]}
      />
      </CalculatorControls>
    </main>
  );
}

const cellStyle = { padding: "6px 10px", textAlign: "left", borderBottom: "1px solid #f1f5f9", verticalAlign: "top" };
function Select({ label, value, onChange, options }) {
  return (
    <label style={{ display: "block", marginBottom: 12 }}>
      <span style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} style={{ width: "100%", padding: "8px 10px", border: "1px solid #cbd5e1", borderRadius: 6, fontSize: 15, background: "#fff" }}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}
function Toggle({ label, value, onChange }) {
  return (
    <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, fontSize: 14 }}>
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />{label}
    </label>
  );
}
function Hinweis() {
  return (
    <section style={{ marginTop: 24, padding: 16, background: "#f1f5f9", borderRadius: 6, fontSize: 13, color: "#475569" }}>
      <h3 style={{ marginTop: 0, fontSize: 14 }}>Berechnungsgrundlage</h3>
      <ul style={{ paddingLeft: 18, margin: "6px 0" }}>
        <li><b>W111</b>: einlagig beplankte Metallständerwand</li>
        <li><b>W112</b>: zweilagig beplankte Metallständerwand</li>
        <li><b>W113</b>: dreilagig beplankte Metallständerwand; W113-P1 mit 3 × 12,5 mm Diamant je Seite</li>
        <li><b>W118</b>: Sicherheitswand mit variantenabhängiger Kombination aus Diamant und/oder Diamant Steel</li>
        <li><b>Vorsatzschale</b>: freistehendes CW/UW-Ständerwerk, auf einer Seite ein- oder zweilagig. Herstellerunabhängige Geometrieschätzung; Anschlüsse, Befestigung, zulässige Höhe und Dämmung projektbezogen prüfen.</li>
        <li><b>CW-Achsmaß</b>: 62,5 cm Standard</li>
        <li><b>Schrauben</b>: ~16 TN-Schnellbauschrauben/m² pro Lage je Seite</li>
        <li><b>Spachtel</b>: Für W111/W112/W113 gilt die Knauf-Referenz für 12,5 mm HRAK-Platten und Q2 auf beiden Wandseiten. Bei abweichendem Aufbau den eigenen Verbrauch eingeben. Randanschlussfugen sind separat zu berücksichtigen.</li>
      </ul>
      <p><b>Brandschutz/Schallschutz:</b> Eine W-Nummer allein ist kein Nachweis. Verbindlich sind die vollständige, zum Projekt passende Systemvariante, Herstellerunterlagen und gegebenenfalls der Brandschutznachweis. Mengen ohne Gewähr. Hani Tools ist nicht mit Knauf verbunden.</p>
    </section>
  );
}

function WallBalance({area, layers}) {
  const share = area.netAreaM2 / area.grossAreaM2 * 100;
  const card = {padding:14,border:'1px solid #d5e3e6',borderRadius:10,background:'#fff',minWidth:0};
  return <section aria-label="Flächenbilanz der Wand" style={{marginTop:24,padding:20,borderRadius:14,background:'#edf6f7',border:'1px solid #c8dfe3'}}>
    <h2 style={{marginTop:0,fontSize:21}}>Von der Wandfläche zur Plattenmenge</h2>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))',gap:12}}>
      <div style={card}><span>1 · Brutto-Wand</span><strong style={{display:'block',fontSize:24}}>{fmt(area.grossAreaM2,2)} m²</strong><small>inklusive Türen und Fenster</small></div>
      <div style={card}><span>2 · Öffnungen abziehen</span><strong style={{display:'block',fontSize:24}}>− {fmt(area.openingsAreaM2,2)} m²</strong><small>einmal je Wand, nicht je Seite</small></div>
      <div style={card}><span>3 · Netto-Wand</span><strong style={{display:'block',fontSize:24}}>{fmt(area.netAreaM2,2)} m²</strong><small>Basis für Platten und Dämmung</small></div>
    </div>
    <div role="img" aria-label={`${fmt(area.netAreaM2,2)} m² Nettofläche und ${fmt(area.openingsAreaM2,2)} m² Öffnungen von ${fmt(area.grossAreaM2,2)} m² Bruttofläche`} style={{display:'flex',height:24,overflow:'hidden',borderRadius:6,margin:'18px 0 8px',border:'1px solid #94a3b8'}}>
      <span style={{width:`${share}%`,background:'#126979'}}/><span style={{flex:1,background:'repeating-linear-gradient(135deg,#fff 0,#fff 5px,#d6dee3 5px,#d6dee3 10px)'}}/>
    </div>
    <p style={{fontSize:13,marginTop:0}}>Petrol: Nettofläche · Schraffur: Öffnungsfläche. Die Grafik zeigt Flächenanteile, keine Lage oder Form der Öffnungen.</p>
    <p>{fmt(area.netAreaM2,2)} m² × {area.sides} {area.sides===1?'Wandseite':'Wandseiten'} × {layers} {layers===1?'Lage':'Lagen'} = <b>{fmt(area.boardAreaM2,2)} m² Beplankung</b>. Mit {fmt(area.reservePercent,1)} % Reserve: {fmt(area.boardAreaWithReserveM2,2)} m².</p>
    <div style={{...card,borderLeft:'4px solid #126979'}}><b>{fmt(area.boardCount)} Platten mit Öffnungsabzug</b><span style={{display:'block',marginTop:4}}>Ohne Öffnungsabzug wären es bei demselben Format und derselben Reserve {fmt(area.closedBoardCount)} Platten. Flächenüberschlag ohne Laibungen und Zuschnittoptimierung.</span></div>
  </section>;
}
