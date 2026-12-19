import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { Title } from '@angular/platform-browser';

import { DettaglioAutoComponent } from './dettaglio-auto';
import { GestioneService } from '../../services/gestione.service';

describe('DettaglioAuto', () => {
  const vetrina = {
    autoId: 7,
    marca: 'Fiat',
    modello: 'Panda',
    annoImmatricolazione: 2019,
    alimentazione: 'Benzina',
    chilometraggio: 85000,
    tipoCambio: 'Manuale',
    descrizione: '',
    prezzoVendita: 0,
    immaginePrincipale: '',
    immagini: [],
    stato: 'Disponibile'
  };

  function setup(risposta: unknown) {
    TestBed.configureTestingModule({
      imports: [DettaglioAutoComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id: '7' })) } },
        { provide: GestioneService, useValue: { loadVetrinaByAutoConEsito: async () => ({ vetrina: risposta, esito: risposta ? 'ok' : 'non-trovata' }) } }
      ]
    });
    const fixture = TestBed.createComponent(DettaglioAutoComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('should load the car, build the summary and set the page title', async () => {
    const fixture = setup(vetrina);
    await fixture.whenStable();
    const component = fixture.componentInstance;

    expect(component.auto?.modello).toBe('Panda');
    expect(component.riepilogo).toContain('2019');
    expect(component.specs.length).toBe(6);
    expect(TestBed.inject(Title).getTitle()).toContain('Fiat Panda');
  });

  it('should treat a missing price as "price on request"', async () => {
    const fixture = setup(vetrina);
    await fixture.whenStable();

    expect(fixture.componentInstance.hasPrezzo).toBeFalse();
  });

  it('should show the not-found state when the car does not exist', async () => {
    const fixture = setup(null);
    await fixture.whenStable();

    expect(fixture.componentInstance.auto).toBeNull();
  });

  it('should keep an available car as available, with purchase CTAs', async () => {
    const fixture = setup(vetrina);
    await fixture.whenStable();
    fixture.detectChanges();
    const component = fixture.componentInstance;
    const html: HTMLElement = fixture.nativeElement;

    expect(component.isVenduta).toBeFalse();
    expect(html.querySelector('.sold-badge')).toBeNull();
    expect(html.querySelector('.btn-email')?.textContent).toContain('email');
  });

  it('should show a sold car as sold, without purchase CTAs but with alternatives', async () => {
    const fixture = setup({ ...vetrina, prezzoVendita: 9000, stato: 'Venduta' });
    await fixture.whenStable();
    fixture.detectChanges();
    const component = fixture.componentInstance;
    const html: HTMLElement = fixture.nativeElement;

    expect(component.auto?.stato).toBe('Venduta');
    expect(component.isVenduta).toBeTrue();
    expect(html.querySelector('.sold-badge')?.textContent).toContain('Venduta');
    expect(html.querySelector('.price-sold')).not.toBeNull();
    expect(html.querySelector('.price-value:not(.price-sold)')).toBeNull();
    expect(html.textContent).toContain('Vedi le auto disponibili');
    expect(html.textContent).toContain('Cerca un\'auto simile');
    expect(html.textContent).not.toContain('Ti interessa quest\'auto');
    expect(TestBed.inject(Title).getTitle()).toContain('Venduta');
  });

  it('should write canonical, Open Graph and JSON-LD for the car', async () => {
    const fixture = setup({ ...vetrina, prezzoVendita: 9000, immaginePrincipale: 'https://example.com/foto.jpg' });
    await fixture.whenStable();

    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://mc-auto.it/home/auto/7');
    expect(document.head.querySelector('meta[property="og:url"]')?.getAttribute('content')).toBe('https://mc-auto.it/home/auto/7');
    expect(document.head.querySelector('meta[property="og:image"]')?.getAttribute('content')).toBe('https://example.com/foto.jpg');
    const ld = JSON.parse(document.getElementById('seo-json-ld')!.textContent!);
    expect(ld['@type']).toBe('Car');
    expect(ld.offers.availability).toContain('InStock');
  });

  it('should mark a missing car as noindex without canonical', async () => {
    const fixture = setup(null);
    await fixture.whenStable();

    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex');
    expect(document.head.querySelector('link[rel="canonical"]')).toBeNull();
    expect(document.getElementById('seo-json-ld')).toBeNull();
  });
});
