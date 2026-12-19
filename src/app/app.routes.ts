import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  {
    path: 'home',
    title: 'M&C Auto | Auto usate Arco e Riva del Garda',
    loadComponent: () => import('./vetrina/home-vetrina/home-vetrina').then(m => m.HomeVetrinaComponent)
  },
  {
    path: 'home/auto/:id',
    title: 'Scheda auto | M&C Auto',
    loadComponent: () => import('./vetrina/dettaglio-auto/dettaglio-auto').then(m => m.DettaglioAutoComponent)
  },
  {
    path: 'privacy',
    title: 'Privacy | M&C Auto',
    loadComponent: () => import('./privacy/privacy').then(m => m.PrivacyComponent)
  },
  // Qualsiasi altro indirizzo riporta alla vetrina invece di mostrare una pagina vuota
  { path: '**', redirectTo: 'home' }
];
