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

/** Categoria di un annuncio in vetrina (stesso enum del backend). */
export type Categoria = 'AUTO' | 'MOTO' | 'CERCHI_IN_LEGA' | 'ALTRO';

export const CATEGORIA_DEFAULT: Categoria = 'AUTO';

/** Categorie in ordine di visualizzazione; `slug` è il valore usato nell'URL (?categoria=...). */
export const CATEGORIE: { value: Categoria; label: string; slug: string }[] = [
  { value: 'AUTO', label: 'Auto', slug: 'auto' },
  { value: 'MOTO', label: 'Moto', slug: 'moto' },
  { value: 'CERCHI_IN_LEGA', label: 'Cerchi in lega', slug: 'cerchi-in-lega' },
  { value: 'ALTRO', label: 'Altro', slug: 'altro' }
];

/** Riconosce una categoria da valore backend o slug URL; qualsiasi altra cosa vale AUTO. */
export function parseCategoria(valore: string | null | undefined): Categoria {
  const v = (valore ?? '').trim().toLowerCase().replace(/_/g, '-');
  return CATEGORIE.find(c => c.slug === v)?.value ?? CATEGORIA_DEFAULT;
}

export interface AutoVetrina {
  autoId: number;              // ✅ camelCase
  descrizione: string;
  prezzoVendita: number;       // ✅ camelCase
  immaginePrincipale: string;  // ✅ camelCase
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
  /** Assente nelle risposte di un backend non ancora aggiornato: vale AUTO */
  categoria?: Categoria;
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
    return (await this.loadVetrinaByAutoConEsito(autoId)).vetrina;
  }

  /**
   * Come loadVetrinaByAuto, ma distingue "auto inesistente" (404) da un errore del backend
   * (spento, lento, rete): serve al rendering lato server per rispondere con lo stato HTTP giusto.
   */
  async loadVetrinaByAutoConEsito(
    autoId: number
  ): Promise<{ vetrina: VetrinaCompleta | null; esito: 'ok' | 'non-trovata' | 'errore' }> {
    try {
      const response = await firstValueFrom(
        this.http.get<VetrinaCompleta>(`${this.backendUrl}/vetrina/${autoId}`)
      );
      return { vetrina: response, esito: 'ok' };
    } catch (error) {
      // Se l'auto non ha vetrina, ritorna null invece di loggare errore
      if ((error as any)?.status === 404) {
        return { vetrina: null, esito: 'non-trovata' };
      }
      console.error('Errore caricamento vetrina:', error);
      return { vetrina: null, esito: 'errore' };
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
