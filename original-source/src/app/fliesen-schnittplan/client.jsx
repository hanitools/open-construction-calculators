import { publicHref } from '@/lib/site-navigation.mjs';
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { calcLayout, within } from "@/lib/calculators/tile-layout.mjs";
import {CalculatorWorkbench,CalculatorProjectActions,useCalculatorInput,useCalculatorPatch,useCalculatorValues} from '@/components/calculators/CalculatorWorkbench';
import {ceilQuantity} from '@/lib/calculators/quantity-math.mjs';
import QuantityPreview from '@/components/calculators/QuantityPreview';
import {quantityModel} from '@/lib/calculators/quantity-geometry.mjs';
import CalculatorActions, { CalculatorControls } from "@/components/calculators/CalculatorActions";
import CalculatorMetrics from '@/components/calculators/CalculatorMetrics';
import {orientedTileDimensions,tilePlanOptions} from '@/lib/calculators/tile-plan-options.mjs';
import { calculatorDefaults } from '@/lib/calculators/calculator-project.mjs';
import { TILE_MATERIAL_BOX_LIMIT } from '@/lib/calculators/tile-materials.mjs';
import { workspaceProject } from '@/lib/calculators/workspace-project.mjs';
import { HANDOFF_STORAGE_ERROR, calculatorHandoffLinks, storeCalculatorHandoff } from '@/lib/calculators/public-handoff.mjs';
import AndereRechner from "../_components/AndereRechner";

// Fliesen-Schnittplan-Generator
// Berechnet visuell, wie sich Fliesen in einem Rechteck-Raum verteilen,
// wo geschnitten werden muss, und wie groß die Schnittreste werden.

const FORMATE = [
  { value: "30x30",   label: "30 × 30 cm",   w: 30,  h: 30 },
  { value: "30x60",   label: "30 × 60 cm",   w: 30,  h: 60 },
  { value: "60x60",   label: "60 × 60 cm",   w: 60,  h: 60 },
  { value: "60x120",  label: "60 × 120 cm",  w: 60,  h: 120 },
  { value: "80x80",   label: "80 × 80 cm",   w: 80,  h: 80 },
  { value: "75x150",  label: "75 × 150 cm",  w: 75,  h: 150 },
  { value: "90x90",   label: "90 × 90 cm",   w: 90,  h: 90 },
  { value: "120x120", label: "120 × 120 cm", w: 120, h: 120 },
  { value: "60x300",  label: "60 × 300 cm (XL Plank)", w: 60, h: 300 },
  { value: "150x300", label: "150 × 300 cm (XXL)",      w: 150, h: 300 },
];

const MUSTER = [
  { value: "raster",   label: "Raster (Kreuzfuge)",   offset: 0 },
  { value: "halb",     label: "Halbverband (50 % versetzt)", offset: 0.5 },
  { value: "drittel",  label: "Drittelverband (33 % versetzt)", offset: 1 / 3 },
];

const ANLAUF = [
  { value: "linksunten", label: "Links oben (Planansicht)" },
  { value: "mitte",      label: "Raster an Raum-Mitte (Verbände können ungleiche Ränder haben)" },
];

function fmt(n, dec = 1) {
  return n.toLocaleString("de-DE", { maximumFractionDigits: dec, minimumFractionDigits: dec });
}

export default function Client(props){return <CalculatorWorkbench calculator="fliesen-schnittplan" initialProject={props.initialProject} onProjectChange={props.onProjectChange}><CalculatorBody {...props}/></CalculatorWorkbench>;}

function CalculatorBody({  headingProps, companionNavigation }) {
  const patchInputs=useCalculatorPatch();
  const [customTileW,setCustomTileW]=useCalculatorInput('customTileW');
  const [customTileH,setCustomTileH]=useCalculatorInput('customTileH');
  const [rotateTiles,setRotateTiles]=useCalculatorInput('rotateTiles');
  const [narrowCutPercent,setNarrowCutPercent]=useCalculatorInput('narrowCutPercent');
  const [tilesPerBox,setTilesPerBox]=useCalculatorInput('tilesPerBox');
  const [estimatedRoomDimensions] = useCalculatorInput('estimatedRoomDimensions');
  const [roomDimensionsPreviouslyChecked] = useCalculatorInput('roomDimensionsPreviouslyChecked');
  const [roomW, setRoomW] = useCalculatorInput('roomW');   // cm
  const [roomH, setRoomH] = useCalculatorInput('roomH');   // cm
  const [formatKey, setFormatKey] = useCalculatorInput('formatKey');
  const [musterKey, setMusterKey] = useCalculatorInput('musterKey');
  const [anlauf, setAnlauf] = useCalculatorInput('anlauf');
  const [fugenbreite, setFugenbreite] = useCalculatorInput('fugenbreite'); // mm
  const [reserveProzent, setReserveProzent] = useCalculatorInput('reserveProzent');

  const [tileThickness,setTileThickness]=useCalculatorInput('tileThickness');
  const fmtObj = FORMATE.find(f => f.value === formatKey);
  const dimensions = orientedTileDimensions(formatKey==='custom'?customTileW:fmtObj?.w,formatKey==='custom'?customTileH:fmtObj?.h,rotateTiles);
  const tileW = dimensions?.tileW;
  const tileH = dimensions?.tileH;
  const formatLabel = dimensions ? `${fmt(tileW,1)} × ${fmt(tileH,1)} cm${formatKey==='custom'?' (eigenes Format)':''}${rotateTiles?' · 90° gedreht':''}` : 'Ungültiges Format';
  const valid = Boolean(dimensions) && within(narrowCutPercent,1,50) && Number.isInteger(tilesPerBox) && within(tilesPerBox,0,1000) && within(tileThickness,1,100) && within(roomW, 50, 2000) && within(roomH, 50, 2000) && within(fugenbreite, 1, 8) && within(reserveProzent, 0, 30);
  const layout = useMemo(() => valid ? calcLayout({
    roomW_cm: roomW, roomH_cm: roomH,
    tileW, tileH,
    fuge_mm: fugenbreite,
    musterValue: musterKey,
    anlauf,
  }) : null, [roomW, roomH, tileW, tileH, fugenbreite, musterKey, anlauf, valid]);

  const options = useMemo(()=>tilePlanOptions(layout,{tileW,tileH,reservePercent:reserveProzent,narrowCutPercent,tilesPerBox}),[layout,tileW,tileH,reserveProzent,narrowCutPercent,tilesPerBox]);
  function changeRoomDimension(key, value) {
    if (value === (key === 'roomW' ? roomW : roomH)) return;
    if (roomDimensionsPreviouslyChecked && !estimatedRoomDimensions) {
      patchInputs({ [key]: value, estimatedRoomDimensions: true });
    } else {
      (key === 'roomW' ? setRoomW : setRoomH)(value);
    }
  }

  const ready = valid && Boolean(layout) && Boolean(options);
  const canTransferToMaterial = ready && tileW <= 240 && tileH <= 240;
  const materialTilesPerBox = tilesPerBox <= TILE_MATERIAL_BOX_LIMIT ? tilesPerBox : 0;
  const materialBoxNote = materialTilesPerBox
    ? ` Die Kartongröße von ${materialTilesPerBox} Stk. wird übernommen.`
    : tilesPerBox > TILE_MATERIAL_BOX_LIMIT
      ? ` Der Fliesenrechner unterstützt höchstens ${TILE_MATERIAL_BOX_LIMIT} Stk. pro Karton. Die Menge wird dort in Einzelstücken angezeigt.`
      : '';
  const [materialTransferError, setMaterialTransferError] = useState('');
  const currentProject = useCalculatorValues();
  useEffect(() => setMaterialTransferError(''), [currentProject]);

  function transferToMaterial(event) {
    if (!canTransferToMaterial || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setMaterialTransferError('');
    try {
      const project = workspaceProject('fliesen', {
        ...calculatorDefaults('fliesen-rechner'),
        flaeche: roomW * roomH / 10000,
        planLength: roomW / 100,
        formatKey: 'custom',
        tileWidthCm: tileW,
        tileLengthCm: tileH,
        musterKey,
        fugenbreite,
        tileThickness,
        tilesPerBox: materialTilesPerBox,
      });
      const draft = storeCalculatorHandoff({ slug: 'fliesen', project });
      window.location.assign(calculatorHandoffLinks('fliesen', draft.id, { showResult: true }).publicReturn);
    } catch (error) {
      setMaterialTransferError(error?.code === HANDOFF_STORAGE_ERROR
        ? 'Der Browserspeicher ist gesperrt oder voll. Deine Eingaben bleiben hier erhalten.'
        : 'Die Übernahme ist fehlgeschlagen. Deine Eingaben bleiben hier erhalten.');
    }
  }

  const stats = useMemo(() => {
    if (!layout) return null;
    const flaecheNetto = roomW * roomH / 10000; // m²
    const ganzeStk = layout.tiles.length;
    const schnittStk = layout.cuts.length;
    const fliesenProQm = 10000 / (tileW * tileH);
    const theoretischStk = ceilQuantity(flaecheNetto * fliesenProQm);
    const verschnittQm = layout.wasteM2;
    const verschnittPct = (verschnittQm / flaecheNetto) * 100;
    const stkMitReserve = ceilQuantity((ganzeStk + schnittStk) * (1 + reserveProzent / 100));

    // Reststück-Liste: jede geschnittene Fliese hat ein "Reststück" = abgeschnittenes Teil
    const reststuecke = layout.cuts.map(c => ({
      benutzt_w: c.w, benutzt_h: c.h,
      rest_w: c.w < tileW ? tileW - c.w : 0,
      rest_h: c.h < tileH ? tileH - c.h : 0,
    }));

    return {
      flaecheNetto, ganzeStk, schnittStk, fliesenProQm,
      theoretischStk, verschnittQm, verschnittPct, stkMitReserve,
      reststuecke,
    };
  }, [layout, roomW, roomH, tileW, tileH, reserveProzent]);


  return (
    <main className="calculator-page" style={{ maxWidth: 1200, margin: "0 auto", padding: "24px 16px", fontFamily: "system-ui, sans-serif" }}>
      <header style={{ marginBottom: 24 }}>
        <a href={publicHref("/")} style={{ color: "#0c4a6e", textDecoration: "none", fontSize: 14 }}>← Alle Bedarfsrechner</a>
        <h1 {...headingProps} style={{ fontSize: 32, margin: "12px 0 6px", lineHeight: 1.2 }}>Fliesen-Schnittplan — Verlegeplan visualisiert</h1>
        <p style={{ color: "#555", fontSize: 15, margin: 0 }}>
          Rechteckiger Raum, Fliesenformat und Muster ergeben einen schematischen Verlegeplan mit ganzen Fliesen,
          Randschnitten und Mengenüberschlag ohne Reststück-Optimierung. Besonders für Großformat 60×120, 80×80, 120×120, XL-Plank 60×300.
        </p>
      </header>

      <CalculatorControls publicPage={Boolean(headingProps)}>

      <CalculatorProjectActions valid={ready}/>
      <CalculatorActions valid={ready} examples={[{id:"bath",label:"Beispiel: Bad im Raster"},{id:"third",label:"Beispiel: Drittelverband"},{id:"centre",label:"Beispiel: Raum-Mitte"},{id:"custom",label:"Beispiel: 20 × 120 cm, 6 Stk/Karton"}]} onExample={(id) => patchInputs({estimatedRoomDimensions:false,roomDimensionsPreviouslyChecked:false,roomW:id==='bath'?240:400,roomH:id==='bath'?180:300,formatKey:id==='bath'?'30x30':id==='custom'?'custom':'60x120',customTileW:20,customTileH:120,rotateTiles:false,narrowCutPercent:25,tilesPerBox:id==='custom'?6:0,musterKey:id==='third'?'drittel':'raster',anlauf:id==='centre'?'mitte':'linksunten',fugenbreite:2,reserveProzent:10,tileThickness:10})} />
      {!valid && <p role="alert">Bitte Raummaße 50–2.000 cm, Fliesenmaße 5–300 cm, Dicke 1–100 mm, Fuge 1–8 mm und Reserve 0–30 % eingeben. Schwelle: 1–50 %; Kartoninhalt: 0–1.000 ganze Stück.</p>}
      {ready && stats && <div style={{ marginBottom: 16, padding: 12, background: "#fef3c7", borderLeft: "4px solid #d97706", borderRadius: 4, fontSize: 14 }}>
        Raum <b>{fmt(roomW / 100, 2)} × {fmt(roomH / 100, 2)} m</b> ({fmt(stats.flaecheNetto, 2)} m²) ·
        Format <b>{formatLabel}</b> · Muster <b>{MUSTER.find(m => m.value === musterKey).label.split(" (")[0]}</b> ·
        <b> {stats.ganzeStk} ganze</b> + <b>{stats.schnittStk} geschnittene</b> Fliesen ·
        Schnittreste <b>{fmt(stats.verschnittPct, 1)} % der Raumfläche</b> · Fugenbreite {fugenbreite} mm · zusätzliche Reserve {reserveProzent} %
      </div>}

      {estimatedRoomDimensions && <p style={{ color: "#854d0e", marginBottom: 16 }}>
        {roomDimensionsPreviouslyChecked
          ? 'Die Raummaße wurden nach der letzten Prüfung geändert. Prüfe Länge und Breite erneut vor Bestellung oder Zuschnitt.'
          : 'Die Raummaße wurden aus der Fläche im Fliesenrechner abgeleitet. Prüfe Länge und Breite vor Bestellung oder Zuschnitt.'}
      </p>}

      <div className="calculator-input-grid" style={{ display: "grid", gridTemplateColumns: "minmax(280px, 1fr) 2fr", gap: 24, marginBottom: 24 }}>
        <section className="calculator-no-print" style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 16 }}>
          <h2 id={headingProps ? "rechner-eingaben" : undefined} tabIndex={headingProps ? -1 : undefined} style={{ fontSize: 18, marginTop: 0 }}>Raum</h2>
          <Field label="Raum-Länge (cm)" value={roomW} onChange={value => changeRoomDimension('roomW', value)} min={50} max={2000} step={10} />
          <Field label="Raum-Breite (cm)" value={roomH} onChange={value => changeRoomDimension('roomH', value)} min={50} max={2000} step={10} />

          {estimatedRoomDimensions && <button className="calculator-room-confirmation" type="button"
            style={{ minHeight: 44, padding: "8px 12px", border: "1px solid #b3cbd3", borderRadius: 8, background: "#fff", color: "#174b64", fontWeight: 700 }}
            disabled={!within(roomW, 50, 2000) || !within(roomH, 50, 2000)}
            onClick={() => patchInputs({ estimatedRoomDimensions: false, roomDimensionsPreviouslyChecked: true })}>
            Raummaße geprüft
          </button>}

          <h2 style={{ fontSize: 18, marginTop: 16 }}>Fliese & Muster</h2>
          <Select label="Fliesenformat" value={formatKey} onChange={setFormatKey}
            options={[...FORMATE.map(f => ({ value: f.value, label: f.label })),{value:'custom',label:'Eigenes Fliesenformat'}]} />
          {formatKey==='custom'&&<><Field label="Eigene Fliesenbreite (cm)" value={customTileW} onChange={setCustomTileW} min={5} max={300} step={0.1}/><Field label="Eigene Fliesenlänge (cm)" value={customTileH} onChange={setCustomTileH} min={5} max={300} step={0.1}/></>}
          {valid && !layout && (
            <p role="alert" style={{ padding: 12, background: '#fff0ed', color: '#8f2d22', borderRadius: 8 }}>
              Das Raster überschreitet die Grenze von 20.000 Rasterzellen. Wähle ein größeres Fliesenformat oder berechne den Raum in kleineren Abschnitten.
            </p>
          )}
          <label style={{display:'flex',gap:8,alignItems:'center',marginBottom:12,fontSize:14}}><input type="checkbox" checked={rotateTiles} onChange={e=>setRotateTiles(e.target.checked)}/>Fliesen um 90° drehen</label>
          <Select label="Verlegemuster" value={musterKey} onChange={setMusterKey}
            options={MUSTER.map(m => ({ value: m.value, label: m.label }))} />
          <Select label="Anlauf-Position" value={anlauf} onChange={setAnlauf} options={ANLAUF} />
          <Select label="Fugenbreite" value={fugenbreite} showRestoredValue onChange={value => setFugenbreite(Number(value))} options={[
            { value: 1, label: "1 mm — rektifiziert" },
            { value: 2, label: "2 mm — Standard" },
            { value: 3, label: "3 mm — Standard Boden" },
            { value: 5, label: "5 mm — Toleranz / Naturstein" },
            { value: 8, label: "8 mm — Terrazzo / breite Fuge" },
          ]} />
          <Field label="Belagsdicke für die Ansicht (mm)" value={tileThickness} onChange={setTileThickness} min={1} max={100} step={1}/>
          <Field label="Verschnitt-Reserve (%)" value={reserveProzent} onChange={setReserveProzent} min={0} max={30} step={1} />
          <Field label="Schmale Schnitte unter (% der Formatkante)" value={narrowCutPercent} onChange={setNarrowCutPercent} min={1} max={50} step={1}/>
          <p style={{fontSize:13,color:'#475569'}}>Eigene Prüfschwelle, keine Verlegenorm. Nur tatsächlich verkürzte Kanten zählen. Beispiel: unter 15 cm bei 60 cm Formatkante und 25 % Schwelle.</p>
          <Field label="Fliesen je Karton (Stk, 0 = ohne Kartons)" value={tilesPerBox} onChange={setTilesPerBox} min={0} max={1000} step={1} integer/>
        </section>

        {valid&&layout&&stats&&<QuantityPreview model={quantityModel({kind:'floor',width:roomW/100,depth:roomH/100,thickness:tileThickness/1000,layout,label:'Fliesen-Schnittplan'})}/>}
      </div>

      {ready && <CalculatorMetrics editHref={headingProps ? "#rechner-eingaben" : undefined} title="Schnittbild und Bestellung"
        relatedLink={headingProps ? {
          href: "/fliesen-rechner",
          label: canTransferToMaterial ? "Materialbedarf berechnen" : "Fliesenrechner ohne Übernahme öffnen",
          onClick: transferToMaterial,
          error: canTransferToMaterial ? materialTransferError : undefined,
          note: canTransferToMaterial
            ? `Übernimmt Bodenfläche, Fliesenformat, Verlegemuster und Fugenbreite.${materialBoxNote} Materialansätze und Verschnitt im Fliesenrechner prüfen.`
            : `Das Format ${fmt(tileW, 1)} × ${fmt(tileH, 1)} cm passt nur in den Schnittplan. Der Fliesenrechner unterstützt bis zu 240 cm je Kante und startet hier mit seinen Standardwerten.`,
        } : undefined} metrics={[
        {label:'Ganze Fliesen · blau',value:`${layout.tiles.length} Stk`,detail:'ohne Schnitt'},
        {label:'Zuschnitte · orange',value:`${layout.cuts.length} Stk`,detail:`${options.narrowCount} davon unter ${fmt(narrowCutPercent,0)} % einer Formatkante`},
        {label:'Kleinste Schnittkante',value:options.smallestCutCm===null?'Keine Schnitte':options.smallestCutCm<.05?'< 0,1 cm':`${fmt(options.smallestCutCm,1)} cm`,detail:'nur positive, tatsächlich verkürzte Seiten'},
        {label:'Bestellmenge',value:`${options.orderQuantity} Stk`,detail:options.boxes===null?`${fmt(reserveProzent,0)} % Reserve; keine Reststücknutzung`:`${options.boxes} Kartons à ${tilesPerBox} Stk · ${options.boxExtra} Stk zusätzliche Kartonrundung`},
      ]} note="Jeder Zuschnitt benötigt im Modell eine eigene Ausgangsfliese. Die Prüfschwelle ändert keine Geometrie und keine Mengen. Randfugen, Schnittfugen und Reststück-Wiederverwendung sind nicht berechnet."/>}
      {ready && options.narrowCount>0 && <NarrowCutPreview layout={layout} options={options} roomW={roomW} roomH={roomH} threshold={narrowCutPercent}/>}
      {ready && stats && <section style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8, padding: 16, marginBottom: 24 }}>
        <h2 style={{ fontSize: 18, marginTop: 0 }} id="schnittplan-bedarf">Bedarfsliste</h2>
        <table className="calculator-tile-needs" role="table" aria-labelledby="schnittplan-bedarf" style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
          <thead role="rowgroup"><tr role="row" style={{ background: "#fef3c7" }}>
            <th role="columnheader" scope="col" style={cellStyle}>Position</th><th role="columnheader" scope="col" style={cellStyle}>Menge</th><th role="columnheader" scope="col" style={cellStyle}>Erläuterung</th>
          </tr></thead>
          <tbody role="rowgroup">
            <tr role="row"><td role="cell" style={cellStyle}><b>Raumfläche</b></td><td role="cell" style={cellStyle}>{fmt(stats.flaecheNetto, 2)} m²</td><td role="cell" style={cellStyle}>{fmt(roomW / 100, 2)} × {fmt(roomH / 100, 2)} m</td></tr>
            <tr role="row"><td role="cell" style={cellStyle}><b>Fliesen ganz</b></td><td role="cell" style={cellStyle}>{stats.ganzeStk} Stk</td><td role="cell" style={cellStyle}>Vollformat {tileW}×{tileH} cm — keine Schnitte</td></tr>
            <tr role="row"><td role="cell" style={cellStyle}><b>Fliesen geschnitten</b></td><td role="cell" style={cellStyle}>{stats.schnittStk} Stk</td><td role="cell" style={cellStyle}>Randschnitte — siehe Schnittliste unten</td></tr>
            <tr role="row" style={{ background: "#fef3c7" }}><td role="cell" style={cellStyle}><b>SUMME inkl. {reserveProzent} % Reserve</b></td>
              <td role="cell" style={cellStyle}><b>{stats.stkMitReserve} Stk</b></td>
              <td role="cell" style={cellStyle}>Konservativer Bedarf: eine Ausgangsfliese je Schnittstück, keine Reststück-Wiederverwendung</td></tr>
            {options.boxes!==null&&<tr role="row" style={{background:'#edf6f7'}}><td role="cell" style={cellStyle}><b>Bestellung in ganzen Kartons</b></td><td role="cell" style={cellStyle}><b>{options.boxes} Kartons = {options.orderQuantity} Stk</b></td><td role="cell" style={cellStyle}>{fmt(options.rawReserveQuantity,2)} Stk Bedarf inkl. Reserve ÷ {tilesPerBox} Stk/Karton, aufgerundet. {options.boxExtra} Stk zusätzlich gegenüber der auf ganze Stück gerundeten Reservemenge.</td></tr>}
            <tr role="row"><td role="cell" style={cellStyle}>Rechnerische Schnittreste</td><td role="cell" style={cellStyle}>{fmt(stats.verschnittQm, 2)} m² ({fmt(stats.verschnittPct, 1)} %)</td><td role="cell" style={cellStyle}>Ausgangsfliesenfläche minus tatsächlich verlegte Fliesenfläche; Fugen zählen nicht als Verschnitt</td></tr>
            <tr role="row"><td role="cell" style={cellStyle}>Verlegte Fliesenfläche / Fugenfläche</td><td role="cell" style={cellStyle}>{fmt(layout.coveredM2, 2)} / {fmt(layout.jointM2, 2)} m²</td><td role="cell" style={cellStyle}>Summe entspricht der Raumfläche</td></tr>
            <tr role="row"><td role="cell" style={cellStyle}>Fliesen pro m² (theoretisch)</td><td role="cell" style={cellStyle}>{fmt(stats.fliesenProQm, 2)} Stk/m²</td><td role="cell" style={cellStyle}>ohne Verschnitt + ohne Fuge</td></tr>
          </tbody>
        </table>
      </section>}

      {valid && stats && stats.schnittStk > 0 && (
        <CutList
          key={JSON.stringify([roomW, roomH, tileW, tileH, fugenbreite, musterKey, anlauf])}
          layout={layout}
          options={options}
          stats={stats}
          roomW={roomW}
          roomH={roomH}
        />
      )}

      <AndereRechner exclude="fliesen-schnittplan" companionNavigation={companionNavigation} />
      <Hinweis />
      </CalculatorControls>
    </main>
  );
}

const cellStyle = { padding: "6px 10px", textAlign: "left", borderBottom: "1px solid #f1f5f9", verticalAlign: "top" };

const CUT_LIST_BATCH = 50;

function formatCutDimensions(width, height) {
  return [width, height].map(length => length < 0.05 ? '< 0,1' : fmt(length, 1)).join(' × ');
}

function CutList({ layout, options, stats, roomW, roomH }) {
  const [limit, setLimit] = useState(CUT_LIST_BATCH);
  const tableId = useId();
  const [selected, setSelected] = useState(null);
  const preview = useRef(null);
  const table = useRef(null);
  const openPreview = useRef(false);
  const returnIndex = useRef(null);
  const count = stats.reststuecke.length;
  const shown = Math.min(limit, count);

  useEffect(() => {
    if (!openPreview.current) return;
    openPreview.current = false;
    preview.current?.focus({ preventScroll: true });
    preview.current?.scrollIntoView({ block: 'start' });
  }, [selected]);

  function focusCut(index) {
    const button = table.current?.tBodies[0]?.rows[index]?.querySelector('button');
    button?.focus({ preventScroll: true });
    button?.scrollIntoView({ block: 'center' });
  }

  useEffect(() => {
    if (selected || returnIndex.current === null || returnIndex.current >= shown) return;
    focusCut(returnIndex.current);
    returnIndex.current = null;
  }, [selected, shown]);

  function returnToCut() {
    const index = selected.index;
    returnIndex.current = index;
    if (index >= shown) setLimit(Math.ceil((index + 1) / CUT_LIST_BATCH) * CUT_LIST_BATCH);
    setSelected(null);
  }

  function moveCut(offset) {
    const next = selected.index + offset;
    if (next >= 0 && next < count) setSelected({ index: next });
  }

  return (
    <section style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8, padding: 16, marginBottom: 24 }}>
      <h2 style={{ fontSize: 18, marginTop: 0 }}>
        Schnittliste
        {shown < count ? <>
          <span className="calculator-no-print"> ({count} Schnitte)</span>
          <span className="calculator-cut-print-count"> ({shown} von {count} Schnitten im Ausdruck)</span>
        </> : <> ({count} Schnitte)</>}
      </h2>
      <p style={{ fontSize: 13, color: "#64748b", marginTop: 0 }}>
        Pro Randfliese wird das verwendete Rechteck angezeigt. Die abgeschnittenen Breiten und Höhen sind keine optimierte Reststück-Geometrie. Wiederverwendung, Schnittfugen, Randfugen und Hindernisse sind nicht eingerechnet. Auch sehr schmale Randstreifen bleiben sichtbar; Verlegung vor Ort prüfen.
      </p>
      <p style={{ fontSize: 13, color: "#475569" }}>
        Position ab der linken oberen Raumecke in der Draufsicht: x misst nach rechts, y nach unten.
      </p>
      <p className="calculator-no-print" style={{ fontSize: 13, color: "#475569" }}>
        Wähle eine Schnittnummer, um ihre Lage in der Draufsicht zu sehen.
      </p>
      {stats.reststuecke.length > CUT_LIST_BATCH && (
        <div className="calculator-no-print" style={{ marginBottom: 12 }}>
          <p role="status" style={{ margin: "0 0 8px", fontSize: 13 }}>
            {shown} von {count} Schnitten angezeigt.
            {shown < count && ' Im PDF erscheinen die eingeblendeten Schnitte.'}
          </p>
          <button
            type="button"
            aria-controls={tableId}
            aria-disabled={shown === stats.reststuecke.length}
            onClick={() => setLimit(current => Math.min(current + CUT_LIST_BATCH, stats.reststuecke.length))}
            style={{ minHeight: 44, padding: "8px 12px", border: "1px solid #b3cbd3", borderRadius: 8, color: "#174b64", fontWeight: 700 }}
          >
            {shown < stats.reststuecke.length ? "Weitere Schnitte anzeigen" : "Alle Schnitte angezeigt"}
          </button>
        </div>
      )}
      {shown < stats.reststuecke.length && (
        <p className="calculator-print-only">
          Für einen vollständigen Ausdruck können Sie die übrigen Schnitte vor dem Drucken einblenden.
        </p>
      )}
      <table ref={table} id={tableId} className="calculator-cut-list" style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
        <thead><tr style={{ background: "#f1f5f9" }}>
          <th style={cellStyle}>#</th>
          <th style={cellStyle}>x / y (cm)</th>
          <th style={cellStyle}>verwendet (cm)</th>
          <th style={cellStyle}>abgeschnitten (cm)</th>
        </tr></thead>
        <tbody>
          {stats.reststuecke.slice(0, shown).map((r, i) => (
            <tr key={i} id={`schnitt-zeile-${i + 1}`} style={{ ...(options.cuts[i].narrow ? { background: '#fff1ed' } : {}) }}>
              <td style={cellStyle}>
                <span className="calculator-print-only">{i + 1}</span>
                <button className="calculator-no-print" type="button"
                  aria-label={`Schnitt ${i + 1} im Plan anzeigen`}
                  style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    minHeight: 44, minWidth: 44, border: '1px solid #b3cbd3', borderRadius: 6,
                    background: 'white', color: '#075985', fontWeight: 700, cursor: 'pointer' }}
                  onClick={() => {
                    openPreview.current = true;
                    setSelected({ index: i });
                  }}
                >{i + 1}</button>
                {options.cuts[i].narrow&&<strong style={{display:'block',color:'#9a3412'}}>Schmal</strong>}</td>
              <td style={cellStyle}>{fmt(layout.cuts[i].x, 2)} / {fmt(layout.cuts[i].y, 2)}</td>
              <td style={cellStyle}>{formatCutDimensions(r.benutzt_w, r.benutzt_h)}</td>
              <td style={cellStyle}>
                {r.rest_w > 0 && <span>↔ {fmt(r.rest_w, 1)} cm </span>}
                {r.rest_h > 0 && <span>↕ {fmt(r.rest_h, 1)} cm</span>}
                {(r.rest_w === 0 && r.rest_h === 0) && <span style={{ color: "#94a3b8" }}>kein Rest</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {selected && <CutPosition
        index={selected.index}
        cut={layout.cuts[selected.index]}
        narrow={options.cuts[selected.index].narrow}
        roomW={roomW}
        roomH={roomH}
        sectionRef={preview}
        count={count}
        onMove={moveCut}
        onBack={returnToCut}
      />}
    </section>
  );
}

function CutPosition({ index, cut, narrow, roomW, roomH, sectionRef, count, onMove, onBack }) {
  const scale = Math.min(268 / roomW, 162 / roomH);
  const left = (300 - roomW * scale) / 2;
  const top = (194 - roomH * scale) / 2;
  const x = left + cut.x * scale;
  const y = top + cut.y * scale;
  const width = cut.w * scale;
  const height = cut.h * scale;
  const number = index + 1;

  return (
    <section id="schnitt-position" tabIndex={-1} ref={sectionRef} className="calculator-no-print"
      onKeyDown={event => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          onBack();
        }
      }}
      aria-labelledby="schnitt-position-titel" style={{ scrollMarginTop: 110, marginTop: 16, padding: 12, background: '#f8fafc', borderRadius: 8 }}>
      <h3 id="schnitt-position-titel" aria-live="polite" style={{ marginTop: 0 }}>Schnitt {number} von {count} in der Draufsicht</h3>
      <p>Zuschnittmaß (Breite × Höhe in der Draufsicht):{' '}
        <strong data-cut-dimensions>{formatCutDimensions(cut.w, cut.h)} cm</strong>
        {narrow && <strong style={{ display: 'block', color: '#9a3412' }}>Schmaler Zuschnitt</strong>}
      </p>
      <p>x / y (cm): {fmt(cut.x, 2)} / {fmt(cut.y, 2)}</p>
      <svg role="img" aria-label={`Position von Schnitt ${number} im Raum`} viewBox="0 0 300 194"
        style={{ display: 'block', width: '100%', maxWidth: 420 }}>
        <rect x={left} y={top} width={roomW * scale} height={roomH * scale} fill="#eaf3f7" stroke="#174b64" />
        <rect data-selected-cut={number} x={x} y={y} width={width} height={height} fill="#fbbf24" stroke="#92400e" />
        <circle cx={x + width / 2} cy={y + height / 2} r="8" fill="none" stroke="#9a3412" strokeWidth="2" />
      </svg>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
        <CutStep label="Vorheriger Schnitt" unavailable={index === 0} onClick={() => onMove(-1)} />
        <CutStep label="Nächster Schnitt" unavailable={number === count} onClick={() => onMove(1)} />
      </div>
      <button type="button" onClick={onBack}
        style={{ color: '#075985', textDecoration: 'underline', minHeight: 44, cursor: 'pointer' }}>
        Zurück zu Schnitt {number}
      </button>
    </section>
  );
}

function CutStep({ label, unavailable, onClick }) {
  return (
    <button type="button" aria-disabled={unavailable} onClick={onClick}
      style={{ minHeight: 44, padding: '6px 10px', border: '1px solid #b3cbd3',
        borderRadius: 6, background: 'white', color: '#075985', opacity: unavailable ? 0.5 : 1 }}>
      {label}
    </button>
  );
}

function Field({ label, value, onChange, min, max, integer = false, ...rest }) {
  const hintId = useId();
  const format = bound => bound.toLocaleString('de-DE');
  const error = !within(value, min, max) || (integer && !Number.isInteger(value))
    ? `${integer ? 'Bitte eine ganze Zahl' : 'Bitte einen Wert'} von ${format(min)} bis ${format(max)} eingeben.`
    : null;
  return (
    <div style={{ marginBottom: 12 }}>
      <label style={{ display: "block" }}>
        <span style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>{label}</span>
        <input type="number" inputMode={integer ? "numeric" : "decimal"}
          value={value} min={min} max={max} {...rest}
          aria-invalid={error ? true : undefined} aria-describedby={error ? hintId : undefined}
          onChange={e => onChange(e.target.value === "" ? "" : Number(e.target.value))}
          style={{ width: "100%", padding: "8px 10px", border: `1px solid ${error ? '#ad3929' : '#cbd5e1'}`, borderRadius: 6, fontSize: 15 }} />
      </label>
      {error && <p id={hintId} style={{ margin: "4px 0 0", color: "#8f2d22", fontSize: 13 }}>{error}</p>}
    </div>
  );
}

function Select({ label, value, onChange, options, showRestoredValue = false }) {
  return (
    <label style={{ display: "block", marginBottom: 12 }}>
      <span style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}
        style={{ width: "100%", padding: "8px 10px", border: "1px solid #cbd5e1", borderRadius: 6, fontSize: 15, background: "#fff" }}>
        {showRestoredValue && !options.some(option => String(option.value) === String(value)) && (
          <option value={value}>{value.toLocaleString('de-DE', { maximumSignificantDigits: 17 })} mm – aus Projektdatei</option>
        )}
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}


function Hinweis() {
  return (
    <section style={{ marginTop: 24, padding: 16, background: "#f1f5f9", borderRadius: 6, fontSize: 13, color: "#475569" }}>
      <h3 style={{ marginTop: 0, fontSize: 14 }}>So funktioniert der Schnittplan</h3>
      <ul style={{ paddingLeft: 18, margin: "6px 0" }}>
        <li><b>Anlauf links oben:</b> klassischer Start. Erste ganze Fliese sitzt in der linken oberen Ecke, Schnitte landen unten und rechts.</li>
        <li><b>Anlauf Raum-Mitte:</b> Eine Fliese liegt mittig im Raum; das Raster wird symmetrisch fortgeführt. Beim Verband können sich Randbreiten unterscheiden.</li>
        <li><b>Halbverband:</b> jede zweite Reihe um eine halbe Fliese versetzt. Eignung und zulässigen Versatz nach Herstellerangaben prüfen.</li>
        <li><b>Drittelverband:</b> Reihenfolge 0, 1/3, 2/3 des Rasters, dann Wiederholung. Keine pauschale Empfehlung für ein bestimmtes Format.</li>
        <li><b>Reststücke:</b> Wiederverwendung ist nicht eingerechnet. Ob ein Reststück an anderer Stelle passt, muss anhand von Maßen, Dekorrichtung und Schnittfugen geprüft werden.</li>
        <li><b>Verschnitt-Reserve:</b> 5 % bei Raster · 8 % Halbverband · 10–12 % Drittelverband · 15 %+ Diagonal/Großformat-Schwung.</li>
      </ul>
      <p>Berechnung ohne Gewähr. Vor Bestellung beim Großhandel prüfen. Bei XXL-Format (150×300, 60×300) Sondertransport-Aufschlag kalkulieren.</p>
    </section>
  );
}

function NarrowCutPreview({layout,options,roomW,roomH,threshold}) {
  const scale=Math.min(560/roomW,250/roomH),left=(600-roomW*scale)/2,top=20;
  return <section aria-label="Lage schmaler Randstücke" style={{margin:'20px 0',padding:16,border:'1px solid #f0bba5',borderRadius:10,background:'#fff8f4'}}>
    <h2 style={{fontSize:19,marginTop:0}}>{options.narrowCount} schmale Zuschnitte prüfen</h2>
    <p>Rot markiert: mindestens eine geschnittene Kante unter {fmt(threshold,0)} % ihrer ursprünglichen Formatkante. Anlauf, Format oder Drehung vergleichen. Die Markierung ist eine Planungshilfe.</p>
    {layout.tiles.length+layout.cuts.length<=3000?<svg viewBox="0 0 600 290" role="img" aria-label="Randstückprüfung: schmale Schnitte rot, übrige Fliesen hell" style={{display:'block',width:'100%',maxHeight:290,background:'#fff'}}>
      <title>Schmale Randstücke im tatsächlichen Verlegeraster</title>
      <rect x={left} y={top} width={roomW*scale} height={roomH*scale} fill="#edf3f5" stroke="#64748b"/>
      {layout.cuts.map((c,i)=><rect key={i} x={left+c.x*scale} y={top+c.y*scale} width={c.w*scale} height={c.h*scale} fill={options.cuts[i].narrow?'#c2410c':'#fed7aa'} stroke={options.cuts[i].narrow?'#7c2d12':'#c79b76'} strokeWidth={options.cuts[i].narrow?1.5:.5}><title>{`Schnitt ${i+1}: ${fmt(c.w,2)} × ${fmt(c.h,2)} cm${options.cuts[i].narrow?' · schmal':''}`}</title></rect>)}
    </svg>:<p>Die Detailgrafik ist auf 3.000 Fliesen begrenzt. Die Kennzahlen berücksichtigen alle berechneten Schnitte.</p>}
    <p style={{fontSize:13}}>Die SVG-/DXF-Ausgabe der Hauptansicht behält das normale Farbschema. Schmale Schnitte sind zusätzlich in der Schnittliste gekennzeichnet.</p>
  </section>;
}
