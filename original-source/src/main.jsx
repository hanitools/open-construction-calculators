import { cloneElement, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { PUBLIC_CALCULATORS } from './lib/public-calculators.mjs';
import { normalizeWorkspaceProject } from './lib/calculators/workspace-project.mjs';
import { readCalculatorHandoff, saveLocalProject, loadLocalProject, clearLocalProject } from './lib/calculators/public-handoff.mjs';
import './style.css';
import { publicHref, publicRoute } from './lib/site-navigation.mjs';

const clients = {
  flachdach: () => import('./app/gefaelleplan-rechner/client.jsx'),
  steildach: () => import('./app/steildach-rechner/client.jsx'),
  'fenster-tueren': () => import('./app/fenster-rechner/client.jsx'),
  wdvs: () => import('./app/wdvs-rechner/client.jsx'),
  trockenbau: () => import('./app/trockenbau-rechner/client.jsx'),
  fliesen: () => import('./app/fliesen-rechner/client.jsx'),
  'fliesen-schnittplan': () => import('./app/fliesen-schnittplan/client.jsx'),
};

const headingProps = { id: 'seiteninhalt', tabIndex: -1 };
const reasons = {
  fliesen: 'fliesen-schnittplan',
  'fliesen-schnittplan': 'fliesen',
};
const applicationPaths = new Set(['/', '/bedarfsrechner', ...PUBLIC_CALCULATORS.map(item => item.path)]);

function Header() {
  return <header className="site-header calculator-no-print">
    <a className="brand" href={publicHref("/")}>HaniTools Bedarfsrechner</a>
    <a href={publicHref("/#rechnerauswahl")}>Alle Originalrechner</a>{import.meta.env?.VITE_PAGES_MODE === '1' && <a href="./index.html">Weitere Rechner</a>}
  </header>;
}

function Overview() {
  return <main className="overview">
    <h1>Bedarfsrechner fürs Handwerk</h1>
    <p>Maße eingeben, Mengen prüfen und die Berechnung lokal sichern.</p>
    <nav id="rechnerauswahl" aria-label="Rechnerauswahl">
      {PUBLIC_CALCULATORS.map(calculator => (
        <a key={calculator.slug} href={publicHref(calculator.path)}>
          <h2>{calculator.name}</h2>
          <p>{calculator.description}</p>
          <span aria-hidden="true">→</span>
        </a>
      ))}
    </nav>
  </main>;
}

function restoreInitial(slug) {
  const hash = window.location.hash;
  const previous = window.history.state?.calculator;
  try {
    if (hash.startsWith('#entwurf=')) {
      const fragment = new URLSearchParams(hash.slice(1));
      const project = readCalculatorHandoff({ slug, id: fragment.get('entwurf') });
      return project
        ? { project, message: 'Eingaben übernommen.', showResult: fragment.get('ansicht') === 'ergebnis' }
        : { message: 'Der übergebene Entwurf ist abgelaufen oder nicht vorhanden.' };
    }
    if (previous?.slug === slug) return { project: normalizeWorkspaceProject(slug, previous.project) };
  } catch {
    return {};
  }
  return {};
}

function Calculator({ calculator, children }) {
  const { slug } = calculator;
  const [restored, setRestored] = useState(() => restoreInitial(slug));
  const [revision, setRevision] = useState(0);
  const [project, setProject] = useState(null);
  const [message, setMessage] = useState('');
  const receiveProject = useCallback(value => setProject(value), []);
  const companion = PUBLIC_CALCULATORS.find(item => item.slug === reasons[slug]);
  const page = useRef(null);

  useLayoutEffect(() => {
    if (window.location.hash.startsWith('#entwurf=')) {
      window.history.replaceState(restored.project ? { calculator: { slug, project: restored.project } } : {}, '', window.location.pathname + window.location.search);
    }
  }, [restored.project, slug]);

  useEffect(() => {
    if (!restored.showResult) return;
    const heading = page.current?.querySelector('[data-calculator-result] h2');
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: 'start' });
  }, [restored.showResult]);

  function remember(event) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const link = event.target.closest?.('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const url = new URL(link.href, window.location.href);
    if (project && url.origin === location.origin && applicationPaths.has(publicRoute(url)) &&
        publicRoute(url) !== publicRoute(location)) {
      window.history.replaceState({ calculator: { slug, project } }, '');
    }
  }

  function local(action) {
    try {
      if (action === 'save') {
        saveLocalProject(localStorage, slug, project);
        setMessage('Berechnung auf diesem Gerät gespeichert.');
      } else if (action === 'load') {
        const value = loadLocalProject(localStorage, slug);
        if (!value) {
          setMessage('Auf diesem Gerät ist für diesen Rechner kein Entwurf gespeichert.');
          return;
        }
        setRestored({ project: value });
        setRevision(value => value + 1);
        setMessage('Gespeicherte Eingaben geladen.');
      } else {
        clearLocalProject(localStorage, slug);
        setMessage('Der gespeicherte Entwurf wurde entfernt.');
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Lokaler Speicher nicht verfügbar.');
    }
  }

  return <div ref={page} className="calculator-shell" onClickCapture={remember}>
    <nav className="calculator-nav calculator-no-print" aria-label="Rechner-Navigation">
      {companion && <a href={publicHref(companion.path)}>{companion.name} →</a>}
      <a href="#berechnung-speichern">Berechnung lokal speichern oder laden ↓</a>
    </nav>
    {restored.message && !revision && <p className="calculator-nav calculator-no-print" role="status">{restored.message}</p>}
    {cloneElement(children, { key: revision, initialProject: restored.project, onProjectChange: receiveProject, headingProps })}
    <section id="berechnung-speichern" className="local-project calculator-no-print">
      <h2>Berechnung auf diesem Gerät</h2>
      <p>Der Entwurf bleibt in diesem Browser. Für eine übertragbare Kopie nutze „Projektdatei sichern“.</p>
      <div>
        <button type="button" disabled={!project} onClick={() => local('save')}>Lokal speichern</button>
        <button type="button" onClick={() => local('load')}>Lokalen Entwurf laden</button>
        <button type="button" onClick={() => local('clear')}>Lokalen Entwurf entfernen</button>
      </div>
      <p role="status">{message}</p>
    </section>
  </div>;
}

const current = PUBLIC_CALCULATORS.find(item => item.path === publicRoute(location));
const root = createRoot(document.getElementById('root'));
if (current) {
  document.title = current.title;
  clients[current.slug]().then(({ default: Client }) => {
    root.render(<><Header /><Calculator calculator={current}><Client /></Calculator></>);
  }).catch(() => {
    root.render(<><Header /><main className="overview"><h1>Rechner konnte nicht geladen werden</h1><a href={publicHref("/")}>Zur Rechnerauswahl</a></main></>);
  });
} else {
  root.render(<><Header /><Overview /></>);
}
