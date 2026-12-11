// A known failure: its message is shown to the user as is.
export class AppError extends Error {}

export const MESSAGES = {
  notPdf: 'To nie jest plik PDF. Wybierz plik z rozszerzeniem .pdf.',
  tooBig: 'Plik jest za duży. Maksymalny rozmiar to 10 MB.',
  unreadable:
    'Nie udało się odczytać pliku PDF. Plik może być uszkodzony lub zabezpieczony hasłem.',
  noText:
    'Ten PDF nie zawiera warstwy tekstowej (to prawdopodobnie skan). Rozpoznawanie tekstu (OCR) nie jest obsługiwane.',
  tooLong: 'Dokument jest za długi do analizy. Wybierz krótszy plik.',
  rateLimited: 'Za dużo zapytań. Odczekaj minutę i spróbuj ponownie.',
  timeout: 'Analiza trwała zbyt długo. Spróbuj ponownie za chwilę.',
  invalidAi: 'Model AI zwrócił niepoprawną odpowiedź. Spróbuj ponownie.',
  network:
    'Nie udało się połączyć z serwerem analizy. Sprawdź połączenie i spróbuj ponownie.',
} as const;
