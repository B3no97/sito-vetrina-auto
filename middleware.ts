import { slugAuto } from './src/app/shared/slug-auto';
import { environment } from './src/environments/environment.prod';

/**
 * Vercel Routing Middleware: i vecchi indirizzi solo numerici (/home/auto/20) rispondono con un 301
 * verso l'indirizzo descrittivo. Se il backend è lento o non risponde la pagina si apre come prima.
 */
export const config = { matcher: '/home/auto/:id(\\d+)' };

export default async function middleware(request: Request): Promise<Response | undefined> {
  const url = new URL(request.url);
  const id = Number(url.pathname.split('/').filter(Boolean).pop());
  try {
    const risposta = await fetch(`${environment.backendUrl}/vetrina/${id}`, {
      signal: AbortSignal.timeout(3000),
    });
    if (!risposta.ok) return undefined;
    const auto = (await risposta.json()) as { marca?: string; modello?: string; annoImmatricolazione?: number };
    const slug = slugAuto(id, auto.marca ?? '', auto.modello ?? '', auto.annoImmatricolazione);
    if (slug === String(id)) return undefined;
    url.pathname = `/home/auto/${slug}`;
    return Response.redirect(url, 301);
  } catch {
    return undefined;
  }
}
