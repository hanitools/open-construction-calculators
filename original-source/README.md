# HaniTools Bedarfsrechner

Sieben statische Browserrechner aus der öffentlichen HaniTools-Rechnerübersicht. Die Berechnungen und Exporte laufen lokal. Eine Internetverbindung ist nur für die Erstinstallation und für bewusst geöffnete Herstellerlinks erforderlich.

## Lokal starten

Mit Node.js 22 ab 22.12 und npm im entpackten Projektordner:

```sh
npm ci --ignore-scripts
npm run dev
```

Der lokale Rechner startet auf [127.0.0.1:5173](http://127.0.0.1:5173). Die Installation verwendet die festgeschriebenen Paketversionen.

```sh
npm test
npm run build
npm run preview
```

Die Vorschau läuft auf [127.0.0.1:4173](http://127.0.0.1:4173). Der Build in `dist/` enthält statische Seiten und kann von der Wurzel eines HTTP-Servers ausgeliefert werden, zum Beispiel mit `python3 -m http.server 8080 --bind 127.0.0.1 --directory dist`. Die sieben direkten URL-Pfade funktionieren auch auf einem statischen Server.

## Rechner

| Rechner | Enthaltene Funktionen |
| --- | --- |
| Flachdach-Gefälleplan | Schnellrechner, Dachreiter, Wärmedämmung, Rechteck- und L-Dach, Ablaufpositionen, Höhen, Schnitte, 3D, SVG und DXF |
| Steildach | Dachfläche aus Maßen oder direkter Eingabe, Öffnungsabzug, Ziegel, Lattung, First, Zubehör und Schichten, Ansichten, SVG und DXF |
| Trockenbau W111–W118 | Wandaufbauten, Öffnungen, Platten, Profile, Dämmung, Fugenfüllung und Reserve, Ansichten, SVG und DXF |
| WDVS | Fassadenfläche, Öffnungen, Dämmplatten, Putz und Zubehör, Dämmvarianten, Ansichten, SVG und DXF |
| Fenster und Türen | Elementliste, Rahmenumfang, Montagebedarf, Ansichten, CSV, SVG und DXF |
| Fliesenbedarf | Flächenansatz, Formate, Verschnitt, Kartons, Kleber, Fugen, Silikon und Abdichtung, Ansichten, SVG und DXF |
| Fliesen-Schnittplan | Raster, Halb- und Drittelverband, Randstücke, Zuschnittliste, Projektübergabe zum Fliesenbedarf, Ansichten, SVG und DXF |

Alle Rechner bieten Beispieldaten, Projektdateien zum Speichern und Laden sowie die Druckausgabe mit „Als PDF speichern“ im Browser. Der lokale Speicherbereich bewahrt auf Wunsch einen Entwurf je Rechner und Browser auf. Fliesenbedarf und Schnittplan übergeben die passenden Eingaben innerhalb der lokalen Anwendung. Die temporären Übergaben bleiben im Browserspeicher höchstens 24 Stunden nutzbar. Projektdateien bleiben der übertragbare Weg.

Die Werte sind eine Mengenschätzung für die Vorplanung. Produktdatenblätter und Ausführungsdetails müssen zum jeweiligen Projekt passen.

## Lizenz und Prüfung

Der Rechnerquellcode steht unter der [MIT-Lizenz](LICENSE). Browser-Bibliotheken und Herstellerbezeichnungen sind in den [Drittlizenzen](docs/BROWSER-LIZENZEN.md), der [Abhängigkeitsliste](docs/ABHAENGIGKEITEN.md) und unter [Herstellerdaten und Rechte](docs/HERSTELLERDATEN.md) dokumentiert. Die [Sicherheitsprüfung](docs/SICHERHEIT.md) enthält den Prüfumfang und das Ergebnis.

## GitHub Pages

`npm run build:pages` builds a static single-entry version for a GitHub project subpath. Copy every top-level file from `dist/` to the Pages folder and rename the generated `index.html` to `original.html`. Copy `dist/.vite/license.md` to `BROWSER-LIZENZEN.md`. Links for the seven calculators use a query route in this build. The default standalone build keeps all original URL paths. Calculations and exports are unchanged.

## Trockenbau-Erweiterung

Die W111-Trennwand ist die Voreinstellung für neue Projekte. Freistehende Vorsatzschalen können ein- oder zweilagig mit nur einer beplankten Wandseite geschätzt werden. Gespeicherte W112- und andere bestehende Projekte behalten ihre Auswahl. Für Vorsatzschalen wird kein geprüfter Herstelleraufbau oder Spachtelverbrauch behauptet.

WDVS: Das Plattenformat und der optionale Paketinhalt können individuell eingegeben werden. Stück- und Paketmengen werden aus der Nettofläche einschließlich Reserve berechnet, ohne eine herstellerspezifische Verpackung zu unterstellen.
