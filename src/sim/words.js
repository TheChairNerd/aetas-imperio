// The words of a game type somebody made stand in it in one language or in several: { en: '…', es: '…' }. Small enough for the start page, which reads nothing else of it.
export const wordsOf = (t, lang = 'en') => (t == null ? '' : typeof t === 'string' ? t : t[lang] || t.en || t.es || '');
