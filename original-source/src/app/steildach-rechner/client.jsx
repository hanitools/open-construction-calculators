import { publicHref } from '@/lib/site-navigation.mjs';
import { useMemo  } from "react";
import MarkenDisclaimer from "../_components/MarkenDisclaimer";
import {CalculatorWorkbench,CalculatorProjectActions,useCalculatorInput,useCalculatorPatch} from '@/components/calculators/CalculatorWorkbench';
import {ceilQuantity} from '@/lib/calculators/quantity-math.mjs';
import QuantityBreakdown from '@/components/calculators/QuantityBreakdown';
import {quantityBreakdown} from '@/lib/calculators/quantity-breakdown.mjs';
import QuantityPreview from '@/components/calculators/QuantityPreview';
import {quantityModel,gableDimensions} from '@/lib/calculators/quantity-geometry.mjs';
import Field from "@/components/calculators/CalculatorNumberField";
import CalculatorActions, { CalculatorControls } from "@/components/calculators/CalculatorActions";
import { within } from "@/lib/calculators/tile-layout.mjs";
import CalculatorMetrics from '@/components/calculators/CalculatorMetrics';
import {roofCoveringEstimate} from '@/lib/calculators/steildach-materials.mjs';
import AndereRechner from "../_components/AndereRechner";

// Herstellerwerte werden je Modell als Bereich, Näherungswert oder Mindestwert ausgewiesen.
// Für die Verklammerung übernimmt der Rechner ausschließlich einen bereits projektspezifisch
// ermittelten Anteil; Windzone allein reicht für eine Windsogberechnung nicht aus.

const ZIEGEL = [
  { value: "braas_frankfurter", label: "Braas Frankfurter Pfanne (Beton)", stk_qm_min: 9.7, stk_qm: 10.2, stk_qm_max: 10.7, demandKind: "range", rollfirst: "Braas Figaroll Plus" },
  { value: "creaton_harmonie",  label: "Creaton Harmonie (Ton)",            stk_qm_min: 14.2, stk_qm: 14.9, stk_qm_max: 15.6, demandKind: "range", rollfirst: "Creaton Crearoll" },
  { value: "creaton_futura",    label: "Creaton Futura (Flach, Ton)",       stk_qm_min: 10.8, stk_qm: 11.3, stk_qm_max: 11.9, demandKind: "range", rollfirst: "Creaton Crearoll" },
  { value: "nelskamp_planum",   label: "Nelskamp Planum (Beton)",           stk_qm_min: 10.0, stk_qm: 10.0, stk_qm_max: 10.0, demandKind: "approx", rollfirst: "Nelskamp Firstrolle" },
  { value: "wienerberger_plano", label: "Wienerberger Koramic Plano 11 (Ton)", stk_qm_min: 11.0, stk_qm: 11.3, stk_qm_max: 11.6, demandKind: "range", rollfirst: "Wienerberger Koramic Firstrolle" },
  { value: "erlus_linea",       label: "Erlus Linea (Ton)",                  stk_qm_min: 10.4, stk_qm: 10.4, stk_qm_max: 10.4, demandKind: "minimum", rollfirst: "Erlus Firstrolle" },
  { value: "braas_taunus",      label: "Braas Taunus Pfanne (Beton)",        stk_qm_min: 9.7, stk_qm: 10.2, stk_qm_max: 10.7, demandKind: "range", rollfirst: "Braas Figaroll Plus" },
];

const PRESETS = [
  { name: "Garage / Anbau", flaeche: 30, first: 6, ortgang: 12, walm: 0 },
  { name: "EFH Satteldach", flaeche: 150, first: 12, ortgang: 22, walm: 0 },
  { name: "EFH Walmdach", flaeche: 150, first: 6, ortgang: 0, walm: 36 },
  { name: "Großes Wohnhaus", flaeche: 220, first: 14, ortgang: 28, walm: 0 },
];

const DAEMM_ZWISCHEN = [
  { value: "none", label: "Keine Zwischensparrendämmung", lambda: 0 },
  { value: "isover_032", label: "Isover Integra Klemmfilz 032", lambda: 0.032 },
  { value: "knauf_035", label: "Knauf Insulation Naturoll 035", lambda: 0.035 },
  { value: "rockwool_035", label: "Rockwool Klemmrock 035", lambda: 0.035 },
  { value: "steico_flex", label: "Steico Flex Holzfaser 038", lambda: 0.038 },
];

const DAEMM_AUFDACH = [
  { value: "none", label: "Keine Aufsparrendämmung", lambda: 0 },
  { value: "bauder_pir_fa", label: "Bauder PIR Aufdachdämmung λ 0,024", lambda: 0.024 },
  { value: "steico_special", label: "Steico Special Holzfaser λ 0,041", lambda: 0.041 },
];

const DAMPFBREMSEN = [
  { value: "bauder_vap50", label: "Bauder VAP 50" },
  { value: "isover_vario", label: "Isover Vario XtraSafe (feuchtevariabel)" },
  { value: "proclima_intello", label: "Pro Clima Intello Plus (feuchtevariabel)" },
];

const STK_FIRST_LFM = 3.3;
const STK_ORTGANG_LFM = 3.0;
const STK_WALM_LFM = 3.3;
const LATTUNG_M_PRO_QM = 4.0;
const KONTERLATTUNG_M_PRO_QM = 1.5;
const FOLIE_UEBERLAPP = 1.10;

function fmt(n, dec = 0) { return n.toLocaleString("de-DE", { maximumFractionDigits: dec, minimumFractionDigits: dec }); }

export default function Client(props){return <CalculatorWorkbench calculator="steildach-rechner" initialProject={props.initialProject} onProjectChange={props.onProjectChange}><CalculatorBody {...props}/></CalculatorWorkbench>;}

function CalculatorBody({  headingProps }) {
  const patchInputs = useCalculatorPatch();
  const [roofOpeningsAreaM2,setRoofOpeningsAreaM2] = useCalculatorInput('roofOpeningsAreaM2');
  const [tileRateOverride,setTileRateOverride] = useCalculatorInput('tileRateOverride');
  const [manualFlaeche, setFlaeche] = useCalculatorInput('flaeche');
  const [manualFirst, setFirst] = useCalculatorInput('first');
  const [manualOrtgang, setOrtgang] = useCalculatorInput('ortgang');
  const [manualWalm, setWalm] = useCalculatorInput('walm');
  const [verschnittProz, setVerschnittProz] = useCalculatorInput('verschnittProz');
  const [ziegel, setZiegel] = useCalculatorInput('ziegel');
  const [withLatten, setWithLatten] = useCalculatorInput('withLatten');
  const [withFolie, setWithFolie] = useCalculatorInput('withFolie');
  const [withKlammern, setWithKlammern] = useCalculatorInput('withKlammern');
  const [klammerProz, setKlammerProz] = useCalculatorInput('klammerProz');
  const [withAufbau, setWithAufbau] = useCalculatorInput('withAufbau');
  const [zwischenMat, setZwischenMat] = useCalculatorInput('zwischenMat');
  const [zwischenMm, setZwischenMm] = useCalculatorInput('zwischenMm');
  const [aufdachMat, setAufdachMat] = useCalculatorInput('aufdachMat');
  const [aufdachMm, setAufdachMm] = useCalculatorInput('aufdachMm');
  const [dampfbremse, setDampfbremse] = useCalculatorInput('dampfbremse');

  const [shapeMode,setShapeMode]=useCalculatorInput('shapeMode');
  const [roofLength,setRoofLength]=useCalculatorInput('roofLength');
  const [roofSpan,setRoofSpan]=useCalculatorInput('roofSpan');
  const [roofPitch,setRoofPitch]=useCalculatorInput('roofPitch');
  const gable=useMemo(()=>gableDimensions(roofLength,roofSpan,roofPitch),[roofLength,roofSpan,roofPitch]);
  const measured=shapeMode==='gable';
  const selectedPreset = !measured && roofOpeningsAreaM2 === 0
    ? PRESETS.find(preset => preset.flaeche === manualFlaeche && preset.first === manualFirst
      && preset.ortgang === manualOrtgang && preset.walm === manualWalm)
    : undefined;
  const flaeche=measured?(gable.valid?gable.areaM2:0):manualFlaeche;
  const measuredAreaError = measured && gable.valid && !within(flaeche, 1, 10000);
  const first=measured?(gable.valid?gable.ridgeLength:0):manualFirst;
  const ortgang=measured?(gable.valid?gable.vergeLength:0):manualOrtgang;
  const walm=measured?0:manualWalm;
  const z = ZIEGEL.find(x => x.value === ziegel);
  const zwischen = DAEMM_ZWISCHEN.find((material) => material.value === zwischenMat) || DAEMM_ZWISCHEN[0];
  const aufdach = DAEMM_AUFDACH.find((material) => material.value === aufdachMat) || DAEMM_AUFDACH[0];
  const dampfbremseObj = DAMPFBREMSEN.find((material) => material.value === dampfbremse) || DAMPFBREMSEN[0];
  const covering = useMemo(() => roofCoveringEstimate({grossAreaM2:flaeche,openingsAreaM2:roofOpeningsAreaM2,reservePercent:verschnittProz,tileRateOverride,model:z}), [flaeche,roofOpeningsAreaM2,verschnittProz,tileRateOverride,z]);
  const valid = Boolean(covering) && (!measured||gable.valid) && within(flaeche, 1, 10000) && [first, ortgang, walm].every(value => within(value, 0, 10000))
    && within(verschnittProz, 0, 30) && (!withKlammern || within(klammerProz, 0, 100))
    && (!withAufbau || ((zwischenMat === "none" || within(zwischenMm, 20, 400)) && (aufdachMat === "none" || within(aufdachMm, 20, 300))));
  function applyExample(id) {
    const preset = PRESETS[id === 'garage' ? 0 : 1];
    patchInputs({shapeMode:id==='measured'?'gable':'manual',...(id==='measured'?{roofLength:12,roofSpan:10,roofPitch:35}:{flaeche:preset.flaeche,first:preset.first,ortgang:preset.ortgang,walm:preset.walm}),
      verschnittProz:8,ziegel:'creaton_harmonie',withLatten:true,withFolie:true,withKlammern:false,klammerProz:100,
      withAufbau:false,zwischenMat:'knauf_035',zwischenMm:200,aufdachMat:'none',aufdachMm:0,dampfbremse:'isover_vario',
      roofOpeningsAreaM2:id==='openings'?6:0,tileRateOverride:id==='openings'?15:0});
  }
  const uWert = useMemo(() => {
    if (!valid || !withAufbau) return null;
    const rZwischen = zwischen.lambda > 0 && zwischenMm > 0
      ? (zwischenMm / 1000) / (0.9 * zwischen.lambda + 0.1 * 0.13)
      : 0;
    const rAufdach = aufdach.lambda > 0 && aufdachMm > 0 ? (aufdachMm / 1000) / aufdach.lambda : 0;
    if (rZwischen <= 0 && rAufdach <= 0) return null;
    return 1 / (0.10 + rZwischen + rAufdach + 0.04);
  }, [aufdach.lambda, aufdachMm, withAufbau, zwischen.lambda, zwischenMm, valid]);
  const reachesReferenceValue = uWert !== null && uWert <= 0.24;
  const positionen = useMemo(() => {
    if (!valid) return [];
    const f = flaeche, fi = first, or = ortgang, wa = walm;
    const haupt = covering.tileCount;
    const tileArea = covering.netAreaM2;
    const out = [
      { kat: "Dachziegel", bez: z.label, menge: haupt, einheit: "Stk",
        basis: covering.manual
          ? `${fmt(tileArea,2)} m² Netto-Deckfläche × ${fmt(covering.rate,2)} Stk/m² (eigene Deckmaß-Vorgabe) × ${fmt(100 + verschnittProz,1)} %${covering.warning ? ` · ${covering.warning}` : ""}`
          : z.demandKind === "range"
          ? `${fmt(tileArea,2)} m² × max. ${fmt(z.stk_qm_max, 1)} Stk/m² (Herstellerbereich ${fmt(z.stk_qm_min, 1)}–${fmt(z.stk_qm_max, 1)}) × ${fmt(100 + verschnittProz,1)} %`
          : z.demandKind === "minimum"
            ? `${fmt(tileArea,2)} m² × Hersteller-Mindestwert ${fmt(z.stk_qm_min, 1)} Stk/m² × ${fmt(100 + verschnittProz,1)} % · Deckmaß vor Bestellung prüfen`
            : `${fmt(tileArea,2)} m² × Hersteller-Näherungswert ${fmt(z.stk_qm, 1)} Stk/m² × ${fmt(100 + verschnittProz,1)} %` },
    ];
    if (fi > 0) {
      out.push({ kat: "First", bez: "Firstziegel passend", menge: ceilQuantity(fi * STK_FIRST_LFM), einheit: "Stk", basis: `${fmt(fi,2)} lfm × ${fmt(STK_FIRST_LFM,1)} Stk/lfm` });
      out.push({ kat: "First", bez: "Firstlatte + Halter", menge: fi, einheit: "lfm" });
      out.push({ kat: "First", bez: z.rollfirst, menge: ceilQuantity(fi), einheit: "lfm", basis: "Hersteller-passende Firstrolle" });
    }
    if (or > 0) {
      out.push({ kat: "Ortgang", bez: "Ortgangziegel (links + rechts)", menge: ceilQuantity(or * STK_ORTGANG_LFM), einheit: "Stk", basis: `${fmt(or,2)} lfm × ${fmt(STK_ORTGANG_LFM,1)} Stk/lfm` });
    }
    if (wa > 0) {
      out.push({ kat: "Walm/Grat", bez: "Walm-/Gratziegel", menge: ceilQuantity(wa * STK_WALM_LFM), einheit: "Stk", basis: `${fmt(wa,2)} lfm × ${fmt(STK_WALM_LFM,1)} Stk/lfm` });
    }
    if (withLatten) {
      out.push({ kat: "Holz", bez: "Traglatten · Querschnitt und Sortierklasse nach Statik/Systemvorgabe", menge: ceilQuantity(f * LATTUNG_M_PRO_QM), einheit: "lfm", basis: `Grober Längenansatz ${LATTUNG_M_PRO_QM.toLocaleString("de-DE")} lfm/m²; Lattenabstand und Querschnitt projektspezifisch festlegen` });
      out.push({ kat: "Holz", bez: "Konterlatten · Querschnitt nach Dachaufbau", menge: ceilQuantity(f * KONTERLATTUNG_M_PRO_QM), einheit: "lfm", basis: `Grober Längenansatz ${KONTERLATTUNG_M_PRO_QM.toLocaleString("de-DE")} lfm/m²` });
    }
    if (withFolie) {
      out.push({ kat: "Unterdeckung", bez: "Unterspannbahn USB-SK (Selbstklebestreifen)", menge: ceilQuantity(f * FOLIE_UEBERLAPP), einheit: "m²", basis: `${fmt(f,2)} m² × ${Math.round(FOLIE_UEBERLAPP*100)}% Überlappung` });
    }
    if (withKlammern) {
      out.push({ kat: "Befestigung", bez: `Passende Sturmklammer für ${z.label}`, menge: ceilQuantity(haupt * klammerProz / 100), einheit: "Stk",
        basis: `${haupt} Flächenziegel × ${fmt(klammerProz,1)} % aus projektspezifischer Vorgabe; Klammermodell und Verteilung gemäß Windsogberechnung` });
    }
    if (withAufbau) {
      if (zwischen.lambda > 0 && zwischenMm > 0) {
        out.push({ kat: "Dämmung", bez: `${zwischen.label} · ${zwischenMm} mm Zwischensparren`, menge: ceilQuantity(f * 1.05), einheit: "m²", basis: `${fmt(f,2)} m² + 5 % Verschnitt` });
      }
      if (aufdach.lambda > 0 && aufdachMm > 0) {
        out.push({ kat: "Dämmung", bez: `${aufdach.label} · ${aufdachMm} mm Aufsparren`, menge: ceilQuantity(f * 1.05), einheit: "m²", basis: `${fmt(f,2)} m² + 5 % Verschnitt` });
      }
      if ((zwischen.lambda > 0 && zwischenMm > 0) || (aufdach.lambda > 0 && aufdachMm > 0)) {
        out.push({ kat: "Luftdichtheit", bez: `Dampfbremse ${dampfbremseObj.label}`, menge: ceilQuantity(f * 1.15), einheit: "m²", basis: `${fmt(f,2)} m² + 15 % für Überlappung und Anschlüsse` });
        out.push({ kat: "Luftdichtheit", bez: "Systemklebeband und Anschlusskleber für Dampfbremse", menge: ceilQuantity((fi + or + wa) * 2 + Math.sqrt(f) * 4), einheit: "lfm", basis: "Vereinfachter Ansatz für Stöße und Bauteilanschlüsse" });
      }
    }
    const plans = [
      {net:covering.tileNet,reservePercent:verschnittProz,unit:'Stk',orderUnit:'Stk',source:covering.manual?'Eigene Deckmaß-Vorgabe in Stück/m²; keine Herstellerfreigabe':z.demandKind==='range'?'Bestehender konservativer Ansatz mit oberem Herstellerbereich; Deckmaß nicht berechnet':z.demandKind==='minimum'?'Bestehender Hersteller-Mindestansatz; Deckmaß nicht berechnet':'Bestehender Hersteller-Näherungsansatz; Deckmaß nicht berechnet',basis:`${fmt(f,2)} m² Brutto-Deckfläche − ${fmt(roofOpeningsAreaM2,2)} m² Öffnungen = ${fmt(tileArea,2)} m² Netto-Deckfläche × ${fmt(covering.rate,2)} Stück/m² + ${fmt(verschnittProz,1)} % Verschnitt. ${covering.manual?'Eigene Vorgabe. ':''}${covering.warning || ''} Auf ganze Ziegel gerundet; Deckmaß, Dachdetails und Herstellerplanung vor Bestellung prüfen.`},
      ...(fi>0?[
        {net:fi*STK_FIRST_LFM,unit:'Stk',orderUnit:'Stk',source:'Bestehender pauschaler Firstziegel-Richtwert, keine Hersteller-Stückliste',basis:`${fmt(fi,2)} lfm First × ${fmt(STK_FIRST_LFM,1)} Stück/lfm. Auf ganze Ziegel gerundet; Deckmaß und gewähltes System prüfen.`},
        {net:fi,unit:'lfm',orderUnit:'lfm',quantityLabel:'Eingegebene Planlänge',source:'Vom Projekt eingegebene Firstlänge, keine Lieferlängenplanung',basis:`Eingegebene Firstlänge ${fmt(fi,2)} lfm unverändert. Halterabstände, Stöße, Querschnitt und Lieferlängen sind nicht berechnet.`},
        {net:fi,unit:'lfm',orderUnit:'lfm',source:'Pauschaler Längenansatz für eine passende Firstrolle, keine Produktfreigabe',basis:`${fmt(fi,2)} lfm First auf volle Laufmeter gerundet. Produktkompatibilität, Überlappung und Lieferlängen vor Bestellung prüfen.`},
      ]:[]),
      ...(or>0?[{net:or*STK_ORTGANG_LFM,unit:'Stk',orderUnit:'Stk',source:'Bestehender pauschaler Ortgangziegel-Richtwert, keine Hersteller-Stückliste',basis:`${fmt(or,2)} lfm Ortgang × ${fmt(STK_ORTGANG_LFM,1)} Stück/lfm. Auf ganze Ziegel gerundet; Dachform, Deckmaß und System prüfen.`}]:[]),
      ...(wa>0?[{net:wa*STK_WALM_LFM,unit:'Stk',orderUnit:'Stk',source:'Bestehender pauschaler Walm-/Gratziegel-Richtwert, keine Hersteller-Stückliste',basis:`${fmt(wa,2)} lfm Walm/Grat × ${fmt(STK_WALM_LFM,1)} Stück/lfm. Auf ganze Ziegel gerundet; Geometrie, Deckmaß und System prüfen.`}]:[]),
      ...(withLatten?[
        {net:f*LATTUNG_M_PRO_QM,unit:'lfm',orderUnit:'lfm',source:'Pauschaler Längenansatz, kein Latten- oder Statiknachweis',basis:`${fmt(f,2)} m² × ${fmt(LATTUNG_M_PRO_QM,1)} lfm/m². Auf volle Laufmeter gerundet; Lattenabstand, Querschnitt, Sortierklasse, Stöße und Lieferlängen sind nicht geplant.`},
        {net:f*KONTERLATTUNG_M_PRO_QM,unit:'lfm',orderUnit:'lfm',source:'Pauschaler Längenansatz, kein Konterlatten- oder Statiknachweis',basis:`${fmt(f,2)} m² × ${fmt(KONTERLATTUNG_M_PRO_QM,1)} lfm/m². Auf volle Laufmeter gerundet; Querschnitt, Stöße, Befestigung und Lieferlängen sind nicht geplant.`},
      ]:[]),
      ...(withFolie?[{net:f,reservePercent:(FOLIE_UEBERLAPP-1)*100,allowanceLabel:'Überlappungszuschlag',unit:'m²',orderUnit:'m²',source:'Pauschaler Flächenzuschlag für Überlappung, keine Bahnenplanung',basis:`${fmt(f,2)} m² Dachfläche + ${fmt((FOLIE_UEBERLAPP-1)*100,0)} % Überlappungszuschlag. Auf volle m² gerundet; Bahnenbreite, Anschlüsse, Durchdringungen und Liefergebinde sind nicht hinterlegt.`}]:[]),
      ...(withKlammern?[{net:haupt*klammerProz/100,unit:'Stk',orderUnit:'Stk',source:'Projektspezifisch vorgegebener Verklammerungsanteil; keine Windsogberechnung',basis:`${haupt} bereits geplante Flächenziegel × ${fmt(klammerProz,1)} %. Auf ganze Klammern gerundet; Modell und Verteilung gemäß Windsognachweis prüfen.`}]:[]),
      ...(withAufbau&&zwischen.lambda>0&&zwischenMm>0?[{net:f,reservePercent:5,unit:'m²',orderUnit:'m²',source:'Flächenansatz für Zwischensparrendämmung, keine Zuschnitt- oder Packungsplanung',basis:`${fmt(f,2)} m² Dachfläche + 5 % Verschnitt. Auf volle m² gerundet; Sparrenabstände, Zuschnitte, Dicke und geforderter Aufbau sind gesondert zu prüfen.`}]:[]),
      ...(withAufbau&&aufdach.lambda>0&&aufdachMm>0?[{net:f,reservePercent:5,unit:'m²',orderUnit:'m²',source:'Flächenansatz für Aufsparrendämmung, keine Platten- oder Packungsplanung',basis:`${fmt(f,2)} m² Dachfläche + 5 % Verschnitt. Auf volle m² gerundet; Plattenlayout, Anschlüsse, Dicke und geforderter Aufbau sind gesondert zu prüfen.`}]:[]),
      ...(withAufbau&&((zwischen.lambda>0&&zwischenMm>0)||(aufdach.lambda>0&&aufdachMm>0))?[
        {net:f,reservePercent:15,allowanceLabel:'Überlappungs- und Anschlusszuschlag',unit:'m²',orderUnit:'m²',source:'Pauschaler Flächenzuschlag für Luftdichtheit, keine Bahnenplanung',basis:`${fmt(f,2)} m² Dachfläche + 15 % für Überlappung und Anschlüsse. Auf volle m² gerundet; Bahnen, Durchdringungen und Hersteller-Systemdetails sind nicht hinterlegt.`},
        {net:(fi+or+wa)*2+Math.sqrt(f)*4,unit:'lfm',orderUnit:'lfm',source:'Vereinfachter Richtwert für Stöße und Anschlüsse, keine Anschlussplanung',basis:`2 × (First ${fmt(fi,2)} m + Ortgang ${fmt(or,2)} m + Walm/Grat ${fmt(wa,2)} m) + 4 × √${fmt(f,2)} m². Auf volle Laufmeter gerundet; Details, Durchdringungen und Systemvorgaben prüfen.`},
      ]:[]),
    ];
    if(plans.length!==out.length)throw new Error('Steildach-Mengenansatz ist unvollständig');
    return out.map((row,i)=>({...row,quantityBreakdown:quantityBreakdown({...plans[i],basis:plans[i].basis+(roofOpeningsAreaM2>0&&!['Dachziegel','Befestigung'].includes(row.kat)?' Öffnungsabzug nur bei Flächenziegeln; dieser Brutto-/Längenansatz bleibt unverändert. Zusätzliche Öffnungsdetails separat planen.':''),orderQuantity:row.menge})}));
  }, [aufdach, aufdachMm, dampfbremseObj.label, flaeche, first, klammerProz, ortgang, walm, verschnittProz, withAufbau, withLatten, withFolie, withKlammern, z, zwischen, zwischenMm, valid, covering, roofOpeningsAreaM2]);


  return (
    <main className="calculator-page" style={{ maxWidth: 1100, margin: "0 auto", padding: "24px 16px", fontFamily: "system-ui, sans-serif" }}>
      <header style={{ marginBottom: 24 }}>
        <a href={publicHref("/")} style={{ color: "#0c4a6e", textDecoration: "none", fontSize: 14 }}>← Alle Bedarfsrechner</a>
        <h1 {...headingProps} style={{ fontSize: 32, margin: "12px 0 6px", lineHeight: 1.2 }}>Steildach-Bedarfsrechner</h1>
        <p style={{ color: "#555", fontSize: 15, margin: 0 }}>
          Dachziegel-Bedarf für Braas, Creaton, Nelskamp, Wienerberger und Erlus. Mit gekennzeichneten Herstellerwerten,
          First und Ortgang, projektspezifischem Verklammerungsanteil sowie optionaler Dämmung und vereinfachtem U-Wert.
        </p>
      </header>

      <CalculatorControls publicPage={Boolean(headingProps)}>

      <CalculatorProjectActions valid={valid}/>
      <CalculatorActions valid={valid} examples={[{id:"garage",label:"Beispiel: Garage 30 m²"},{id:"house",label:"Beispiel: Satteldach 150 m²"},{id:"measured",label:"Beispiel: Satteldach aus Maßen"},{id:"openings",label:"Beispiel: 6 m² Öffnungen, 15 Ziegel/m²"}]} onExample={applyExample} />
      {!valid && <p role="alert">{measuredAreaError
        ? "Die berechnete Dachfläche muss zwischen 1 und 10.000 m² liegen. Prüfen Sie Länge, Spannweite und Neigung."
        : "Bitte korrigieren Sie die markierten Eingaben. Danach wird die Bedarfsliste neu berechnet."}</p>}
      {valid && <section aria-label="Berechnungsdaten" style={{marginBottom:16, padding:16, background:"#f1f5f9", borderRadius:8}}>
        <h2 style={{fontSize:18, marginTop:0}}>Berechnungsdaten</h2>
        <p>{fmt(flaeche, 2)} m² Dachfläche · First {fmt(first, 2)} m · Ortgang {fmt(ortgang, 2)} m · Grat {fmt(walm, 2)} m · Verschnitt {fmt(verschnittProz, 1)} % · {z.label}</p>
        <p>Lattung: {withLatten ? "ja" : "nein"} · Unterspannbahn: {withFolie ? "ja" : "nein"} · Verklammerung: {withKlammern ? `${fmt(klammerProz, 1)} % nach Projektvorgabe` : "nicht eingerechnet"} · Dachaufbau: {withAufbau ? "ja" : "nein"}</p>
        {withAufbau && <p>Zwischensparren: {zwischenMat === "none" ? "keine Dämmung" : `${zwischen.label}, ${zwischenMm} mm`} · Aufsparren: {aufdachMat === "none" ? "keine Dämmung" : `${aufdach.label}, ${aufdachMm} mm`} · Dampfbremse: {dampfbremseObj.label}{uWert !== null && ` · Vereinfachter U-Wert: ${fmt(uWert, 3)} W/(m²·K), kein Nachweis`}</p>}
      </section>}
      {valid && <CalculatorMetrics editHref={headingProps ? "#rechner-eingaben" : undefined} title="Deckfläche und Ziegelbedarf" metrics={[
        {label:'Brutto-Dachfläche',value:`${fmt(flaeche,2)} m²`,detail:'geneigte Fläche aller Dachseiten'},
        {label:'Abzug Öffnungen',value:`− ${fmt(roofOpeningsAreaM2,2)} m²`,detail:'in der geneigten Deckfläche gemessen'},
        {label:'Netto-Deckfläche',value:`${fmt(covering.netAreaM2,2)} m²`,detail:`${fmt(covering.rate,2)} Ziegel/m² · ${covering.manual?'eigene Vorgabe':'hinterlegte Referenz'}`},
        {label:'Flächenziegel',value:`${fmt(covering.tileCount)} Stk`,detail:`inkl. ${fmt(verschnittProz,1)} % Reserve; ohne Öffnungsabzug ${fmt(covering.closedTileCount)} Stk`},
      ]} note="Der Öffnungsabzug gilt nur für Flächenziegel und die daraus ermittelte Klammermenge. Lattung, Bahnen und Dämmung bleiben auf Bruttofläche; First, Ortgang und Grat behalten ihre eigenen Längen. Einfassungen, zusätzliche Latten, Dämmanschlüsse und Abdichtungen an Öffnungen separat planen."/>}
      {valid && covering.warning && <p role="status" style={{padding:12,background:'#fff7ed',borderLeft:'4px solid #c2410c'}}>{covering.warning}</p>}
      <div className="calculator-input-grid" style={{ display: "grid", gridTemplateColumns: "minmax(280px, 1fr) 2fr", gap: 24 }}>
        <section className="calculator-no-print" style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 16 }}>
          <h2 id={headingProps ? "rechner-eingaben" : undefined} tabIndex={headingProps ? -1 : undefined} style={{ fontSize: 18, marginTop: 0 }}>Eingabe</h2>
          <div className="calculator-example-buttons calculator-roof-presets" role="group" aria-label="Dachformen für die manuelle Eingabe">
            {PRESETS.map(preset => (
              <button
                key={preset.name}
                type="button"
                aria-pressed={selectedPreset === preset}
                onClick={() => patchInputs({
                  shapeMode: 'manual', flaeche: preset.flaeche, first: preset.first,
                  ortgang: preset.ortgang, walm: preset.walm, roofOpeningsAreaM2: 0,
                })}
              >
                {selectedPreset === preset && <span aria-hidden="true">✓ </span>}
                {preset.name}
              </button>
            ))}
          </div>
          <Select label="Berechnungsart" value={shapeMode} onChange={setShapeMode} options={[{value:'manual',label:'Fläche und Kantenlängen eingeben'},{value:'gable',label:'Satteldach aus Länge, Spannweite und Neigung'}]}/>
          {measured&&<><Field label="Dachlänge / First (m)" value={roofLength} onChange={setRoofLength} min={.5} max={1000} step={.01}/><Field label="Spannweite (m)" value={roofSpan} onChange={setRoofSpan} min={.5} max={1000} step={.01}/><Field label="Dachneigung (Grad)" value={roofPitch} onChange={setRoofPitch} min={5} max={75} step={1}/></>}
          {!measured&&<>
          <Field label="Brutto-Dachfläche geneigt (m²)" value={flaeche} onChange={setFlaeche} min={1} max={10000} step={1} />
          <Field label="First (lfm)" value={first} onChange={setFirst} min={0} max={10000} step={0.5} />
          <Field label="Ortgang (lfm — beide Seiten)" value={ortgang} onChange={setOrtgang} min={0} max={10000} step={0.5} />
          <Field label="Walm/Grat (lfm)" value={walm} onChange={setWalm} min={0} max={10000} step={0.5} />
          </>}
          <Field label="Öffnungen in geneigter Deckfläche (m²)" value={roofOpeningsAreaM2} onChange={setRoofOpeningsAreaM2}
            error={within(flaeche, 1, 10000) && within(roofOpeningsAreaM2, 0, 10000) && roofOpeningsAreaM2 >= flaeche ? "Die Öffnungsfläche muss kleiner als die geneigte Dachfläche sein." : undefined}
            min={0} max={10000} step={0.01}/>
          <p style={{fontSize:13,color:'#475569'}}>Tatsächlich nicht mit Flächenziegeln gedeckte Bereiche addieren, z. B. Dachfenster oder Schornstein. In der Dachschräge messen, nicht im Grundriss. Keine doppelt erfassten oder überlappenden Flächen.</p>
          <Field label="Verschnitt (%)" value={verschnittProz} onChange={setVerschnittProz} min={0} max={30} step={1} />
          <Select label="Ziegelmodell" value={ziegel} onChange={setZiegel} options={ZIEGEL.map(z => ({ value: z.value, label: z.label }))} />
          <Field label="Eigener Ziegelverbrauch (Stk/m², 0 = Referenz)" value={tileRateOverride} onChange={setTileRateOverride}
            error={tileRateOverride !== 0 && !within(tileRateOverride, 0.1, 100) ? "Bitte 0 für den Referenzwert oder 0,1–100 Stk/m² eingeben." : undefined}
            min={0} max={100} step={0.01}/>
          <p style={{fontSize:13,color:'#475569'}}>Verbrauch aus dem tatsächlichen Deckmaß oder Verlegeplan ohne Reserve eingeben. Beispiel: 0,20 m Deckbreite × 0,3333 m Decklänge ergeben etwa 15 Stk/m². Maßgeblich ist die wirksame Deckfläche, nicht das Außenmaß des Ziegels.</p>
          <div style={{ margin: "-4px 0 12px", color: z.demandKind === "minimum" ? "#9a3412" : "#64748b", fontSize: 12 }}>
            {z.demandKind === "range" && <>Herstellerbedarf: {fmt(z.stk_qm_min, 1)}–{fmt(z.stk_qm_max, 1)} Stk/m². Ohne eigene Vorgabe verwendet der Rechner den höheren Wert.</>}
            {z.demandKind === "approx" && <>Herstellerangabe: ca. {fmt(z.stk_qm, 1)} Stk/m². Deckmaße auf der Baustelle prüfen.</>}
            {z.demandKind === "minimum" && <>Herstellerangabe: ab {fmt(z.stk_qm_min, 1)} Stk/m². Das ist nur ein Mindestansatz; vor Bestellung den tatsächlichen Bedarf über Deckmaß und Herstellerplanung bestimmen.</>}
          </div>
          <Toggle label="Lattung + Konterlattung" value={withLatten} onChange={setWithLatten} />
          <Toggle label="Unterspannbahn USB-SK" value={withFolie} onChange={setWithFolie} />
          <Toggle label="Sturmklammern aus Windsogberechnung übernehmen" value={withKlammern} onChange={setWithKlammern} />
          {withKlammern && <>
            <Field label="Zu verklammernde Flächenziegel laut Vorgabe (%)" value={klammerProz} onChange={setKlammerProz} min={0} max={100} step={1} />
            <div style={{ margin: "-4px 0 12px", color: "#9a3412", fontSize: 12 }}>Keine automatische Windsogberechnung: Anteil, Klammermodell und Verteilung müssen für das konkrete Dach vorgegeben sein.</div>
          </>}
          <div style={{ marginTop: 16, paddingTop: 14, borderTop: "1px solid #cbd5e1" }}>
            <Toggle label="Dachaufbau und Dämmung mitrechnen" value={withAufbau} onChange={setWithAufbau} />
            {withAufbau && <>
              <Select label="Zwischensparrendämmung" value={zwischenMat} onChange={setZwischenMat} options={DAEMM_ZWISCHEN} />
              {zwischenMat !== "none" && <Field label="Dämmstärke zwischen Sparren (mm)" value={zwischenMm} onChange={setZwischenMm} min={20} max={400} step={20} />}
              <Select label="Aufsparrendämmung" value={aufdachMat} onChange={setAufdachMat} options={DAEMM_AUFDACH} />
              {aufdachMat !== "none" && <Field label="Dämmstärke Aufsparren (mm)" value={aufdachMm} onChange={setAufdachMm} min={20} max={300} step={20} />}
              <Select label="Dampfbremse" value={dampfbremse} onChange={setDampfbremse} options={DAMPFBREMSEN} />
              <div style={{ padding: 10, borderRadius: 6, background: uWert === null ? "#f8fafc" : reachesReferenceValue ? "#ecfdf5" : "#fff7ed", color: "#334155", fontSize: 13 }}>
                <b>Vereinfachter U-Wert:</b> {uWert === null ? "Dämmung wählen" : `${fmt(uWert, 3)} W/m²K · ${reachesReferenceValue ? "Orientierungswert 0,24 erreicht" : "über Orientierungswert 0,24"}`}
                {uWert !== null && <div style={{ marginTop: 4, fontSize: 11 }}>Nur Vorplanung – kein energetischer, bauphysikalischer oder förderrechtlicher Nachweis.</div>}
              </div>
            </>}
          </div>
        </section>

        <section style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8, padding: 16 }}>
          <h2 style={{ fontSize: 18, marginTop: 0 }}>Bedarfsliste</h2>
          <table hidden={!valid} style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
            <thead><tr style={{ background: "#fef3c7" }}>
              <th style={cellStyle}>Kategorie</th><th style={cellStyle}>Position</th><th style={cellStyle}>Menge</th>
            </tr></thead>
            <tbody>
              {positionen.map((p, i) => (
                <tr key={i}>
                  <td style={cellStyle}><b>{p.kat}</b></td>
                  <td style={cellStyle}>{p.bez}{p.basis && <div style={{ fontSize: 11, color: "#94a3b8" }}>{p.basis}</div>}</td>
                  <td style={cellStyle}><b>{fmt(p.menge, p.einheit === "lfm" ? 2 : 0)}</b> {p.einheit}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!valid && <p>Die Bedarfsliste erscheint nach der Korrektur.</p>}
        </section>
      </div>

      {valid&&<QuantityBreakdown positions={positionen}/>}
      {valid&&measured&&<QuantityPreview model={quantityModel({kind:'gable',width:roofLength,depth:roofSpan,pitch:roofPitch,label:'Brutto-Satteldach aus Maßen; Öffnungen nicht geometrisch dargestellt'})}/>}
      {!measured&&<p>Für Draufsicht, Schnitt und 3D die Berechnungsart „Satteldach aus Maßen“ wählen. Aus einer Fläche allein wird keine Dachform erfunden.</p>}

      <AndereRechner exclude="steildach-rechner" />
      <Hinweis />
      <MarkenDisclaimer
        marken={["Braas", "Creaton", "Nelskamp", "Wienerberger", "Erlus"]}
        quellen={[
          { label: "creaton.de Produkt-Datenblätter", href: "https://www.creaton.de/" },
          { label: "braas.de Hersteller-Angaben", href: "https://www.braas.de/" },
          { label: "nelskamp.de Planum", href: "https://www.nelskamp.de/de/dachsteine/planum.html" },
          { label: "wienerberger.de Koramic", href: "https://www.wienerberger.de/produkte/dach/dachziegel.html" },
          { label: "erlus.com Linea", href: "https://www.erlus.com/linea" },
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
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}
function Hinweis() {
  return (
    <section style={{ marginTop: 24, padding: 16, background: "#f1f5f9", borderRadius: 6, fontSize: 13, color: "#475569" }}>
      <h3 style={{ marginTop: 0, fontSize: 14 }}>Quellen + Grundlage</h3>
      <ul style={{ paddingLeft: 18, margin: "6px 0" }}>
        <li>Stückzahlen pro m² aus aktuellen Herstellerseiten. Bereiche, Näherungswerte und reine Mindestwerte werden unterschiedlich gekennzeichnet.</li>
        <li>Der Rechner leitet aus einer Windzone keinen Klammeranteil ab. Prozentanteil, Klammermodell und Verteilung müssen aus einer projektspezifischen Windsogberechnung kommen.</li>
        <li>First/Ortgang: ca. 3,3 / 3,0 Stk pro lfm als grober Ansatz; das gewählte Herstellersystem ist maßgeblich.</li>
        <li>Lattenlängen sind grobe Mengenansätze. Querschnitt, Sortierklasse, Achsabstand und Befestigung richten sich nach Dachaufbau, Statik und Systemvorgaben.</li>
        <li>Der U-Wert ist eine vereinfachte Vorabschätzung mit pauschalem Holzanteil. Vollständiger Aufbau, Wärmebrücken, Luftdichtheit und Feuchteschutz sind nicht nachgewiesen.</li>
      </ul>
      <p><b>Wichtig:</b> Die erforderliche Verklammerung hängt unter anderem von Gebäudehöhe, Dachform, Dachbereich, Unterkonstruktion und örtlicher Lage ab. Vor Bestellung ist eine projektspezifische Windsogberechnung erforderlich. Ob und welcher gesetzliche U-Wert-Grenzwert gilt, hängt von Gebäude, Nutzung und Maßnahme ab und muss fachlich geprüft werden. Mengen ohne Gewähr. Hani Tools ist nicht mit Braas, Creaton, Nelskamp, Wienerberger oder Erlus verbunden.</p>
    </section>
  );
}
