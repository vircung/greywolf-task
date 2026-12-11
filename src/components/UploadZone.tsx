import { useRef } from 'react';
import type { DragEvent } from 'react';

export function UploadZone({ onFile }: { onFile: (file: File) => void }) {
  const input = useRef<HTMLInputElement>(null);

  // Without preventDefault on dragover/drop the browser opens the dropped PDF.
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) onFile(file);
  };

  return (
    <main className="container empty">
      <h1>Z PDF do danych w{'\u00a0'}kilka sekund</h1>
      <p>
        Wgraj fakturę, umowę lub raport. Pokażemy streszczenie i te same dane
        jako JSON, gotowe do pobrania.
      </p>
      <div
        className="zone"
        onDragOver={(e) => e.preventDefault()}
        onDrop={onDrop}
      >
        <div className="row">
          <strong>Przeciągnij plik PDF tutaj</strong>
          <button type="button" onClick={() => input.current?.click()}>
            Wybierz plik
          </button>
        </div>
        <small>
          PDF z warstwą tekstową, do 10 MB. Treść trafia do zewnętrznego API AI
          (Google Gemini).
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
    </main>
  );
}
