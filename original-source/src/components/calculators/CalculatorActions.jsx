import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useCalculatorValues } from './CalculatorWorkbench';
import './CalculatorActions.css';

const ControlsReady = createContext(null);
const actionPrompt = '1 · Beispiel wählen oder eigene Maße eingeben';

export function CalculatorControls({ publicPage, children }) {
  const [ready, setReady] = useState(!publicPage);
  useEffect(() => { if (publicPage) setReady(true); }, [publicPage]);

  if (!publicPage) return children;

  return (
    <ControlsReady.Provider value={ready}>
      <fieldset className="calculator-controls" disabled={!ready} style={{ display: 'contents' }}>
        {children}
      </fieldset>
    </ControlsReady.Provider>
  );
}

function focusResult(actions, resultSelector) {
  const heading = actions?.closest('.calculator-page')?.querySelector(resultSelector)?.querySelector('h2');
  if (!heading) return;
  heading.focus({ preventScroll: true });
  heading.scrollIntoView({ block: 'start' });
}

export default function CalculatorActions({ examples = [], onExample, onPrint, printOptions, valid = true, inputVersion, publicResultShortcut = false, resultSelector = '[data-calculator-result]' }) {
  const ready = useContext(ControlsReady);
  const showResultShortcut = ready === true || publicResultShortcut;
  const actions = useRef(null);
  const [selection, setSelection] = useState(null);
  const workbenchValues = useCalculatorValues();
  const currentInput = inputVersion ?? workbenchValues;
  const exampleInput = useRef(null);
  const selectedExample = selection && (!exampleInput.current ||
    exampleInput.current.selection !== selection || exampleInput.current.value === currentInput) ? selection : null;

  useLayoutEffect(() => {
    if (selection && exampleInput.current?.selection !== selection) {
      exampleInput.current = { selection, value: currentInput };
    }
  }, [selection, currentInput]);

  useEffect(() => {
    if (selection && window.matchMedia('(max-width: 767px)').matches) {
      focusResult(actions.current, resultSelector);
    }
  }, [selection, resultSelector]);

  function loadExample(example) {
    onExample?.(example.id);
    setSelection({ ...example });
  }

  return <>
    <section ref={actions} className="calculator-actions calculator-no-print" aria-label="Beispiele und Ausgabe">
      <div>
        {ready === null ? <span className="calculator-step">{actionPrompt}</span> : (
          <span className="calculator-step calculator-step-with-status">
            <span hidden={!ready}>{actionPrompt}</span>
            <span hidden={ready} role="status">Rechner wird geladen …</span>
          </span>
        )}
        <div className="calculator-example-buttons">
          {examples.map(example => <button key={example.id} type="button" aria-pressed={selectedExample?.id === example.id} onClick={() => loadExample(example)}>
            {selectedExample?.id === example.id && <span aria-hidden="true">✓ </span>}{example.label}
          </button>)}
        </div>
      </div>
      <span className="sr-only" role="status">{selectedExample ? `Beispiel geladen: ${selectedExample.label.replace(/^Beispiel: /, '')}` : ''}</span>
      <div className="calculator-output-buttons">
        {valid && (showResultShortcut || selection) && (
          <button type="button" className={showResultShortcut ? "calculator-result-button" : "calculator-result-button calculator-result-button-embedded"} onClick={() => focusResult(actions.current, resultSelector)}>
            Zum Ergebnis
          </button>
        )}
        {printOptions}
        <button type="button" className="calculator-print-button" disabled={!valid} onClick={onPrint || (() => window.print())}>Drucken / PDF</button>
      </div>
    </section>
    <footer className="calculator-print-footer">HaniTools Bedarfsrechner · Lokale Ausgabe zur Projektvorbereitung</footer>
  </>;
}
