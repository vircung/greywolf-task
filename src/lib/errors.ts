// A known failure: its message is shown to the user as is.
// retryable: the same file may succeed on another attempt.
export class AppError extends Error {
  constructor(
    message: string,
    readonly retryable = false,
  ) {
    super(message);
  }
}

export const MESSAGES = {
  notPdf: 'To nie jest plik PDF. Wybierz plik z rozszerzeniem .pdf.',
  tooBig:
    'Plik jest za duży. Maksymalny rozmiar to 10 MB. Wybierz mniejszy plik.',
  unreadable:
    'Nie udało się odczytać pliku PDF. Plik może być uszkodzony lub zabezpieczony hasłem. Wybierz inny plik.',
  noText:
    'Ten PDF to prawdopodobnie skan, bez tekstu do odczytania. Wybierz PDF, w którym da się zaznaczyć tekst.',
  tooLong: 'Dokument jest za długi do analizy. Wybierz krótszy plik.',
  rateLimited: 'Za dużo zapytań. Odczekaj minutę i spróbuj ponownie.',
  timeout: 'Analiza trwała zbyt długo. Spróbuj ponownie za chwilę.',
  invalidAi: 'Nie udało się odczytać odpowiedzi AI. Spróbuj ponownie.',
  serverError:
    'Serwer analizy jest chwilowo niedostępny. Spróbuj ponownie za chwilę.',
  network:
    'Nie udało się połączyć z serwerem analizy. Sprawdź połączenie i spróbuj ponownie.',
} as const;
