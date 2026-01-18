import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { GestioneService, Auto } from '../../services/gestione.service';
import { ImageOptimizationService } from '../../services/image-optimization.service';

// NG-ZORRO
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzCarouselModule } from 'ng-zorro-antd/carousel';
import { NzStatisticModule } from 'ng-zorro-antd/statistic';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { LucideAngularModule, Calendar, Gauge, Fuel, Cog, Phone, Mail, MessageCircle, MapPin, Clock } from 'lucide-angular';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';

interface AutoConImmagine extends Auto {
  immaginePrincipale?: string;
  prezzoVetrina?: number;
  descrizione?: string;
}

@Component({
  selector: 'app-home-vetrina',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzCardModule,
    NzGridModule,
    NzButtonModule,
    NzIconModule,
    NzTagModule,
    NzInputModule,
    NzSelectModule,
    NzSpinModule,
    NzEmptyModule,
    NzCarouselModule,
    NzStatisticModule,
    NzDividerModule,
    LucideAngularModule,
    NzPaginationModule
  ],
  templateUrl: './home-vetrina.html',
  styleUrls: ['./home-vetrina.scss']
})
export class HomeVetrinaComponent implements OnInit {
  private gestione = inject(GestioneService);
  private router = inject(Router);
  private imageOptimizer = inject(ImageOptimizationService);

  autoDisponibili: AutoConImmagine[] = [];
  autoFiltrate: AutoConImmagine[] = [];
  loading = true;

  readonly Calendar = Calendar;
  readonly Gauge = Gauge;
  readonly Fuel = Fuel;
  readonly Cog = Cog;
  readonly Phone = Phone;
  readonly Mail = Mail;
  readonly MessageCircle = MessageCircle;
  readonly MapPin = MapPin;
  readonly Clock = Clock;

  // Filtri
  searchText = '';
  selectedMarca: string | null = null;
  marche: string[] = [];

  // Statistiche
  totalAuto = 0;

  // Placeholder image
  private readonly PLACEHOLDER_IMAGE = 'https://via.placeholder.com/800x600/f0f0f0/666666?text=Nessuna+Immagine';

  ngOnInit() {
    this.caricaAuto();
  }

  async caricaAuto() {
    this.loading = true;
    try {
      const autoInVetrina = await this.gestione.loadAutoInVetrina();
      
      console.log('📋 Auto in vetrina:', autoInVetrina);
      
      this.autoDisponibili = autoInVetrina.map(vetrina => {
        const auto: AutoConImmagine = {
          id: vetrina.autoId,
          marca: vetrina.marca || '',
          modello: vetrina.modello || '',
          targa: vetrina.targa || '',
          annoImmatricolazione: vetrina.annoImmatricolazione || 0,
          carburante: vetrina.alimentazione || '',
          chilometraggio: vetrina.chilometraggio || 0,
          tipoCambio: vetrina.tipoCambio || '',
          dataAcquisto: '',
          stato: 'Disponibile',
          immaginePrincipale: vetrina.immaginePrincipale,
          prezzoVetrina: vetrina.prezzoVendita?.valueOf(),
          descrizione: vetrina.descrizione
        };
        return auto;
      }).filter(auto => auto.immaginePrincipale);
      
      this.autoFiltrate = [...this.autoDisponibili];
      this.totalAuto = this.autoDisponibili.length;
      
      this.marche = [...new Set(this.autoDisponibili.map(a => a.marca))].sort();
      
      console.log('✅ Auto caricate con immagini:', this.autoDisponibili.length);
    } catch (error) {
      console.error('❌ Errore caricamento auto:', error);
    } finally {
      this.loading = false;
    }
  }

  applicaFiltri() {
    this.autoFiltrate = this.autoDisponibili.filter(auto => {
      const matchSearch = !this.searchText || 
        auto.marca.toLowerCase().includes(this.searchText.toLowerCase()) ||
        auto.modello.toLowerCase().includes(this.searchText.toLowerCase());
      
      const matchMarca = !this.selectedMarca || auto.marca === this.selectedMarca;
      
      return matchSearch && matchMarca;
    });
  }

  resetFiltri() {
    this.searchText = '';
    this.selectedMarca = null;
    this.autoFiltrate = [...this.autoDisponibili];
  }

  vediDettaglio(auto: Auto) {
    this.router.navigate(['/home/auto', auto.id]);
  }

  getPrezzoVendita(auto: AutoConImmagine): number {
    return auto.prezzoVetrina || 0;
  }

  /**
   * ✅ OTTIMIZZAZIONE: Ritorna immagine ottimizzata per thumbnail
   */
  getImageUrl(auto: AutoConImmagine): string {
    if (!auto.immaginePrincipale) {
      return this.PLACEHOLDER_IMAGE;
    }
    
    // Ottimizza per card thumbnail: 800x533px, webp, quality 75
    return this.imageOptimizer.getThumbnail(auto.immaginePrincipale);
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
      [400, 600, 800, 1000]
    );
  }
}