// Raw input defaults and enum contracts. No calculated results or credentials.
export const CALCULATOR_PROJECT_CONFIG = {
  "steildach-rechner": {
    "roofOpeningsAreaM2": { "default": 0, "type": "number", "optional": true },
    "tileRateOverride": { "default": 0, "type": "number", "optional": true },
    "flaeche": {
      "default": 150,
      "type": "number"
    },
    "first": {
      "default": 12,
      "type": "number"
    },
    "ortgang": {
      "default": 22,
      "type": "number"
    },
    "walm": {
      "default": 0,
      "type": "number"
    },
    "verschnittProz": {
      "default": 8,
      "type": "number"
    },
    "ziegel": {
      "default": "creaton_harmonie",
      "type": "string",
      "enum": [
        "braas_frankfurter",
        "creaton_harmonie",
        "creaton_futura",
        "nelskamp_planum",
        "wienerberger_plano",
        "erlus_linea",
        "braas_taunus"
      ]
    },
    "withLatten": {
      "default": true,
      "type": "boolean"
    },
    "withFolie": {
      "default": true,
      "type": "boolean"
    },
    "withKlammern": {
      "default": true,
      "type": "boolean"
    },
    "klammerProz": {
      "default": 100,
      "type": "number"
    },
    "withAufbau": {
      "default": false,
      "type": "boolean"
    },
    "zwischenMat": {
      "default": "knauf_035",
      "type": "string",
      "enum": [
        "none",
        "isover_032",
        "knauf_035",
        "rockwool_035",
        "steico_flex"
      ]
    },
    "zwischenMm": {
      "default": 200,
      "type": "number"
    },
    "aufdachMat": {
      "default": "none",
      "type": "string",
      "enum": [
        "none",
        "bauder_pir_fa",
        "steico_special"
      ]
    },
    "aufdachMm": {
      "default": 0,
      "type": "number"
    },
    "dampfbremse": {
      "default": "isover_vario",
      "type": "string",
      "enum": [
        "bauder_vap50",
        "isover_vario",
        "proclima_intello"
      ]
    },
    "shapeMode": {
      "default": "manual",
      "type": "string",
      "enum": [
        "manual",
        "gable"
      ]
    },
    "roofLength": {
      "default": 12,
      "type": "number"
    },
    "roofSpan": {
      "default": 10,
      "type": "number"
    },
    "roofPitch": {
      "default": 35,
      "type": "number"
    }
  },
  "fenster-rechner": {
    "bandReservePercent": { "default": 10, "type": "number", "optional": true },
    "project": {
      "default": "",
      "type": "string"
    },
    "rows": {
      "default": [
        {
          "room": "Wohnzimmer",
          "width": 2200,
          "height": 2200,
          "quantity": 1,
          "opening": "lift",
          "substrate": "brick",
          "material": "pvc",
          "glazing": "triple",
          "quality": "standard",
          "manufacturer": "",
          "model": "",
          "rc2": false,
          "separateSillSealing": false,
          "remark": "",
          "innerSill": true,
          "outerSill": true,
          "id": "initial-living"
        },
        {
          "room": "Schlafzimmer",
          "width": 1200,
          "height": 1400,
          "quantity": 1,
          "opening": "dk",
          "substrate": "brick",
          "material": "pvc",
          "glazing": "triple",
          "quality": "standard",
          "manufacturer": "",
          "model": "",
          "rc2": false,
          "separateSillSealing": false,
          "remark": "",
          "innerSill": true,
          "outerSill": true,
          "id": "initial-bedroom"
        }
      ],
      "type": "rows"
    }
  },
  "wdvs-rechner": {
    "boardLengthMm": { "default": 1000, "type": "number", "optional": true },
    "boardWidthMm": { "default": 500, "type": "number", "optional": true },
    "boardsPerPack": { "default": 0, "type": "number", "optional": true },
    "openingsAreaM2": { "default": 0, "type": "number", "optional": true },
    "boardWastePercent": { "default": 5, "type": "number", "optional": true },
    "meshAllowancePercent": { "default": 15, "type": "number", "optional": true },
    "compareInsulation": { "default": false, "type": "boolean", "optional": true },
    "comparisonThicknessMm": { "default": 180, "type": "number", "optional": true },
    "comparisonLambda": { "default": 0.035, "type": "number", "optional": true },
    "lambdaOverride": { "default": 0, "type": "number", "optional": true },
    "adhesiveRateOverride": { "default": 0, "type": "number", "optional": true },
    "reinforcementRateOverride": { "default": 0, "type": "number", "optional": true },
    "flaeche": {
      "default": 120,
      "type": "number"
    },
    "dicke": {
      "default": 140,
      "type": "number"
    },
    "system": {
      "default": "weber_a200",
      "type": "string",
      "enum": [
        "weber_a100",
        "weber_a200",
        "weber_plus_ultra",
        "weber_mineral",
        "sto_classic",
        "sto_mineral"
      ]
    },
    "duebel": {
      "default": 8,
      "type": "number"
    },
    "viewHeight": {
      "default": 3,
      "type": "number"
    },
    "sockelLength": {
      "default": 0,
      "type": "number"
    },
    "cornerLength": {
      "default": 0,
      "type": "number"
    }
  },
  "trockenbau-rechner": {
    "openingsAreaM2": { "default": 0, "type": "number", "optional": true },
    "reservePercent": { "default": 5, "type": "number", "optional": true },
    "plateLengthM": { "default": 2.5, "type": "number", "optional": true },
    "fillerRateOverride": { "default": 0, "type": "number", "optional": true },
    "flaeche": {
      "default": 20,
      "type": "number"
    },
    "hoehe": {
      "default": 2.6,
      "type": "number"
    },
    "klasse": {
      "default": "w111",
      "type": "string",
      "enum": [
        "w111",
        "w112",
        "w113",
        "w118",
        "lining1",
        "lining2"
      ]
    },
    "profil": {
      "default": "75",
      "type": "string",
      "enum": [
        "50",
        "75",
        "100"
      ]
    },
    "withMW": {
      "default": true,
      "type": "boolean"
    }
  },
  "fliesen-rechner": {
    "tileWidthCm": { "default": 30, "type": "number", "optional": true },
    "tileLengthCm": { "default": 60, "type": "number", "optional": true },
    "useCustomWaste": { "default": false, "type": "boolean", "optional": true },
    "customWastePercent": { "default": 8, "type": "number", "optional": true },
    "tilesPerBox": { "default": 0, "type": "number", "optional": true },
    "wetAreaM2": { "default": 0, "type": "number", "optional": true },
    "bandLengthM": { "default": 0, "type": "number", "optional": true },
    "flaeche": {
      "default": 20,
      "type": "number"
    },
    "areaMode": {
      "default": "net",
      "type": "string",
      "enum": [
        "net",
        "gross-minus-deduction"
      ],
      "optional": true
    },
    "grossAreaM2": {
      "default": 0,
      "type": "number",
      "optional": true
    },
    "deductionAreaM2": {
      "default": 0,
      "type": "number",
      "optional": true
    },
    "bereich": {
      "default": "boden",
      "type": "string",
      "enum": [
        "boden",
        "wand",
        "wand_bad"
      ]
    },
    "formatKey": {
      "default": "30x60",
      "type": "string",
      "enum": [
        "15x15",
        "20x20",
        "30x30",
        "30x60",
        "60x60",
        "60x120",
        "75x75",
        "80x80",
        "90x90",
        "120x120",
        "custom"
      ]
    },
    "musterKey": {
      "default": "halb",
      "type": "string",
      "enum": [
        "raster",
        "halb",
        "drittel",
        "diagonal",
        "fischgrat"
      ]
    },
    "fugentiefe": {
      "default": 6,
      "type": "number"
    },
    "fugenbreite": {
      "default": 3,
      "type": "number"
    },
    "kleberKey": {
      "default": "codex_rx8",
      "type": "string",
      "enum": [
        "codex_cx1",
        "codex_cx7",
        "codex_rx6",
        "codex_rx8",
        "mapei_keraflex",
        "mapei_kerabond_s2",
        "sopro_no1",
        "sopro_varioflex",
        "sopro_megaflex",
        "sopro_fkm",
        "pci_nanoflott",
        "pci_flexmoertel",
        "kerakoll_h40",
        "schomburg_asoflex"
      ]
    },
    "fugenKey": {
      "default": "neutral",
      "type": "string",
      "enum": [
        "neutral",
        "codex_x_tec",
        "codex_fg500s",
        "codex_fg340",
        "mapei_ultracolor",
        "mapei_kerapoxy",
        "sopro_df10",
        "sopro_meisterfuge",
        "sopro_perlfuge",
        "pci_nanofug",
        "pci_durafug",
        "kerakoll_fugabella"
      ]
    },
    "siliconeLength": { "default": 0, "type": "number", "optional": true },
    "siliconeWidth": { "default": 5, "type": "number", "optional": true },
    "siliconeDepth": { "default": 5, "type": "number", "optional": true },
    "sockelLfm": {
      "default": 0,
      "type": "number"
    },
    "withAbdichtung": {
      "default": false,
      "type": "boolean"
    },
    "withGrundierung": {
      "default": true,
      "type": "boolean"
    },
    "planLength": {
      "default": 5,
      "type": "number"
    },
    "tileThickness": {
      "default": 10,
      "type": "number"
    },
    "kleberRate": {
      "default": 3.2,
      "type": "number"
    }
  },
  "fliesen-schnittplan": {
    "estimatedRoomDimensions": { "default": false, "type": "boolean", "optional": true },
    "roomDimensionsPreviouslyChecked": { "default": false, "type": "boolean", "optional": true },
    "customTileW": { "default": 30, "type": "number", "optional": true },
    "customTileH": { "default": 60, "type": "number", "optional": true },
    "rotateTiles": { "default": false, "type": "boolean", "optional": true },
    "narrowCutPercent": { "default": 25, "type": "number", "optional": true },
    "tilesPerBox": { "default": 0, "type": "number", "optional": true },
    "roomW": {
      "default": 400,
      "type": "number"
    },
    "roomH": {
      "default": 300,
      "type": "number"
    },
    "formatKey": {
      "default": "60x120",
      "type": "string",
      "enum": [
        "30x30",
        "30x60",
        "60x60",
        "60x120",
        "80x80",
        "75x150",
        "90x90",
        "120x120",
        "60x300",
        "150x300",
        "custom"
      ]
    },
    "musterKey": {
      "default": "halb",
      "type": "string",
      "enum": [
        "raster",
        "halb",
        "drittel"
      ]
    },
    "anlauf": {
      "default": "linksunten",
      "type": "string",
      "enum": [
        "linksunten",
        "mitte"
      ]
    },
    "fugenbreite": {
      "default": 2,
      "type": "number"
    },
    "reserveProzent": {
      "default": 10,
      "type": "number"
    },
    "tileThickness": {
      "default": 10,
      "type": "number"
    }
  }
};
