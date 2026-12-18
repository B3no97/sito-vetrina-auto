import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

/** Dominio canonico del sito (senza slash finale). */
export const SITE_URL = 'https://mc-auto.it';
export const SITE_NAME = 'M&C Auto';
/** Immagine di ripiego per le anteprime social quando una pagina non ha una foto propria. */
export const DEFAULT_SHARE_IMAGE = `${SITE_URL}/images/mc-auto-logo.jpg`;

export interface SeoData {
  title: string;
  description: string;
  /** Percorso della pagina (es. "/home/auto/7"): serve per canonical e og:url. Se assente, i due tag vengono rimossi. */
  path?: string;
  /** URL assoluto dell'immagine per le anteprime social. */
  image?: string;
  imageAlt?: string;
  /** Valore del meta robots. Se assente, il tag viene rimosso (default: indicizzabile). */
  robots?: string;
  /** Dati strutturati Schema.org da inserire come JSON-LD. */
  jsonLd?: object | null;
}

const JSON_LD_ID = 'seo-json-ld';

/**
 * Gestisce in un solo punto title, meta description, canonical, Open Graph,
 * Twitter Card, robots e JSON-LD di ogni pagina.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private title = inject(Title);
  private meta = inject(Meta);
  private document = inject(DOCUMENT);

  imposta(data: SeoData): void {
    const url = data.path ? SITE_URL + data.path : null;
    const image = data.image || DEFAULT_SHARE_IMAGE;

    this.title.setTitle(data.title);
    this.meta.updateTag({ name: 'description', content: data.description });

    if (data.robots) {
      this.meta.updateTag({ name: 'robots', content: data.robots });
    } else {
      this.meta.removeTag("name='robots'");
    }

    this.impostaCanonical(url);

    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'og:site_name', content: SITE_NAME });
    this.meta.updateTag({ property: 'og:locale', content: 'it_IT' });
    this.meta.updateTag({ property: 'og:title', content: data.title });
    this.meta.updateTag({ property: 'og:description', content: data.description });
    if (url) {
      this.meta.updateTag({ property: 'og:url', content: url });
    } else {
      this.meta.removeTag("property='og:url'");
    }
    this.meta.updateTag({ property: 'og:image', content: image });
    if (data.imageAlt) {
      this.meta.updateTag({ property: 'og:image:alt', content: data.imageAlt });
    } else {
      this.meta.removeTag("property='og:image:alt'");
    }

    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.meta.updateTag({ name: 'twitter:title', content: data.title });
    this.meta.updateTag({ name: 'twitter:description', content: data.description });
    this.meta.updateTag({ name: 'twitter:image', content: image });

    this.impostaJsonLd(data.jsonLd ?? null);
  }

  private impostaCanonical(url: string | null): void {
    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!url) {
      link?.remove();
      return;
    }
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', url);
  }

  private impostaJsonLd(dati: object | null): void {
    const esistente = this.document.getElementById(JSON_LD_ID);
    if (!dati) {
      esistente?.remove();
      return;
    }
    const script = esistente ?? this.document.createElement('script');
    script.setAttribute('type', 'application/ld+json');
    script.setAttribute('id', JSON_LD_ID);
    // "<" escapato: impedisce che un testo dell'inventario chiuda il tag <script>
    script.textContent = JSON.stringify(dati).replace(/</g, '\\u003c');
    if (!esistente) {
      this.document.head.appendChild(script);
    }
  }
}
