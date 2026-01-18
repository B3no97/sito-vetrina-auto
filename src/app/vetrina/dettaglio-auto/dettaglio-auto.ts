import { Component, OnInit, inject, ViewChild, HostListener } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { GestioneService, Auto } from '../../services/gestione.service';
import { ImageOptimizationService } from '../../services/image-optimization.service';

// NG-ZORRO
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzDescriptionsModule } from 'ng-zorro-antd/descriptions';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzCarouselModule, NzCarouselComponent } from 'ng-zorro-antd/carousel';
import { NzStatisticModule } from 'ng-zorro-antd/statistic';
import { NzPageHeaderModule } from 'ng-zorro-antd/page-header';
import { NzResultModule } from 'ng-zorro-antd/result';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzAlertModule } from 'ng-zorro-antd/alert';

@Component({
  selector: 'app-dettaglio-auto',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    NzCardModule,
    NzGridModule,
    NzButtonModule,
    NzIconModule,
    NzTagModule,
    NzDescriptionsModule,
    NzDividerModule,
    NzSpinModule,
    NzCarouselModule,
    NzStatisticModule,
    NzPageHeaderModule,
    NzResultModule,
    NzModalModule,
    NzFormModule,
    NzInputModule,
    NzAlertModule
  ],
  templateUrl: './dettaglio-auto.html',
  styleUrls: ['./dettaglio-auto.scss']
})
export class DettaglioAutoComponent implements OnInit {

  @ViewChild('carousel', { static: false })
  carousel!: NzCarouselComponent;

  private gestione = inject(GestioneService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private location = inject(Location);
  private modal = inject(NzModalService);
  private message = inject(NzMessageService);
  private fb = inject(FormBuilder);
  private imageOptimizer = inject(ImageOptimizationService);

  auto: Auto | null = null;
  autoId: number = 0;
  loading = true;
  
  // Dati vetrina
  prezzoVetrina: number = 0;
  descrizioneVetrina: string = '';
  
  // Form contatto
  formContatto: FormGroup;
  sendingMessage = false;

  // Immagini dalla galleria Supabase
  images: string[] = [];
  imagesOptimized: string[] = []; // ✅ Immagini ottimizzate
  immaginePrincipale: string = '';
  
  // Configurazione carousel
  carouselEffect: 'scrollx' | 'fade' = 'scrollx';
  carouselAutoPlay = false;
  
  // Device detection
  isMobile = false;

  private readonly PLACEHOLDER_IMAGE = 'https://via.placeholder.com/800x600/f0f0f0/666666?text=Nessuna+Immagine';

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
    this.detectDevice();
    this.optimizeImages();
  }

  private detectDevice() {
    this.isMobile = window.innerWidth < 768;
  }

  nextSlide(): void {
    this.carousel?.next();
  }

  prevSlide(): void {
    this.carousel?.pre();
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

  async caricaDettaglio() {
    this.loading = true;
    try {
      const vetrina = await this.gestione.loadVetrinaByAuto(this.autoId);
      
      if (!vetrina) {
        console.error('❌ Dati vetrina non trovati');
        this.auto = null;
        this.loading = false;
        return;
      }

      this.auto = {
        id: vetrina.autoId,
        marca: vetrina.marca || '',
        modello: vetrina.modello || '',
        targa: vetrina.targa || '',
        annoImmatricolazione: vetrina.annoImmatricolazione || 0,
        carburante: vetrina.alimentazione || '',
        chilometraggio: vetrina.chilometraggio || 0,
        tipoCambio: vetrina.tipoCambio || '',
        dataAcquisto: '',
        stato: 'Disponibile'
      };

      this.prezzoVetrina = vetrina.prezzoVendita?.valueOf() || 0;
      this.descrizioneVetrina = vetrina.descrizione || '';
      this.immaginePrincipale = vetrina.immaginePrincipale || '';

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
          this.images = [this.PLACEHOLDER_IMAGE];
        }
      }

      // ✅ Ottimizza immagini in base al device
      this.optimizeImages();

      // ✅ Preload prima immagine
      if (this.imagesOptimized.length > 0) {
        this.imageOptimizer.preloadImage(this.imagesOptimized[0]).catch(err => {
          console.warn('⚠️ Preload fallito:', err);
        });
      }

      console.log('✅ Dettaglio auto caricato:', {
        auto: `${this.auto.marca} ${this.auto.modello}`,
        prezzo: this.prezzoVetrina,
        immagini: this.images.length,
        ottimizzate: this.imagesOptimized.length,
        descrizione: this.descrizioneVetrina ? 'Presente' : 'Assente'
      });

    } catch (error) {
      console.error('❌ Errore caricamento dettaglio:', error);
      this.images = [this.PLACEHOLDER_IMAGE];
      this.imagesOptimized = [this.PLACEHOLDER_IMAGE];
      this.auto = null;
    } finally {
      this.loading = false;
    }
  }

  /**
   * ✅ Ottimizza immagini in base al dispositivo
   */
  private optimizeImages() {
    if (this.images.length === 0) return;

    this.imagesOptimized = this.images.map(url => {
      if (url === this.PLACEHOLDER_IMAGE) return url;
      
      return this.isMobile 
        ? this.imageOptimizer.getCarouselImageMobile(url)
        : this.imageOptimizer.getCarouselImage(url);
    });

    console.log('🖼️ Immagini ottimizzate:', {
      originali: this.images.length,
      ottimizzate: this.imagesOptimized.length,
      mobile: this.isMobile
    });
  }

  /**
   * ✅ Genera srcset per immagini responsive
   */
  getImageSrcSet(url: string): string {
    if (url === this.PLACEHOLDER_IMAGE) return '';
    
    return this.imageOptimizer.generateSrcSet(
      url,
      this.isMobile ? [400, 600, 800] : [800, 1200, 1600]
    );
  }

  tornaIndietro() {
    if (window.history.length > 1) {
      this.location.back();
    } else {
      this.router.navigate(['/home']);
    }
  }

  getPrezzoVendita(): number {
    return this.prezzoVetrina;
  }

  chiamaOra() {
    const telefono = '+393341966609';
    window.location.href = `tel:${telefono}`;
  }

  inviaEmail(): void {
    const email = 'info@mc-auto.com'; 
    const subject = 'Richiesta informazioni';
    const body = '';
    
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  inviaWhatsApp() {
    if (!this.auto) return;
    
    const telefono = '393341966609';
    const messaggio = encodeURIComponent(
      `Ciao! Sono interessato/a a ${this.auto.marca} ${this.auto.modello} (${this.auto.annoImmatricolazione}). ` +
      `Vorrei avere maggiori informazioni. Grazie!`
    );
    
    window.open(`https://wa.me/${telefono}?text=${messaggio}`, '_blank');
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
      
      this.message.success('Richiesta inviata con successo! Ti contatteremo presto.');
      this.formContatto.reset();
      
    } catch (error) {
      console.error('❌ Errore invio richiesta:', error);
      this.message.error('Errore durante l\'invio della richiesta');
    } finally {
      this.sendingMessage = false;
    }
  }
}