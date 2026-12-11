import { useState } from 'react';
import { clearHistory, readHistory } from '../lib/history';
import type { Analysis } from '../lib/schema';

const savedAt = (iso: string) =>
  new Date(iso).toLocaleString('pl-PL', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

export function History({ onOpen }: { onOpen: (result: Analysis) => void }) {
  const [items, setItems] = useState(readHistory);
  if (items.length === 0) return null;

  return (
    <section className="history">
      <h2>Ostatnie analizy</h2>
      <ul>
        {items.map(({ savedAt: at, result }) => (
          <li key={at}>
            <button
              type="button"
              className="outline secondary"
              onClick={() => onOpen(result)}
            >
              <strong>{result.document.title}</strong>
              <br />
              <small>
                {result.document.fileName} · {savedAt(at)}
              </small>
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="outline secondary"
        onClick={() => {
          clearHistory();
          setItems([]);
        }}
      >
        Wyczyść historię
      </button>
      <p>
        <small>Historia jest zapisana tylko w tej przeglądarce.</small>
      </p>
    </section>
  );
}
