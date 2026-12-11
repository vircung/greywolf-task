import { useEffect, useState } from 'react';
import { analyze } from './api/analyze';
import { ErrorView } from './components/ErrorView';
import { ResultView } from './components/ResultView';
import { UploadZone } from './components/UploadZone';
import { AppError, MESSAGES } from './lib/errors';
import { validateFile } from './lib/file';
import { addToHistory } from './lib/history';
import { extractText } from './lib/pdf';
import type { Analysis } from './lib/schema';

type State =
  | { kind: 'empty' }
  | { kind: 'loading'; fileName: string }
  | { kind: 'result'; result: Analysis }
  | { kind: 'error'; error: AppError; file?: File };

export function App() {
  const [state, setState] = useState<State>({ kind: 'empty' });
  const [started, setStarted] = useState(false); // true once the user has left the first screen

  // Without preventDefault the browser opens a PDF dropped outside the zone.
  useEffect(() => {
    const stop = (e: Event) => e.preventDefault();
    window.addEventListener('dragover', stop);
    window.addEventListener('drop', stop);
    return () => {
      window.removeEventListener('dragover', stop);
      window.removeEventListener('drop', stop);
    };
  }, []);

  async function run(file: File) {
    setStarted(true);
    const invalid = validateFile(file);
    if (invalid) return setState({ kind: 'error', error: invalid });
    setState({ kind: 'loading', fileName: file.name });
    try {
      const { text, pages } = await extractText(file);
      const result = await analyze({
        text,
        fileName: file.name.slice(0, 255),
        pages,
      });
      addToHistory(result);
      setState({ kind: 'result', result });
    } catch (e) {
      const error =
        e instanceof AppError ? e : new AppError(MESSAGES.network, true);
      setState({ kind: 'error', error, file });
    }
  }

  const open = (result: Analysis) => setState({ kind: 'result', result });
  const reset = () => setState({ kind: 'empty' });
  const retryFile =
    state.kind === 'error' && state.error.retryable ? state.file : undefined;

  return (
    <>
      <header className="container">
        <strong>PDF Insight</strong>
        {state.kind === 'result' && (
          <button type="button" className="outline secondary" onClick={reset}>
            Wybierz inny plik
          </button>
        )}
      </header>
      {state.kind === 'empty' && (
        <UploadZone onFile={run} onOpen={open} autoFocus={started} />
      )}
      {state.kind === 'loading' && (
        <main className="container narrow">
          <article>
            <p role="status">
              Analizujemy <em>{state.fileName}</em>… To zwykle trwa kilka
              sekund.
            </p>
            <progress />
          </article>
        </main>
      )}
      {state.kind === 'error' && (
        <ErrorView
          message={state.error.message}
          onRetry={retryFile && (() => run(retryFile))}
          onReset={reset}
        />
      )}
      {state.kind === 'result' && <ResultView result={state.result} />}
    </>
  );
}
