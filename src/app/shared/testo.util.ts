/**
 * Utilità per ripulire e confrontare i testi che arrivano dal gestionale
 * (marche scritte in modi diversi, descrizioni tutte in maiuscolo, ricerche con più parole).
 */

/** Chiave di confronto: minuscolo, senza accenti e con spazi singoli. */
export function normalizzaChiave(testo: string | number | null | undefined): string {
  return String(testo ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function haMaiuscole(t: string): boolean {
  return /[A-ZÀ-Ý]/.test(t);
}

function haMinuscole(t: string): boolean {
  return /[a-zß-ÿ]/.test(t);
}

/** Prima lettera maiuscola, resto minuscolo, rispettando trattini e spazi ("MERCEDES-BENZ" → "Mercedes-Benz"). */
function titleCase(testo: string): string {
  return testo
    .toLowerCase()
    .split(/([\s-]+)/)
    .map(parte => (/^[\s-]+$/.test(parte) || !parte ? parte : parte.charAt(0).toUpperCase() + parte.slice(1)))
    .join('');
}

/**
 * Marca coerente: "FIAT", "fiat" e "Fiat" diventano "Fiat".
 * Le sigle corte restano maiuscole ("bmw" → "BMW", "ds" → "DS").
 * Una scrittura già curata (maiuscole e minuscole miste) non viene toccata.
 */
export function formattaMarca(marca: string | null | undefined): string {
  const t = (marca ?? '').trim().replace(/\s+/g, ' ');
  if (!t) return '';
  if (haMaiuscole(t) && haMinuscole(t)) return t;
  return t.replace(/[\s-]/g, '').length <= 3 ? t.toUpperCase() : titleCase(t);
}

/**
 * Modello, carburante, cambio: se il testo è tutto maiuscolo o tutto minuscolo lo porta a "Iniziali Maiuscole".
 * Le parti con numeri ("850M", "C400X") e le sigle di 3 lettere o meno scritte in maiuscolo ("GT", "CR-V") restano com'erano.
 */
export function formattaNome(testo: string | null | undefined): string {
  const t = (testo ?? '').trim().replace(/\s+/g, ' ');
  if (!t) return '';
  if (haMaiuscole(t) && haMinuscole(t)) return t;

  return t
    .split(/([\s-]+)/)
    .map(parte => {
      if (!parte || /^[\s-]+$/.test(parte)) return parte;
      if (/\d/.test(parte)) return parte.toUpperCase();
      if (parte.length <= 3 && parte === parte.toUpperCase()) return parte;
      return parte.charAt(0).toUpperCase() + parte.slice(1).toLowerCase();
    })
    .join('');
}

const SIGLE = [
  'ABS', 'ESP', 'ASR', 'GPL', 'DPF', 'LED', 'USB', 'GPS', 'SUV', 'IVA', 'ISOFIX',
  'EURO', 'AUX', 'DSG', 'CVT', 'TDI', 'JTD', 'HDI', 'CRDI', 'TCE', 'CD', 'MP3'
];
const REGEX_SIGLE = new RegExp(`\\b(${SIGLE.join('|')})\\b`, 'gi');

/**
 * Descrizione scritta interamente in maiuscolo → frasi normali.
 * Se contiene già minuscole viene lasciata esattamente com'è.
 */
export function formattaDescrizione(testo: string | null | undefined): string {
  const t = (testo ?? '').trim();
  if (!t) return '';
  const lettere = t.replace(/[^A-Za-zÀ-ÿ]/g, '');
  if (lettere.length < 15 || haMinuscole(t)) return t;

  return t
    .toLowerCase()
    .replace(/(^\s*|[.!?]\s+|\n\s*)([a-zà-ÿ])/g, (_m, prefisso: string, lettera: string) => prefisso + lettera.toUpperCase())
    .replace(REGEX_SIGLE, sigla => sigla.toUpperCase());
}

/**
 * Ricerca per più parole: ogni parola deve comparire in almeno uno dei campi.
 * "jeep compass", "fiat panda", "diesel 2020" trovano l'auto anche se marca e modello sono campi separati.
 */
export function corrispondeRicerca(
  ricerca: string | null | undefined,
  campi: (string | number | null | undefined)[]
): boolean {
  const parole = normalizzaChiave(ricerca).split(' ').filter(Boolean);
  if (parole.length === 0) return true;

  const testo = normalizzaChiave(campi.filter(c => c !== null && c !== undefined && c !== '').join(' '));
  return parole.every(parola => testo.includes(parola));
}
