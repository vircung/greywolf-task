import { useEffect, useRef, useState } from 'react';
import type { DragEvent } from 'react';
import type { Analysis } from '../lib/schema';
import { History } from './History';

export function UploadZone({
  onFile,
  onOpen,
  autoFocus = false,
}: {
  onFile: (file: File) => void;
  onOpen: (result: Analysis) => void;
  autoFocus?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [over, setOver] = useState(false);

  useEffect(() => {
    if (autoFocus) button.current?.focus();
  }, [autoFocus]);

  // Without preventDefault on dragover/drop the browser opens the dropped PDF.
  const onDragOver = (e: DragEvent) => {
    e.preventDefault();
    setOver(true);
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    const file = e.dataTransfer.files[0];
    if (file) onFile(file);
  };
  // dragleave also fires when moving onto a child; only leaving <main> counts.
  const onDragLeave = (e: DragEvent<HTMLElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setOver(false);
    }
  };

  return (
    <main
      className="container narrow"
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <h1>Z PDF do danych w{'\u00a0'}kilka sekund</h1>
      <p>
        Wgraj fakturę, umowę lub raport. Pokażemy streszczenie i najważniejsze
        dane, które pobierzesz jako JSON.
      </p>
      <div className={over ? 'zone over' : 'zone'}>
        <div className="row">
          <strong>Przeciągnij plik PDF tutaj</strong>
          <button
            ref={button}
            type="button"
            onClick={() => input.current?.click()}
          >
            Wybierz plik
          </button>
        </div>
        <small>
          PDF z tekstem (nie skan), do 10 MB. Tekst dokumentu zostanie wysłany
          do Google Gemini w celu analizy.
        </small>
        <input
          ref={input}
          type="file"
          accept="application/pdf,.pdf"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFile(file);
            e.target.value = ''; // allow re-picking the same file
          }}
        />
      </div>
      <History onOpen={onOpen} />
    </main>
  );
}
