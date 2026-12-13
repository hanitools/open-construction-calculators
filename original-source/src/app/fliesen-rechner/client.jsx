import { publicHref } from '@/lib/site-navigation.mjs';
import { useEffect, useId, useMemo, useState } from "react";
import MarkenDisclaimer from "../_components/MarkenDisclaimer";
import { calcLayout, within, groutConsumption } from "@/lib/calculators/tile-layout.mjs";
import { sealantCartridges, TILE_GROUT_REFERENCE, TILE_MATERIAL_BOX_LIMIT, tileOrderEstimate, waterproofingAreaEstimate } from "@/lib/calculators/tile-materials.mjs";
import {CalculatorWorkbench,CalculatorProjectActions,useCalculatorInput,useCalculatorPatch,useCalculatorValues} from '@/components/calculators/CalculatorWorkbench';
import {ceilQuantity} from '@/lib/calculators/quantity-math.mjs';
import QuantityBreakdown from '@/components/calculators/QuantityBreakdown';
import CalculatorMetrics from '@/components/calculators/CalculatorMetrics';
import {quantityBreakdown} from '@/lib/calculators/quantity-breakdown.mjs';
import {resolveTileArea,TILE_AREA_MODES} from '@/lib/calculators/area-measurement.mjs';
import QuantityPreview from '@/components/calculators/QuantityPreview';
import {quantityModel} from '@/lib/calculators/quantity-geometry.mjs';
import CalculatorActions, { CalculatorControls } from "@/components/calculators/CalculatorActions";
import { calculatorDefaults } from '@/lib/calculators/calculator-project.mjs';
import { workspaceProject } from '@/lib/calculators/workspace-project.mjs';
import { HANDOFF_STORAGE_ERROR, calculatorHandoffLinks, storeCalculatorHandoff } from '@/lib/calculators/public-handoff.mjs';
import AndereRechner from "../_components/AndereRechner";
import styles from './print.module.css';

// Fliesen-Bedarfsrechner
// Allgemeine Planungsrichtwerte, keine produktspezifischen Verbrauchsdaten.
// Weiterführende Herstellerunterlagen: Mapei (Keraflex Maxi S1, Ultracolor Plus),
// Sopro (VarioFlex, Fugenmörtel FL Plus), PCI (Nanoflott, Nanofug Premium),
// Kerakoll (H40 Extra, Fugabella), Schomburg (ASO-Flex).
//
// Kleber-Verbrauch nach Zahnung:
//   3 mm Zahn ≈ 1,6 kg/m² (kleine Fliese ≤30×30)
//   6 mm Zahn ≈ 2,3 kg/m² (30×30 bis 30×60)
//   8 mm Zahn ≈ 3,0 kg/m² (60×60)
//  10 mm Zahn ≈ 4,2 kg/m² (60×120)
//  Kleberverbrauch wird als überprüfbarer kg/m²-Ansatz eingegeben.

const FORMATE = [
  { value: "15x15", label: "15 × 15 cm — Mosaik / Sockel", a: 15, b: 15, zahn: 3, kleber_kg_qm: 2.6,  buttering: false },
  { value: "20x20", label: "20 × 20 cm — Steinzeug Boden", a: 20, b: 20, zahn: 6, kleber_kg_qm: 2.8,  buttering: false },
  { value: "30x30", label: "30 × 30 cm — Standard Boden/Bad", a: 30, b: 30, zahn: 6, kleber_kg_qm: 3.0, buttering: false },
  { value: "30x60", label: "30 × 60 cm — Wand / großformatig Boden", a: 30, b: 60, zahn: 6, kleber_kg_qm: 3.2, buttering: false },
  { value: "60x60", label: "60 × 60 cm — Großformat Boden", a: 60, b: 60, zahn: 8, kleber_kg_qm: 4.5, buttering: true },
  { value: "60x120", label: "60 × 120 cm — XXL-Format", a: 60, b: 120, zahn: 10, kleber_kg_qm: 5.8, buttering: true },
  { value: "75x75", label: "75 × 75 cm — Großformat Wohnzimmer", a: 75, b: 75, zahn: 10, kleber_kg_qm: 5.2, buttering: true },
  { value: "80x80", label: "80 × 80 cm — Großformat Boden", a: 80, b: 80, zahn: 10, kleber_kg_qm: 5.5, buttering: true },
  { value: "90x90", label: "90 × 90 cm — XL-Format", a: 90, b: 90, zahn: 10, kleber_kg_qm: 5.9, buttering: true },
  { value: "120x120", label: "120 × 120 cm — XXL Wohnbereich", a: 120, b: 120, zahn: 10, kleber_kg_qm: 6.2, buttering: true },
];

const VERLEGEMUSTER = [
  { value: "raster", label: "Kreuzfuge / Raster — 5 % Verschnitt", verschnitt: 0.05 },
  { value: "halb",   label: "Halbverband (50 % versetzt) — 8 % Verschnitt", verschnitt: 0.08 },
  { value: "drittel", label: "Drittel-Verband — 10 % Verschnitt", verschnitt: 0.10 },
  { value: "diagonal", label: "Diagonal 45° — 15 % Verschnitt", verschnitt: 0.15 },
  { value: "fischgrat", label: "Fischgrät — 12 % Verschnitt", verschnitt: 0.12 },
];

const KLEBER_PRODUKTE = [
  // Codex (Uzin Utz) — Power-Linie Großformat
  { value: "codex_cx1",        label: "codex Power CX 1 (C2 TE, 25 kg)", marke: "codex", gebinde: 25, fugenfähig: "C2 TE" },
  { value: "codex_cx7",        label: "codex Power CX 7 (C2 TE S1, 14 kg)", marke: "codex", gebinde: 14, fugenfähig: "C2 TE S1" },
  { value: "codex_rx6",        label: "codex Power RX 6 Turbo (C2FT-S1 schnell, 25 kg)", marke: "codex", gebinde: 25, fugenfähig: "C2FT-S1" },
  { value: "codex_rx8",        label: "codex Power RX 8 (Gebinde prüfen)", marke: "codex" },
  // Mapei
  { value: "mapei_keraflex",   label: "Mapei Keraflex Maxi S1 (C2TE-S1, 25 kg)", marke: "Mapei", gebinde: 25, fugenfähig: "C2TE-S1" },
  { value: "mapei_kerabond_s2",label: "Mapei Kerabond T + Isolastic (C2TE-S2, 25 kg)", marke: "Mapei", gebinde: 25, fugenfähig: "C2TE-S2" },
  // Sopro
  { value: "sopro_no1",        label: "Sopro's No.1 (C2TE, 25 kg)", marke: "Sopro", gebinde: 25, fugenfähig: "C2TE" },
  { value: "sopro_varioflex",  label: "Sopro VarioFlex XL (C2TE-S1, 25 kg)", marke: "Sopro", gebinde: 25, fugenfähig: "C2TE-S1" },
  { value: "sopro_megaflex",   label: "Sopro megaFlex S2 (C2TE-S2, 25 kg)", marke: "Sopro", gebinde: 25, fugenfähig: "C2TE-S2" },
  { value: "sopro_fkm",        label: "Sopro FKM XL FliesenfestKleber (C2TE-S1, 25 kg)", marke: "Sopro", gebinde: 25, fugenfähig: "C2TE-S1" },
  // PCI
  { value: "pci_nanoflott",    label: "PCI Nanoflott Light (C2TE-S1, 15 kg)", marke: "PCI", gebinde: 15, fugenfähig: "C2TE-S1" },
  { value: "pci_flexmoertel",  label: "PCI Flexmörtel S2 (C2TE-S2, 25 kg)", marke: "PCI", gebinde: 25, fugenfähig: "C2TE-S2" },
  // Kerakoll
  { value: "kerakoll_h40",     label: "Kerakoll H40 Extra No-Limits (C2TE-S2, 25 kg)", marke: "Kerakoll", gebinde: 25, fugenfähig: "C2TE-S2" },
  // Schomburg
  { value: "schomburg_asoflex",label: "Schomburg ASO-Flex FS-Plus (C2FT, 25 kg)", marke: "Schomburg", gebinde: 25, fugenfähig: "C2FT" },
];

const FUGEN_PRODUKTE = [
  { value: "neutral", label: "Fugenmörtel – ohne Produktzuordnung" },
  TILE_GROUT_REFERENCE,
  // Mapei
  { value: "mapei_ultracolor",label: "Mapei Ultracolor Plus (CG2 schnell, 5 kg)", marke: "Mapei", gebinde: 5 },
  { value: "mapei_kerapoxy",  label: "Mapei Kerapoxy CQ Epoxi-Fuge (RG, 5 kg)", marke: "Mapei", gebinde: 5 },
  // Sopro
  { value: "sopro_df10",      label: "Sopro DF 10 DesignFuge Flex (CG2 WA, 5 kg)", marke: "Sopro", gebinde: 5 },
  { value: "sopro_meisterfuge",label: "Sopro Meisterfuge (CG2 WA, 5 kg)", marke: "Sopro", gebinde: 5 },
  { value: "sopro_perlfuge",  label: "Sopro Saphir 5 PerlFuge (5 kg)", marke: "Sopro", gebinde: 5, minWidth: 1, maxWidth: 5, source: "https://www.sopro.com/de-de/produktdetails/fugenmoertel-fugendichtstoffe-1/910-sopro-saphir-5-perlfuge-1-5-mm" },
  // PCI
  { value: "pci_nanofug",     label: "PCI Nanofug Premium (CG2 WA, 5 kg)", marke: "PCI", gebinde: 5 },
  { value: "pci_durafug",     label: "PCI Durafug NT (CG2, 5 kg)", marke: "PCI", gebinde: 5 },
  // Kerakoll
  { value: "kerakoll_fugabella",label: "Kerakoll Fugabella Color (CG2, 3 kg)", marke: "Kerakoll", gebinde: 3 },
];

function fmt(n, dec = 0) {
  return n.toLocaleString("de-DE", { maximumFractionDigits: dec, minimumFractionDigits: dec });
}

export default function Client(props){return <CalculatorWorkbench calculator="fliesen-rechner" initialProject={props.initialProject} onProjectChange={props.onProjectChange}><CalculatorBody {...props}/></CalculatorWorkbench>;}

function CalculatorBody({  headingProps, companionNavigation }) {
  const [printScope, setPrintScope] = useState('complete');
  const applyExample = useCalculatorPatch();
  const [flaeche, setFlaeche] = useCalculatorInput('flaeche');      // m²
  const [areaMode, setAreaMode] = useCalculatorInput('areaMode');
  const [grossAreaM2, setGrossAreaM2] = useCalculatorInput('grossAreaM2');
  const [deductionAreaM2, setDeductionAreaM2] = useCalculatorInput('deductionAreaM2');
  const [bereich, setBereich] = useCalculatorInput('bereich'); // boden | wand_bad | wand
  const [formatKey] = useCalculatorInput('formatKey');
  const [tileWidthCm, setTileWidthCm] = useCalculatorInput('tileWidthCm');
  const [tileLengthCm, setTileLengthCm] = useCalculatorInput('tileLengthCm');
  const [useCustomWaste] = useCalculatorInput('useCustomWaste');
  const [customWastePercent, setCustomWastePercent] = useCalculatorInput('customWastePercent');
  const [tilesPerBox, setTilesPerBox] = useCalculatorInput('tilesPerBox');
  const [wetAreaM2, setWetAreaM2] = useCalculatorInput('wetAreaM2');
  const [bandLengthM, setBandLengthM] = useCalculatorInput('bandLengthM');
  const [musterKey, setMusterKey] = useCalculatorInput('musterKey');
  const [fugentiefe, setFugentiefe] = useCalculatorInput('fugentiefe'); // mm, unabhängig von Kleberzahnung
  const [fugenbreite, setFugenbreite] = useCalculatorInput('fugenbreite'); // mm
  const [kleberKey, setKleberKey] = useCalculatorInput('kleberKey');
  const [fugenKey, setFugenKey] = useCalculatorInput('fugenKey');
  const [siliconeLength, setSiliconeLength] = useCalculatorInput('siliconeLength');
  const [siliconeWidth, setSiliconeWidth] = useCalculatorInput('siliconeWidth');
  const [siliconeDepth, setSiliconeDepth] = useCalculatorInput('siliconeDepth');
  const silicone = useMemo(
    () => sealantCartridges(siliconeLength, siliconeWidth, siliconeDepth),
    [siliconeLength, siliconeWidth, siliconeDepth],
  );
  const [sockelLfm, setSockelLfm] = useCalculatorInput('sockelLfm');  // optional Sockel
  const [withAbdichtung] = useCalculatorInput('withAbdichtung');
  const [withGrundierung, setWithGrundierung] = useCalculatorInput('withGrundierung');

  const [planLength,setPlanLength]=useCalculatorInput('planLength');
  const [tileThickness,setTileThickness]=useCalculatorInput('tileThickness');
  const [kleberRate,setKleberRate]=useCalculatorInput('kleberRate');
  const fmtObj = useMemo(() => formatKey === "custom"
    ? { label: "Eigenes Format", a: tileWidthCm, b: tileLengthCm }
    : FORMATE.find(f => f.value === formatKey), [formatKey, tileWidthCm, tileLengthCm]);
  const muster = VERLEGEMUSTER.find(m => m.value === musterKey);
  const kleber = KLEBER_PRODUKTE.find(k => k.value === kleberKey);
  const fuge = FUGEN_PRODUKTE.find(f => f.value === fugenKey);

  const area = resolveTileArea({areaMode, flaeche, grossAreaM2, deductionAreaM2});
  const effectiveAreaM2 = area.effectiveAreaM2;
  const measuredArea = areaMode === TILE_AREA_MODES.GROSS_MINUS_DEDUCTION;
  const groutWidthValid = !fuge.minWidth || within(fugenbreite, fuge.minWidth, fuge.maxWidth);
  const wastePercent = useCustomWaste ? customWastePercent : Math.round((muster.verschnitt +
    (["diagonal", "fischgrat"].includes(musterKey) && Math.max(fmtObj.a, fmtObj.b) >= 60 ? .05 : 0)) * 100);
  const tileOrder = useMemo(() => tileOrderEstimate(effectiveAreaM2, fmtObj.a, fmtObj.b, wastePercent, tilesPerBox),
    [effectiveAreaM2, fmtObj, wastePercent, tilesPerBox]);
  const sealingArea = waterproofingAreaEstimate(effectiveAreaM2, wetAreaM2);
  const valid = Boolean(tileOrder && silicone) && groutWidthValid && within(planLength,.01,10000) && within(tileThickness,1,100)
    && within(kleberRate,.1,30) && area.valid && within(sockelLfm, 0, 10000) && within(fugenbreite, 1, 8)
    && within(fugentiefe, 1, 30) && (!withAbdichtung || (sealingArea !== null && within(bandLengthM,0,10000)));
  const verschnittEff = wastePercent / 100;
  const layoutAdvancedInvalid = !within(planLength, .01, 10000) || !within(tileThickness, 1, 100) || !within(tilesPerBox, 0, TILE_MATERIAL_BOX_LIMIT) || !Number.isInteger(tilesPerBox)
    || (useCustomWaste && !within(customWastePercent, 0, 50));
  const groutAdvancedInvalid = !groutWidthValid || !within(fugenbreite, 1, 8) || !within(fugentiefe, 1, 30);
  const materialAdvancedInvalid = !silicone || !within(kleberRate, .1, 30) || !within(sockelLfm, 0, 10000)
    || (withAbdichtung && (sealingArea === null || !within(bandLengthM, 0, 10000)));
  const [layoutAdvancedOpen, setLayoutAdvancedOpen] = useState(false);
  const [groutAdvancedOpen, setGroutAdvancedOpen] = useState(false);
  const [materialAdvancedOpen, setMaterialAdvancedOpen] = useState(false);
  useEffect(() => {
    if (layoutAdvancedInvalid) setLayoutAdvancedOpen(true);
    if (groutAdvancedInvalid) setGroutAdvancedOpen(true);
    if (materialAdvancedInvalid) setMaterialAdvancedOpen(true);
  }, [layoutAdvancedInvalid, groutAdvancedInvalid, materialAdvancedInvalid]);

  const [cutTransferError, setCutTransferError] = useState('');
  const currentProject = useCalculatorValues();
  useEffect(() => setCutTransferError(''), [currentProject]);
  // Trim floating-point artifacts before applying the cut plan’s limits in centimetres.
  const roomW = Number((planLength * 100).toPrecision(15));
  const roomH = Number((effectiveAreaM2 / planLength * 100).toPrecision(15));
  const canTransferCutPlan = headingProps && valid && bereich === 'boden' && !measuredArea
    && within(roomW, 50, 2000) && within(roomH, 50, 2000)
    && ['raster', 'halb', 'drittel'].includes(musterKey);

  function openCutPlan(event) {
    if (!canTransferCutPlan || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setCutTransferError('');

    const values = {
      ...calculatorDefaults('fliesen-schnittplan'),
      roomW, roomH, estimatedRoomDimensions: true, formatKey: 'custom', customTileW: fmtObj.a, customTileH: fmtObj.b,
      musterKey, fugenbreite, tileThickness, tilesPerBox,
    };
    // The target can reject geometrically valid inputs if they produce too many pieces.
    const layout = calcLayout({
      roomW_cm: roomW, roomH_cm: roomH, tileW: fmtObj.a, tileH: fmtObj.b,
      fuge_mm: fugenbreite, musterValue: musterKey, anlauf: values.anlauf,
    });
    if (!layout) {
      setCutTransferError('Für dieses Rechenrechteck entstehen zu viele Fliesenstücke für die Schnittplan-Vorschau. Deine Eingaben bleiben hier erhalten.');
      return;
    }

    try {
      const project = workspaceProject('fliesen-schnittplan', values);
      const draft = storeCalculatorHandoff({ slug: 'fliesen-schnittplan', project });
      window.location.assign(calculatorHandoffLinks('fliesen-schnittplan', draft.id, { showResult: true }).publicReturn);
    } catch (error) {
      setCutTransferError(error?.code === HANDOFF_STORAGE_ERROR
        ? 'Der Browserspeicher ist gesperrt oder voll. Deine Eingaben bleiben hier erhalten.'
        : 'Die Übernahme ist fehlgeschlagen. Deine Eingaben bleiben hier erhalten.');
    }
  }

  function changeFormat(value) {
    const preset = FORMATE.find(format => format.value === value);
    applyExample(preset ? {
      formatKey: value,
      kleberRate: preset.kleber_kg_qm,
      tileWidthCm: within(tileWidthCm,5,240) ? tileWidthCm : 30,
      tileLengthCm: within(tileLengthCm,5,240) ? tileLengthCm : 60,
    } : { formatKey: value });
  }

  function toggleCustomWaste(enabled) {
    applyExample({
      useCustomWaste: enabled,
      customWastePercent: enabled || within(customWastePercent,0,50) ? customWastePercent : 8,
    });
  }

  function toggleWaterproofing(enabled) {
    applyExample({
      withAbdichtung: enabled,
      wetAreaM2: enabled || within(wetAreaM2,0,10000) ? wetAreaM2 : 0,
      bandLengthM: enabled || within(bandLengthM,0,10000) ? bandLengthM : 0,
    });
  }

  const positionen = useMemo(() => {
    if (!valid) return [];
    const f = effectiveAreaM2;
    const fliesenQm = f * (1 + verschnittEff);
    const stkProQm = 1 / tileOrder.tileAreaM2;
    const fliesenStk = tileOrder.requiredPieces;
    const tileOrderUnit = tilesPerBox ? `Karton à ${tilesPerBox} Stk` : "Stk";
    const bandMeters = bandLengthM || sealingArea * .6;
    const waterproofingRate = 1.5; // Produktneutraler Schätzwert in kg/m².
    const waterproofingReserve = 10;
    const waterproofingNetKg = sealingArea * waterproofingRate;
    const waterproofingKg = ceilQuantity(waterproofingNetKg * (1 + waterproofingReserve / 100), 0.01);
    const adhesiveTool = fmtObj.zahn ? `Zahnung ${fmtObj.zahn} mm${fmtObj.buttering ? ", Buttering-Floating Großformat" : ""}` : "eigener Ansatz laut Produktblatt";

    const kleberKg = ceilQuantity(f * kleberRate * 1.05); // 5 % Reserve
    const kleberGebinde = kleber.gebinde ? ceilQuantity(kleberKg / kleber.gebinde) : kleberKg;
    const kleberUnit = kleber.gebinde ? `Sack à ${kleber.gebinde} kg` : "kg";

    const fugenKgQm = groutConsumption(fmtObj.a, fmtObj.b, fugenbreite, fugentiefe);
    const groutNetKg = f * fugenKgQm;
    const groutTargetKg = groutNetKg * 1.1;
    const groutQuantity = fuge.gebinde
      ? ceilQuantity(groutTargetKg / fuge.gebinde)
      : ceilQuantity(groutTargetKg * 100) / 100;
    const groutRounding = fuge.gebinde ? "" : " · Menge auf 0,01 kg aufgerundet";
    const groutUnit = fuge.gebinde ? `Gebinde à ${fmt(fuge.gebinde, fuge.gebinde % 1 ? 1 : 0)} kg` : "kg";

    // Fugenkreuz-Stk: Anzahl Kreuzungspunkte ≈ Anzahl Fliesen × 2 (jede Fliese hat ~2 neue Kreuzpunkte beim Verlegen)
    const fugenkreuzStk = ceilQuantity(fliesenStk * 2.2);

    const out = [
      { kat: "Fliesen", bez: `${fmtObj.label} — Format ${fmtObj.a}×${fmtObj.b} cm`,
        menge: tileOrder.orderQuantity, einheit: tileOrderUnit,
        basis: `${fmt(fliesenQm, 2)} m² · ${fmt(wastePercent, 1)} % Verschnitt · ${fmt(fliesenStk)} Stk benötigt${tilesPerBox ? ` · ${fmt(tileOrder.suppliedPieces)} Stk in vollen Kartons` : ""}` },
      { info:true, kat: "Kennzahl", bez: `Gesamtfläche inkl. Verschnitt (keine zusätzliche Bestellposition)`,
        menge: ceilQuantity(fliesenQm * 10) / 10, einheit: "m²",
        basis: `${fmt(stkProQm, 2)} Stk/m² × ${fmt(fliesenQm, 1)} m²` },
      { kat: "Kleber", bez: `${kleber.label.split(" (")[0]}${kleber.fugenfähig ? ` (${kleber.fugenfähig})` : ""}`,
        menge: kleberGebinde, einheit: kleberUnit,
        basis: `${fmt(kleberKg)} kg${kleber.gebinde ? ` ÷ ${kleber.gebinde} kg/Sack` : " · Gebinde am Produkt prüfen"} — ${fmt(kleberRate, 1)} kg/m² (${adhesiveTool})` },
      { kat: "Fuge", bez: `${fuge.label.split(" (")[0]} — Fugenbreite ${fugenbreite} mm`,
        menge: groutQuantity, einheit: groutUnit,
        basis: `Ca. ${fmt(groutTargetKg, 3)} kg inkl. 10 % Reserve${groutRounding} · Richtwert bei 1,6 kg/L Dichte` },
      { kat: "Fuge", bez: `Fugenkreuze ${fugenbreite} mm (PVC, Beutel à 250 Stk)`,
        menge: ceilQuantity(fugenkreuzStk / 250), einheit: "Beutel",
        basis: `${fmt(fugenkreuzStk)} Stk ÷ 250 Stk/Beutel` },
      ...(siliconeLength > 0 ? [{
        kat: "Silikon", bez: "Elastischer Dichtstoff (310 ml je Kartusche)",
        menge: silicone.cartridges, einheit: "Kartusche",
        basis: `${fmt(siliconeLength, 2)} m × ${fmt(siliconeWidth, 2)} mm × ${fmt(siliconeDepth, 2)} mm = ${fmt(silicone.volumeMl, 2)} ml`,
      }] : []),
    ];
    if (sockelLfm > 0) {
      const sockelStk = ceilQuantity(sockelLfm / (fmtObj.a / 100) * 1.05);
      out.push({ kat: "Sockel", bez: `Separate Fertigsockel ${fmtObj.a} cm – Produktlänge bestätigen`,
        menge: sockelStk, einheit: "Stk",
        basis: `${fmt(sockelLfm)} lfm ÷ ${fmtObj.a / 100} m/Stk + 5 % Reserve` });
    }
    if (withAbdichtung) {
      out.push({ kat: "Abdichtung", bez: "Verbundabdichtung — geschätzter Bedarf",
        menge: waterproofingKg, einheit: "kg",
        basis: `${fmt(sealingArea, 2)} m² × ${fmt(waterproofingRate, 1)} kg/m² + ${waterproofingReserve} % Reserve. Verbrauch, Schichtdicke und Gebinde am gewählten System prüfen.` });
      out.push({ kat: "Abdichtung", bez: `Dichtband für Eckanschlüsse (z.B. Mapei Mapeband)`,
        menge: bandLengthM > 0 ? bandMeters : ceilQuantity(bandMeters), einheit: "lfm",
        basis: bandLengthM > 0 ? "Eingetragene Anschlusslänge einschließlich geplanter Überlappung" : "Geschätzt mit 0,6 m je m² Abdichtungsfläche" });
    }
    if (withGrundierung) {
      out.push({ kat: "Grundierung", bez: `Tiefengrund / Vorstrich (z.B. geeigneter Primer für saugenden Untergrund)`,
        menge: ceilQuantity(f * 0.2 * 1.1), einheit: "L",
        basis: `0,2 L/m² + 10 % Reserve — vor Kleber-Auftrag bei saugendem Untergrund` });
    }
    const plans = [
      {net:tileOrder.netPieces,reservePercent:wastePercent,packageSize:tileOrder.packageSize,unit:'Stk',
        source:useCustomWaste ? 'Geometrischer Bedarf mit eigener Verschnittvorgabe' : 'Geometrischer Bedarf mit Verschnittannahme zum Muster',
        basis:`${fmt(f,2)} m² Nettofläche ÷ ${fmt(tileOrder.tileAreaM2,4)} m² je Fliese. ${tilesPerBox ? `Kartongröße: ${tilesPerBox} Stück nach eigener Eingabe.` : 'Stückmenge ohne Kartonrundung.'}`},
      null,
      {net:f*kleberRate,reservePercent:5,packageSize:kleber.gebinde,unit:'kg',source:'Eigene Verbrauchsvorgabe und gewähltes Produkt',basis:`${fmt(f,2)} m² × ${fmt(kleberRate,2)} kg/m². ${kleber.gebinde ? `Gebindeansatz ${kleber.gebinde} kg.` : "Ohne Gebinderundung."} Produktdatenblatt und Gebinde prüfen.`},
      {net:groutNetKg,reservePercent:10,packageSize:fuge.gebinde,unit:'kg',
        source:'Geometrischer Richtwert mit angenommener Dichte 1,6 kg/L',
        basis:`${fmt(f,2)} m² × ${fmt(fugenKgQm,4)} kg/m². ${fuge.source ? 'Gebinde laut Hersteller; tatsächlichen Verbrauch mit dem Datenblatt prüfen.' : 'Produktverbrauch und Liefergebinde vor Bestellung prüfen.'}`},
      {net:fliesenStk*2.2,reservePercent:0,packageSize:250,unit:'Stk',source:'Pauschale Zubehörannahme; kein gezählter Fugenplan',basis:`${fmt(fliesenStk)} Fliesen inklusive Verschnitt × 2,2 Kreuze. Beutelansatz 250 Stück prüfen; kein zusätzlicher Reservezuschlag.`},
      ...(siliconeLength > 0 ? [{net:silicone.volumeMl,packageSize:310,unit:'ml',
        source:'Eingegebene Länge und rechteckiger Fugenquerschnitt',
        basis:'Volumen geteilt durch 310 ml je Kartusche. Fugenprofil, Hinterfüllung und Verluste beim gewählten Produkt prüfen.'}] : []),
      ...(sockelLfm>0?[{net:sockelLfm,reservePercent:5,packageSize:fmtObj.a/100,unit:'lfm',source:'Eigene Sockellänge und angenommene Fertigsockellänge',basis:`Fertigsockellänge ${fmt(fmtObj.a/100,2)} m. Separate Fertigsockel, nicht aus den Fliesen geschnitten; Produktlänge bestätigen.`}]:[]),
      ...(withAbdichtung?[
        {net:waterproofingNetKg,reservePercent:waterproofingReserve,unit:'kg',
          source:'Produktneutrale Bedarfsschätzung',basis:'Verbrauch, erforderliche Schichtdicke und Liefergebinde nach dem gewählten System bestimmen.'},
        {net:bandMeters,reservePercent:0,unit:'lfm',source:bandLengthM > 0 ? 'Eingetragene Anschlusslänge' : 'Pauschaler Anschlusslängenansatz',
          basis:bandLengthM > 0 ? 'Länge enthält die vom Anwender berücksichtigten Überlappungen. Lieferrolle prüfen.' : `${fmt(sealingArea,2)} m² × 0,6 lfm/m². Tatsächliche Anschlusslängen einschließlich Überlappungen erfassen.`},
      ]:[]),
      ...(withGrundierung?[{net:f*.2,reservePercent:10,packageSize:1,unit:'L',source:'Pauschaler Verbrauchsansatz, kein bestätigter Produktverbrauch',basis:`${fmt(f,2)} m² × 0,2 L/m². Auf volle Liter gerundet; Liefergebinde nicht hinterlegt.`}]:[]),
    ];
    return out.map((p,i)=>({...p,...(plans[i]?{quantityBreakdown:quantityBreakdown({...plans[i],orderQuantity:p.menge,orderUnit:p.einheit})}:{})}));
  }, [kleberRate, effectiveAreaM2, fmtObj, verschnittEff, wastePercent, useCustomWaste, tileOrder, tilesPerBox, sealingArea, bandLengthM, kleber, fuge, fugenbreite, fugentiefe, silicone, siliconeLength, siliconeWidth, siliconeDepth, sockelLfm, withAbdichtung, withGrundierung, valid]);


  return (
    <main className={`calculator-page ${styles.page}`} data-print-scope={printScope} style={{ maxWidth: 1100, margin: "0 auto", padding: "24px 16px", fontFamily: "system-ui, sans-serif" }}>
      <header style={{ marginBottom: 24 }}>
        <a href={publicHref("/")} style={{ color: "#0c4a6e", textDecoration: "none", fontSize: 14 }}>← Alle Bedarfsrechner</a>
        <h1 {...headingProps} style={{ fontSize: 32, margin: "12px 0 6px", lineHeight: 1.2 }}>Fliesen-Rechner — Bedarf pro m²</h1>
        <p style={{ color: "#555", fontSize: 15, margin: 0 }}>
          Fliesenstückzahl, Fliesenkleber (Mapei, Sopro, PCI, Kerakoll, Schomburg), Fugenmörtel,
          Silikon, Fugenkreuze. Verschnitt berechnet sich automatisch nach Verlegemuster und Format.
          Bedarfsliste druckbar für den Fliesen-Großhandel.
        </p>
      </header>

      <CalculatorControls publicPage={Boolean(headingProps)}>

      {valid && <p><b>Rechenansatz:</b> {measuredArea ? <>{fmt(grossAreaM2, 2)} m² Bruttofläche − {fmt(deductionAreaM2, 2)} m² manueller Abzug = {fmt(effectiveAreaM2, 2)} m² Nettofläche</> : <>{fmt(flaeche, 2)} m² Nettofläche</>} · Format {fmtObj.a} × {fmtObj.b} cm · Fuge {fugenbreite} mm breit und {fugentiefe} mm tief · Sockel {fmt(sockelLfm, 2)} lfm.</p>}
      <CalculatorProjectActions valid={valid}/>
      <CalculatorActions valid={valid} printOptions={
        <label className={styles.printScope}>
          <span>Druckumfang</span>
          <select value={printScope} onChange={event => setPrintScope(event.target.value)}>
            <option value="complete">Vollständige Ausgabe</option>
            <option value="compact">Bedarfsliste kompakt</option>
          </select>
        </label>
      } examples={[{id:"bath",label:"Beispiel: Bad 12 m²"},{id:"living",label:"Beispiel: Wohnzimmer 30 m²"}]} onExample={(id) => applyExample({areaMode:TILE_AREA_MODES.NET,flaeche:id === "bath" ? 12 : 30,bereich:id === "bath" ? "wand_bad" : "boden",formatKey:id === "bath" ? "30x60" : "60x60",kleberRate:id === "bath" ? 3.2 : 4.5,planLength:id === "bath" ? 4 : 6,tileThickness:10,musterKey:"raster",fugenbreite:3,fugentiefe:6,sockelLfm:0,withAbdichtung:id === "bath",withGrundierung:true,kleberKey:"codex_rx8",fugenKey:"neutral",siliconeLength:0,siliconeWidth:5,siliconeDepth:5,tileWidthCm:id === "bath" ? 30 : 60,tileLengthCm:60,useCustomWaste:false,customWastePercent:8,tilesPerBox:0,wetAreaM2:0,bandLengthM:0})} />
      {!valid && <p role="alert">Bitte die markierten Eingaben prüfen, um die Bedarfsliste zu berechnen.</p>}
      <p>Alle Verbräuche sind produktunabhängige Richtwerte. Die Produktauswahl ändert nur Bezeichnung und Gebinde, nicht den Verbrauch. Herstellerangaben und geeignete Gebinde vor Bestellung prüfen. Fugenrechnung: Maße in mm, Dichte pauschal 1,6 kg/L; Epoxidharzfugen können abweichen.</p>
      <div style={{ marginBottom: 16, padding: 12, background: "#fef3c7", borderLeft: "4px solid #d97706", borderRadius: 4, fontSize: 14 }}>
        <b>{fmtObj.a}×{fmtObj.b} cm</b> mit <b>{muster.label.split(" — ")[0]}</b> →
        Verschnitt <b>{fmt(verschnittEff * 100, 0)} %</b>, Kleber <b>{fmt(kleberRate, 1)} kg/m²</b>
        {fmtObj.buttering && " (Rückseitenauftrag im eingegebenen Verbrauch berücksichtigen)"}
      </div>

      <div className="calculator-input-grid" style={{ display: "grid", gridTemplateColumns: "minmax(280px, 1fr) 2fr", gap: 24 }}>
        <section className="calculator-no-print" style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 16 }}>
          <h2 id={headingProps ? "rechner-eingaben" : undefined} tabIndex={headingProps ? -1 : undefined} style={{ fontSize: 18, marginTop: 0 }}>Eingabe</h2>
          <Select label="Flächenansatz" value={areaMode} onChange={setAreaMode} options={[
            { value: TILE_AREA_MODES.NET, label: 'Nettofläche direkt eingeben' },
            { value: TILE_AREA_MODES.GROSS_MINUS_DEDUCTION, label: 'Bruttofläche minus manueller Abzug' },
          ]} />
          {measuredArea ? <>
            <Field label="Bruttofläche (m²)" value={grossAreaM2} onChange={setGrossAreaM2} min={0.1} max={10000} step={0.1} />
            <Field label="Manueller Abzug der Belagsfläche (m²)" value={deductionAreaM2} onChange={setDeductionAreaM2} error={within(grossAreaM2, 0.1, 10000) && within(deductionAreaM2, 0, 10000) && !area.valid ? area.error : undefined} min={0} max={10000} step={0.1} />
            <p style={{fontSize:13,color:'#475569',marginTop:0}}>Der Abzug ist nur ein manuell eingegebener Flächenwert. Er erzeugt keine Öffnungsgeometrie, keinen Zuschnitt und keine Abrechnungsregel.</p>
          </> : <Field label="Fläche (m²)" value={flaeche} onChange={setFlaeche} min={0.1} max={10000} step={0.1} />}
          <Select label="Bereich" value={bereich} onChange={setBereich} options={[
            { value: "boden",    label: "Boden (innen/außen)" },
            { value: "wand",     label: "Wand (Wohnbereich)" },
            { value: "wand_bad", label: "Wand Bad / Dusche" },
          ]} />
          <Select label="Format" value={formatKey} onChange={changeFormat} options={[...FORMATE, { value:"custom", label:"Eigenes Fliesenformat" }]} />
          {formatKey === "custom" && <>
            <Field label="Fliesenbreite (cm)" value={tileWidthCm} onChange={setTileWidthCm} min={5} max={240} step={0.1} />
            <Field label="Fliesenlänge (cm)" value={tileLengthCm} onChange={setTileLengthCm} min={5} max={240} step={0.1} />
          </>}
          <Select label="Verlegemuster" value={musterKey} onChange={setMusterKey} options={VERLEGEMUSTER.map(m => ({ value: m.value, label: m.label }))} />
          {!tileOrder && area.valid && <p role="alert">Bitte Format (5–240 cm), Verschnitt (0–50 %) und ganze Fliesen je Karton (0–{TILE_MATERIAL_BOX_LIMIT}) prüfen.</p>}
          <AdvancedGroup open={layoutAdvancedOpen} invalid={layoutAdvancedInvalid} onToggle={setLayoutAdvancedOpen} title="Zusätzliche Maße & Verschnitt" summary={`Rechenlänge ${fmt(planLength, 2)} m · ${fmt(verschnittEff * 100, 1)} % Verschnitt`}>
            <Field label="Rechenlänge des Rechtecks (m)" value={planLength} onChange={setPlanLength} min={.01} max={10000} step={.1}/>
            <Field label="Belagsdicke für die Ansicht (mm)" value={tileThickness} onChange={setTileThickness} min={1} max={100} step={1}/>
            <Field label="Fliesen je Karton (0 = Einzelstücke)" value={tilesPerBox} onChange={setTilesPerBox} min={0} max={TILE_MATERIAL_BOX_LIMIT} step={1} integer />
            <Toggle label="Eigenen Verschnitt eingeben" value={useCustomWaste} onChange={toggleCustomWaste} />
            {useCustomWaste && <Field label="Eigener Verschnitt (%)" value={customWastePercent} onChange={setCustomWastePercent} min={0} max={50} step={0.1} />}
          </AdvancedGroup>
          <AdvancedGroup open={groutAdvancedOpen} invalid={groutAdvancedInvalid} onToggle={setGroutAdvancedOpen} title="Fuge & Fugenmörtel" summary={`${fugenbreite} mm breit · ${fuge.label.split(" (")[0]}`}>
            <Select label="Fugenbreite" value={fugenbreite} showRestoredValue onChange={value => setFugenbreite(Number(value))} error={groutWidthValid ? undefined : `Für diesen Mörtel sind ${fuge.minWidth}–${fuge.maxWidth} mm vorgesehen. Bitte die Fugenbreite anpassen oder einen anderen Mörtel wählen.`} options={[
              { value: 1, label: "1 mm — Feinsteinzeug rektifiziert" }, { value: 2, label: "2 mm — Standard rektifiziert" }, { value: 3, label: "3 mm — Standard Wand/Boden" }, { value: 5, label: "5 mm — größere Toleranz" }, { value: 8, label: "8 mm — Terrazzo / Natursteinplatten" },
            ]} />
            <Field label="Fugentiefe (mm, nicht Kleberzahnung)" value={fugentiefe} onChange={setFugentiefe} min={1} max={30} step={0.5} />
            <Select label="Fugenmörtel" value={fugenKey} onChange={setFugenKey} options={FUGEN_PRODUKTE.map(p => ({ value: p.value, label: p.label }))} />
            {fuge.source && <p><a href={fuge.source}>Herstellerdaten zu {fuge.label.split(" (")[0]}</a></p>}
          </AdvancedGroup>
          <AdvancedGroup open={materialAdvancedOpen} invalid={materialAdvancedInvalid} onToggle={setMaterialAdvancedOpen} title="Kleber, Anschlüsse & Abdichtung" summary={`${kleber.label.split(" (")[0]} · ${fmt(kleberRate, 1)} kg/m² · ${withAbdichtung ? "Abdichtung ein" : "keine Abdichtung"}`}>
            <Select label="Fliesenkleber" value={kleberKey} onChange={setKleberKey} options={KLEBER_PRODUKTE.map(p => ({ value: p.value, label: p.label }))} />
            <Field label="Kleberansatz (kg/m², Produktdatenblatt prüfen)" value={kleberRate} onChange={setKleberRate} min={.1} max={30} step={.1}/>
            <Field label="Elastische Fugen: tatsächliche Länge (m)" value={siliconeLength} onChange={setSiliconeLength} min={0} max={10000} step={0.1} />
            <Field label="Elastische Fugen: Breite (mm)" value={siliconeWidth} onChange={setSiliconeWidth} min={1} max={50} step={0.5} />
            <Field label="Elastische Fugen: Tiefe (mm)" value={siliconeDepth} onChange={setSiliconeDepth} min={1} max={50} step={0.5} />
            {!silicone && <p role="alert">Bitte die Länge und bei vorhandenen Fugen Breite und Tiefe vollständig eingeben.</p>}
            <Field label="Separate Fertigsockel (lfm) — optional" value={sockelLfm} onChange={setSockelLfm} min={0} max={10000} step={0.5} />
            <Toggle label="Verbundabdichtung (Bad / Dusche)" value={withAbdichtung} onChange={toggleWaterproofing} />
            {withAbdichtung && <><Field label="Tatsächliche Abdichtungsfläche (m², 0 = ganze Nettofläche)" value={wetAreaM2} onChange={setWetAreaM2} min={0} max={effectiveAreaM2 ?? 10000} error={area.valid && within(wetAreaM2, 0, 10000) && sealingArea === null ? "Die Abdichtungsfläche darf die Nettofläche nicht überschreiten." : undefined} step={0.1} /><Field label="Gemessene Dichtbandlänge inklusive Überlappungen (m, 0 = Schätzung)" value={bandLengthM} onChange={setBandLengthM} min={0} max={10000} step={0.01} />{(sealingArea === null || !within(bandLengthM,0,10000)) && <p role="alert">Die Abdichtungsfläche darf die Nettofläche nicht überschreiten. Bitte beide Maße prüfen.</p>}</>}
            <Toggle label="Grundierung / Tiefengrund" value={withGrundierung} onChange={setWithGrundierung} />
          </AdvancedGroup>
        </section>

        <section style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8, padding: 16 }}>
          <h2 style={{ fontSize: 18, marginTop: 0 }} id="fliesen-bedarf">Bedarfsliste</h2>
          {valid ? <table className="calculator-tile-needs calculator-tile-materials" role="table" aria-labelledby="fliesen-bedarf" style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
            <thead role="rowgroup"><tr role="row" style={{ background: "#fef3c7" }}>
              <th role="columnheader" scope="col" style={cellStyle}>Kategorie</th><th role="columnheader" scope="col" style={cellStyle}>Position</th><th role="columnheader" scope="col" style={cellStyle}>Menge</th>
            </tr></thead>
            <tbody role="rowgroup">
              {positionen.map((p, i) => (
                <tr role="row" key={i}>
                  <td role="cell" style={cellStyle}><b>{p.kat}</b></td>
                  <td role="cell" style={cellStyle}>
                    {p.bez}
                    {p.quantityBreakdown && p.quantityBreakdown.orderUnit !== p.quantityBreakdown.unit && (
                      <div className="calculator-tile-material-basis" style={{ fontSize: 11, color: "#475569" }}>
                        Bedarf inkl. Zuschlag: {fmt(p.quantityBreakdown.target, 2)} {p.quantityBreakdown.unit}
                        {" · Gebinde enthalten: "}{fmt(p.quantityBreakdown.supplied, 2)} {p.quantityBreakdown.unit}
                      </div>
                    )}
                    {p.basis && <div className="calculator-tile-material-basis" style={{ fontSize: 11, color: "#94a3b8" }}>{p.basis}</div>}
                  </td>
                  <td role="cell" style={cellStyle}><b>{fmt(p.menge, ["m²", "lfm", "L", "kg"].includes(p.einheit) ? 2 : 0)}</b> {p.einheit}</td>
                </tr>
              ))}
            </tbody>
          </table> : <p>Die Bedarfsliste erscheint, sobald die Eingaben gültig sind.</p>}
        </section>
      </div>

      {valid && <CalculatorMetrics editHref={headingProps ? "#rechner-eingaben" : undefined}
        title="Fliesenbedarf auf einen Blick"
        relatedLink={headingProps ? {
          href: "/fliesen-schnittplan",
          label: canTransferCutPlan ? "Verlegeplan für das Rechenrechteck öffnen" : "Schnittplan ohne Übernahme öffnen",
          onClick: openCutPlan,
          error: canTransferCutPlan ? cutTransferError : undefined,
          note: canTransferCutPlan
            ? `Aus der Rechenlänge und Nettofläche ergeben sich ungefähr ${fmt(roomW / 100, 2)} × ${fmt(roomH / 100, 2)} m. Prüfe im Schnittplan die tatsächlichen Raummaße.${tilesPerBox ? ` Die Kartongröße von ${tilesPerBox} Stk. wird übernommen.` : ""}`
            : "Für die Übernahme braucht der Schnittplan eine rechteckige Netto-Bodenfläche, Kanten von 50 cm bis 20 m und Raster-, Halb- oder Drittelverband.",
        } : undefined}
        metrics={[
          { label:"Nettofläche", value:`${fmt(effectiveAreaM2,2)} m²`, detail:`${fmt(fmtObj.a,1)} × ${fmt(fmtObj.b,1)} cm` },
          { label:"Verschnitt", value:`${fmt(wastePercent,1)} %`, detail:useCustomWaste ? "Eigene Vorgabe" : muster.label.split(" — ")[0] },
          { label:"Benötigte Fliesen", value:`${fmt(tileOrder.requiredPieces)} Stk`, detail:"Inklusive Verschnitt" },
          ...(tilesPerBox ? [{ label:"Ganze Kartons", value:`${fmt(tileOrder.orderQuantity)} Kartons`, detail:`${fmt(tileOrder.suppliedPieces)} Stk insgesamt` }] : []),
        ]}
      />}
      {valid&&<QuantityBreakdown positions={positionen}/>}
      {valid&&<QuantityPreview model={quantityModel({kind:bereich==='boden'?'floor':'wall',width:planLength,depth:effectiveAreaM2/planLength,height:effectiveAreaM2/planLength,thickness:tileThickness/1000,layers:[{label:'Fliesenbelag – ohne Kleber und Untergrund',mm:tileThickness}],label:measuredArea?'Schematische Netto-Rechenfläche ohne Öffnungsgeometrie':bereich==='boden'?'Rechteckige Boden-Rechenfläche':'Rechteckige Wand-Rechenfläche'})}/>}

      <AndereRechner exclude="fliesen-rechner" companionNavigation={companionNavigation} />
      <Hinweis />
      <MarkenDisclaimer
        marken={["codex", "Mapei", "Sopro", "PCI", "Kerakoll", "Schomburg"]}
        quellen={[
          { label: "codex Power CX 7 – 14-kg-Gebinde", href: "https://de.codex-x.com/detail/produkt/7483/power-cx-7" },
          { label: "de.codex-x.com Verbrauchsrechner", href: "https://de.codex-x.com/produkte/verbrauchsrechner" },
          { label: "mapei.de Klebstoff-/Verlegemörtel-Kalkulator", href: "https://www.mapei.com/de/de-de/tools-und-downloads/tools/produktkalkulatoren/klebstoff-verlegemoertel-kalkulator" },
          { label: "sopro.com Verbrauchsrechner Fliesen-/Natursteinkleber", href: "https://www.sopro.com/ch-de/service/verbrauchsrechner-fuer-fliesen-natursteinkleber-sowie-fugenmassen" },
          { label: "pci-augsburg.eu Verbrauchsrechner", href: "https://www.pci-augsburg.eu/de/verbrauchsrechner" },
        ]}
      />
      </CalculatorControls>
    </main>
  );
}

const cellStyle = { padding: "6px 10px", textAlign: "left", borderBottom: "1px solid #f1f5f9", verticalAlign: "top" };

function AdvancedGroup({ open, invalid, onToggle, title, summary, children }) {
  return (
    <details open={open} onToggle={(event) => { if (invalid && !event.currentTarget.open) event.currentTarget.open = true; onToggle(event.currentTarget.open); }} style={{ margin: "16px 0", borderTop: "1px solid #dbe5eb" }}>
      <summary style={{ padding: "12px 0", cursor: "pointer", color: "#0c4a6e" }}>
        <strong>{title}{invalid ? " · Eingaben prüfen" : ""}</strong><span style={{ display: "block", marginTop: 3, color: "#475569", fontSize: 12 }}>{summary}</span>
      </summary>
      <div style={{ paddingTop: 4 }}>{children}</div>
    </details>
  );
}

function InputLabel({ label, error, children }) {
  const errorId = useId();
  return (
    <div style={{ marginBottom: 12 }}>
      <label style={{ display: "block" }}>
        <span style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>{label}</span>
        {children({
          "aria-invalid": error ? true : undefined,
          "aria-describedby": error ? errorId : undefined,
        })}
      </label>
      {error && <p id={errorId} style={{ margin: "4px 0 0", color: "#991b1b", fontSize: 13 }}>{error}</p>}
    </div>
  );
}

function Field({ label, value, onChange, min, max, integer, error, ...rest }) {
  const range = `${min.toLocaleString('de-DE')}–${max.toLocaleString('de-DE')}`;
  const message = error || (!within(value, min, max) || (integer && !Number.isInteger(value))
    ? integer ? `Bitte eine ganze Zahl von ${range} eingeben.` : `Bitte einen Wert von ${range} eingeben.`
    : undefined);
  return (
    <InputLabel label={label} error={message}>
      {attributes => <input type="number" inputMode="decimal" value={value} min={min} max={max}
        onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
        {...rest} {...attributes}
        style={{ width: "100%", padding: "8px 10px", border: `1px solid ${message ? "#b91c1c" : "#cbd5e1"}`, borderRadius: 6, fontSize: 15 }} />}
    </InputLabel>
  );
}

function Select({ label, value, onChange, options, error, showRestoredValue = false }) {
  return (
    <InputLabel label={label} error={error}>
      {attributes => <select value={value} onChange={(e) => onChange(e.target.value)} {...attributes}
        style={{ width: "100%", padding: "8px 10px", border: `1px solid ${error ? "#b91c1c" : "#cbd5e1"}`, borderRadius: 6, fontSize: 15, background: "#fff" }}>
        {showRestoredValue && !options.some(option => String(option.value) === String(value)) && (
          <option value={value}>{value.toLocaleString('de-DE', { maximumSignificantDigits: 17 })} mm – aus Projektdatei</option>
        )}
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>}
    </InputLabel>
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
        <li><b>Verschnitt:</b> Raster 5 % · Halb-Verband 8 % · Drittel-Verband 10 % · Fischgrät 12 % · Diagonal 15 % · Großformat-Diagonal +5 %</li>
        <li><b>Kleber-Verbrauch:</b> eingegebener kg/m²-Wert + 5 % Reserve, anschließend volle Gebinde. Formatwerte sind Startannahmen; Zahnung, Untergrund und Verfahren am Produktblatt prüfen.</li>
        <li><b>Fugenmörtel:</b> Geometrischer Richtwert (a+b)/(a×b) × Fugenbreite × Fugentiefe × Dichte 1,6 g/cm³</li>
        <li><b>Silikon:</b> Nur erfasste Fugenlänge × Breite × Tiefe. Das Ergebnis in ml wird auf volle 310-ml-Kartuschen aufgerundet.</li>
        <li><b>Fugenkreuze:</b> ~2,2 Stk pro Fliese (Kreuzungspunkte beim Verlegen)</li>
        <li><b>Verbundabdichtung:</b> pauschal 1,5 kg/m² plus Reserve; erforderliches System, Schichtdicke und Verbrauch nach Wassereinwirkung und Produkt prüfen</li>
      </ul>
      <p>Mengen ohne Gewähr — vor Bestellung mit Verpackungseinheiten des Großhandels prüfen. Hani Tools ist nicht mit Mapei / Sopro / PCI / Kerakoll / Schomburg verbunden.</p>
    </section>
  );
}
