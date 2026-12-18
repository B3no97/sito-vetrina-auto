import { Component, OnDestroy, OnInit, inject, ViewChild, HostListener } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { GestioneService, Auto } from '../../services/gestione.service';
import { ImageOptimizationService } from '../../services/image-optimization.service';

// NG-ZORRO
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzCarouselModule, NzCarouselComponent } from 'ng-zorro-antd/carousel';
import { NzResultModule } from 'ng-zorro-antd/result';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NzMessageService } from 'ng-zorro-antd/message';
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
  private message = inject(NzMessageService);
  private fb = inject(FormBuilder);
  private imageOptimizer = inject(ImageOptimizationService);
  private title = inject(Title);
  private meta = inject(Meta);

  auto: Auto | null = null;
  autoId: number = 0;
  loading = true;

  // Dati vetrina
  prezzoVetrina: number = 0;
  descrizioneVetrina: string = '';

  // Dati già formattati per il template
  specs: { label: string; value: string }[] = [];
  riepilogo = '';

  // Form contatto
  formContatto: FormGroup;
  sendingMessage = false;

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
    this.formContatto = this.fb.group({
      nome: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      telefono: ['', Validators.required],
      messaggio: ['', Validators.required]
    });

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
    document.body.style.overflow = 'hidden';
  }

  chiudiLightbox(): void {
    if (!this.lightboxAperto) return;
    this.lightboxAperto = false;
    document.body.style.overflow = '';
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
        this.autoId = parseInt(id, 10);
        this.caricaDettaglio();
      }
    });
  }

  ngOnDestroy() {
    this.meta.removeTag("name='robots'");
    document.body.style.overflow = ''; // se si esce con la foto a schermo intero aperta
  }

  async caricaDettaglio() {
    this.loading = true;
    this.currentSlide = 0;
    try {
      const vetrina = await this.gestione.loadVetrinaByAuto(this.autoId);

      if (!vetrina) {
        this.auto = null;
        this.loading = false;
        this.title.setTitle('Auto non trovata | M&C Auto');
        this.meta.updateTag({ name: 'robots', content: 'noindex' });
        return;
      }

      this.meta.removeTag("name='robots'");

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
        stato: 'Disponibile'
      };

      this.prezzoVetrina = vetrina.prezzoVendita?.valueOf() || 0;
      this.descrizioneVetrina = formattaDescrizione(vetrina.descrizione);
      this.immaginePrincipale = vetrina.immaginePrincipale || '';

      this.preparaDatiVisualizzazione(this.auto, vetrina.cilindrataCc, vetrina.potenzaKw, vetrina.colore);
      this.aggiornaMetaTag(this.auto);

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

      // ✅ Ottimizza immagini in base al device
      this.optimizeImages();

      // ✅ Preload prima immagine
      if (this.imagesOptimized.length > 0 && this.imagesOptimized[0] !== PLACEHOLDER_IMAGE) {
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

  /** Titolo e descrizione della pagina specifici per ogni veicolo (utili ai motori di ricerca). */
  private aggiornaMetaTag(auto: Auto) {
    const nome = `${auto.marca} ${auto.modello}`.trim();
    const anno = auto.annoImmatricolazione ? ` ${auto.annoImmatricolazione}` : '';
    this.title.setTitle(`${nome}${anno} | M&C Auto`);

    const caratteristiche = [
      auto.annoImmatricolazione ? String(auto.annoImmatricolazione) : '',
      auto.chilometraggio ? `${auto.chilometraggio.toLocaleString('it-IT')} km` : '',
      auto.carburante.toLowerCase(),
      auto.tipoCambio ? `cambio ${auto.tipoCambio.toLowerCase()}` : ''
    ].filter(Boolean).join(', ');

    this.meta.updateTag({
      name: 'description',
      content: `${nome}${caratteristiche ? ': ' + caratteristiche : ''}. Guarda le foto e contatta M&C Auto per maggiori informazioni.`
    });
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

  async inviaRichiesta() {
    if (!this.formContatto.valid || !this.auto) {
      this.message.warning('Compila tutti i campi obbligatori');
      return;
    }

    this.sendingMessage = true;
    try {
      const formValue = this.formContatto.value;

      console.log('📧 Richiesta contatto:', {
        auto: this.auto,
        contatto: formValue
      });

      await new Promise(resolve => setTimeout(resolve, 1500));

      this.message.success('Richiesta inviata. Ti ricontatteremo al più presto.');
      this.formContatto.reset();

    } catch (error) {
      console.error('❌ Errore invio richiesta:', error);
      this.message.error('Non è stato possibile inviare la richiesta. Riprova o contattaci direttamente.');
    } finally {
      this.sendingMessage = false;
    }
  }
}
