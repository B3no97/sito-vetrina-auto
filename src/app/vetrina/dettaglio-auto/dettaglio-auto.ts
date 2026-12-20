import { Component, OnDestroy, OnInit, inject, ViewChild, HostListener, PLATFORM_ID, RESPONSE_INIT } from '@angular/core';
import { CommonModule, Location, isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { GestioneService, Auto } from '../../services/gestione.service';
import { ImageOptimizationService } from '../../services/image-optimization.service';
import { SeoService } from '../../services/seo.service';
import { creaSeoVeicolo } from '../../shared/seo-veicolo';
import { idDaParametro, slugAuto } from '../../shared/slug-auto';

// NG-ZORRO
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzCarouselModule, NzCarouselComponent } from 'ng-zorro-antd/carousel';
import { NzResultModule } from 'ng-zorro-antd/result';
import { CONTATTI, linkWhatsApp } from '../../shared/contatti';
import { formattaDescrizione, formattaMarca, formattaNome } from '../../shared/testo.util';

// Segnaposto inline: nessuna dipendenza da servizi esterni
const PLACEHOLDER_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">' +
  '<rect width="800" height="600" fill="#eef0f2"/>' +
  '<text x="400" y="310" text-anchor="middle" font-family="Arial, sans-serif" font-size="32" fill="#5b6874">Foto non disponibile</text>' +
  '</svg>';
const PLACEHOLDER_IMAGE = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(PLACEHOLDER_SVG);

@Component({
  selector: 'app-dettaglio-auto',
  standalone: true,
  imports: [
    CommonModule,
    NzCardModule,
    NzGridModule,
    NzButtonModule,
    NzIconModule,
    NzCarouselModule,
    NzResultModule
  ],
  templateUrl: './dettaglio-auto.html',
  styleUrls: ['./dettaglio-auto.scss']
})
export class DettaglioAutoComponent implements OnInit, OnDestroy {

  @ViewChild('carousel', { static: false })
  carousel!: NzCarouselComponent;

  private gestione = inject(GestioneService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private location = inject(Location);
  private imageOptimizer = inject(ImageOptimizationService);
  private seo = inject(SeoService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  /** Solo lato server: permette di rispondere con 404/503 invece di 200 sulle schede non valide */
  private readonly rispostaServer = inject(RESPONSE_INIT, { optional: true });

  auto: Auto | null = null;
  autoId: number = 0;
  /** Valore dell'indirizzo come arrivato ('20' oppure '20-jeep-compass-2018') */
  private parametroId = '';
  loading = true;

  // Dati vetrina
  prezzoVetrina: number = 0;
  descrizioneVetrina: string = '';

  // Dati già formattati per il template
  specs: { label: string; value: string }[] = [];
  riepilogo = '';

  // Immagini dalla galleria Supabase
  images: string[] = [];
  imagesOptimized: string[] = []; // ✅ Immagini ottimizzate
  immaginePrincipale: string = '';
  currentSlide = 0;
  thumbs: string[] = []; // miniature della galleria

  // Visualizzazione a schermo intero
  lightboxAperto = false;
  lightboxIndex = 0;

  readonly email = CONTATTI.email;

  // Configurazione carousel
  carouselEffect: 'scrollx' | 'fade' = 'scrollx';
  carouselAutoPlay = false;

  // Device detection
  isMobile = false;   // < 768px: sceglie la risoluzione delle immagini
  isCompact = false;  // < 992px: layout a colonna singola (stesso breakpoint del CSS)

  constructor() {
    this.detectDevice();
  }

  @HostListener('window:resize')
  onResize() {
    const eraMobile = this.isMobile;
    this.detectDevice();
    // Ricalcola le immagini solo quando si passa da mobile a desktop (o viceversa),
    // non a ogni pixel di resize: evita di ridisegnare la galleria di continuo.
    if (eraMobile !== this.isMobile) {
      this.optimizeImages();
    }
  }

  private detectDevice() {
    if (!this.isBrowser) return; // lato server non esiste la finestra: restano i valori di default
    this.isMobile = window.innerWidth < 768;
    this.isCompact = window.innerWidth < 992;
  }

  nextSlide(): void {
    this.carousel?.next();
  }

  prevSlide(): void {
    this.carousel?.pre();
  }

  onSlideChange(index: number): void {
    this.currentSlide = index;
  }

  /** Clic su una miniatura: porta il carousel su quella foto */
  vaiAllaFoto(index: number): void {
    this.carousel?.goTo(index);
    this.currentSlide = index;
  }

  // ---------- Foto a schermo intero ----------
  apriLightbox(index: number): void {
    this.lightboxIndex = index;
    this.lightboxAperto = true;
    if (this.isBrowser) document.body.style.overflow = 'hidden';
  }

  chiudiLightbox(): void {
    if (!this.lightboxAperto) return;
    this.lightboxAperto = false;
    if (this.isBrowser) document.body.style.overflow = '';
    this.vaiAllaFoto(this.lightboxIndex); // il carousel resta sulla foto vista
  }

  lightboxSucc(): void {
    this.lightboxIndex = (this.lightboxIndex + 1) % this.imagesOptimized.length;
  }

  lightboxPrec(): void {
    this.lightboxIndex = (this.lightboxIndex - 1 + this.imagesOptimized.length) % this.imagesOptimized.length;
  }

  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (!this.lightboxAperto) return;
    if (event.key === 'Escape') {
      this.chiudiLightbox();
    } else if (event.key === 'ArrowRight') {
      this.lightboxSucc();
    } else if (event.key === 'ArrowLeft') {
      this.lightboxPrec();
    }
  }

  ngOnInit() {
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.parametroId = id;
        this.autoId = idDaParametro(id);
        this.caricaDettaglio();
      }
    });
  }

  ngOnDestroy() {
    // I metadati SEO vengono riscritti dalla pagina successiva (SeoService)
    if (this.isBrowser) document.body.style.overflow = ''; // se si esce con la foto a schermo intero aperta
  }

  async caricaDettaglio() {
    this.loading = true;
    this.currentSlide = 0;
    try {
      const { vetrina, esito } = Number.isFinite(this.autoId)
        ? await this.gestione.loadVetrinaByAutoConEsito(this.autoId)
        : { vetrina: null, esito: 'non-trovata' as const };

      if (!vetrina) {
        if (this.rispostaServer) {
          // 404 se l'auto non esiste; 503 (temporaneo) se il backend non ha risposto: così Google riprova
          this.rispostaServer.status = esito === 'errore' ? 503 : 404;
        }
        this.auto = null;
        this.loading = false;
        this.seo.imposta({
          title: 'Auto non trovata | M&C Auto',
          description: 'L\'auto che cerchi non è più disponibile. Guarda le altre auto usate in vendita da M&C Auto.',
          robots: 'noindex'
        });
        return;
      }

      this.auto = {
        id: vetrina.autoId,
        marca: formattaMarca(vetrina.marca),
        modello: formattaNome(vetrina.modello),
        targa: vetrina.targa || '',
        annoImmatricolazione: vetrina.annoImmatricolazione || 0,
        carburante: formattaNome(vetrina.alimentazione),
        chilometraggio: vetrina.chilometraggio || 0,
        tipoCambio: formattaNome(vetrina.tipoCambio),
        dataAcquisto: '',
        stato: vetrina.stato === 'Venduta' ? 'Venduta' : 'Disponibile'
      };

      this.prezzoVetrina = vetrina.prezzoVendita?.valueOf() || 0;
      this.descrizioneVetrina = formattaDescrizione(vetrina.descrizione);
      this.immaginePrincipale = vetrina.immaginePrincipale || '';

      this.preparaDatiVisualizzazione(this.auto, vetrina.cilindrataCc, vetrina.potenzaKw, vetrina.colore);
      this.images = [];
      if (vetrina.immagini && vetrina.immagini.length > 0) {
        this.images = vetrina.immagini
          .sort((a, b) => (a.ordine || 0) - (b.ordine || 0))
          .map(img => img.urlImmagine)
          .filter(url => url && url.trim() !== '');
      }

      if (this.images.length === 0) {
        if (this.immaginePrincipale) {
          this.images = [this.immaginePrincipale];
        } else {
          this.images = [PLACEHOLDER_IMAGE];
        }
      }

      // Indirizzo vecchio ("/home/auto/20") o slug non aggiornato: si porta quello corretto senza ricaricare
      const slug = slugAuto(this.auto.id, this.auto.marca, this.auto.modello, this.auto.annoImmatricolazione);
      if (this.isBrowser && this.parametroId !== slug) {
        this.location.replaceState(`/home/auto/${slug}`);
        this.parametroId = slug;
      }

      // Metadati SEO della scheda (title, description, canonical, Open Graph, Twitter, JSON-LD)
      this.seo.imposta(creaSeoVeicolo({
        id: this.auto.id,
        marca: this.auto.marca,
        modello: this.auto.modello,
        anno: this.auto.annoImmatricolazione,
        chilometri: this.auto.chilometraggio,
        carburante: this.auto.carburante,
        cambio: this.auto.tipoCambio,
        colore: formattaNome(vetrina.colore),
        cilindrataCc: vetrina.cilindrataCc,
        potenzaKw: vetrina.potenzaKw,
        prezzo: this.prezzoVetrina,
        venduta: this.isVenduta,
        descrizione: this.descrizioneVetrina,
        immagini: this.images
      }));

      // ✅ Ottimizza immagini in base al device
      this.optimizeImages();

      // ✅ Preload prima immagine
      if (this.isBrowser && this.imagesOptimized.length > 0 && this.imagesOptimized[0] !== PLACEHOLDER_IMAGE) {
        this.imageOptimizer.preloadImage(this.imagesOptimized[0]).catch(err => {
          console.warn('Preload fallito:', err);
        });
      }

    } catch (error) {
      console.error('Errore caricamento dettaglio:', error);
      this.images = [PLACEHOLDER_IMAGE];
      this.imagesOptimized = [PLACEHOLDER_IMAGE];
      this.auto = null;
    } finally {
      this.loading = false;
    }
  }

  /** Prepara una volta sola le voci della scheda e il riepilogo sotto il titolo. */
  private preparaDatiVisualizzazione(auto: Auto, cilindrataCc?: number, potenzaKw?: number, colore?: string) {
    const km = auto.chilometraggio
      ? `${auto.chilometraggio.toLocaleString('it-IT')} km`
      : '';
    const anno = auto.annoImmatricolazione ? String(auto.annoImmatricolazione) : '';

    const voci: { label: string; value: string }[] = [
      { label: 'Marca', value: auto.marca },
      { label: 'Modello', value: auto.modello },
      { label: 'Anno', value: anno },
      { label: 'Carburante', value: auto.carburante },
      { label: 'Chilometri', value: km },
      { label: 'Cambio', value: auto.tipoCambio },
      { label: 'Cilindrata', value: cilindrataCc ? `${cilindrataCc.toLocaleString('it-IT')} cc` : '' },
      { label: 'Potenza', value: potenzaKw ? `${potenzaKw} kW (${Math.round(potenzaKw * 1.35962)} CV)` : '' },
      { label: 'Colore', value: formattaNome(colore) }
    ];
    // Le voci senza dato non vengono mostrate (niente trattini)
    this.specs = voci.filter(voce => !!voce.value);

    this.riepilogo = [anno, km, auto.carburante, auto.tipoCambio].filter(Boolean).join(' · ');
  }

  /**
   * ✅ Ottimizza immagini in base al dispositivo
   */
  private optimizeImages() {
    if (this.images.length === 0) return;

    this.thumbs = this.images.map(url =>
      url === PLACEHOLDER_IMAGE ? url : this.imageOptimizer.getThumbnail(url)
    );

    this.imagesOptimized = this.images.map(url => {
      if (url === PLACEHOLDER_IMAGE) return url;

      return this.isMobile
        ? this.imageOptimizer.getCarouselImageMobile(url)
        : this.imageOptimizer.getCarouselImage(url);
    });
  }

  /**
   * ✅ Genera srcset per immagini responsive
   */
  getImageSrcSet(url: string): string {
    if (url === PLACEHOLDER_IMAGE) return '';

    return this.imageOptimizer.generateSrcSet(url, 'carousel');
  }

  /** Se una foto non si carica mostra il segnaposto (e non riprova all'infinito) */
  onImageError(event: Event) {
    const img = event.target as HTMLImageElement;
    if (img.src === PLACEHOLDER_IMAGE) {
      return;
    }
    img.removeAttribute('srcset');
    img.src = PLACEHOLDER_IMAGE;
  }

  /**
   * Torna all'elenco. Se la pagina è stata aperta direttamente (es. da Google o da un link
   * condiviso) "indietro" porterebbe fuori dal sito: in quel caso va alla vetrina.
   */
  tornaIndietro() {
    const navigationId = (window.history.state?.navigationId ?? 1) as number;
    if (navigationId > 1) {
      this.location.back();
    } else {
      this.vaiAllaVetrina();
    }
  }

  vaiAllaVetrina() {
    this.router.navigate(['/home']);
  }

  getPrezzoVendita(): number {
    return this.prezzoVetrina;
  }

  get hasPrezzo(): boolean {
    return this.prezzoVetrina > 0;
  }

  get isVenduta(): boolean {
    return this.auto?.stato === 'Venduta';
  }

  get nomeAuto(): string {
    return this.auto ? `${this.auto.marca} ${this.auto.modello}`.trim() : '';
  }

  /** Auto venduta: porta all'elenco delle auto disponibili, partendo dalla stessa marca se ce ne sono. */
  vediAutoDisponibili(): void {
    const marca = this.auto?.marca;
    this.router.navigate(['/home'], marca ? { queryParams: { marca } } : {});
  }

  /** Auto venduta: messaggio WhatsApp per cercare un'auto simile. */
  cercaAutoSimile(): void {
    if (!this.auto) return;
    const anno = this.auto.annoImmatricolazione ? ` (${this.auto.annoImmatricolazione})` : '';
    const messaggio = `Buongiorno, ho visto che ${this.nomeAuto}${anno} è stata venduta. ` +
      `Sto cercando un'auto simile: potete aiutarmi? ${window.location.href}`;
    window.open(linkWhatsApp(messaggio), '_blank', 'noopener');
  }

  chiamaOra() {
    window.location.href = `tel:${CONTATTI.telefono}`;
  }

  inviaEmail(): void {
    const email = CONTATTI.email;
    const veicolo = this.auto
      ? `: ${this.auto.marca} ${this.auto.modello}${this.auto.annoImmatricolazione ? ' (' + this.auto.annoImmatricolazione + ')' : ''}`
      : '';
    const subject = `Richiesta informazioni${veicolo}`;
    const body = '';

    window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  inviaWhatsApp() {
    if (!this.auto) return;

    const anno = this.auto.annoImmatricolazione ? ` (${this.auto.annoImmatricolazione})` : '';
    // Il link alla scheda dice subito di quale auto si parla
    const messaggio = `Buongiorno, sono interessato/a a ${this.auto.marca} ${this.auto.modello}${anno} ` +
      `e vorrei avere maggiori informazioni: ${window.location.href}`;

    window.open(linkWhatsApp(messaggio), '_blank', 'noopener');
  }
}
