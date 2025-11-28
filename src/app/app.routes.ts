import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: '/home', pathMatch: 'full' },
  { 
    path: '/home', 
      loadComponent: () => import('./vetrina/home-vetrina/home-vetrina').then(m => m.HomeVetrinaComponent)
  },
  { 
    path: 'home/auto/:id', 
    loadComponent: () => import('./vetrina/dettaglio-auto/dettaglio-auto').then(m => m.DettaglioAutoComponent)
  }
];
