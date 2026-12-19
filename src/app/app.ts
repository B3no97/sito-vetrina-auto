import { Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { NzLayoutModule } from 'ng-zorro-antd/layout';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { linkWhatsApp } from './shared/contatti';
import { ConsentService } from './services/consent.service';
import { AnalyticsService } from './services/analytics.service';
import { CookieBannerComponent } from './shared/cookie-banner/cookie-banner';

@Component({
  selector: 'app-root',
  imports: [
    RouterOutlet,
    RouterLink,
    NzLayoutModule,
    NzIconModule,
    CookieBannerComponent
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  readonly consent = inject(ConsentService);
  // Avvia gli analytics: restano inattivi finché manca l'ID di misurazione o il consenso
  private readonly analytics = inject(AnalyticsService);

  /** WhatsApp dall'header: il messaggio è già scritto, chi scrive non parte da una chat vuota */
  readonly whatsappLink = linkWhatsApp('Buongiorno, ho visto il sito mc-auto.it e vorrei avere qualche informazione.');

  /** "Vai al contenuto": porta il focus sul contenuto principale senza toccare l'URL. */
  skipToContent(event: Event): void {
    event.preventDefault();
    const main = document.getElementById('main-content');
    main?.focus();
    main?.scrollIntoView();
  }
}
