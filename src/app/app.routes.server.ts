import { RenderMode, ServerRoute } from '@angular/ssr';
import { environment } from '../environments/environment';
import { slugAuto } from './shared/slug-auto';

/**
 * Indirizzi (id + marca, modello e anno) delle auto da pre-generare in HTML al momento della build.
 * Se il backend non risponde ritorna una lista vuota: la build non si rompe e quelle schede
 * restano comunque visibili (vengono generate nel browser, come prima).
 */
async function idAutoPubblicate(): Promise<{ id: string }[]> {
  try {
    const risposta = await fetch(`${environment.backendUrl}/vetrina`, { signal: AbortSignal.timeout(60_000) });
    if (!risposta.ok) return [];
    const auto = (await risposta.json()) as { autoId: number; marca?: string; modello?: string; annoImmatricolazione?: number }[];
    return auto.map(a => ({ id: slugAuto(a.autoId, a.marca ?? '', a.modello ?? '', a.annoImmatricolazione) }));
  } catch {
    return [];
  }
}

export const serverRoutes: ServerRoute[] = [
  { path: 'home', renderMode: RenderMode.Prerender },
  { path: 'home/auto/:id', renderMode: RenderMode.Prerender, getPrerenderParams: idAutoPubblicate },
  // Tutto il resto (privacy, indirizzi nuovi o non generati) funziona come prima, nel browser
  { path: '**', renderMode: RenderMode.Client }
];
