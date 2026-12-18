import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Auto {
  id: number;
  marca: string;
  modello: string;
  targa: string;
  annoImmatricolazione: number;
  carburante: string;
  chilometraggio: number;
  tipoCambio: string;
  dataAcquisto: string;
  stato: 'Disponibile' | 'Venduta';
}

export interface AutoVetrinaImmagine {
  id?: number;
  autoId: number;              // ✅ camelCase (non auto_id)
  urlImmagine: string;         // ✅ camelCase (non url_immagine)
  ordine: number;
  nomeFile?: string;           // ✅ camelCase (non nome_file)
  dimensioneBytes?: number;    // ✅ camelCase (non dimensione_bytes)
}

export interface VetrinaCompleta {
  autoId: number;
  descrizione: string;
  prezzoVendita: number;
  immaginePrincipale: string;
  dataPubblicazione: string;
  dataModifica: string;
  pubblicata: boolean;
  immagini: AutoVetrinaImmagine[];
  
  // ✅ AGGIUNTI: Dati auto dal backend
  marca?: string;
  modello?: string;
  targa?: string;
  annoImmatricolazione?: number;
  alimentazione?: string;
  chilometraggio?: number;
  tipoCambio?: string;
  potenzaKw?: number;
  cilindrataCc?: number;
  colore?: string;
  stato: 'Disponibile' | 'Venduta';
}

@Injectable({ providedIn: 'root' })
export class GestioneService {
  private http = inject(HttpClient);
  private backendUrl = environment.backendUrl;

  // ========== API VETRINA (backend Spring Boot) ==========

  async loadVetrinaByAuto(autoId: number): Promise<VetrinaCompleta | null> {
    try {
      const response = await firstValueFrom(
        this.http.get<VetrinaCompleta>(`${this.backendUrl}/vetrina/${autoId}`)
      );
      return response;
    } catch (error) {
      // Se l'auto non ha vetrina, ritorna null invece di loggare errore
      if ((error as any)?.status === 404) {
        return null;
      }
      console.error('Errore caricamento vetrina:', error);
      return null;
    }
  }

  /**
   * Carica tutte le auto pubblicate in vetrina (Aiven)
   */
  async loadAutoInVetrina(): Promise<VetrinaCompleta[]> {
    try {
      const response = await firstValueFrom(
        this.http.get<VetrinaCompleta[]>(`${this.backendUrl}/vetrina`)
      );
      return response;
    } catch (error) {
      console.error('Errore caricamento auto in vetrina:', error);
      return [];
    }
  }
}
