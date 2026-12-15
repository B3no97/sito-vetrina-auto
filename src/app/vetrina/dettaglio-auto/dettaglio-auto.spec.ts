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
        { provide: GestioneService, useValue: { loadVetrinaByAuto: async () => risposta } }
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
});
