import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  {
    path: 'home',
    title: 'M&C Auto | Auto usate in vendita online – Alto Garda',
    loadComponent: () => import('./vetrina/home-vetrina/home-vetrina').then(m => m.HomeVetrinaComponent)
  },
  {
    path: 'home/auto/:id',
    title: 'Scheda auto | M&C Auto',
    loadComponent: () => import('./vetrina/dettaglio-auto/dettaglio-auto').then(m => m.DettaglioAutoComponent)
  },
  // Qualsiasi altro indirizzo riporta alla vetrina invece di mostrare una pagina vuota
  { path: '**', redirectTo: 'home' }
];
