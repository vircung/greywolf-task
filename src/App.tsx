import { useState } from 'react';
import { analyze } from './api/analyze';
import { ResultView } from './components/ResultView';
import { UploadZone } from './components/UploadZone';
import { AppError, MESSAGES } from './lib/errors';
import { validateFile } from './lib/file';
import { extractText } from './lib/pdf';
import type { Analysis } from './lib/schema';

type State =
  | { kind: 'empty' }
  | { kind: 'loading' }
  | { kind: 'result'; result: Analysis }
  | { kind: 'error'; message: string; file?: File };

export function App() {
  const [state, setState] = useState<State>({ kind: 'empty' });

  async function run(file: File) {
    const invalid = validateFile(file);
    if (invalid) return setState({ kind: 'error', message: invalid.message });
    setState({ kind: 'loading' });
    try {
      const { text, pages } = await extractText(file);
      const result = await analyze({
        text,
        fileName: file.name.slice(0, 255),
        pages,
      });
      setState({ kind: 'result', result });
    } catch (e) {
      const message = e instanceof AppError ? e.message : MESSAGES.network;
      setState({ kind: 'error', message, file });
    }
  }

  const retryFile = state.kind === 'error' ? state.file : undefined;

  return (
    <>
      <header className="container-fluid">
        <strong>PDF Insight</strong>
        {(state.kind === 'result' || state.kind === 'error') && (
          <button
            type="button"
            className="outline secondary"
            onClick={() => setState({ kind: 'empty' })}
          >
            Nowy plik
          </button>
        )}
      </header>
      {state.kind === 'empty' && <UploadZone onFile={run} />}
      {state.kind === 'loading' && (
        <main className="container">
          <article aria-busy="true">Analizuję dokument…</article>
        </main>
      )}
      {state.kind === 'error' && (
        <main className="container">
          <article role="alert">
            <p>{state.message}</p>
            {retryFile && (
              <button type="button" onClick={() => run(retryFile)}>
                Spróbuj ponownie
              </button>
            )}
          </article>
        </main>
      )}
      {state.kind === 'result' && <ResultView result={state.result} />}
    </>
  );
}
