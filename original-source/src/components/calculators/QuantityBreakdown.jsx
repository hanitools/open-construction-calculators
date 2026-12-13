import {useState} from 'react';

const fmt=n=>n.toLocaleString('de-DE',{maximumFractionDigits:4});

export default function QuantityBreakdown({positions}) {
  const [expanded,setExpanded]=useState(false);
  const rows=positions.filter(p=>!p.info&&p.quantityBreakdown);
  if(!rows.length)return null;
  return <section className="quantity-breakdown" aria-label="Mengen nachvollziehen">
    <div className="quantity-breakdown-intro"><h2>So entstehen die Mengen</h2>
    <p>Nettobedarf + Zuschlag/Reserve + Rundung = ausgewiesene Materialmenge. Der Rundungsüberschuss kommt zum eingeplanten Zuschlag hinzu; er ist kein garantierter Rest nach dem Einbau.</p></div>
    <button type="button" className="calculator-no-print" aria-expanded={expanded} aria-controls="quantity-breakdown-content" onClick={()=>setExpanded(v=>!v)}>{expanded?'Rechenschritte ausblenden':'Rechenschritte und Reserven anzeigen'}</button>
    <div id="quantity-breakdown-content" className="quantity-breakdown-content" hidden={!expanded}>
      {rows.map((p,i)=>{const q=p.quantityBreakdown;return <article key={i} aria-label={`Mengenerklärung: ${p.kat}`}>
        <h3>{p.kat} · {p.bez}</h3>
        <dl>
          <div><dt>Nettobedarf</dt><dd>{fmt(q.net)} {q.unit}</dd></div>
          <div><dt>{q.allowanceLabel||'Reserve'} ({fmt(q.reservePercent)} %)</dt><dd>+ {fmt(q.reserve)} {q.unit}</dd></div>
          <div><dt>{q.allowanceLabel&&q.allowanceLabel!=='Reserve'?'Bedarf mit Zuschlag':'Bedarf mit Reserve'}</dt><dd>{fmt(q.target)} {q.unit}</dd></div>
          <div><dt>{q.quantityLabel||'Gerundete Menge'}</dt><dd>{fmt(q.orderQuantity)} {q.orderUnit}</dd></div>
          <div><dt>Enthaltene Menge</dt><dd>{fmt(q.supplied)} {q.unit}</dd></div>
          <div><dt>Rundungsüberschuss</dt><dd>{fmt(q.roundingExtra)} {q.unit}</dd></div>
        </dl>
        <p>{q.basis}</p><p className="quantity-source"><strong>Ansatz:</strong> {q.source}</p>
      </article>;})}
    </div>
    <style>{`
      .quantity-breakdown{margin:24px 0;padding:18px;border:1px solid #c8dde2;border-radius:12px;background:#f6fafb;min-width:0}
      h2{font-size:20px;margin:0 0 10px}.quantity-breakdown-intro>p{font-size:14px;line-height:1.6;margin:0 0 12px}
      button{min-height:44px;max-width:100%;border:1px solid #9dbdc8;border-radius:8px;padding:10px 14px;background:white;color:#174b64;font-weight:700;cursor:pointer}
      button:focus-visible{outline:3px solid #d56e27;outline-offset:2px}
      .quantity-breakdown-content{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:16px}
      .quantity-breakdown-content[hidden]{display:none}
      article{padding:14px;border:1px solid #d6e1e6;border-radius:8px;background:white;overflow-wrap:anywhere;min-width:0;break-inside:avoid}
      h3{font-size:14px;line-height:1.5;margin:0 0 10px}dl{font-size:13px;margin:0}dl>div{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;padding:5px 0;border-bottom:1px solid #eef2f5}dt{color:#475569}dd{margin:0;text-align:right;font-weight:650}article p{font-size:12px;line-height:1.5;margin:10px 0 0}.quantity-source{color:#475569}
      @media(max-width:700px){.quantity-breakdown-content{grid-template-columns:minmax(0,1fr)}}
      @media print{.quantity-breakdown-intro{break-inside:avoid;break-after:avoid}.quantity-breakdown{padding:10px;background:white}.quantity-breakdown-content[hidden],.quantity-breakdown-content{display:grid!important;grid-template-columns:minmax(0,1fr);gap:10px}article{break-inside:avoid}h2{font-size:14pt}h3{font-size:10pt}dl{font-size:9pt}article p{font-size:8pt}}
    `}</style>
  </section>;
}
