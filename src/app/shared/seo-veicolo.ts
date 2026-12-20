import { slugAuto } from './slug-auto';
import { SITE_NAME, SITE_URL, SeoData } from '../services/seo.service';

export interface DatiSeoVeicolo {
  id: number;
  marca: string;
  modello: string;
  anno: number;
  chilometri: number;
  carburante: string;
  cambio: string;
  colore: string;
  cilindrataCc?: number;
  potenzaKw?: number;
  prezzo: number;
  venduta: boolean;
  descrizione: string;
  /** URL originali delle foto (non ridimensionati), nell'ordine della galleria. */
  immagini: string[];
}

const MAX_DESCRIZIONE_META = 200;

/** Numero con il punto delle migliaia anche sotto le 5 cifre (9.500), come si scrive in italiano. */
function formattaNumero(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function tronca(testo: string, max: number): string {
  const t = testo.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  return t.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
}

/**
 * Metadati e dati strutturati di una scheda veicolo.
 *
 * Gestione delle auto vendute: la pagina resta indicizzabile (nessun noindex) per non perdere il
 * valore SEO accumulato, ma dichiara chiaramente la vendita nel title, nella description e nei dati
 * strutturati (nessuna "offerta" attiva) e invita a vedere le auto disponibili.
 */
export function creaSeoVeicolo(d: DatiSeoVeicolo): SeoData {
  const nome = `${d.marca} ${d.modello}`.trim();
  const nomeAnno = d.anno ? `${nome} ${d.anno}` : nome;
  const path = `/home/auto/${slugAuto(d.id, d.marca, d.modello, d.anno)}`;
  const hasPrezzo = d.prezzo > 0;

  const caratteristiche = [
    d.anno ? String(d.anno) : '',
    d.chilometri ? `${formattaNumero(d.chilometri)} km` : '',
    d.carburante.toLowerCase(),
    d.cambio ? `cambio ${d.cambio.toLowerCase()}` : ''
  ].filter(Boolean).join(', ');

  const title = d.venduta
    ? `${nomeAnno} – Venduta | ${SITE_NAME}`
    : `${nomeAnno} usata in vendita | ${SITE_NAME}`;

  const description = d.venduta
    ? `${nomeAnno}: auto venduta da ${SITE_NAME}. Scopri le altre auto usate disponibili o contattaci per cercare un'auto simile.`
    : `${nome} usata${caratteristiche ? ': ' + caratteristiche : ''}` +
      `${hasPrezzo ? `. Prezzo ${formattaNumero(d.prezzo)} €` : ''}. ` +
      `Guarda le foto e contatta ${SITE_NAME} per maggiori informazioni.`;

  const image = d.immagini.find(url => /^https?:\/\//.test(url));
  const url = SITE_URL + path;

  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Car',
    name: nomeAnno,
    url,
    brand: { '@type': 'Brand', name: d.marca },
    model: d.modello,
    itemCondition: 'https://schema.org/UsedCondition'
  };
  if (d.anno) jsonLd['vehicleModelDate'] = String(d.anno);
  if (d.chilometri) {
    jsonLd['mileageFromOdometer'] = { '@type': 'QuantitativeValue', value: d.chilometri, unitCode: 'KMT' };
  }
  if (d.carburante) jsonLd['fuelType'] = d.carburante;
  if (d.cambio) jsonLd['vehicleTransmission'] = d.cambio;
  if (d.colore) jsonLd['color'] = d.colore;

  const motore: Record<string, unknown> = { '@type': 'EngineSpecification' };
  if (d.cilindrataCc) {
    motore['engineDisplacement'] = { '@type': 'QuantitativeValue', value: d.cilindrataCc, unitCode: 'CMQ' };
  }
  if (d.potenzaKw) {
    motore['enginePower'] = { '@type': 'QuantitativeValue', value: d.potenzaKw, unitCode: 'KWT' };
  }
  if (Object.keys(motore).length > 1) jsonLd['vehicleEngine'] = motore;

  const foto = d.immagini.filter(u => /^https?:\/\//.test(u)).slice(0, 6);
  if (foto.length) jsonLd['image'] = foto;
  if (d.descrizione.trim()) jsonLd['description'] = tronca(d.descrizione, 500);

  // Offerta solo per auto disponibile e con prezzo reale: mai prezzi o disponibilità inventati
  if (!d.venduta && hasPrezzo) {
    jsonLd['offers'] = {
      '@type': 'Offer',
      url,
      price: d.prezzo,
      priceCurrency: 'EUR',
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/UsedCondition',
      seller: { '@type': 'AutoDealer', name: SITE_NAME, url: `${SITE_URL}/home` }
    };
  }

  return {
    title,
    description: tronca(description, MAX_DESCRIZIONE_META),
    path,
    image,
    imageAlt: image ? nome : undefined,
    jsonLd
  };
}
