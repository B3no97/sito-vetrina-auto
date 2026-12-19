import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SeoService } from '../services/seo.service';
import { CONTATTI } from '../shared/contatti';

@Component({
  selector: 'app-privacy',
  imports: [RouterLink],
  templateUrl: './privacy.html',
  styleUrl: './privacy.scss'
})
export class PrivacyComponent {
  readonly telefono = CONTATTI.telefonoVisibile;
  readonly ultimoAggiornamento = '19 dicembre 2026';

  constructor() {
    inject(SeoService).imposta({
      title: 'Privacy | M&C Auto',
      description: 'Informativa sul trattamento dei dati personali degli utenti del sito mc-auto.it.',
      path: '/privacy'
    });
  }
}
