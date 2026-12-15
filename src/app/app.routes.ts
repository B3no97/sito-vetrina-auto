import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  {
    path: 'home',
    title: 'M&C Auto | Auto in vendita a Porto Mantovano (MN)',
    loadComponent: () => import('./vetrina/home-vetrina/home-vetrina').then(m => m.HomeVetrinaComponent)
  },
  {
    path: 'home/auto/:id',
    title: 'Dettaglio auto | M&C Auto',
    loadComponent: () => import('./vetrina/dettaglio-auto/dettaglio-auto').then(m => m.DettaglioAutoComponent)
  },
  // Qualsiasi altro indirizzo riporta alla vetrina invece di mostrare una pagina vuota
  { path: '**', redirectTo: 'home' }
];
