import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { NzLayoutModule } from 'ng-zorro-antd/layout';
import { NzIconModule } from 'ng-zorro-antd/icon';

@Component({
  selector: 'app-root',
  imports: [
    RouterOutlet,
    RouterLink,
    NzLayoutModule,
    NzIconModule
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  /** "Vai al contenuto": porta il focus sul contenuto principale senza toccare l'URL. */
  skipToContent(event: Event): void {
    event.preventDefault();
    const main = document.getElementById('main-content');
    main?.focus();
    main?.scrollIntoView();
  }
}
