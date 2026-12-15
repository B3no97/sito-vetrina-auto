import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { HomeVetrinaComponent } from './home-vetrina';
import { GestioneService, VetrinaCompleta } from '../../services/gestione.service';

function vetrina(id: number, marca: string, prezzo: number, stato: 'Disponibile' | 'Venduta' = 'Disponibile', anno = 2020): VetrinaCompleta {
  return {
    autoId: id,
    marca,
    modello: 'Modello ' + id,
    annoImmatricolazione: anno,
    alimentazione: 'Diesel',
    chilometraggio: 10000 * id,
    tipoCambio: 'Manuale',
    descrizione: '',
    prezzoVendita: prezzo,
    immaginePrincipale: `https://example.com/storage/auto-images/${id}.jpg`,
    dataPubblicazione: '',
    dataModifica: '',
    pubblicata: true,
    immagini: [],
    stato
  };
}

describe('HomeVetrina', () => {
  let component: HomeVetrinaComponent;
  let fixture: ComponentFixture<HomeVetrinaComponent>;
  let auto: VetrinaCompleta[];

  beforeEach(async () => {
    auto = [
      vetrina(1, 'Fiat', 9000),
      vetrina(2, 'Audi', 21000, 'Venduta'),
      vetrina(3, 'Fiat', 0),
      vetrina(4, 'Audi', 15000, 'Disponibile', 2023)
    ];

    await TestBed.configureTestingModule({
      imports: [HomeVetrinaComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: GestioneService, useValue: { loadAutoInVetrina: async () => auto } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(HomeVetrinaComponent);
    component = fixture.componentInstance;
    await component.caricaAuto();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should list available cars before sold ones', () => {
    const stati = component.autoFiltrate.map(a => a.stato);
    expect(stati[stati.length - 1]).toBe('Venduta');
    expect(component.autoDisponibiliCount).toBe(3);
  });

  it('should filter by brand and by text', () => {
    component.selectedMarca = 'Fiat';
    component.applicaFiltri(false);
    expect(component.autoFiltrate.length).toBe(2);

    component.selectedMarca = null;
    component.searchText = 'modello 4';
    component.applicaFiltri(false);
    expect(component.autoFiltrate.map(a => a.id)).toEqual([4]);
  });

  it('should sort by price keeping "price on request" and sold cars last', () => {
    component.ordinamento = 'prezzo-asc';
    component.applicaFiltri(false);
    expect(component.autoFiltrate.map(a => a.id)).toEqual([1, 4, 3, 2]);

    component.ordinamento = 'prezzo-desc';
    component.applicaFiltri(false);
    expect(component.autoFiltrate.map(a => a.id)).toEqual([4, 1, 3, 2]);
  });

  it('should reset the filters', () => {
    component.searchText = 'audi';
    component.selectedMarca = 'Audi';
    component.applicaFiltri(false);
    expect(component.filtriAttivi).toBeTrue();

    component.searchText = '';
    component.selectedMarca = null;
    component.applicaFiltri(false);
    expect(component.filtriAttivi).toBeFalse();
    expect(component.autoFiltrate.length).toBe(4);
  });
});
