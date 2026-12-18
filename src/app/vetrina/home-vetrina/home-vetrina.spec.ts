import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { HomeVetrinaComponent } from './home-vetrina';
import { GestioneService, VetrinaCompleta } from '../../services/gestione.service';

function vetrina(id: number, marca: string, prezzo: number, stato: 'Disponibile' | 'Venduta' = 'Disponibile', anno = 2020, modello = 'Modello ' + id): VetrinaCompleta {
  return {
    autoId: id,
    marca,
    modello,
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
      vetrina(1, 'Fiat', 9000, 'Disponibile', 2020, 'Panda'),
      vetrina(2, 'Audi', 21000, 'Venduta'),
      vetrina(3, 'FIAT', 0, 'Disponibile', 2020, 'DOBLO'),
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

  it('should hide sold cars by default and show them (last) on request', () => {
    expect(component.autoFiltrate.every(a => a.stato !== 'Venduta')).toBeTrue();
    expect(component.autoFiltrate.length).toBe(3);
    expect(component.totaleVendute).toBe(1);

    component.mostraVendute = true;
    component.applicaFiltri(false);
    const stati = component.autoFiltrate.map(a => a.stato);
    expect(stati.length).toBe(4);
    expect(stati[stati.length - 1]).toBe('Venduta');
  });

  it('should merge brands written in different ways (FIAT / Fiat)', () => {
    expect(component.marche).toEqual(['Audi', 'Fiat']);

    component.selectedMarca = 'Fiat';
    component.applicaFiltri(false);
    expect(component.autoFiltrate.length).toBe(2);
  });

  it('should find a car searching brand and model together, or fuel and year', () => {
    component.searchText = 'fiat panda';
    component.applicaFiltri(false);
    expect(component.autoFiltrate.map(a => a.id)).toEqual([1]);

    component.searchText = 'diesel 2023';
    component.applicaFiltri(false);
    expect(component.autoFiltrate.map(a => a.id)).toEqual([4]);
  });

  it('should tell how many sold cars match a search with no available results', () => {
    component.searchText = 'audi modello 2 2020'; // corrisponde solo all'Audi venduta
    component.applicaFiltri(false);
    expect(component.autoFiltrate.length).toBe(0);
    expect(component.venduteNascoste).toBe(1);
  });

  it('should clean up model names written in capitals', () => {
    const doblo = component.autoList.find(a => a.id === 3);
    expect(doblo?.modello).toBe('Doblo');
    expect(doblo?.marca).toBe('Fiat');
  });

  it('should sort by price keeping "price on request" last', () => {
    component.ordinamento = 'prezzo-asc';
    component.applicaFiltri(false);
    expect(component.autoFiltrate.map(a => a.id)).toEqual([1, 4, 3]);

    component.ordinamento = 'prezzo-desc';
    component.applicaFiltri(false);
    expect(component.autoFiltrate.map(a => a.id)).toEqual([4, 1, 3]);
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
    expect(component.autoFiltrate.length).toBe(3);
  });
});
