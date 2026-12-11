import type { ReactNode } from 'react';
import { formatAmount, formatDate } from '../lib/format';
import type { Analysis } from '../lib/schema';

const EMPTY = <small>brak w dokumencie</small>;
const PAGES: Record<string, string> = { one: 'strona', few: 'strony' };

// Renders items as a <ul>, or the empty marker when there are none.
function list<T>(items: T[], render: (item: T) => ReactNode) {
  if (items.length === 0) return EMPTY;
  return (
    <ul>
      {items.map((item, i) => (
        <li key={i}>{render(item)}</li>
      ))}
    </ul>
  );
}

function download(json: string, fileName: string) {
  const url = URL.createObjectURL(
    new Blob([json], { type: 'application/json' }),
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName.replace(/\.pdf$/i, '') + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url));
}

export function ResultView({ result }: { result: Analysis }) {
  const { document: doc } = result;
  const json = JSON.stringify(result, null, 2);
  const pages =
    PAGES[new Intl.PluralRules('pl-PL').select(doc.pages)] ?? 'stron';
  const type = doc.type.charAt(0).toUpperCase() + doc.type.slice(1);
  const joined = (items: string[]) => (items.length ? items.join(', ') : EMPTY);

  return (
    <main className="container split">
      <section>
        <small>
          {doc.fileName}, {doc.pages} {pages}
        </small>
        <h1>{doc.title}</h1>
        <p>{result.summary}</p>
        <table>
          <tbody>
            <tr>
              <th scope="row">Typ i data</th>
              <td>
                {type}, {doc.date ? formatDate(doc.date) : 'brak daty'}
              </td>
            </tr>
            <tr>
              <th scope="row">Najważniejsze</th>
              <td>{list(result.keyPoints, (p) => p)}</td>
            </tr>
            <tr>
              <th scope="row">Kwoty</th>
              <td>
                {list(result.amounts, (a) => (
                  <>
                    {formatAmount(a.value, a.currency)}{' '}
                    <small>{a.context}</small>
                  </>
                ))}
              </td>
            </tr>
            <tr>
              <th scope="row">Terminy</th>
              <td>
                {list(result.dates, (d) => (
                  <>
                    {formatDate(d.date)} <small>{d.context}</small>
                  </>
                ))}
              </td>
            </tr>
            <tr>
              <th scope="row">Strony</th>
              <td>{joined(result.entities.organizations)}</td>
            </tr>
            <tr>
              <th scope="row">Osoby</th>
              <td>{joined(result.entities.people)}</td>
            </tr>
            <tr>
              <th scope="row">Słowa kluczowe</th>
              <td>{joined(result.keywords)}</td>
            </tr>
          </tbody>
        </table>
      </section>
      <section className="code">
        <small>wynik.json</small>
        <button type="button" onClick={() => download(json, doc.fileName)}>
          Pobierz JSON
        </button>
        <pre>
          <code>{json}</code>
        </pre>
      </section>
    </main>
  );
}
