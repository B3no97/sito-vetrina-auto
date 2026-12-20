/**
 * Indirizzo descrittivo delle schede: "/home/auto/20-jeep-compass-2018".
 * L'identificativo numerico resta all'inizio e decide quale auto mostrare: il resto serve solo a
 * Google e alle persone. Gli indirizzi vecchi ("/home/auto/20") continuano a funzionare.
 *
 * Le stesse regole sono nel backend (SlugAuto.java, usato dalla sitemap): se si cambiano qui vanno
 * cambiate anche lì, altrimenti sitemap e canonical non coincidono.
 */

/** Testo adatto a un indirizzo: minuscolo, senza accenti, parole separate da un trattino. */
export function slugTesto(testo: string | null | undefined): string {
  return String(testo ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** "20-jeep-compass-2018" (anno omesso se sconosciuto). */
export function slugAuto(id: number, marca: string, modello: string, anno?: number | null): string {
  const resto = slugTesto(`${marca ?? ''} ${modello ?? ''} ${anno ? anno : ''}`);
  return resto ? `${id}-${resto}` : String(id);
}

/** Estrae l'identificativo da "20" o da "20-jeep-compass-2018"; NaN se non è valido. */
export function idDaParametro(parametro: string | null | undefined): number {
  const m = /^(\d+)(?:-.*)?$/.exec(parametro ?? '');
  return m ? parseInt(m[1], 10) : NaN;
}
