# Sicherheits- und Funktionsprüfung

Prüfstand 13.12.2026. Der Codex-Security-Scan prüfte den Ausgangsstand. Der behobene Lieferstand wurde anschließend mit Unit- und Browsertests nachgeprüft.

## Sicherheitsprüfung

- Unabhängige Offline-Prüfung von Dateiimport, Browserablage, Renderpfaden, CSV-, SVG-, DXF-Exporten und Größenbegrenzungen. Gelesene Projekte werden begrenzt und anhand bekannter Felder validiert. Temporäre Übergaben prüfen Kennung und Alter.
- Die Fenster-CSV-Ausgabe des Ausgangsstands konnte Projekttext an Tabellenkalkulationen als Formel weiterreichen. Der Liefercode neutralisiert solche Textzellen an der CSV-Grenze. Die Projektdatei bleibt unverändert. Geprüft wurde der tatsächlich heruntergeladene CSV-Inhalt. Einzelne Tabellenprogramme und deren Exportverhalten wurden nicht separat getestet.
- Quellcode, Build-Konfiguration und Archivinhalt wurden auf Zugangsdaten, private Einbindungen und versehentlich enthaltene Dateien geprüft. Im Chromium-Test verursachten Rechneraufrufe und Betriebsfunktionen keine Fremdrequests. Herstellerlinks öffnen die jeweilige externe Seite nur auf Klick.
- Das Lockfile verweist für alle 45 Paketversionen auf die öffentliche npm-Registry. Lizenzmetadaten und Tarball-Integritäten wurden mit der Registry abgeglichen. Der npm-Advisory-Abgleich meldete 0 bekannte Schwachstellen. Die Fremdpakete erhielten keinen vollständigen manuellen Quellcodeaudit.

## Funktionsprüfung

Unit-Tests prüfen die Mengenlogik, Dachgeometrie, Dämmvarianten, JSON-Projektformate, lokale Speicherung und CSV-Ausgabe. Im Chromium bei 390 und 1440 Pixeln liefen alle sieben Rechner. Geprüft wurden Beispiele, JSON-Export und -Import, Druckaktion und die vorhandenen CAD-Downloads. Dazu kamen die detaillierte Dachplanung mit 3D-DXF, SVG und PDF-Druck, der Fenster-CSV-Export, das lokale Laden eines Entwurfs sowie die Übergabe zwischen Fliesenbedarf und Schnittplan in beide Richtungen. Die Tests verwendeten synthetische Eingaben.
