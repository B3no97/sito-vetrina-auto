import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SeoService } from '../../services/seo.service';
import { FormsModule } from '@angular/forms';
import { GestioneService, Auto, Categoria, CATEGORIE, CATEGORIA_DEFAULT, parseCategoria } from '../../services/gestione.service';
import { ImageOptimizationService } from '../../services/image-optimization.service';

// NG-ZORRO
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { LucideAngularModule, Calendar, Gauge, Fuel, Cog, Globe, MapPin, Car } from 'lucide-angular';
import { NzSwitchModule } from 'ng-zorro-antd/switch';
import { corrispondeRicerca, formattaMarca, formattaNome, normalizzaChiave } from '../../shared/testo.util';
import { linkWhatsApp } from '../../shared/contatti';
import { slugAuto } from '../../shared/slug-auto';

interface AutoConImmagine extends Auto {
  categoria: Categoria;
  immaginePrincipale?: string;
  prezzoVetrina?: number;
  descrizione?: string;
}

export type Ordinamento = 'default' | 'prezzo-asc' | 'prezzo-desc' | 'anno-desc' | 'km-asc';

// Segnaposto inline: nessuna dipendenza da servizi esterni
const PLACEHOLDER_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">' +
  '<rect width="800" height="600" fill="#eef0f2"/>' +
  '<text x="400" y="310" text-anchor="middle" font-family="Arial, sans-serif" font-size="32" fill="#5b6874">Foto non disponibile</text>' +
  '</svg>';
const PLACEHOLDER_IMAGE = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(PLACEHOLDER_SVG);

@Component({
  selector: 'app-home-vetrina',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    NzCardModule,
    NzGridModule,
    NzButtonModule,
    NzIconModule,
    NzInputModule,
    NzSelectModule,
    NzEmptyModule,
    NzDividerModule,
    NzSwitchModule,
    LucideAngularModule
  ],
  templateUrl: './home-vetrina.html',
  styleUrls: ['./home-vetrina.scss']
})
export class HomeVetrinaComponent implements OnInit, OnDestroy {
  private gestione = inject(GestioneService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private seo = inject(SeoService);
  private imageOptimizer = inject(ImageOptimizationService);

  autoList: AutoConImmagine[] = [];
  autoFiltrate: AutoConImmagine[] = [];
  loading = true;

  /** Segnaposto mostrati durante il caricamento */
  readonly skeletons = [1, 2, 3, 4, 5, 6];

  readonly Calendar = Calendar;
  readonly Gauge = Gauge;
  readonly Fuel = Fuel;
  readonly Cog = Cog;
  readonly Globe = Globe;
  readonly MapPin = MapPin;
  readonly Car = Car;

  // Filtri (riflessi nell'URL: ?categoria=...&q=...&marca=...&ordina=...)
  /** Categoria mostrata: Auto di default (nell'URL compare solo se diversa) */
  categoria: Categoria = CATEGORIA_DEFAULT;
  /** Categorie selezionabili: Auto sempre, le altre solo se hanno annunci */
  categorieDisponibili = CATEGORIE.filter(c => c.value === CATEGORIA_DEFAULT);
  searchText = '';
  selectedMarca: string | null = null;
  ordinamento: Ordinamento = 'default';
  /** Di default le auto vendute sono nascoste: l'elenco mostra ciò che si può comprare adesso */
  mostraVendute = false;
  totaleVendute = 0;
  /** Auto vendute che corrispondono alla ricerca ma sono nascoste */
  venduteNascoste = 0;
  marche: string[] = [];

  readonly opzioniOrdinamento: { value: Ordinamento; label: string }[] = [
    { value: 'default', label: 'In evidenza' },
    { value: 'prezzo-asc', label: 'Prezzo più basso' },
    { value: 'prezzo-desc', label: 'Prezzo più alto' },
    { value: 'anno-desc', label: 'Più recenti' },
    { value: 'km-asc', label: 'Meno km' }
  ];

  // Statistiche
  totalAuto = 0;

  private urlTimer?: ReturnType<typeof setTimeout>;

  ngOnInit() {
    // La pagina elenco ha sempre lo stesso canonical, anche con filtri o ricerca applicati
    this.seo.imposta({
      title: 'M&C Auto | Auto usate Arco e Riva del Garda',
      description: 'Auto usate in vendita ad Arco, Riva del Garda e Alto Garda. M&C Auto: acquisto e vendita, auto disponibili online. Contattaci su WhatsApp o per telefono.',
      path: '/home'
    });

    // Ripristina i filtri dall'URL (link condivisibili e ritorno dal dettaglio)
    const params = this.route.snapshot.queryParamMap;
    this.categoria = parseCategoria(params.get('categoria'));
    this.searchText = params.get('q') ?? '';
    this.selectedMarca = params.get('marca');
    this.mostraVendute = params.get('vendute') === '1';
    const ordina = params.get('ordina') as Ordinamento | null;
    this.ordinamento = ordina && this.opzioniOrdinamento.some(o => o.value === ordina) ? ordina : 'default';

    this.caricaAuto();
  }

  ngOnDestroy() {
    clearTimeout(this.urlTimer);
  }

  /** Indirizzo descrittivo della scheda (es. /home/auto/20-jeep-compass-2018) */
  percorsoScheda(auto: Auto): string[] {
    return ['/home/auto', slugAuto(auto.id, auto.marca, auto.modello, auto.annoImmatricolazione)];
  }

  async caricaAuto() {
    this.loading = true;
    try {
      const autoInVetrina = await this.gestione.loadAutoInVetrina();

      this.autoList = autoInVetrina.map(vetrina => {
        const auto: AutoConImmagine = {
          id: vetrina.autoId,
          categoria: parseCategoria(vetrina.categoria), // assente (backend non aggiornato) = Auto
          marca: formattaMarca(vetrina.marca),
          modello: formattaNome(vetrina.modello),
          targa: vetrina.targa || '',
          annoImmatricolazione: vetrina.annoImmatricolazione || 0,
          carburante: formattaNome(vetrina.alimentazione),
          chilometraggio: vetrina.chilometraggio || 0,
          tipoCambio: formattaNome(vetrina.tipoCambio),
          dataAcquisto: '',
          stato: vetrina.stato, // ← usa lo stato reale
          immaginePrincipale: vetrina.immaginePrincipale,
          prezzoVetrina: vetrina.prezzoVendita?.valueOf(),
          descrizione: vetrina.descrizione
        };
        return auto;
      }).filter(auto => auto.immaginePrincipale);

      this.totalAuto = this.autoList.length;
      this.ricalcolaPerCategoria();

      // Una marca presente nell'URL ma non più in vetrina non deve lasciare l'elenco vuoto
      if (this.selectedMarca) {
        const scelta = normalizzaChiave(this.selectedMarca);
        this.selectedMarca = this.marche.find(m => normalizzaChiave(m) === scelta) ?? null;
      }

      this.applicaFiltri(false);
    } catch (error) {
      console.error('Errore caricamento auto:', error);
      this.autoList = [];
      this.autoFiltrate = [];
    } finally {
      this.loading = false;
    }
  }

  /** Elementi della categoria scelta: da qui dipendono marche, vendute e conteggi */
  private get autoCategoria(): AutoConImmagine[] {
    return this.autoList.filter(a => a.categoria === this.categoria);
  }

  /** Marche, vendute e voci del filtro Categoria, calcolate sulla categoria scelta */
  private ricalcolaPerCategoria() {
    const inCategoria = this.autoCategoria;
    this.totaleVendute = inCategoria.filter(a => this.isVenduta(a)).length;

    // Una sola voce per marca anche se nei dati è scritta in modi diversi (FIAT / Fiat)
    const marcheUniche = new Map<string, string>();
    inCategoria.forEach(a => {
      const chiave = normalizzaChiave(a.marca);
      if (chiave && !marcheUniche.has(chiave)) {
        marcheUniche.set(chiave, a.marca);
      }
    });
    this.marche = [...marcheUniche.values()].sort((a, b) => a.localeCompare(b, 'it'));

    // La categoria scelta (anche da URL) resta sempre selezionabile, anche se vuota
    this.categorieDisponibili = CATEGORIE.filter(c =>
      c.value === CATEGORIA_DEFAULT ||
      c.value === this.categoria ||
      this.autoList.some(a => a.categoria === c.value));
  }

  /** Cambio categoria: la marca scelta riguardava un'altra categoria, quindi si azzera */
  onCategoriaChange() {
    this.selectedMarca = null;
    this.ricalcolaPerCategoria();
    this.applicaFiltri();
  }

  applicaFiltri(aggiornaUrl = true) {
    const marcaScelta = normalizzaChiave(this.selectedMarca);

    const corrispondenti = this.autoCategoria.filter(auto => {
      const matchSearch = corrispondeRicerca(this.searchText, [
        auto.marca,
        auto.modello,
        auto.annoImmatricolazione,
        auto.carburante,
        auto.tipoCambio
      ]);
      const matchMarca = !marcaScelta || normalizzaChiave(auto.marca) === marcaScelta;

      return matchSearch && matchMarca;
    });

    this.venduteNascoste = this.mostraVendute
      ? 0
      : corrispondenti.filter(auto => this.isVenduta(auto)).length;

    this.autoFiltrate = this.mostraVendute
      ? corrispondenti
      : corrispondenti.filter(auto => !this.isVenduta(auto));
    this.ordinaAuto();

    if (aggiornaUrl) {
      this.aggiornaUrl();
    }
  }

  // Prima le auto disponibili, poi le vendute; dentro ogni gruppo vale l'ordinamento scelto
  ordinaAuto(): void {
    const confronta = this.getComparatore();
    this.autoFiltrate.sort((a, b) => {
      const venduteA = this.isVenduta(a) ? 1 : 0;
      const venduteB = this.isVenduta(b) ? 1 : 0;
      if (venduteA !== venduteB) {
        return venduteA - venduteB;
      }
      return confronta(a, b);
    });
  }

  private getComparatore(): (a: AutoConImmagine, b: AutoConImmagine) => number {
    switch (this.ordinamento) {
      case 'prezzo-asc':
        return (a, b) => this.confrontaPrezzo(a, b, 1);
      case 'prezzo-desc':
        return (a, b) => this.confrontaPrezzo(a, b, -1);
      case 'anno-desc':
        return (a, b) => (b.annoImmatricolazione || 0) - (a.annoImmatricolazione || 0);
      case 'km-asc':
        return (a, b) => (a.chilometraggio || 0) - (b.chilometraggio || 0);
      default:
        return () => 0;
    }
  }

  // Le auto senza prezzo ("su richiesta") restano sempre in fondo
  private confrontaPrezzo(a: AutoConImmagine, b: AutoConImmagine, direzione: 1 | -1): number {
    const prezzoA = a.prezzoVetrina || 0;
    const prezzoB = b.prezzoVetrina || 0;
    if (!prezzoA && !prezzoB) return 0;
    if (!prezzoA) return 1;
    if (!prezzoB) return -1;
    return (prezzoA - prezzoB) * direzione;
  }

  resetFiltri() {
    this.searchText = '';
    this.selectedMarca = null;
    this.applicaFiltri();
  }

  /** Messaggio WhatsApp già scritto per chi non trova l'auto che cerca */
  get whatsappRicerca(): string {
    const cerca = (this.searchText || '').trim() || this.selectedMarca || '';
    return linkWhatsApp(cerca
      ? `Buongiorno, sul sito mc-auto.it cercavo: ${cerca}. Avete qualcosa di simile o potete cercarlo per me?`
      : 'Buongiorno, ho visto il sito mc-auto.it e vorrei avere qualche informazione.');
  }

  readonly whatsappVendi = linkWhatsApp('Buongiorno, vorrei vendere la mia auto. Potete farmi una valutazione?');

  get filtriAttivi(): boolean {
    return !!(this.searchText || '').trim() || !!this.selectedMarca;
  }

  // Aggiorna la query string (senza aggiungere voci alla cronologia del browser)
  private aggiornaUrl() {
    clearTimeout(this.urlTimer);
    this.urlTimer = setTimeout(() => {
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: {
          categoria: this.categoria !== CATEGORIA_DEFAULT
            ? CATEGORIE.find(c => c.value === this.categoria)?.slug ?? null
            : null,
          q: (this.searchText || '').trim() || null,
          marca: this.selectedMarca || null,
          ordina: this.ordinamento !== 'default' ? this.ordinamento : null,
          vendute: this.mostraVendute ? '1' : null
        },
        queryParamsHandling: 'merge',
        replaceUrl: true
      });
    }, 300);
  }

  isVenduta(auto: Auto): boolean {
    return auto.stato === 'Venduta';
  }

  getPrezzoVendita(auto: AutoConImmagine): number {
    return auto.prezzoVetrina || 0;
  }

  hasPrezzo(auto: AutoConImmagine): boolean {
    return this.getPrezzoVendita(auto) > 0;
  }

  /**
   * ✅ OTTIMIZZAZIONE: Ritorna immagine ottimizzata per thumbnail
   */
  getImageUrl(auto: AutoConImmagine): string {
    if (!auto.immaginePrincipale) {
      return PLACEHOLDER_IMAGE;
    }

    // Ottimizza per card thumbnail: 800x533px, webp, quality 75
    return this.imageOptimizer.getThumbnail(auto.immaginePrincipale);
  }

  /** Se la foto non si carica mostra il segnaposto (e non riprova all'infinito) */
  onImageError(event: Event) {
    const img = event.target as HTMLImageElement;
    if (img.src === PLACEHOLDER_IMAGE) {
      return;
    }
    img.removeAttribute('srcset');
    img.src = PLACEHOLDER_IMAGE;
  }

  /**
   * ✅ Determina se questa è la prima immagine (LCP candidate)
   */
  isFirstImage(index: number): boolean {
    return index === 0;
  }

  /**
   * ✅ Get loading strategy per immagine
   */
  getLoadingStrategy(index: number): 'eager' | 'lazy' {
    return this.isFirstImage(index) ? 'eager' : 'lazy';
  }

  /**
   * ✅ Get fetch priority per immagine
   */
  getFetchPriority(index: number): 'high' | 'low' | 'auto' {
    return this.isFirstImage(index) ? 'high' : 'low';
  }

  /**
   * ✅ Genera srcset per responsive images
   */
  getImageSrcSet(auto: AutoConImmagine): string {
    if (!auto.immaginePrincipale) {
      return '';
    }

    return this.imageOptimizer.generateSrcSet(
      auto.immaginePrincipale,
      'thumbnail'
    );
  }

  // Testi: per le auto restano quelli originali, per le altre categorie sono neutri
  private get isAuto(): boolean {
    return this.categoria === CATEGORIA_DEFAULT;
  }

  etichettaDisponibili(n: number): string {
    return this.isAuto ? (n === 1 ? 'auto disponibile' : 'auto disponibili') : (n === 1 ? 'annuncio disponibile' : 'annunci disponibili');
  }

  etichettaVendute(n: number): string {
    return this.isAuto ? (n === 1 ? 'venduta' : 'vendute') : (n === 1 ? 'venduto' : 'venduti');
  }

  get testoNessunRisultato(): string {
    return this.isAuto ? 'Nessuna auto disponibile per questa ricerca' : 'Nessun annuncio disponibile per questa ricerca';
  }

  get testoVenduteNascoste(): string {
    const n = this.venduteNascoste;
    if (this.isAuto) {
      return n === 1 ? 'Ne avevamo una, ma è già stata venduta.' : `Ne avevamo ${n}, ma sono già state vendute.`;
    }
    return n === 1 ? 'Ne avevamo uno, ma è già stato venduto.' : `Ne avevamo ${n}, ma sono già stati venduti.`;
  }

  get testoRichiestaSimile(): string {
    return this.isAuto ? "Chiedici un'auto simile" : 'Chiedici qualcosa di simile';
  }

  get autoDisponibiliCount(): number {
    return this.autoFiltrate.filter(auto => !this.isVenduta(auto)).length;
  }

}
