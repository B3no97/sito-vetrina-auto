// Prima della build di produzione: sveglia il backend (Render si addormenta) e verifica che risponda.
// Se non risponde la build FALLISCE di proposito: Vercel lascia online la versione precedente invece di
// pubblicare pagine pre-generate con l'elenco auto vuoto.
import { readFileSync } from 'node:fs';

const env = readFileSync(new URL('../src/environments/environment.prod.ts', import.meta.url), 'utf8');
const base = /backendUrl:\s*'([^']+)'/.exec(env)?.[1];
if (!base) { console.error('backendUrl non trovato in environment.prod.ts'); process.exit(1); }

const url = `${base}/vetrina`;
const tentativi = 6;
for (let i = 1; i <= tentativi; i++) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    if (r.ok) { console.log(`Backend raggiungibile (${url}), tentativo ${i}`); process.exit(0); }
    console.warn(`Tentativo ${i}/${tentativi}: risposta ${r.status}`);
  } catch (e) {
    console.warn(`Tentativo ${i}/${tentativi}: ${e.name}`);
  }
  await new Promise(res => setTimeout(res, 5_000));
}
console.error('Backend non raggiungibile: build interrotta per non pubblicare pagine vuote.');
process.exit(1);
