import { publicHref } from '@/lib/site-navigation.mjs';
import { useEffect, useState, useMemo, useCallback, useRef, useId } from "react";
import MarkenDisclaimer from "../_components/MarkenDisclaimer";
import AndereRechner from "../_components/AndereRechner";
import CalculatorActions, { CalculatorControls } from "@/components/calculators/CalculatorActions";
import { CalculatorProjectFileActions } from "@/components/calculators/CalculatorWorkbench";
import CalculatorMetrics from "@/components/calculators/CalculatorMetrics";
import { roofSlopeInPercent, roofSlopeInUnit } from "@/lib/calculators/roof-slope-units.mjs";
import RoofGeometryPreview from "@/components/calculators/RoofGeometryPreview";
import { roofProjectFromDimensions } from "@/lib/calculators/roof-planner-project.mjs";
import { computeRoofGeometry } from "@/lib/calculators/roof-geometry.mjs";
import { estimateRoofBands } from "@/lib/calculators/roof-estimate.mjs";
import { computeRoofCricket, cricketHeightMmAt, roofCricketDxf } from "@/lib/calculators/roof-cricket.mjs";
import { ROOF_BASE_MATERIALS, ROOF_MATERIAL_REFERENCES as MATERIALS, SHARED_ROOF_MATERIAL, bauderRoofDetails, roofInsulationEstimate } from "@/lib/calculators/roof-material-references.mjs";

import {workspaceProject,normalizeWorkspaceProject,QUICK_ROOF_DEFAULTS} from '@/lib/calculators/workspace-project.mjs';
// Geometrische Vorplanung. Herstellerwerte sind Materialannahmen, kein Verlegeplan.

const SLOPE_UNITS = [
  { value:"percent", label:"Prozent (%)" },
  { value:"millimetres", label:"Millimeter je Meter (mm/m)" },
  { value:"degrees", label:"Grad (°)" },
];

const ENTW_TYPS = [
  { value: 'linie_vorne', label: 'Einseitiges Gefälle zur Dachkante vorne' },
  { value: 'linie_hinten', label: 'Einseitiges Gefälle zur Dachkante hinten' },
  { value: 'punkt_planar', label: 'Ein Punktablauf in der Ecke' },
  { value: 'doppelablauf_planar', label: 'Zwei Punktabläufe in Längsrichtung' },
  { value: 'linie_mittig', label: 'Mittige Längskehle – Gefälle von beiden Seiten' },
  { value: 'schweineruecken_quer', label: 'Mittiger First längs – Gefälle über die Breite' },
  { value: 'schweineruecken_laengs', label: 'Mittiger First quer – Gefälle über die Länge' },
  { value: 'dachreiter', label: 'Dachreiter – Zusatzgefälle zwischen zwei Abläufen' },
];

function validInsulationThickness(value) { return Number.isFinite(value) && value >= 0 && value <= 500; }

function validPlateSize(value) { return Number.isFinite(value) && value >= 100 && value <= 5000; }

function fmt(n, dec = 2) { return n.toLocaleString("de-DE", { maximumFractionDigits: dec, minimumFractionDigits: dec }); }

export default function GefaelleRechnerClient({ initialProject,onProjectChange,headingProps }) {
  const [initial] = useState(()=>initialProject?normalizeWorkspaceProject('flachdach',initialProject):null);
  const defaults=initial?.values||QUICK_ROOF_DEFAULTS;
  const [rememberedRoof,setRememberedRoof]=useState(initial?.schema==='hani-roof-project-v1'?initial:null);
  const [rememberedDraft, setRememberedDraft] = useState(null);
  const canResumeRoof = Boolean(rememberedRoof || rememberedDraft);
  const receiveRoof=useCallback(p=>{if(p)setRememberedRoof(p);onProjectChange?.(p);},[onProjectChange]);
  const [plannerMode, setPlannerMode] = useState(initial?.schema==='hani-roof-project-v1'?'polygon':'standard');
  const [PolygonRoofPlanner, setPolygonRoofPlanner] = useState(null);
  const [plannerLoadFailed, setPlannerLoadFailed] = useState(false);
  const modeHeading = useRef(null);
  const loadingBackButton = useRef(null);
  const nextFocus = useRef(null);

  const setModeHeading = useCallback(node => {
    // Keep focus on the corresponding control when the loading view is replaced.
    if (!node && modeHeading.current === document.activeElement) {
      nextFocus.current = 'heading';
    }
    modeHeading.current = node;
    if (node && nextFocus.current === 'heading') {
      nextFocus.current = null;
      node.focus({ preventScroll: true });
      node.scrollIntoView({ block: 'start' });
    }
  }, []);

  const setLoadingBackButton = useCallback(node => {
    if (!node && nextFocus.current === null && loadingBackButton.current === document.activeElement) {
      nextFocus.current = 'back';
    }
    loadingBackButton.current = node;
  }, []);

  const setPlannerBackButton = useCallback(node => {
    if (!node || nextFocus.current !== 'back') return;
    nextFocus.current = null;
    const target = node.disabled ? modeHeading.current : node;
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'center' });
  }, []);

  const modeHeadingProps = headingProps ? { ...headingProps, ref: setModeHeading } : undefined;

  function rememberModeFocus(event) {
    nextFocus.current = headingProps && event.currentTarget === document.activeElement ? 'heading' : null;
  }

  useEffect(() => {
    if (plannerMode !== 'polygon' || PolygonRoofPlanner) return;
    let active = true;
    import('@/components/calculators/PolygonRoofPlanner').then(
      ({ default: Planner }) => { if (active) setPolygonRoofPlanner(() => Planner); },
      () => { if (active) setPlannerLoadFailed(true); },
    );
    return () => { active = false; };
  }, [plannerMode, PolygonRoofPlanner]);
  const [laenge, setLaenge] = useState(defaults.laenge);
  const [breite, setBreite] = useState(defaults.breite);
  const [gefaelle, setGefaelle] = useState(defaults.gefaelle);
  const [slopeUnit, setSlopeUnit] = useState('percent');
  const [slopeInput, setSlopeInput] = useState(defaults.gefaelle);
  const [entwTyp, setEntwTyp] = useState(defaults.entwTyp);
  const [matId, setMatId] = useState(defaults.matId);
  const [grunddMm, setGrunddMm] = useState(defaults.grunddMm);
  const [anfangMm, setAnfangMm] = useState(defaults.anfangMm);
  const [longSlope, setLongSlope] = useState(defaults.longSlope);
  const [crossSlope, setCrossSlope] = useState(defaults.crossSlope);
  const [plateL, setPlateL] = useState(defaults.plateL);
  const [plateB, setPlateB] = useState(defaults.plateB);
  const [baseMatId, setBaseMatId] = useState(defaults.baseMatId);
  const [basePlateL, setBasePlateL] = useState(defaults.basePlateL);
  const [basePlateB, setBasePlateB] = useState(defaults.basePlateB);
  const isCricket = entwTyp === 'dachreiter';

  const mat = MATERIALS.find(m => m.value === matId) || MATERIALS[0];
  const isGefael = mat.gefael !== false;
  const sharedMaterial = baseMatId === SHARED_ROOF_MATERIAL;
  const baseMaterial = sharedMaterial ? mat : ROOF_BASE_MATERIALS.find(m => m.value === baseMatId);
  const enteredGroundLength = sharedMaterial ? plateL : basePlateL;
  const enteredGroundWidth = sharedMaterial ? plateB : basePlateB;
  const groundLength = isCricket && !validPlateSize(enteredGroundLength) ? baseMaterial.plateLDefault : enteredGroundLength;
  const groundWidth = isCricket && !validPlateSize(enteredGroundWidth) ? baseMaterial.plateBDefault : enteredGroundWidth;
  const taperLength = isCricket && !validPlateSize(plateL) ? mat.plateLDefault : plateL;
  const taperWidth = isCricket && !validPlateSize(plateB) ? mat.plateBDefault : plateB;
  const minimumBaseThickness = baseMaterial.minThicknessMm || 0;
  const baseThicknessValid = isCricket || grunddMm === 0 || grunddMm >= minimumBaseThickness;

  const geometry = useMemo(() => isCricket
    ? computeRoofCricket({ drainDistanceM: laenge, baseSlopePercent: gefaelle, longitudinalSlopePercent: longSlope, transverseSlopePercent: crossSlope, baseThicknessMm: Number(grunddMm) + Number(anfangMm) })
    : computeRoofGeometry({ length: laenge, width: breite, slope: gefaelle, mode: entwTyp, baseThicknessMm: Number(grunddMm) + (isGefael ? Number(anfangMm) : 0) }), [isCricket, laenge, breite, gefaelle, longSlope, crossSlope, entwTyp, grunddMm, anfangMm, isGefael]);
  const valid = geometry.valid && [grunddMm, anfangMm].every(validInsulationThickness)
    && baseThicknessValid && [taperLength, taperWidth, groundLength, groundWidth].every(validPlateSize);
  const flaeche = valid ? geometry.areaM2 : 0;
  const maxHeightMm = valid && (isGefael || isCricket) ? geometry.riseMm : 0;
  const estimate = useMemo(() => valid && isGefael && !isCricket ? estimateRoofBands(geometry, { nominalStepMm: mat.stufeMm || 25, startMm: anfangMm, plateAreaM2: plateL * plateB / 1000000 }) : { bands: [], meanRiseMm: 0 }, [geometry, isGefael, isCricket, mat, valid, anfangMm, plateL, plateB]);
  const plattenstufen = useMemo(() => estimate.bands.map(band => ({ stufe: `${fmt(band.lowerMm, 0)}–${fmt(band.upperMm, 0)} mm`, anteilProz: band.sharePercent, stk: band.estimatedPieces, areaM2: band.areaM2 })), [estimate.bands]);
  const taperMm = isGefael ? anfangMm + estimate.meanRiseMm : 0;
  const insulation = valid && !isCricket
    ? roofInsulationEstimate({ base: baseMaterial, taper: mat, baseMm: grunddMm, taperMm, shared: sharedMaterial })
    : { uValue: null, baseLambda: null, taperLambda: null };
  const uWert = insulation.uValue;
  const roofDetails = valid ? bauderRoofDetails(geometry, matId) : [];
  const reachesReferenceValue = uWert !== null && uWert <= .20;

  function changeBaseMaterial(id) {
    setBaseMatId(id);
    const next = id === SHARED_ROOF_MATERIAL ? null : ROOF_BASE_MATERIALS.find(m => m.value === id);
    setBasePlateL(next?.plateLDefault ?? plateL);
    setBasePlateB(next?.plateBDefault ?? plateB);
  }

  function changeTaperMaterial(id) {
    const next = MATERIALS.find(m => m.value === id);
    setMatId(id);
    if (next.gefael === false && !isCricket && !validInsulationThickness(anfangMm)) {
      setAnfangMm(defaults.anfangMm);
    }
    setPlateL(next.plateLDefault);
    setPlateB(next.plateBDefault);
  }

  function changeSlope(value) {
    setSlopeInput(value);
    setGefaelle(roofSlopeInPercent(value, slopeUnit) ?? '');
  }

  function changeSlopeUnit(unit) {
    const converted = roofSlopeInUnit(gefaelle, unit);
    setSlopeUnit(unit);
    setSlopeInput(converted === null ? '' : Number(converted.toPrecision(12)));
  }

  function loadExample(id) {
    const examples = {
      dachreiter: { entwTyp: 'dachreiter' },
      garage: { entwTyp: 'linie_vorne' },
      sattel: { entwTyp: 'schweineruecken_quer', laenge: 8, breite: 6 },
      ablaeufe: { entwTyp: 'doppelablauf_planar' },
    };
    const example = examples[id];
    if (example) applyQuickValues({ ...QUICK_ROOF_DEFAULTS, ...example });
  }

  const grundPlattenStk = useMemo(() => {
    if (!valid || grunddMm <= 0 || isCricket) return 0;
    const plattenFl = groundLength * groundWidth / 1000000;
    return Math.ceil(flaeche / plattenFl);
  }, [grunddMm, flaeche, groundLength, groundWidth, isCricket, valid]);

  const gesamtStk = plattenstufen.reduce((s, p) => s + p.stk, 0);


  const createQuickProject = useCallback(() => workspaceProject('flachdach', {
    laenge, breite, gefaelle, entwTyp, matId, grunddMm, anfangMm, longSlope, crossSlope,
    plateL: taperLength, plateB: taperWidth, baseMatId, basePlateL: groundLength, basePlateB: groundWidth,
  }), [laenge, breite, gefaelle, entwTyp, matId, grunddMm, anfangMm, longSlope, crossSlope,
    taperLength, taperWidth, baseMatId, groundLength, groundWidth]);

  useEffect(() => {
    if (!onProjectChange || plannerMode !== 'standard') return;
    try { onProjectChange(valid ? createQuickProject() : null); }
    catch { onProjectChange(null); }
  }, [onProjectChange, plannerMode, valid, createQuickProject]);

  function restoreQuickProject(text) {
    let file;
    try { file = JSON.parse(text); }
    catch { throw Error('Die Datei enthält kein gültiges JSON.'); }
    const { values } = normalizeWorkspaceProject('flachdach', file);
    if (!values) throw Error('Öffne diese Projektdatei in der erweiterten Dachplanung.');
    const unit = SLOPE_UNITS.some(option => option.value === file.slopeUnit) ? file.slopeUnit : 'percent';
    applyQuickValues(values, unit);
  }

  function applyQuickValues(values, unit = 'percent') {
    setLaenge(values.laenge);
    setBreite(values.breite);
    setGefaelle(values.gefaelle);
    setSlopeUnit(unit);
    setSlopeInput(unit === 'percent' ? values.gefaelle : Number(roofSlopeInUnit(values.gefaelle, unit).toPrecision(12)));
    setEntwTyp(values.entwTyp);
    setMatId(values.matId);
    setGrunddMm(values.grunddMm);
    setAnfangMm(values.anfangMm);
    setLongSlope(values.longSlope);
    setCrossSlope(values.crossSlope);
    setPlateL(values.plateL);
    setPlateB(values.plateB);
    setBaseMatId(values.baseMatId);
    setBasePlateL(values.basePlateL);
    setBasePlateB(values.basePlateB);
  }


  function openDetailedPlanner(event) {
    rememberModeFocus(event);
    if (!canResumeRoof && !isCricket) {
      setRememberedRoof(roofProjectFromDimensions(laenge, breite));
    }
    setPlannerMode('polygon');
  }

  if (plannerMode === 'polygon') {
    const backToStandard = (event, draft) => {
      rememberModeFocus(event);
      if (draft) setRememberedDraft(draft);
      setPlannerMode('standard');
      setPlannerLoadFailed(false);
    };
    if (PolygonRoofPlanner) return <PolygonRoofPlanner headingProps={modeHeadingProps} backButtonRef={headingProps ? setPlannerBackButton : undefined} initialProject={rememberedRoof} initialDraft={rememberedDraft} onProjectChange={receiveRoof}  onBack={backToStandard} />;
    return (
      <section className="calculator-page" style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 16px' }}>
        <h1 {...modeHeadingProps}>Dachform und Abläufe planen</h1>
        {plannerLoadFailed
          ? <p role="alert">Die Dachplanung konnte nicht geladen werden. Öffnen Sie den Schnellrechner und versuchen Sie es erneut.</p>
          : <p role="status">Dachplanung wird geladen …</p>}
        <button ref={headingProps ? setLoadingBackButton : undefined} type="button" className="calculator-no-print" onClick={backToStandard}>Zum Schnellrechner</button>
      </section>
    );
  }

  return (
    <main className="calculator-page" style={{ maxWidth: 1100, margin: "0 auto", padding: "24px 16px", fontFamily: "system-ui, sans-serif" }}>
      <header style={{ marginBottom: 24 }}>
        <a href={publicHref("/")} style={{ color: "#0c4a6e", textDecoration: "none", fontSize: 14 }}>← Alle Bedarfsrechner</a>
        <h1 {...modeHeadingProps} style={{ fontSize: 32, margin: "12px 0 6px", lineHeight: 1.2 }}>
          Gefälleplan-Rechner für Flachdächer
        </h1>
        <p style={{ color: "#555", fontSize: 15, margin: 0 }}>
          Gefälle, Höhen und Gefälledämmung überschlagen: mit Dachskizze, Seitenansicht, 3D, Beispielen und DXF.
          2 % entsprechen 20 mm Höhenunterschied pro Meter. Die Ausgabe ist eine Vorplanung.
        </p>
      </header>

      <CalculatorControls publicPage={Boolean(headingProps)}>

      <p className="calculator-no-print"><button type="button" onClick={openDetailedPlanner} style={{ padding: '12px 16px', borderRadius: 8, border: '1px solid #174b64', background: '#174b64', color: 'white', cursor: 'pointer' }}>{canResumeRoof ? 'Dachplanung fortsetzen' : 'Dachform und Abläufe planen'}</button></p>
      <p className="calculator-no-print">
        {canResumeRoof
          ? 'Öffnet deinen Entwurf in der erweiterten Dachplanung. Eingaben im Schnellrechner sind davon unabhängig.'
          : isCricket
            ? 'Die erweiterte Dachplanung startet mit einem Beispiel. Der Ablaufabstand bleibt im Schnellrechner erhalten.'
            : 'Gültige Dachmaße werden beim ersten Öffnen übernommen. Die Ablaufpositionen und der Dämmaufbau sind Startwerte.'}
      </p>
      <CalculatorActions valid={valid} inputVersion={JSON.stringify([
        laenge, breite, gefaelle, slopeInput, entwTyp, matId, grunddMm, anfangMm,
        longSlope, crossSlope, plateL, plateB, baseMatId, basePlateL, basePlateB,
      ])} onExample={loadExample} examples={[{ id: 'garage', label: 'Garage · 6 × 3 m' }, { id: 'sattel', label: 'Mittiger First · 8 × 6 m' }, { id: 'ablaeufe', label: 'Zwei Abläufe · 6 × 3 m' }, { id: 'dachreiter', label: 'Dachreiter · 6 m Ablaufabstand' }]} />
      <CalculatorProjectFileActions
        valid={valid}
        filename="hani-tools-gefaelleplan-rechner.json"
        serialize={() => JSON.stringify({ ...createQuickProject(), slopeUnit }, null, 2) + '\n'}
        restore={restoreQuickProject}
      />
      <details className="calculator-no-print" style={{ marginBottom: 20 }}><summary style={{ cursor: 'pointer', fontWeight: 700 }}>So liest du den Gefälleplan</summary><p>Ein 3 m langer Gefälleweg mit 2 % ergibt 60 mm Höhenunterschied. Länge und Breite bestimmen die Dachfläche; entscheidend für die Höhe ist die Strecke in Gefällerichtung. Im Beispiel „Garage“ fließt das Wasser über die 3 m breite Seite nach vorne.</p><p>Ein mittiger First verteilt das Wasser nach außen. Beim Dachreiter zwischen zwei Abläufen sind die Längs- und Querneigungen des Zusatzkörpers von der resultierenden Dachoberfläche zu unterscheiden. Das Beispiel 2 / 8 % ist eine frei gewählte Rechenannahme und keine zugesagte Herstellerkonfiguration.</p></details>
      {!valid && <p role="alert" style={{ padding: 16, background: '#fff0ed', color: '#9b291b' }}>{(!geometry.valid && geometry.errors?.join(' ')) || (!baseThicknessValid ? `Für ${baseMaterial.label} muss die Grunddämmung mindestens ${minimumBaseThickness} mm dick sein. Mit 0 mm entfällt die Schicht.` : 'Bitte Grund- und Anfangsdicke (0–500 mm) sowie Rechenformat (100–5000 mm) vollständig eingeben.')} Bitte korrigiere die Eingabe; es wird kein Materialbedarf übernommen.</p>}
      {valid && <CalculatorMetrics editHref={headingProps ? "#rechner-eingaben" : undefined}
        title="Gefälle und Höhen im Überblick"
        metrics={[
          {label:isCricket ? "Planrechteck" : "Dachfläche", value:`${fmt(flaeche)} m²`, detail:`${fmt(geometry.length)} × ${fmt(geometry.width)} m`},
          {label:isCricket ? "Grundgefälle" : "Gefälle", value:`${fmt(gefaelle)} %`, detail:`${fmt(roofSlopeInUnit(gefaelle,"millimetres"),1)} mm/m · ${fmt(roofSlopeInUnit(gefaelle,"degrees"),3)}°`},
          ...(isCricket ? [{label:"Zusätzliche Höhe am First",value:`${fmt(geometry.addedPeakMm,1)} mm`,detail:`Zusatzgefälle längs ${fmt(longSlope,1)} %, quer ${fmt(crossSlope,1)} %`}] : [
            {label:"Rechenweg für die größte Höhe",value:`${fmt(geometry.maxRunM)} m`,detail:"Waagerechte Modellstrecke"},
            {label:"Größter Höhenunterschied",value:`${fmt(geometry.riseMm,1)} mm`,detail:"Ohne Grunddämmung und Anfangsdicke"},
          ]),
        ]}
        note={`${isCricket ? 'Dachreiter zwischen zwei Abläufen' : geometry.label}. ${mat.label} · Grunddämmung ${grunddMm} mm${isGefael || isCricket ? ` + Anfangsdicke ${anfangMm} mm` : ''}.`}
      />}
      {['punkt','doppelablauf_laengs'].includes(entwTyp)&&<p role="status">Historischer Planungsfall mit radialen Neigungen. Er bleibt zur Wiederaufnahme alter Eingaben erhalten und entspricht keinem Hersteller-Plattenplan. Ein Wechsel zu ebenen Gefälleflächen ist eine neue Planung.</p>}
      <div className="calculator-input-grid" style={{ display: "grid", gridTemplateColumns: "minmax(280px, 1fr) 2fr", gap: 24 }}>
        <section className="calculator-no-print" style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 16 }}>
          <h2 id={headingProps ? "rechner-eingaben" : undefined} tabIndex={headingProps ? -1 : undefined} style={{ fontSize: 18, marginTop: 0 }}>Eingabe</h2>
          <Select label="Entwässerung / Planungsfall" value={entwTyp} onChange={setEntwTyp} options={ENTW_TYPS.some(t=>t.value===entwTyp)?ENTW_TYPS:[{value:entwTyp,label:'Historisches Radialmodell – '+(entwTyp==='punkt'?'ein Ablauf':'zwei Abläufe')},...ENTW_TYPS]} />
          <Field label={isCricket ? 'Ablaufabstand (m)' : 'Länge (m)'} value={laenge} onChange={setLaenge} step={0.1} min={0.5} max={100} />
          {!isCricket && <Field label="Breite (m)" value={breite} onChange={setBreite} step={0.1} min={0.5} max={100} />}
          <Select label="Einheit für das Gefälle" value={slopeUnit} onChange={changeSlopeUnit} options={SLOPE_UNITS} />
          <Field
            label={`${isCricket ? "Grundgefälle zur Kehle" : "Gefälle"} (${{percent:"%",millimetres:"mm/m",degrees:"°"}[slopeUnit]})`}
            value={slopeInput}
            onChange={changeSlope}
            step="any"
            min={roofSlopeInUnit(isCricket ? 0 : .5, slopeUnit)}
            max={roofSlopeInUnit(10, slopeUnit)}
            outOfRange={!Number.isFinite(gefaelle) || gefaelle < (isCricket ? 0 : .5) || gefaelle > 10}
          />
          {isCricket && <><Field label="Längsgefälle des Zusatzkörpers (%)" value={longSlope} onChange={setLongSlope} step={0.1} min={0.1} max={10} /><Field label="Quergefälle des Zusatzkörpers (%)" value={crossSlope} onChange={setCrossSlope} step={0.1} min={0.1} max={30} /></>}
          <fieldset style={layerFieldsStyle}>
            <legend>Grunddämmung</legend>
            <Field label="Dicke der Grunddämmung (mm)" value={grunddMm} onChange={setGrunddMm} step={10} min={0} max={500}
              error={validInsulationThickness(grunddMm) && !baseThicknessValid
                ? `Für dieses Material mindestens ${minimumBaseThickness} mm eingeben. Mit 0 mm entfällt die Grunddämmung.`
                : undefined}
            />
            {!isCricket && <>
              <Select label="Material der Grunddämmung" value={baseMatId} onChange={changeBaseMaterial} options={[
                ...ROOF_BASE_MATERIALS,
                { value: SHARED_ROOF_MATERIAL, label: 'Gemeinsame Materialannahme (bisheriger Rechenmodus)' },
              ]} />
              {sharedMaterial
                ? <p style={{fontSize:13}}>Material, Rechenformat und U-Wert folgen der gemeinsamen Annahme für beide Schichten.</p>
                : <>
                  <MaterialSource material={baseMaterial} />
                  <Field label="Rechenlänge Grundplatte (mm)" value={basePlateL} onChange={setBasePlateL} min={100} max={5000} step={1} />
                  <Field label="Rechenbreite Grundplatte (mm)" value={basePlateB} onChange={setBasePlateB} min={100} max={5000} step={1} />
                </>}
            </>}
          </fieldset>
          <fieldset style={layerFieldsStyle}>
            <legend>{isCricket ? 'Dachreiter' : 'Gefälledämmung'}</legend>
            <Select label={isCricket ? 'Materialreferenz für den Dachreiter' : sharedMaterial ? 'Gemeinsame Materialreferenz' : 'Material der Gefälledämmung'} value={matId} onChange={changeTaperMaterial} options={MATERIALS.map(m => ({
              value: m.value,
              label: m.gefael === false && !sharedMaterial && !isCricket ? 'Ohne Gefälleplatten (Gefälle im Untergrund)' : m.label,
            }))} />
            {(isGefael || isCricket) && <Field label="Anfangsdicke am Tiefpunkt (mm)" value={anfangMm} onChange={setAnfangMm} step={1} min={0} max={500} />}
            {(isGefael || sharedMaterial || isCricket) && <MaterialSource material={mat} />}
            {!isCricket && (isGefael || sharedMaterial) && <>
              <Field label={sharedMaterial ? 'Gemeinsame Rechenlänge (mm)' : 'Rechenlänge Gefälleplatte (mm)'} value={plateL} onChange={setPlateL} min={100} max={5000} step={1} />
              <Field label={sharedMaterial ? 'Gemeinsame Rechenbreite (mm)' : 'Rechenbreite Gefälleplatte (mm)'} value={plateB} onChange={setPlateB} min={100} max={5000} step={1} />
            </>}
          </fieldset>
          <p style={{fontSize:12}}>Das Rechenformat beschreibt die angesetzte Deckfläche pro Platte. Format und Anfangsdicke lassen sich an das Projekt anpassen.</p>
        </section>

        <section>
          {valid && <>
          {(isGefael || isCricket) && <RoofGeometryPreview geometry={geometry} layers={{groundMm:grunddMm,startMm:anfangMm,groundLabel:isCricket || !grunddMm ? undefined : baseMaterial.label,taperLabel:isCricket?undefined:mat.label}} heightAt={isCricket ? cricketHeightMmAt : undefined} exportDxf={isCricket ? roofCricketDxf : undefined} />}
          {isCricket && <section style={{ padding:16, background:'#eef6f7', borderRadius:10 }}><h2>Dachreiter – geometrische Eckdaten</h2><KV k="Rautenbreite" v={`${fmt(geometry.width)} m`} /><KV k="Grundfläche der Raute" v={`${fmt(geometry.footprintAreaM2)} m²`} /><KV k="Zusätzliche Höhe am First" v={`${fmt(geometry.addedPeakMm)} mm`} /><KV k="Zusatzvolumen ohne Grundkehle" v={`${fmt(geometry.addedVolumeM3,3)} m³`} /><KV k="Resultierendes Quergefälle" v={`${fmt(geometry.slopes.resultantTransversePercent)} %`} /><KV k="Gefälle entlang der Randkehle" v={`${fmt(geometry.slopes.edgeSlopePercent,3)} %`} />{geometry.warnings.map((warning,i) => <p key={i} role="status" style={{padding:10,background:'#fff3d6',color:'#754611'}}>{warning}</p>)}<p>Gleich hohe Abläufe auf symmetrischer Grundkehle. Kein U-Wert für die vollständige Dachkonstruktion und keine hydraulische Auslegung. Materialbedarf als reines Zusatzvolumen, ohne Verschnitt und Mindestdicken.</p></section>}
          {roofDetails.length > 0 && <section style={{ background:'#eef6f7', border:'1px solid #c8dde2', borderRadius:8, padding:16, marginBottom:16 }}>
            <h2 style={{fontSize:18, marginTop:0}}>Bauder-Details für diesen Planungsfall</h2>
            <ul style={{paddingLeft:20, fontSize:14}}>
              {roofDetails.map(detail => <li key={detail.name} style={{marginBottom:8}}>
                <strong>{detail.name}</strong> · {detail.note}{' '}
                <a href={detail.source} target="_blank" rel="noreferrer">Herstellerquelle ↗</a>
              </li>)}
            </ul>
            <p style={{fontSize:13, marginBottom:0}}>Die gezeigten Linienlängen dienen der Vorplanung. Den Bedarf an Formteilen bestimmt der objektspezifische Verlegeplan.</p>
          </section>}
          {!isCricket && <>
          <Result insulation={insulation} reachesReferenceValue={reachesReferenceValue} taperMm={taperMm} sharedMaterial={sharedMaterial} />
          <Stufentabelle
            stufen={plattenstufen}
            grundPlattenStk={grundPlattenStk}
            grunddMm={grunddMm}
            baseMaterial={baseMaterial}
            groundLength={groundLength}
            groundWidth={groundWidth}
            mat={mat}
            gesamtStk={gesamtStk}
            plateL={plateL}
            plateB={plateB}
          />
          </>}
          </>}
        </section>
      </div>

      <AndereRechner exclude="gefaelleplan-rechner" />
      <div className="calculator-no-print"><HinweisBox />
      <MarkenDisclaimer
        marken={["Bauder", "puren", "BACHL", "JOMA", "Knauf Insulation"]}
        quellen={[
          { label: "Bauder Flachdach-Navigator", href: "https://www.flachdach-navigator.de/de/home/" },
        ]}
      /></div>
      <p className="calculator-print-only">
        {isCricket ? `Dachreiter · ${mat.label} · ${mat.source}` : <>
          {grunddMm > 0 && `Grunddämmung ${grunddMm} mm · ${baseMaterial.label} · ${groundLength} × ${groundWidth} mm · ${baseMaterial.source}. `}
          {isGefael && `Gefälledämmung · ${mat.label} · Anfangsdicke ${anfangMm} mm · ${plateL} × ${plateB} mm · ${mat.source}. `}
        </>}
        {' '}Geometrische Mengenorientierung. Plattenaufteilung und Zuschnitt sind objektspezifisch zu prüfen.
        {uWert !== null && ' Der U-Wert ist eine vereinfachte Vorabschätzung.'}
        {' '}Ein energetischer oder bauphysikalischer Nachweis erfordert eine separate Berechnung.
      </p>
      </CalculatorControls>
    </main>
  );
}

function Field({ label, value, onChange, step, min, max, error, outOfRange }) {
  const hintId = useId();
  const invalid = outOfRange ?? (!Number.isFinite(value) || value < min || value > max);
  const formatBound = number => number.toLocaleString('de-DE', { maximumSignificantDigits: 12 });
  const hint = error ?? (invalid
    ? `Bitte einen Wert von ${formatBound(min)} bis ${formatBound(max)} eingeben.`
    : undefined);
  return (
    <div style={{ marginBottom: 12 }}>
      <label style={{ display: "block" }}>
        <span style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>{label}</span>
        <input type="number" inputMode="decimal" step={step} min={min} max={max}
          value={value} aria-invalid={hint ? true : undefined} aria-describedby={hint ? hintId : undefined}
          onChange={e => onChange(e.target.value === "" ? "" : Number(e.target.value))}
          style={{ width: "100%", padding: "8px 10px", border: `1px solid ${hint ? '#ad3929' : '#cbd5e1'}`, borderRadius: 6, fontSize: 15 }} />
      </label>
      {hint && <p id={hintId} style={{ margin: "4px 0 0", color: "#8f2d22", fontSize: 13 }}>{hint}</p>}
    </div>
  );
}
function Select({ label, value, onChange, options }) {
  return (
    <label style={{ display: "block", marginBottom: 12 }}>
      <span style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}
        style={{ width: "100%", padding: "8px 10px", border: "1px solid #cbd5e1", borderRadius: 6, fontSize: 15, background: "#fff" }}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

const layerFieldsStyle = { minWidth: 0, margin: '16px 0', padding: 12, border: '1px solid #cbd5e1', borderRadius: 8 };

function MaterialSource({ material }) {
  return <p style={{fontSize:13}}>{material.note} <a href={material.source} target="_blank" rel="noreferrer">Herstellerquelle ↗</a></p>;
}

function Result({ insulation, reachesReferenceValue, taperMm, sharedMaterial }) {
  const { uValue: uWert, baseLambda, taperLambda } = insulation;
  return (
    <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8, padding: 16, marginBottom: 16 }}>
      <h2 style={{ fontSize: 18, marginTop: 0 }}>Dämmung</h2>
      <KV k="U-Wert (vereinfachte Vorabschätzung)" v={uWert !== null ? `${fmt(uWert, 3)} W/m²K` : "—"}
        sub={reachesReferenceValue ? "Orientierungswert 0,20 erreicht" : (uWert ? "über Orientierungswert 0,20" : "")} />
      {baseLambda !== null && <KV k="λ Grunddämmung" v={`${fmt(baseLambda,3)} W/(m·K)`} />}
      {taperLambda !== null && <KV k={`λ Gefälledämmung bei ${fmt(taperMm,1)} mm mittlerer Dicke`} v={`${fmt(taperLambda,3)} W/(m·K)`} />}
      <p style={{ fontSize: 12, marginTop: 12 }}>{sharedMaterial
        ? 'Bisherige Schätzung mit einem gemeinsamen Wärmeleitwert und mittlerer Gesamtdicke.'
        : 'Vereinfachte Schätzung mit den Wärmewiderständen der Dämmschichten und mittlerer Dicke der Gefälleschicht.'} Für einen Nachweis muss der gesamte Dachaufbau berücksichtigt werden.</p>
    </div>
  );
}
function KV({ k, v, sub }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "4px 0", borderBottom: "1px dashed #e2e8f0", fontSize: 14 }}>
      <span style={{ color: "#475569" }}>{k}</span>
      <span style={{ fontWeight: 600 }}>{v}{sub && <span style={{ display: "block", fontSize: 11, color: "#94a3b8", fontWeight: 400 }}>{sub}</span>}</span>
    </div>
  );
}

function Stufentabelle({ stufen, grundPlattenStk, grunddMm, baseMaterial, groundLength, groundWidth, mat, gesamtStk, plateL, plateB }) {
  if (!stufen.length && !grundPlattenStk) return null;
  return (
    <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8, padding: 16 }}>
      <h2 style={{ fontSize: 18, marginTop: 0 }}>Materialorientierung</h2>
      {grundPlattenStk > 0 && <KV k={`Grunddämmung · ${grunddMm} mm`} v={`${grundPlattenStk} Stk`}
        sub={`${baseMaterial.label} · ${groundLength} × ${groundWidth} mm`} />}
      {stufen.length > 0 && <>
      <h3 style={{fontSize:15}}>Gefälledämmung nach Höhenbereichen</h3>
      <p style={{fontSize:13}}>{mat.label} · {plateL} × {plateB} mm</p>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
        <thead>
          <tr style={{ background: "#fef3c7" }}>
            <th style={cellStyle}>Stufe</th>
            <th style={cellStyle}>Anteil</th>
            <th style={cellStyle}>Stk</th>
          </tr>
        </thead>
        <tbody>
          {stufen.map((s, i) => (
            <tr key={i}>
              <td style={cellStyle}>Höhenbereich {s.stufe}</td>
              <td style={cellStyle}>{fmt(s.anteilProz, 1)} %</td>
              <td style={cellStyle}><b>{s.stk}</b></td>
            </tr>
          ))}
          <tr style={{ background: "#dbeafe" }}>
            <td style={cellStyle} colSpan={2}><b>Gefälledämmung gesamt</b></td>
            <td style={cellStyle}><b style={{ fontSize: 15 }}>{gesamtStk} Stk</b></td>
          </tr>
        </tbody>
      </table>
      </>}
      <p style={{ fontSize: 12, color: "#64748b", marginTop: 10 }}>
        Analytische Flächenverteilung der gewählten Idealgeometrie, auf ganze Platten je Höhenbereich aufgerundet.
        Keine Werks-Codes, keine Zuschnittoptimierung und keine verbindliche Bestellliste. Reserve ist nicht enthalten;
        plane sie passend zum Dach und lasse Plattenaufbau und Verlegung vom Hersteller oder Fachbetrieb prüfen.
      </p>
    </div>
  );
}
const cellStyle = { padding: "6px 10px", textAlign: "left", borderBottom: "1px solid #f1f5f9" };


function HinweisBox() {
  return (
    <section style={{ marginTop: 24, padding: 16, background: "#f1f5f9", borderRadius: 6, fontSize: 13, color: "#475569" }}>
      <h3 style={{ marginTop: 0, fontSize: 14 }}>Worauf basieren die Berechnungen?</h3>
      <ul style={{ paddingLeft: 18, margin: "6px 0" }}>
        <li><b>Materialreferenzen</b>: Bauder-Bestandswerte sowie öffentlich dokumentierte Ansätze von puren, BACHL, JOMA und Knauf Insulation. Die Quelle und abweichende Rechenannahmen stehen direkt bei der Materialwahl.</li>
        <li><b>Bauder PIR T</b>: 1200×800 mm, dicke-abhängige λ (≥120 mm = 0,025, ≥80 mm = 0,026, &lt;80 mm = 0,027).</li>
        <li><b>Bauder PIR FA</b>: 2400×1200 mm Großformat, eben (Grunddämmung für Industriedach).</li>
        <li><b>U-Wert</b>: vereinfachte Vorabschätzung mit mittlerer Gefälledicke einschließlich Anfangsdicke sowie Rsi 0,10 + Rse 0,04 m²K/W. Keine vollständige Wärmebrücken- oder Keildämmungsberechnung.</li>
        <li><b>Orientierungswert 0,20</b>: reine Planungsmarke; der anwendbare gesetzliche Grenzwert hängt von Gebäude, Nutzung, Bestand und Maßnahme ab.</li>
        <li><b>Materialorientierung</b>: Analytische Höhenverteilung der gewählten Geometrie; Höhenbereiche sind keine lieferbaren Produktnummern. Punktabläufe werden mit ebenen Teilflächen und geraden Kehlen modelliert. Das ist eine geometrische Vorplanung, keine geprüfte Werks-Plattenverlegung.</li>
      </ul>
      <p style={{ margin: "8px 0 0" }}>
        <b>Hinweis</b>: Kein energetischer oder bauphysikalischer Nachweis. Mengen ohne Gewähr. Für verbindliche Verlegepläne kontaktiere bauder.de oder deinen Baustoffhandel.
        Hani Tools ist nicht mit den genannten Herstellern verbunden. Verfügbare Formate, Dicken und zulässige Anwendungen anhand aktueller Produktunterlagen bestätigen.
      </p>
    </section>
  );
}
