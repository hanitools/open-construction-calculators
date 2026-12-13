export default function MarkenDisclaimer({ marken = [], quellen = [], datenStand = "Mai 2026" }) {
  return (
    <section style={{
      marginTop: 32, padding: 20, background: "#f8fafc",
      border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 12, color: "#475569", lineHeight: 1.6,
    }}>
      <h3 style={{ fontSize: 13, margin: "0 0 8px", color: "#0f172a", fontWeight: 700 }}>
        Planungshinweise und Quellen
      </h3>
      <p style={{ margin: "0 0 8px" }}>
        <b>Marken:</b> {marken.map((m, i) => (
          <span key={m}>
            <b>{m}</b>
            {i < marken.length - 1 ? ", " : ""}
          </span>
        ))} sind Bezeichnungen der jeweiligen Rechteinhaber.
        Hani Tools ist <b>nicht mit diesen Unternehmen verbunden</b>, wird von ihnen weder gesponsert
        noch lizenziert. Die Marken bezeichnen die jeweiligen Produkte und Systeme.
      </p>
      <p style={{ margin: "0 0 8px" }}>
        <b>Datenstand:</b> {datenStand}. Die Rechenwerte sind einzelne technische Angaben oder gekennzeichnete Schätzwerte.
        {quellen.length > 0 && (
          <> Quellen: {quellen.map((q, i) => (
            <span key={q.href}>
              <a href={q.href} target="_blank" rel="noopener noreferrer nofollow" style={{ alignItems: "center", color: "#0c4a6e", display: "inline-flex", minHeight: 44 }}>{q.label}</a>
              {i < quellen.length - 1 ? ", " : ""}
            </span>
          ))}.</>
        )}
      </p>
      <p style={{ margin: 0 }}>
        <b>Gewähr:</b> Alle Berechnungen sind Mengenschätzungen ohne Gewähr.
        Für verbindliche Verlegepläne und Mengen wenden Sie sich an den jeweiligen Hersteller oder
        Ihren Baustoffhandel. Kontrollieren Sie den Bedarf anhand Ihrer Projektmaße und der aktuellen Produktunterlagen.
      </p>
    </section>
  );
}
