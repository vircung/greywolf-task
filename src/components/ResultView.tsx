import { useEffect, useRef } from 'react';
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

const jsonName = (fileName: string) =>
  fileName.replace(/\.pdf$/i, '') + '.json';

function download(json: string, fileName: string) {
  const url = URL.createObjectURL(
    new Blob([json], { type: 'application/json' }),
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = jsonName(fileName);
  a.click();
  setTimeout(() => URL.revokeObjectURL(url));
}

export function ResultView({ result }: { result: Analysis }) {
  const { document: doc } = result;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const json = JSON.stringify(result, null, 2);
  const pages =
    PAGES[new Intl.PluralRules('pl-PL').select(doc.pages)] ?? 'stron';
  const type = doc.type.charAt(0).toUpperCase() + doc.type.slice(1);
  const joined = (items: string[]) => (items.length ? items.join(', ') : EMPTY);

  return (
    <main className="container">
      <h1 ref={heading} tabIndex={-1}>
        {doc.title}
      </h1>
      <div className="bar">
        <small>
          {doc.fileName}, {doc.pages} {pages}
        </small>
        <button type="button" onClick={() => download(json, doc.fileName)}>
          Pobierz JSON
        </button>
      </div>
      <div className="split">
        <section>
          <p>{result.summary}</p>
          <table>
            <tbody>
              <tr>
                <th scope="row">Typ i data</th>
                <td>
                  {type},{' '}
                  {doc.date ? (
                    <strong className="num">{formatDate(doc.date)}</strong>
                  ) : (
                    EMPTY
                  )}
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
                      <strong className="num">
                        {formatAmount(a.value, a.currency)}
                      </strong>{' '}
                      <small>{a.context}</small>
                    </>
                  ))}
                </td>
              </tr>
              <tr>
                <th scope="row">Daty</th>
                <td>
                  {list(result.dates, (d) => (
                    <>
                      <strong className="num">{formatDate(d.date)}</strong>{' '}
                      <small>{d.context}</small>
                    </>
                  ))}
                </td>
              </tr>
              <tr>
                <th scope="row">Podmioty</th>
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
          <small>{jsonName(doc.fileName)}</small>
          {/* tabIndex: the capped, scrollable block must be scrollable by keyboard */}
          <pre tabIndex={0} aria-label="Wynik w formacie JSON">
            <code>{json}</code>
          </pre>
        </section>
      </div>
    </main>
  );
}
