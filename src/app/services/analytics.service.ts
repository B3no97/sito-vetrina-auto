import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { ConsentService } from './consent.service';

type GtagWindow = Window & { dataLayer?: unknown[]; [chiave: string]: unknown };

/**
 * Google Analytics 4, caricato solo dopo il consenso esplicito (blocco preventivo).
 * - Nessuno script di Google e nessun cookie finché l'utente non accetta.
 * - Se il consenso viene revocato, la raccolta si ferma e i cookie _ga vengono eliminati.
 * - Google Signals e personalizzazione annunci sono disattivati: solo statistiche.
 * - Le pagine inviate non contengono parametri di ricerca/filtri (nessun testo digitato dall'utente).
 */
@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private consent = inject(ConsentService);
  private router = inject(Router);
  private doc = inject(DOCUMENT);

  private caricato = false;
  private ultimoPath: string | null = null;

  constructor() {
    if (!this.consent.analyticsConfigurato) return;

    effect(() => {
      if (this.consent.scelta() === 'granted') {
        this.attiva();
      } else if (this.caricato) {
        this.disattiva();
      }
    });

    this.router.events.subscribe(evento => {
      if (evento instanceof NavigationEnd) this.paginaVista(evento.urlAfterRedirects);
    });

    // Contatti: l'obiettivo del sito. Telefono e WhatsApp contati come "lead".
    this.doc.addEventListener('click', e => this.contattoCliccato(e.target));
  }

  private get finestra(): GtagWindow {
    return window as unknown as GtagWindow;
  }

  private get id(): string {
    return this.consent.idMisurazione as string;
  }

  private attiva(): void {
    this.finestra[`ga-disable-${this.id}`] = false;

    if (!this.caricato) {
      this.caricato = true;
      this.gtag('js', new Date());
      this.gtag('config', this.id, {
        send_page_view: false, // le pagine le inviamo noi a ogni cambio rotta (app a pagina singola)
        allow_google_signals: false,
        allow_ad_personalization_signals: false
      });

      const script = this.doc.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(this.id)}`;
      this.doc.head.appendChild(script);
    }

    // Se la prima navigazione non è finita ci pensa NavigationEnd: così la pagina è contata una volta sola
    if (this.router.navigated) this.paginaVista(this.router.url);
  }

  private disattiva(): void {
    this.finestra[`ga-disable-${this.id}`] = true;
    this.ultimoPath = null;
    this.eliminaCookie();
  }

  private paginaVista(url: string): void {
    if (!this.caricato || this.consent.scelta() !== 'granted') return;

    const path = url.split(/[?#]/)[0];
    if (path === this.ultimoPath) return; // cambiare un filtro non è una nuova pagina
    this.ultimoPath = path;

    this.gtag('event', 'page_view', {
      page_path: path,
      page_location: window.location.origin + path
    });
  }

  private contattoCliccato(target: EventTarget | null): void {
    if (!this.caricato || this.consent.scelta() !== 'granted' || !(target instanceof Element)) return;

    const link = target.closest('a');
    const href = link?.getAttribute('href') ?? '';
    if (href.startsWith('tel:')) {
      this.gtag('event', 'generate_lead', { method: 'telefono' });
    } else if (href.includes('wa.me')) {
      this.gtag('event', 'generate_lead', { method: 'whatsapp' });
    }
  }

  // gtag.js richiede che nel dataLayer finisca l'oggetto `arguments`, non un array
  private gtag(..._args: unknown[]): void {
    const w = this.finestra;
    w.dataLayer = w.dataLayer || [];
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer.push(arguments);
  }

  private eliminaCookie(): void {
    const host = window.location.hostname;
    const dominioPadre = '.' + host.split('.').slice(-2).join('.');
    const nomi = this.doc.cookie
      .split(';')
      .map(c => c.split('=')[0].trim())
      .filter(nome => nome === '_ga' || nome.startsWith('_ga_'));

    for (const nome of nomi) {
      for (const dominio of [null, host, '.' + host, dominioPadre]) {
        this.doc.cookie = `${nome}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${dominio ? `; domain=${dominio}` : ''}`;
      }
    }
  }
}
