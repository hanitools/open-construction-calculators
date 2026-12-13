import { publicHref } from '@/lib/site-navigation.mjs';
import { useEffect, useRef } from 'react';
import styles from './CalculatorMetrics.module.css';

export default function CalculatorMetrics({ title, metrics, note, relatedLink, editHref }) {
  const transferError = relatedLink?.error;
  const errorMessage = useRef(null);
  useEffect(() => {
    if (transferError) errorMessage.current?.focus();
  }, [transferError]);

  return (
    <section className={styles.panel} aria-label={title} data-calculator-result>
      <h2 tabIndex={-1}>{title}</h2>
      {editHref && <a className={`calculator-no-print ${styles.edit}`} href={editHref}>
        Eingaben bearbeiten
      </a>}
      <dl className={styles.grid}>
        {metrics.map(({ label, value, detail }) => (
          <div className={styles.metric} key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
            {detail && <dd className={styles.detail}>{detail}</dd>}
          </div>
        ))}
      </dl>
      {note && <p className={styles.note}>{note}</p>}
      {relatedLink && <a className={`calculator-no-print ${styles.related}`} href={publicHref(relatedLink.href)} onClick={relatedLink.onClick}>
        <span>{relatedLink.label}</span><span aria-hidden="true">→</span>
      </a>}
      {relatedLink?.note && <p className={`calculator-no-print ${styles.note}`}>{relatedLink.note}</p>}
      {transferError && <div className={`calculator-no-print ${styles.transferError}`}>
        <p ref={errorMessage} tabIndex={-1} role="alert">{transferError}</p>
        <a className={styles.edit} href={publicHref(relatedLink.href)}>Ohne Übernahme öffnen</a>
      </div>}
    </section>
  );
}
