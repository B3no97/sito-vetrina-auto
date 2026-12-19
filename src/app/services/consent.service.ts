import { Injectable, signal } from '@angular/core';
import { environment } from '../../environments/environment';

export type SceltaCookie = 'granted' | 'denied';

const CHIAVE_STORAGE = 'mc-auto-cookie-consent';
/** Le Linee guida del Garante vietano di riproporre il banner prima di 6 mesi. */
const DURATA_SCELTA_MESI = 6;

/** ID di misurazione GA4 valido (G-XXXXXXXXXX). Qualsiasi altro valore disattiva gli analytics. */
export function idMisurazioneValido(id: string | null | undefined): id is string {
  return !!id && /^G-[A-Z0-9]{6,12}$/.test(id);
}

/**
 * Scelta dell'utente su cookie e statistiche.
 * Il banner compare solo se è configurato Google Analytics: senza, il sito non usa
 * strumenti di tracciamento e non c'è nulla da chiedere.
 */
@Injectable({ providedIn: 'root' })
export class ConsentService {
  readonly analyticsConfigurato = idMisurazioneValido(environment.gaMeasurementId);
  readonly idMisurazione: string | null = this.analyticsConfigurato ? environment.gaMeasurementId : null;

  private readonly _scelta = signal<SceltaCookie | null>(this.analyticsConfigurato ? this.leggi() : null);
  private readonly _bannerVisibile = signal(this.analyticsConfigurato && this._scelta() === null);

  readonly scelta = this._scelta.asReadonly();
  readonly bannerVisibile = this._bannerVisibile.asReadonly();

  accetta(): void {
    this.salva('granted');
  }

  /** Rifiutare e chiudere con la X hanno lo stesso effetto: nessun cookie di analisi. */
  rifiuta(): void {
    this.salva('denied');
  }

  /** Riapre il banner ("Gestisci cookie" nel footer) per cambiare idea in ogni momento. */
  riapri(): void {
    if (this.analyticsConfigurato) {
      this._bannerVisibile.set(true);
    }
  }

  private salva(scelta: SceltaCookie): void {
    this._scelta.set(scelta);
    this._bannerVisibile.set(false);
    try {
      localStorage.setItem(CHIAVE_STORAGE, JSON.stringify({ scelta, data: new Date().toISOString() }));
    } catch {
      // Storage non disponibile (navigazione privata, blocco): la scelta vale per questa sessione
    }
  }

  private leggi(): SceltaCookie | null {
    try {
      const grezzo = localStorage.getItem(CHIAVE_STORAGE);
      if (!grezzo) return null;
      const { scelta, data } = JSON.parse(grezzo) as { scelta?: string; data?: string };
      const salvata = new Date(data ?? '');
      if ((scelta !== 'granted' && scelta !== 'denied') || isNaN(salvata.getTime())) return null;

      const scadenza = new Date(salvata);
      scadenza.setMonth(scadenza.getMonth() + DURATA_SCELTA_MESI);
      if (scadenza.getTime() <= Date.now()) {
        localStorage.removeItem(CHIAVE_STORAGE);
        return null;
      }
      return scelta;
    } catch {
      return null;
    }
  }
}
