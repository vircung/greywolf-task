import { useEffect, useRef } from 'react';

export function ErrorView({
  message,
  onRetry,
  onReset,
}: {
  message: string;
  onRetry?: () => void; // only for retryable errors
  onReset: () => void;
}) {
  const box = useRef<HTMLElement>(null);
  useEffect(() => box.current?.querySelector('button')?.focus(), []);

  return (
    <main className="container narrow">
      <article role="alert" ref={box}>
        <strong>Nie udało się przeanalizować pliku</strong>
        <p>{message}</p>
        {onRetry && (
          <button type="button" onClick={onRetry}>
            Spróbuj ponownie
          </button>
        )}
        <button
          type="button"
          className={onRetry ? 'secondary' : undefined}
          onClick={onReset}
        >
          Wybierz inny plik
        </button>
      </article>
    </main>
  );
}
