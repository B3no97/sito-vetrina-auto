import { creaSeoVeicolo, DatiSeoVeicolo } from './seo-veicolo';

const base: DatiSeoVeicolo = {
  id: 12,
  marca: 'Fiat',
  modello: 'Panda',
  anno: 2019,
  chilometri: 85000,
  carburante: 'Benzina',
  cambio: 'Manuale',
  colore: 'Bianco',
  cilindrataCc: 1242,
  potenzaKw: 51,
  prezzo: 9500,
  venduta: false,
  descrizione: 'Ottime condizioni.',
  immagini: ['https://example.com/a.jpg', 'https://example.com/b.jpg']
};

describe('creaSeoVeicolo', () => {
  it('builds title, description and canonical path for an available car', () => {
    const seo = creaSeoVeicolo(base);

    expect(seo.title).toBe('Fiat Panda 2019 usata in vendita | M&C Auto');
    expect(seo.description).toContain('85.000 km');
    expect(seo.description).toContain('9.500');
    expect(seo.path).toBe('/home/auto/12-fiat-panda-2019');
    expect(seo.image).toBe('https://example.com/a.jpg');
    expect(seo.robots).toBeUndefined();
  });

  it('adds a real offer only when the car is available and has a price', () => {
    const disponibile = creaSeoVeicolo(base).jsonLd as Record<string, any>;
    const senzaPrezzo = creaSeoVeicolo({ ...base, prezzo: 0 }).jsonLd as Record<string, any>;

    expect(disponibile['offers'].price).toBe(9500);
    expect(disponibile['offers'].priceCurrency).toBe('EUR');
    expect(senzaPrezzo['offers']).toBeUndefined();
  });

  it('keeps a sold car indexable but declares the sale and drops the offer', () => {
    const seo = creaSeoVeicolo({ ...base, venduta: true });
    const ld = seo.jsonLd as Record<string, any>;

    expect(seo.robots).toBeUndefined();
    expect(seo.title).toBe('Fiat Panda 2019 – Venduta | M&C Auto');
    expect(seo.description).toContain('venduta');
    expect(seo.description).not.toContain('9.500');
    expect(ld['offers']).toBeUndefined();
    expect(ld['@type']).toBe('Car');
  });

  it('copes with records that only have the mandatory fields', () => {
    const seo = creaSeoVeicolo({
      id: 3, marca: 'Audi', modello: 'A3', anno: 0, chilometri: 0, carburante: '', cambio: '',
      colore: '', prezzo: 0, venduta: false, descrizione: '', immagini: []
    });
    const ld = seo.jsonLd as Record<string, any>;

    expect(seo.title).toBe('Audi A3 usata in vendita | M&C Auto');
    expect(seo.image).toBeUndefined();
    expect(ld['mileageFromOdometer']).toBeUndefined();
    expect(ld['image']).toBeUndefined();
    expect(ld['offers']).toBeUndefined();
  });

  it('never uses non-http(s) images (e.g. the inline placeholder) for sharing', () => {
    const seo = creaSeoVeicolo({ ...base, immagini: ['data:image/svg+xml;charset=utf-8,x'] });

    expect(seo.image).toBeUndefined();
  });
});
