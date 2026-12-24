import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { HomeVetrinaComponent } from './home-vetrina';
import { Categoria, GestioneService, VetrinaCompleta, parseCategoria } from '../../services/gestione.service';

function vetrina(id: number, marca: string, prezzo: number, stato: 'Disponibile' | 'Venduta' = 'Disponibile', anno = 2020, modello = 'Modello ' + id, categoria?: Categoria): VetrinaCompleta {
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
    categoria,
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

  it('should keep sold cars accessible as historical detail pages without presenting them as available', () => {
    component.mostraVendute = true;
    component.applicaFiltri(false);
    fixture.detectChanges();

    const soldCard: HTMLElement | null = fixture.nativeElement.querySelector('.auto-card.venduta');
    expect(soldCard).not.toBeNull();

    const titleLink = soldCard!.querySelector<HTMLAnchorElement>('.auto-title-link');
    const detailLink = soldCard!.querySelector<HTMLAnchorElement>('.detail-button');

    expect(titleLink?.getAttribute('href')).toBe('/home/auto/2-audi-modello-2-2020');
    expect(detailLink?.getAttribute('href')).toBe('/home/auto/2-audi-modello-2-2020');
    expect(detailLink?.textContent).toContain('Vedi scheda (venduta)');
    expect(detailLink?.hasAttribute('disabled')).toBeFalse();
    expect(soldCard!.textContent).toContain('VENDUTA');
    expect(soldCard!.textContent).toContain('Venduta');
    expect(soldCard!.querySelector('.auto-price')?.textContent?.trim()).toBe('Venduta');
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

  describe('categoria', () => {
    async function conAltreCategorie() {
      auto.push(
        vetrina(5, 'Yamaha', 5000, 'Disponibile', 2019, 'MT-07', 'MOTO'),
        vetrina(6, 'Honda', 4000, 'Venduta', 2018, 'CB500', 'MOTO'),
        vetrina(7, 'OZ', 800, 'Disponibile', 2021, 'Ultraleggera', 'CERCHI_IN_LEGA')
      );
      await component.caricaAuto();
    }

    it('should default to Auto: old listings without category are cars, other categories are hidden', async () => {
      await conAltreCategorie();
      expect(component.categoria).toBe('AUTO');
      expect(component.autoFiltrate.map(a => a.id)).toEqual([1, 3, 4]);
      expect(component.marche).toEqual(['Audi', 'Fiat']);
    });

    it('should offer only categories that have listings (Auto always)', async () => {
      expect(component.categorieDisponibili.map(c => c.value)).toEqual(['AUTO']);

      await conAltreCategorie();
      expect(component.categorieDisponibili.map(c => c.value)).toEqual(['AUTO', 'MOTO', 'CERCHI_IN_LEGA']);
    });

    it('should switch category, resetting brand and recomputing brands and sold count', async () => {
      await conAltreCategorie();
      component.selectedMarca = 'Fiat';

      component.categoria = 'MOTO';
      component.onCategoriaChange();

      expect(component.selectedMarca).toBeNull();
      expect(component.autoFiltrate.map(a => a.id)).toEqual([5]);
      expect(component.marche).toEqual(['Honda', 'Yamaha']);
      expect(component.totaleVendute).toBe(1);

      component.mostraVendute = true;
      component.applicaFiltri(false);
      expect(component.autoFiltrate.map(a => a.id)).toEqual([5, 6]);
    });

    it('should restore the category from the URL and fall back to Auto when invalid', () => {
      expect(parseCategoria('cerchi-in-lega')).toBe('CERCHI_IN_LEGA');
      expect(parseCategoria('MOTO')).toBe('MOTO');
      expect(parseCategoria('CERCHI_IN_LEGA')).toBe('CERCHI_IN_LEGA');
      expect(parseCategoria('biciclette')).toBe('AUTO');
      expect(parseCategoria(null)).toBe('AUTO');
    });

    it('should keep a category from the URL selectable even when empty', async () => {
      component.categoria = 'MOTO';
      await component.caricaAuto();
      expect(component.autoFiltrate.length).toBe(0);
      expect(component.categorieDisponibili.map(c => c.value)).toEqual(['AUTO', 'MOTO']);
    });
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
