import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ConsentService } from '../services/consent.service';
import { SeoService } from '../services/seo.service';
import { CONTATTI } from '../shared/contatti';

@Component({
  selector: 'app-privacy',
  imports: [RouterLink],
  templateUrl: './privacy.html',
  styleUrl: './privacy.scss'
})
export class PrivacyComponent {
  readonly consent = inject(ConsentService);
  readonly telefono = CONTATTI.telefonoVisibile;
  readonly ultimoAggiornamento = '19 dicembre 2026';

  constructor() {
    inject(SeoService).imposta({
      title: 'Privacy e cookie | M&C Auto',
      description: 'Informativa sul trattamento dei dati personali e sull’uso dei cookie del sito mc-auto.it.',
      path: '/privacy'
    });
  }
}
