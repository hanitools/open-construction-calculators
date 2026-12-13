import { useId } from "react";
import { within } from "@/lib/calculators/tile-layout.mjs";

const number = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 3 });

export default function CalculatorNumberField({ label, value, onChange, min, max, error, ...rest }) {
  const message = error || (!within(value, min, max)
    ? `Bitte einen Wert von ${number.format(min)}–${number.format(max)} eingeben.`
    : undefined);
  const errorId = useId();
  return (
    <div style={{ marginBottom: 12 }}>
      <label style={{ display: "block" }}>
        <span style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>{label}</span>
        <input type="number" inputMode="decimal" value={value} min={min} max={max}
          onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
          {...rest} aria-invalid={message ? true : undefined} aria-describedby={message ? errorId : undefined}
          style={{ width: "100%", padding: "8px 10px", border: `1px solid ${message ? "#b91c1c" : "#cbd5e1"}`, borderRadius: 6, fontSize: 15 }} />
      </label>
      {message && <p id={errorId} style={{ margin: "4px 0 0", color: "#991b1b", fontSize: 13 }}>{message}</p>}
    </div>
  );
}
