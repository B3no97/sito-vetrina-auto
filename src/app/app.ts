import { Component, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NzLayoutModule } from 'ng-zorro-antd/layout';
import { NzMenuModule } from 'ng-zorro-antd/menu';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { SwUpdateService } from './services/sw-update.service';
import { FacebookFill, InstagramFill } from '@ant-design/icons-angular/icons';


@Component({
  selector: 'app-root',
  imports: [
    RouterOutlet, 
    NzLayoutModule, 
    NzMenuModule, 
    NzIconModule,
    NzButtonModule 
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit {
  private swUpdate = inject(SwUpdateService);
  
  mobileMenuOpen = false;
  
  ngOnInit() {
    // Il service è già inizializzato automaticamente
    console.log('✅ PWA Update Service initialized');
  }
  
  toggleMobileMenu(): void {
    this.mobileMenuOpen = !this.mobileMenuOpen;
  }
  
  floatingMenuOpen = false;

  toggleFloatingMenu() {
    this.floatingMenuOpen = !this.floatingMenuOpen;
  }
 
}