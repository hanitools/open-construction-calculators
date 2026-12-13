import { publicHref } from '@/lib/site-navigation.mjs';
import { useMemo  } from "react";
import MarkenDisclaimer from "../_components/MarkenDisclaimer";
import {CalculatorWorkbench,CalculatorProjectActions,useCalculatorInput,useCalculatorPatch} from '@/components/calculators/CalculatorWorkbench';
import {ceilQuantity} from '@/lib/calculators/quantity-math.mjs';
import QuantityBreakdown from '@/components/calculators/QuantityBreakdown';
import CalculatorMetrics from '@/components/calculators/CalculatorMetrics';
import {quantityBreakdown} from '@/lib/calculators/quantity-breakdown.mjs';
import QuantityPreview from '@/components/calculators/QuantityPreview';
import {quantityModel} from '@/lib/calculators/quantity-geometry.mjs';
import Field from "@/components/calculators/CalculatorNumberField";
import CalculatorActions, { CalculatorControls } from "@/components/calculators/CalculatorActions";
import { within } from "@/lib/calculators/tile-layout.mjs";
import { insulationComparison, insulationLayerEstimate, resolveFacadeArea, wdvsBoardOrder, WDVS_MORTAR_REFERENCES } from "@/lib/calculators/wdvs.mjs";
import AndereRechner from "../_components/AndereRechner";

const SYSTEME = [
 {value:'weber_a100',label:'Weber.therm A 100 – Mineralwolle',daemm:'Mineralwolle, λ 0,035 als Rechenannahme',lambda:.035},
 {value:'weber_a200',label:'Weber.therm A 200 – Mineralwolle',daemm:'Mineralwolle, λ 0,035 als Rechenannahme',lambda:.035},
 {value:'weber_plus_ultra',label:'Weber.therm plus ultra – Resol-Hartschaum',daemm:'Resol-Hartschaum, λ 0,022 als Rechenannahme',lambda:.022},
 {value:'weber_mineral',label:'Mineralwolle – neutraler Mengenansatz',daemm:'Mineralwolle, λ 0,037 als Rechenannahme',lambda:.037},
 {value:'sto_classic',label:'StoTherm Classic – EPS',daemm:'EPS, λ 0,035 als Rechenannahme',lambda:.035},
 {value:'sto_mineral',label:'StoTherm Mineral – Mineralwolle',daemm:'Mineralwolle, λ 0,038 als Rechenannahme',lambda:.038},
].map(system=>({...system,kleber:'Systemgeeigneter Klebemörtel – Produkt gemäß Systemfreigabe',armierung:'Systemgeeigneter Armierungsmörtel – Schichtdicke gemäß Systemblatt',gewebe:'Systemgeeignetes Armierungsgewebe',endputz:'Systemgeeigneter Oberputz'}));

const FARBEN_VPM = 0.30; // Liter pro m² (2 Anstriche)

function fmt(n, dec = 0) { return n.toLocaleString("de-DE", { maximumFractionDigits: dec, minimumFractionDigits: dec }); }

export default function Client(props){return <CalculatorWorkbench calculator="wdvs-rechner" initialProject={props.initialProject} onProjectChange={props.onProjectChange}><CalculatorBody {...props}/></CalculatorWorkbench>;}

function CalculatorBody({  headingProps }) {
  const patchProject = useCalculatorPatch();
  const [flaeche, setFlaeche] = useCalculatorInput('flaeche');
  const [openingsAreaM2, setOpeningsAreaM2] = useCalculatorInput('openingsAreaM2');
  const [boardWastePercent, setBoardWastePercent] = useCalculatorInput('boardWastePercent');
  const [boardLengthMm,setBoardLengthMm]=useCalculatorInput('boardLengthMm');
  const [boardWidthMm,setBoardWidthMm]=useCalculatorInput('boardWidthMm');
  const [boardsPerPack,setBoardsPerPack]=useCalculatorInput('boardsPerPack');
  const [meshAllowancePercent, setMeshAllowancePercent] = useCalculatorInput('meshAllowancePercent');
  const [compareInsulation, setCompareInsulation] = useCalculatorInput('compareInsulation');
  const [comparisonThicknessMm, setComparisonThicknessMm] = useCalculatorInput('comparisonThicknessMm');
  const [comparisonLambda, setComparisonLambda] = useCalculatorInput('comparisonLambda');
  const [dicke, setDicke] = useCalculatorInput('dicke');  // mm Dämmplatten-Dicke
  const [system, setSystem] = useCalculatorInput('system');
  const [duebel, setDuebel] = useCalculatorInput('duebel');  // Stk/m²

  const [viewHeight,setViewHeight]=useCalculatorInput('viewHeight');
  const [sockelLength,setSockelLength]=useCalculatorInput('sockelLength');
  const [cornerLength,setCornerLength]=useCalculatorInput('cornerLength');
  const [lambdaOverride, setLambdaOverride] = useCalculatorInput('lambdaOverride');
  const [adhesiveRateOverride, setAdhesiveRateOverride] = useCalculatorInput('adhesiveRateOverride');
  const [reinforcementRateOverride, setReinforcementRateOverride] = useCalculatorInput('reinforcementRateOverride');
  const s = SYSTEME.find(x => x.value === system);
  const lambda = lambdaOverride === 0 ? s?.lambda : lambdaOverride;
  const layerEstimate = insulationLayerEstimate(dicke, lambda);
  const comparison = compareInsulation ? insulationComparison(layerEstimate, comparisonThicknessMm, comparisonLambda) : null;
  const area = resolveFacadeArea(flaeche, openingsAreaM2);
  const netAreaM2 = area.valid ? area.netAreaM2 : null;
  const boardOrder=wdvsBoardOrder({netAreaM2,reservePercent:boardWastePercent,boardLengthMm,boardWidthMm,boardsPerPack});
  const boardOrderText=boardOrder?fmt(boardOrder.boardCount)+' Platten'+(boardOrder.packCount===null?' (Paketgröße nicht eingegeben)': ' · '+fmt(boardOrder.packCount)+' Pakete à '+fmt(boardsPerPack)+' Platten · '+fmt(boardOrder.purchasedBoards)+' Stück Liefermenge'):'';
  const mortar = WDVS_MORTAR_REFERENCES[system];
  const adhesiveRate = adhesiveRateOverride === 0 ? (mortar?.adhesiveRate ?? 4.5) : adhesiveRateOverride;
  const reinforcementRate = reinforcementRateOverride === 0 ? (mortar?.reinforcementRate ?? 4) : reinforcementRateOverride;
  const adhesiveBasis = adhesiveRateOverride > 0 ? 'Eigene Verbrauchsvorgabe' : mortar ? `Referenz: ${mortar.product}` : 'Pauschaler Schätzwert';
  const reinforcementBasis = reinforcementRateOverride > 0 ? 'Eigene Verbrauchsvorgabe' : mortar ? `Referenz: ${mortar.product}` : 'Pauschaler Schätzwert';
  const valid = Boolean(s && layerEstimate && boardOrder) && within(adhesiveRate,.1,50) && within(reinforcementRate,.1,50) && within(viewHeight,.1,100) && within(sockelLength,0,10000) && within(cornerLength,0,10000) && area.valid && within(boardWastePercent, 0, 30) && within(meshAllowancePercent, 0, 50) && (!compareInsulation || Boolean(comparison)) && within(duebel, 4, 14) && Number.isInteger(duebel);
  function applyExample(id) {
    const mineral = id === "mineral";
    patchProject({
      flaeche: mineral ? 120 : 60, openingsAreaM2: id === "openings" ? 12 : 0,
      dicke: mineral ? 160 : 140, system: mineral ? "sto_mineral" : "weber_a200",
      duebel: 8, viewHeight: 3, sockelLength: 0, cornerLength: 0,
      lambdaOverride: 0, adhesiveRateOverride: 0, reinforcementRateOverride: 0,
      boardWastePercent: 5, meshAllowancePercent: 15, boardLengthMm:1000,boardWidthMm:500,boardsPerPack:0,
      compareInsulation: false, comparisonThicknessMm: 180, comparisonLambda: .035,
    });
  }

  function toggleComparison(event) {
    if (event.target.checked) {
      setCompareInsulation(true);
    } else {
      patchProject({
        compareInsulation: false,
        comparisonThicknessMm: within(comparisonThicknessMm,20,400) ? comparisonThicknessMm : 180,
        comparisonLambda: within(comparisonLambda,.015,.12) ? comparisonLambda : .035,
      });
    }
  }
  const uWert = valid ? layerEstimate.layerU : null;
  const reachesReferenceValue = uWert !== null && uWert <= 0.24;

  const positionen = useMemo(() => {
    if (!valid) return [];
    const f = netAreaM2;
    const rows = [
      { kat: "Dämmplatten", bez: `${s.daemm.split(",")[0]} · ${dicke} mm · λ ${fmt(lambda, 3)} W/(m·K)`, menge: ceilQuantity(f * (1 + boardWastePercent / 100)), einheit: "m²", basis: `${fmt(f,2)} m² Fassade + ${fmt(boardWastePercent,1)} % Verschnitt · ${boardOrderText}` },
      { kat: "Kleber",      bez: s.kleber, menge: ceilQuantity(f * adhesiveRate), einheit: "kg", basis: `${fmt(adhesiveRate,2)} kg/m² · ${adhesiveBasis}` },
      { kat: "Befestigung", bez: "Systemgeeignete WDVS-Dübel – Zulassung und Untergrund prüfen",
        menge: ceilQuantity(f * duebel), einheit: "Stk", basis: `${duebel} Stk/m² aus Projektvorgabe, keine Dübelbemessung` },
      { kat: "Armierung",   bez: s.armierung, menge: ceilQuantity(f * reinforcementRate), einheit: "kg", basis: `${fmt(reinforcementRate,2)} kg/m² · ${reinforcementBasis}` },
      { kat: "Armierung",   bez: s.gewebe, menge: ceilQuantity(f * (1 + meshAllowancePercent / 100)), einheit: "m²", basis: `${fmt(meshAllowancePercent,1)} % Überlappungszuschlag` },
      { kat: "Endputz",     bez: s.endputz, menge: ceilQuantity(f * 3), einheit: "kg", basis: "ca. 3 kg/m² bei 2 mm Korn" },
      { kat: "Anstrich",    bez: "Fassaden-Egalisationsanstrich (2× Auftrag)",
        menge: ceilQuantity(f * FARBEN_VPM * 10) / 10, einheit: "Liter", basis: `${FARBEN_VPM} l/m² für 2 Anstriche` },
      ...(sockelLength>0?[{kat:'Profile',bez:'Sockelprofil gemäß Systemvorgabe',menge:sockelLength,einheit:'lfm',basis:'Tatsächlich eingegebene Sockellänge, ohne Lieferlängen-/Stoßoptimierung'}]:[]),
      ...(cornerLength>0?[{kat:'Profile',bez:'Eckschutzprofile gemäß Systemvorgabe',menge:cornerLength,einheit:'lfm',basis:'Tatsächlich eingegebene Ecklängen'}]:[]),
    ];
    const plans = [
      {net:f,reservePercent:boardWastePercent,unit:'m²',source:'Pauschaler Verschnittansatz, keine Plattenaufteilung',basis:`${fmt(f,2)} m² Nettofläche + ${fmt(boardWastePercent,1)} % Verschnitt; auf volle m² gerundet. Zusätzlich: ${fmt(boardLengthMm)} × ${fmt(boardWidthMm)} mm, ${boardOrderText}; Lieferfläche ${fmt(boardOrder.purchasedAreaM2,2)} m². Keine Zuschnittoptimierung.`},
      {net:f*adhesiveRate,unit:'kg',source:adhesiveBasis,basis:`${fmt(f,2)} m² × ${fmt(adhesiveRate,2)} kg/m². Verbrauch und Eignung für den tatsächlichen Untergrund prüfen. Ohne Sackrundung.`},
      {net:f*duebel,unit:'Stk',source:'Eigene Dübelvorgabe aus dem Projekt, kein Befestigungsnachweis',basis:`${fmt(f,2)} m² × ${duebel} Stück/m². Auf ganze Dübel gerundet, keine Packungsrundung. Randbereiche, Untergrund und Systemfreigabe gesondert prüfen.`},
      {net:f*reinforcementRate,unit:'kg',source:reinforcementBasis,basis:`${fmt(f,2)} m² × ${fmt(reinforcementRate,2)} kg/m². Verbrauch zur tatsächlichen Schichtdicke im Systemblatt prüfen. Ohne Sackrundung.`},
      {net:f,reservePercent:meshAllowancePercent,allowanceLabel:'Überlappungszuschlag',unit:'m²',source:'Pauschaler Flächenzuschlag, keine ermittelte Rollen- oder Bahnenaufteilung',basis:`${fmt(f,2)} m² × ${fmt(meshAllowancePercent,1)} % zusätzlicher Gewebeflächenansatz. Auf volle m² gerundet; Rollenbreite, Bahnen und tatsächliche Überlappungen prüfen.`},
      {net:f*3,unit:'kg',source:'Pauschaler Oberputzansatz, kein bestätigter Produktverbrauch',basis:`${fmt(f,2)} m² × 3 kg/m² aus bisherigem Ansatz bei 2 mm Korn. Auf volle kg gerundet, ohne Eimer-/Sackrundung; Produktverbrauch prüfen.`},
      {net:f*FARBEN_VPM,unit:'Liter',source:'Pauschaler Gesamtverbrauch für zwei Anstriche',basis:`${fmt(f,2)} m² × ${fmt(FARBEN_VPM,2)} Liter/m² insgesamt für beide Anstriche, nicht je Anstrich. Auf 0,1 Liter gerundet; Liefergebinde nicht hinterlegt.`},
      ...(sockelLength>0?[{net:sockelLength,unit:'lfm',quantityLabel:'Erfasste Planmenge',source:'Eigene Sockelprofillänge',basis:'Eingegebene Länge unverändert, ohne zusätzliche Reserve. Lieferlängen, Stöße und Packungsrundung fehlen; keine bestätigte Bestellstückzahl.'}]:[]),
      ...(cornerLength>0?[{net:cornerLength,unit:'lfm',quantityLabel:'Erfasste Planmenge',source:'Eigene Eckschutzprofillänge',basis:'Eingegebene Länge unverändert, ohne zusätzliche Reserve. Lieferlängen, Stöße und Packungsrundung fehlen; keine bestätigte Bestellstückzahl.'}]:[]),
    ];
    return rows.map((row,i)=>({...row,quantityBreakdown:quantityBreakdown({...plans[i],orderQuantity:row.menge,orderUnit:row.einheit})}));
  }, [netAreaM2, boardWastePercent, meshAllowancePercent, dicke, duebel, s, valid, sockelLength, cornerLength, lambda, adhesiveRate, reinforcementRate, adhesiveBasis, reinforcementBasis,boardLengthMm,boardWidthMm,boardsPerPack,boardOrderText,boardOrder?.purchasedAreaM2]);


  return (
    <main className="calculator-page" style={{ maxWidth: 1100, margin: "0 auto", padding: "24px 16px", fontFamily: "system-ui, sans-serif" }}>
      <header style={{ marginBottom: 24 }}>
        <a href={publicHref("/")} style={{ color: "#0c4a6e", textDecoration: "none", fontSize: 14 }}>← Alle Bedarfsrechner</a>
        <h1 {...headingProps} style={{ fontSize: 32, margin: "12px 0 6px", lineHeight: 1.2 }}>WDVS-Bedarfsrechner — Weber.therm + StoTherm</h1>
        <p style={{ color: "#555", fontSize: 15, margin: 0 }}>
          Vorläufige Mengen für ein Wärmedämm-Verbund-System: Dämmplatten, Klebemörtel, Armierung, Gewebe, Endputz, Dübel.
          Mit Systemreferenzen und gekennzeichneten Materialannahmen. Dazu eine vereinfachte Vorabschätzung der Dämmschicht, kein U-Wert-Nachweis des gesamten Wandaufbaus.
        </p>
      </header>

      <CalculatorControls publicPage={Boolean(headingProps)}>

      <CalculatorProjectActions valid={valid}/>
      <CalculatorActions valid={valid} examples={[{id:"small",label:"Beispiel: 60 m² Fassade"},{id:"openings",label:"Beispiel: 60 m² mit Öffnungen"},{id:"mineral",label:"Beispiel: Mineralwolle 120 m²"}]} onExample={applyExample} />
      {!valid && <p role="alert">Bitte korrigieren Sie die markierten Eingaben. Danach werden Bedarfsliste und Wärmeabschätzung neu berechnet.</p>}
      {valid && <CalculatorMetrics editHref={headingProps ? "#rechner-eingaben" : undefined}
        title="Fassade im Überblick"
        metrics={[
          { label: "Bruttofläche", value: `${fmt(flaeche, 2)} m²` },
          { label: "Öffnungsabzug", value: `${fmt(openingsAreaM2, 2)} m²` },
          { label: "Nettofläche", value: `${fmt(netAreaM2, 2)} m²`, detail: "Ansatz für die Materialliste" },
          { label: "Dämmplatten inkl. Reserve", value: `${fmt(boardOrder.boardCount)} Stück`, detail: `${fmt(boardOrder.targetAreaM2,2)} m² Zielbedarf inkl. Verschnitt` },
          ...(boardOrder.packCount===null?[]:[{label:'Bestellpakete',value:fmt(boardOrder.packCount)+' Pakete',detail:fmt(boardOrder.purchasedBoards)+' Platten · '+fmt(boardOrder.purchasedAreaM2,2)+' m² Lieferfläche'}]),
        ]}
        note="Öffnungen werden als gemessene Gesamtfläche abgezogen. Laibungen, Anschlüsse und zusätzliche Befestiger am Rand müssen separat geplant werden."
      />}
      <p>Klebemörtel und Armierung verwenden je nach System eine Herstellerreferenz oder einen gekennzeichneten Schätzwert. Eigene Datenblattwerte haben Vorrang. Systemzulassung, Schichtdicken und Dübelbemessung für das Projekt prüfen.</p>
      <div className="calculator-input-grid" style={{ display: "grid", gridTemplateColumns: "minmax(280px, 1fr) 2fr", gap: 24 }}>
        <section className="calculator-no-print" style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 16 }}>
          <h2 id={headingProps ? "rechner-eingaben" : undefined} tabIndex={headingProps ? -1 : undefined} style={{ fontSize: 18, marginTop: 0 }}>Eingabe</h2>
          <Field label="Fassadenfläche vor Abzügen (m²)" value={flaeche} onChange={setFlaeche} min={1} max={10000} step={0.01} />
          <Field label="Fenster und Türen: gesamte Abzugsfläche (m²)" value={openingsAreaM2} onChange={setOpeningsAreaM2}
            error={!area.valid && within(flaeche, 1, 10000) && within(openingsAreaM2, 0, 10000) ? area.error : undefined}
            min={0} max={10000} step={0.01} />
          <Field label="Verschnitt für Dämmplatten (%)" value={boardWastePercent} onChange={setBoardWastePercent} min={0} max={30} step={0.1} />
          <Field label="Dämmplattenlänge (mm)" value={boardLengthMm} onChange={setBoardLengthMm} min={100} max={4000} step={1}/>
          <Field label="Dämmplattenbreite (mm)" value={boardWidthMm} onChange={setBoardWidthMm} min={100} max={4000} step={1}/>
          <Field label="Platten pro Paket (0 = unbekannt)" value={boardsPerPack} onChange={setBoardsPerPack}
            error={!Number.isInteger(boardsPerPack) ? "Bitte eine ganze Zahl eingeben." : undefined} min={0} max={500} step={1}/>
          <p style={{fontSize:13,color:'#475569'}}>Beispiel-Plattenformat, keine Herstellerangabe. Tatsächliche Plattenmaße und Paketinhalt aus Produktdaten übernehmen. Stück- und Paketbedarf sind Alternativen zur Flächenangabe, nicht zusätzlich zu bestellen.</p>
          <Field label="Zuschlag für Gewebeüberlappungen (%)" value={meshAllowancePercent} onChange={setMeshAllowancePercent} min={0} max={50} step={0.1} />
          <Field label="Rechenhöhe der rechteckigen Fassade (m)" value={viewHeight} onChange={setViewHeight} min={.1} max={100} step={.1}/><Field label="Sockelprofile: tatsächliche Länge (m)" value={sockelLength} onChange={setSockelLength} min={0} max={10000} step={.1}/><Field label="Eckschutzprofile: tatsächliche Länge (m)" value={cornerLength} onChange={setCornerLength} min={0} max={10000} step={.1}/>
          <Field label="Dämmplatten-Dicke (mm)" value={dicke} onChange={setDicke} min={20} max={400} step={1} />
          <Select label="WDVS-System" value={system} onChange={setSystem} options={SYSTEME.map(x => ({ value: x.value, label: x.label }))} />
          <Field label="Eigene Wärmeleitfähigkeit λ (W/(m·K), 0 = Systemannahme)" value={lambdaOverride} onChange={setLambdaOverride}
            error={lambdaOverride !== 0 && !within(lambdaOverride, 0.015, 0.12) ? "Bitte 0 für den Systemwert oder 0,015–0,120 W/(m·K) eingeben." : undefined}
            min={0} max={0.12} step={0.001} />
          <Field label="Eigener Klebemörtelverbrauch (kg/m², 0 = Vorgabe)" value={adhesiveRateOverride} onChange={setAdhesiveRateOverride}
            error={adhesiveRateOverride !== 0 && !within(adhesiveRateOverride, 0.1, 50) ? "Bitte 0 für die Vorgabe oder 0,1–50 kg/m² eingeben." : undefined}
            min={0} max={50} step={0.1} />
          <Field label="Eigener Armierungsmörtelverbrauch (kg/m², 0 = Vorgabe)" value={reinforcementRateOverride} onChange={setReinforcementRateOverride}
            error={reinforcementRateOverride !== 0 && !within(reinforcementRateOverride, 0.1, 50) ? "Bitte 0 für die Vorgabe oder 0,1–50 kg/m² eingeben." : undefined}
            min={0} max={50} step={0.1} />
          {mortar && <p><a href={mortar.source}>Herstellerunterlage zu {mortar.product}</a></p>}
          <Field label="Dübel/m² laut Projektvorgabe (4–14)" value={duebel} onChange={setDuebel}
            error={!Number.isInteger(duebel) ? "Bitte eine ganze Zahl von 4–14 eingeben." : undefined}
            min={4} max={14} step={1} />

          <label style={{display:"flex",gap:8,alignItems:"center",fontWeight:650,marginTop:12}}>
            <input type="checkbox" checked={compareInsulation} onChange={toggleComparison} />
            Zweite Dämmvariante vergleichen
          </label>
          {compareInsulation && <>
            <Field label="Dicke der Vergleichsvariante (mm)" value={comparisonThicknessMm} onChange={setComparisonThicknessMm} min={20} max={400} step={1} />
            <Field label="Wärmeleitfähigkeit der Vergleichsvariante (W/(m·K))" value={comparisonLambda} onChange={setComparisonLambda} min={0.015} max={0.12} step={0.001} />
          </>}
        </section>

        <section style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8, padding: 16 }}>
          <h2 style={{ fontSize: 18, marginTop: 0 }}>Bedarfsliste — {s?.label}</h2>
          <table hidden={!valid} style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
            <thead><tr style={{ background: "#fef3c7" }}>
              <th style={cellStyle}>Kategorie</th><th style={cellStyle}>Position</th><th style={cellStyle}>Menge</th>
            </tr></thead>
            <tbody>
              {positionen.map((p, i) => (
                <tr key={i}>
                  <td style={cellStyle}><b>{p.kat}</b></td>
                  <td style={cellStyle}>{p.bez}{p.basis && <div style={{ fontSize: 11, color: "#94a3b8" }}>{p.basis}</div>}</td>
                  <td style={cellStyle}><b>{fmt(p.menge, p.einheit === "Liter" ? 1 : p.einheit === "lfm" ? 2 : 0)}</b> {p.einheit}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!valid && <p>Die Bedarfsliste erscheint, sobald die markierten Eingaben korrigiert sind.</p>}
        </section>
      </div>

      {valid && <CalculatorMetrics
        title={comparison ? "Dämmvarianten im Vergleich" : "Wärmeabschätzung der Dämmschicht"}
        metrics={[
          { label: "Gewählter Aufbau", value: `${fmt(uWert, 3)} W/(m²·K)`, detail: `${fmt(dicke)} mm · λ ${fmt(lambda,3)} · R ${fmt(layerEstimate.resistance,3)} m²·K/W` },
          ...(comparison ? [
            { label: "Vergleichsvariante", value: `${fmt(comparison.variant.layerU,3)} W/(m²·K)`, detail: `${fmt(comparisonThicknessMm)} mm · λ ${fmt(comparisonLambda,3)}` },
            { label: "Abweichung zur Hauptvariante", value: `${comparison.changePercent > 0 ? "+" : ""}${fmt(comparison.changePercent,1)} %`, detail: "Die Materialliste bleibt auf die Hauptvariante bezogen." },
          ] : []),
        ]}
        note="Berechnet sind Dämmschicht und Oberflächenwiderstände. Bestandswand, Wärmebrücken und Befestiger sind für den Bauteilnachweis separat zu berücksichtigen."
      />}
      {valid&&<QuantityBreakdown positions={positionen}/>}
      {valid&&<QuantityPreview model={quantityModel({kind:'wall',width:flaeche/viewHeight,height:viewHeight,thickness:dicke/1000,layers:[{label:'Dämmung – ohne Bestandswand, Kleber und Putz',mm:dicke}],label:openingsAreaM2 > 0 ? 'Bruttofassade, Öffnungen nur als Flächenabzug erfasst' : 'Rechteckige Fassaden-Rechenfläche'})}/>}

      <AndereRechner exclude="wdvs-rechner" />
      <Hinweis />
      <MarkenDisclaimer
        marken={["Weber", "Weber.therm", "Sto", "StoTherm", "Saint-Gobain Weber"]}
        quellen={[
          { label: "de.weber Produkt-Datenblätter", href: "https://www.de.weber/" },
          { label: "sto.de System-Datenblätter", href: "https://www.sto.de/" },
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
function Hinweis() {
  return (
    <section style={{ marginTop: 24, padding: 16, background: "#f1f5f9", borderRadius: 6, fontSize: 13, color: "#475569" }}>
      <h3 style={{ marginTop: 0, fontSize: 14 }}>Mengenansätze (pro m² Fassade)</h3>
      <ul style={{ paddingLeft: 18, margin: "6px 0" }}>
        <li>Klebemörtel: bei den belegten Weber-Referenzen 5 kg/m², sonst 4,5 kg/m² als Schätzung. Datenblattwert für Produkt und Auftragsverfahren übernehmen.</li>
        <li>Armierungsmörtel: bei den belegten Weber-Referenzen 7 kg/m², sonst 4 kg/m² als Schätzung. Verbrauch für die erforderliche Schichtdicke aus dem Systemblatt übernehmen.</li>
        <li>Armierungsgewebe: standardmäßig 15 % Zuschlag. Tatsächliche Überlappungen am System prüfen.</li>
        <li>Endputz: 3 kg/m² bei 2 mm Korn</li>
        <li>Dübelzahl aus projektspezifischer Vorgabe. Windzone allein ersetzt keine Bemessung; Randbereiche, Untergrund und System beachten.</li>
        <li>Vereinfachte U-Wert-Vorabschätzung der Dämmschicht mit Rsi 0,13 + Rse 0,04 m²K/W</li>
        <li><a href="https://www.gesetze-im-internet.de/geg/anlage_7.html">GModG Anlage 7</a> nennt 0,24 W/(m²·K) für bestimmte Änderungen an Außenwänden. Entscheidend ist der U-Wert des gesamten Bauteils und die Anwendbarkeit im konkreten Fall.</li>
      </ul>
      <p>Hinweis: Kein energetischer, bauphysikalischer oder förderrechtlicher Nachweis. Hani Tools ist nicht mit Saint-Gobain Weber oder Sto SE verbunden. Verbindliche Mengen und Detailpläne vom System-Hersteller.</p>
    </section>
  );
}
