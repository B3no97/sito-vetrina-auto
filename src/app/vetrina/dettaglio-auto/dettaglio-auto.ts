import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { GestioneService, Auto } from '../../services/gestione.service';

// NG-ZORRO
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzDescriptionsModule } from 'ng-zorro-antd/descriptions';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzCarouselModule } from 'ng-zorro-antd/carousel';
import { NzStatisticModule } from 'ng-zorro-antd/statistic';
import { NzPageHeaderModule } from 'ng-zorro-antd/page-header';
import { NzResultModule } from 'ng-zorro-antd/result';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzAlertModule } from 'ng-zorro-antd/alert';

import { IconDefinition } from '@ant-design/icons-angular';
import { 
  LeftOutline, 
  FileTextOutline, 
  PhoneOutline, 
  PictureOutline,
  CarOutline,
  MessageFill,
  PhoneFill
} from '@ant-design/icons-angular/icons';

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

   // 🔹 AGGIUNGI QUESTA PROPRIETÀ STATICA
  private static icons: IconDefinition[] = [
    LeftOutline,
    FileTextOutline,
    PhoneOutline,
    PictureOutline,
    CarOutline,
    MessageFill,
    PhoneFill
  ];

  private gestione = inject(GestioneService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private location = inject(Location);
  private modal = inject(NzModalService);
  private message = inject(NzMessageService);
  private fb = inject(FormBuilder);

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
  immaginePrincipale: string = '';
  
  // Configurazione carousel
  carouselEffect: 'scrollx' | 'fade' = 'fade';
  carouselAutoPlay = false;

  private readonly PLACEHOLDER_IMAGE = 'https://via.placeholder.com/800x600/f0f0f0/666666?text=Nessuna+Immagine';

  constructor() {
    this.formContatto = this.fb.group({
      nome: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      telefono: ['', Validators.required],
      messaggio: ['', Validators.required]
    });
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
      // Carica dati vetrina (endpoint pubblico)
      const vetrina = await this.gestione.loadVetrinaByAuto(this.autoId);
      
      if (!vetrina) {
        console.error('❌ Dati vetrina non trovati');
        this.auto = null;
        this.loading = false;
        return;
      }

      // Crea oggetto Auto dai dati vetrina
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

      // Dati vetrina
      this.prezzoVetrina = vetrina.prezzoVendita?.valueOf() || 0;
      this.descrizioneVetrina = vetrina.descrizione || '';
      this.immaginePrincipale = vetrina.immaginePrincipale || '';

      // Galleria immagini - Gestione migliorata
      if (vetrina.immagini && vetrina.immagini.length > 0) {
        // Ordina le immagini e crea array
        this.images = vetrina.immagini
          .sort((a, b) => (a.ordine || 0) - (b.ordine || 0))
          .map(img => img.urlImmagine)
          .filter(url => url && url.trim() !== ''); // Rimuove URL vuoti
      }
      
      // Fallback se non ci sono immagini nella galleria
      if (this.images.length === 0) {
        if (this.immaginePrincipale) {
          this.images = [this.immaginePrincipale];
        } else {
          this.images = [this.PLACEHOLDER_IMAGE];
        }
      }

      // Log per debug
      console.log('✅ Dettaglio auto caricato:', {
        auto: `${this.auto.marca} ${this.auto.modello}`,
        prezzo: this.prezzoVetrina,
        immagini: this.images.length,
        descrizione: this.descrizioneVetrina ? 'Presente' : 'Assente'
      });

    } catch (error) {
      console.error('❌ Errore caricamento dettaglio:', error);
      this.images = [this.PLACEHOLDER_IMAGE];
      this.auto = null;
    } finally {
      this.loading = false;
    }
  }

  tornaIndietro() {
    // Torna alla pagina precedente o alla home se non c'è storico
    if (window.history.length > 1) {
      this.location.back();
    } else {
      this.router.navigate(['/home']);
    }
  }

  getPrezzoVendita(): number {
    return this.prezzoVetrina;
  }

  // Azioni di contatto
  chiamaOra() {
    const telefono = '+393341966609';
    window.location.href = `tel:${telefono}`;
  }

  inviaWhatsApp() {
    if (!this.auto) return;
    
    const telefono = '393341966609'; // Senza il +
    const messaggio = encodeURIComponent(
      `Ciao! Sono interessato/a a ${this.auto.marca} ${this.auto.modello} (${this.auto.annoImmatricolazione}). ` +
      `Vorrei avere maggiori informazioni. Grazie!`
    );
    
    // Apri WhatsApp in una nuova tab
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

      // TODO: Implementare endpoint backend per inviare email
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