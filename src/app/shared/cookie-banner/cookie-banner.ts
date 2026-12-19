import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ConsentService } from '../../services/consent.service';

/** Banner di consenso: Accetta e Rifiuta hanno lo stesso aspetto; la X equivale a rifiutare. */
@Component({
  selector: 'app-cookie-banner',
  imports: [RouterLink],
  templateUrl: './cookie-banner.html',
  styleUrl: './cookie-banner.scss'
})
export class CookieBannerComponent {
  readonly consent = inject(ConsentService);
}
