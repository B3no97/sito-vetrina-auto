import { RenderMode, ServerRoute } from '@angular/ssr';
import { environment } from '../environments/environment';

/**
 * ID delle auto da pre-generare in HTML al momento della build.
 * Se il backend non risponde ritorna una lista vuota: la build non si rompe e quelle schede
 * restano comunque visibili (vengono generate nel browser, come prima).
 */
async function idAutoPubblicate(): Promise<{ id: string }[]> {
  try {
    const risposta = await fetch(`${environment.backendUrl}/vetrina`, { signal: AbortSignal.timeout(60_000) });
    if (!risposta.ok) return [];
    const auto = (await risposta.json()) as { autoId: number }[];
    return auto.map(a => ({ id: String(a.autoId) }));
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
