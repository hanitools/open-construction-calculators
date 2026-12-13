import { publicHref } from '@/lib/site-navigation.mjs';
import { PUBLIC_CALCULATORS, PUBLIC_CALCULATOR_PICKER_HREF } from '@/lib/public-calculators.mjs';

const icons = {
  "/gefaelleplan-rechner": "🏢",
  "/steildach-rechner": "🏠",
  "/fenster-rechner": "🪟",
  "/trockenbau-rechner": "🧱",
  "/wdvs-rechner": "🎨",
  "/fliesen-rechner": "🟦",
  "/fliesen-schnittplan": "🧩",
};

const overview = {
  href: PUBLIC_CALCULATOR_PICKER_HREF,
  emoji: "📋",
  linkTitle: "Alle 7 Rechner",
  purpose: "Zur Schnellauswahl",
};

export default function AndereRechner({ exclude, companionNavigation }) {
  const items = PUBLIC_CALCULATORS
    .filter(calculator => calculator.path !== "/" + exclude)
    .map(({ path, linkCopy }) => ({ href: path, emoji: icons[path], ...linkCopy }))
    .concat(overview);
  return (
    <section className="calculator-no-print" style={{ marginTop: 24, padding: 20, background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8 }}>
      <h3 style={{ fontSize: 15, marginTop: 0, color: "#0f172a" }}>Auch nützlich für Bau-Handwerker:</h3>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 10 }}>
        {items.map(t => (
          <a key={t.href} href={publicHref(t.href)} onClick={companionNavigation?.href === t.href ? companionNavigation.onClick : undefined} style={{
            display: "block", padding: 12, background: "#f8fafc",
            border: "1px solid #e2e8f0", borderRadius: 6, textDecoration: "none", color: "inherit",
          }}>
            <div aria-hidden="true" style={{ fontSize: 22, marginBottom: 4 }}>{t.emoji}</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#0c4a6e" }}>{t.linkTitle}</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{t.purpose}</div>
          </a>
        ))}
      </div>
    </section>
  );
}
